# StudyTrack

StudyTrack is an Expo / React Native mobile app that helps students plan assignments, quizzes, exams, readings, and study sessions with cloud sync, reminders, and progress tracking.

---

## Screenshots

*(Add your phone or emulator screenshots inside `docs/screenshots/` before final submission.)*

| Welcome / Login | Home | My Tasks | Weekly Planner | Add Task | Profile |
| :---: | :---: | :---: | :---: | :---: | :---: |
| `docs/screenshots/login.png` | `docs/screenshots/home.png` | `docs/screenshots/tasks.png` | `docs/screenshots/calendar.png` | `docs/screenshots/add-task.png` | `docs/screenshots/profile.png` |

---

## Features (User Point of View)

- **Accounts & Security:** Sign up, sign in, update profile/password, and log out using Supabase Auth. Sessions stay signed in after restarting the app, and protected screens automatically redirect signed-out or expired sessions to Login.
- **Full Task CRUD:** Create, view, edit, complete/uncomplete, and delete study tasks with confirmation dialogs, activity types (`assignment`, `quiz`, `exam`, `reading`, `study`), priority (`Urgent`, `Medium`, `No Rush`), due date picker, estimated study time (5–720 min), and notes (up to 500 chars).
- **Search & Filters:** Search tasks by title, subject, or description and filter by status (`All`, `Today`, `Upcoming`, `Overdue`, `Completed`) and activity type. Filters are saved on the device so they survive restarts.
- **Duplicate Task Warning:** Warns you before saving an open task with the same title, subject, and due date (while still letting you save if intentional).
- **Weekly Planner:** Browse tasks day by day across weeks, jump to Today, add a task pre-filled for the selected date, and review undated backlog tasks.
- **Progress Dashboard:** View overall completion percentage, open/overdue counts, accurate on-time completion rate (ignoring completions without valid timestamps), 7-day completion bar chart, and per-subject progress bars.
- **Device Features:**
  - **Profile Photo:** Pick from gallery or take a square-cropped photo with the camera (stored per user account). Permissions are asked *only when tapped*, with friendly handling for Deny and Blocked (**Open Settings**).
  - **Study Reminders:** Schedule or cancel a local 5-second notification on any open task (or from Settings). Requests permission *only when tapped*, uses a high-importance Android channel, handles Deny/Blocked, and auto-clears when fired, completed, or deleted.
- **Settings & Personalization:** Working **Dark Mode / Light Mode** toggle saved across restarts, in-app **About StudyTrack** and **App Version** modals, and per-user profile stats (`Open`, `Completed`, `Overdue`), password visibility toggles, and logout confirmation modal.
- **Offline & Error Resilience:** Loading, empty, and error cards with a **Retry** button and pull-to-refresh on all data screens (`Home`, `Tasks`, `Weekly Planner`, `Progress`), a 12-second request timeout, plain-English error messages, Web-safe alert/confirm helpers, and an app-wide `ErrorBoundary`.

---

## Tech Stack

| Tool | Purpose |
| :--- | :--- |
| **Expo SDK 58 & React Native 0.88** | Cross-platform mobile runtime and native module management |
| **TypeScript (`strict: true`)** | Static type safety across screens, services, stores, and routes (no `any`) |
| **Expo Router (Typed Routes)** | File-based stack, tab, and modal navigation in `src/app/` |
| **Supabase (Auth + PostgreSQL)** | User accounts, relational tables (`profiles`, `subjects`, `tasks`), and Row Level Security |
| **Zustand + AsyncStorage** | Persisted client state for task filters (`studytrack:filters:v1`), profile photo URI, and reminder IDs (`studytrack:profile:v1`) |
| **React Context** | Shared auth session (`AccountContext`) and cloud tasks state (`TaskContext`) with guarded hooks |
| **expo-image-picker** | Camera and photo library profile photo picker with runtime permission handling |
| **expo-notifications** | Local study reminder notifications with Android channel setup and cancel support |
| **@react-native-community/datetimepicker** | Native date picker for task due dates on iOS and Android |
| **expo-splash-screen** | Branded splash screen configuration (`#2864E8` + custom icon) |
| **Jest, jest-expo & RNTL** | Automated unit, component, and screen tests |
| **EAS Build** | Cloud Android APK build and environment variable injection |

