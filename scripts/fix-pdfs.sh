#!/usr/bin/env bash
set -Eeuo pipefail

# Normalize PDFs under public/ without touching the source files unless --apply
# is explicitly supplied. CI runs --apply on an isolated branch and opens a PR.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PUBLIC_DIR="${ROOT}/public"
MANIFEST="${PDF_MANIFEST:-${ROOT}/.pdf-normalization-manifest}"
APPLY=0

usage() {
  cat <<'USAGE'
Usage: scripts/fix-pdfs.sh [--dry-run | --apply]

  --dry-run  Report PDFs that would be normalized (default).
  --apply    Normalize PDFs in place, only after both tools validate the
             temporary output. Original files remain untouched on failure.

Environment:
  PDF_MANIFEST  Override the tracking manifest path.
USAGE
}

case "${1:---dry-run}" in
  --dry-run) APPLY=0 ;;
  --apply) APPLY=1 ;;
  -h|--help) usage; exit 0 ;;
  *) usage >&2; exit 2 ;;
esac

for tool in gs qpdf sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || {
    echo "ERROR: required command '$tool' was not found." >&2
    exit 127
  }
done

[[ -d "$PUBLIC_DIR" ]] || {
  echo "ERROR: public/ directory not found at $PUBLIC_DIR" >&2
  exit 1
}

touch "$MANIFEST"
tmp_files=()
cleanup() {
  for file in "${tmp_files[@]:-}"; do
    [[ -n "$file" && -e "$file" ]] && rm -f -- "$file"
  done
}
trap cleanup EXIT

processed=0
skipped=0
failed=0

while IFS= read -r -d '' pdf; do
  rel="${pdf#"$ROOT"/}"
  current_hash="$(sha256sum -- "$pdf" | awk '{print $1}')"
  known_hash="$(awk -F '\t' -v path="$rel" '$2 == path { value=$1 } END { print value }' "$MANIFEST")"

  if [[ -n "$known_hash" && "$known_hash" == "$current_hash" ]]; then
    echo "SKIP (unchanged): $rel"
    ((skipped+=1))
    continue
  fi

  if (( APPLY == 0 )); then
    echo "WOULD NORMALIZE: $rel"
    ((processed+=1))
    continue
  fi

  echo "NORMALIZING: $rel"
  if [[ "$(head -c 5 "$pdf")" != "%PDF-" ]]; then
    echo "FAIL (source does not begin with %PDF-): $rel" >&2
    ((failed+=1))
    continue
  fi

  gs_tmp="$(mktemp "${pdf}.gs.XXXXXX")"
  qpdf_tmp="$(mktemp "${pdf}.qpdf.XXXXXX")"
  tmp_files+=("$gs_tmp" "$qpdf_tmp")

  # Ghostscript rewrites the document structure while retaining vector text
  # and embedded fonts where possible. It does not repair broken ToUnicode maps.
  if ! gs -q -dSAFER -dBATCH -dNOPAUSE \
      -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 \
      -dPDFSETTINGS=/prepress -dEmbedAllFonts=true -dSubsetFonts=true \
      -dCompressFonts=true -sOutputFile="$gs_tmp" "$pdf"; then
    echo "FAIL (Ghostscript): $rel" >&2
    ((failed+=1))
    rm -f -- "$gs_tmp" "$qpdf_tmp"
    continue
  fi

  if [[ ! -s "$gs_tmp" ]] || [[ "$(head -c 5 "$gs_tmp")" != "%PDF-" ]]; then
    echo "FAIL (Ghostscript produced an invalid PDF header): $rel" >&2
    ((failed+=1))
    rm -f -- "$gs_tmp" "$qpdf_tmp"
    continue
  fi

  if ! qpdf --linearize "$gs_tmp" "$qpdf_tmp"; then
    echo "FAIL (qpdf linearization): $rel" >&2
    ((failed+=1))
    rm -f -- "$gs_tmp" "$qpdf_tmp"
    continue
  fi

  if [[ ! -s "$qpdf_tmp" ]] || [[ "$(head -c 5 "$qpdf_tmp")" != "%PDF-" ]] ||
     ! qpdf --check "$qpdf_tmp" >/dev/null 2>&1 ||
     ! qpdf --show-linearization "$qpdf_tmp" >/dev/null 2>&1; then
    echo "FAIL (output validation): $rel" >&2
    ((failed+=1))
    rm -f -- "$gs_tmp" "$qpdf_tmp"
    continue
  fi

  chmod --reference="$pdf" "$qpdf_tmp"
  # Atomic replacement: the source is not replaced until the temporary PDF
  # has passed signature, structural, and linearization checks.
  mv -f -- "$qpdf_tmp" "$pdf"
  rm -f -- "$gs_tmp"

  new_hash="$(sha256sum -- "$pdf" | awk '{print $1}')"
  manifest_tmp="$(mktemp "${MANIFEST}.XXXXXX")"
  awk -F '\t' -v path="$rel" '$2 != path' "$MANIFEST" > "$manifest_tmp"
  printf '%s\t%s\n' "$new_hash" "$rel" >> "$manifest_tmp"
  mv -f -- "$manifest_tmp" "$MANIFEST"

  echo "PASS: $rel"
  ((processed+=1))
done < <(find "$PUBLIC_DIR" -type f -iname '*.pdf' -print0)

echo
echo "PDF normalization summary: processed=$processed skipped=$skipped failed=$failed"
if (( APPLY == 0 )); then
  echo "Dry run only. Re-run with --apply to write validated replacements."
fi
(( failed == 0 ))
