# SDKs

Public npm packages published from `sdks`. The `ui-components*` SDKs are built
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
`pnpm publish`.

## Real npm publish (production)

Use the normal `pnpm publish` flow: the `publishConfig` block in each SDK's
`package.json` swaps source entries for `dist/` entries and routes to
`@transak:registry=https://registry.npmjs.org/` via `.npmrc`.
