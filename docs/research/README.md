# Research notes

Save a note when a future contributor would otherwise need to repeat an experiment, verify a disputed assumption or compare the same alternatives. Keep a quick lookup with the task that needed it.

1. Search for the question and its synonyms. Check the version and context of any previous answer.
2. Copy the [research template](../../.software-factory/RESEARCH_TEMPLATE.md) to `YYYY-MM-DD-short-question.md`. Use the date of the investigation.
3. Include enough information to reproduce or challenge the finding. Distinguish an observed result from a recommendation. An inconclusive result can save someone a repeat investigation.
4. Link a related [decision](../adr/README.md) if one exists. Recheck the finding when its assumptions change.

## Starter research

- [Worksheet review and pilot limits](starter/2026-12-15-platform-autonomy.md) covers the starter itself.
- [Claude and GitHub capabilities the factory can reuse](starter/2026-12-15-claude-ecosystem-for-the-factory.md) records what the platforms document as of 2026-12-15.
- [Reference profile stack](starter/2026-12-15-reference-profile-stack.md) compares Rust backend and TypeScript frontend options for the `gcp-rust-ts` profile.
- [Agent GitHub identity](starter/2026-12-15-agent-github-identity.md) records which GitHub identity each Claude surface acts as, and what that means for human approval.

Check all assumptions against your project before adopting them.

## Example

**Question.** Does changing a source file after verification invalidate the earlier result?

**Evidence.** In a temporary checkout, verify a file, change it and attempt to finish the order. The [freshness test](../../.software-factory/tests/starter.test.mjs) exercises that sequence. The helper requires a new check.

**Limit.** The test covers a file in the worktree snapshot. It says nothing about a deployment or an ignored build artifact. Revisit this finding if the snapshot rules change.

This example explains the starter. A new project begins with no research claims of its own.
