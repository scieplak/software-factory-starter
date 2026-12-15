# SF-0009 · Stack for the `gcp-rust-ts` reference profile

**Proposed · 2026-12-15 · Owner for review: starter owner**

## Context

[SF-0006](SF-0006-core-contract-profile.md) proposes a reference profile with a Rust backend and a TypeScript frontend on Google Cloud. The owner chose a new stack deliberately, so that the factory is tested outside the team's usual Python and React. The [stack research](../../research/starter/2026-12-15-reference-profile-stack.md) compares the options as of 2026-12-15.

## Decision under evaluation

| Layer | Choice | Why |
|---|---|---|
| HTTP | Axum 0.8 (pinned), tower-http, Tokio | Largest ecosystem. Tower middleware covers sessions, OpenAPI, Sentry and OpenTelemetry |
| Data | Cloud SQL for PostgreSQL. SQLx 0.9 with `query!` and an offline `.sqlx/` cache. Migrations via `sqlx migrate` | SQL is checked at compile time, stays visible in review, and is safe against `format!` queries |
| Tenancy | Postgres row-level security with `ENABLE` and `FORCE` on tenant tables, a non-owner application role, and the tenant set per transaction | The database enforces isolation, not every individual query |
| Realtime | Server-sent events, Cloud Run timeout of 3600 s, replay from `Last-Event-ID`, fan-out via Postgres `LISTEN/NOTIFY` | No extra service at pilot scale. Move to Memorystore or Pub/Sub if volume grows |
| Payments | Stripe Payment Intents through async-stripe `=1.0.0-rc.10` behind a small internal trait. An event-id table deduplicates webhooks. `Idempotency-Key` is derived from the order id | Chosen by the owner. See the payment client section |
| Contract | utoipa 6 generates `openapi.json`, committed and diffed in CI. openapi-typescript and openapi-fetch generate the frontend client | A language-neutral contract that a gate can check |
| Auth | tower-sessions with the Postgres store and axum-login for guest and venue-team accounts, webauthn-rs for passkeys, openidconnect for venue admins | Server-side sessions. Auth lives in one isolated module |
| Observability | `tracing` JSON logs with Cloud Logging keys, OTLP traces to `telemetry.googleapis.com`, Sentry for errors | OTel Rust traces are Beta, so all OTel crates are updated together in one PR |
| Frontend | SvelteKit 3 (Svelte 5) with `adapter-node` for the guest app, kitchen display and admin. Bits UI under our own design system. Paraglide for Polish and English. Built-in service worker for the kitchen display | Small client JavaScript, one framework for three surfaces, graceful shutdown on Cloud Run |
| Tooling | Node 26 LTS. pnpm 12 with a frozen lockfile and `minimumReleaseAge`. Vite 8. ESLint and Prettier as the gate, with oxlint as a fast first pass. svelte-check, Vitest, Playwright with axe. cargo-deny and `--locked` builds | Mature gates for Svelte files, supply-chain controls in both ecosystems |
| Images | Distroless `cc-debian13:nonroot` for the API and a distroless Node 26 image for the web app, both pinned by digest | Minimal runtime surface |

**Routing.** Venues are addressed by path (`/v/<venue>`), not by subdomain. Apple Pay requires each domain and subdomain to be registered, and path routing avoids registering every venue.

**Agent rules for this profile.**
- Load the Svelte MCP server or `llms.txt`. Lint rules reject legacy Svelte syntax.
- Do not use experimental SvelteKit features (remote functions, async Svelte).
- Never open issues or pull requests upstream. SQLx's `AI_POLICY.md` refuses agent-authored contributions, and the factory applies the same rule to every dependency.

## Payment client

**Decided by the owner on 2026-12-15: option 1.** Keep the trait to payment operations the product actually uses: create and retrieve a PaymentIntent, refund, verify a webhook. Product code calls only the trait.

Switch to option 2 behind the same trait if any of these happens:
- async-stripe 1.0 has no new release for six months,
- a release breaks the trait's contract tests,
- the crate gets a security advisory with no fix.

Stripe has no official SDK for Rust. The options considered:

1. **async-stripe 1.0 release candidate behind a trait** (chosen).
   - For: generated from Stripe's OpenAPI specification.
   - Against: maintained by one person and not yet stable.
2. **A thin in-house client over `reqwest`** for the few endpoints we use: PaymentIntent create and retrieve, refunds, and the webhook signature check.
   - For: no release-candidate dependency.
   - Against: we own its correctness.
3. **Payment calls in the SvelteKit server** using the official `stripe` Node SDK.
   - For: officially supported.
   - Against: payment and order logic is split across two runtimes.

Whichever option is chosen:
- add contract tests against Stripe test mode;
- add a game day for duplicate and out-of-order webhooks;
- treat any change to payment code as R2.

## Alternatives considered

| Option | Verdict and reason |
|---|---|
| Actix Web | Mature, but a smaller middleware ecosystem around OpenAPI and sessions |
| Loco | Adds conventions, but ties the profile to its release cadence and pins |
| Diesel | Strongest typing, but a heavier DSL for agents and reviewers |
| React Router v8 framework mode | Runner-up frontend. Largest ecosystem and official Stripe bindings, but more JavaScript on the guest's phone |
| Next.js | Rejected for now. Heavy client, plus the server-component attack surface on a payment flow |
| SolidStart | Rejected for now. Solid 1 and Solid 2 ecosystems are split |
| Qwik | Rejected for now. 2.0 is still a release candidate |
| Astro | Rejected for now. Strong for content, but the kitchen display and admin would need another framework |

## Consequences and verification

Before acceptance, prove each of these:

1. **Guest flow spike** (menu, cart, Payment Element): under 100 KB of first-party JavaScript excluding Stripe, and LCP under 2.5 s on a throttled 4G mobile Lighthouse profile.
2. **Tenant isolation:** a CI test shows that venue A reads zero rows of venue B through the application role.
3. **Kitchen display:** reconnects after a forced connection drop and after a Cloud Run instance restart, without losing orders.
4. **Rust build time:** a cached CI build completes fast enough for agent feedback loops. Record the time; the budget is set after the first measurement.

Planned upgrades:
- Axum 0.9,
- async-stripe 1.0 or the replacement chosen above,
- OpenTelemetry Rust.

Each upgrade is its own R1 pull request with the full gate set.

## Revisit

Revisit when:
- a verification above fails,
- Stripe publishes an official Rust SDK,
- SvelteKit remote functions become stable,
- or six months have passed.
