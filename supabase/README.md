# Supabase setup

1. Create a Supabase project and open SQL Editor.
2. Run supabase/migrations/20261213_saved_trips.sql.
3. In Project Settings → API, copy the Project URL and the publishable key (or legacy anon key).
4. Put them in .env.local as NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
5. In Authentication → URL Configuration, set the local site URL to http://localhost:3000 and add http://localhost:3000/auth/callback to Redirect URLs. Add your deployed domain's matching callback URL before production.
6. In Authentication → Providers → Email, enable email/password. Email confirmation is recommended for deployment.

Passwords are stored and verified by Supabase Auth. The app uses only the publishable key in browser and server code; row level security limits each account to its own saved trips. Never add a service-role key to the app or commit .env.local.
