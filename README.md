# CLAID — Claroda AI Delivery Framework

Internal delivery asset companion for the Claroda team.

## What it does
- Browse delivery assets by project and stage
- Mark assets as in-use on a project
- Track outcomes per asset per project
- Admin: add, edit, retire assets; manage Drive links and POC

## Tech stack
- React + Vite (frontend)
- localStorage (data persistence — per browser)
- Vercel (hosting)

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Deploy to Vercel

1. Push this folder to a GitHub or GitLab repo
2. Go to vercel.com → New Project → Import your repo
3. Vercel auto-detects Vite — just click Deploy
4. Done. Your app is live at a vercel.app URL

## Before you share with the team

1. Change the admin PIN in `src/data.js` — find `ADMIN_PIN` at the top
2. Add your real Drive links via the admin Asset Management panel
3. Add POC names and emails for each asset

## Migrating to a shared database (when ready)

All storage logic is isolated in `src/storage.js`.
Replace `loadData` and `saveData` with Supabase calls when localStorage
outgrows itself. The rest of the app doesn't change.

## Admin PIN
Default: `1234` — change before sharing.
