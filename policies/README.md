# Policies

Templates for the gates in the [operating model](../docs/factory/operating-model.md). A human with admin rights applies them to a product repository. Agents never do.

| File | Goes to | Enforces |
|---|---|---|
| `CODEOWNERS` | `.github/CODEOWNERS` | A human code owner on guardrails and high-risk paths |
| `approvals.yml` | `.claude/approvals.yml` | Claude Approvals per-path policy, in observe mode until the pilot supports enforcing |
| `rulesets/main-branch.json` | Repository ruleset | Pull request required, code owner review, a fresh approval after the last push, the `ci` check green and up to date, no force pushes or deletion |
| `rulesets/guardrail-paths.json` | Push ruleset | Rejects pushes that touch guardrail files, except from repository admins |
| [`../plugin/risk/default.json`](../plugin/risk/default.json) | `.factory/risk.json` | Nothing by itself. Agents use it to predict the class and the CI labeler uses it to mark pull requests |

[`github-app.md`](github-app.md) explains how to create the factory's GitHub App, so that agent pull requests are not authored by the approver. Set it up before requiring reviews.

Keep the paths in `CODEOWNERS`, `approvals.yml` and `risk.json` aligned. The starter test suite checks that every high-risk path in the risk rules is also covered by `CODEOWNERS`.

## Apply

```sh
gh api -X POST repos/OWNER/REPO/rulesets --input policies/rulesets/main-branch.json
gh api -X POST repos/OWNER/REPO/rulesets --input policies/rulesets/guardrail-paths.json
```

Before you apply them, know these limits:

- **Rulesets on private repositories** need GitHub Team or Enterprise. Push rulesets are documented for Team and Enterprise.
- **Main-branch review count.** `required_approving_review_count` is 0 so routine changes can merge on green checks. Code owner review still applies to the paths in `CODEOWNERS`. Raise the count if every change needs a human.
- **Guardrail bypass.** The push ruleset lets repository admins (role id 5) bypass it. If agents push as an admin identity, this ruleset does not stop them. Settle agent identity first (SF-0005 acceptance condition).
- **Required check name.** `ci` must match the job that the profile's workflow reports. Update the context when the workflow names change.
- **Claude Approvals** is public beta and runs only when an Owner has enabled Claude Ship. In observe mode its check ends neutral, which GitHub counts as passing. It blocks only once `mode: observe` is removed and the check is required. Reviews are billed in observe mode too.
- **Who approves.** R0 and R1 need nobody when Claude's code review passes. Without a review result they need the author and one more person. R2 and R3 paths always need a human who is not the author.
- **Lock risk.** If agents push under the owner's own login, the owner is the author and cannot fill an R2 or R3 seat. With a single human, those pull requests would never merge once enforced. Settle agent identity before leaving observe mode.
