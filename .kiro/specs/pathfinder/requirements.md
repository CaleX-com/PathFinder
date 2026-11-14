# PathFinder AI — Requirements Specification

**Source of truth:** `docs/product/PathFinder_Project_Documentation.md` (Tutor V3, final)
**Spec version:** 1.0 — draft for Joshua and Samuel review
**Date:** 14 November 2026

Requirement IDs and wording are reproduced exactly from tutor V3. Do not renumber or reword them.

---

## Functional Requirements

### FR-01 — Public browsing
Visitors must be able to browse published opportunities without creating an account.

**Acceptance criteria**
- An unauthenticated request to `/opportunities` returns a rendered list of published opportunities.
- No authentication header, cookie or session is required to load the page.
- Only opportunities with lifecycle status `published_open`, `upcoming` or `closing_soon` appear in the public catalogue.
- Opportunities with status `draft`, `under_review`, `closed_expired`, `needs_recheck` or `archived` do not appear.

---

### FR-02 — Search and filter
Visitors must be able to search and filter opportunities using supported structured attributes.

**Acceptance criteria**
- Keyword search matches against opportunity title, provider name and description.
- Supported filters: category, funding type, delivery mode (remote / in-person / hybrid), destination country, education level, deadline range.
- Combining multiple filters narrows results (AND logic).
- Applying no filters returns all visible published opportunities.
- Filter options reflect only values present in published records.

---

### FR-03 — Opportunity detail pages
The system must provide opportunity detail pages with source and application links.

**Acceptance criteria**
- Each published opportunity has a unique URL (e.g., `/opportunities/[slug-or-id]`).
- The detail page shows: title, provider, category, description, destination/location, delivery mode, deadline with timezone, funding components, eligibility summary, official source URL, last-verified date and lifecycle status label.
- The page includes a clearly labelled link to the official provider application channel.
- The page does not claim to submit an application on the user's behalf.
- If the opportunity is not published, the page returns 404 to unauthenticated users.

---

### FR-04 — Registration, authentication and account management
Users must be able to register, authenticate and manage their account.

**Acceptance criteria**
- A visitor can create an account with email and password via Supabase Auth.
- A registered user can sign in and receive an authenticated session.
- A signed-in user can sign out.
- A user can update their email or password through account settings.
- Authentication state is managed server-side; no credentials appear in the client bundle.

---

### FR-05 — Profile creation and updates
Users must be able to create and update a profile appropriate to undergraduate or recent-graduate status.

**Acceptance criteria**
- A signed-in user can create a profile if one does not exist.
- A signed-in user can update their own profile.
- A user cannot read or modify another user's profile.
- Saving a profile persists all supported fields to the database.
- Profile onboarding prompts the user to fill in fields that affect eligibility and relevance.

---

### FR-06 — Profile field coverage
Profiles must support relevant education, nationality, residence, skills, experience, career goals and NYSC status where applicable.

**Acceptance criteria**
- Profile supports: user type (undergraduate / recent graduate), nationality (country), country of residence, education status, institution name, course/field of study, academic level, expected/actual graduation year, NYSC status (not applicable / awaiting / in progress / completed), career goals (free text or structured tags), skills (linked skill list), experience (projects, work, volunteering, research).
- Each field can be left blank; blank fields are stored as null/unknown, not as a default value.
- NYSC status field is visible and editable for Nigerian users; it is optional for all users.

---

### FR-07 — Opportunity categories
The catalogue must support scholarships, SIWES/IT, professional internships, fellowships, graduate programmes, funded training and leadership opportunities.

**Acceptance criteria**
- The `opportunity_categories` table contains at minimum: Scholarship, SIWES/Industrial Training, Professional Internship, Fellowship, Graduate Programme, Funded Training, Leadership Programme.
- Each opportunity is linked to exactly one category.
- Category values are admin-managed and cannot be created or modified by regular users.
- The public filter (FR-02) includes category as a filter dimension.

