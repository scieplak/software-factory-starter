# SF-0004 · Separate planning, delivery and cloud handoffs

**Proposed · 2026-12-15 · Starter maintainers**

## Context

A person discussing a hypothetical product can answer a detailed question about who would use it. Treating that answer as permission to build or publish would exceed their request. A cloud coordinator also has a different view of local state than an assistant in the original checkout.

## Proposal

Use one portable coordinator playbook. Load it in Claude Code and keep Codex compatibility. Offer an explicit planning command that removes common write and execution tools for its turn. Provide separate, copyable instructions for the top-level Claude Code Project. Keep the product profile out of the starter itself.

Report only the local revision, order identifiers, check IDs, counts and blockers in the handoff summary. Review any extra context before sharing. A new checkout needs the actual code and fresh checks. Require independent enforcement for protected operations.

## Alternatives and consequences

- Relying on one long chat would lose evidence when switching tools or machines.
- A shared state file in Git would mix potentially private notes with source and make old proof easy to mistake for current verification.
- Disposable cloud threads can prepare a candidate even when they cannot reproduce the local Docker checks. Such work stays unverified until the trusted runner checks it.
- Keeping the Project instructions separate adds a manual step. Review them when updating the playbook.

## Review trigger

Revisit when a trusted service can bind an independently verified result to the exact candidate, or when [Claude Project behavior](https://code.claude.com/docs/en/claude-projects) or [skill permission handling](https://code.claude.com/docs/en/skills) changes. Track unintended execution, repeated questions and time spent reconciling handoffs. This proposal grants no deployment rights.
