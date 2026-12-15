# Which Rust backend and TypeScript frontend stack should the `gcp-rust-ts` reference profile use?

- Checked on 2026-12-15 by the starter coordinator. Versions come from crates.io, the npm registry, GitHub releases and official documentation, all read that day.
- Applies to the reference profile proposed in [SF-0006](../../adr/starter/SF-0006-core-contract-profile.md) and its first product, Stolik ([SF-0008](../../adr/starter/SF-0008-stolik-pilot.md)).

## Why this matters

AI agents will write most of the code, so the stack must give strong automatic checks, stable APIs and current documentation. Stolik needs four things:

- strict tenant isolation,
- a realtime kitchen display that survives network drops,
- Stripe payments,
- a guest page that loads fast on a phone over 4G.

## Evidence

The full reports are kept outside the repository. Below are the facts that decide the choice. Lines marked *Inference* are recommendations, not facts.

**Backend (Rust)**

- **Web framework.** Axum is at 0.8.9 (2026-04-14). Its `main` changelog lists several unreleased breaking changes. — https://github.com/tokio-rs/axum/blob/main/axum/CHANGELOG.md
  - Alternatives: Actix Web is at 4.23.1 (2026-12-13). Loco is at 1.4.0, built on Axum and SQLx. Poem has had no release in 2026.
- **Database.** SQLx 0.9.1 (2026-11-17) moved to the `transact-rs` organisation. — https://github.com/transact-rs/sqlx/blob/main/CHANGELOG.md
  - `query*()` accepts only static strings or an explicit `AssertSqlSafe`, which blocks SQL built with `format!`.
  - The offline `.sqlx/` data lets CI check queries without a database.
  - Its `AI_POLICY.md` (0.9.1) refuses issues and pull requests written mainly by agents. This limits upstream contributions, not use.
  - Alternatives: Diesel 2.4 with diesel-async 0.10 gives the strongest static typing. SeaORM reached 2.0 GA on 2026-07-19.
- **Tenant isolation.** In Postgres row-level security, table owners bypass policies unless `FORCE ROW LEVEL SECURITY` is set, and `BYPASSRLS` roles always bypass them. — https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- **Realtime on Cloud Run.**
  - WebSockets and streams are subject to the request timeout, which is 60 minutes at most. Clients must reconnect. An open connection keeps the instance billed. — https://docs.cloud.google.com/run/docs/triggering/websockets
  - For syncing across instances, Google suggests Memorystore Redis or Firestore. It does not mention Postgres `LISTEN/NOTIFY`.
- **Database connection.** Cloud SQL language connectors exist for Java, Python, Go and Node.js only. The built-in `/cloudsql/` socket does not support automatic IAM database login. Each instance can open at most 100 connections. — https://docs.cloud.google.com/sql/docs/postgres/connect-run
- **Stripe.** There is no official Stripe SDK for Rust; Rust appears only under community SDKs. — https://docs.stripe.com/sdks
  - async-stripe's last stable release is 0.41.0 (2025-04-08). The 1.0 line is at release candidate 10 (2026-10-26) and warns of many breaking changes. — https://github.com/arlyon/async-stripe
- **Observability.**
  - OpenTelemetry for Rust lists traces as Beta and metrics and logs as Stable. The crates are still 0.x. — https://opentelemetry.io/docs/languages/rust/
  - The Sentry Rust SDK is at 0.49.
  - The tracing-stackdriver crate has had no release since 2024-03.
- **API contract.** utoipa 6.0.0 (2026-09-22) supports OpenAPI 3.2 and integrates with Axum through utoipa-axum.
- **Auth.**
  - webauthn-rs 0.6.3 (2026-12-10) reports a completed security audit.
  - tower-sessions and axum-login are pre-1.0, with one maintainer.
- **Supply chain.** cargo-deny 0.22 is current. Distroless images are on Debian 13 (`cc-debian13:nonroot`).

**Frontend (TypeScript)**

