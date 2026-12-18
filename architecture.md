# Al-Baṣīrah — Architecture

## Purpose

Al-Baṣīrah is a local-first study workspace for a structured curriculum in the classical Islamic sciences. One JSON catalogue drives the science library, stage and sub-science navigation, book dashboards, lesson Study Views, PDF reading and annotation, personal notes, progress, and global search.

The runtime architecture is intentionally simple: curriculum metadata and PDFs live in the repository, lectures are embedded from YouTube, and study state is persisted in the browser.

## Technology

- React 19, TypeScript, TanStack Start and TanStack Router
- Vite 8 and Tailwind CSS 4
- Lucide React
- YouTube IFrame Player API
- PDF.js for reading, page rendering, and text search
- pdf-lib for exporting annotated PDFs
- Browser local storage for progress, annotations, and personal notes

npm and `package-lock.json` are the package manager and canonical lockfile.

## Repository map

```text
public/pdfs/                     # PDF editions referenced by curriculum.json
src/
  components/
    GlobalDashboard.tsx          # Progress, notes, archive entry, and global search shortcut
    StudyArchive.tsx             # Science library, personal notes, metadata and PDF text search
    ScienceView.tsx              # Generic stage/sub-science/book catalogue for every science
    StudyBoard2.tsx              # Shared lecture Study View for every book
    study/
      LessonsPanel.tsx
      NotesPanel.tsx
      PDFAnnotationPanel.tsx
      PDFPageCanvas.tsx
      YouTubeLecturePlayer.tsx
  data/
    curriculum.json              # Single canonical curriculum data source
    curriculum.ts                # Curriculum types, lookups, and stable document IDs
  hooks/
    useStudyState3.ts            # Persistent study state and annotation migration
  routes/
    index.tsx                    # Landing library and app entry point
  utils/
    pdfExport.ts
    youtubePlayer.ts
docs/
  CURRICULUM_DATA_GUIDE.md       # JSON-only curriculum authoring instructions
```

## One data-driven curriculum

`src/data/curriculum.json` is the only curriculum file that needs to be edited when adding sciences, books, languages, teachers, lecture IDs, or PDF editions.

It currently contains seven sciences and 102 book records, including the existing staged reading lists. Each science may define `subSciences`; each book defines its stage, optional `subScienceId`, metadata, and optional language records. Each language may contain lecture tracks, a PDF, or both. Each track contains a teacher label and ordered lessons with YouTube video IDs.

The same `ScienceView` and `StudyBoard2` components render every science and book. No science-specific React component or route is required when adding curriculum data. New science entries automatically appear in the landing library and Study Archive. Books without lecture tracks remain catalogue entries; once tracks are added, their Study View is generated automatically. A PDF is optional and can be attached later.

See `docs/CURRICULUM_DATA_GUIDE.md` for the complete JSON shape and examples.

## Study workspace

`StudyBoard2` coordinates the selected book, language, teacher, lesson, YouTube player, lesson notes, and PDF reader. It provides:

- Lesson selection and completion tracking.
- Language and teacher switching.
- Playback status, timestamp navigation, and timestamped notes.
- General lesson notes.
- PDF page navigation, zoom, highlights, underlines, text annotations, resizing, and export.
- A usable lecture Study View even when a PDF has not yet been linked.

The same board is used by every book across every science.

## Study Archive and search

The dashboard's **My Study Archive** contains separate **PDF Library** and **Personal Notes** modes. Each science has a library entry and a personal-notes entry. The library supports science, sub-science, stage, and language filters and opens the shared Study View; the embedded reader is the same reader used during lecture study.

Personal notes support create, edit, delete, and optional science/book association. Lesson notes, timestamped notes, PDF annotations, and personal notes remain connected to the same local study data.

Global search is available from the dashboard and via Ctrl/⌘K. It searches science and book metadata, standalone personal notes, lesson notes, timestamped lecture notes, PDF annotations, and text extracted from registered PDF editions.

## Persistent state and annotation identity

`src/hooks/useStudyState3.ts` stores state under `alBasirah_state_v4` and migrates the previous v3 format. Progress and notes are keyed by science, book, track, and lesson.

PDF annotations use a stable key derived from science ID, book ID, language, and PDF asset URL. Existing filename-keyed annotations are copied to the stable key when the corresponding document is opened; legacy data is not deleted. Coordinates remain normalized to the page so marks stay aligned across zoom levels.

All study state and standalone personal notes are currently local to the browser. They do not sync across devices. Clearing browser storage removes local progress and notes, so retain browser data or export annotated PDFs when needed.

## Asset and performance policy

- Keep PDF files under `public/pdfs/` and reference them using public URLs beginning with `/pdfs/`.
- Do not bundle PDFs into JavaScript.
- Load documents only when needed; keep page rendering viewport-aware.
- Global PDF text search indexes registered documents on demand when a search term is entered.
- Prefer compressed source PDFs and avoid unnecessary rasterization or excessive image resolution.

## Development

Requirements: Node.js and npm.

```sh
npm ci
npm run dev
npm run build
npm test
```

## Maintenance rules

- Keep `curriculum.json` as the single canonical curriculum source.
- Add content through JSON; do not create science-specific view components.
- Keep book IDs stable after users begin saving progress and annotations.
- Preserve the v4 local-storage schema or provide an explicit migration when changing it.
- Update this document when core data structures or workflows change.
