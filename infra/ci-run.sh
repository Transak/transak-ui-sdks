#!/bin/bash

# Runs a command in the CI image (infra/Dockerfile.ci) with the workspace mounted, as the Jenkins user.
# The pnpm store persists on the agent between builds.

set -e

image="sdks-ci:$(sha256sum infra/Dockerfile.ci | cut -c1-12)"
store_dir="/tmp/sdks-pnpm-store"

if ! docker image inspect "$image" >/dev/null 2>&1; then
  docker build --quiet --tag "$image" --file infra/Dockerfile.ci infra >/dev/null
fi

mkdir -p "$store_dir"

docker run \
  --rm \
  --user "$(id -u):$(id -g)" \
  --env HOME=/tmp \
  --env NPM_TOKEN \
  --env pnpm_config_store_dir=/pnpm-store \
  --volume "${store_dir}:/pnpm-store" \
  --volume "${PWD}:${PWD}" \
  --workdir "${PWD}" \
  "$image" \
  "$@"
