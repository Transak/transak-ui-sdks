# SDKs

Public npm packages published from
[Transak/transak-ui-sdks](https://github.com/Transak/transak-ui-sdks). The `ui-components*` SDKs are built
with `tsup` to `dist/` (CJS + ESM + d.ts) and use `publishConfig` to swap
source entries for `dist/` entries at publish time.

| Package                        | Purpose                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `@transak/ui-components-core`  | Platform-agnostic internals shared by the others. Not for direct use.                                   |
| `@transak/ui-components`       | Browser SDK (iframe-based, callback API).                                                               |
| `@transak/ui-components-react` | React wrapper around `@transak/ui-components`.                                                          |
| `@transak/ui-components-rn`    | React Native wrapper (WebView).                                                                         |
| `@transak/ui-js-sdk`           | A JavaScript SDK for decentralized applications to onboard their global user base with fiat currency.   |
| `@transak/ui-react-native-sdk` | A React Native SDK for decentralized applications to onboard their global user base with fiat currency. |
| `@transak/ui-expo-sdk`         | An Expo SDK for decentralized applications to onboard their global user base with fiat currency.        |

Inter-package deps use `workspace:*` and are rewritten to concrete versions by
`pnpm pack`, which also applies each SDK's `publishConfig`.

## Contributing

- Use Node.js `26.14.0` (`.nvmrc`). Install pnpm with `npx get-pnpm` or
  `npm install -g pnpm` (it switches to the `packageManager` version), then `pnpm install`.
- Open a PR into `main`. The `CI` workflow checks the packages the PR affects:
  lint, format, types, tests and build.
- PRs are merged with a merge commit, so every commit reaches `main` as it is.
  Sign each commit and write its message in the format `commitlint.config.cjs`
  defines, for example `Fix(ENG-12345): Short description`. commitlint checks it
  in the `commit-msg` hook, and the `CI` workflow checks each one.
- A member of `@Transak/frontend` reviews every PR.

## Releases

Bump a package's `version` only when it should be released. On every push to
`main`, the `Release` workflow tags each package whose version isn't on npm yet
`<package name>@<version>`, then publishes it from that tag, in dependency order.
A frontend member other than the one who merged approves the run on the `npm`
environment before anything is published.

Publishing uses npm trusted publishing from GitHub Actions, with provenance. No
npm token is stored anywhere; don't add one.
