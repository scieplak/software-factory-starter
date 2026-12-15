# SF-0008 · Validate the factory with the Stolik pilot before generalising

**Proposed · 2026-12-15 · Owner for review: starter owner**

## Context

The factory must work for real business systems with money, personal data and concurrency. A pilot that avoids those parts proves nothing. Building the whole factory before a product exists repeats the mistake of SF-0006: a platform with no user.

## Decision under evaluation

Build the minimum factory needed for one product, then let the factory build that product.

The pilot product is **Stolik**: QR ordering at restaurant tables.

- A guest scans a code, orders and pays from a phone.
- The order appears live on a kitchen display.
- Each venue has an admin panel.

| Factory capability | Exercised by |
|---|---|
| Multi-tenancy and isolation tests | Venues |
| Realtime and resilience | Kitchen display with offline tolerance |
| Payments | Stripe test mode, with tips and split bills |
| Personal data and GDPR | Customer accounts with export and deletion |
| Error budgets and release safety | Releases under load |
| Production signals and anonymisation input | Synthetic guests and venues on the production environment |

**Stages.** Stages 0 to 5 build the minimum factory and are done by the owner with Claude in ordinary sessions:

| Stage | Scope |
|---|---|
| 0 | Decisions SF-0005 to SF-0008 |
| 1 | Identity experiment |
| 2 | Plugin and policies |
| 3 | Bootstrap script |
| 4 | "Hello Stolik" skeleton on the reference profile, with preview, canary and rollback |
| 5 | Switch-over |

From stage 6 on, the factory delivers features from business briefs. The owner only briefs and decides.

**Rules:**

- Stripe test mode only. Never real money.
- Synthetic venues and guests only.
- No data about children.
- Going live would need a separate legal and tax review.

**The second product** is an original browser rhythm game and indie-music platform. It follows the pilot as the generality test of SF-0006.

## Consequences and measures

Record per change:

- human touches,
- time from brief to production,
- revert and rollback rate,
- time to recover,
- model and CI cost,
- blocked guardrail violations.

Run game days for each of these failures:

- a bad deploy,
- a vulnerable dependency,
- a slow query,
- personal data in a log line,
- an agent changing `.github/**`.

If the owner edits product code by hand after stage 6, record it. Each such edit counts against the factory.

## Revisit

Revisit at the end of each stage, or if the identity experiment invalidates SF-0005.
