# PathFinder AI — Design Specification

**Source of truth:** `docs/product/PathFinder_Project_Documentation.md` (Tutor V3, final)
**Spec version:** 1.0 — draft for Joshua and Samuel review
**Date:** 14 November 2026

This document covers architecture, folder structure, module interfaces, the proposed normalized database schema, and policy proposals for the open product-policy details identified in `docs/project/DECISION_REGISTER.md`. Items marked **[PROPOSED — PENDING APPROVAL]** need Joshua and Samuel's explicit confirmation before implementation.

---

## 1. Architecture summary

A modular monolith: one Next.js App Router application, one Supabase PostgreSQL database, one Vercel deployment.

```
Browser
  └─► Next.js App Router (pages + server actions/route handlers)
        ├─► Feature modules (src/modules/*)
        │     ├─► Opportunities   ──► PostgreSQL (via Drizzle)
        │     ├─► Eligibility     ──► (pure logic; reads from DB via typed input)
        │     ├─► Matching        ──► (pure logic; reads from DB via typed input)
        │     ├─► Readiness       ──► src/lib/ai  ──► Vercel AI SDK  ──► DeepSeek
        │     ├─► Profiles
        │     ├─► Applications
        │     └─► Verification/Admin
        └─► src/lib/auth  ──► Supabase Auth
```

All LLM calls are gated behind `src/lib/ai/`. Eligibility and matching never call it. If DeepSeek is unavailable, browsing and eligibility continue; readiness returns a clear error.

---

## 2. Folder structure

Matches tutor V3 §8 exactly, confirmed against Next.js App Router conventions.

```
pathfinder/
├── .kiro/
│   ├── steering/
│   └── specs/
├── docs/
├── public/
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   └── opportunities/
│   │   │       ├── page.tsx              # FR-01, FR-02 — catalogue
│   │   │       └── [id]/
│   │   │           └── page.tsx          # FR-03 — detail
│   │   ├── (auth)/
│   │   │   ├── sign-in/
│   │   │   │   └── page.tsx
│   │   │   └── sign-up/
│   │   │       └── page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx                  # authenticated home
│   │   │   ├── profile/
│   │   │   │   └── page.tsx              # FR-05, FR-06
│   │   │   ├── saved/
│   │   │   │   └── page.tsx              # FR-20
│   │   │   └── applications/
│   │   │       └── page.tsx              # FR-21
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   └── opportunities/
│   │   │       ├── page.tsx              # FR-11 — list
│   │   │       ├── new/
│   │   │       │   └── page.tsx
│   │   │       └── [id]/
│   │   │           └── page.tsx
│   │   └── api/
│   │       └── ai/
│   │           └── readiness/
│   │               └── route.ts          # streaming AI endpoint
│   ├── modules/
│   │   ├── identity/
│   │   ├── profiles/
│   │   ├── opportunities/
│   │   ├── eligibility/
│   │   ├── matching/
│   │   ├── readiness/
│   │   ├── applications/
│   │   └── verification/
│   ├── db/
│   │   ├── schema/
│   │   │   ├── users.ts
│   │   │   ├── profiles.ts
│   │   │   ├── skills.ts
│   │   │   ├── experiences.ts
│   │   │   ├── organizations.ts
│   │   │   ├── opportunities.ts
│   │   │   ├── criteria.ts
│   │   │   ├── funding.ts
│   │   │   ├── sources.ts
│   │   │   ├── assessments.ts
│   │   │   ├── applications.ts
│   │   │   └── index.ts
│   │   ├── migrations/
│   │   └── index.ts
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── client.ts
│   │   │   ├── schemas.ts
│   │   │   └── index.ts
│   │   ├── auth/
│   │   │   └── index.ts
│   │   ├── validation/
│   │   └── utils/
│   ├── components/
│   └── tests/
│       ├── eligibility/
│       ├── auth/
│       └── workflows/
├── .env.example
├── AGENTS.md
├── REVIEW.md
├── drizzle.config.ts
├── next.config.ts
├── package.json
└── README.md
```

---

## 3. Module interfaces

Each module exports a typed public API. No module imports from another module's internal files.

### Eligibility module (`src/modules/eligibility/`)
```typescript
// Input
interface EligibilityInput {
  profile: ProfileSnapshot;       // resolved from DB before call
  criteria: EligibilityCriterion[];
}

// Output
interface EligibilityAssessment {
  overallOutcome: 'eligible' | 'likely_eligible' | 'needs_review' | 'not_eligible';
  criterionResults: CriterionResult[];
  computedAt: Date;
}

interface CriterionResult {
  criterionId: string;
  result: 'met' | 'not_met' | 'unknown' | 'needs_review';
  reason: string;
}
```

