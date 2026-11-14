# PathFinder AI — Implementation Tasks

**Source of truth:** `docs/product/PathFinder_Project_Documentation.md` (Tutor V3, final)
**Spec version:** 1.0 — draft for Joshua and Samuel review
**Date:** 14 November 2026

**IMPORTANT:** These tasks must not begin until Joshua and Samuel have reviewed and approved the requirements spec, design spec, and proposed database schema. Each task is small, verifiable and traceable to FR/TR identifiers.

The sequence follows `docs/project/IMPLEMENTATION_SEQUENCE.md` and tutor V3 §12 delivery plan.

---

## Approval gate — required before Task 1

- [ ] Joshua and Samuel approve requirements spec (`.kiro/specs/pathfinder/requirements.md`)
- [ ] Joshua and Samuel approve design spec and proposed schema (`.kiro/specs/pathfinder/design.md`)
- [ ] Any [PROPOSED] policy items confirmed or amended

**Do not proceed past this line until both approvals are recorded.**

---

## Phase 1 — Foundation (Tutor V3: 10–11 Nov)

### Task 1 — Compatibility check and project bootstrap
**Traces to:** TR-01, TR-02, TR-03, TR-13, TR-14, TR-18
**Depends on:** Schema and spec approval

**What this task creates/changes:**
- `package.json` with exact installed versions recorded
- `package-lock.json` committed
- `tsconfig.json` with `strict: true`
- `next.config.ts`
- `.env.example`
- `.gitignore` (adds `.env.local`, `.env`)
- `drizzle.config.ts`
- `src/db/index.ts` (Drizzle client)
- `src/lib/ai/client.ts` (DeepSeek client stub)
- Verification report in `docs/reports/preview.md`

**Steps:**
1. Install latest stable compatible versions: `next`, `typescript`, `tailwindcss`, `@tailwindcss/postcss`, `shadcn` CLI, `drizzle-orm`, `drizzle-kit`, `@supabase/supabase-js`, `@supabase/ssr`, `ai`, `@ai-sdk/deepseek`, `zod`.
2. Configure `tsconfig.json` with `strict: true`.
3. Create `.env.example` with all required variable names.
4. Create `drizzle.config.ts` pointing to `src/db/schema/`.
5. Create `src/db/index.ts` that exports the Drizzle client.
6. Create `src/lib/ai/client.ts` that instantiates the DeepSeek client.
7. **Compatibility test:** call `generateObject` with `deepseek-v4-flash` and a minimal Zod schema. Record result (pass / fallback to text+Zod) in `docs/reports/preview.md`.
8. Run `tsc --noEmit`; must pass with zero errors.

**Verification:**
- `tsc --noEmit` exits 0.
- `package-lock.json` is committed.
- `.env.example` has all variable names; no secrets in any committed file.
- Compatibility test result is documented.

---

### Task 2 — Database schema migration (approval gate)
**Traces to:** TR-02, TR-03, TR-11, TR-12, TR-17
**Depends on:** Task 1 AND explicit schema approval from Joshua and Samuel
**Approval gate:** Stop before this task. Present migration SQL preview and wait for confirmation.

**What this task creates/changes:**
- `src/db/schema/*.ts` — all table definitions in Drizzle TypeScript
- `src/db/migrations/` — generated migration files
- Seed file for `opportunity_categories` table

**Steps:**
1. Create schema files for all tables in design spec §4, in dependency order.
2. Run `drizzle-kit generate` to produce migration SQL.
3. Present migration SQL to Joshua and Samuel. Wait for approval.
4. Run `drizzle-kit migrate` against the Supabase dev database.
5. Verify: query each table from Drizzle client; confirm it exists and columns match.
6. Seed `opportunity_categories` with the seven required values.

**Verification:**
- All tables exist in Supabase.
- `drizzle-kit check` or equivalent shows no drift.
- Seed data present in `opportunity_categories`.
- Migration files committed.

---

### Task 3 — Supabase Auth integration and protected routes
**Traces to:** FR-04, TR-05, TR-06, TR-13
**Depends on:** Task 2

