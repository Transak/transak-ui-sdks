#!/bin/sh

# Tags the given folders under packages/ whose version is not on npm yet, in dependency order:
# pushes the git tag <name>@<version> on HEAD unless origin already has it. With --dry-run no tag
# is pushed.

set -e

filters=""
dry_run=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    --*) ;;
    *) filters="$filters --filter=./packages/$arg" ;;
  esac
done

for package_dir in $(pnpm -r --workspace-concurrency=1 $filters exec pwd); do
  name=$(node -p "require('${package_dir}/package.json').name")
  version=$(node -p "require('${package_dir}/package.json').version")
  if [ "$(npm view "${name}@${version}" version 2>/dev/null || true)" = "$version" ]; then
    echo "${name}@${version} is already on npm, skipping it"
    continue
  fi

  git_tag="refs/tags/${name}@${version}"
  if [ -n "$(git ls-remote --tags origin "$git_tag")" ]; then
    echo "${git_tag} is already on origin"
  elif [ "$dry_run" = true ]; then
    echo "Would push ${git_tag}"
  else
    echo "Pushing ${git_tag}"
    git push origin "HEAD:${git_tag}"
  fi
done
