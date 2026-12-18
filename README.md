<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/606b816b-61d2-4421-838c-f33ecb70c780

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Visit statistics

The site records anonymous visits in its own Postgres database and shows them on `/stats`, behind a password.

1. In Vercel, open the project, then Storage, and create a free Neon Postgres database connected to it. This sets `DATABASE_URL`.
2. Add `STATS_PASSWORD` (at least 12 characters) to the Production environment variables.
3. Redeploy. The tables are created on first use.

Without both variables `/stats` stays closed, and without a database nothing is recorded. Visits are deleted after 180 days.
Signing in on `/stats`, or opening the site once with `?notrack`, leaves that browser's own visits out.
Add `?utm_source=name` to a link to see which visits came through it.

The browser side is in `lib/track.ts`, the endpoint in `app/api/track`, and the database code in `lib/server`.
