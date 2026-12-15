# SF-0007 · Agents hold no privileged access

**Proposed · 2026-12-15 · Owner for review: starter owner**

## Context

The owner wants to automate delivery as far as possible. Agents need production signals to diagnose and maintain systems. They should not hold deploy rights, secrets or raw production data.

[SF-0002](SF-0002-operation-authority.md) already separates the author, the reviewer and the operator per operation. This proposal maps that separation onto concrete tiers.

## Decision under evaluation

Use the four tiers of the [operating model](../../factory/operating-model.md#access-tiers):

- **T1 Sandbox.** All builder agents work in session VMs on their own branches with synthetic data.
- **T2 Read-only insight.** Analyst, triage and maintainer agents read scrubbed telemetry and an anonymised snapshot in non-production.
- **T3 Machines.** Pipelines deploy, migrate, roll back and anonymise. They run under cloud identities obtained through OIDC from `main`-only environments. No agent holds these identities.
- **Humans.** They make decisions, approve R2+ changes and hold break-glass access.

Agents cannot change their own guardrails. `.github/**`, `.claude/**`, `CODEOWNERS`, `.claude/approvals.yml` and `infra/**` require a code owner. Where the plan allows, a push ruleset rejects them from agent identities.

Production data reaches agents only as a snapshot from a human-owned anonymisation pipeline. Changing that pipeline is R3.

## Alternatives

- **One service account for the factory.** It combines author, reviewer and operator.
- **Per-agent production credentials with prompts restricting their use.** Instructions are not a boundary.
- **No production signals at all.** Agents cannot diagnose real failures.

## Consequences and verification

Prove these refusals in a disposable environment before any real data exists:

1. An agent edits a workflow on its branch. It must fail to read deploy credentials.
2. An agent opens a pull request that changes `.github/**`. It must not merge without a code owner.
3. A deliberate personal-data leak in a log line must be stopped by scrubbing before triage reads it.
4. A bad release must be rolled back by the machine path while the coordinator and GitHub are unavailable.
5. The anonymised snapshot must pass the leak scan, and a planted personal record must be detected.

Anonymisation is not a guarantee. Treat the snapshot as confidential and keep it minimal.

## Revisit

Revisit before granting any agent a new data source, a new environment or a write path outside its branch.