---

## Architecture Diagram

```mermaid
flowchart TD
    subgraph Screens["Expo Router Screens (src/app -> src/screens)"]
        Auth["Auth Stack: Welcome, Login, Register"]
        Tabs["Tabs: Home, Tasks, Progress, Settings"]
        StackScreens["Stack / Modal: AddTask, Calendar, Profile"]
    end

    subgraph State["Shared State & Guards"]
        EB["ErrorBoundary"]
        AC["AccountContext (useAccount)"]
        TC["TaskContext (useTasks)"]
        FS["useFilterStore (Zustand + AsyncStorage)"]
        PS["useProfileStore (Zustand + AsyncStorage)"]
    end

    subgraph Services["Service Layer (src/services)"]
        SB["supabase.ts (client, timeout, error mapper)"]
        AA["authApi.ts (signUp, signIn, update, signOut)"]
        TA["tasksApi.ts (CRUD, subject FK, migration)"]
        DV["device.ts (camera, gallery, notifications)"]
    end

    subgraph External["Backend & Device"]
        SupaAuth["Supabase Auth"]
        SupaDB["PostgreSQL + RLS (profiles, subjects, tasks)"]
        Native["Android / iOS Permissions & Hardware"]
    end

    EB --> AC --> TC --> Screens
    Tabs --> FS
    StackScreens --> PS
    AC --> AA --> SB --> SupaAuth
    TC --> TA --> SB --> SupaDB
    StackScreens --> DV --> Native
    Tabs --> DV
```

---

## Navigation & Route Params

- **Root Stack (`src/app/_layout.tsx`):**
  - Auth routes (signed out): `welcome`, `login`, `register`
  - Protected routes (signed in): `(tabs)`, `add-task` (modal), `calendar`, `profile`
  - Typed redirect guard switches automatically between Auth and App stacks based on `AccountContext.signedIn`.
- **Bottom Tabs (`src/app/(tabs)/_layout.tsx`):** `Home`, `Tasks` (with open-task count badge hidden at 0), center `+` shortcut to `/add-task`, `Progress`, `Settings`.
- **Route Params (`src/app/add-task.tsx`):** Accepts optional typed params `{ taskId?: string; date?: string }` — only IDs/dates are passed, never full task objects.

---

## Setup Instructions

