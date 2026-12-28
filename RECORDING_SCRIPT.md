# StudyTrack Final Recording Script (Target: ~16–18 minutes, Max: 20 min)

Follows **Section 2** of the *IT 313 Final Mobile App Project: Scoring Rubrics* PDF word-for-word.

> **Recording rules checklist (from PDF page 2):**
> - **Maximum length:** 20 minutes. Edit out dead air, loading waits, and retakes.
> - **Direct screen recording** (phone screen recording / emulator window + laptop screen recording). **Do NOT point a camera at a monitor** (use a camera only to show the app on a real phone or camera feature if needed).
> - **Resolution:** at least **720p** — app text, code, and terminal output must be readable.
> - **Clear voice narration** (no background music covering your voice). If working in a team, **each member narrates the part they built**.
> - **Add a short caption / title card** on screen at the start of **each functionality**.
> - **Privacy & security:** Do **NOT** show `.env`, API keys (`sb_publishable_...`, `service_role`), `eas env:list` output, passwords, or tokens. Use a **demo account**.
> - **File name format:** `IT313_FinalProject_TeamName_StudyTrack`
> - **Submission form (Villanueva Campus):** `https://forms.gle/tRciekgfVMsmnRS17`
> - **Upload:** YouTube (**Unlisted**, not Private) or Google Drive (Anyone with the link can view). Paste the **Functionality Log** table from `README.md` into the video description too!

---

## 1. Introduce the Team and the App (`0:00 – 1:15`)
*Caption: `Introduction`*
- State the app name (**StudyTrack**), the problem it solves (students juggling assignments, quizzes, exams, readings, and study sessions across scattered notes), and who it is for (college/high school students).
- State your name (and each teammate's name + the exact part they built, if working as a team).

---

## 2. Start from a Clean State (`1:15 – 2:00`)
*Caption: `Clean Launch (Installed APK)`*
- Show the **installed StudyTrack APK** on your Android phone (with **no dev server running** — NOT Expo Go).
- Show the custom blue **StudyTrack graduation-cap app icon** on your home screen.
- Open the app and briefly show the **`#2864E8` splash screen**.
- Start **signed out** (or from a fresh install) so no previous data is on screen.

---

## 3. Demonstrate Every Functionality, One at a Time (`2:00 – 12:30`)
*(Say the feature name out loud and show a short caption/title card before each item.)*

1. **`Sign Up, Sign In & Form Validation`**
   - Tap **Get Started** → submit blank Register form to show **inline field errors** (name, invalid email, short password, mismatch).
   - Register/sign in with **Demo Account A**. Show **Welcome → Login → Register** back navigation works.
2. **`Create Task, Validation & Duplicate Warning`**
   - Tap center **`+`** button → tap **Save Task** blank to show inline red errors under Title and Subject.
   - Try study time `2` to show the **5–720 min** rule (matching the SQL `CHECK` constraint).
   - Fill out and save a valid task (e.g., *IT 313 Final Review*, Quiz, due today, 45 min).
   - Open **Add Task** again and type the same title/subject/date to show the **yellow duplicate-task warning banner**.
3. **`Edit, Complete & Delete Task`**
   - Edit the task (change priority or notes) and save.
   - Mark one task complete on **Home** and delete another (show the **confirmation dialog**).
4. **`Shared State Across Screens`**
   - Show how marking a task complete on **Home** immediately updates:
     - the **Tasks** tab badge count
     - **My Tasks** list
     - **Weekly Planner** (`Calendar`)
     - **Progress** completion %, 7-day chart, on-time rate, and subject bars
     - **Profile** stats (`Open / Completed / Overdue`)
   - Navigate between every screen and show **back buttons** work everywhere.
5. **`Search & Persisted Filters`**
   - On **Tasks**, search a word and select status + type filters.
   - Close the app completely and reopen it → prove **both the login session and filters stayed saved**.
6. **`Backend Persistence & Row Level Security (Supabase)`**
   - Open the Supabase Dashboard (hide keys!) → show your new rows inside `tasks`, `subjects`, and `profiles`.
   - Log out of Account A (show the **confirmation modal**), sign in with **Demo Account B** → prove Account B sees **0** tasks and **no profile photo** from Account A.
7. **`Loading, Empty & Error States + Retry`**
   - Show an **empty state** (e.g., Account B with 0 tasks, or a search with no matches).
   - Show a **loading state** briefly when refreshing/signing in.
   - Turn on **Airplane Mode** → pull down to refresh on **Tasks** → show the friendly **error card with Retry** → turn Wi-Fi back on → tap **Retry** → tasks reload.
8. **`Device Feature: Profile Photo (Allowed & Denied)`**
   - Open **Profile** → tap **Choose photo** (deny permission once first to show the **friendly notice**, then allow and crop a square photo — also mention/show **Take photo** with camera).
   - Close and reopen the app to show the photo persists per user account.
9. **`Device Feature: Local Study Reminders (Allowed & Denied)`**
   - Tap the **bell icon** on an open task (or **Settings → Study Reminders**) → show permission asked *only when tapped*.
   - Show denied notice (or briefly explain if already granted) and then **Allow** → wait **5 seconds** for the heads-up notification banner to appear!
10. **`Settings, Dark Mode & Profile`**
    - Flip the **Theme** switch **ON** (Dark Mode) and **OFF** (Light Mode) — confirm smooth switch both ways.
    - Open **About StudyTrack** and **App Version** modals.
    - Briefly show **Edit Profile** (name update + password eye toggle icons).

---

## 4. Show Evidence of Quality and the Repository (`12:30 – 16:30`)

1. *Caption: `Automated Tests & Type Check`*
   - Run in VS Code terminal (readable ≥720p):
     ```powershell
     npm test -- --watchAll=false
     npm run typecheck
     ```
   - Briefly explain what each of the 3 test suites proves (`taskFilters.test.ts` unit tests, `TaskCard.test.tsx` component test, `TasksScreen.test.tsx` mocked backend + Retry test).
2. *Caption: `Performance Optimization (Before & After)`*
   - Show `React.memo(TaskCard)`, `useCallback` handlers, and `FlatList` tuning (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`).
   - Show your **before vs. after render count** result (measured using a temporary `console.count('TaskCard render')` while typing in Search or switching filters).
3. *Caption: `EAS Build Page`*
   - Open `https://expo.dev/accounts/ponieexoxo/projects/studytrack` → show the completed **preview APK build** matching the app installed on your phone *(do NOT open environment variable secret values)*.
4. *Caption: `GitHub Repository & History`*
   - Open `https://github.com/dububear15/StudyTrack` → read the URL aloud.
   - Show the **commit history** and **Insights → Contributors** page.
   - Confirm the code in the repo matches the installed APK and `.env` is NOT committed (only `.env.example`).
   - Briefly mention the **architecture diagram** in `README.md` and `DECISIONS.md`.

---

## 5. Close (`16:30 – 17:30`)
*Caption: `Limitations & Next Features`*
- State honest **known limitations** (e.g., profile photos are stored locally per device rather than in Supabase Storage; study reminders use a quick 5-second delay instead of a full reminder date/time picker; `expo-secure-store` is unused because `AsyncStorage` persists sessions).
- Share **next features** you would build (Supabase Storage photo sync across devices, custom reminder date/time scheduling, dedicated Subjects color-management screen, encrypted session key adapter).
- Thank the instructor and close cleanly.
