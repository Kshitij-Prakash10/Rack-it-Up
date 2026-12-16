# Vercel setup — what's configured and what's left

Project: `smartjourney_ai` (team `ssg-8055`) · Production URL: **https://smartjourneyai-one.vercel.app**

The app deploys with **zero required settings**: without any variables it runs in rule-based mode, guests can use everything, and sign-in buttons say they aren't set up. Each variable below switches on one feature. Check what's on at `/api/health` (`accounts`, `google`, `provider`) or on the in-app **Settings → This deployment** card.

## Already configured (16 Dec 2026)

| Variable | Environments | Status |
|---|---|---|
| `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` | Production, Preview | ✅ Set by the Turso integration — username accounts and data sync work |
| `AUTH_URL` = `https://smartjourneyai-one.vercel.app` | Production | ✅ Fixed redirect origin for Google sign-in |

## To switch on "Continue with Google" (≈5 minutes, needs your Google account)

1. Open **Google Cloud Console → APIs & Services → OAuth consent screen**. Choose **External**, app name "SmartJourney AI", your support email, and add the scopes `openid`, `email`, `profile`. While the app is in *Testing*, add the Google accounts that may sign in as test users (or publish the app).
2. Go to **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorised JavaScript origin: `https://smartjourneyai-one.vercel.app`
   - Authorised redirect URI: `https://smartjourneyai-one.vercel.app/api/auth/google/callback`
   - For local testing also add `http://localhost:3000/api/auth/google/callback`.
3. Copy the **Client ID** and **Client secret** into Vercel → `smartjourney_ai` → **Settings → Environment Variables** (Production; Preview only if you also register the preview URL):
   - `GOOGLE_CLIENT_ID` — type *Encrypted*
   - `GOOGLE_CLIENT_SECRET` — type *Sensitive*
4. Redeploy production (Deployments → … → Redeploy). `/api/health` should now show `"google": true`.

Preview deployments get a new URL each time; Google only accepts registered redirect URIs, so test Google sign-in on production (username sign-in works everywhere).

## Optional

| Variable | What it does |
|---|---|
| `GOOGLE_GENERATIVE_AI_API_KEY` / `GROQ_API_KEY` / `OPENAI_API_KEY` / `OPENROUTER_API_KEY` | Live AI parsing and explanations (otherwise rule-based). One is enough. |
| `DEMO_MODE=true` | Serve saved answers for a live demo with no LLM calls. |
| `RATE_LIMIT_PER_10MIN` | Per-IP API limit (default 60). |

Never prefix any of these with `NEXT_PUBLIC_`, and never commit them.