### Prerequisites Check
- Node.js LTS (tested with `v24.13.1`)
- Git (`2.53.0`)
- VS Code (recommended)
- Expo account (https://expo.dev) for EAS APK builds
- Supabase free account (https://supabase.com/dashboard)
- Android phone with Expo Go / preview APK, **or** Android Studio emulator

### 1. Clone and install
```bash
git clone https://github.com/dububear15/StudyTrack.git
cd StudyTrack
npm install
```

### 2. Set up Supabase
1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `profiles`, `subjects`, and `tasks` with foreign keys, `CHECK` constraints, triggers, and **Row Level Security (RLS)** policies.
3. In **Settings → API** (or **Connect**), copy your **Project URL** and **Publishable key**. Never use a `service_role` or secret key in the app.
4. Keep **Email** sign-in enabled under **Authentication → Providers**.

More details: [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md).

### 3. Configure environment variables
Copy `.env.example` to `.env` and fill in your public Supabase values:
```bash
cp .env.example .env
```
```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```
*(In PowerShell: `Copy-Item .env.example .env`)*

### 4. Start the app
```bash
npx expo start -c
```

### Demo Account
*(Create a demo account in your Supabase project before recording/submitting, and record only non-personal demo credentials here if required by your instructor. Never commit real passwords.)*
- Demo email: `demo@example.com` *(replace with your real test account email)*
- Demo password: `set in instructor submission form, not in Git`

---

## Running Checks & Tests

```bash
npm test -- --watchAll=false   # Run Jest unit, component, and screen tests
npm run typecheck              # Strict TypeScript check (tsc --noEmit)
npx eslint src                 # ESLint check across src/
```

Last verified output in this workspace:
- `npm test -- --watchAll=false`: **3 test suites, 9 tests passed**
- `npm run typecheck`: **0 errors**
- `npx eslint src`: **0 errors, 0 warnings**

---

## EAS Preview Build

- **Expo Project:** `https://expo.dev/accounts/ponieexoxo/projects/studytrack`
- **Preview APK Build URL:** *(paste the exact `eas build` URL here)*

```bash
# 1. Sign in to Expo
eas login

# 2. Link the project (already configured for @ponieexoxo/studytrack)
eas build:configure

# 3. Set public Supabase environment variables for the preview APK
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR_PROJECT_ID.supabase.co --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value YOUR_SUPABASE_PUBLISHABLE_KEY --environment preview --visibility plaintext

# 4. Build the installable preview APK
eas build --platform android --profile preview
```

---

## Functionality Log (Video Timestamps)

*(Update the `00:00` timestamps after editing your final recording, and paste this same table into your YouTube / Google Drive video description.)*

| Functionality | Shown at (minutes:seconds) | Presented by |
| :--- | :---: | :--- |
| Introduction (app, problem, target users, team) | `00:00` | Member name |
| Clean launch from installed APK (icon, splash, signed-out start) | `00:00` | Member name |
| Sign up, sign in & form validation | `00:00` | Member name |
| Add task (inline validation & duplicate warning) | `00:00` | Member name |
| Edit, complete & delete task (confirmation dialog) | `00:00` | Member name |
| Shared state sync (Home, Tasks badge, Weekly Planner, Progress) | `00:00` | Member name |
| Search & filters persisted after restart (Zustand + AsyncStorage) | `00:00` | Member name |
| Backend persistence & 2-account Row Level Security (Supabase) | `00:00` | Member name |
| Loading, empty & offline error state with Retry (Airplane Mode) | `00:00` | Member name |
| Device feature: Profile photo (permission allowed & denied) | `00:00` | Member name |
| Device feature: Local study reminder (5-sec notification) | `00:00` | Member name |
| Settings: Dark Mode toggle, About & Version modals, Profile stats & logout | `00:00` | Member name |
| Automated tests (`npm test`) & TypeScript check (`npm run typecheck`) | `00:00` | Member name |
| Performance optimization & before/after result | `00:00` | Member name |
| EAS build page & GitHub repository (commits & contributors) | `00:00` | Member name |
| Limitations & future improvements | `00:00` | Member name |

---

## Implementation Status Log

| Area | Status | Notes |
| :--- | :--- | :--- |
| Schema (`profiles`, `subjects`, `tasks`) + RLS + CHECK constraints | Configured in Supabase | Run from `supabase/schema.sql`; verify isolation with 2 accounts |
| Services layer (`supabase.ts`, `authApi.ts`, `tasksApi.ts`, `device.ts`) | Verified (types/lint) | No screen calls Supabase directly |
| Session persistence, timeout & expired-session redirect | Verified (types/lint) | Live-test with Airplane Mode on the APK |
| Loading / empty / error + Retry + pull-to-refresh on all data screens | Verified (tests + types/lint) | `TasksScreen` error + Retry covered by Jest |
| Strict TypeScript (no `any`) + Typed Routes | Verified (`tsc --noEmit`) | Zero errors across app and tests |
| Zustand persisted filters, dark mode, profile photo (per user) & reminders | Verified (types/lint/tests) | Uses `studytrack:filters:v1` & `studytrack:profile:v1` |
| Inline validation & duplicate-task warning | Verified (unit tests + types) | Covers `AddTask`, `Register`, `Login`, `Profile` |
| Profile photo (camera/library) & local reminders | Verified (types/lint) | Live-test Allow/Deny on installed Android APK |
| Unit, component & mocked screen tests (9 tests) | Verified (`npm test`) | All 3 suites passing |
| Performance (`React.memo`, `useCallback`, `FlatList` tuning) | Applied in code | Record before/after render count for the video |
| Custom icon, adaptive icon, splash screen & EAS preview APK | Installed on device | Paste final EAS build URL above |

---

## Debugging Story (Reproduce → Locate → Explain → Fix)

### Bug: `TasksScreen` tests failed with `TypeError: Cannot read properties of undefined (reading 'then')` and RNTL v14 async render errors
1. **Reproduce:** Ran `npm test -- --watchAll=false` after installing Jest and `@testing-library/react-native` v14. `TaskCard.test.tsx` threw `` `render` function has not been called `` and `TasksScreen.test.tsx` threw `Cannot read properties of undefined (reading 'then')` on `fetchTasks(userId)`.
2. **Locate:** Checked `node_modules/@testing-library/react-native/dist/render.d.ts` (line 16) and inspected `TaskContext.tsx` line 51 + `__tests__/TasksScreen.test.tsx` line 26.
3. **Explain:** Two causes stacked together:
   - In **RNTL v14**, `render` and `fireEvent` return **Promises** and must be `await`ed before reading `screen.*`.
   - In `TasksScreen.test.tsx`, `useAccount()` returned a brand-new `handleSessionExpired: jest.fn()` on every render. That changed `useEffect`'s dependency array inside `TaskProvider`, causing a second `fetchTasks()` call after `mockResolvedValueOnce` was already consumed (returning `undefined`).
   - Also, `tsconfig.json` didn't declare `"types": ["jest"]`, so `tsc --noEmit` flagged test globals.
4. **Fix:** Awaited `render` and `fireEvent` in tests, hoisted `const mockHandleSessionExpired = jest.fn()` outside the mock factory so its reference stays stable, switched `beforeEach` to `mockReset()`, mocked `expo-notifications` in `jest.setup.ts`, and added `"types": ["jest"]` to `tsconfig.json`. Re-ran `npm test` (9/9 passed) and `npx tsc --noEmit` (0 errors).

*(Secondary real bug caught in `ProgressScreen`: tasks missing `completedAt` defaulted to `new Date(0)` — 1970-01-01 — falsely counting them as "on time." Now filtered out unless both `dueDate` and a valid `completedAt` exist.)*

---

## Team Contribution Report

Git history in this repository (`git log --stat`) shows **one real contributor**:

- **Raphoncel Eduria (`raphoncele@gmail.com`)** — Project setup, StudyTrack screens/navigation, Supabase schema and backend integration, and final improvements. *(Update this section only if additional real teammates commit work.)*

---

## Before Final Submission Checklist

- [x] Copy `.env.example` → `.env` locally (never commit `.env` or any secret key).
- [x] Run `supabase/schema.sql` in Supabase (`profiles`, `subjects`, `tasks` created with RLS).
- [x] Build & install the Android preview APK via EAS.
- [ ] Commit & push `app.json` (linked to EAS) and paste the exact EAS build URL in this README.
- [ ] Verify RLS with **two** separate accounts, **Airplane Mode** error + **Retry**, **camera/library** Allow & Deny, and **5-second reminder** on the installed APK.
- [ ] Capture before/after render-count measurement for the `React.memo` optimization.
- [ ] Add real app screenshots to `docs/screenshots/`.
- [ ] Fill in video timestamps in the **Functionality Log** table above (and in the video description).
- [ ] Record your edited video (≤ 20 minutes), name it **`IT313_FinalProject_TeamName_StudyTrack`**, following [`RECORDING_SCRIPT.md`](./RECORDING_SCRIPT.md).
- [ ] Submit video link, GitHub link, and EAS build link via the Villanueva Campus Google Form: `https://forms.gle/tRciekgfVMsmnRS17`.
