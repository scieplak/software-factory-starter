# Which parts of the two delivery worksheets belong in the starter?

Reviewed on 2026-12-15 by the starter coordinator for an offline pilot. The inputs were two user-provided screenshots. The origin of the GCP maturity grid is unverified. The second grid summarizes a real [Anthropic playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook). Its exact cells and title have not been authenticated as an official publication.

## The GCP grid conflates four separate decisions

| Worksheet example | What to keep | What breaks if adopted literally |
| --- | --- | --- |
| Advice with read access | Design and estimation can happen before a write | Access to production state or telemetry can disclose sensitive data. Use a sanitized projection |
| Paired work on foundations | A platform owner resolves trade-offs | A person watching a session cannot constrain the process identity. Keep key management, permissions and live network changes operator-controlled |
| Implementation before approval | Separate the author from merge and apply | A worktree isolates edits, not credentials or processes. A live infrastructure plan has its own access boundary |
| Event-driven operation | Triage, drift reports and fix proposals are useful early | The row still prohibits automatic apply. An event trigger conveys no authority. A read-only diagnosis can coexist with automated creation of a disposable preview by another identity |

For each action record **who may request it, what identity executes it, which environment is in scope and what observation stops it**. Increase authority per operation. A global level would give a successful analyst or reviewer unrelated privileges.

## The six lifecycle stages are useful as coverage

Anthropic describes modular adoption, staged artifacts, human review and a feedback path from operations. The worksheet compresses these choices. It is not evidence that the suggested workflow improves this team's throughput.

| Stage | Minimal evidence here | Extra review when needed |
| --- | --- | --- |
| Plan | Goal, user, constraints and examples on the order | Owner resolves ambiguity |
| Design | Scope, alternatives and recovery | ADR for a consequential boundary |
| Build | Reviewed commands and small diff | Specialist for new trust, dependency or data boundaries |
| Test | Reproducible check and at least one failure case | Independent protected rerun for releases |
| Deploy | Separate integration decision and release record | Human authorization in this pilot |
| Maintain | User-visible outcome and incident owner | Contain damage before proposing a new task |

Avoid three mandatory Markdown files for a small correction. Never turn “iterate until passing” into unlimited retries. A green check may reflect a changed test. A hook controlled by the same author cannot be the final authority. Local state is private and mutable, so it is insufficient for a production audit. Keep release records with the protected executor.

## Evidence and limits

- Before the change, a synthetic check inherited a test variable and read an ignored file. The [Docker smoke test](../../../.software-factory/tests/sandbox-smoke.mjs) exercises a negative exit and the new process boundary. It cannot establish isolation of a full agent session.
- [Docker run options](https://docs.docker.com/reference/cli/docker/container/run/) and [Docker Engine security](https://docs.docker.com/engine/security/) explain why the daemon belongs to a trusted launcher. [GitLab runner security](https://docs.gitlab.com/runner/security/) covers risks of worker reuse.
- [Terraform data handling](https://developer.hashicorp.com/terraform/language/manage-sensitive-data) describes sensitive plan and state data. [Cloud federation](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) supports scoped temporary identities. The [GCP budget guide](https://docs.cloud.google.com/billing/docs/how-to/budgets) distinguishes alerts from supported spend caps.
- No production IAM, cloud provisioning, automatic promotion or recovery was exercised. Recheck before enabling any new provider, runner, input type or network path.

Related proposals cover [checks](../../adr/starter/SF-0001-offline-checks.md), [authority](../../adr/starter/SF-0002-operation-authority.md) and [recovery](../../adr/starter/SF-0003-release-and-recovery.md).