- **SvelteKit 3** (Svelte 5) has been stable since 2026-10-01. Remote functions and async Svelte are still experimental. — https://svelte.dev/blog/sveltekit-3-is-here
  - `adapter-node` drains connections on SIGTERM. — https://svelte.dev/docs/kit/adapter-node
  - There is an official Svelte MCP server and `llms.txt` documentation. — https://svelte.dev/docs/mcp/overview
- **Other frameworks:**
  - React Router v8 framework mode shipped 2026-06-17, with yearly major releases. — https://remix.run/blog/react-router-v8
  - TanStack Start reached 1.0 on 2026-10-13.
  - SolidStart v2 requires Solid 1.9, while Kobalte 2 requires Solid 2.
  - Qwik 2 is still a release candidate.
  - The Astro team joined Cloudflare on 2026-01-16.
- **Next.js and React Server Components** had CVE-2025-55182, an unauthenticated remote code execution rated CVSS 10. — https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components
- **Field data** from a third party, not HTTP Archive. corewebvitals.io, December 2026, phones: Svelte sites pass INP 88% of the time and Next.js sites 60%. — https://www.corewebvitals.io/state-of-cwv/explorer/technologies/frameworks
- **Node.js.** Node 26 is Active LTS since 2026-10-28. Cloud Run Node buildpacks use Node as the runtime and treat Bun only as a package manager. — https://docs.cloud.google.com/docs/buildpacks/nodejs
- **Build and lint tools.**
  - Vite 8 (2026-03-12) uses Rolldown as its only bundler.
  - Biome's support for `.svelte` files is experimental. oxlint lints only the script blocks of those files.
- **Stripe on the frontend.**
  - The Payment Element is plain Stripe.js. Svelte has no official wrapper.
  - Apple Pay requires every domain and subdomain to be registered. — https://docs.stripe.com/payments/payment-methods/pmd-registration
- **OpenAPI client.** openapi-typescript 7.13 and openapi-fetch 0.17 are the most widely used client generators. hey-api is still 0.x.

## Finding

*Inference.* The proposed choices are recorded in [SF-0009](../../adr/starter/SF-0009-reference-profile-stack.md).

**Backend:**
- **Framework:** Axum 0.8 pinned, with one planned migration to 0.9.
- **Database:** SQLx 0.9 with offline query data and `sqlx migrate`.
- **Tenant isolation:** row-level security, forced on every tenant table, with a non-owner application role and a transaction-local tenant setting. A CI test proves cross-tenant reads return nothing.
- **Kitchen display:** server-sent events with replay from the last event id, and `LISTEN/NOTIFY` fan-out at pilot scale.
- **API contract:** utoipa generating a committed `openapi.json`.
- **Logging:** a small custom tracing layer for Cloud Logging instead of the stale tracing-stackdriver.

**Frontend:**
- SvelteKit 3 for the guest app, kitchen display and admin panel.
- Node 26, pnpm, Vite 8.
- ESLint and Prettier as the gate, with oxlint as a fast first pass.
- openapi-typescript for the client and Paraglide for Polish and English.

**Main risks:**
- The payment path depends on a community Rust release candidate.
- An Axum breaking release is pending.
- Agents may write SvelteKit 2 or Svelte 4 patterns, because SvelteKit 3 is only ten weeks old.
- Several auth crates have one maintainer.

**Validate before acceptance with a one-day spike of the guest flow** (menu, cart, Payment Element). It passes if the page ships under 100 KB of first-party JavaScript excluding Stripe, and its main content appears in under 2.5 s (LCP) on a throttled 4G mobile Lighthouse profile.

## When to recheck

Recheck when any of these happens:
- Axum 0.9 or async-stripe 1.0 is released.
- Stripe publishes an official Rust SDK.
- SvelteKit remote functions become stable.
- OpenTelemetry Rust traces become stable.
- The spike fails its budget.
- Six months have passed since this note.