---

### FR-08 — Destination vs. applicant geography
The system must distinguish opportunity destination from eligible applicant nationality and residence.

**Acceptance criteria**
- Opportunity records store destination country/region separately from applicant nationality restrictions and applicant residence restrictions.
- These three fields are stored and displayed independently.
- The eligibility engine treats nationality, residence and destination as three distinct criteria.
- Filtering by destination does not filter by applicant nationality.

---

### FR-09 — Funding components
The system must represent funding components independently and allow unknown or not-stated values.

**Acceptance criteria**
- Funding is stored as one or more components per opportunity, each with: type (tuition, stipend, salary, accommodation, travel, fees, other), amount, currency, frequency and evidence state (confirmed / unconfirmed / unknown / not-stated).
- An opportunity with no confirmed funding still records those components as `unknown` or `not-stated`; the system never infers funding from a programme title.
- The detail page (FR-03) renders each component with its evidence state clearly labelled.
- Amount and currency may be null when evidence state is `unknown` or `not-stated`.

---

### FR-10 — Source provenance and lifecycle
Opportunity records must store official source information, lifecycle status and last verification timestamp.

**Acceptance criteria**
- Each opportunity has at least one `opportunity_sources` record with: source URL, source type, date checked, reviewer and evidence notes.
- Each opportunity has a `lifecycle_status` field with one of: `draft`, `under_review`, `published_open`, `upcoming`, `closing_soon`, `closed_expired`, `needs_recheck`, `archived`.
- Each opportunity has a `last_verified_at` timestamp.
- The public catalogue and detail page display `last_verified_at` and do not label a closed opportunity as open.

---

### FR-11 — Admin opportunity management
Authorized administrators must be able to create, edit, review, publish, close and archive opportunities.

**Acceptance criteria**
- Admin users can create a new opportunity record (status: `draft`).
- Admin users can edit any field of a draft or under-review opportunity.
- Admin users can transition lifecycle status through valid states (see lifecycle table in tutor V3 §5).
- Admin users can mark an opportunity as `published_open`, `closed_expired` or `archived`.
- Admin actions are checked server-side; role is not inferred from UI state.
- Each publish or status-change event creates a `verification_events` record with reviewer, date and outcome.
- Non-admin users receive a 403 on any admin route or action.

---

### FR-12 — Structured eligibility criteria
Eligibility criteria must be stored in a structured form where feasible, including mandatory or optional status.

**Acceptance criteria**
- Each criterion record has: criterion type, operator, required value, `is_mandatory` flag and optional source reference.
- Criteria that cannot be safely structured are stored as free text with a `needs_review` flag.
- Criteria are linked to their parent opportunity.
- The admin UI allows adding, editing and deleting criteria for an opportunity.

---

### FR-13 — Eligibility engine
The eligibility engine must compare profile data against known mandatory criteria.

**Acceptance criteria**
- For each mandatory criterion, the engine returns one of: `met`, `not_met`, `unknown`, `needs_review`.
- The engine uses only structured profile and opportunity data; it does not call the AI.
- Each criterion result includes a short machine-readable reason.
- The engine is independently testable with no UI or AI dependency (TR-07, TR-08).
- Tests cover: met, not_met, unknown (missing profile data), needs_review (unstructured criterion), combinations.

---

### FR-14 — Eligibility outcomes
The system must distinguish eligible, likely eligible, needs review and not eligible outcomes.

**Acceptance criteria**
- Overall eligibility outcome is one of: `eligible`, `likely_eligible`, `needs_review`, `not_eligible`.
- `not_eligible`: at least one mandatory criterion is `not_met`.
- `eligible`: all known mandatory criteria are `met`; no unresolved mandatory unknowns.
- `likely_eligible`: known mandatory criteria look met but important details are unconfirmed.
- `needs_review`: criteria or profile data are unclear or insufficient for a dependable result.
- A high relevance score does not change a `not_eligible` outcome.

