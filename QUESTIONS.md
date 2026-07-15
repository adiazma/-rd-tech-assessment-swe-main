# Development practices questions

Please provide thoughtful responses to the following questions. Your answers should demonstrate your understanding of modern development practices and architectural considerations.

## DevOps Practices

### 1. CI/CD Pipeline Design

**Question:** How do you design CI/CD pipelines for applications like this? What are your must-have checks?

**Your Answer:**

For a two-service app like this (Flask API + React SPA), I'd run a single pipeline triggered on every push/PR with parallel jobs per service, gated as required checks on the branch so nothing merges red:

- **Lint/format** — `ruff`/`black` for Python, `eslint`/`prettier` for TypeScript. Cheap, fast, catches the most common review nitpicks automatically.
- **Type check** — `mypy` (or at least `pyright` given the repo already ships `pyrightconfig.json`) and `tsc --noEmit`. This project leans on that a lot — e.g. the pitch data is stored as `TEXT` in SQLite but modeled as `Integer`/`Float` in SQLAlchemy, so type checking plus tests are what catch a subtle serialization bug like that before it reaches a user.
- **Unit + integration tests** — `pytest` against a real (ephemeral) SQLite/Postgres fixture, not a mocked DB, and `vitest` for components. I'd fail the build on a coverage *regression* rather than an absolute threshold — chasing 100% coverage on a UI encourages testing implementation details instead of behavior.
- **Build verification** — `vite build` and the backend Docker image actually build. A broken production build is the single most embarrassing thing to ship.
- **Dependency/vulnerability scan** — `pip-audit` / `npm audit` (or Dependabot/Renovate doing this continuously instead of just at CI time).
- **Fast feedback** — target under ~10 minutes end-to-end by running jobs in parallel and caching `node_modules`/pip wheels; anything slower and people start ignoring CI or merging past it.

Beyond the required checks, I'd add a deploy stage that's gated on branch (auto-deploy `main` to staging, manual approval to promote to prod), and — since this is a data-heavy app — a lightweight data-migration/schema-diff check so a change to `models.py` can't silently drift from the actual SQLite schema.

### 2. Infrastructure as Code

**Question:** How would you approach infrastructure-as-code for deploying this project in a cloud environment?

**Your Answer:**

Both services already have Dockerfiles, so the natural path is: containerize → push to a registry (ECR/GCR) → deploy via Terraform-managed infrastructure. Concretely:

- **Terraform modules** per environment (dev/staging/prod) with shared modules for the common pieces (VPC, container service, load balancer, DNS) and environment-specific `.tfvars` for sizing/secrets references — not copy-pasted per-env config.
- **Compute**: ECS Fargate (or Cloud Run) for the Flask API — no servers to patch, scales on request volume, and is a small enough app that Kubernetes would be overkill. The React build is static output, so it belongs on S3 + CloudFront, not in a long-running container.
- **Database**: this demo uses a file-based SQLite DB, which doesn't survive horizontal scaling or container restarts. In a real cloud deployment step one is migrating to RDS/Cloud SQL (Postgres) — SQLite is fine for a single-process demo, not for anything with more than one backend replica.
- **Secrets**: pulled from Secrets Manager/Parameter Store at deploy time, never baked into the image or committed — `.env` files stay local-only (already `.gitignore`'d here).
- **State**: remote Terraform state (S3 + DynamoDB lock, or Terraform Cloud) so applies are safe from multiple machines/CI runners.
- **Workflow**: `terraform plan` runs automatically in CI on every infra PR and posts the diff as a comment; `terraform apply` is manual-approval-gated for anything touching prod. Infra changes get the same PR review rigor as application code.

### 3. Monitoring and Alerting

**Question:** What strategies do you recommend for monitoring and alerting in production?

**Your Answer:**

I'd start from the **RED method** (Rate, Errors, Duration) for the API — request rate, error rate, and latency percentiles (p50/p95/p99, not just averages) per endpoint. For this app specifically, `/pitches` is the one to watch closely since it's the widest, most filterable, most expensive query — a bad filter combination or a missing index is where p99 latency will blow up first.

- **Structured logging** (JSON logs with request id, endpoint, status, duration) shipped to a central store (CloudWatch Logs, ELK, or Datadog) — grep-able across instances, not scattered across container stdout.
- **Metrics + dashboards** for the RED signals above, plus DB-level metrics (connection pool saturation, slow query log) once this moves off SQLite.
- **Error tracking** (Sentry or similar) for exceptions with stack traces and request context, separate from access logs — this is what actually gets a human paged with enough detail to act, versus a log line that requires digging.
- **Alerting on symptoms, not causes**: alert on user-facing SLOs (error rate > x% over 5 min, p95 latency > y ms) rather than a wall of low-level infra alerts (CPU > 80%) that don't necessarily mean anything is broken. Burn-rate alerting against an SLO catches both slow leaks and sudden spikes without paging on noise.
- **Health checks**: the `/health` endpoint here is a fine start; in production I'd extend it to a shallow DB connectivity check so the load balancer can actually detect "up but can't serve requests" and stop routing to that instance.
- **Synthetic checks**: a scheduled job hitting the real endpoints (not just `/health`) from outside the cluster, so a regression is caught even if internal metrics look fine.

### 4. Legacy Modernization

**Question:** Walk through your process for modernizing a legacy codebase with minimal disruption.

**Your Answer:**

1. **Understand before touching anything.** Map out what's actually in production use versus dead code, who depends on it, and what the real pain points are (is it slow, insecure, hard to change, or just old?). Modernizing for its own sake is how "minimal disruption" projects turn into rewrites that never ship.
2. **Add characterization tests first.** Before refactoring anything, write tests that pin down current *actual* behavior (including the weird edge cases), even if that behavior isn't what the docs claim. This is the safety net that makes every following step reversible.
3. **Strangler fig, not a rewrite.** Stand up the new implementation alongside the old one behind a routing layer (a feature flag, a proxy rule, or in this app's case e.g. a new `/v2/pitches` endpoint), and migrate traffic incrementally — one route, one team, one percentage of traffic at a time. The old code stays in place and keeps working until the new path is proven.
4. **Migrate the riskiest/highest-value piece first, not the easiest.** It's tempting to modernize the parts that are simple to rewrite, but that just defers the hard problem. Better to prove the new architecture on a real, gnarly case early, while the fallback is still available.
5. **Keep the data layer compatible during the transition.** Schema/data-format changes are the hardest thing to roll back, so where possible keep the legacy and new system reading/writing the same source of truth during the migration window, and only cut over the storage layer once the application layer is stable.
6. **Instrument before, during, and after.** Compare error rates and latency between old and new paths at each cutover step, and have a fast, low-drama rollback (flip the flag back) if something regresses — not a redeploy.
7. **Delete the old code once it's provably unused**, not before. A migration isn't done until the strangler fig scaffolding itself is removed — otherwise "temporary" compatibility shims become permanent.

### 5. Test Suite Organization

**Question:** What patterns and practices inform your test suite organization?

**Your Answer:**

I lean on the **testing pyramid**: lots of fast, isolated unit tests, a meaningful layer of integration tests against real dependencies, and a thin layer of end-to-end tests for the few flows that actually matter end to end. In this repo that maps to: Marshmallow schema/query-filter tests at the unit level, the `pytest` API tests hitting a real SQLite file at the integration level (I intentionally didn't mock the DB here — the whole `release_speed` TEXT-vs-numeric bug in `main.py` would have been invisible behind a mock), and a couple of `vitest` tests that mount the full `App` with `ApiService` mocked, standing in for a true e2e test.

A few practices I hold to consistently:

- **Colocate tests with the code they cover** (`components/__tests__/PlayerTable.test.tsx` next to `PlayerTable.tsx`) so they move together and nobody has to hunt for coverage.
- **Tests are independent and order-agnostic** — no shared mutable state between test cases, no reliance on execution order. Each backend test fixture reconnects fresh; each frontend test resets its mocks in `beforeEach`.
- **Test behavior, not implementation.** The frontend tests assert on rendered text and user-visible states (loading/error/empty/data), not on internal component state — so a refactor of *how* a component works doesn't force a test rewrite unless the *behavior* changed.
- **Prefer a small number of realistic fixtures over exhaustive mocking.** The API tests use the actual bundled `baseball.db` rather than a hand-rolled fake dataset — it's real enough to catch real data-shape issues (e.g. empty-string nulls) that a synthetic fixture would have "conveniently" avoided.
- **Name tests as specifications** ("test_filter_pitches_by_min_speed"), so a failing test tells you what broke without opening the file.

### 6. Scaling Architecture

**Question:** What architectural choices would you make if tasked to scale this system for millions of daily active users?

**Your Answer:**

The current design (SQLite file, single Flask process, client fetches full pages of raw rows) is intentionally simple for a take-home and would need to change in a specific order — biggest bottleneck first:

1. **Move off SQLite to Postgres** with proper indexes (`pitcher`, `batter`, `game_date`, and a numeric `release_speed` column instead of TEXT — the CAST-on-every-query workaround I used here is fine for 14k rows, not for a scaled dataset). SQLite is single-writer and file-based; it can't be shared across horizontally-scaled API instances.
2. **Cache aggressively at the read layer.** Player/team/pitch-type lookups (`/teams`, `/positions`, `/pitch-types`) barely ever change — these belong behind a CDN or a short-TTL Redis cache, not a DB round-trip on every request. Common filtered queries (e.g. "pitches ≥ 95mph") are also good candidates for a cache-aside layer.
3. **Horizontally scale the API** behind a load balancer — Flask/Gunicorn is already stateless per-request here, so this is mostly "add more containers," provided the DB and cache layers underneath can handle the fan-out.
4. **Push static assets to a CDN.** The React build is static output; it should never be served from the same process as the API.
5. **Precompute/denormalize hot aggregates.** "How many pitches did X throw" or "players on team Y" are cheap at this scale but get expensive over millions of rows and millions of users; a materialized view or a periodic batch job feeding a read-optimized table avoids recomputing the same aggregate on every request.
6. **Pagination and rate limiting everywhere** (this app already paginates every list endpoint) — an API that lets a client request unbounded rows is one hostile client away from an incident at real scale.
7. **Split by access pattern, not prematurely by service.** I'd keep this as a single well-indexed service far longer than intuition suggests — the honest bottleneck at "millions of DAU" is almost always the database and caching strategy, not "we need microservices." I'd only peel off a separate service (e.g. a write-heavy ingestion pipeline for new pitch data) once it has a genuinely different scaling profile than the read-heavy query API.

### Opinion

### 7. Overrated Practice

**Question:** What's one commonly-used pattern/practice you think is overrated, and what alternative do you recommend?

**Your Answer:**

Defaulting to microservices for a system that doesn't have a proven scaling or team-boundary problem yet. It's presented as "the modern way to build," but for most apps — including one at this project's scale — it trades a straightforward deployment and a single stack trace for network calls, distributed transactions, service-discovery, and a testing/observability tax that's paid on day one for a scaling problem that may never arrive.

My alternative is a **modular monolith**: enforce clean module boundaries (e.g. a `players` module and a `pitches` module with their own data-access layer, not reaching into each other's tables directly) inside a single deployable service. You get almost all of the organizational benefit — clear ownership, the ability to reason about one module at a time, straightforward extraction later — without the operational cost. When a specific module *does* prove it has a different scaling profile or team-ownership need (the example I gave above: a write-heavy ingestion pipeline versus a read-heavy query API), that's the point to extract it into its own service, backed by real evidence instead of a prediction.
