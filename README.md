# FeudMe

Two humans, one topic, an impartial AI referee.

## Stack
- Vite + React
- Supabase (Postgres + Realtime)
- Vercel (hosting + `/api/referee` serverless proxy to Anthropic)

## Setup — one-time

### 1. Install
```bash
npm install
```

### 2. Create a Supabase project
Go to supabase.com → New Project. Give it any name. Wait for it to finish provisioning.

### 3. Run the schema
Supabase dashboard → SQL Editor → New Query → paste contents of `supabase/schema.sql` → Run.

### 4. Get your Supabase keys
Supabase dashboard → Project Settings → API.
- Copy the Project URL → `VITE_SUPABASE_URL`
- Copy the anon / public key → `VITE_SUPABASE_ANON_KEY`

### 5. Get your Anthropic API key
console.anthropic.com → API Keys → Create Key. Copy it.

### 6. Create `.env` locally
Copy `.env.example` to `.env` and fill in the three values.

### 7. Run locally
```bash
npm run dev
```
Open http://localhost:5173. Create a debate. Open the share link in a different browser (or incognito window) to take the other side.

Note: `/api/referee` runs on Vercel. Locally, `npm run dev` won't serve that endpoint unless you run `vercel dev` instead. For pure local dev of the UI, the referee call will 404. Deploy to Vercel to get the full flow.

## Deploy to Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "initial"
git remote add origin git@github.com:YOU/feudme.git
git push -u origin main
```

### 2. Import to Vercel
vercel.com → New Project → Import your GitHub repo.

### 3. Add env vars on Vercel
Project Settings → Environment Variables. Add all three:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `ANTHROPIC_API_KEY` (server-only — do NOT add the VITE_ prefix)

### 4. Point feudme.com at Vercel
Project Settings → Domains → Add `feudme.com` and `www.feudme.com`. Follow Vercel's DNS instructions.

## Flow
1. Creator visits `/`, enters motion + corner name, picks side A or B
2. Gets redirected to `/d/[share_token]` and sees the "awaiting opponent" screen
3. Copies link and sends to opponent
4. Opponent lands at same URL, enters their name, picks the remaining side → debate begins
5. Turns alternate. After each turn, `/api/referee` runs and inserts a ruling. Supabase Realtime pushes both the turn and the ruling to both devices live.
6. No winner is ever declared.

## What's not built yet (intentionally punted)
- Accounts / auth / debate history
- Rate limiting on the referee endpoint (watch your API spend)
- Moderation layer for abusive content
- Share image generation (OG card for Twitter/LinkedIn previews)
- End-of-debate summary view
- Mobile-specific polish

These are the logical next milestones once the core flow is validated with real users.

## Watch out for
- The MVP RLS policies in `schema.sql` are permissive on purpose — anyone with the share link can read/write. Fine for launch, but tighten before scaling.
- Referee calls cost ~$0.01–0.03 each on Claude Sonnet 4. A viral debate with 20 turns = ~$0.40. Not scary, but add rate limits before the first viral hit.
