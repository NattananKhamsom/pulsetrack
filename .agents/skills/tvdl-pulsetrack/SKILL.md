---
name: tvdl-pulsetrack
description: >-
  Complete system guide, invariants, calculation logic, database/RLS schema, and
  verification runbook for the Prototype of Training Volume Distribution Logger
  (TVDL / pulsetrack) Next.js + Supabase web application. Use whenever modifying
  features, fixing bugs, adding catalog exercises, updating Supabase migrations,
  touching volumeEngine.ts, or deploying pulsetrack to Vercel.
---

# TVDL / PulseTrack System Skill

This skill governs development on **Prototype of Training Volume Distribution Logger (`pulsetrack`)** — a Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS 4 + Supabase (PostgreSQL, Auth, RLS) + Vitest web app deployed on Vercel (`https://pulsetrack-blue.vercel.app`).

---

## 1. Non-Negotiable v4 Invariants (Check Before Every Edit)

1. **Non-judgmental scope (NFR-08):** The app measures *logged training volume* (sets) across 10 muscle groups and 3 intensity zones. NEVER add pass/fail statuses, red/green judgmental colors, alerts, exercise recommendations, rehab/injury/snooze modes, antagonist pair ratios, ACWR, Session RPE/ITL, or `canvas-confetti`.
2. **Exact arithmetic in engine (NFR-06):** `src/lib/services/volumeEngine.ts` must stay 100% pure (zero React/Supabase imports) and use `BigInt` exact rational arithmetic for zone boundaries, Brzycki 1RM, half-up rounding, and largest-remainder `zoneShare`. Never use floating-point comparisons for zone thresholds or rounding.
3. **Single source of truth for constants:** All zone cutoffs (`80%` / `70%`, `1–8` / `9–11` / `>= 12`), 10-group fixed order, goal references, citations, neutral zone colors, and UI disclaimers live strictly in `src/lib/constants/distributionConfig.ts`.
4. **Data minimization (NFR-07):** Collect only email, `training_goal` (`strength | hypertrophy | general_health`), optional `exercise_one_rms`, and workout sessions/sets. Never collect age, sex, body weight, experience level, or injury data.
5. **RLS integrity (P0-1):** System catalog exercises (`user_id IS NULL`) are added/edited ONLY via SQL migrations in `supabase/`. Client/Server Actions may only write exercises where `user_id = auth.uid()` and `exercise_muscles` owned by `auth.uid()`.
6. **Major changes:** Always ask the user before making large architectural, schema, or UX changes.

---

## 2. Codebase Map (`pulsetrack/`)

| Area | Key Files |
|---|---|
| Pure Engine & Constants | `src/lib/constants/distributionConfig.ts`, `src/lib/services/volumeEngine.ts`, `src/lib/services/volumeAdapter.ts` |
| Unit Tests (26 cases) | `src/lib/services/__tests__/volumeEngine.test.ts`, `vitest.config.ts` |
| DB Types & Services | `src/lib/types/database.ts`, `src/lib/services/{exercise,session,profile,oneRm,muscleGroup,customExercise}Service.ts` |
| Server Actions (Zod) | `src/app/actions/{workout,oneRm,profile,history}.ts` |
| Auth Middleware | `src/middleware.ts`, `src/lib/supabase/{middleware,server,client}.ts` |
| Dashboard & SVG Map | `src/app/dashboard/page.tsx`, `src/components/{DashboardView,MuscleMapSvg,DetailedMuscleMap}.tsx` |
| Workout Logger | `src/app/dashboard/log/page.tsx`, `src/components/WorkoutLogger.tsx` |
| 1RM Management | `src/app/dashboard/one-rm/page.tsx`, `src/components/OneRmManager.tsx` |
| Exercise Library | `src/app/dashboard/exercises/{page.tsx,[id]/page.tsx}`, `src/components/{ExerciseLibraryClient,ExerciseCard,CustomExerciseModal}.tsx` |
| History & CSV Export | `src/app/dashboard/history/page.tsx`, `src/components/HistoryView.tsx`, `src/components/history/{WeeklyTrendChart,SessionHistoryList,csvExport}.ts(x)` |
| Onboarding & Profile | `src/app/onboarding/page.tsx`, `src/app/dashboard/profile/page.tsx`, `src/components/ProfileForm.tsx` |
| SQL Migrations | `supabase/{migration,v4_migration,v5_load_type_and_catalog,v6_thai_descriptions}.sql` |

---

## 3. Detailed References (Load On Demand)

- **Calculation formulas, `load_type`, Brzycki, rounding & test cases:** [references/calculation-spec.md](./references/calculation-spec.md)
- **9-table schema, 17→10 muscle mapping, RLS & SQL migration workflow:** [references/database-and-rls.md](./references/database-and-rls.md)
- **UI conventions, forbidden terms, Logger draft/inputs & CSV export:** [references/ui-and-terminology.md](./references/ui-and-terminology.md)

---

## 4. Standard Verification & Deploy Workflow

Run all commands inside `pulsetrack/`:

1. **Typecheck & Unit Tests** (required after every code change):
   ```bash
   npx tsc --noEmit && npm test
   ```
   All 26+ Vitest cases in `volumeEngine.test.ts` must pass with 0 TypeScript errors.
2. **Production Build** (note: Next.js 16.3.0 Turbopack has a local PostCSS worker panic on macOS; use `--webpack`):
   ```bash
   npx next build --webpack
   ```
3. **Local Dev Server** (when previewing locally):
   ```bash
   npx next dev --webpack -p 3000
   ```
4. **Forbidden-Term Audit** (after UI or copy edits):
   ```bash
   grep -rnEi "rehab|acwr|session_rpe|internal_training_load|Health Score|Optimal Ratio|above_range|below_range|confetti|imbalanceEngine" src/ || echo "CLEAN"
   ```
5. **Deploy to GitHub + Vercel** (only when user asks to push):
   - Confirm `.env.local` is NOT staged (`git status -s`).
   - Commit and `git push origin main` → Vercel auto-deploys `https://pulsetrack-blue.vercel.app`.
   - Remind the user to run any new SQL migration manually in **Supabase Dashboard → SQL Editor** (git push does not run SQL migrations).
