# TankSplit — Fuel Expense Tracker

Split fuel costs with your riding group. Splitwise-style running balances,
Telegram notifications, installable as a PWA. Built for zero hosting cost.

## Stack

- React + TypeScript + Vite + Tailwind CSS v4 + Framer Motion
- Supabase (Postgres + Auth + Edge Functions) — free tier
- Telegram Bot API — free
- Vercel — free tier

---

## 1. Local setup

```bash
npm install
cp .env.example .env   # fill in values from step 2 below
npm run dev
```

## 2. Supabase project (free, no credit card)

1. Go to [supabase.com](https://supabase.com) → New project. Pick any name/region, free plan.
2. Once created: **Project Settings → API** → copy the **Project URL** and **anon public key** into your `.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
3. **SQL Editor** → paste the contents of `supabase/schema.sql` → Run.
4. **Authentication → Providers → Google** → toggle on.
   - You'll need a Google OAuth Client ID/Secret from [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (OAuth consent screen → Web application).
   - Authorized redirect URI: use the callback URL Supabase shows you on that screen (looks like `https://xxxx.supabase.co/auth/v1/callback`).
   - Paste the Google Client ID + Secret into the Supabase provider settings.
5. **Authentication → URL Configuration** → add your local (`http://localhost:5173`) and eventual Vercel URL to **Redirect URLs**.

## 3. Telegram bot (free)

1. Open Telegram, message **[@BotFather](https://t.me/BotFather)**.
2. Send `/newbot`, follow the prompts, get your **bot token** (looks like `123456:ABC-DEF...`).
3. Note the bot's `@username` → put it in `.env` as `VITE_TELEGRAM_BOT_USERNAME`.

### Deploy the two Edge Functions

Install the Supabase CLI once: `npm install -g supabase`

```bash
supabase login
supabase link --project-ref <your-project-ref>   # from Project Settings > General

supabase secrets set TELEGRAM_BOT_TOKEN=123456:ABC-DEF...

supabase functions deploy telegram-webhook --no-verify-jwt
supabase functions deploy notify-expense
```

### Point Telegram at your webhook

```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://<your-project-ref>.supabase.co/functions/v1/telegram-webhook"
```

### Wire up server-side notifications (recommended)

Run `supabase/triggers.sql` in the SQL Editor — but first edit the two
placeholder lines near the top with your real function URL and
**service role key** (Project Settings → API → `service_role` secret,
never expose this in the frontend).

This makes every new expense/settlement automatically ping Telegram via a
Postgres trigger, with no client-side call needed.

## 4. Deploy to Vercel (free)

1. Push this repo to GitHub.
2. [vercel.com](https://vercel.com) → New Project → import the repo. Vercel auto-detects Vite.
3. Add the same three env vars from your `.env` in **Project Settings → Environment Variables**.
4. Deploy. Then go back to Supabase **Authentication → URL Configuration** and add your `*.vercel.app` URL to redirect URLs.

## 5. Try it

- Open the deployed URL on your phone → you'll see the "Install TankSplit" prompt once → add to home screen.
- Sign in with Google, create a group.
- Tap **Invite** on the group screen to copy its code, send it to your friends (WhatsApp/Telegram — whatever), and they tap **Join an existing group** on their Groups screen and paste it.
- Log a fuel expense, pick who it's split between, watch the balance gauge move.
- Connect Telegram from the group screen to get notified on every new expense.

## Project structure

```
src/
  components/     InstallPrompt, AddExpenseModal, BalanceGauge
  context/        AuthContext (Google OAuth via Supabase)
  lib/            supabase client, database types, balance math, data hooks
  pages/          Login, Groups, GroupDetail, Stats, TelegramConnect
supabase/
  schema.sql      tables + RLS policies + group_balances view
  triggers.sql    pg_net trigger -> notify-expense Edge Function
  functions/
    telegram-webhook/   handles /start <code> account linking
    notify-expense/     sends the Telegram message on new activity
```