Eligibility has no imports from `src/lib/ai/` or `src/modules/readiness/`.

### Matching module (`src/modules/matching/`)
```typescript
interface MatchInput {
  profile: ProfileSnapshot;
  opportunity: OpportunitySnapshot;
}

interface MatchResult {
  score: number;           // 0–100; not presented as selection probability
  factors: MatchFactor[];
}

interface MatchFactor {
  dimension: string;       // e.g., "field_of_study", "skills_overlap"
  contribution: number;
  explanation: string;
}
```

### AI module (`src/lib/ai/`)
```typescript
// All DeepSeek calls go through these two functions only.
// streamText for streamed narrative; generateObject for structured plans.

function streamEligibilityExplanation(input: ExplanationInput): ReadableStream;
function generateReadinessPlan(input: ReadinessInput): Promise<ReadinessPlan>;
```

Both functions validate their return with Zod before returning. Neither can modify eligibility outcome.

---

## 4. Proposed database schema

**This schema is PROPOSED and requires explicit approval from Joshua and Samuel before any migration is run.**

Design principles applied:
- Based directly on the entity inventory in tutor V3 §6.
- Normalized to 3NF. No redundant denormalization without a documented reason.
- Unknown/missing facts stored as `NULL`; evidence states stored as enum strings.
- Soft deletes via lifecycle status (opportunities) or `is_active` flags; hard delete for user-initiated account deletion per privacy requirement.
- Timestamps: `created_at`, `updated_at` on all tables; `deleted_at` where soft delete applies.

---

### Table: `users`
Links the application identity to the Supabase Auth user.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | Matches `auth.users.id` from Supabase Auth |
| `email` | `text` | NOT NULL, UNIQUE | Copied from auth for quick lookups |
| `display_name` | `text` | NULL | Optional display name |
| `role` | `text` | NOT NULL, DEFAULT `'user'` | `'user'` or `'admin'` |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Indexes:** `users(email)`, `users(role)`
**Deletion:** Deleting a user cascades to `profiles`, `saved_opportunities`, `applications`, `eligibility_assessments`, `match_results`, `action_plans`.

---

### Table: `profiles`
One row per user. All nullable fields allow unknown/not-yet-collected state.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL |  |
| `user_id` | `uuid` | NOT NULL, UNIQUE, FK → `users.id` ON DELETE CASCADE | One profile per user |
| `user_type` | `text` | NULL | `'undergraduate'` or `'recent_graduate'` |
| `nationality` | `text` | NULL | ISO 3166-1 alpha-2 country code |
| `country_of_residence` | `text` | NULL | ISO 3166-1 alpha-2 |
| `education_status` | `text` | NULL | e.g., `'in_progress'`, `'completed'` |
| `institution_name` | `text` | NULL | |
| `course_field` | `text` | NULL | |
| `academic_level` | `text` | NULL | e.g., `'ND'`, `'HND'`, `'BSc'`, `'MSc'` |
| `graduation_year` | `integer` | NULL | Expected or actual |
| `nysc_status` | `text` | NULL | `'not_applicable'`, `'awaiting'`, `'in_progress'`, `'completed'` |
| `career_goals` | `text` | NULL | Free text |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Indexes:** `profiles(user_id)` (unique index already from constraint), `profiles(nationality)`, `profiles(country_of_residence)`

---

### Table: `skills`
Master list of skills.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `name` | `text` | NOT NULL, UNIQUE | Normalized skill name |
| `category` | `text` | NULL | e.g., `'technical'`, `'language'`, `'soft'` |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `user_skills`
Links profiles to skills; replaces a free-text array.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `profile_id` | `uuid` | NOT NULL, FK → `profiles.id` ON DELETE CASCADE | |
| `skill_id` | `uuid` | NOT NULL, FK → `skills.id` ON DELETE CASCADE | |
| `proficiency` | `text` | NULL | `'beginner'`, `'intermediate'`, `'advanced'` |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Unique constraint:** `(profile_id, skill_id)`

---

