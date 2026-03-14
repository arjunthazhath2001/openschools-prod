import type { Server, Socket } from "socket.io";
import { quizService, cacheBuzzWinner, evictBuzzWinner } from "../modules/quiz/quiz.service.js";

// Tracks which shows have had their cover revealed (in-memory — lives for server lifetime)
const revealedShows = new Set<number>();

// In-memory buzz locks — keyed by questionId, value is the winner's contestantId.
// Checked synchronously (Node.js is single-threaded) → no race condition possible.
// Cleared when the host activates or re-activates a question.
const buzzLocks = new Map<number, number>();

// Server-side activation timestamps — used to compute delta_ms without a DB read.
const questionActivatedAt = new Map<number, number>();

/**
 * Called by the controller whenever a question becomes ACTIVE via fresh activation.
 * Clears per-question buzz state.
 */
export function setQuestionActive(questionId: number, activatedAt: number) {
  buzzLocks.delete(questionId);
  evictBuzzWinner(questionId);
  questionActivatedAt.set(questionId, activatedAt);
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

        // Replay current buzz state so a reconnecting stream widget doesn't miss buzz events.
        // (Socket.IO rooms are cleared on disconnect — a brief reconnect will miss broadcasts.)
        // NOTE: We intentionally do NOT replay cover_reveal here.
        // On a socket reconnect the React component is still alive and coverVisible stays false.
        // On a page refresh the cover must start visible — the host controls it with spacebar.
        if (revealedShows.has(showId)) {
          const show = await quizService.getShow(showId);
          const activeQ = show?.questions?.find(
            (q: { status: string }) => q.status === "ACTIVE" || q.status === "BUZZED"
          );
          if (activeQ?.status === "BUZZED") {
            const winningBuzz = await quizService.getWinningBuzz(activeQ.id);
            if (winningBuzz) {
              console.log(`[join_show] → replaying buzz_winner to stream widget for questionId=${activeQ.id} winner=${winningBuzz.contestant.name}`);
              socket.emit("buzz_winner", {
                contestantId: winningBuzz.contestant_id,
                side: winningBuzz.contestant.side,
                name: winningBuzz.contestant.name,
                delta_ms: winningBuzz.delta_ms,
                questionId: activeQ.id,
              });
            }
          }
        }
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
        console.log(`[buzz] DROPPED — missing identity. contestantId=${contestantId} showId=${showId} questionId=${questionId}. join_show not yet processed?`);
        return;
      }

      // ── Synchronous winner check — guaranteed no race condition ──────────
      const existingWinner = buzzLocks.get(questionId);
      const isWinner = existingWinner === undefined;
      if (isWinner) {
        buzzLocks.set(questionId, contestantId);
      } else {
        console.log(`[buzz] LOST — questionId=${questionId} already won by contestantId=${existingWinner}. loser=contestantId=${contestantId}`);
      }

      const delta_ms = Date.now() - (questionActivatedAt.get(questionId) ?? Date.now());

      if (isWinner) {
        // Broadcast IMMEDIATELY — no DB wait
        const roomSockets = io.sockets.adapter.rooms.get(`show:${showId}`);
        console.log(`[buzz] IN-MEMORY WINNER — broadcasting buzz_winner instantly. contestantId=${contestantId} questionId=${questionId} roomSize=${roomSockets?.size ?? 0}`);
        io.to(`show:${showId}`).emit("buzz_winner", {
          contestantId,
          side,
          name,
          delta_ms,
          questionId,
        });
      }

      // Acknowledge to the buzzer right away
      socket.emit("buzz_ack", { is_winner: isWinner, delta_ms });

      // ── Persist to DB in background (does NOT block the broadcast) ───────
      // Pass isWinner from the in-memory lock so the DB record always matches
      // what was broadcast — prevents the race where two concurrent Neon transactions
      // could produce a different DB winner than the in-memory winner.
      quizService.recordBuzz(questionId, contestantId, isWinner).then((buzz) => {
        if (!buzz) {
          // Question was no longer ACTIVE in DB (stale in-memory state after server restart).
          if (isWinner) {
            console.warn(`[buzz] recordBuzz returned null but we broadcast a winner — emitting buzz_cancelled. questionId=${questionId}`);
            io.to(`show:${showId}`).emit("buzz_cancelled", { questionId });
          }
          return;
        }
        if (isWinner) {
          // Cache keyed by questionId — markResultByQuestion reads this to skip the DB lookup.
          // Use contestantId (in-memory winner) not buzz.contestant_id to be explicit.
          cacheBuzzWinner(questionId, {
            id: buzz.id,
            question_id: questionId,
            contestant_id: contestantId,
            is_winner: true,
            delta_ms: buzz.delta_ms,
            contestant: {
              id: buzz.contestant.id,
              show_id: showId,
              name: buzz.contestant.name,
              side: buzz.contestant.side,
              score: buzz.contestant.score,
            },
            question: buzz.question ? { correct_index: buzz.question.correct_index } : null,
          });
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
