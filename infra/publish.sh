#!/bin/sh

# Publishes the given folders under packages/ in dependency order, a prerelease under its
# prerelease id as the dist-tag (next when that id is numeric), and prints <name>@<version> for
# each published package. Options such as --dry-run pass through to pnpm publish. The temporary
# .npmrc only references NPM_TOKEN.

set -e

options=""
filters=""
for arg in "$@"; do
  case "$arg" in
    --*) options="$options $arg" ;;
    *) filters="$filters --filter=./packages/$arg" ;;
  esac
done

if [ -z "$NPM_TOKEN" ]; then
  echo 'NPM_TOKEN is not set.' >&2
  exit 1
fi

npm_config_userconfig=$(mktemp)
export npm_config_userconfig
summary="pnpm-publish-summary.json"
trap 'rm -f "$npm_config_userconfig" "$summary"' EXIT
printf '%s\n' '//registry.npmjs.org/:_authToken=${NPM_TOKEN}' > "$npm_config_userconfig"

for package_dir in $(pnpm -r --workspace-concurrency=1 $filters exec pwd); do
  version=$(node -p "require('${package_dir}/package.json').version")
  case "$version" in
    *-*)
      tag=${version#*-}
      tag=${tag%%.*}
      case "$tag" in
        *[!0-9]*) ;;
        *) tag=next ;;
      esac
      ;;
    *) tag=latest ;;
  esac

  echo "Publishing ${package_dir#"$PWD"/}@${version} under the ${tag} dist-tag" >&2
  pnpm -r publish --filter="./${package_dir#"$PWD"/}" --tag "$tag" --no-git-checks --report-summary $options >&2
  node -e 'for (const p of require(process.argv[1]).publishedPackages) console.log(`${p.name}@${p.version}`);' "$PWD/$summary"
done