**What this task creates/changes:**
- `src/lib/auth/index.ts` — session helpers (getSession, requireSession, requireAdmin)
- `src/middleware.ts` — protects `/dashboard/*` and `/admin/*` routes
- `src/app/(auth)/sign-in/page.tsx` and form action
- `src/app/(auth)/sign-up/page.tsx` and form action
- `src/modules/identity/` — user record creation on first sign-in
- `src/tests/auth/` — unauthorized access tests

**Steps:**
1. Configure `@supabase/ssr` client for App Router (server client and browser client).
2. Write `getSession()` helper that reads session from cookies server-side.
3. Write `requireSession()` that returns session or redirects to `/sign-in`.
4. Write `requireAdmin()` that checks `users.role = 'admin'` or returns 403.
5. Set up Next.js middleware to protect `/dashboard` and `/admin` route groups.
6. Build sign-up page and server action; on success, insert row into `users` table.
7. Build sign-in page and server action.
8. Write tests: unauthenticated request to `/dashboard` redirects; authenticated non-admin to `/admin/anything` gets 403.

**Verification:**
- Unauthenticated `/dashboard` → redirects to `/sign-in`.
- Unauthenticated `/admin` → redirects to `/sign-in`.
- Authenticated non-admin `/admin` → 403.
- New user sign-up creates row in `users` table.
- Tests pass.

---

## Phase 2 — Core workflows (Tutor V3: 11–14 Nov)

### Task 4 — Profile onboarding and editing
**Traces to:** FR-05, FR-06, TR-04, TR-05, TR-06
**Depends on:** Task 3

**What this task creates/changes:**
- `src/modules/profiles/` — profile queries and server actions
- `src/app/dashboard/profile/page.tsx` — profile form

**Steps:**
1. Write `getProfile(userId)` and `upsertProfile(userId, data)` in profiles module.
2. `upsertProfile` validates input with Zod before writing.
3. Build profile page: form covering all FR-06 fields; nullable fields explicitly allowed.
4. Display current profile values; allow partial save.
5. Write `user_skills` add/remove actions (FK to `skills` table).
6. Write `experiences` CRUD actions.
7. Enforce ownership: `upsertProfile` checks `userId = session.user.id`; server action rejects mismatched IDs.

**Verification:**
- Signed-in user can fill and save a profile; values persist across page reloads.
- Saving a profile with all fields empty stores nulls, not default strings.
- Attempting to call `upsertProfile` with another user's ID returns an error.

---

### Task 5 — Admin opportunity management
**Traces to:** FR-07, FR-08, FR-09, FR-10, FR-11, FR-12, TR-05, TR-10
**Depends on:** Task 3

**What this task creates/changes:**
- `src/modules/verification/` — opportunity CRUD and lifecycle actions
- `src/app/admin/opportunities/` — list, create and edit pages

**Steps:**
1. Write `createOpportunity`, `updateOpportunity`, `transitionStatus(opportunityId, newStatus, adminId, notes)` in verification module.
2. `transitionStatus` appends a row to `verification_events`; updates `last_verified_at` when outcome is `approved`.
3. Admin opportunity form: all fields including category, organization, deadline+timezone, delivery mode, official_url, is_siwes_relevant.
4. Eligibility criteria sub-form: add/edit/delete criteria rows with criterion_type, operator, required_value, display_text, is_mandatory, needs_review.
5. Funding components sub-form: add/edit/delete per FR-09.
6. Opportunity sources sub-form: required before transitioning to `published_open`.
7. Apply_url and official_url must not be empty when publishing.
8. All admin actions guarded by `requireAdmin()`.

**Verification:**
- Admin can create a draft opportunity, add criteria and funding, and publish it.
- Non-admin cannot access `/admin/opportunities`.
- `verification_events` row created on each status transition.
- `last_verified_at` updated when outcome = `approved`.

---

### Task 6 — Public catalogue, search, filters and detail pages
**Traces to:** FR-01, FR-02, FR-03, FR-07, FR-08, FR-10, FR-22, FR-23
**Depends on:** Task 5

**What this task creates/changes:**
- `src/modules/opportunities/` — catalogue queries
- `src/app/(public)/opportunities/page.tsx` — catalogue
- `src/app/(public)/opportunities/[id]/page.tsx` — detail

