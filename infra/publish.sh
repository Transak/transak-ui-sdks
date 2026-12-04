#!/bin/sh

# Publishes the given folders under packages/ whose version is not on npm yet, in dependency order,
# a prerelease under its prerelease id as the dist-tag (next when that id is numeric). Each package
# is published from its git tag <name>@<version> on origin (pushed by infra/tag.sh), never from
# HEAD, and fails when that tag is missing: the tagged commit is checked out in a separate
# worktree, installed, built, packed with pnpm, which applies publishConfig and rewrites
# workspace:* dependencies, and published with npm through trusted publishing, with provenance.
# Options such as --dry-run pass through to npm publish.

set -e

options=""
filters=""
for arg in "$@"; do
  case "$arg" in
    --*) options="$options $arg" ;;
    *) filters="$filters --filter=./packages/$arg" ;;
  esac
done

root=$(pwd)
work_dir=$(mktemp -d)
source_dir="$work_dir/source"
pack_dir="$work_dir/pack"
mkdir "$pack_dir"
trap 'git -C "$root" worktree remove --force "$source_dir" 2>/dev/null || true; rm -rf "$work_dir"' EXIT

for package_dir in $(pnpm -r --workspace-concurrency=1 $filters exec pwd); do
  name=$(node -p "require('${package_dir}/package.json').name")
  version=$(node -p "require('${package_dir}/package.json').version")
  if [ "$(npm view "${name}@${version}" version 2>/dev/null || true)" = "$version" ]; then
    echo "${name}@${version} is already on npm, skipping it"
    continue
  fi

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

  git_tag="refs/tags/${name}@${version}"
  if [ -z "$(git ls-remote --tags origin "$git_tag")" ]; then
    echo "${git_tag} is missing on origin" >&2
    exit 1
  fi
  git fetch --quiet --depth=1 origin "$git_tag"
  commit=$(git rev-parse "FETCH_HEAD^{commit}")

  git worktree add --quiet --detach "$source_dir" "$commit"
  package_path=${package_dir#"$root"/}
  pnpm --dir "$source_dir" install --frozen-lockfile
  pnpm --dir "$source_dir" exec turbo run build --filter="./${package_path}"

  rm -f "$pack_dir"/*.tgz
  pnpm --dir "$source_dir/$package_path" pack --pack-destination "$pack_dir"
  tarball=$(ls "$pack_dir"/*.tgz)

  echo "Publishing ${name}@${version} from ${commit} under the ${tag} dist-tag"
  npm publish "$tarball" --provenance --access public --tag "$tag" $options
  git worktree remove --force "$source_dir"
done
