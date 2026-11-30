#!/bin/sh

# Prints the folder of every public package under packages/ whose package.json version is not on
# npm yet. A package that was never published counts as bumped.

set -e

for manifest in packages/*/package.json; do
  set -- $(node -p "const p = require('./${manifest}'); [p.private === true, p.name, p.version].join(' ')")
  if [ "$1" = true ]; then
    continue
  fi

  is_published=$(node -e '
    const [name, version] = process.argv.slice(1);
    fetch(`https://registry.npmjs.org/${name.replace("/", "%2f")}`, {
      headers: { accept: "application/vnd.npm.install-v1+json" },
    }).then(async (response) => {
      if (response.status === 404) return console.log(false);
      if (!response.ok) throw new Error(`${name}: registry responded ${response.status}`);
      console.log(version in (await response.json()).versions);
    });
  ' "$2" "$3")

  if [ "$is_published" = false ]; then
    dir=$(dirname "$manifest")
    echo "${dir#packages/}"
  fi
done