### Table: `experiences`
Work, volunteer, project and research experience per user.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `profile_id` | `uuid` | NOT NULL, FK → `profiles.id` ON DELETE CASCADE | |
| `type` | `text` | NOT NULL | `'work'`, `'volunteer'`, `'project'`, `'research'` |
| `title` | `text` | NOT NULL | |
| `organization` | `text` | NULL | |
| `start_date` | `date` | NULL | |
| `end_date` | `date` | NULL | NULL = ongoing |
| `description` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `organizations`
Provider or host organizations; shared across opportunities.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `name` | `text` | NOT NULL | |
| `website` | `text` | NULL | |
| `country` | `text` | NULL | ISO 3166-1 alpha-2 |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `opportunity_categories`
Admin-managed category list (FR-07).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `name` | `text` | NOT NULL, UNIQUE | e.g., `'Scholarship'` |
| `slug` | `text` | NOT NULL, UNIQUE | URL-safe identifier |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Seed data:** Scholarship, SIWES/Industrial Training, Professional Internship, Fellowship, Graduate Programme, Funded Training, Leadership Programme.

---

### Table: `opportunities`
Central opportunity record.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `title` | `text` | NOT NULL | |
| `slug` | `text` | NOT NULL, UNIQUE | URL path |
| `description` | `text` | NULL | |
| `category_id` | `uuid` | NOT NULL, FK → `opportunity_categories.id` | |
| `organization_id` | `uuid` | NULL, FK → `organizations.id` ON DELETE SET NULL | |
| `lifecycle_status` | `text` | NOT NULL, DEFAULT `'draft'` | See lifecycle enum below |
| `delivery_mode` | `text` | NULL | `'remote'`, `'in_person'`, `'hybrid'` |
| `official_url` | `text` | NULL | Required before publish (TR-10) |
| `application_url` | `text` | NULL | Direct apply link if different from official_url |
| `deadline` | `timestamptz` | NULL | Stored UTC |
| `deadline_timezone` | `text` | NULL | e.g., `'Africa/Lagos'` (TR-17) |
| `deadline_is_rolling` | `boolean` | NOT NULL, DEFAULT false | |
| `programme_start_date` | `date` | NULL | |
| `programme_end_date` | `date` | NULL | |
| `is_siwes_relevant` | `boolean` | NOT NULL, DEFAULT false | SIWES/IT relevance flag (FR-07) |
| `last_verified_at` | `timestamptz` | NULL | Updated on approved verification event |
| `created_by` | `uuid` | NOT NULL, FK → `users.id` | Admin who created the record |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Lifecycle enum values:** `draft`, `under_review`, `published_open`, `upcoming`, `closing_soon`, `closed_expired`, `needs_recheck`, `archived`

**Indexes:** `opportunities(lifecycle_status)`, `opportunities(category_id)`, `opportunities(deadline)`, `opportunities(slug)` (unique)

**[PROPOSED]** "Closing soon" is defined as: deadline is within **7 days** from now and status is `published_open`. The system sets status to `closing_soon` when an admin rechecks, or via a check on page load — no background worker. Admins can override manually.

---

