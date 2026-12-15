# Factory operating model

**Proposed · 2026-12-15 · Owner for review: starter owner**

This page defines what the factory does, who may do what and where a human decides. It is the contract that the plugin, the policies and the bootstrap will implement. Decisions behind it: [SF-0005](../adr/starter/SF-0005-github-control-plane.md), [SF-0006](../adr/starter/SF-0006-core-contract-profile.md), [SF-0007](../adr/starter/SF-0007-agent-access-tiers.md), [SF-0008](../adr/starter/SF-0008-stolik-pilot.md). Evidence: [Claude ecosystem review](../research/starter/2026-12-15-claude-ecosystem-for-the-factory.md).

Nothing on this page is implemented yet. Each rule names the mechanism that will enforce it.

## Principles

1. **Agents write and read. Machines deploy. Humans decide.**
2. **Enforcement lives where agents cannot write.** That means the session VM, GitHub rulesets and required checks, and cloud IAM. Instructions describe the process. Gates enforce it.
3. **Risk comes from the diff, not from a declaration.** Paths, file types and touched data decide the class.
4. **Every approval and every proof is bound to a commit SHA.**
5. **No evidence, no wider exposure.** Missing, stale or conflicting signals stop a rollout.

## The golden loop

| # | Stage | Performed by | Output | Gate | Human needed when |
|---|---|---|---|---|---|
| 1 | Intake | Analyst agent | Spec: outcome, acceptance criteria including one negative case, UI states, data touched, risk class from rules | Spec completeness check | Open business questions remain |
| 2 | Design (UI only) | Designer agent | Prototype built only from the design system | Accessibility, token-only styling, visual consistency | A new pattern or a brand change |
| 3 | Plan | Architect agent | Plan, ADR when needed, threat model for R2+ | — | Class R2 or higher. The human approves a plain-language decision, not code |
| 4 | Build | Implementer agents in parallel, one branch each. A tester agent writes tests from the spec, independently of the code | Pull request | — | Never |
| 5 | Verify | Deterministic CI, AI code review, security agent on sensitive paths | Required checks on the PR | All required checks green | Never. The agent fixes red CI itself, at most three attempts, then escalates |
| 6 | Preview | Verifier agent drives the acceptance scenarios in a browser | Screenshots, recordings, per-criterion results | Every criterion passes | — |
| 7 | Report | Coordinator | Delivery report (below) | — | The report asks for a decision |
| 8 | Merge | GitHub | Merge to `main` | Ruleset | Class R2 or higher. R0 and R1 auto-merge |
| 9 | Release | Pipeline (machine identity) | Canary, SLO watch, full traffic, automatic rollback | SLO and error budget | The error budget is exhausted |
| 10 | Operate | Triage agent (alerts), maintainer agent (dependencies, vulnerabilities, flaky tests) | New intake items or fix PRs | Same loop | An incident affects data or money |
| 11 | Learn | Retro agent | PR against this starter | Human review | Always. Factory policy changes are human decisions |

Risk classes keep the R0–R3 meaning from [Delivery](../../.software-factory/DELIVERY.md). The class is computed from path rules (`CODEOWNERS`, `.claude/approvals.yml` or a CI labeler), never declared by the author.

## Delivery report

The coordinator returns one screen that can be read on a phone:

```text
Change: <business-language summary>
Preview: <URL>                       Risk: R1 (paths: apps/web/menu/**)
Acceptance
  ✓ Guest sees the venue menu in under 1 s on 4G       evidence: <link>
  ✓ Sold-out item cannot be ordered (negative case)    evidence: <link>
Screens: <links to screenshots or recording>
Not verified: <anything the checks could not cover>
Cost: <model usage and CI minutes for this change>
Decision needed: none | <one question with options>
```

## Access tiers

| Tier | Who | Can | Never | Enforced by |
|---|---|---|---|---|
| T1 Sandbox | All builder agents | Read the repo, push their own `claude/*` branch, run tests in the session VM, use synthetic data | Secrets, production, push to `main` | Session VM, GitHub proxy, rulesets |
| T2 Read-only insight | Analyst, triage and maintainer agents | Read scrubbed telemetry (errors, logs without PII) and the anonymised snapshot in non-production | Write anything outside their branch | Read-only tokens, data stays in non-production |
| T3 Machines | Pipelines, not agents | Deploy, run migrations, roll back, produce the anonymised snapshot | Decide. They only run what passed the gates | Cloud IAM via OIDC, environments limited to `main` |
| Humans | Owner and appointed reviewers | Decisions, R2+ approvals, break-glass access | — | `CODEOWNERS`, rulesets, cloud IAM |

