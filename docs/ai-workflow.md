# How I work with AI agents on NestJS and Next.js projects

This is how I use AI coding agents on any project with a NestJS backend and a Next.js frontend: what I set up in each repository, the loop I run for every feature, how the two repositories stay in sync, how I check the agent's work, which tests a feature needs before release, how I keep token cost under control, and how I add AI features to a product.

The split of work is the same on every project. The agent writes the code and the tests. I own the spec, I make the product decisions, and I accept work only on evidence I can re-run.

My main agent is Claude Code. The spec and the Definition of Done are files in the repository, so the workflow does not depend on one tool. A few environment rules still live in Claude Code's memory; moving them into an `AGENTS.md` in each repository is the first of the next steps in section 7. The examples are real incidents from my own work.

## Summary against the requirement (Working with AI)

| # | Requirement | How I meet it | Section |
| :-- | :-- | :-- | :-- |
| 1 | Working with AI coding agents: understanding a codebase, planning, generating code, generating tests, tracing root causes | A fixed loop per feature: the agent reads the spec and the code, asks the open questions, updates the docs, builds, tests and reports. One session covers both repositories, and each root cause is written up with the test that guards it | 2, 3, 4 |
| 2 | Understanding AI's strengths and weaknesses: guarding against hallucination, verifying with real code and tests | Known failure modes, each with a counter: the spec as the source of truth, the framework's own docs, tests that are themselves tested (mutation checks), and every mistake turned into a written rule | 5 |
| 3 | Writing automated tests (unit / integration) before release | A test matrix from unit to load on real infrastructure, where every business rule has a test that fails when the rule breaks; a mutation check per module; CI on every push | 6 |
| 4 | Applying AI to my own workflow to maximise speed and quality | The same repository kit on every project, context kept in files, small rounds with one report each, isolated test stacks, fakes for every external provider, and models and effort matched to the task to control token cost | 1, 7 |
| 5 | Automation and AI features: extracting information from images, suggesting customer-care scripts, optimising marketing | A design: one AI gateway in NestJS and review screens in Next.js, with schema validation, human approval, failure handling and evals before release. Not shipped yet; the first slice is planned | 8 |

## 1. What I set up in every repository

Each project gets the same kit before any feature code. It gives the agent one place to read the rules, and me one place to check the work.

```text
docs/
├── 01-Supporting-Modules.md   shared building blocks the agent must reuse (auth, cache, locks, events, storage…)
├── 02-Core-Modules.md         services and business rules, per module
├── 03-Database.md             tables, indexes, constraints, migration rules
├── 04-Swagger-API.md          API contract: endpoints, DTOs, error codes (OpenAPI)
├── 05-Features-List.md        features, permissions per role, the frontend map
└── 06-Build-Plan.md           decision log, build order, Definition of Done, progress
modules-docs/                  one completion report per round
```

| Piece | NestJS repository | Next.js repository | Why it exists |
| :-- | :-- | :-- | :-- |
| Spec | `docs/01–06` | None of its own: the agent reads the backend's spec (section 3) | One source of truth; copies drift |
| Agent rules | `AGENTS.md` with the stack, the conventions and the environment rules; `CLAUDE.md` as a one-line pointer to it | The same, plus the block `next dev` writes into `AGENTS.md`: read the docs bundled with the installed Next.js before coding | Rules live in the repository, not in one tool |
| Contract | DTOs produce the OpenAPI document | Types generated from it, committed, never edited by hand | Backend and frontend cannot drift apart |
| Server boundary | Guards, pipes and services: the API decides every rule | For apps with sign-in, BFF route handlers: sessions, token refresh, CSRF, header forwarding | Tokens never reach the browser |
| Tests | Unit, e2e on real infrastructure, fake third-party servers, a Postman collection, a load harness, and the API test stack the frontend's tests use | Unit, Playwright against that API test stack | Proof instead of claims |
| CI | Lint, build, unit, e2e, migration drift check, dependency audit, image build | Typecheck, lint, unit, build, dependency audit, image build | Regressions stop at the push |
| Reports | `modules-docs/`, one per round, covering both repositories | — | Hand-off notes and evidence |

