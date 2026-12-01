#!/bin/sh

# Publishes the given folders under packages/ in dependency order, a prerelease under its
# prerelease id as the dist-tag (next when that id is numeric), and prints <name>@<version> for
# each published package. Each package is packed with pnpm, which applies publishConfig and
# rewrites workspace:* dependencies, then published with npm through trusted publishing, with
# provenance. Options such as --dry-run pass through to npm publish.

set -e

options=""
filters=""
for arg in "$@"; do
  case "$arg" in
    --*) options="$options $arg" ;;
    *) filters="$filters --filter=./packages/$arg" ;;
  esac
done

pack_dir=$(mktemp -d)
trap 'rm -rf "$pack_dir"' EXIT

for package_dir in $(pnpm -r --workspace-concurrency=1 $filters exec pwd); do
  name=$(node -p "require('${package_dir}/package.json').name")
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

  rm -f "$pack_dir"/*.tgz
  pnpm --dir "$package_dir" pack --pack-destination "$pack_dir" >&2
  tarball=$(ls "$pack_dir"/*.tgz)

  echo "Publishing ${name}@${version} under the ${tag} dist-tag" >&2
  npm publish "$tarball" --provenance --access public --tag "$tag" $options >&2
  echo "${name}@${version}"
done