### Table: `opportunity_locations`
Destination geography; separate from applicant nationality (FR-08).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `country` | `text` | NULL | ISO 3166-1 alpha-2; NULL = fully remote/unspecified |
| `city` | `text` | NULL | |
| `is_remote` | `boolean` | NOT NULL, DEFAULT false | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `applicant_eligibility`
Nationality and residence restrictions (FR-08); separate from other criteria.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `restriction_type` | `text` | NOT NULL | `'nationality'` or `'residence'` |
| `country_code` | `text` | NULL | ISO 3166-1 alpha-2; NULL = unknown |
| `is_included` | `boolean` | NOT NULL | `true` = this country IS eligible; `false` = excluded |
| `evidence_state` | `text` | NOT NULL | `'confirmed'`, `'unconfirmed'`, `'unknown'` |
| `notes` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `eligibility_criteria`
Structured and unstructured criteria per opportunity (FR-12).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `criterion_type` | `text` | NOT NULL | e.g., `'education_level'`, `'nationality'`, `'age'`, `'gpa'`, `'language'`, `'experience_years'`, `'document'`, `'other'` |
| `operator` | `text` | NULL | `'eq'`, `'gte'`, `'lte'`, `'in'`, `'not_in'`; NULL for unstructured |
| `required_value` | `jsonb` | NULL | Machine-comparable value; NULL if unstructured |
| `display_text` | `text` | NOT NULL | Human-readable criterion text |
| `is_mandatory` | `boolean` | NOT NULL, DEFAULT true | Mandatory vs. preferred |
| `needs_review` | `boolean` | NOT NULL, DEFAULT false | Flagged unstructured criteria |
| `source_reference` | `text` | NULL | Excerpt or URL proving the criterion |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `funding_components`
One row per funding element per opportunity (FR-09).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `component_type` | `text` | NOT NULL | `'tuition'`, `'stipend'`, `'salary'`, `'accommodation'`, `'travel'`, `'fees'`, `'other'` |
| `amount` | `numeric(12,2)` | NULL | NULL when unknown |
| `currency` | `text` | NULL | ISO 4217 code; NULL when unknown |
| `frequency` | `text` | NULL | `'one_off'`, `'monthly'`, `'annual'`; NULL when unknown |
| `evidence_state` | `text` | NOT NULL | `'confirmed'`, `'unconfirmed'`, `'unknown'`, `'not_stated'` |
| `notes` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `opportunity_sources`
Source URLs and evidence per opportunity (FR-10, TR-10).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `source_url` | `text` | NOT NULL | Official source URL |
| `source_type` | `text` | NOT NULL | `'official_page'`, `'email'`, `'announcement'`, `'other'` |
| `checked_at` | `timestamptz` | NOT NULL | Date the source was verified |
| `checked_by` | `uuid` | NULL, FK → `users.id` ON DELETE SET NULL | Admin reviewer |
| `evidence_notes` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `verification_events`
Audit log of review actions on opportunities (FR-11, TR-10).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `reviewer_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE RESTRICT | |
| `previous_status` | `text` | NOT NULL | Lifecycle status before the event |
| `new_status` | `text` | NOT NULL | Lifecycle status after the event |
| `outcome` | `text` | NOT NULL | `'approved'`, `'rejected'`, `'flagged'`, `'rechecked'` |
| `notes` | `text` | NULL | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | Immutable audit timestamp |

**Note:** `verification_events` rows are never updated or deleted; they are an append-only audit log.

---

### Table: `eligibility_assessments`
Computed eligibility result per user+opportunity pair (FR-13, FR-14).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `user_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `overall_outcome` | `text` | NOT NULL | `'eligible'`, `'likely_eligible'`, `'needs_review'`, `'not_eligible'` |
| `criterion_results` | `jsonb` | NOT NULL | Array of `CriterionResult` per FR-15 |
| `computed_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `profile_snapshot` | `jsonb` | NOT NULL | Profile state at time of assessment (for audit) |

**Unique constraint:** None — multiple assessments may exist over time; use `computed_at` to find latest.
**Indexes:** `eligibility_assessments(user_id, opportunity_id)`, `eligibility_assessments(computed_at)`

---

### Table: `match_results`
Relevance score and factors per user+opportunity pair (FR-16, FR-17).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `user_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `score` | `integer` | NOT NULL | 0–100 |
| `factors` | `jsonb` | NOT NULL | Array of `MatchFactor` |
| `computed_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**[PROPOSED] Relevance factors and weights:**
| Factor | Weight | Rationale |
|---|---|---|
| Field of study / category alignment | 30% | Direct discipline match |
| Academic level match | 20% | Undergraduate vs. graduate filter |
| Skills overlap | 20% | Skill list vs. opportunity requirements |
| Career goals alignment | 15% | Goals text vs. opportunity description |
| Experience type match | 15% | Work/research/volunteering vs. opportunity type |

Weights are simple and transparent. No tuning without evidence and documented justification. Labels never use "selection probability."

---

### Table: `saved_opportunities`
User bookmarks (FR-20).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `user_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Unique constraint:** `(user_id, opportunity_id)`

---

