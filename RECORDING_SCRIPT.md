# StudyTrack Video Recording Script (Target: ~16–18 minutes, Max: 20 min)

> **Recording rules checklist:**
> - Keep your **webcam visible in a corner** during the introduction AND every coding/explanation segment.
> - Do **not** show `.env`, API keys, Supabase `service_role` keys, passwords, or Expo tokens on screen.
> - Show the **phone / emulator** clearly and speak in your own words.

---

## 0:00 – 1:30 | 1. Introduce Yourself & StudyTrack
- Show your face clearly, state your **full name**, **section**, and **IT 313**.
- Explain what **StudyTrack** does in 1–2 sentences: helps students track assignments, quizzes, exams, readings, and study sessions with cloud sync, weekly planning, progress tracking, profile photos, and local reminders.
- Show the custom StudyTrack icon & splash screen briefly.

## 1:30 – 3:30 | 2. Architecture & State Approach
- Show the folder structure in VS Code:
  - `src/app/` (Expo Router routes & typed params)
  - `src/screens/` & `src/components/` (`TaskCard`, `StatusView`, `FormField`, `ErrorBoundary`)
  - `src/context/` (`AccountContext`, `TaskContext`)
  - `src/store/` (`useFilterStore`, `useProfileStore` — Zustand + AsyncStorage)
  - `src/services/` (`supabase.ts`, `authApi.ts`, `tasksApi.ts`, `device.ts`)
  - `src/utils/` (`taskDates.ts`, `taskFilters.ts`)
  - `supabase/schema.sql` & `__tests__/`
- Walk through the **Mermaid diagram** in `README.md` and explain *where each state lives and why*:
  - Auth session → `AccountContext`
  - Cloud tasks → `TaskContext` (with loading, refreshing, error, Retry)
  - Search/filters & profile photo/reminders → persisted Zustand stores

## 3:30 – 8:30 | 3. Code Walkthrough (Stages 1–6 Highlights)
Keep your webcam in the corner and explain each piece clearly:
1. **Backend & Schema (`supabase/schema.sql`):** Show `profiles`, `subjects`, `tasks` relationships, `CHECK` constraints (5–720 min, `YYYY-MM-DD`, max 500 chars), and RLS policies scoped to `auth.uid()`.
2. **Services Layer (`src/services/supabase.ts` & `tasksApi.ts`):** Show `persistSession: true`, 12-second `withTimeout`, `isAuthExpiredError`, `toFriendlyError`, and automatic `subject_id` lookup/creation.
3. **UI, Lists & Form Validation (`TasksScreen.tsx`, `AddTaskScreen.tsx`):** Show `FlatList` + `RefreshControl`, `StatusView` (loading/error/Retry/empty), inline `FormField` errors, and `findDuplicateTask` warning.
4. **Device Features (`src/services/device.ts`, `ProfileScreen.tsx`):** Show how camera/library/notification permissions are requested *only when tapped*, handling Deny and Blocked (`Open Settings`).
5. **Performance (`TaskCard.tsx`):** Show `React.memo`, `useCallback`, and `FlatList` tuning (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`).

## 8:30 – 9:30 | 4. GitHub Repository & Commit History
- Open `https://github.com/dububear15/StudyTrack` (read the URL out loud).
- Show the commit history proving incremental progress across stages.
- Point out `.env.example` is committed while `.env` is ignored by `.gitignore`.

## 9:30 – 15:00 | 5. Live Full App Demonstration
1. **Auth & Protected Routes:** Open app → Register / Sign in with **Account A**. Show validation errors on empty/bad email first.
2. **CRUD & Duplicate Warning:** Add a task (show inline errors on blank Save, then valid save with due date & study time). Try typing the same task again → show the yellow duplicate warning banner. Edit it, mark it complete, and delete one task (showing the confirmation dialog).
3. **Search, Filters & Persistence:** Search and pick a status/type filter on **Tasks**. Close and reopen the app completely → confirm **both the session and filters survive restart**.
4. **Weekly Planner & Progress:** Show `CalendarScreen` (tap days, jump to Today, add from planner) and `ProgressScreen` (completion %, 7-day chart, on-time rate, subject bars).
5. **Device Features:**
   - **Profile Photo:** Tap **Choose photo** (deny once to show friendly message, then allow and pick a cropped photo; close/reopen to show it persists).
   - **Study Reminder:** Tap the **bell icon** on an open task → allow permission → receive the 5-second local notification (tap again to show canceling).
6. **Two-Account RLS Proof:** Log out of Account A → sign in with **Account B** → confirm Account B sees **zero** tasks from Account A. Briefly show the RLS policies in Supabase Dashboard (without exposing keys!).
7. **Offline & Retry Proof:** Turn on **Airplane Mode** → pull down to refresh → show the friendly **Retry** error card → turn internet back on → tap **Retry** → tasks reload.
8. **Automated Checks & APK:**
   - Run `npm test -- --watchAll=false` (3 suites, 9 tests pass) and `npm run typecheck` (0 errors) in the terminal.
   - Show the **EAS Build** page (hide any secrets) and open the **installed APK** on your Android phone with no dev server running.

## 15:00 – 16:30 | 6. Discuss a Real Bug & Fix
- Explain the real **RNTL v14 + `TasksScreen.test.tsx`** bug from `README.md` using **Reproduce → Locate → Explain → Fix**:
  - Unawaited `render`/`fireEvent` in RNTL v14
  - Unstable `handleSessionExpired: jest.fn()` causing a double `fetchTasks()` call
  - Fixed by awaiting async calls, hoisting the mock function, and adding `"types": ["jest"]` to `tsconfig.json`.
- Briefly mention fixing the `ProgressScreen` bug where missing `completedAt` defaulted to `1970-01-01` ("on time").

## 16:30 – 17:30 | 7. Conclusion
- Summarize the journey from the initial JavaScript prototype to a strict TypeScript, cloud-synced, tested StudyTrack app with a custom icon, splash screen, and EAS APK.
- Share 2 honest future improvements: Supabase Storage for syncing profile photos across devices and a real date/time picker for scheduled reminders.
