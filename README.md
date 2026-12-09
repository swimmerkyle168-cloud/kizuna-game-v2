# KIZUNA

Playable HTML5 boss-rush game and 2.5D Creator Sandbox.

## Contents
- `KIZUNA_Complete_Edition.html` — Live playable HTML5 game.
- `KIZUNA_CREATOR_SANDBOX.html` — Creator Sandbox & 2.5D Boss Arena.
- `models/export/`, `pipeline/`, `assets/`, `sandbox/debug/` — Active boss runtime rigs, projectile matrices, and attack contracts.
- `server.ts` — Local Express server (`/` serves the Creator Sandbox; `/KIZUNA_Complete_Edition.html` serves the live game).

## Run Locally
```bash
npm install
npm run dev
```
Then open `http://localhost:3000` (Creator Sandbox) or `http://localhost:3000/KIZUNA_Complete_Edition.html` (Live Game).

## Push to GitHub from Terminal
```bash
git init
git add .
git commit -m "Initial Kizuna game and creator sandbox export"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
