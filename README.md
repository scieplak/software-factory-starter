# Software Factory Starter

A reusable starting point for delivering software through one conversation. Tell the coordinator what outcome you need. It learns the project, proposes a small change, works in the existing stack and brings back evidence.

The coordinator runs in your coding assistant. This repository provides instructions and an optional local workflow helper. The starter requires no separate service, API key or application framework. Opening a chat with the assistant starts the conversation. Cloning the repository alone does not run code.

## Start a new project

1. Clone the starter into a new directory. Keep your original starter clean for the next project.
2. Open the **new directory** in Codex, Claude Code or another assistant that reads `AGENTS.md`.
3. Start the conversation in your language. For example, “Set up this project with me. Help me decide what the first useful outcome should be.”

```sh
# A local clone works without a hosting account. Run from the parent directory.
git clone --no-hardlinks ./software-factory-starter ./my-project
```

The coordinator reads existing instructions, asks about the intended user and first outcome, then drafts a project profile and a way to verify success. You can start with an idea and no preferred stack. For a fresh product, replace this README with project documentation during setup if appropriate. Change the clone's origin to your own remote before pushing. The starter never creates remotes or pushes on your behalf.

If you received a portable bundle, use `git clone ./software-factory-starter.bundle ./my-project` instead.

## Adopt in an existing repository

From the starter directory, point the installer at the **root of an existing Git working tree**. Preview the changes first. Both paths may contain spaces.

```sh
node .software-factory/cli.mjs install ../existing-project
node .software-factory/cli.mjs install ../existing-project --apply
```

You can also ask the coordinator in this starter to handle installation by giving it the target path. Then open the **target repository** in a new assistant session and say “Learn this project and set up the coordinator. Keep our conventions and delivery process.”

The dry run lists changes for both assistants. The installer copies the portable playbook and helper to `.software-factory/`. It creates `AGENTS.md` or appends one marked section to it. It also creates or reuses the Claude Code entry described below. It leaves the host README, dependencies, application code, CI, Git history and remotes alone. A repeat install with matching files is a no-op. A different existing pack stops installation. No project profile, order history or sample app is copied.

## Codex and Claude Code

Both assistants use the same [coordinator](.software-factory/COORDINATOR.md), project profile, risk rules and checks. Start a session in the project root and describe your goal in your preferred language. You can hand off an unfinished order in the same checkout by stopping the first assistant and asking the second to “Resume the current order, check the diff and tell me what remains.” Chat messages and tool permissions do not transfer. Use one writer at a time.

- **Codex** follows `AGENTS.md`. In a fresh clone, **Claude Code** loads that same file via `@AGENTS.md` in [CLAUDE.md](CLAUDE.md). No synchronization step is needed.
- If the host already has separate Claude instructions, installation preserves them and imports only the shared coordinator. It uses `.claude/CLAUDE.md` when that is the host's only project entry. An existing direct import of the shared file or `AGENTS.md` can be reused. Inspect unusual layouts or indirect imports in the dry run.
- In a new Claude Code session, run `/context all` and look under **Memory files**. If project instructions are disabled by policy, the starter cannot override that policy. See [Claude Code's project memory and imports](https://code.claude.com/docs/en/memory#share-one-file-with-other-coding-tools).

No global preferences, hooks, permissions or MCP servers are installed. For an older copy of the pack, see [upgrade instructions](.software-factory/OPERATIONS.md#move-or-remove).

## One loop across stacks

| Step | What stays the same | What the project supplies |
| --- | --- | --- |
| Discover | Establish the user, need and constraints | Existing code, terminology, policies |
| Agree | Record an observable outcome and boundaries | Examples and acceptable trade-offs |
| Plan | Pick the smallest reversible change and assign risk | Affected files, integration points, recovery path |
| Build | Implement inside scope | Any framework, language or build system |
| Verify | Check the actual result against criteria | Project commands and observed behavior |
| Deliver | Report evidence, limits and next decision | Local change, review workflow or approved release process |
| Learn | Capture recurring failures and avoid repeated questions | Improvements to tests, instructions or templates |

For a library this might mean testing one public function. For a service it might mean checking a response and a failure path. For a data job it might mean comparing a small fixture with expected rows. The coordinator asks about product intent. It infers routine technical details from local evidence.

## What deserves a record?

| Question | Where to keep the answer |
| --- | --- |
| What did we learn that another contributor would have to rediscover? | [Research notes](docs/research/README.md) with evidence, limits and a trigger for rechecking |
| Why did we commit to a consequential design choice? | [Architecture decision records](docs/adr/README.md) with alternatives, consequences and a decision owner |
| What did this one task change and how did we check it? | The work order, tests or existing review |

The coordinator checks for existing conventions before drafting anything. Both kinds of record are optional. A routine change can finish without either. A proposed ADR needs a real decision from the appropriate owner before anyone treats it as accepted.

Fresh clones include the two guides. In an existing project the installer ships templates inside the pack and leaves the host documentation untouched. The coordinator uses the host's own format and location where available. If none exists, it creates the relevant directory under `docs/` with the first useful record.

## What lives where

- [Coordinator](.software-factory/COORDINATOR.md) covers the first conversation, ongoing work and handoffs.
- [Delivery rules](.software-factory/DELIVERY.md) cover scope, risk, verification, releases and incidents.
- [Operations](.software-factory/OPERATIONS.md) includes complete setup and work-order examples, recovery and removal.
- `.software-factory/project.json` is created during setup. Review its non-sensitive settings before sharing.
- `.software-factory/local/` holds ignored, machine-local work orders and evidence. A new clone keeps shared project decisions if the profile was committed. It starts with no local history.

## Requirements and boundaries

The helper and installer use **Git and Node.js 20+** with built-in modules only. Your application does not need Node. Without Node, the coordinator can use the manual workflow in [Operations](.software-factory/OPERATIONS.md#manual-mode). No package installation is needed for the starter.

The default finish line is **locally verified work**. No command in the helper directly merges branches, provisions infrastructure, deploys to production or sends a message. The coordinator must review project commands before invoking them. They run with the current user's permissions. The helper is a coordination aid, not a sandbox, an identity provider or an independent approval system. Production permissions and mandatory reviews belong in the host's protected tooling.

## Verify the starter

```sh
node .software-factory/cli.mjs status
node --test .software-factory/tests/*.test.mjs
```

An unused starter reports `needs-setup`. Tests run in temporary Git repositories. The installer leaves the starter's own tests out of host projects.
