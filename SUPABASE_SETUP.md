# Connect StudyTrack to Supabase

StudyTrack uses Supabase Auth for accounts and PostgreSQL tables (`profiles`, `subjects`, and `tasks`) for cloud-synced study tasks.

## Set up the Supabase project

1. Create a free project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open the **SQL Editor**, paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**. This creates:
   - `public.profiles` (1-to-1 with `auth.users`, auto-created on sign up)
   - `public.subjects` (1-to-many with `auth.users`, referenced by tasks)
   - `public.tasks` (belongs to a user and links to `public.subjects` via `subject_id`)
   - Input validation `CHECK` constraints matching the app (non-empty title/subject, max 500-char description, `YYYY-MM-DD` due date, valid type/priority, study time 5–720 minutes)
   - Row Level Security (RLS) policies so each signed-in user can only read, insert, update, or delete their own data
3. In the project's **Connect** dialog (or **Settings → API**), copy the **Project URL** and **Publishable key** (or legacy `anon` public key). **Never** put a `service_role` or secret key in the app.
4. Copy `.env.example` to `.env` in the project root and fill in both values:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```

5. In Supabase **Authentication → Providers**, keep **Email** enabled. For faster testing during development/demo, you can temporarily disable **Confirm email** (or confirm each account from your inbox before signing in).
6. Restart Expo with cache cleared: `npx expo start -c`.

## Session persistence & offline behavior

- Sessions persist across app restarts using `AsyncStorage` (`persistSession: true`, `autoRefreshToken: true`).
- If a session expires, StudyTrack clears the invalid session cleanly and sends the user back to the Login screen with a friendly message.
- Network requests time out after 12 seconds and convert offline, timeout, and database errors into plain-English messages instead of crashing.
- On sign out, the locally cached profile and in-memory tasks are cleared.

## Existing on-device data

Accounts from an old local-only prototype cannot be transferred to Supabase. Each user creates a cloud account. Locally saved tasks under `studytrack.tasks.v1` are imported once into the first cloud account that signs in on that device (and retried if the import fails).

## Configuration and security

- `.env` is ignored by Git (only `.env.example` is committed).
- Expo embeds `EXPO_PUBLIC_` variables into the client bundle, so only the project URL and publishable key belong there.
- Database privacy is enforced by Row Level Security in `supabase/schema.sql`, not by hiding keys.
- When building an APK with EAS, add the same two `EXPO_PUBLIC_` variables to your EAS environment / `eas.json` build profile.
