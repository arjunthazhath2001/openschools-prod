import type { Server, Socket } from "socket.io";
import { quizService } from "../modules/quiz/quiz.service.js";

// Tracks which shows have had their cover revealed (in-memory — lives for server lifetime)
const revealedShows = new Set<number>();

// In-memory buzz locks — keyed by questionId, value is the winner's contestantId.
// Checked synchronously (Node.js is single-threaded) → no race condition possible.
// Cleared when the host activates or re-activates a question.
const buzzLocks = new Map<number, number>();

// Server-side activation timestamps — used to compute delta_ms without a DB read.
const questionActivatedAt = new Map<number, number>();

// Contestants blocked from buzzing (already used their attempt on this question activation).
const buzzerBlocked = new Map<number, Set<number>>(); // questionId → Set<contestantId>

// Questions currently in "second chance" state (first contestant answered wrong).
const secondChanceQuestions = new Set<number>();

/**
 * Called by the controller whenever a question becomes ACTIVE via fresh activation.
 * Clears all per-question state (buzz lock, blocked contestants, second-chance flag).
 */
export function setQuestionActive(questionId: number, activatedAt: number) {
  buzzLocks.delete(questionId);
  questionActivatedAt.set(questionId, activatedAt);
  buzzerBlocked.delete(questionId);
  secondChanceQuestions.delete(questionId);
}

/**
 * Called after the first contestant answers wrong.
 * Resets the buzz lock so the second contestant can buzz,
 * updates the activation timestamp, and blocks the first contestant.
 */
export function resetForSecondChance(questionId: number, activatedAt: number, blockedContestantId: number) {
  buzzLocks.delete(questionId);
  questionActivatedAt.set(questionId, activatedAt);
  if (!buzzerBlocked.has(questionId)) buzzerBlocked.set(questionId, new Set());
  buzzerBlocked.get(questionId)!.add(blockedContestantId);
  secondChanceQuestions.add(questionId);
}

/** Returns true if this question is awaiting the second contestant's buzz. */
export function isSecondChance(questionId: number): boolean {
  return secondChanceQuestions.has(questionId);
}

/** Called after correct answer or auto-reveal (both wrong). Clears second-chance state. */
export function clearSecondChanceState(questionId: number) {
  secondChanceQuestions.delete(questionId);
  buzzerBlocked.delete(questionId);
}

