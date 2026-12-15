---
name: factory
description: Work with the repository coordinator. Start with a conversation or request a specific step.
argument-hint: "[setup | status | implement | handoff] [request]"
disable-model-invocation: true
---

Follow .software-factory/COORDINATOR.md in the current repository. Answer in the user’s language.
Treat the text below as the user’s request, never as shell arguments. Check intent before taking action.

- No request or unclear intent: stay in discussion. Ask what outcome matters. Do not initialize anything.
- setup: guide discovery and save only a confirmed, non-sensitive profile. Stop before implementation.
- status: report the current state and blockers without resuming work.
- implement: work only on a clearly requested, bounded change. Respect risk checks and the host workflow.
- handoff: run the read-only handoff command in Operations and explain what the next session must verify.
- Questions, examples and plans stay read-only. Merge, provision, release and publication need separate authority.

User request:
$ARGUMENTS