**Steps:**
1. Write `listPublishedOpportunities(filters)` — queries only `published_open`, `upcoming`, `closing_soon` statuses.
2. Filters: category, delivery_mode, deadline range; keyword search on title + description + provider name.
3. Build catalogue page with filter sidebar and opportunity cards; pagination or load-more.
4. Build detail page: all fields per FR-03 including last_verified_at, deadline with timezone label, funding components with evidence state, official apply link.
5. Detail page: 404 for non-published opportunities when unauthenticated.
6. "Apply on official site" link opens in new tab with `rel="noopener noreferrer"`.
7. No "Open" label on `closing_soon` or `upcoming` status — use the status label directly.

**Verification:**
- Draft and archived opportunities do not appear in catalogue.
- Keyword search narrows results.
- Detail page shows last_verified_at and deadline timezone.
- Apply link is external; no form submission.
- FR-23: `closed_expired` opportunity returns 404 to public.

---

## Phase 3 — Eligibility and AI (Tutor V3: 14–16 Nov)

### Task 7 — Deterministic eligibility engine
**Traces to:** FR-13, FR-14, FR-15, TR-07, TR-08, TR-15
**Depends on:** Task 4 (profile data shape confirmed)

**What this task creates/changes:**
- `src/modules/eligibility/engine.ts` — pure function; zero AI imports
- `src/modules/eligibility/index.ts` — public interface
- `src/modules/eligibility/types.ts`
- `src/tests/eligibility/engine.test.ts`

**Steps:**
1. Implement `evaluateEligibility(input: EligibilityInput): EligibilityAssessment`.
2. Per-criterion evaluator: handles `eq`, `gte`, `lte`, `in`, `not_in` operators.
3. Null profile field → `unknown` criterion result (never a pass).
4. `needs_review` flag on criterion → `needs_review` result.
5. Overall outcome rules per FR-14 exactly.
6. Write unit tests:
   - All mandatory criteria met → `eligible`
   - One mandatory criterion `not_met` → `not_eligible`
   - Mandatory criterion present, profile field null → `needs_review` or `likely_eligible` per rule
   - `needs_review` criterion → overall `needs_review`
   - No mandatory criteria → `eligible`
   - Mixed mandatory/preferred outcomes
7. Write server action `computeAndSaveAssessment(userId, opportunityId)` that calls the engine and writes to `eligibility_assessments`.

**Verification:**
- `src/modules/eligibility/engine.ts` has zero imports from `src/lib/ai/`.
- All unit tests pass.
- Given identical inputs, engine returns identical output (deterministic).

---

### Task 8 — Relevance matching engine
**Traces to:** FR-16, FR-17, TR-08
**Depends on:** Task 7 (eligibility and profile shape confirmed)

**What this task creates/changes:**
- `src/modules/matching/engine.ts`
- `src/modules/matching/index.ts`
- `src/tests/eligibility/matching.test.ts`

**Steps:**
1. Implement `computeRelevance(input: MatchInput): MatchResult`.
2. Apply proposed weights (30/20/20/15/15; adjust only with documented justification).
3. Score range 0–100; factor labels are plain text, not "selection probability."
4. Write unit tests: empty profile gives low score; perfect profile match gives high score; score never exceeds 100.
5. Server action `computeAndSaveMatch(userId, opportunityId)` saves to `match_results`.

**Verification:**
- Matching module has zero imports from eligibility module internals.
- Tests pass.
- Score labels in the UI never use "selection probability" or "chance of admission."

---

### Task 9 — Eligibility and relevance display on opportunity detail
**Traces to:** FR-14, FR-15, FR-16, FR-17
**Depends on:** Tasks 7, 8

**What this task creates/changes:**
- Signed-in view on the opportunity detail page
- `src/app/(public)/opportunities/[id]/page.tsx` — authenticated enhancements

**Steps:**
1. When a signed-in user visits a detail page, compute (or load cached) eligibility and relevance.
2. Show overall eligibility badge with correct label.
3. Show criterion-level breakdown with result, reason and visual distinction between `not_met` and `unknown`.
4. Show relevance score and factor list with plain-language explanations.
5. Eligibility badge does not show `eligible` if any criterion is `not_met`.

