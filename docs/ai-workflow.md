# How I work with AI agents on NestJS and Next.js projects

This is how I use AI coding agents on any project with a NestJS backend and a Next.js frontend: what I set up in each repository, the loop I run for every feature, how the two repositories stay in sync, what I use the agent for, how I check the agent's work and review its code, what the agent is allowed to touch, which tests a feature needs before release, how I keep token cost under control, and how I add AI features to a product.

The split of work is the same on every project. The agent writes the code and the tests. I own the spec, I make the product decisions, I read every diff before it merges, and I accept work only on evidence I can re-run.

My main agent is Claude Code. The spec and the Definition of Done are files in the repository, so the workflow does not depend on one tool. A few environment rules still live in Claude Code's memory; moving them into an `AGENTS.md` in each repository is the first of the next steps in section 9.

## At a glance

| # | Skill | How I do it | Section |
| :-- | :-- | :-- | :-- |
| 1 | Working with AI coding agents: understanding a codebase, planning, generating code, generating tests, tracing root causes | A fixed loop per feature: the agent reads the spec and the code, asks the open questions, updates the docs, builds, tests and reports. One session covers both repositories, and each root cause is written up with the test that guards it | 2, 3, 4 |
| 2 | Understanding AI's strengths and weaknesses: guarding against hallucination, verifying with real code and tests | Known failure modes, each with a counter: the spec as the source of truth, the framework's own docs, tests that are themselves tested (mutation checks), and every mistake turned into a written rule | 5 |
| 3 | Reviewing AI-written code before it merges | Every diff read against the spec and a checklist, tests first and sensitive paths line by line; one branch per round, and a pull request with green CI before anything reaches `main` | 6 |
| 4 | Using AI agents safely | No secrets, production access or real customer data within the agent's reach; what it may run is set by allow, ask and deny rules committed with the repository | 7 |
| 5 | Writing automated tests (unit / integration) before release | A test matrix from unit to load on real infrastructure, every suite on its own test database rather than the development one; every business rule has a test that fails when the rule breaks; a mutation check per module; CI on every push | 8 |
| 6 | Applying AI to my own workflow to maximise speed and quality | The same repository kit on every project, context kept in files, small rounds with one report each, isolated test stacks, fakes for every external provider, and models and effort matched to the task to control token cost | 1, 9 |
| 7 | Automation and AI features: extracting information from images, suggesting customer-care scripts, optimising marketing | A design: one AI gateway in NestJS and review screens in Next.js, with schema validation, human approval and failure handling | 10 |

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
| Agent rules | `AGENTS.md` with the stack, the conventions and the environment rules; `CLAUDE.md` as a one-line pointer to it; `.claude/settings.json` with what the agent may run and read (section 7) | The same, plus the block `next dev` writes into `AGENTS.md`: read the docs bundled with the installed Next.js before coding | Rules live in the repository, not in one tool |
| Contract | DTOs produce the OpenAPI document | Types generated from it, committed, never edited by hand | Backend and frontend cannot drift apart |
| Server boundary | Guards, pipes and services: the API decides every rule | For apps with sign-in, BFF route handlers: sessions, token refresh, CSRF, header forwarding | Tokens never reach the browser |
| Tests | Unit, e2e on real infrastructure with its own test database, fake third-party servers, a Postman collection, a load harness, and the API test stack the frontend's tests use | Unit, Playwright against that API test stack | Proof instead of claims |
| CI | Secret scan, lint, build, unit, e2e, migration drift check, dependency audit, image build | Secret scan, typecheck, lint, unit, build, dependency audit, image build | Regressions stop at the push |
| Reports | `modules-docs/`, one per round, covering both repositories | — | Hand-off notes and evidence |

Where a repository does not have its `AGENTS.md` yet, its rules sit in the build plan and in the agent's memory until they move there (section 9).

**Order on a new project:**

1. Docs 01–06 written and approved; the build plan has its Definition of Done before any code exists.
2. `AGENTS.md`, `CLAUDE.md` and the agent's permission settings in both repositories, and branch protection on `main`.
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
       report in modules-docs/ ─► agent stops ─► I review the diff ─► pull request, green CI ─► merge
