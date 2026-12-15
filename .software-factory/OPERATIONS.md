# Coordinator operations

Run commands from the host repository root. The coordinator does this work. The owner can speak naturally throughout. These examples illustrate the contract. Replace every example value with real project information.

## Setup

```sh
node .software-factory/cli.mjs status
node .software-factory/cli.mjs inspect
```

`inspect` looks for common markers and root package script names. It does not choose a stack or execute project code. Read relevant project guidance before proposing checks. The following example assumes a project that already has a reviewed Node test suite. A command may instead use Python, Go, Make, an internal tool or another stack. A purely observational check is valid when appropriate.

```sh
node .software-factory/cli.mjs setup <<'JSON'
{
  "name": "Example parser",
  "purpose": "Read records from a delimited file",
  "audience": "People importing monthly records",
  "firstOutcome": "Reject a missing identifier with a useful row number",
  "constraints": ["Offline", "Synthetic fixtures only"],
  "checks": [
    {"id":"tests","command":["node","--test","test/parser.test.mjs"]},
    {"id":"behavior","observe":"Compare a valid example and a missing identifier"}
  ]
}
JSON
```

The generated `project.json` sits beside this document. It can be versioned after reviewing it for sensitive information. Never put secrets, private logs, real customer records or full conversations there. Setup refuses to replace an existing profile. Change the profile deliberately between tasks. Keep it small. When adopting in a monorepo, use root-relative commands and paths for the relevant component.

## Finding prior decisions

The `recordLocations` field in `inspect` groups likely research and decision directories. It looks for Markdown, MDX, AsciiDoc and reStructuredText files in matching root folders or under `doc/` and `docs/`, including nested components. It recognizes names like `research`, `adr`, `adrs`, `decisions` and `architecture-decisions`. A directory can contain just a guide. Check the actual records and the host's instructions. Other conventions and external wikis may need manual lookup.

The installer carries blank [research](RESEARCH_TEMPLATE.md) and [ADR](ADR_TEMPLATE.md) templates. It never imports records from the source project. Keep the host's records when removing or updating the pack.

## Work order

```sh
node .software-factory/cli.mjs begin <<'JSON'
{
  "goal":"Report a missing identifier",
  "risk":"R1",
  "paths":["src/parser.mjs","test/parser.test.mjs"],
  "acceptance":["Valid input still works","An empty identifier reports the row"]
}
JSON
```

Use paths relative to the repository root. A directory covers descendants. No globs, absolute paths or trailing slashes. Preserve pre-existing changes. Do not include an unrelated directory to defeat the scope check.

Implement the change, then run each configured check. The command following `--` is required and must match the profile exactly. It runs in the host working tree, inherits the environment, and may invoke other scripts. Review it first. No command is executed on discovery or setup. Do not use shell expressions as arguments to simulate an unchecked command.

```sh
node .software-factory/cli.mjs check tests -- node --test test/parser.test.mjs
node .software-factory/cli.mjs observe behavior "Fixture A imported one row. Fixture B rejected row 2."
node .software-factory/cli.mjs status
```

Only record observations actually made. `observe` cannot replace a command check. A successful command is an exit status, not proof of product correctness. Inspect the result. A check that modifies non-ignored files needs review and a clean rerun. Checks time out after five minutes. After three failed commands the order stops for review.

```sh
node .software-factory/cli.mjs finish <<'JSON'
{
  "results":["One valid row was preserved","The error identified row 2"],
  "lesson":"Keep both fixtures in the regression suite"
}
JSON
node .software-factory/cli.mjs history
```

Report one result per criterion in order. Optional fields are `lesson` and `minutes` (known human time, including failed attempts). A finish records a local result. It never signs off for the owner, commits, merges or deploys.

## Resume and recover

- `status` returns the active order, changed paths, pending checks, evidence and any block. One local order runs at a time. Finish requires all configured checks for the same worktree fingerprint. The helper hashes the contents and executable bits of tracked and non-ignored new files. It excludes private coordinator state. It does not cover ignored artifacts, remote dependencies, the Git index as a separate version, or live infrastructure. Submodules and special files need manual review. For large repositories use manual mode if a full scan is impractical.
- An unrelated edit blocks the order. Reconcile with its owner. Never discard someone else's work. If the scope genuinely changed, use `node .software-factory/cli.mjs cancel "reason"` and agree on a new order. Cancellation preserves all files and records the reason.
- `.software-factory/local/state.json` is private working state, not an immutable audit log. Back it up privately if needed. After an interrupted check, confirm no coordinator or check process remains before removing an empty stale `.software-factory/local/lock` directory. Re-read status and recheck the actual work. Do not clear the state to bypass a rejection.
- Host protections still apply. The local helper cannot isolate untrusted projects or enforce policy against someone who can edit the files.

## Manual mode

Without Node, copy the starter's `.software-factory/` directory excluding `local/`, `tests/` and `project.json`. Append the starter's marked coordinator section to the host's `AGENTS.md` once. Preserve all existing instructions. For Claude Code, use the starter's `CLAUDE.md` in a new project or add a standalone `@.software-factory/COORDINATOR.md` import to an existing root `CLAUDE.md`. Use `@../.software-factory/COORDINATOR.md` from `.claude/CLAUDE.md`. Reuse an existing import if present. Stop on conflicts.

The coordinator can follow this playbook directly. Record the same profile in `.software-factory/project.json` and one private order in `.software-factory/local/order.md`. Include goal, risk, scope, criteria, evidence, current revision, open questions and next action. Review changes manually. Invalidate evidence after edits and repeat checks before reporting a local result. The CLI does not import manual orders. Close or reconcile them before switching modes.

## Move or remove

Install from a clean starter with `node .software-factory/cli.mjs install ../target --apply`. For upgrades compare the portable files and review changes before replacing them. Existing packs are never silently upgraded. To add Claude Code to a previous installation with no Claude-specific entry, create a root `CLAUDE.md` containing `@AGENTS.md` on its own line. For separate existing instructions, follow the import rules in [Manual mode](#manual-mode). Check the diff and start a fresh session. The project profile and local order stay in place.

To detach, first preserve any profile and private history you want to keep. Remove only the coordinator block marked `software-factory-starter` in `AGENTS.md`, the import marked `software-factory-claude` in the Claude entry if added, and the portable files created by the installer. Keep any pre-existing imports. Preserve unrelated edits. No registry, installed service or external account needs cleanup.
