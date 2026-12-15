---
name: factory-plan
description: Discuss a change and propose a testable plan without implementing it.
argument-hint: "[question or proposed change]"
disable-model-invocation: true
disallowed-tools: Bash, Write, Edit, NotebookEdit, Agent, Task, TaskCreate, TaskUpdate, EnterWorktree, CronCreate, CronDelete
---

This turn is planning only, even when the example uses imperative verbs.
Read .software-factory/COORDINATOR.md. Use only Read, Glob and Grep on relevant non-sensitive project files.
Do not run commands, call connectors, delegate, write files, create tasks or contact external services.
If context is missing, mark the assumption or ask one focused question.
In the user’s language give the smallest outcome, acceptance examples including one failure, paths, risk,
verification, recovery and any decision needed. Stop there. A hypothetical answer never authorizes execution.

Planning topic:
$ARGUMENTS