Where a repository does not have its `AGENTS.md` yet, its rules sit in the build plan and in the agent's memory until they move there (section 7).

**Order on a new project:**

1. Docs 01–06 written and approved; the build plan has its Definition of Done before any code exists.
2. `AGENTS.md` and `CLAUDE.md` in both repositories.
3. The supporting layer from doc 01: auth, tenancy, caching, locking, events, storage, audit, one error format. Business modules come after it, so the agent reuses one way of doing each of these instead of inventing a new one per feature.
4. Docker Compose for the infrastructure, the isolated test stacks and the fake third-party servers.
5. CI in both repositories.
6. Then the first feature goes through the loop.

## 2. The loop for each feature

```text
spec (docs/01–06) ─► agent reads the spec and the code, lists gaps and open questions
                                        │
                                        ▼
                  I choose; the choice is logged as a numbered decision
                                        │
                                        ▼
                 agent updates the docs first, then builds the feature
                                        │
                                        ▼
   Definition of Done: schema · lint · build · unit · e2e · mutation · live HTTP · browser
                                        │
                                        ▼
       report in modules-docs/ ─► agent stops ─► I review ─► next feature
```

| Step | The agent | Me | Written down |
| :-- | :-- | :-- | :-- |
| 1. Read | Reads the spec, the last report and the code the feature touches; lists where the docs disagree with each other or with the code | Ask for the feature | Gap list |
| 2. Ask | Turns each open point into a question with options and their consequences | Choose | A "What you chose" table in the report; a numbered decision in doc 06 |
| 3. Docs first | Updates services, schema, API contract, features and permissions | Approve | Doc changes land before any code |
| 4. Build | Migration, entities, services on the shared modules, controllers and DTOs; frontend screens on generated types | — | Code |
| 5. Prove | Runs every Definition of Done check and fixes what fails | — | Test counts, mutations caught, problems found |
| 6. Stop | Writes the report, then waits | Read it; confirm or send back | One report per round |

My gates are steps 2, 3 and 6.

### My Definition of Done

A feature is done only when all of these hold. Then the agent stops and waits for my confirmation.

- **Schema:** the migration matches the spec and runs up → down → up; entities match the migrations (no drift); every constraint with a regex or literal has an e2e test that inserts one valid and one invalid row.
- **Reuse:** services use the shared module the spec names for each concern.
- **Unit tests, behaviour not coverage:** every rule has a test that fails when the rule breaks: boundaries, races, wrong state changes, cross-tenant access, personal data in responses or logs. Tests assert what the client sees: status, error code, error details.
- **Mutation check:** key rules are broken on purpose and each one turns a test red; the report lists the mutations tried.
- **E2E on real infrastructure:** every endpoint, every documented status and error code, the permission matrix per role, tenant isolation, idempotency where it is required.
- **Live HTTP run:** the running app called over HTTP with real tokens (Postman / newman).
- **Frontend:** typecheck, unit tests, browser tests on the production build (twice, from a clean database), browser mutants with a control run.
- **Close-out:** lint clean, every suite green, the seed runs, docs updated wherever the work found a gap, and a short report.

### Request templates

```text
Feature request
  Build <module>. Sources: <doc sections>.
  First list where the docs disagree with each other or with the code, and ask me the open
  questions with options. Update the docs once I answer, then build.
  Done means every item of the Definition of Done, with the numbers in the report. Then stop.

Bug request
  Symptom, exact steps or payload, expected vs actual.
  Reproduce it with a failing test first. Find the cause and say why the existing tests
  missed it. Make the smallest fix, then break the fix on purpose and show the test going red.

Cross-check request
  Trace every event to its listeners, every call from one module into another and every
  shared table. For each mismatch: where it is, who would notice, the fix and the test that guards it.
```

### Same loop, different grounding for NestJS and Next.js

