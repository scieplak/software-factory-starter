# SF-0006 · Split the starter into a generic core, a profile contract and one reference profile

**Proposed · 2026-12-15 · Owner for review: starter owner**

## Context

The starter tried to be generic without knowing any platform. The only result it could offer everywhere was "locally verified". Deploy, preview, rollback and data safety are specific to a cloud and a stack. Process, roles, gates and knowledge are not.

The helper also rebuilds features that already exist:

| Helper part | Existing replacement |
|---|---|
| Order state machine | Pull requests with required checks |
| Docker check runner | Session VMs and ephemeral CI runners |
| Advisory router | Tables already in `PLATFORM.md` |
| Installer | Plugin marketplaces |

## Decision under evaluation

**1. Core: generic.** A Claude Code plugin with the agent roles and skills of the [operating model](../../factory/operating-model.md). Policy templates for rulesets, `CODEOWNERS` and `.claude/approvals.yml`. Distributed through a plugin marketplace and a template repository.

**2. Profile contract.** Every profile must provide eight capabilities:

| Capability | What it provides |
|---|---|
| build | Artifact pinned by digest, with attestation |
| verify | Tests, lint and security scans reported as checks |
| preview | Expiring per-PR environment on synthetic or anonymised data |
| deploy | Canary, then full traffic |
| rollback | Works without a model and without GitHub |
| health | SLOs and error tracking |
| data safety | Backups, a tested restore, the anonymisation pipeline |
| dependencies | Updates and vulnerability scanning for the ecosystem |

**3. Reference profile `gcp-rust-ts`.**

| Layer | Choice |
|---|---|
| Runtime | Cloud Run |
| Database | Cloud SQL for PostgreSQL |
| Images | Artifact Registry |
| Secrets | Secret Manager |
| Monitoring | Cloud Monitoring |
| Error tracking | Sentry |
| Backend | Rust |
| Frontend | TypeScript with server-side rendering |
| Infrastructure | Terraform |

Frameworks and versions are proposed in [SF-0009](SF-0009-reference-profile-stack.md).

**4. Bootstrap.** A guided script that a human with admin rights runs once. It creates the cloud projects, budgets, identity federation, the repository with its gates and the error tracking project. Agents never run it.

**5. Freeze the local helper.** It gets no new features. Remove it once the reference profile completes one full loop. On acceptance this supersedes the check runner of SF-0001 and the handoff design of SF-0004. Their reasoning about isolation and authority carries into SF-0007.

## Alternatives

- **One abstraction for any stack and cloud.** This means building a platform before the first product.
- **A bespoke setup per product.** Nothing is learned or reused.
- **Keep extending the helper.** It cannot reach cloud threads or other people.

## Consequences

A new stack means a new profile implementing the same contract. Agents can draft a profile. A human reviews it as an R2 or R3 change.

The second product validates the generality claim. It is the rhythm game platform after the pilot (SF-0008). It must ship on the same core without core changes. A required core change is a finding, not a failure.

## Revisit

Revisit after the second product, or when a client needs a cloud other than GCP.
