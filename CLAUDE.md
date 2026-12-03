# CLAUDE.md

## Workflow

- PRs into `main` are merged with a merge commit: every commit lands on `main` as is, so each must be signed and pass commitlint (`commitlint.config.cjs`).
- Merging a version bump publishes it (`.github/workflows/release.yml`). Bump only when a release is intended.
- Publishing is npm trusted publishing (OIDC). Never add an npm token to the repo, its secrets or `.npmrc`.

## SDKs (`packages/ui-components*`)

- A thin transport with no state machine — only `isMounted`, which guards double mounts. Commands are never gated; while unmounted they are silent no-ops.
- MFE events pass through unchanged: error `code` is typed `string`, with no allowlist, fallback or rename. Errors always reach `onError` and never change state.
- Double-click prevention is the partner's job, not the SDK's.
