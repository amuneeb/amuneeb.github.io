#!/usr/bin/env bash
# Adds or removes the "sensitive-files" label to match the files a pull request changes.
# Needs GH_TOKEN, GH_REPO, and PR. Set DRY_RUN=1 to report without changing the label.
set -euo pipefail

label=sensitive-files
patterns=$(grep -vE '^[[:space:]]*(#|$)' .github/sensitive-paths.txt)

# Renamed files count under both their old and new names.
files=$(gh api --paginate "repos/$GH_REPO/pulls/$PR/files" --jq '.[] | .filename, (.previous_filename // empty)')
matches=$(grep -E -f <(printf '%s\n' "$patterns") <<<"$files" || true)

if [[ -n "$matches" ]]; then
  printf 'Sensitive files changed:\n%s\n' "$matches"
  [[ -n "${DRY_RUN:-}" ]] || gh pr edit "$PR" --add-label "$label"
else
  echo "No sensitive files changed."
  [[ -n "${DRY_RUN:-}" ]] || gh pr edit "$PR" --remove-label "$label"
fi