---

### FR-15 — Criterion-level explanations
The system must show criterion-level explanations and distinguish unmet requirements from unknown data.

**Acceptance criteria**
- The eligibility detail view shows each criterion and its result (`met` / `not_met` / `unknown` / `needs_review`).
- Each result shows a plain-language reason (e.g., "Your nationality is Nigerian; this programme requires a non-Nigerian citizen" or "GPA requirement is listed but your GPA is not on your profile").
- `unknown` and `needs_review` results are visually distinct from `not_met` results.
- The UI does not display an overall `eligible` or `likely_eligible` label that contradicts an underlying `not_met` criterion.

---

### FR-16 — Separate relevance ranking
The matching engine must calculate relevance separately from eligibility.

**Acceptance criteria**
- Relevance is calculated by a module separate from the eligibility engine.
- Relevance uses: education level, field of study, skills, experience, career goals and opportunity category/type.
- Relevance does not use or modify the eligibility outcome.
- Relevance score is stored in `match_results`, not in the eligibility assessment.

---

### FR-17 — Relevance factor explanation
The system must explain the main factors contributing to a recommendation.

**Acceptance criteria**
- The recommendation view shows which profile attributes drove the relevance score (e.g., "Your stated interest in research aligns with the fellowship focus area").
- Factor explanations use plain language and do not claim selection probability.
- The label "relevance score" (or equivalent) is never presented as "chance of selection", "admission probability" or similar.

---

### FR-18 — AI explanations and readiness plans
Users must be able to request AI-assisted explanations and readiness plans.

**Acceptance criteria**
- A signed-in user can request an AI explanation of a computed eligibility result.
- A signed-in user can request a readiness plan for an opportunity.
- The AI is called only after eligibility and relevance have been computed.
- The request sends only: relevant verified opportunity facts, the computed eligibility result, and the minimum necessary profile attributes. It does not send other users' data.
- The response is Zod-validated before display.
- If DeepSeek is unavailable, the system shows a clear error; browsing and eligibility still work.

---

### FR-19 — AI output validation
AI outputs must be validated and must not invent opportunity requirements, deadlines or funding facts.

**Acceptance criteria**
- Every AI response passes through a Zod schema before being shown or saved.
- Responses that fail validation are rejected and logged; the user sees an error message, not the malformed output.
- The system prompt sent to DeepSeek does not ask it to determine eligibility, invent facts, or make application guarantees.
- Readiness plan tasks that come from the AI are labelled as AI-generated and can be reviewed/dismissed by the user.

---

### FR-20 — Save and unsave opportunities
Users must be able to save and unsave opportunities.

**Acceptance criteria**
- A signed-in user can save a published opportunity.
- Saving the same opportunity twice is idempotent (no duplicate record).
- A signed-in user can unsave a saved opportunity.
- A user can view their saved opportunities list.
- A user cannot see another user's saved opportunities.

---

### FR-21 — Application progress tracking
Users must be able to record and update application progress.

**Acceptance criteria**
- Application status values are exactly: `not_started`, `in_progress`, `submitted`, `accepted`, `rejected`, `withdrawn`.
- A user can create an application record for a saved opportunity.
- A user can update the status and add private notes.
- Status transitions are user-controlled; the system does not change status automatically.
- A user cannot access or modify another user's application records.

---

### FR-22 — Official application link
The system must link users to the official provider application channel.

**Acceptance criteria**
- Every published opportunity has a non-null `official_url` field.
- The detail page renders this as a clearly labelled external link (e.g., "Apply on official site").
- The link opens in a new tab with appropriate `rel` attributes.
- The system does not submit, prefill or proxy an application on the user's behalf.

---

### FR-23 — Expired/unverified listing safeguards
The system must prevent expired or unverified listings from being presented as confirmed open opportunities.

