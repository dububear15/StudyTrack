# Architecture & Design Decisions (`DECISIONS.md`)

Plain-English notes explaining *why* StudyTrack is built the way it is, so it is easy to defend during the oral exam or video walkthrough.

---

## 1. Keep Supabase as the Backend
- **Why:** The project already had `@supabase/supabase-js` and an initial `tasks` RLS schema. Keeping it avoided throwing away working code while letting us focus on fixing real gaps: relational tables (`profiles`, `subjects`, `tasks`), matching `CHECK` constraints, session persistence, timeouts, and friendly errors.
- **Security model:** Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are used in the app. Every table revokes `anon` access and enforces Row Level Security (`auth.uid() = user_id` or `auth.uid() = id`). Tasks also verify that any linked `subject_id` belongs to the same user.

## 2. Service Layer (`src/services/`) Instead of Database Calls in Screens or Contexts
- **Files:** `supabase.ts`, `authApi.ts`, `tasksApi.ts`, `device.ts`.
- **Why:** Screens only display UI and handle user taps. If we ever change a column name, switch error wording, or add caching, we edit one service file instead of hunting through 10 screens. It also makes mocking `fetchTasks` in `TasksScreen.test.tsx` straightforward.

## 3. Session Persistence with `AsyncStorage` + Request Timeout
- **Decision:** Enabled `persistSession: true` and `autoRefreshToken: true` with `AsyncStorage`, wrapped every network call in `withTimeout(promise, 12000)`, and added `isAuthExpiredError()` + `toFriendlyError()`.
- **Why:** Previously `persistSession: false` logged users out every time they closed the app. Now sessions survive restarts, slow networks fail after 12 seconds instead of hanging forever, and expired tokens cleanly clear local session state and redirect back to Login with a message.
- **Known trade-off:** `AsyncStorage` is unencrypted on device (whereas `expo-secure-store` has a ~2048-byte limit that Supabase sessions can exceed). A future improvement is encrypting the payload with a key stored in `expo-secure-store` (or removing the unused `expo-secure-store` dependency if keeping `AsyncStorage`).

## 4. Where Each Kind of State Lives (No Duplicates)
- **`AccountContext` (`useAccount`):** Holds the signed-in `profile`, `signedIn`, `ready`, and `sessionMessage`. Guarded hook throws a clear error if used outside `AccountProvider`.
- **`TaskContext` (`useTasks`):** Holds the user's cloud-synced `tasks`, `loading`, `refreshing`, `error`, and CRUD actions. Keeps data screens showing real loading/error/Retry/empty states.
- **`useFilterStore` (Zustand + AsyncStorage):** Holds `searchQuery`, `statusFilter`, and `typeFilter` (`studytrack:filters:v1`). Reading individual slices with selectors keeps re-renders small and preserves filters across app restarts.
- **`useProfileStore` (Zustand + AsyncStorage):** Holds the local profile photo URI and scheduled notification IDs (`studytrack:profile:v1`).
- **Why not TanStack Query yet?** Adding it mid-way without changing the user's working Context architecture would duplicate task state. `TaskContext` already exposes `loading`, `refreshing`, `error`, and `refreshTasks`. If expanding StudyTrack later, replacing `TaskContext`'s fetch logic with TanStack Query (`useQuery`/`useMutation`) is the cleanest next step.

## 5. Strict TypeScript & Pure Utility Functions
- **Decision:** Enabled `"strict": true` in `tsconfig.json`, `@/*` path alias, and Expo Router `typedRoutes: true`. Zero `any` in `src/`.
- **Why:** Moving `filterTasks`, `validateTaskInput`, `findDuplicateTask`, and date helpers into `src/utils/` lets us test business logic directly in Node with Jest in milliseconds, without rendering UI.
- **Duplicate task check (`findDuplicateTask`):** Instead of silently duplicating tasks, `AddTaskScreen` shows a non-blocking warning banner when an open task matches the same title, subject, and due date.

## 6. Inline Form Validation + Database Validation
- **Decision:** Both `validateTaskInput()` in the app and `CHECK` constraints in `supabase/schema.sql` enforce the exact same rules: non-empty trimmed title (≤160), non-empty trimmed subject (≤80), `YYYY-MM-DD` due date, description ≤500 chars, valid type/priority, and study time **5–720 minutes**.
- **Why:** App validation gives instant red messages right under each field (better UX than `Alert.alert`), while database validation protects data integrity even if someone bypasses the app.

## 7. Runtime Device Permissions Only When Needed
- **Decision:** Profile photo (`expo-image-picker`) and local reminders (`expo-notifications`) never ask for permission on app launch. Each checks current permission first, handles `granted`, `denied`, and `blocked` (`canAskAgain === false` with an **Open Settings** button), and turns off unused `microphonePermission` in `app.json`.
- **Why:** Users trust apps more when permissions are explained by the action they just tapped, and denying a permission never crashes or locks up the app.

## 8. Performance Optimization & How to Measure It
- **Changes made:**
  1. Replaced `ScrollView + .map()` with `FlatList` + stable `keyExtractor` on `HomeScreen`, `TasksScreen`, and `CalendarScreen`.
  2. Wrapped `TaskCard` in `React.memo`.
  3. Wrapped list handlers (`handleToggle`, `handleEdit`, `handleRemind`, `confirmDelete`, `renderTaskItem`) in `useCallback` and tuned `FlatList` (`initialNumToRender={8}`, `maxToRenderPerBatch={8}`, `windowSize={5}`).
- **How to measure before vs. after:**
  1. Temporarily add `console.count('TaskCard render')` at the top of `TaskCard`.
  2. Open **My Tasks** with 10+ tasks and toggle a filter or type in the search box.
  3. Compare total render counts with `React.memo` removed vs. enabled — memoized cards whose props didn't change skip re-rendering, and off-screen items stay unmounted.
  4. Remove the temporary `console.count` after recording the numbers.

## 9. Small Cleanup & Future Work
- Deleted old `.js` files in `src/`, deleted unused `src/lib/supabase.js`, and removed the empty `src/navigation/` folder.
- **Future improvements:**
  - Add real `subjects` management UI (rename/color-code subjects already stored in `public.subjects`).
  - Support uploading profile photos to Supabase Storage so photos sync across devices.
  - Replace the 5-second test reminder delay with a real date/time picker for scheduled reminders.
  - Consider removing `expo-secure-store` if sticking with `AsyncStorage`, or wiring an encrypted `SecureStore` key adapter.
  - Remove `tmp/brief-review/` before making the repository public for grading.
