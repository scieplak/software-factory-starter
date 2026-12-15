# SF-0005 · Use GitHub as the factory control plane

**Proposed · 2026-12-15, updated 2026-12-16 · Owner for review: starter owner**

## Context

The local helper keeps orders and proof in `.software-factory/local/state.json` on one machine. The assistant can edit that state. Risk is declared by the author. Cloud threads, a phone and a second person cannot see it.

Claude cloud sessions and Projects clone from and push to GitHub only. Project cloud threads do not load hooks or permission rules from `.claude/settings.json`. Managed settings are "a client-side control, not a security boundary". See the [ecosystem review](../../research/starter/2026-12-15-claude-ecosystem-for-the-factory.md).

## Decision under evaluation

GitHub holds the shared state and the gates of the [operating model](../../factory/operating-model.md):

- **Candidate.** A pull request from a `claude/*` branch.
- **Proof.** Required status checks bound to the head SHA.
- **Approval.** Rulesets, `CODEOWNERS` and, where available, Claude Approvals as a required check.
- **Release authority.** Workflows from `main` that reach the cloud through OIDC. They hold no stored keys.
- **Knowledge.** ADRs, research notes and `CLAUDE.md` live in the repository.

Business backlog may stay in the team's existing tracker. The pull request references the tracker key. Emergency rollback must not depend on GitHub availability, so it lives in the cloud profile (SF-0006).

## Alternatives

- **GitLab.** Cloud sessions and Projects cannot push to it.
- **An abstraction over every code host.** This means building a platform before the first product.
- **The current local state.** It is unshared and self-attested.

## Consequences

- **No repository-level secrets.** GitHub states that "any user with write access to your repository has read access to all secrets". A pull request branch in the same repository runs its own workflow version, and agents have write access. Use environment secrets and OIDC only, with environments limited to `main`.
- **Production gate depends on the plan.** Environment required reviewers on private repositories need GitHub Enterprise. On Free, Pro or Team the production gate is the merge itself, with code owner review for R2+ paths, or a release tag that only humans can create. Rulesets need Team or Enterprise for private repositories.
- **New repositories use a new OIDC subject format** (created after 15 July 2026). Cloud trust conditions must match it.
- **GitLab projects stay outside the cloud loop.** They can use local Claude Code and the GitLab-maintained CI integration (beta).

## Acceptance condition

Before acceptance, run the identity experiment.

1. Find out which GitHub identity a Projects thread uses to push and open a pull request.
2. If it is the owner's user, show a working separation of author and approver. Candidates are a dedicated machine account, a GitHub App or Claude Approvals.

Until then, agent pull requests cannot be distinguished from the owner's.

### Progress on 2026-12-16

The [identity probes](../../research/starter/2026-12-15-agent-github-identity.md) so far:
- Local and cloud sessions open pull requests as the owner.
- Cloud commits are signed as the shared `claude` identity.
- The Projects thread probe is still open.

**Decided by the owner on 2026-12-16:** the starter repository is public, the cheapest way to get server-side rules. Recorded because these effects persist:
- The full history is public, including commit author emails. The owner accepted this after the audit. No secrets were found.
- Anyone can open issues and pull requests. That text reaches agents and is a prompt-injection path. Agents act only on the owner's requests. Workflows give fork pull requests no secrets and need approval to run for every outside contributor.
- Settings applied:
  - the default workflow token is read-only and cannot approve pull requests;
  - secret scanning with push protection, Dependabot alerts and private vulnerability reporting are on;
  - a ruleset blocks deleting and force-pushing the default branch.
- **Not yet enforced:** pull request reviews and required checks. Both wait for a CI workflow and for a dedicated GitHub App that opens agent pull requests, so the owner is not the author. Enforcing them earlier would lock the owner out of approving.

## Revisit

Revisit when Projects gains shared ownership, when Claude cloud sessions support another code host, or when a client requires GitLab.