**Acceptance criteria**
- Opportunities with status `closed_expired`, `needs_recheck` or `archived` are excluded from the public catalogue (FR-01).
- The detail page of a `closing_soon` opportunity displays a "closing soon" label.
- An opportunity whose deadline has passed and whose status has not been updated to `closed_expired` triggers a `needs_recheck` flag visible to admins.
- The public detail page never displays the label "Open" for a record with status other than `published_open` or `closing_soon`.

---

### FR-24 — Inaccuracy reporting (lowest priority)
The system must allow users to report an inaccurate or expired opportunity. Build last, only if time allows.

**Acceptance criteria**
- A signed-in user can submit a report on a published opportunity with a reason and optional notes.
- The report is stored and visible to admins.
- Submitting a report does not change the opportunity's public status immediately.
- The user receives a confirmation that the report was received.

---

## Technical Requirements

### TR-01 — Next.js with TypeScript strict mode
Implement the application in Next.js with TypeScript strict mode.

**Acceptance criteria**
- `tsconfig.json` has `"strict": true`.
- `tsc --noEmit` passes with zero errors on every committed build.
- No `any` without an explicit documented justification.

---

### TR-02 — PostgreSQL on Supabase
Use PostgreSQL, hosted on Supabase, as the primary relational data store.

**Acceptance criteria**
- The application connects only to the Supabase-hosted PostgreSQL instance.
- No other database engine is introduced.
- Connection strings are in environment variables; never hardcoded.

---

### TR-03 — Drizzle ORM and version-controlled migrations
Use Drizzle ORM and version-controlled database migrations.

**Acceptance criteria**
- All schema changes use Drizzle Kit `generate` + `migrate` (or `push` for early dev, documented).
- Migration files are committed to the repository.
- The schema is defined in TypeScript in `src/db/schema/`.
- No raw SQL DDL is executed outside the migration system.

---

### TR-04 — Runtime validation
Validate API inputs and structured AI outputs at runtime.

**Acceptance criteria**
- Every server action and route handler validates its input with a Zod schema before processing.
- Every DeepSeek response is validated with a Zod schema before being shown or persisted.
- Validation failures return a structured error; they do not crash the handler or expose stack traces.

---

### TR-05 — Server-side authorization
Enforce authorization on the server for every protected operation; hiding UI controls is not authorization.

**Acceptance criteria**
- Every server action and route handler that touches user-owned or admin-only data checks the session and role before processing.
- Tests confirm that a request without a valid session returns 401/403.
- Tests confirm that a valid session for user A cannot read or write user B's profile, assessments, saved opportunities or applications.

---

### TR-06 — Data privacy
Keep user profile, assessment and application data private to the owning user and authorized administrators.

**Acceptance criteria**
- Database queries for profile, eligibility_assessments, match_results, saved_opportunities and applications always include a `user_id = currentUser.id` filter or equivalent RLS policy.
- An admin can read these records for support purposes; a regular user cannot.

---

### TR-07 — Deterministic eligibility logic
Implement eligibility checks in deterministic application logic wherever criteria are structured.

**Acceptance criteria**
- The eligibility engine (`src/modules/eligibility/`) has no imports from the AI module.
- Given the same profile and criteria inputs, the engine always returns the same output.
- Unit tests cover all outcome states and boundary conditions.

---

### TR-08 — Separated domain operations
Keep eligibility, relevance ranking and readiness analysis as separate domain operations.

**Acceptance criteria**
- Eligibility logic lives in `src/modules/eligibility/`.
- Matching/relevance logic lives in `src/modules/matching/`.
- Readiness/AI logic lives in `src/modules/readiness/`.
- No module imports domain logic from another module's internal files; they communicate through exported typed interfaces.

---

### TR-09 — Internal AI service boundary
Route LLM calls through an internal service boundary and validate outputs against schemas; use DeepSeek as the sole provider through the Vercel AI SDK.

