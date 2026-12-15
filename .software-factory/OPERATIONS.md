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
    {
      "id": "tests",
      "command": ["node", "--test", "test/parser.test.mjs"],
      "sandbox": {
        "image": "node@sha256:<replace-with-64-hex-digits-from-an-approved-local-image>",
        "inputs": ["src/parser.mjs", "test/parser.test.mjs"]
      }
    },
    {"id":"behavior","observe":"Compare a valid example and a missing identifier"}
  ]
}
JSON
```

The generated `project.json` sits beside this document. It can be versioned after reviewing it for sensitive information. Never put secrets, private logs, real customer records or full conversations there. Setup refuses to replace an existing profile. Change the profile deliberately between tasks. Keep it small. When adopting in a monorepo, use root-relative commands and paths for the relevant component.

## Offline checks

For each command, supply a locally available Linux image pinned by content digest and the exact files the program needs. Replace the illustrative digest before setup. Inspect a reviewed local image with `docker image inspect --format '{{json .RepoDigests}}' IMAGE`. Confirm its origin, contents, runtime dependencies and architecture separately. A digest identifies bytes and cannot attest to their safety. Do not put credentials in the image, arguments or inputs. A trusted operator controls image acquisition.

- This pilot uses a local Unix socket at `/var/run/docker.sock` or Docker Desktop's user socket and a system Docker CLI. It rejects custom context overrides, skips the saved CLI context and uses an empty client configuration. Confirm that the local socket points at the intended engine. No implicit pulls. A missing image, engine, option or input stops the check.
- Up to 512 named regular files totaling 32 MiB can be staged. Paths must be relative, use ordinary ASCII names and be present in the reviewed snapshot. No globs, directory mounts, hidden components, links, ignored untracked inputs or common credential names. This is a conservative filter. Review the content too. A tracked file can still contain secrets.
- The check runs with UID and GID 65532, no Linux capabilities, no new privileges, loopback only, read-only root and input copy at `/workspace`. It gets 64 MiB of temporary scratch in `/tmp`, 512 MiB memory, one CPU, at most 128 processes and a two-minute execution timeout. No host environment is passed into the test. Image defaults still apply.
- The result records the runner version, image reference, input count and worktree digest. Output is discarded to avoid raw log disclosure. A failing command requires an operator to diagnose it in an approved isolated environment. Never retry directly on the host.
- The launcher removes its own container and files on the normal success and error paths. A killed launcher or daemon failure can leave resources. Inspect any `factory-check-` items, verify ownership and remove only the abandoned instance. Never prune the whole Docker host.
- The sandbox covers the command only. The helper itself still reads the checkout and needs a trusted Docker socket. Keep the agent away from real credentials and unrestricted Docker access. For untrusted code use a disposable, independently managed worker. See [Platform operations](PLATFORM.md).

**Migration from host checks.** Before upgrading the helper, finish or cancel active work using the original version. Add `sandbox` to every command check in the reviewed profile. Old command receipts cannot satisfy the new runner. Profiles with observation checks only still work without Docker. Review any change to a check, never weaken it merely to pass.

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

Implement the change, then run each configured check. The command following `--` is required and must match the profile exactly. It runs inside the offline container with only the staged files. Review it first. No command is executed on discovery or setup. Do not use shell expressions as arguments to simulate an unchecked command.

```sh
node .software-factory/cli.mjs check tests -- node --test test/parser.test.mjs
node .software-factory/cli.mjs observe behavior "Fixture A imported one row. Fixture B rejected row 2."
node .software-factory/cli.mjs status
```

Only record observations actually made. `observe` cannot replace a command check. A successful command is an exit status, not proof of product correctness. Inspect the result. A check that modifies non-ignored files needs review and a clean rerun. After three failed command attempts, including sandbox setup failures, the order stops for review.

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

## Switch checkouts

```sh
node .software-factory/cli.mjs handoff
```

This read-only summary reports the current Git HEAD, local phase and whether an order is active. For an active order it adds the order ID, worktree digest, risk, counts, pending check IDs and any blocker. HEAD can be null before the first commit. A digest covers local modifications and cannot move those files. Check IDs and revision metadata may be private. Review the summary before sharing it with an authorized recipient.

Add a short, sanitized brief in the approved issue or conversation. Include the intended result, permitted paths, acceptance examples, branch or reviewed change reference and the next decision. Never attach `local/state.json`. No helper sends this summary, changes a remote, grants access or imports the previous proof.

In the receiving checkout, verify the project and the actual candidate, then run `status`. If no local order exists, use the authorized brief to start a new one and rerun checks. Do not treat a remote claim of success as an observation. A missing profile needs review before setup. A blocked order requires resolution with the responsible owner, even across sessions.

## Resume and recover

- `status` returns the active order, changed paths, pending checks, evidence and any block. One local order runs at a time. Finish requires all configured checks for the same worktree fingerprint. The helper hashes the contents and executable bits of tracked and non-ignored new files. It excludes private coordinator state. It does not cover ignored artifacts, remote dependencies, the Git index as a separate version, or live infrastructure. Submodules and special files need manual review. For large repositories use manual mode if a full scan is impractical.
- An unrelated edit blocks the order. Reconcile with its owner. Never discard someone else's work. If the scope genuinely changed, use `node .software-factory/cli.mjs cancel "reason"` and agree on a new order. Cancellation preserves all files and records the reason.
- `.software-factory/local/state.json` is private working state, not an immutable audit log. Back it up privately if needed. After an interrupted check, confirm no coordinator or check process remains before removing an empty stale `.software-factory/local/lock` directory. Re-read status and recheck the actual work. Do not clear the state to bypass a rejection.
- Host protections still apply. The local helper cannot isolate untrusted projects or enforce policy against someone who can edit the files.

## Manual mode

Without Node, copy the starter's `.software-factory/` directory excluding `local/`, `tests/` and `project.json`. Append the starter's marked coordinator section to the host's `AGENTS.md` once. Preserve all existing instructions. For Claude Code, use the starter's `CLAUDE.md` in a new project or add a standalone `@.software-factory/COORDINATOR.md` import to an existing root `CLAUDE.md`. Use `@../.software-factory/COORDINATOR.md` from `.claude/CLAUDE.md`. Reuse an existing import if present. For optional Claude shortcuts copy only the reviewed `.claude/skills/factory/SKILL.md` and `.claude/skills/factory-plan/SKILL.md` into unused names. Preserve existing host commands. Stop on conflicts.

The coordinator can follow this playbook directly. Record the same profile in `.software-factory/project.json` and one private order in `.software-factory/local/order.md`. Include goal, risk, scope, criteria, evidence, current revision, open questions and next action. Review changes manually. Invalidate evidence after edits and repeat checks before reporting a local result. Manual mode supplies no sandbox. Only use independently isolated checks and flag any missing evidence. The CLI does not import manual orders. Close or reconcile them before switching modes.

## Move or remove

Install from a clean starter with `node .software-factory/cli.mjs install ../target --apply`. For upgrades compare the portable files and review changes before replacing them. Existing packs are never silently upgraded. To add Claude Code to a previous installation with no Claude-specific entry, create a root `CLAUDE.md` containing `@AGENTS.md` on its own line. For separate existing instructions, follow the import rules in [Manual mode](#manual-mode). To upgrade an older dual-assistant install, compare the marked `AGENTS.md` block, add the direct coordinator import if missing, review the new portable files and add missing Claude skills as described above. Check the diff and start a fresh session. The project profile and local order stay in place.

To detach, first preserve any profile and private history you want to keep. Remove only the coordinator block marked `software-factory-starter` in `AGENTS.md`, the import marked `software-factory-claude` in the Claude entry if added, the two Claude skills only if created by this installation, and the portable files created by the installer. Keep any pre-existing imports. Preserve unrelated edits. No registry, installed service or external account needs cleanup.