| | NestJS | Next.js |
| :-- | :-- | :-- |
| What grounds the agent | The spec, and a table in the build plan naming the shared module each concern must use | The backend's contract and frontend map, read from the backend repository, plus the docs bundled with the installed Next.js, which `AGENTS.md` sends the agent to before it writes code |
| Contract | One declaration per field for both the JSON and the OpenAPI schema (`@Expose` + `@ApiProperty`); a test fails any route without a response DTO | Types generated from the OpenAPI document; one data-access file per module (e.g. RTK Query endpoints); no hand-written response types |
| Pitfalls I test for | Constraint regexes escaped wrongly in migrations, query-string booleans, N+1 reads, rate-limit keys behind shared networks, events published but never consumed, personal data in logs | Input before hydration, state kept in hidden pages, a background refetch overwriting edits, streaming that changes status codes, outdated framework APIs |
| Test tools | Jest; Supertest on Docker PostgreSQL, Redis and object storage, with the app on its production database role; fake third-party servers; Postman; a load harness | Vitest and Testing Library; Playwright on the production build against the API test stack; Lighthouse |

## 3. How the NestJS and Next.js repositories stay in sync

The backend and the frontend live in separate repositories. These rules keep them from drifting apart.

### One session sees both repositories

- Work that touches both sides runs in one agent session started in the backend repository, where the spec and the reports live, with the frontend repository added as a second working directory (`claude --add-dir <path-to-web-repo>`, or `/add-dir` inside a session). The agent reads the contract and changes both sides in the same round.
- A session started in the frontend repository adds the backend repository the same way, so it reads the current spec and reports instead of a copy.
- The frontend repository keeps no hand-maintained copy of the spec. Copies drift: I have seen a frontend copy of the contract fall behind the original by whole modules. Its only contract file is generated.

### The contract pipeline

```text
NestJS DTOs  (@Expose + @ApiProperty: one declaration for the JSON and the schema)
   │  served by the API test stack
   ▼
OpenAPI document at /api/docs-json
   │  npm run api:types   (openapi-typescript; API_SPEC_URL points it at another API)
   ▼
lib/api/generated/schema.d.ts   committed in the frontend repository, never edited by hand
   │
   ▼
tsc --noEmit   every screen the change breaks fails to compile, locally and in CI
```

On the API side, one test fails any route without a response DTO, and another scans every response DTO in the OpenAPI document for broken references. An unnamed nested DTO once broke 63 schema references, which would have stripped the nested types from every generated client.

### The BFF boundary

For apps with sign-in, the browser talks only to the Next.js server. A thin backend-for-frontend (BFF) made of route handlers sits between the browser and NestJS.

**In the BFF:**

- `/api/auth/*`: sign-in and sign-out. A token pair from the API becomes httpOnly cookies, and the browser gets only session information.
- `/api/bff/[...path]`: forwards each call to the API's `/api/v1/<path>` with the access token, language, tenant header and idempotency key. When the token has expired, one refresh serves all concurrent requests, because refresh tokens rotate and a reused one revokes the session.
- A CSRF check on every mutation (same origin plus a custom header), and allowlists for the request and response headers that may cross.
- The visitor's address, forwarded with a shared key, so the API's per-IP limits see real visitors rather than the Next.js server.

**Not in the BFF:** business rules, permission decisions and response reshaping. These rules keep it that way:

- **Pass-through only.** The BFF never reshapes a response, so the generated types describe exactly what the browser receives. Typed calls go through RTK Query endpoints (one file per module) to `/api/bff/...`. Errors the BFF raises itself use the API's error envelope.
- **Shaping lives in named adapters.** Where the frontend must combine API data with page content (on the server, cached and revalidated by tag), it does so in a server-only adapter with its own unit tests, never in the forwarder.
- **The API stays the authority.** Role-based screens only hide what the API would refuse anyway.
- **Known limit:** refreshes are collapsed per Next.js process, so several instances need shared refresh state or sticky sessions.

### When the frontend finds a gap mid-round

When the frontend needs a field or an endpoint the API does not have:

1. Update the contract (doc 04) and, if it changes who may do what, the feature list (doc 05). A product choice gets a numbered decision.
2. Change the NestJS DTO or endpoint together with its unit and e2e tests.
3. Restart the API test stack and regenerate the types in the frontend repository (`npm run api:types`).
4. Change the frontend against the new types until typecheck and tests pass.
5. Commit the backend first, then the frontend, and list the change in the round's report.

Never hand-edit the generated types, and never paper over a missing field in the BFF.

