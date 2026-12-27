#!/bin/bash
set -ef
: "${PORTFOLIO_URL:?Provide preview URL ending in /}"
out=${1:?Provide report directory outside site-output}
mkdir -p "$out"
# Include non-indexed topic filters and the custom error page.
paths=$(find site-output -name '*.html' ! -name share-preview.html | sort | sed 's|^site-output||;s|/index.html$|/|')
failed=0
paths="/home/?architecture=snapcart#work $paths"
for path in $paths; do
  name=$(echo "$path" | sed 's|^/||;s|/$||;s|/|-|g')
  if [[ "$path" = *architecture* ]]; then name=architecture; fi
  runs=1
  case "$path" in /|/home/|/experience/|/life/) runs=3;; esac
  case "$path" in /home/?architecture*|/lab/*/) runs=3;; esac
  for mode in mobile desktop; do
    preset=()
    if [ "$mode" = desktop ]; then preset=(--preset=desktop); fi
    for i in $(seq 1 "$runs"); do
      file="$out/${name:-landing}-$mode-$i.json"
      lighthouse "${PORTFOLIO_URL%/}$path" "${preset[@]}" --chrome-flags="--headless=new --enable-unsafe-swiftshader" --only-categories=performance,accessibility --output=json --output-path="$file" --quiet || { echo "Check $file" >&2; failed=1; }
      echo "$file"
    done
  done
done
exit "$failed"
