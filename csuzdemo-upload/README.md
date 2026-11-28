# FRAGPULSE — CS2 Demo Analytics, 2D Replay & Highlight Studio

Full-stack local-first Counter-Strike 2 match analytics, 2D tactical replay, automated MP4 highlight render studio, coins economy, and Admin Control Center.

## Quick Start (Local)
1. Backend API (port `4000`, built-in SQLite at `backend/data/fragpulse.db`):
   ```powershell
   npm --prefix backend run dev
   ```
2. Frontend App (port `5173`, proxying `/api` to `localhost:4000`):
   ```powershell
   npm --prefix frontend run dev
   ```
3. Open `http://localhost:5173`

## Local Demo Accounts
- **Admin:** `admin@fragpulse.uz` / `Admin123!` (full access to `/admin`)
- **Player:** `player@fragpulse.uz` / `Player123!`
- Or click **Demo Admin** / **Demo Player** on `/login`.

## Connecting Real Servers Later
Copy `.env.example` to `backend/.env` and configure:
- `STEAM_API_KEY` & `FACEIT_API_KEY` for live Steam/FACEIT match sync
- `TELEGRAM_BOT_TOKEN` for direct MP4 clip delivery
- `S3_ENDPOINT` / `S3_BUCKET` for Cloudflare R2 or S3 demo/video storage
- `RENDER_WORKER_URL` & Admin Panel -> **Servers & Hosts** to attach live CS2 GOTV & HLAE+FFmpeg worker nodes.
