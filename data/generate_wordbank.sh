#!/bin/bash
set -euo pipefail

if [[ ! -x "${CORPUS_BIN:-}" || ! -f "${CORPUS_BIN:-}" ]]; then
    echo "Set CORPUS_BIN to the path of the corpus executable." >&2
    exit 1
fi

shopt -s nullglob
inputs=(ngrams/*.gz)
if (( ${#inputs[@]} == 0 )); then
    echo "No n-gram files found in ngrams/." >&2
    exit 1
fi

mkdir -p wordbank
for i in {4..9}; do
    file_name="wordbank/${i}_letter_words.txt"
    echo "Building $file_name"
    "$CORPUS_BIN" "$i" "${inputs[@]}" | tee "$file_name"
done
