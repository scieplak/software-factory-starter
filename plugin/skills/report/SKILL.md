---
name: report
description: Write the factory's delivery report for a pull request - business summary, preview link, risk class, per-criterion evidence, what is not verified, cost and the one decision needed. Use when a delivery or verification finishes.
argument-hint: "[pull request]"
---

Write one screen that the owner can read on a phone. Use only evidence you have seen in this session or that is linked from the pull request. Mark anything unverified. Never round a failure up to a pass.

```text
Change: <business-language summary, one or two lines>
PR: <link>   Commit: <short SHA>   Preview: <URL or "none">
Risk: <R0–R3> (<rule or paths that set it>)
Acceptance
  ✓|✗|? <criterion>                     evidence: <link>
  ...
Screens: <links to screenshots or recordings, if UI>
Checks: <passed>/<total> required checks; security review: <none needed | findings fixed | open findings>
Not verified: <list, or "nothing">
Cost: <model usage and CI minutes if known, else "unknown">
Decision needed: <none | one question with the options and your recommendation>
```

For R2 or higher, the decision line asks the owner to approve or reject the merge. For R0 and R1 with every criterion passed, it says `none`. The pull request then follows the repository's automatic rules.

Pull request:
$ARGUMENTS
