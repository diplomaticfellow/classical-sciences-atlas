# Al-Baṣīrah — Architecture

## Purpose

Al-Baṣīrah is a local-first study workspace for a structured curriculum in the classical Islamic sciences. It combines a curriculum catalogue, recorded lessons, personal notes, progress tracking, and study-document annotations in one responsive application.

The project is intentionally lightweight in its runtime architecture: curriculum data and documents are stored in the repository, lesson videos are embedded from YouTube, and personal study state is persisted in the browser.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite 8
- Tailwind CSS 4
- TanStack Query for the application-level query client
- Lucide React icons
- Local browser storage for study progress and notes
- YouTube IFrame Player API for recorded lectures
- `pdf-lib` for exporting annotated study documents

The repository uses npm as its package manager. `package-lock.json` is the canonical dependency lockfile.

## Repository map

```text
public/
  favicon.svg
  pdfs/                         # Curriculum books and study documents
src/
  components/
    AqidahView.tsx              # 'Aqidah stages and book catalogue
    GlobalDashboard.tsx         # Overall progress, saved notes, and resume view
    StudyBoard2.tsx             # Main lesson workspace and language/teacher switching
    study/
      LessonsPanel.tsx          # Lesson list and completion controls
      NotesPanel.tsx             # Timestamped and general notes
      PDFAnnotationPanel.tsx    # Document controls, annotations, and export
      PDFPageCanvas.tsx         # Page-level annotation interaction
      YouTubeLecturePlayer.tsx  # YouTube player lifecycle and playback status
  data/
    curriculum.ts               # Curriculum types, catalogue, and data helpers
    stage1-aqidah-v2.json       # Populated Stage 1 'Aqidah curriculum
  hooks/
    useStudyState3.ts           # Persistent study state and update operations
  lib/
    error-capture.ts            # Server-side error capture
    error-page.ts               # Shared server error response page
  routes/
    __root.tsx                  # Application shell and root route
    index.tsx                   # Landing page and primary application entry
  utils/
    pdfExport.ts                # Annotated document export
    youtubePlayer.ts            # YouTube API loading, seeking, and time formatting
  router.tsx                    # Router and per-request query client
  routeTree.gen.ts              # Generated TanStack route tree
  server.ts                     # Server entry and SSR error handling
  start.ts                      # TanStack Start middleware
  styles.css                    # Global design tokens and application styling
```

## Application structure

### Curriculum

The curriculum is modelled in `src/data/stage1-aqidah-v2.json`. Each science contains books; each book can provide English and Arabic study tracks; each track contains a teacher, lessons, and optionally a teacher-specific document.

`src/data/curriculum.ts` supplies the TypeScript interfaces, catalogue entries for sciences that are not yet populated, and helpers used by the views.

The populated curriculum currently includes Stage 1 'Aqidah and *Al-Uṣūl ath-Thalāthah*:

- English: Shaykh Haytham Sarhan's beginner series (8 lessons) and Dr. Ṣāliḥ as-Ṣāliḥ's detailed series (43 lessons).
- Arabic: Shaykh Ṣāliḥ Āl al-Shaykh's series (9 lessons), with the Arabic *Al-Uṣūl ath-Thalāthah* document assigned to the Arabic language track.

### Study workspace

`StudyBoard2` coordinates the selected book, language, teacher, lesson, lecture player, notes, and study document. The workspace includes:

- Lesson selection and completion tracking.
- Teacher and language switching, including track-specific document selection.
- YouTube playback, current playback time, and timestamp navigation.
- General lesson notes and timestamped notes.
- Document page navigation, zoom, highlights, underlines, and text annotations.
- Annotation selection, movement, resizing, text-size adjustment, deletion, and export.
- A dashboard for overall progress, saved notes, and resuming study.

The redundant full-width Previous / lesson-count / Next footer was removed. Lesson navigation remains in the Lessons panel.

The document annotation tools default to SELECT. Text annotations can be repositioned by dragging the box, resized from its resize handle, and adjusted with A− / A+ font-size controls. Annotation position, dimensions, text, and formatting are stored with the rest of the study state.

## Persistent state

`src/hooks/useStudyState3.ts` is the single source of truth for client-side study state. It stores data in browser local storage under `alBasirah_state_v4` and migrates the previous v3 format when needed.

The state includes:

- Completed lessons, keyed by science, book, track, and lesson.
- General notes, keyed by the current study context.
- Timestamped lecture notes.
- Document annotations, keyed by document filename.
- Last opened science, book, language, track, lesson, and playback position.
- Selected curriculum stage and workspace layout preference.

There is no application database requirement for the current study workflow. Clearing browser storage will remove locally stored progress and notes, so users should retain browser data.

## Design system

The visual language is a dark editorial reading room inspired by classical bookmaking.

| Role | Colour |
|---|---|
| Background | `#0D0D0D` |
| Crimson accent | `#710912` |
| Espresso borders | `#362822` |
| Parchment text | `#EFE5D2` |
| Antique gold | `#C28D39` |

Typography uses system serif and sans-serif stacks, with Amiri as the preferred Arabic typeface. Shared tokens and global styles live in `src/styles.css`.

## Performance and asset policy

- Keep curriculum metadata in small JSON/TypeScript files; do not bundle study PDFs into JavaScript.
- Store documents under `public/pdfs/` and reference them from curriculum data.
- Load study documents only when their study workspace is opened; avoid preloading every document from the landing page.
- Keep page rendering viewport-aware so long documents do not require every page to be rendered immediately.
- Prefer appropriately compressed source documents. Rasterized pages can improve compatibility with some Arabic documents, but unnecessarily high-resolution images can make a PDF very large and slow to download.
- Keep only interface primitives and hooks that are imported by the application; remove unused starter scaffolding. Build/validation scripts should only remain when they are part of an actively used workflow.
- Do not add image-heavy decorative assets or large libraries to the initial landing-page bundle without a measurable benefit.

## Development

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

Useful checks:

```sh
npm run lint
npm test
npm run build
```

## Repository cleanup

The unused generated component-library scaffold, its generator configuration, and helper files were removed after confirming that application code does not import them. The application uses its own components and styles directly.

## Maintenance rules

- Keep this file as the single canonical architecture document. Update it when the data model, application structure, or core user workflows change.
- Keep the curriculum data and document filenames in sync.
- Preserve the v4 local-storage schema or provide an explicit migration when changing it.
- Keep generated files such as `src/routeTree.gen.ts` under the control of their generator.
- Prefer small, focused dependencies and avoid committing temporary build output, local environment files, or duplicate documentation.