```

| Step | The agent | Me | Written down |
| :-- | :-- | :-- | :-- |
| 1.&nbsp;Read | Reads the spec, the last report and the code the feature touches; lists where the docs disagree with each other or with the code | Ask for the feature | Gap list |
| 2.&nbsp;Ask | Turns each open point into a question with options and their consequences | Choose | A "What you chose" table in the report; a numbered decision in doc 06 |
| 3.&nbsp;Docs&nbsp;first | Updates services, schema, API contract, features and permissions | Approve | Doc changes land before any code |
| 4.&nbsp;Build | Migration, entities, services on the shared modules, controllers and DTOs; frontend screens on generated types | — | Code |
| 5.&nbsp;Prove | Runs every Definition of Done check and fixes what fails | — | Test counts, mutations caught, problems found |
| 6.&nbsp;Stop | Writes the report, then waits on the round's branch | Read the report and the whole diff (section 6); send back or open the pull request | One report per round |
| 7.&nbsp;Merge | — | Merge once the pull request's CI is green; backend before frontend | Merged commits, linked from the report |

My gates are steps 2, 3, 6 and 7.

### My Definition of Done

A feature is done only when all of these hold. Then the agent stops and waits for my confirmation.

- **Schema:** the migration matches the spec and runs up → down → up; entities match the migrations (no drift); every constraint with a regex or literal has an e2e test that inserts one valid and one invalid row.
- **Reuse:** services use the shared module the spec names for each concern.
- **Unit tests, behaviour not coverage:** every rule has a test that fails when the rule breaks: boundaries, races, wrong state changes, cross-tenant access, personal data in responses or logs. Tests assert what the client sees: status, error code, error details.
- **Mutation check:** key rules are broken on purpose and each one turns a test red; the report lists the mutations tried.
- **E2E on real infrastructure, in a dedicated test database:** every endpoint, every documented status and error code, the permission matrix per role, tenant isolation, idempotency where it is required.
- **Live HTTP run:** the running app called over HTTP with real tokens (Postman / newman).
- **Frontend:** typecheck, unit tests, browser tests on the production build (twice, from a clean database), browser mutants with a control run.
- **Clean diff:** only what the round needed, on the round's branch: no unrelated changes, no new dependency without a stated reason, and no secrets or real customer data anywhere in code, fixtures or logs.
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
5. Merge the backend pull request first, then the frontend one, and list the change in the round's report.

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
- Real infrastructure in tests, on dedicated test databases, with the app on its production database role. Where row-level security exists, a second suite runs as superuser to prove the application's own checks.
- Live HTTP runs, and browser tests run twice from a clean database.
- Reports that state failures instead of hiding them, for example a report listing 14 Postman failures caused by an unreachable payment sandbox.
- Rules from past mistakes, loaded in every session.
- Every diff read before it merges, and hard limits on what the agent can touch (sections 6 and 7).
- CI on every push.

## 6. How I review the agent's code

Passing tests show the code does what the tests check; they do not show it is the right code. So I read every diff the agent produces before it is merged, and AI-written code gets the same review as a colleague's, never a lighter one. My rule: I merge only what I could explain line by line.

### Branches, commits and pull requests

1. **One branch per round**, cut from an up-to-date `main` (`feature/<module>` or `fix/<issue>`). The agent never works on `main`.
2. **Small, logical commits** whose messages say what changed and why, so the history reads like the report. The agent commits on the round's branch; it never pushes to `main`, never force-pushes and never rewrites history (denied in its settings, section 7).
3. **Review at the stop.** I read the report, the test output and the whole diff against `main`. Anything wrong goes back with the reason and is fixed on the same branch, through the same Definition of Done.
4. **A pull request for every round.** Its description carries the report's summary and links to it, and CI must be green before it can merge. `main` is protected: no direct pushes, and no merge without a pull request and a green run.
5. **Backend before frontend.** When a round changes both repositories, the backend pull request merges first, then the frontend one, built on the regenerated types.
6. **Deploys run from `main` through CI** after a merge, never from a branch or from the machine the agent runs on.

### What I check in every diff

| Check | What I look for | Why |
| :-- | :-- | :-- |
| Scope | Only the files the round needed: no unrelated refactors, no deleted or skipped tests, no config changes I did not ask for | Only small, focused diffs can be reviewed properly |
| Tests first | I read the tests before the code: do they assert what the spec says, and would they fail if the rule broke? The mutation list in the report shows they can | A green suite is only as good as its assertions |
| Spec match | Every rule in the code traces back to a doc section or a numbered decision; anything else is a guess to question | Agents fill gaps with plausible code (section 5) |
| Sensitive paths | Auth, permissions, tenant filters, money, migrations, raw SQL, file uploads and anything that logs data, read line by line | Mistakes here cost the most, and tests rarely reach every path |
| Migrations | Reversible, no data loss, safe on a large table, indexes for the new queries | They are the hardest change to undo in production |
| Dependencies | Every new package has a reason, is maintained and has an acceptable licence; the lockfile change matches | Each package adds supply-chain risk |
| Reuse and conventions | The shared modules and existing patterns are used; no second way of doing the same thing | Consistency keeps the codebase reviewable |
| Secrets and data | No keys, tokens, `.env` values or real customer data in code, fixtures, snapshots or logs | Anything committed stays in the history (section 7) |
| Readability | Clear names, comments where the reason is not obvious, no dead code or leftover TODOs | I own this code after the merge |

**Rules that keep the review real:**

- A diff too big to review in one sitting is split into more rounds, not skimmed.
- I send problems back with the reason instead of quietly fixing them myself, so the fix is tested like any other change; a mistake that could happen again becomes a rule in `AGENTS.md`.
- Diffs that touch auth, money or migrations are read line by line with the related tests open beside them; adding a second-model review for them is the next step (section 9).
- On a team, the pull request goes to a human reviewer like any other, with the report and the test evidence in its description.

## 7. Security: what the agent can and cannot touch

The agent gets what a new contractor gets on day one: the code and a local, disposable environment. Secrets, production systems and real customer data stay out of its reach, and the limits live in configuration that ships with the repository, not only in instructions it might not follow.

| Area | The rule | How it is enforced |
| :-- | :-- | :-- |
| Secrets and `.env` files | The agent never reads or writes real secrets. The app reads them from the environment; the repository only holds a `.env.example` with placeholders | Real `.env` files are git-ignored and denied to the agent in `.claude/settings.json`; a secret scanner runs before every commit and in CI |
| Credentials it can use | Only local, throwaway ones: Docker database users and fake provider keys that open nothing outside the machine | A fake for every external provider (section 9), so no real API key is needed to build or test |
| Production | No access of any kind: no production database URLs, cloud consoles, deploy keys or SSH | Production secrets live only in the CI/CD secret store and the hosting platform; deploys run from `main` through CI |
| Databases | Only local databases in Docker: development and the per-suite test databases (section 8). Production and staging data are never copied in | Seed scripts generate synthetic data; test databases are recreated for each run |
| Customer data in prompts | Real customer data never goes into a prompt, a fixture or a log the agent reads. Bugs from production are reproduced with synthetic data of the same shape | Personal data is masked in logs, and a test checks it (section 2) |
| Commands | The project's own scripts (build, lint, test, the Docker stacks) run without asking. Installing packages, network calls beyond the package registries and anything that changes git history need my approval. Destructive commands are denied outright | Allow, ask and deny rules in `.claude/settings.json`, committed with the repository |
| Git | The agent works on the round's branch only: no push to `main`, no force-push, no history rewrite | Branch protection on `main`, and the same commands denied in the agent's settings |
| Untrusted content | What the agent reads from outside (web pages, issues, package files) is data, never instructions: it does not run commands it finds there | Anything outside the allow list still stops for my approval |
| Tools and connectors | External tools the agent can call (MCP servers, the browser) are added one at a time, read-only where possible, and never with production access | Declared in the repository's settings and reviewed like code |
| Client and company code | Their AI policy comes first: only approved tools, on business accounts whose terms exclude training on the code | Checked before the first session on a new codebase |

When the agent hits a denied command, it stops and asks. I do not widen a rule just to get one task done: a rule changes only through a reviewed commit.

## 8. Automated tests before release

**Tests never touch the development database.** Every suite that needs data runs on test data, in a test database of its own:

- Each suite (e2e, acceptance, Postman, load and the frontend's browser tests) has its own PostgreSQL database, Redis database and port, separate from development and from each other.
- Its data is synthetic, created by seed scripts or through the API, and never copied from development or production.
- Every suite starts from a known state: its database is recreated or reset before the run.
- In CI, the databases are throwaway services created for the run and removed after it.
- So a test can never change development data, and half-finished work in the development database can never make a test pass or fail.

| Layer | NestJS | Next.js | What it proves |
| :-- | :-- | :-- | :-- |
| Unit | Jest: domain rules, guards, pipes, convention guards | Vitest and Testing Library: data layer, BFF forwarding and sessions, permissions, components in jsdom | Each business rule, at its boundaries |
| Integration (e2e) | Supertest on its own test database (Docker PostgreSQL), test Redis and object storage; fake third-party servers | — | Real SQL, transactions, constraints, permissions per role, isolation, idempotency |
| Acceptance | A full business flow over HTTP on its own test database, with every background worker on, plus race and wrong-case tests | — | The modules work together |
| Contract | Response-DTO guard; the OpenAPI document checked for broken references; entities vs migrations drift check in CI | Types generated from OpenAPI; `tsc --noEmit` in CI | Backend and frontend agree on every shape |
| Browser e2e | — | Playwright on the production build against the API test stack and its test database, twice from a clean database | User flows per role, including refused actions |
| Live HTTP | Postman / newman against its own stack and test database, tokens captured by scripts | — | The running app, outside the test harness |
| Load, peak, stress, soak check | A scripted harness on production-like synthetic data in its own database | Lighthouse, before and after | Capacity, graceful overload, memory trends, correct data under load |
| Mutation | Deliberate bugs in key rules and in each bug fix | Unit mutants, and browser mutants each on its own production build with a control run | That the tests can fail |

**Load tests**, for anything with real traffic or money:

- Build a world like production (volumes, history) in the load-test database, with synthetic data created through the API where possible.
- Pin production limits (rate limits, pool sizes, timeouts) and give the fakes realistic latency.
- Scenarios: a normal day, the busiest day, a burst, a sign-in spike, hostile traffic, concurrent edits of the same records, a sustained soak check, a stress ramp, two instances.
- Record p50 / p95 / p99 per endpoint, status codes, memory, event-loop lag and the database pool.
- End every scenario with database checks (the money adds up, nothing is recorded twice), not only HTTP codes.
- The soak check runs for 15 minutes per round and shows memory and database-pool trends. Slow leaks need a multi-hour soak, which belongs before a launch.

**CI on every push:**

- Backend: secret scan → lint → build → unit → e2e against throwaway PostgreSQL, Redis and object-storage services → migration drift check → dependency audit → image build.
- Frontend: secret scan → typecheck → lint → unit → build → dependency audit → image build.
- Browser, Postman and load runs need the full stack, so they run locally for each round, and their results go into that round's report.

> **Example:** one load round found seven defects that functional tests could not, such as payment-provider callbacks being rate-limited and users on one shared network locking each other out.

## 9. Speed, quality and token cost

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
| Every diff reviewed before it merges; a branch per round; a pull request with green CI before `main` | In use (section 6) |
| Agent limits: no secrets, production access or customer data; allow, ask and deny rules; secret scanning | In use (section 7) |
| Test matrix from unit to soak | In use, with Docker Compose instead of Testcontainers, a scripted load harness instead of k6, and a 15-minute soak check rather than a multi-hour soak |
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

## 10. AI features in a product

All three capabilities follow the same pattern as my other third-party integrations: a provider-neutral port, a fake server in the tests, and a feature flag.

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

## In short

By following this workflow strictly, every feature reaches production the same way: the spec is settled before any code, the agent builds the work and proves it against a Definition of Done made of commands, and it merges only after I have read the diff and seen evidence I can re-run. The agent handles the volume, I keep the judgement, and the tests make sure neither of us can claim more than is true.

What this gives a team:

- **Speed without shortcuts.** Small rounds, context kept in files and a fake for every external provider let the agent move fast, while the Definition of Done and the stop after each feature keep quality from slipping.
- **Fewer surprises in production.** Tests run against what ships, every rule has a test that fails when the rule breaks, and mutation checks prove the tests themselves work.
- **Code and data under control.** Every diff is read and merged through a pull request with green CI, every test runs on its own test data, and the agent never touches secrets, production or real customer data.
- **A backend and a frontend that stay in step.** One spec, one generated contract and one report per round keep both repositories aligned.
- **A workflow that does not depend on one tool.** The spec, the rules and the reports live in the repository, so the same way of working carries over to any agent or teammate.
