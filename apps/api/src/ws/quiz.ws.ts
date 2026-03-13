import type { Server, Socket } from "socket.io";
import { quizService } from "../modules/quiz/quiz.service.js";

// Tracks which shows have had their cover revealed (in-memory — lives for server lifetime)
const revealedShows = new Set<number>();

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
          socket.emit("joined", { ok: true, name: contestant.name, side: contestant.side });

          // Check DB for show state — covers reconnects even after server restart
          const show = await quizService.getShow(showId);

          // If the show is no longer LOBBY (host already pressed spacebar), reveal cover
          const coverRevealed = revealedShows.has(showId) || show?.status !== "LOBBY";
          if (coverRevealed) {
            revealedShows.add(showId); // keep in-memory set in sync
            socket.emit("cover_reveal");

            // Push current active/buzzed question so contestant is in sync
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
            }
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
      if ((socket as any).contestantId) return; // reject if sender is a contestant
      revealedShows.add(showId);
      socket.to(`show:${showId}`).emit("cover_reveal");
    });

    // ── Buzz! ──────────────────────────────────────────────────────────────
    socket.on("buzz", async ({ questionId }: { questionId: number }) => {
      const contestantId: number | undefined = (socket as any).contestantId;
      const showId: number | undefined = (socket as any).showId;

      if (!contestantId || !showId || !questionId) return;

      try {
        const buzz = await quizService.recordBuzz(questionId, contestantId);
        if (!buzz) return; // question not active or closed

        const room = `show:${showId}`;

        if (buzz.is_winner) {
          io.to(room).emit("buzz_winner", {
            buzzId: buzz.id,
            contestantId: buzz.contestant_id,
            side: buzz.contestant.side,
            name: buzz.contestant.name,
            delta_ms: buzz.delta_ms,
          });
        }
        // Acknowledge to the buzzer themselves
        socket.emit("buzz_ack", {
          is_winner: buzz.is_winner,
          delta_ms: buzz.delta_ms,
        });
      } catch (err: any) {
        console.error("[quiz.ws] buzz error:", err.message);
      }
    });
  });
}
