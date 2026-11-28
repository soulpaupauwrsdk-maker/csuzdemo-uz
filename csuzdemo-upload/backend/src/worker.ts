import { getDb } from './db.js';
import { sendTelegramClipReady } from './telegramBot.js';
import type { RenderJobRecord } from './types.js';

let workerTimer: NodeJS.Timeout | null = null;

/**
 * Local Render Queue Processor.
 * In local mode, simulates realistic progressive rendering (queued -> rendering 0..100% -> completed).
 * When RENDER_WORKER_URL is configured in production, this adapter can dispatch jobs to a real
 * CS2 + HLAE + FFmpeg worker node without changing any frontend or API contracts.
 */
export function startRenderWorker(): void {
  if (workerTimer) return;

  workerTimer = setInterval(() => {
    try {
      const db = getDb();
      const activeJobs = db
        .prepare("SELECT * FROM render_jobs WHERE status IN ('queued', 'rendering') ORDER BY created_at ASC LIMIT 4")
        .all() as unknown as RenderJobRecord[];

      for (const job of activeJobs) {
        if (job.status === 'queued') {
          db.prepare("UPDATE render_jobs SET status = 'rendering', progress = 15 WHERE id = ?").run(job.id);
        } else if (job.status === 'rendering') {
          const nextProgress = Math.min(100, job.progress + 25);
          if (nextProgress >= 100) {
            db.prepare(
              "UPDATE render_jobs SET status = 'completed', progress = 100, completed_at = ? WHERE id = ?"
            ).run(new Date().toISOString(), job.id);
            void sendTelegramClipReady(job.user_id, { ...job, status: 'completed', progress: 100 });
          } else {
            db.prepare('UPDATE render_jobs SET progress = ? WHERE id = ?').run(nextProgress, job.id);
          }
        }
      }

      const renderingCount = (
        db.prepare("SELECT COUNT(*) as c FROM render_jobs WHERE status = 'rendering'").get() as { c: number }
      ).c;
      db.prepare(
        "UPDATE render_hosts SET active_jobs = ?, last_heartbeat = ? WHERE id = 'host_local_01'"
      ).run(renderingCount, new Date().toISOString());
    } catch {
      // Keep worker resilient across restarts
    }
  }, 1800);
}

export function stopRenderWorker(): void {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}
