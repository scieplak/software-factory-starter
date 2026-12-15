# Which GitHub identity do Claude agents act as, and can the owner still approve their work?

- Checked on 2026-12-15 by the starter coordinator. Sources: the GitHub API for `scieplak/software-factory-starter`, probes run from each Claude surface, and the Claude Code documentation read that day.
- Applies to the acceptance condition of [SF-0005](../../adr/starter/SF-0005-github-control-plane.md) and the gates in [`policies/`](../../../policies/README.md).

## Why this matters

The operating model relies on a human approving R2 and R3 changes. If an agent acts under the owner's GitHub account, the owner is the author. GitHub then does not count the owner's review, so the approval step disappears. The Claude Approvals policy has the opposite problem: its R2 and R3 seats exclude authors, so the owner could never fill them and those pull requests would never merge.

## Evidence

**Repository.**
- Private when probed, owned by the personal account `scieplak`. That account is the only collaborator, with the admin role. Made public on 2026-12-16 (see SF-0005).
- `allow_auto_merge` is off.
- Rulesets and classic branch protection both return HTTP 403 with this message: "Upgrade to GitHub Pro or make this repository public to enable this feature."

**Local Claude Code session** (observed through the GitHub API):
- Commit `8fbbedd`: author and committer are `scieplak`; the commit is unsigned.
- Pull request #1 was opened and merged by `scieplak`.
- The session uses the owner's local `git` and `gh` credentials.

**Cloud session.** Mechanism, from the docs:
- The VM holds no GitHub credential. A proxy "attaches the credential on the server side". The credential belongs to the user's GitHub connection, either the Claude GitHub App or a `gh` token sent with `/web-setup`. — https://code.claude.com/docs/en/cloud-environments#github-proxy
- Auto-fix replies "are posted using your GitHub account". — https://code.claude.com/docs/en/claude-code-on-the-web
- The docs do not name the author of commits or pull requests.

*Probe result:*
- First attempt on 2026-12-15: the session never started.
- The Claude GitHub App was not installed on the owner's account. Only Cloudflare Workers and Pages and Vercel were listed.
- Installing the app, limited to the repositories the factory may touch, is a human bootstrap step.
- Second attempt on 2026-12-16 succeeded. It produced draft pull request #2 and its comment.

*Observed through the GitHub API:*

| Object | GitHub identity | Notes |
|---|---|---|
| Commit `18f8f71` | Author and committer `Claude <noreply@anthropic.com>`, linked to the GitHub user `claude` | SSH-signed; GitHub reports `verified: true` |
| Push and API token | `gh api user` returns `scieplak` | Goes through the Claude proxy with the owner's connection |
| Pull request #2 | Opened by `scieplak` (type `User`) | Created through the REST API. `gh pr` was not needed |
| Comment | `scieplak`, with `performed_via_github_app: claude` | Marked as made through the app, but posted under the owner's login |

**Projects thread.**
- Threads use the same GitHub connection and need the Claude GitHub App on each repository. — https://code.claude.com/docs/en/claude-projects#set-up-github-access

*Probe result:* PENDING.

**Claude Code GitHub Action.**
- Without a `github_token`, the action "authenticates as the Claude GitHub App". — https://code.claude.com/docs/en/github-actions
- A custom GitHub App token can be passed through `github_token`, created with `actions/create-github-app-token`. — https://code.claude.com/docs/en/github-actions-cloud-providers

**Claude Ship.**
- PR Steward "acts on GitHub as the Claude GitHub App". It cannot approve, change branch protection, delete branches or push tags. — https://code.claude.com/docs/en/pr-steward-security
- Claude Approvals approves as `claude[bot]`. On pull requests that `claude[bot]` opened, it approves as `claude-approvals[bot]`. — https://code.claude.com/docs/en/approvals

**Custom identity for cloud sessions** (a dedicated GitHub App or machine user):
- Not documented on github.com.
- Only self-hosted environments let "your deployment" supply git credentials. — https://code.claude.com/docs/en/self-hosted-environments-deploy#configure-git

## Finding

*Inference, from the probes above.*

1. **Who opens the pull request.**
   - Local and cloud sessions both open pull requests as the owner.
   - GitHub does not let anyone approve their own pull request. A solo owner therefore cannot give the GitHub review that a ruleset or `CODEOWNERS` requires on agent work.
   - With one human, GitHub-native required reviews would lock every R2 and R3 change.
2. **Commits from the cloud carry a separate, signed identity.** They show as `claude`, not the owner.
   - Claude Approvals reasons about authors, and its guidance says a person whose agent worked under another account mostly does not count as an author.
   - So its required check is the likely human gate for a solo owner. This must be confirmed in observe mode before enforcing.
3. **Commit identity is not authorisation.** The `claude` attribution comes from the commit email and Anthropic's signing key. Any session from any user of the same app produces the same author, so it does not identify which person's agent wrote the change.
4. **A true machine author for every change** needs one of these:
   - the GitHub Action with a dedicated GitHub App token,
   - a self-hosted environment with its own credentials,
   - a second human or a machine account.
   Cloud sessions on github.com cannot use a custom identity today.
5. **The repository plan blocks every server-side gate.** A private repository on a personal Free account has no rulesets and no branch protection. Before any gate can be enforced, one of these is needed:
   - GitHub Pro,
   - an organisation on Team,
   - a public repository.

**Projects thread:** PENDING the owner's run.

## When to recheck

- When the docs name a cloud-session commit identity, or support a custom app for cloud sessions.
- When the repository moves to an organization or changes plan.
- When Claude Ship is enabled.
