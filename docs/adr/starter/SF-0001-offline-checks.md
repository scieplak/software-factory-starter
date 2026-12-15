# SF-0001 — Isolate command checks before connecting development credentials

**Proposed · 2026-12-15 · Starter pilot · Owner for review: platform engineering**

## Context

A test in the old helper could read an ignored synthetic file and a marker in the invoking process. A worktree and a command allowlist alone do not control what the command can read. See the [worksheet review](../../research/starter/2026-12-15-platform-autonomy.md).

## Decision under evaluation

Run command checks only in a disposable, offline Linux container using a reviewed local image by digest. Copy a bounded list of regular source files, compare each with the observed worktree and expose that copy read-only. Exclude host environment, home, repository metadata, Docker socket and ambient credentials. Refuse missing isolation. Keep manual observations explicitly separate.

An environment allowlist alone would leave access to the working directory. Mounting the whole repository read-only would still expose private files. For hostile code or separate tenants, require an isolated disposable worker or VM around the whole session and a separate trusted launcher.

## Consequences and verification

The prototype supports small offline checks. The host still runs the assistant, helper, Git and Docker client. A user with Docker access or permission to edit the helper can bypass this workflow. The command runner trusts the approved image and selected contents. There is no assurance that arbitrary source files are secret-free.

Run the [negative and positive smoke test](../../../.software-factory/tests/sandbox-smoke.mjs) before adoption. Existing command profiles must add a sandbox definition and rerun checks. A failed migration keeps the task unverified.

Revisit before enabling egress, mounting caches, accepting uploads, sharing a worker or delegating access to a cloud identity.
