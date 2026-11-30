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

## Local development against `fe-sdk-integration`

For testing SDK changes inside `fe-sdk-integration` without npm-publishing
every iteration, build the SDKs locally and pack them as tarballs into
`fe-sdk-integration/vendor/transak-sdks/`. The integration repo's
`pnpm.overrides` resolves `@transak/*` to those tarballs.

Real npm-link / yalc don't work well here because Metro (RN) doesn't follow
symlinks reliably and pnpm hoists across workspaces. Tarballs sidestep both.

### Workflow

Every time you change SDK source:

```bash
# In sdks
pnpm -r --filter "./packages/ui-components*" run build

cd packages/ui-components-core      && pnpm pack --pack-destination /path/to/fe-sdk-integration/vendor/transak-sdks/
cd ../ui-components             && pnpm pack --pack-destination /path/to/fe-sdk-integration/vendor/transak-sdks/
cd ../ui-components-react       && pnpm pack --pack-destination /path/to/fe-sdk-integration/vendor/transak-sdks/
cd ../ui-components-rn          && pnpm pack --pack-destination /path/to/fe-sdk-integration/vendor/transak-sdks/
```

Then in `fe-sdk-integration`:

```bash
# Filenames + versions are unchanged, so pnpm thinks the install is already
# satisfied. Wipe + reinstall to pick up the new tarball contents.
rm -rf node_modules apps/react-web/node_modules apps/react-native/node_modules
pnpm store prune
pnpm install

# Vite: if dev server is running, restart it with --force so the deps
# pre-bundle is rebuilt.
pnpm --filter react-web dev -- --force

# Metro: --clear so its module cache is wiped.
pnpm --filter react-native-app start -- --clear
```

To make the install work without the wipe, bump each SDK's version before
packing — pnpm's content-addressed store will treat it as a new artifact.

## Real npm publish (production)

Use the normal `pnpm publish` flow: the `publishConfig` block in each SDK's
`package.json` swaps source entries for `dist/` entries and routes to
`@transak:registry=https://registry.npmjs.org/` via `.npmrc`.