### One test stack, one report

- The backend repository provides the API instance the frontend's tests run against: its own database, Redis database and port, fakes for every third party, and relaxed sign-in limits so a suite can sign in repeatedly. Playwright and the type generator both point at it.
- Reports live in the backend repository's `modules-docs/` and cover both sides. There is one per round, not one per prompt, because per-prompt reports turn into noise.

## 4. What I use the agent for

### Reading and understanding a codebase

- **On a codebase I don't know yet**, the first request is read-only: map the modules, entry points, data flow and conventions, and answer with file paths rather than file dumps. No edits until that map is right.
- **Before each feature**, the agent compares the docs with each other and with the code.
  > **Example:** the API contract listed five endpoints for one module while two other docs described eighteen operations. The gap became a decision, the docs were fixed, and then the module was built.
- **Cross-check rounds** read the whole system: events to listeners, calls between modules, shared tables.
  > **Example:** one round found five cross-module defects, including an event queue that nothing consumed.

### Planning and architecture analysis

- **Questions, not assumptions.** Open product points come back as options with their consequences. My answer is logged as a numbered decision that points to every doc section it changes.
- **Split before starting.** A large module is cut in two before work begins, for example invoicing and checkout settlement.
- **"Adapter + fake, choose later"** when a third-party provider is not chosen yet: a provider-neutral port, a fake server for the tests, and a feature flag that keeps it off.
- **Decisions from measurements.**
  > **Example:** profiling under load showed one instance is bound by its single CPU thread at about 160–190 requests per second, with no single hot spot. That led to concrete settings (database pool of 40, two instances) instead of guesses.

### Generating code

- **Reuse is enforced.** The build plan maps each concern to a shared module, so the agent does not invent a second way to do auth, caching, locking or events.
- **Cross-cutting changes come with a guard test.**
  > **Example:** moving every route to one response format, together with a test that scans every controller and fails any route without a response DTO.
- **Frontend code is built on generated types** and a shared component kit, so a backend change shows up as a type error rather than a runtime surprise.

### Generating tests

- **Behaviour, not coverage**, as in the Definition of Done.
- **Fake servers for third parties**, with real signature checks where the provider signs its calls (payments, messaging), so full flows run offline and give the same result every time.
- The agent also maintains the Postman collection and the load harness.

### Finding root causes

How I ask for it: reproduce with a failing test, find the cause, explain why the existing tests missed it, make the smallest fix, then break the fix on purpose. Examples:

| Symptom | Root cause | Guard added |
| :-- | :-- | :-- |
| With Redis on (the normal setup), no notification was ever sent; 687 events were waiting | Events were published to a BullMQ queue that nothing consumed. The suites ran with the poller off or called the listeners directly, so they could not see it | A worker for the queue, and an acceptance suite with every background part switched on |
| Behind one shared network, only 5 of 80 users could sign in per minute | Rate limits were keyed by IP, and everyone on that network shares one NAT address | Limits keyed per IP + account or IP + token, with a per-IP ceiling; a load scenario for it |
| A voided record looked current | `includeVoided=false` arrived as the string `"false"` and became `true` before the DTO read it | The DTO reads the raw value; regression test |
| Every list screen scrolled sideways by 1 px | A grid rule reaches 1 px past its box on purpose, and a frame with `overflow-y: auto` scrolls on the x axis too. The old test measured only the table | `overflow-x: hidden` on the frame; the browser test measures every scroller on ten screens at five widths |
| An unknown URL showed the 404 page with HTTP 200 | Reading a cookie made pages render per request, and a streamed page has already sent its status | The 404 page in its own route group, prerendered with a real 404 |

## 5. Where AI goes wrong, and how I keep it honest

Three rules sum it up. Nothing is done without a command output I can re-run. A test that has never failed proves nothing. Tests run against what ships: production builds, the production database role, real HTTP.

**What agents do well:** breadth (checking a long spec against many modules), volume with consistency (test suites, collections, a refactor across every route), and patience with repetitive work (re-running suites from a clean database, writing every report the same way).

**Failure modes I plan for**, each seen in practice:

