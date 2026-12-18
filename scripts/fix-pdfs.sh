#!/usr/bin/env bash
set -Eeuo pipefail

# Normalize PDFs under public/ without touching source files unless --apply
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

# Dry runs must be genuinely read-only: do not create the manifest.
if (( APPLY )); then
  touch "$MANIFEST"
fi

work_dirs=()
cleanup() {
  for dir in "${work_dirs[@]}"; do
    if [[ -n "$dir" && -d "$dir" ]]; then
      rm -rf -- "$dir"
    fi
  done
  return 0
}
trap cleanup EXIT

processed=0
skipped=0
failed=0

while IFS= read -r -d '' pdf; do
  rel="${pdf#"$ROOT"/}"
  current_hash="$(sha256sum -- "$pdf" | awk '{print $1}')"
  known_hash=""
  if [[ -f "$MANIFEST" ]]; then
    known_hash="$(awk -F '\t' -v path="$rel" '$2 == path { value=$1 } END { print value }' "$MANIFEST")"
  fi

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

  # Use a private temporary directory beside the source PDF. Ghostscript and
  # qpdf must create their output files themselves; pre-creating an empty
  # output file with mktemp causes Ghostscript to fail opening its device.
  work_dir="$(mktemp -d "${pdf}.work.XXXXXX")"
  work_dirs+=("$work_dir")
  gs_tmp="$work_dir/normalized.pdf"
  qpdf_tmp="$work_dir/linearized.pdf"

  # Record the source page count first. Ghostscript can silently drop pages
  # from some PDFs with unusual page trees, so never accept a rewritten file
  # unless the count is identical.
  source_pages_status=0
  source_pages="$(qpdf --show-npages "$pdf" 2>/dev/null)" || source_pages_status=$?
  if [[ ! "$source_pages" =~ ^[0-9]+$ ]] ||
     (( source_pages_status == 2 || source_pages_status > 3 )); then
    echo "FAIL (could not safely determine source page count): $rel" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  # Default to qpdf-only linearization, which preserves the source page tree.
  # Use Ghostscript's rewritten output only when it retains every page.
  qpdf_input="$pdf"
  gs_status=0
  if gs -q -dSAFER -dBATCH -dNOPAUSE \
      -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 \
      -dPDFSETTINGS=/prepress -dEmbedAllFonts=true -dSubsetFonts=true \
      -dCompressFonts=true -sOutputFile="$gs_tmp" "$pdf"; then
    if [[ -s "$gs_tmp" ]] && [[ "$(head -c 5 "$gs_tmp")" == "%PDF-" ]]; then
      gs_pages_status=0
      gs_pages="$(qpdf --show-npages "$gs_tmp" 2>/dev/null)" || gs_pages_status=$?
      if [[ "$gs_pages" =~ ^[0-9]+$ ]] &&
         (( gs_pages_status == 0 || gs_pages_status == 3 )) &&
         [[ "$gs_pages" == "$source_pages" ]]; then
        qpdf_input="$gs_tmp"
      else
        echo "WARN (Ghostscript changed page count; preserving source and using qpdf-only): $rel (source=$source_pages, ghostscript=${gs_pages:-unknown})" >&2
      fi
    else
      echo "WARN (Ghostscript output was invalid; preserving source and using qpdf-only): $rel" >&2
    fi
  else
    echo "WARN (Ghostscript failed; preserving source and using qpdf-only): $rel" >&2
  fi

  if ! qpdf --linearize "$qpdf_input" "$qpdf_tmp"; then
    echo "FAIL (qpdf linearization): $rel" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  output_pages_status=0
  output_pages="$(qpdf --show-npages "$qpdf_tmp" 2>/dev/null)" || output_pages_status=$?
  if [[ ! "$output_pages" =~ ^[0-9]+$ ]] ||
     (( output_pages_status == 2 || output_pages_status > 3 )) ||
     [[ "$output_pages" != "$source_pages" ]]; then
    echo "FAIL (qpdf output changed page count): $rel (source=$source_pages, output=${output_pages:-unknown})" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  qpdf_check_status=0
  qpdf_check_output="$(qpdf --check "$qpdf_tmp" 2>&1)" || qpdf_check_status=$?
  linearization_status=0
  linearization_output="$(qpdf --show-linearization "$qpdf_tmp" 2>&1)" || linearization_status=$?

  if [[ ! -s "$qpdf_tmp" ]] || [[ "$(head -c 5 "$qpdf_tmp")" != "%PDF-" ]]; then
    echo "FAIL (output has no valid PDF signature): $rel" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  # qpdf uses exit status 3 for warnings (not errors). Preserve those
  # diagnostics but accept the document; status 2 indicates actual errors.
  if (( qpdf_check_status == 2 || qpdf_check_status > 3 )); then
    echo "FAIL (qpdf structural check, exit $qpdf_check_status): $rel" >&2
    printf '%s\\n' "$qpdf_check_output" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  if (( linearization_status != 0 )) ||
     grep -Eqi 'not linearized|no linearization data' <<< "$linearization_output"; then
    echo "FAIL (qpdf linearization check, exit $linearization_status): $rel" >&2
    printf '%s\\n' "$linearization_output" >&2
    ((failed+=1))
    rm -rf -- "$work_dir"
    continue
  fi

  if (( qpdf_check_status == 3 )); then
    echo "WARN (qpdf reported recoverable structural warnings): $rel" >&2
    printf '%s\\n' "$qpdf_check_output" >&2
  fi

  chmod --reference="$pdf" "$qpdf_tmp"
  # Atomic replacement: do not replace the source until all checks pass.
  mv -f -- "$qpdf_tmp" "$pdf"
  rm -rf -- "$work_dir"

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