export function attachQuizWs(io: Server) {
  io.on("connection", (socket: Socket) => {
    // ── Join a show room ───────────────────────────────────────────────────
    socket.on("join_show", async ({ showId, session_token }: { showId: number; session_token?: string }) => {
      if (!showId) return;

      const room = `show:${showId}`;
      await socket.join(room);

      // Verify contestant identity if token provided
      if (session_token) {
        const contestant = await quizService.getContestantByToken(session_token);
        if (contestant && contestant.show_id === showId) {
          (socket as any).contestantId = contestant.id;
          (socket as any).showId = showId;
          (socket as any).side = contestant.side;
          (socket as any).name = contestant.name;
          socket.emit("joined", { ok: true, name: contestant.name, side: contestant.side });

          // Cover state is tracked only in-memory (revealedShows).
          // We intentionally do NOT fall back to DB status here — that would let
          // a contestant see the question on a fresh page load if the show was ever
          // run before. The host must press spacebar in this server session to reveal.
          const hostHasStarted = revealedShows.has(showId);
          console.log(`[join_show] contestant=${contestant.id} showId=${showId} hostHasStarted=${hostHasStarted}`);

          if (hostHasStarted) {
            socket.emit("cover_reveal");
            console.log(`[join_show] → sent cover_reveal to contestant=${contestant.id}`);

            // Replay current question so reconnecting contestants stay in sync
            const show = await quizService.getShow(showId);
            const activeQ = show?.questions?.find(
              (q: { status: string }) => q.status === "ACTIVE" || q.status === "BUZZED"
            );
            if (activeQ) {
              socket.emit("question_active", {
                question: {
                  id: activeQ.id,
                  question_text: activeQ.question_text,
                  options: activeQ.options as string[],
                  genre: activeQ.genre,
                  order_index: activeQ.order_index,
                  status: activeQ.status,
                  correct_index: activeQ.correct_index,
                  image_url: activeQ.image_url,
                  activated_at: activeQ.activated_at,
                },
              });
              console.log(`[join_show] → sent question_active id=${activeQ.id} to contestant=${contestant.id}`);

              // If question is already BUZZED, replay the winner so reconnecting
              // contestants see the locked state instead of an active buzzer
              if (activeQ.status === "BUZZED") {
                const winningBuzz = await quizService.getWinningBuzz(activeQ.id);
                if (winningBuzz) {
                  socket.emit("buzz_winner", {
                    buzzId: winningBuzz.id,
                    contestantId: winningBuzz.contestant_id,
                    side: winningBuzz.contestant.side,
                    name: winningBuzz.contestant.name,
                    delta_ms: winningBuzz.delta_ms,
                  });
                  console.log(`[join_show] → replayed buzz_winner for contestant=${contestant.id}`);
                }
              }
            }
          } else {
            console.log(`[join_show] → show not started yet, contestant waits for host spacebar`);
          }
        } else {
          socket.emit("joined", { ok: false, error: "Invalid session" });
        }
      } else {
        // Spectator / host (no contestant identity)
        socket.emit("joined", { ok: true });
      }
    });

    // ── Cover reveal (host only — contestants cannot trigger this) ─────────
    socket.on("cover_reveal", ({ showId }: { showId: number }) => {
      if (!showId) return;
      if ((socket as any).contestantId) {
        console.log(`[cover_reveal] BLOCKED — emitted by contestant ${(socket as any).contestantId}`);
        return;
      }
      console.log(`[cover_reveal] host triggered for showId=${showId}, broadcasting to room`);
      revealedShows.add(showId);
      socket.to(`show:${showId}`).emit("cover_reveal");
    });

    // ── Ping test — confirms WebSocket works end-to-end ───────────────────
    socket.on("ping_test", ({ showId }: { showId: number }) => {
      console.log(`[ping_test] received from socket=${socket.id} showId=${showId}`);
      if (showId) {
        io.to(`show:${showId}`).emit("pong_test", { from: (socket as any).contestantId ?? "unknown" });
        console.log(`[ping_test] pong_test broadcast to show:${showId}`);
      }
    });

    // ── Buzz! ──────────────────────────────────────────────────────────────
    // NOTE: this handler is intentionally NOT async.
    // The in-memory winner check is synchronous — no await, no race condition.
    socket.on("buzz", ({ questionId }: { questionId: number }) => {
      const contestantId: number | undefined = (socket as any).contestantId;
      const showId: number | undefined = (socket as any).showId;
      const side: string | undefined = (socket as any).side;
      const name: string | undefined = (socket as any).name;

      console.log(`[buzz] received — contestantId=${contestantId} showId=${showId} questionId=${questionId}`);

      if (!contestantId || !showId || !questionId) {
        console.log(`[buzz] DROPPED — missing identity. join_show not yet processed?`);
        return;
      }

      // ── Check if contestant already used their attempt this activation ───
      const blocked = buzzerBlocked.get(questionId);
      if (blocked?.has(contestantId)) {
        console.log(`[buzz] BLOCKED — contestant ${contestantId} already had their chance for question ${questionId}`);
        // Treat as a non-winning buzz so their UI locks (shows BUZZED!)
        socket.emit("buzz_ack", { is_winner: false, delta_ms: 0 });
        return;
      }

      // ── Synchronous winner check — guaranteed no race condition ──────────
      const isWinner = !buzzLocks.has(questionId);
      if (isWinner) {
        buzzLocks.set(questionId, contestantId);
      }

      const delta_ms = Date.now() - (questionActivatedAt.get(questionId) ?? Date.now());

      if (isWinner) {
        // Broadcast IMMEDIATELY — no DB wait
        console.log(`[buzz] IN-MEMORY WINNER — broadcasting buzz_winner instantly. contestantId=${contestantId}`);
        io.to(`show:${showId}`).emit("buzz_winner", {
          contestantId,
          side,
          name,
          delta_ms,
        });
      }

      // Acknowledge to the buzzer right away
      socket.emit("buzz_ack", { is_winner: isWinner, delta_ms });

      // ── Persist to DB in background (does NOT block the broadcast) ───────
      quizService.recordBuzz(questionId, contestantId).then((buzz) => {
        if (!buzz) {
          // Question was no longer ACTIVE in DB (stale in-memory state after server restart).
          // If we incorrectly broadcast a winner, undo it.
          if (isWinner) {
            console.warn(`[buzz] recordBuzz returned null but we broadcast a winner — emitting buzz_cancelled. questionId=${questionId}`);
            io.to(`show:${showId}`).emit("buzz_cancelled", { questionId });
          }
          return;
        }
        if (buzz.is_winner) {
          // Send the real DB buzz ID to the host so it can enable ✓/✗ buttons
          console.log(`[buzz] DB write done — emitting buzz_confirmed. buzzId=${buzz.id}`);
          io.to(`show:${showId}`).emit("buzz_confirmed", { buzzId: buzz.id });
        }
      }).catch((err: Error) => {
        console.error("[quiz.ws] buzz DB write failed:", err.message);
      });
    });
  });
}