**Verification:**
- Overall `not_eligible` badge appears when any mandatory criterion is `not_met`, regardless of relevance score.
- `unknown` and `not_met` criteria are visually distinct.
- Relevance section never uses "selection probability" language.

---

### Task 10 — AI module: DeepSeek explanations and readiness plans
**Traces to:** FR-18, FR-19, TR-09
**Depends on:** Tasks 7, 8 (eligibility and match results available)

**What this task creates/changes:**
- `src/lib/ai/schemas.ts` — Zod schemas for `ReadinessPlan` and `EligibilityExplanation`
- `src/lib/ai/index.ts` — `streamEligibilityExplanation`, `generateReadinessPlan`
- `src/app/api/ai/readiness/route.ts` — streaming endpoint
- `src/modules/readiness/` — orchestrates AI call and plan persistence
- UI: "Explain this result" and "Generate readiness plan" buttons on detail page

**Steps:**
1. Write Zod schema for `ReadinessPlan` (array of tasks with title, description, is_verified_requirement).
2. Implement `generateReadinessPlan`: builds prompt from verified opportunity facts + computed eligibility + minimum profile; calls DeepSeek; validates with Zod; returns typed plan.
3. System prompt explicitly prohibits eligibility decisions, invented facts and guarantees.
4. If `generateObject` is unsupported (per Task 1 compatibility check), use `generateText` + Zod parse.
5. Implement `streamEligibilityExplanation` using `streamText`.
6. AI route handler: authenticated only; passes minimum data; never crosses user boundaries.
7. If DeepSeek returns an error or times out, return a structured error; catalogue and eligibility remain usable.
8. Persist generated plan to `action_plans` + `tasks` with `is_ai_generated = true`.

**Verification:**
- Zod validation rejects a malformed AI response; user sees an error, not raw output.
- Catalogue and eligibility are accessible when DeepSeek returns an error.
- AI output never claims to decide eligibility.
- `is_ai_generated` is `true` on all tasks from this flow.
- API key never appears in a client bundle (`grep -r "DEEPSEEK_API_KEY" .next/` returns nothing).

---

## Phase 4 — Tracking and testing (Tutor V3: 16–18 Nov)

### Task 11 — Save opportunities and application tracking
**Traces to:** FR-20, FR-21, TR-05, TR-06
**Depends on:** Task 3

**What this task creates/changes:**
- `src/modules/applications/` — save, unsave, upsert application, get applications
- `src/app/dashboard/saved/page.tsx`
- `src/app/dashboard/applications/page.tsx`
- Save/unsave button on opportunity detail and catalogue cards

**Steps:**
1. `saveOpportunity(userId, opportunityId)` — idempotent insert with unique constraint.
2. `unsaveOpportunity(userId, opportunityId)` — delete where user_id matches.
3. `upsertApplication(userId, opportunityId, status, notes, appliedAt)` — creates or updates.
4. Saved opportunities page: list with link to opportunity, unsave button.
5. Applications page: list with status badge, notes, edit button.
6. Status dropdown uses exactly the six values from FR-21.
7. All actions enforce `userId = session.user.id`.

**Verification:**
- Saving the same opportunity twice creates one record (idempotent).
- Unsaving removes the record.
- Application notes are not visible to other users.
- Status can be freely updated by the owner.

---

### Task 12 — Test suite completion and security review
**Traces to:** TR-05, TR-06, TR-07, TR-15
**Depends on:** Tasks 7–11

**What this task creates/changes:**
- `src/tests/auth/` — cross-user access denial tests
- `src/tests/workflows/` — critical workflow integration tests
- Security review checklist in `docs/reports/review.md`

**Steps:**
1. Cross-user tests: user A cannot read user B's profile, assessments, saved opportunities or applications.
2. Admin authorization tests: non-admin routes return 403.
3. Eligibility engine tests: all outcome states, boundary cases (from Task 7 extended).
4. Workflow tests: sign-up → profile → save opportunity → update application status.
5. Run full test suite; fix failures.
6. Check `tsconfig.json` strict compliance: `tsc --noEmit` exits 0.
7. Confirm no secrets in client bundle: inspect `.next/static/` for environment variable leakage.
8. Update `docs/reports/review.md` with actual test results.