### Table: `applications`
Application progress records (FR-21).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `user_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `status` | `text` | NOT NULL, DEFAULT `'not_started'` | Enum: see below |
| `applied_at` | `date` | NULL | User-recorded application date |
| `notes` | `text` | NULL | Private notes; visible only to this user |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

**Status enum:** `not_started`, `in_progress`, `submitted`, `accepted`, `rejected`, `withdrawn`

**[PROPOSED] Application status transitions:**
All transitions are user-controlled. Any status can move to any other status — the system imposes no machine-enforced transitions. The system does not set `submitted` automatically; only the user does (FR-22 prohibition on automatic submission). `applied_at` is set by the user, not inferred.

**Unique constraint:** `(user_id, opportunity_id)` — one application record per pair.

---

### Table: `action_plans`
AI-generated readiness plan header per user+opportunity pair (FR-18).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `user_id` | `uuid` | NOT NULL, FK → `users.id` ON DELETE CASCADE | |
| `opportunity_id` | `uuid` | NOT NULL, FK → `opportunities.id` ON DELETE CASCADE | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Table: `tasks`
Individual readiness tasks under an action plan (FR-18, FR-19).

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, NOT NULL | |
| `plan_id` | `uuid` | NOT NULL, FK → `action_plans.id` ON DELETE CASCADE | |
| `title` | `text` | NOT NULL | |
| `description` | `text` | NULL | |
| `is_ai_generated` | `boolean` | NOT NULL, DEFAULT false | FR-19: AI tasks labelled |
| `is_verified_requirement` | `boolean` | NOT NULL, DEFAULT false | True when sourced from an official criterion |
| `is_completed` | `boolean` | NOT NULL, DEFAULT false | |
| `sort_order` | `integer` | NOT NULL, DEFAULT 0 | |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT now() | |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT now() | |

---

### Entity combination notes
- `skills` and `user_skills` cover the tutor inventory items "skills" and "user_skills" as a normalized pair.
- `opportunity_locations` and `applicant_eligibility` are kept separate from the main `opportunities` table per FR-08; they are not merged into `opportunities` to preserve the three-way distinction (destination, applicant nationality, applicant residence).
- `action_plans` and `tasks` together cover the tutor inventory item "action_plans / tasks".
- `verification_events` is append-only audit; it replaces a generic `audit_log` table scoped to opportunity lifecycle events only.
- No separate `opportunity_skills` table in MVP; skill matching is done from text fields and user_skills against eligibility criteria. This can be extended post-MVP.

---

## 5. Policy proposals

**[PROPOSED — PENDING APPROVAL]** These are proposals for the open policy details from the Decision Register. Joshua and Samuel must approve these before they are implemented.

| Policy | Proposal | Rationale |
|---|---|---|
| "Closing soon" threshold | 7 days before deadline | Simple, visible, no background worker needed; aligns with common practice |
| Verification recheck cadence | Admin-discretion per record; no universal interval. The admin view surfaces all `published_open` records with `last_verified_at` older than 30 days as an advisory flag only | Tutor V3 explicitly says no universal fixed recheck interval is claimed |
| Relevance weights | See match_results table above: 30/20/20/15/15 split | Simple and transparent; documented here, not arbitrary |
| Application status transitions | User-controlled, any → any; no machine-enforced flow | Keeps the system honest (no auto-submit); simplest correct model |

---

## 6. Security and authorization boundaries

| Boundary | Mechanism |
|---|---|
| Public read (opportunities, categories) | No auth required; server queries filter to `published_open` / `closing_soon` / `upcoming` only |
| Authenticated user read (profile, assessments, saved, applications) | `getSession()` server-side; query always includes `user_id = session.user.id` |
| Admin write (opportunities, criteria, funding, verification) | `role = 'admin'` check server-side; 403 otherwise |
| AI call | Authenticated only; minimum profile snapshot passed to AI module; no cross-user data |
| Secrets | `DEEPSEEK_API_KEY`, `DATABASE_URL`, Supabase service key: server-side only, never in `NEXT_PUBLIC_*` |

---

## 7. AI module design

**Location:** `src/lib/ai/`

**Files:**
- `client.ts` — creates the DeepSeek client using `createDeepSeek` from `@ai-sdk/deepseek`. Reads `DEEPSEEK_API_KEY` from environment.
- `schemas.ts` — Zod schemas for `ReadinessPlan`, `EligibilityExplanation`.
- `index.ts` — exports `streamEligibilityExplanation` and `generateReadinessPlan`.

**On first build task:** Verify that `generateObject` with `deepseek-v4-flash` returns a valid structured response. If it throws a model capability error, switch to `generateText` + manual Zod parse. Document the result in `docs/reports/preview.md`.

**System prompt rules (enforced in code, not just documentation):**
- Prompt explicitly instructs DeepSeek not to decide eligibility, invent deadlines, funding or nationality rules, or guarantee outcomes.
- Prompt provides computed eligibility results as inputs, not questions.
- Prompt includes only the specific opportunity's verified facts and the minimum profile attributes relevant to readiness.

---

## 8. Environment variables

Required in `.env.example`:
```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Database
DATABASE_URL=

# DeepSeek (server-side only — never use NEXT_PUBLIC_ prefix)
DEEPSEEK_API_KEY=

# App
NEXT_PUBLIC_APP_URL=
```

The app must fail at startup with a clear message if `DATABASE_URL`, `DEEPSEEK_API_KEY` or the Supabase variables are missing.
