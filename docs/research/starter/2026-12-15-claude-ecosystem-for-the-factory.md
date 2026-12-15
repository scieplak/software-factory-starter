# Which Claude and GitHub capabilities can the factory reuse instead of building them?

- Checked on 2026-12-15 by the starter coordinator from official documentation pages
- Applies to Claude Code, Claude Code Projects, Claude Ship, the Claude Agent SDK and GitHub Actions as documented on that date

## Why this matters

The factory should not build a platform that a vendor already provides. [SF-0005](../../adr/starter/SF-0005-github-control-plane.md), [SF-0006](../../adr/starter/SF-0006-core-contract-profile.md) and [SF-0007](../../adr/starter/SF-0007-agent-access-tiers.md) depend on what the platforms actually guarantee.

## Evidence

**Claude Code cloud sessions and Projects**
- Cloud sessions run in a fresh VM per session and keep running after the laptop closes. Network levels are None, Limited (default) and Full. GitHub credentials "never enter a session's VM". The GitHub proxy rejects branch deletion and tag pushes. It does not limit which branches can be pushed, and it blocks GraphQL. — https://code.claude.com/docs/en/cloud-environments
- Projects (public beta) start parallel cloud threads from one coordinator conversation. Each thread works on its own branch and pull request. "A project belongs to one user. You can't share a project with another user." Threads load `CLAUDE.md`, skills and agents. They do not load hooks, permission rules or `env` from `.claude/settings.json`. — https://code.claude.com/docs/en/claude-projects
- Shared cloud sessions are read-only for recipients. — https://code.claude.com/docs/en/share-sessions
- Shared steering by several people is documented only for Claude Tag in Slack. — https://claude.com/docs/claude-tag
- Cloud scheduled tasks are a research preview. They belong to one account, are not shared and run as that user. — https://code.claude.com/docs/en/routines

**Claude Ship**
- Team or Enterprise only. An Owner enables it. Usage is billed from organisation usage credits. — https://code.claude.com/docs/en/claude-ship
- Code Review is GA. PR Steward is public beta, does not approve or merge, and has no spend limit until one is set.
- Approvals is public beta. It sets a per-path policy in `.claude/approvals.yml`, blocks only as a required check and cannot read CI results.

**Isolation, policy and automation**
- The Bash sandbox "isn't a security boundary". — https://code.claude.com/docs/en/sandboxing
- Managed settings are "a client-side control, not a security boundary". — https://code.claude.com/docs/en/server-managed-settings
- `claude-code-action` supports interactive and prompt-driven runs, with `--max-turns`, `--model` and tool restrictions, using an API key or OIDC. The full Claude GitHub App permission set includes Workflows write. — https://code.claude.com/docs/en/github-actions
- The Agent SDK offers permission callbacks, hooks and pluggable session storage. Third parties cannot offer claude.ai login to their users without prior approval. — https://code.claude.com/docs/en/agent-sdk/overview
- Managed Agents is in beta. It offers hosted sandboxes, vaults that keep secrets from the agent and per-session budgets. — https://platform.claude.com/docs/en/managed-agents/overview

**GitHub**
- "Any user with write access to your repository has read access to all secrets." — https://docs.github.com/en/actions/reference/security/secure-use
- Environment secrets are available only to jobs that reference the environment. On Free, Pro and Team, "required reviewers are only available for public repositories". — https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments
- Push rulesets can restrict file paths. Rulesets on private repositories are documented for Team and Enterprise. — https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets
- The OIDC subject includes the environment name when a job references one. Repositories created after 15 July 2026 use a new default subject format. — https://docs.github.com/en/actions/reference/security/oidc

## Finding

Claude provides isolated execution, a phone-friendly coordinator, AI review and distribution through plugins.

It does not document:
- deploy, monitoring or rollback driven by Claude,
- a multi-user coordinator outside Slack,
- policy enforcement inside Project cloud threads.

GitHub and the cloud provider must therefore hold the gates and release authority. Recommendations based on this are in the linked ADRs. They are inferences, not documented guarantees.

Unclear or undocumented:
- which GitHub identity Projects threads use to push,
- concurrency limits for cloud sessions and Projects threads,
- self-hosted runners for `claude-code-action`.

## When to recheck

Recheck when Projects, cloud scheduled tasks, PR Steward or Approvals leave beta. Also recheck when a GitHub or Claude plan changes, and before the first client installation.