**Verification:**
- Full test suite passes.
- `tsc --noEmit` exits 0.
- No secrets in built client bundle.
- Review report updated with real evidence.

---

### Task 13 — Responsive UI and accessibility polish
**Traces to:** TR-16
**Depends on:** Tasks 6, 9, 11

**What this task creates/changes:**
- CSS/Tailwind adjustments
- Accessibility labels on interactive elements

**Steps:**
1. Test catalogue, detail, profile and dashboard pages at 375px and 1280px widths.
2. Add `aria-label` or visible labels to any interactive element missing them.
3. Check colour contrast for text on background (WCAG AA).
4. Fix mobile layout issues (overflow, truncation, tap targets).

**Verification:**
- Pages render without horizontal overflow at 375px.
- Interactive elements have accessible labels (browser dev tools / axe check).
- No WCAG AA contrast failures on primary text.

---

## Phase 5 — Finish (Tutor V3: 18–20 Nov)

### Task 14 — Final documentation, demo script and submission
**Traces to:** Delivery plan §12
**Depends on:** All previous tasks complete and passing

**What this task creates/changes:**
- `README.md` — setup, environment variables, run instructions
- `docs/reports/preview.md` — final milestone summary
- `docs/reports/review.md` — final review record
- Demo script document

**Steps:**
1. Write `README.md` with: project description, prerequisites, local setup steps, environment variable list, test command, demo data seeding.
2. Update `docs/reports/preview.md` with final state: all features, test results, known gaps.
3. Run final test suite; record results.
4. Prepare at minimum 20 verified opportunity records (Moses and Efeteyan's workstream; admin enters them via the admin UI).
5. Prepare demo script: public browse → sign up → profile → eligibility check → AI explanation → save → track.

---

### Task 15 — FR-24 inaccuracy reporting (only if time allows)
**Traces to:** FR-24
**Depends on:** Task 14 complete with time remaining

**Note:** This is explicitly the lowest-priority feature per tutor V3 and AGENTS.md. Build only if Tasks 1–14 are fully complete and time remains before 20 November 2026.

**What this task creates/changes:**
- `src/modules/opportunities/reports.ts` — report creation
- Report form on opportunity detail page
- Admin view of submitted reports

**Verification:**
- Report is stored and visible to admins.
- Submitting a report does not change opportunity public status.
- User receives confirmation.

---

## Task dependency map

```
Task 1 (bootstrap)
  └─► Task 2 (schema) ─── [APPROVAL GATE]
        └─► Task 3 (auth)
              ├─► Task 4 (profiles)
              │     └─► Task 7 (eligibility engine)
              │           └─► Task 8 (matching)
              │                 └─► Task 9 (display)
              │                       └─► Task 10 (AI)
              ├─► Task 5 (admin opps)
              │     └─► Task 6 (public catalogue)
              └─► Task 11 (save/track)
Tasks 7–11 ──► Task 12 (tests + security review)
Tasks 6,9,11 ─► Task 13 (responsive/a11y)
Tasks 12,13 ──► Task 14 (docs + demo)
Task 14 ──────► Task 15 (FR-24, if time allows)
```

---

## Blockers and genuine unknowns

| Item | Status |
|---|---|
| Supabase project URL and anon key | Required from Joshua/Samuel before Task 2 can connect to a real database |
| DeepSeek API key | Required before Task 10 can be fully tested; Task 1 compatibility check still needs a key |
| `deepseek-v4-flash` structured output support | Unknown until Task 1 compatibility test runs; fallback documented |
| Opportunity data (20 records) | Moses and Efeteyan workstream; must be ready before Task 14 demo prep |
| "Closing soon" threshold (7 days) | [PROPOSED] — needs Joshua/Samuel confirmation |
| Relevance weights (30/20/20/15/15) | [PROPOSED] — needs Joshua/Samuel confirmation |
| Application status transitions (any→any) | [PROPOSED] — needs Joshua/Samuel confirmation |
| Verification recheck cadence | [PROPOSED] — admin-discretion + 30-day advisory flag; needs confirmation |
