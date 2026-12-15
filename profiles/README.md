# Profiles

A profile tells the factory how one stack and cloud provide the eight capabilities of the profile contract in [SF-0006](../docs/adr/starter/SF-0006-core-contract-profile.md). [`contract.schema.json`](contract.schema.json) defines the manifest. The starter test suite validates every `profiles/*/profile.json` against it.

| Profile | Status | Stack |
|---|---|---|
| [`gcp-rust-ts`](gcp-rust-ts/profile.json) | proposed | Cloud Run, Cloud SQL, Rust API, SvelteKit web ([SF-0009](../docs/adr/starter/SF-0009-reference-profile-stack.md)) |

A capability moves from `planned` to `implemented` when its code exists. It moves to `verified` only after its evidence has been observed, for example a game day for `rollback`. Rollback must work without a model and without GitHub.