| Failure mode | Seen in practice | Counter |
| :-- | :-- | :-- |
| Fills gaps in the spec with plausible inventions | Docs that disagreed: a contract with 5 endpoints where the feature list implied 18 operations | The spec is the source of truth; open points become questions; docs change before code |
| Uses outdated framework APIs | Next.js 16 conventions (`proxy.ts`, `use cache`) are newer than most training data | `AGENTS.md` sends the agent to the bundled framework docs; typecheck and build run in CI |
| Writes tests that pass but protect nothing | Mutation checks found real test gaps in 9 of 10 API modules | A mutation check per module; every survivor becomes a test or is shown to be equivalent |
| Reports success from the wrong build | Postman runs against an instance left over from an earlier session; browser mutants against a stale server | Scripts refuse to run when their port is taken; servers are found by command line; the report was corrected |
| Generates subtly wrong code that tools do not check | A regex in a database CHECK was escaped twice, so every phone number would have been rejected; the drift check ignores CHECKs | A valid and an invalid insert test for every constraint with a regex |
| Tests the parts and misses the whole | Suites with background workers off missed a queue that nothing consumed | An acceptance suite with everything on; cross-check rounds |
| Lets copies of the truth drift | A frontend copy of the API contract fell behind the original by whole modules | One spec, read from the backend repository; the only contract file in the frontend is generated |
| Takes destructive shortcuts in the environment | A `git checkout` used to undo a mutant wiped an uncommitted fix; a PowerShell rewrite turned Vietnamese UTF-8 text into mojibake | Environment rules loaded in every session: save and restore files instead of git restore, edit files with editor tools only (in the agent's memory today, in `AGENTS.md` next) |

**Standing controls:**

- A Definition of Done made of commands, and a stop after each feature.
- Real infrastructure in tests, with the app on its production database role. Where row-level security exists, a second suite runs as superuser to prove the application's own checks.
- Live HTTP runs, and browser tests run twice from a clean database.
- Reports that state failures instead of hiding them, for example a report listing 14 Postman failures caused by an unreachable payment sandbox.
- Rules from past mistakes, loaded in every session.
- CI on every push.

## 6. Automated tests before release

| Layer | NestJS | Next.js | What it proves |
| :-- | :-- | :-- | :-- |
| Unit | Jest: domain rules, guards, pipes, convention guards | Vitest and Testing Library: data layer, BFF forwarding and sessions, permissions, components in jsdom | Each business rule, at its boundaries |
| Integration (e2e) | Supertest on Docker PostgreSQL, Redis and object storage; fake third-party servers | — | Real SQL, transactions, constraints, permissions per role, isolation, idempotency |
| Acceptance | A full business flow over HTTP with every background worker on, plus race and wrong-case tests | — | The modules work together |
| Contract | Response-DTO guard; the OpenAPI document checked for broken references; entities vs migrations drift check in CI | Types generated from OpenAPI; `tsc --noEmit` in CI | Backend and frontend agree on every shape |
| Browser e2e | — | Playwright on the production build against the API test stack, twice from a clean database | User flows per role, including refused actions |
| Live HTTP | Postman / newman, tokens captured by scripts | — | The running app, outside the test harness |
| Load, peak, stress, soak check | A scripted harness on production-like data | Lighthouse, before and after | Capacity, graceful overload, memory trends, correct data under load |
| Mutation | Deliberate bugs in key rules and in each bug fix | Unit mutants, and browser mutants each on its own production build with a control run | That the tests can fail |

**Load tests**, for anything with real traffic or money:

- Build a world like production (volumes, history), created through the API where possible.
- Pin production limits (rate limits, pool sizes, timeouts) and give the fakes realistic latency.
- Scenarios: a normal day, the busiest day, a burst, a sign-in spike, hostile traffic, concurrent edits of the same records, a sustained soak check, a stress ramp, two instances.
- Record p50 / p95 / p99 per endpoint, status codes, memory, event-loop lag and the database pool.
- End every scenario with database checks (the money adds up, nothing is recorded twice), not only HTTP codes.
- The soak check runs for 15 minutes per round and shows memory and database-pool trends. Slow leaks need a multi-hour soak, which belongs before a launch.

**CI on every push:**

- Backend: lint → build → unit → e2e with PostgreSQL, Redis and object storage as services → migration drift check → dependency audit → image build.
- Frontend: typecheck → lint → unit → build → dependency audit → image build.
- Browser, Postman and load runs need the full stack, so they run locally for each round, and their results go into that round's report.

> **Example:** one load round found seven defects that functional tests could not, such as payment-provider callbacks being rate-limited and users on one shared network locking each other out.

## 7. Speed, quality and token cost

- **Context lives in files, not in the chat.** The spec, the build plan's progress table and the last report bring a fresh session up to speed, so I can clear the context between tasks without losing anything.
- **Small rounds, one report each.** Reviewing a round takes one read.
- **One isolated stack per purpose.** Development, e2e, Postman, load and the frontend's test API each get their own database, Redis database and port, so runs never touch each other's data.
- **A fake for every external provider** (payments, messaging, e-invoicing, SMS, DNS), so full flows run offline and repeatably.
- **Quality rounds on a schedule.** Every few features comes a round with no new features: a cross-module check, a load test or a frontend integration.

> **Example of pace:** one project went from a supporting layer to ten business modules, cross-check and load rounds, a full web integration and a platform ready to deploy in about three weeks, all through the same Definition of Done. Along the way its API unit tests grew from 508 to 804 and its e2e tests from 102 to 392.

### Models, effort and token cost

**Today:** one main session, on Opus at medium effort, with effort set per model in Claude Code's settings. Cost is held down by the habits above: a fresh session rebuilds its context from the spec and the last report instead of carrying a long chat, rounds stay small, and the agent answers with file paths and tables rather than file dumps.

**Routing plan** (next): match each kind of work to the cheapest model that does it well.

| Work | Agent | Model and effort | Tools |
| :-- | :-- | :-- | :-- |
| Codebase and spec scans, cross-check sweeps, log triage | `scout` subagent | Haiku, low | Read, Grep, Glob |
| Spec changes, architecture, hard root causes | `architect` subagent | Opus, high | Read-only, plan mode |
| Feature code and tests, backend and frontend | Main session or builder subagents | Sonnet or Opus, medium | Edit, Write, scoped shell |
| Review of diffs that touch auth, money or migrations | `auditor` subagent, plus a second model | Opus, high | Read-only |
| Report drafting | `reporter` subagent | Haiku, low | Write to `modules-docs/` only |

The mechanics: each subagent gets its own model, effort and tool list in `.claude/agents/*.md`, so expensive models run only where they pay off. Subagents return `file:line` findings rather than file dumps, which keeps the main context small. Deterministic checks such as typecheck and lint run as hooks rather than costing agent turns.

### Target setup and status

| Target | Status |
| :-- | :-- |
| Spec and checklist before code, with a human gate | In use |
| A completion report with raw evidence | In use, one per round rather than per prompt |
| "No-lie" test rule; tests must fail when the logic breaks | In use: the Definition of Done and the mutation check |
| Root-cause protocol: capture, failing test, trace, smallest fix | In use |
| Test matrix from unit to soak | In use, with Docker Compose instead of Testcontainers, a scripted load harness instead of k6, and a 15-minute soak check rather than a multi-hour soak. AI evals come with AI features (section 8) |
| Shared Zod contracts package | Replaced by types generated from OpenAPI (section 3) |
| `AGENTS.md` rulebook with a thin `CLAUDE.md` in every repository | Partly: frontend repositories have the framework's `AGENTS.md` block; backend rules live in the Definition of Done and the agent's memory |
| Subagents per role, each with its own model and effort | Next. Today the main session runs on Opus at medium effort |
| Hooks that run typecheck and lint after each edit | Next. Today these run as Definition of Done steps and in CI |
| A second model reviewing risky diffs | Next |
| A `git worktree` per agent for parallel backend and frontend work | Next. Today parallel runs are separated by stacks, ports and databases |
| Gemini CLI and Cursor in the loop | Next |

### Next steps, in order

1. **Rules into the repository.** An `AGENTS.md` in each backend repository with the environment rules now in the agent's memory (no git restore during mutation runs, editor tools only for edits, no test run on a port that is already taken) and the Definition of Done's key rules, such as the valid and invalid insert test for every regex constraint. A one-line `CLAUDE.md` points to it in every repository. After this step the rules are fully tool-agnostic.
2. **Cheaper reading, automatic checks.** A read-only `scout` subagent (Haiku, low effort) for step 1 and cross-check sweeps; a hook that runs `tsc --noEmit` and lint after edits; a second-model review of every diff that touches auth, money or migrations.
3. **The first AI feature slice** (section 8).

## 8. AI features in a product

**Status: designed, not shipped yet.** The first slice is planned at the end of this section. The design follows the same pattern as my other third-party integrations: a provider-neutral port, a fake server in the tests, and a feature flag.

| Capability | Flow (NestJS + Next.js) | Guardrails | Measured by |
| :-- | :-- | :-- | :-- |
| Extract product information from images | Next.js uploads to object storage with a presigned URL → NestJS queues a job (outbox → BullMQ) → a vision model returns fields against a strict JSON schema → Zod validation → Next.js shows the image beside the prefilled form, with low-confidence fields marked → saved only after staff approve | Fields below the confidence threshold are flagged; nothing is saved without approval; the image and the raw output are kept for audit | Field accuracy on a labelled set, schema-valid rate, latency, cost per image |
| Suggest customer-care chat replies | A message arrives → NestJS fetches only what this customer may see (orders, product data, policy passages, recent messages) → a fast model drafts two or three replies that cite their sources → the staff member edits and sends in Next.js | Prompt-injection filtering on input; no automatic sending on refunds or complaints; personal data masked in logs | Share of drafts sent, how much they were edited, response time |
| Optimise marketing campaigns | A scheduled job aggregates real KPIs (impressions, CTR, conversion, CAC, ROAS) → a stronger model finds weak segments, drafts ad and email variants, and proposes budget shifts → a person approves | Every suggestion is stored with its baseline; A/B tested before it scales; no automatic budget changes | Lift against a control group |

### One gateway for all three (`AiGatewayModule`)

- A provider-neutral port, so the model can change without touching features, with the model chosen per feature (vision, fast drafts, deeper analysis).
- Calls behind a circuit breaker and bulkhead, with retries, backoff and timeouts.
- Prompts versioned in the repository; every output validated with Zod before it is used.
- Tokens, latency and cost per call and per feature in the metrics; every suggestion, and who accepted it, in the audit log.
- A fake model server for deterministic e2e tests, and a feature flag per capability.

### Failure handling

| Failure | Handling |
| :-- | :-- |
| Output that does not match the schema | Zod rejects it. One repair attempt sends the validation errors back to the model; after that the job falls back to manual entry. Partial output is never stored |
| A slow or failing provider | The work runs as a queued job with a timeout, behind the circuit breaker. The screen shows the job's progress (pushed over SSE or WebSocket) and always offers manual entry |
| Invented values | Only schema fields are accepted. Each value carries its confidence and its source (an image region or a record ID); low confidence is flagged for review |
| Prompt injection | Customer text and retrieved records are passed as data, never as instructions. The model cannot trigger actions, and a reply that cites a record ID that was not retrieved is dropped |
| Cost overrun | Budgets and alerts per feature; results cached by input hash; a small model first, and a larger one only when confidence is low |
| Personal data | Only the fields a task needs are sent; logs are masked; providers must have a data-processing agreement; stored inputs have a retention limit |

### Evals before release

- A labelled set per feature, scored on every prompt or model change: field-level accuracy (exact match after normalisation), precision and recall per field, schema-valid rate, p95 latency and cost per call.
- Thresholds are release gates: a drop below them blocks the change like a failing test.
- The mutation check covers the guardrails too: remove the threshold, the approval step or the masking, and a test must go red.
- Replies and marketing copy also need measurement in use, because offline scores are not enough: the share of drafts sent unedited, and lift against a control group.

### The first slice

The smallest version that proves the whole pattern end to end: one image type, one model behind the gateway port, a Zod schema for its fields, a fake vision server for the e2e tests, a Next.js review screen with the image beside the prefilled form, a 20-image labelled set with a scoring script, and the feature flag off by default.
