# Connect StudyTrack to Supabase

StudyTrack uses Supabase Auth for accounts and a PostgreSQL `tasks` table for cloud-synced study tasks.

## Set up the Supabase project

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. In the project's SQL Editor, run the contents of [`supabase/schema.sql`](./supabase/schema.sql). This creates the tasks table and row-level security policies so each account can only access its own tasks.
3. In the project's Connect dialog, copy the **Project URL** and **Publishable key**. A publishable key (or legacy `anon` key) is intended for app use with row-level security enabled. Never put a `service_role` or secret key in this app.
4. Copy `.env.example` to `.env` in the project root and fill in those two values:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```

5. In Supabase Authentication settings, enable email/password sign-in. If email confirmation is on, users must confirm their email before signing in. Then restart Expo with `npx expo start -c`.

The app intentionally does not persist the authentication session between app launches; users sign in again when they reopen it.

## Existing on-device data

Accounts and passwords from the old local-only prototype cannot be transferred to Supabase. Each person must create a new cloud account. Existing locally stored tasks are imported into the first cloud account that signs in on that device; the import is retried if it fails.

## Configuration and security

`.env` is ignored by Git. Expo embeds `EXPO_PUBLIC_` variables in the client bundle, so only use the Supabase project URL and publishable key there. Row-level security in `supabase/schema.sql` is required to keep task data private.
