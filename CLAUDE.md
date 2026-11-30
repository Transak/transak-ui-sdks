# CLAUDE.md

## SDKs (`packages/ui-components*`)

- A thin transport with no state machine — only `isMounted`, which guards double mounts. Commands are never gated; while unmounted they are silent no-ops.
- MFE events pass through unchanged: error `code` is typed `string`, with no allowlist, fallback or rename. Errors always reach `onError` and never change state.
- Double-click prevention is the partner's job, not the SDK's.
