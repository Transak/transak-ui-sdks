#!/bin/sh

# Runs commit-message-validator on every non-merge commit between <base ref> and HEAD.

set -e

: "${1:?usage: check-commit-messages.sh <base ref>}"

message_file="$(git rev-parse --git-dir)/COMMIT_EDITMSG"
status=0

for sha in $(git rev-list --no-merges --reverse "$1..HEAD"); do
  git log -1 --format=%B "$sha" > "$message_file"
  subject=$(git log -1 --format='%h %s' "$sha")
  if pnpm exec commit-message-validator; then
    echo "valid: ${subject}"
  else
    echo "invalid: ${subject}"
    status=1
  fi
done

exit "$status"