**Acceptance criteria**
- All DeepSeek calls go through `src/lib/ai/`.
- `src/lib/ai/` is the only place that imports from `@ai-sdk/deepseek` or `ai`.
- The module exports typed functions; callers do not construct prompts or parse raw API responses.
- The first build task verifies structured-output support for `deepseek-v4-flash`; if unsupported, text generation with Zod is used.

---

### TR-10 — Source provenance
Store source provenance and verification timestamps for published opportunity facts.

**Acceptance criteria**
- Every published opportunity has at least one `opportunity_sources` row with a non-null `source_url` and `checked_at`.
- The admin UI requires a source URL before an opportunity can be moved to `published_open`.
- `last_verified_at` on the opportunity is updated whenever a `verification_events` row with outcome `approved` is recorded.

---

### TR-11 — Explicit unknown and missing states
Represent missing, unknown and ambiguous facts explicitly.

**Acceptance criteria**
- Null database columns for unknown facts are distinct from zero or empty string.
- Funding components, eligibility criteria and profile fields that are missing are stored as null, not as a default assumed value.
- The UI renders null/unknown states with explicit labels (e.g., "Not specified", "Unknown").

---

### TR-12 — Database constraints and indexes
Use database constraints and indexes for integrity and common catalogue queries.

**Acceptance criteria**
- Primary keys on all tables.
- Foreign keys with documented `ON DELETE` behaviour on all relationship columns.
- Unique constraints where business rules require them (e.g., one profile per user, one saved-opportunity record per user+opportunity pair).
- Indexes on columns used in common catalogue filters: category, lifecycle_status, deadline, destination.

---

### TR-13 — Server-side secrets
Keep secrets and provider API keys on the server; never expose them in client bundles.

**Acceptance criteria**
- `DEEPSEEK_API_KEY`, `DATABASE_URL` and Supabase service-role keys are used only in server-side code.
- `next.config.ts` does not expose these values in `NEXT_PUBLIC_` variables.
- `.env.example` lists all required variables without real values; `.env.local` and `.env` are in `.gitignore`.

---

### TR-14 — Environment variables and example file
Use environment variables and provide an example environment file without real secrets.

**Acceptance criteria**
- `.env.example` contains all required variable names with placeholder values and inline comments.
- The application fails at startup with a clear error if required environment variables are missing.
- No secrets appear in any committed file.

---

### TR-15 — Automated tests
Maintain automated tests for eligibility rules, authorization boundaries and critical workflows.

**Acceptance criteria**
- Eligibility engine: unit tests cover all outcome states, mandatory-fail logic, unknown handling, needs-review flag.
- Authorization: tests confirm unauthenticated and cross-user access is rejected.
- Critical workflows: at minimum, public catalogue load, profile save, opportunity save, application status update.
- Tests run with `npm test` or equivalent and exit 0 when passing.

---

### TR-16 — Accessible and responsive UI
Use accessible, responsive UI patterns for mobile and desktop.

**Acceptance criteria**
- Pages render correctly on viewport widths from 375px (common phone) to 1280px.
- Interactive elements (buttons, links, form fields) have accessible labels.
- Colour contrast meets WCAG AA for text on background.
- shadcn/ui components are used for common patterns; custom components follow the same accessibility patterns.

---

### TR-17 — Consistent timezone handling
Record timestamps in a consistent timezone strategy and render deadlines in a clearly identified timezone.

**Acceptance criteria**
- All timestamps are stored as UTC in the database.
- Deadlines are displayed with the timezone clearly labelled (e.g., "15 Jan 2027, 11:59 PM WAT").
- The admin form for opportunity deadline requires a timezone input.

---

### TR-18 — No unapproved infrastructure
Do not introduce vector search, Redis queues or separate services without a documented need.

**Acceptance criteria**
- `package.json` contains no `ioredis`, `bull`, `bullmq`, `pgvector`, `@pinecone-database/pinecone` or similar dependencies.
- Any deviation requires a written decision record approved by Joshua and Samuel before the dependency is added.
