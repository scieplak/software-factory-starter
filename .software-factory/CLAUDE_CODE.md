# Using Claude as the coordinator

Choose the local route for a checkout on your computer. Choose Claude Code Projects when you want work to continue in the cloud. The starter can be used without creating a Project on claude.ai.

## Start in a local clone

From the repository root, run `claude`. Review the project before granting trust. In a new session use `/context all` to check that the coordinator instructions loaded. Plain language works. These optional shortcuts are provided by project skills.

| Request in Claude Code | Expected boundary |
| --- | --- |
| `/factory-plan How would we coordinate an online game?` | Explain the work and one failure case in chat. No code, setup or background job. |
| `/factory setup` | Ask what the first user needs, inspect conventions, save the agreed profile, then stop. |
| `/factory status` | Report the active order, pending checks and blockers. Leave work paused. |
| `/factory implement Show a useful error when an imported row lacks an ID. Keep valid rows unchanged.` | Use an existing profile or clarify missing facts, scope one order, verify and stop at the agreed boundary. |
| `/factory handoff` | Prepare a compact context note for another session. Never send it automatically. |

For a session dedicated to planning, start `claude --permission-mode plan`. The planning skill removes common editing, shell and delegation tools for its turn in supported clients. It does not configure the client, remove all connector access or isolate the machine. Use a read-only checkout and a restricted environment when a hard boundary is needed. The starter grants no standing tool permissions.

If a host command has the same name, the installer reports `skip (host name reserved)`. Keep using plain language and check the existing command before invoking it. In a monorepo, start from the installed root and identify the component.

## Connect a Claude Code Project

1. Use your own project clone. Keep the starter clean. For the hosted Projects workflow put the reviewed files on an authorized GitHub.com repository. Check the remote before any push. Keep private customer code on its approved host.
2. In [Claude Code](https://claude.ai/code), create a **Project** when available on your account. Select the intended repository and a restricted cloud environment. The GitHub App needs access to that repository and the person setting up the project needs push access. Confirm the organization allows cloud processing.
3. Paste the contents of [CLAUDE_PROJECT.md](CLAUDE_PROJECT.md) into **Project settings → General → Project instructions**. This gives the top-level coordinator the same intent boundaries as the worker threads. A clone alone cannot set account-level instructions.
4. Start with a question such as “How would you split an import validation change? Discuss only.” Expect a plan without edits. For the first authorized task, use synthetic data, one branch and one writer. Ask for the tested revision, evidence and any blocked checks.
5. For a fresh cloud thread, commit the reviewed, sanitized `.software-factory/project.json` through your normal review process if the profile should travel. Keep local orders, credentials, logs and transcripts out of Git.

Cloud threads receive repository instructions. Availability of repository skills depends on the environment. If a shortcut is missing, describe the action in plain language. Repository hooks, permission settings and MCP configuration do not automatically carry over to Project cloud threads. Set account and environment restrictions separately. Restrict network access and scope the GitHub App to the project. Enforce branch and release policy outside mutable repository instructions.

**GitLab.** Use Claude Code in a local GitLab checkout. Anthropic's separate [GitLab CI/CD integration](https://code.claude.com/docs/en/gitlab-ci-cd) requires its own setup and review. Adding this starter does not enable it. Do not mirror a private repository to another host to bypass this limitation.

## Checks and resuming work

- **Without Docker in a cloud thread**, continue safe analysis or draft an authorized candidate. A required local sandbox check stays pending. Return the change for verification on a trusted runner. Never grant the cloud agent a privileged Docker socket to make a test pass.
- **Same checkout**, stop the old writer. Read `status` and the real diff. Resume the local order only on request.
- **Different checkout**, use `handoff` from [Operations](OPERATIONS.md#switch-checkouts). Review the brief, checkout and actual diff, open a fresh local order when authorized, then rerun the checks. The copy of the code and the handoff note travel separately.
- **Multiple people**, record the agreed outcome and file ownership in the existing issue or review. Give each independent change a separate branch. Keep decisions and research in the repository. Never rely on personal project memory as the team's approval record.

## Reference

See Anthropic's [Project coordinator and cloud threads](https://code.claude.com/docs/en/claude-projects), [memory and imports](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills) and [permission modes](https://code.claude.com/docs/en/permissions). Recheck the account and runner when switching clients or providers.
