#!/bin/sh

# Prints the folder of every package under packages/ that the changes since <base ref> affect,
# including their dependents. Without a base ref, or when a change is outside packages/, every
# package is affected.

set -e

base=""
if [ -n "$1" ]; then
  base=$(git merge-base "$1" HEAD)
  if git diff --name-only "${base}...HEAD" | grep -qv '^packages/'; then
    base=""
  fi
fi

filter=""
if [ -n "$base" ]; then
  filter="--filter=...[${base}]"
fi

pnpm exec turbo ls ${filter} --output=json |
  node -e 'let s = ""; process.stdin.on("data", (d) => { s += d; }).on("end", () => { for (const p of JSON.parse(s).packages.items) console.log(p.path.replace(/^packages\//, "")); });'
