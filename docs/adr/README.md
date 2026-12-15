# Architecture decision records

Write an ADR when a choice commits more than one component, establishes a precedent, or costs significant effort to reverse. Typical cases include a data ownership boundary, an external API contract and a deployment strategy.

Use the issue or review for a routine refactor. Keep product acceptance criteria with the work order. A research conclusion alone cannot authorize a change.

1. Read the relevant accepted decisions and any successors. Check the decision's scope.
2. Copy the [ADR template](../../.software-factory/ADR_TEMPLATE.md) to the next available `NNNN-short-title.md`. Start at `0001`. Keep one decision per file.
3. Start with **Proposed**. Record **Accepted** or **Rejected** only when the authorized owner or team has decided. Include the date and a reference to that decision.
4. To change an accepted choice, propose a new ADR. Only after acceptance, mark the old one **Superseded** and link both ways. Preserve its original reasoning.

## Example

[Research](../research/README.md) can establish that editing a file invalidates an earlier result. An ADR would explain **why the project chose to recheck the full worktree** over checking only touched paths, what this costs in large repositories and when to revisit the choice.

This illustration reserves no number and makes no decision for a new project.