**Production data.** No agent reads production data.
- A pipeline under its own identity, in the production project, exports the data, pseudonymises keys, masks personal data, drops free text and scans the result for leaks.
- Only that snapshot reaches non-production.
- Changing the pipeline is R3.
- Anonymisation is not a guarantee, so the snapshot stays confidential and minimal. Prefer synthetic data. Use the snapshot only for performance work and edge cases.

**Telemetry.** Personal data is scrubbed at the source, in the error tracker and the log pipeline, because agents read these signals.

**Guardrails.** Agents cannot change their own guardrails. Changes to `.github/**`, `.claude/**`, `CODEOWNERS`, `.claude/approvals.yml` and `infra/**` require a code owner. A push ruleset can reject such changes from agent identities outright.

## Human decision map

Default: automated. A human is required when a change:

- touches personal data, payments or money movement
- contains an irreversible migration (the contract phase of expand and contract)
- changes IAM, network, secrets or the release pipeline
- adds an external vendor (cost, contract, data protection)
- changes the brand or introduces a new UX pattern
- changes factory policy, gates or this document
- responds to an incident affecting data or money
- would release while the error budget is exhausted

The list shrinks with evidence. A change class moves to automation after an agreed number of clean deliveries. A class returns to human approval after a revert or an incident.

## Agent roles

The roles ship as subagents and skills in the factory plugin. They are not a custom orchestrator.

| Role | Tier | Input | Output |
|---|---|---|---|
| Coordinator | T1 | Business request | Spec request, thread plan, delivery report |
| Analyst | T2 | Request, existing ADRs, product signals | Spec with acceptance criteria |
| Designer | T1 | Spec, design system | Prototype, component changes |
| Architect | T1 | Spec | Plan, ADR, threat model |
| Implementer | T1 | Spec, plan | Code on its own branch |
| Tester | T1 | Spec only | Tests that do not see the implementation |
| Verifier | T1 | Spec, preview URL | Per-criterion evidence |
| Security reviewer | T1 | Diff on sensitive paths | Findings |
| Maintainer | T2 | Dependency and vulnerability alerts | Update PRs |
| Triage | T2 | Alerts, scrubbed telemetry | Reproducing test and intake item |
| Retro | T1 | Factory metrics, failed runs | PR against the starter |

The tester never sees the implementation, so an agent does not grade its own work.

## Design without generic output

1. **Taste is a one-time business decision.** The designer agent offers two or three clickable directions. The owner picks one.
2. **The chosen direction becomes a design system.** Tokens for colour, type and spacing, plus a component library. Agents compose screens from it.
3. **Automatic gates:**
   - visual regression screenshots,
   - accessibility checks,
   - a performance budget,
   - a lint rule that rejects styles outside the tokens.
4. **Multi-lens UX review** by agents with different perspectives, such as a usability checklist and an open design critique, as a check on UI changes.
5. **A human reviews only new patterns.** A screen built from existing components passes on its own.

## Where each stage runs

| Need | Product | Status |
|---|---|---|
| Talk to the coordinator from a phone, parallel threads | [Claude Code Projects](https://code.claude.com/docs/en/claude-projects) | Public beta, one owner per project |
| Isolated execution that survives a closed laptop | [Cloud sessions](https://code.claude.com/docs/en/cloud-environments) | GA |
| Event-driven workers (alerts, dependency updates) | [claude-code-action](https://code.claude.com/docs/en/github-actions) | GA |
| AI review, CI fixes, per-path approval policy | [Claude Ship](https://code.claude.com/docs/en/claude-ship) | Code Review GA. PR Steward and Approvals in beta. Team or Enterprise |
| Roles, skills, hooks, distribution | [Plugins](https://code.claude.com/docs/en/plugins/org) | GA |
| Candidates, proof, approvals | GitHub pull requests, required checks, rulesets, `CODEOWNERS` | See SF-0005 for plan limits |
| Deploy, rollback, runtime identity | Reference profile (SF-0006) | To be built |

## Open questions

- **Agent identity on GitHub.** Does a Projects thread push as the owner's user or as an app? If as the owner, author and approver collapse into one identity. An experiment must answer this before SF-0005 can be accepted.
- **Team use.** Projects cannot be shared. Shared steering exists only in Slack ([Claude Tag](https://claude.com/docs/claude-tag)). A shared coordinator would mean building on the Agent SDK.
- **Plan limits.** Environment required reviewers on private repositories need GitHub Enterprise. Claude Ship needs a Claude Team or Enterprise organisation and an Owner to enable it.
- **GitLab.** Cloud sessions and Projects cannot push to GitLab. GitLab projects stay outside the cloud loop for now.
- **Running the factory for clients.** Licensing, data location and audit expectations are unverified.

## Measures

The pilot records these measures per change:

- human touches,
- time from request to production,
- revert and rollback rate,
- time to recover,
- model and CI cost,
- blocked guardrail violations.

The figures decide which change classes move to automation.
