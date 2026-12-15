# Delivery rules

## The smallest complete loop

1. **Discover.** Read the product context, existing architecture, relevant changes and current tests. Identify the owner of the expected result.
2. **Agree.** Capture a goal, observable acceptance criteria and explicit limits. For a defect, reproduce it on a safe fixture first. For technical maintenance, state the measurable invariant.
3. **Plan.** Pick the smallest reversible change. Assess intent, plan and actual diff. Use the highest risk found. Decide how to stop, undo and verify. Keep unrelated work out of scope.
4. **Build.** Use the project's own tools. Keep diagnosis separate from implementation when sensitive logs are involved. Use sanitized examples. Validate dependency provenance, compatibility and install behavior before introducing packages.
5. **Verify.** Run configured checks and inspect output against the examples. Include a negative case, boundaries and relevant regressions. Confirm permissions and data isolation where relevant. Report unavailable checks. Never edit the expected result merely to fit the implementation.
6. **Deliver.** Present the verified local change. Follow the existing review and release process when requested and authorized. Treat integration, deployment and confirmation of the user-visible result as separate decisions.
7. **Learn.** Record one useful lesson if there is one. Propose a better default when a question or failure recurs.

## Risk and ownership

| Level | Examples | Coordinator boundary |
| --- | --- | --- |
| R0 | Formatting or reproducible mechanical edits | Verify scope and result locally. |
| R1 | Small reversible fix or feature using an established pattern | Local implementation and checks inside approved scope. |
| R2 | API incompatibility, database schema, billing, authentication, shared CI or guardrails | Stop routine delivery. Prepare impact, alternatives and recovery for a technical owner. |
| R3 | Production permissions, irreversible migration, destructive changes, repair of real data | Prepare a plan only. The authorized operator controls execution. |

A small diff can have high impact. If risk is unclear, stop and identify what evidence would resolve it. If the task changes after work begins, preserve the work, explain the difference and re-scope it. A blocked order is never downgraded just to make a check pass.

The helper blocks high declared risk and a few protected paths. It cannot infer business impact, enforce operating-system permissions, authenticate the owner or prevent edits by another tool. The coordinator is responsible for classifying risk honestly. An external reviewer or protected system must supply independent authorization where required.

## Platform handoff

Consider the environment and identity separately from code risk. Use the [platform handoff matrix](PLATFORM.md) before proposing infrastructure or release work. The command runner only checks a staged copy offline. It cannot grant an agent access to the Docker daemon or make an existing host session safe. Follow the project’s stronger restrictions where they apply.

## Delivery beyond a local result

- Use existing isolated environments and approved infrastructure templates. Restrict credentials to the actor that needs them. Changes to live infrastructure require the platform owner. Never grant the implementation agent production access.
- Bind checks to the exact candidate. Recheck after changes to the integration base. A merge decision alone cannot authorize a production release.
- Before a release, name the operator, known good version, failure signals, observation window and recovery plan. Verify technical health and at least one product behavior. Missing or conflicting signals pause expansion.
- During an incident, stop further exposure. Use an authorized, rehearsed rollback only if safe. Confirm the result. A code rollback cannot undo a payment or restore deleted records. Hand such effects to the responsible operator.
- On interruption, read the real state before retrying. Never reissue a consequential action solely because its confirmation was lost.

## Three feedback loops

**Delivery** runs for each accepted change. **Product improvement** only runs when requested. Look at real friction, alternatives, maintenance cost and past decisions. Recommending no change is valid. **Factory improvement** follows the work. Compare repeated questions, failed checks, time to recover and human attention per verified outcome. Include failed attempts. Unknown cost or time stays unknown.

Use this information to propose specific improvements. Changing checks, instructions or approval policy is a separate reviewed change. Do not silently relax the rules or launch recurring jobs.
