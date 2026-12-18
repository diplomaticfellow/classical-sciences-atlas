# Al-Baṣīrah — Classical Sciences Atlas Architecture & Handoff

> **Canonical Reference:** This `ARCHITECTURE.md` is the authoritative guide for the current codebase. Any future AI or developer can read this file alone to understand the visual system, state schema, YouTube IFrame integration, `pdfjs-dist` canvas annotation layer, `pdf-lib` export pipeline, and remaining roadmap.

---

## 1. Project Overview & File Map

**Al-Baṣīrah** is a local-first, curriculum-based study platform for the classical Islamic sciences.

```
public/pdfs/                                # Local PDF assets served directly at /pdfs/<filename>.pdf
src/
├── styles.css                              # Global CSS variables, editorial palette, typography, 3D book stack
├── routes/
│   ├── __root.tsx                          # TanStack Router root shell & error boundaries
│   └── index.tsx                           # Landing page (3D stacked books, preview card, Dashboard & 'Aqidah entry, inline StudyView for sciences 02–07)
├── data/
│   ├── stage1-aqidah-v2.json               # Stage 1 'Aqidah dataset (Al-Uṣūl ath-Thalāthah: EN & AR tracks, lessons, local /pdfs/* paths)
│   └── curriculum.ts                       # Typed data accessors + getPdfFilename() helper
├── hooks/
│   └── useStudyState3.ts                   # Canonical localStorage state hook (alBasirah_state_v4 + automatic v3 migration)
├── utils/
│   ├── youtubePlayer.ts                    # YouTube IFrame Player API loader, registry, playback capture, seeking, timestamp parsing
│   └── pdfExport.ts                        # pdf-lib annotated PDF generator & cross-browser Blob downloader
└── components/
    ├── AqidahView.tsx                      # Local 'Aqidah science dashboard (4 stage tabs, book cards, track progress bars)
    ├── GlobalDashboard.tsx                 # Global study progress overlay (completion %, pinned notes, PDF marks, Resume)
    ├── StudyBoard2.tsx                     # Modular workspace orchestrator (3-col / lessons-below toggle, language & teacher switching)
    └── study/
        ├── YouTubeLecturePlayer.tsx        # YT.Player lifecycle wrapper + live time status + embed fallback
        ├── NotesPanel.tsx                  # Timestamped notes (live YT capture / manual fallback, edit/delete) + autosaved notes
        ├── PDFAnnotationPanel.tsx          # Scrollable pdfjs-dist viewer toolbar, IntersectionObserver page tracking, zoom, undo/clear, export
        ├── PDFPageCanvas.tsx               # Per-page <canvas> + page-locked pointer annotation overlay (highlight, underline, comment)
        └── LessonsPanel.tsx                # Track lesson list, progress bar, and completion toggle
```

---

## 2. Design Tokens & Editorial Typography

All views (Landing Page, `AqidahView`, `GlobalDashboard`, `StudyBoard2`, and `study/*` panels) enforce the mandatory editorial palette and typography defined in `src/styles.css`.

### Exact Color Palette

| Token | CSS Variable | Hex | Usage |
|-------|-------------|-----|-------|
| **Ground** | `--ground`, `--background` | `#0D0D0D` | Primary dark canvas, panel ground, input wells |
| **Crimson** | `--crimson`, `--accent` | `#710912` | Primary CTAs, active tabs/lessons, pinned timestamp chips, highlight/underline accent |
| **Espresso** | `--espresso`, `--border` | `#362822` | Borders, card dividers, secondary button fills, progress track backgrounds |
| **Parchment** | `--parchment`, `--foreground`, `--paper` | `#EFE5D2` | Primary ink on dark surfaces, reading-sheet background on light `.study-paper` |
| **Gold** | `--gold`, `--primary`, `--foil` | `#C28D39` | Editorial highlights, kickers, active borders, foil text, progress accents |

### Typography Rules

Defined in `:root` in `src/styles.css` and exposed via `.font-display`, `.font-body`, and `.font-arabic`:

- **Display / Headings (`--font-display`):** `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif`
- **Body / UI (`--font-body`):** `"Avenir Next", Avenir, "Segoe UI", sans-serif`
- **Arabic (`--font-arabic`):** `"Amiri", "Traditional Arabic", "Geeza Pro", "Iowan Old Style", Georgia, serif`

---

## 3. `localStorage` Schema (`alBasirah_state_v4`)

State is managed atomically by `useStudyState()` in `src/hooks/useStudyState3.ts` using functional updates.

- **Primary Key:** `alBasirah_state_v4` (automatically migrates `alBasirah_state_v3` on load if needed).

```typescript
interface AlBasirahStateV4 {
  v: 4;
  // Key: "${scienceId}:${bookId}:${trackId}:${lessonNumber}"
  completedLessons: Record<string, boolean>;
  generalNotes: Record<string, string>;
  timestampedNotes: Record<string, TimestampedNote[]>;

  // Key: PDF filename (e.g. "Thalāthah Al-Uṣūl Wa Adillatuhā The Three Fundamentals and Its Proofs.pdf")
  pdfAnnotations: Record<string, PDFAnnotation[]>;

  lastPosition: {
    scienceId: string;
    bookId: string;
    trackId: string;
    language?: 'en' | 'ar';
    lessonIndex: number;
    lectureSeconds: number;
    timestamp: number;
  } | null;
  layoutMode: '3col' | 'lessons-below';
  activeStage: Record<string, number>;
  lastUpdated: number;
}
```

### Normalized Per-Page PDF Annotation Schema

All coordinates are normalized `0..1` relative to each individual page's rendered width and height so zooming and scrolling remain pixel-locked to that page:

```typescript
type PDFAnnotation =
  | {
      id: string;
      page: number;
      type: 'highlight';
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      lessonNumber?: number;
      lectureSeconds?: number;
      lectureTimestampFormatted?: string;
      createdAt: number;
      updatedAt: number;
    }
  | {
      id: string;
      page: number;
      type: 'underline';
      color: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      lessonNumber?: number;
      lectureSeconds?: number;
      lectureTimestampFormatted?: string;
      createdAt: number;
      updatedAt: number;
    }
  | {
      id: string;
      page: number;
      type: 'text';
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      fontSize?: number;
      text: string;
      lessonNumber?: number;
      lectureSeconds?: number;
      lectureTimestampFormatted?: string;
      createdAt: number;
      updatedAt: number;
    };
```

---

## 4. Scrollable `pdfjs-dist` Canvas Renderer & `pdf-lib` Export

1. **Worker & SSR Configuration:**
   - `PDFAnnotationPanel.tsx` imports the Vite asset URL `pdfjs-dist/legacy/build/pdf.worker.min.mjs?url` and dynamically imports `pdfjs-dist/legacy/build/pdf.mjs` inside `useEffect` (`typeof window !== 'undefined'`). This keeps TanStack Start SSR safe, works 100% offline, and maintains compatibility on macOS Safari, iOS Safari, and Android Chrome.
2. **Per-Page Canvas + Locked Overlay (`PDFPageCanvas.tsx`):**
   - Each page renders inside a `position: relative` container (`data-page={pageNumber}`) holding a crisp DPR-scaled `<canvas>` and an identically sized `position: absolute; inset: 0` overlay.
   - `IntersectionObserver` on the scroll container updates `p. X / Total` automatically as the user scrolls and lazily renders off-screen canvases for large Arabic PDFs.
   - Pointer Events (`onPointerDown` / `onPointerMove` / `onPointerUp`) with `touch-action: none` in active drawing modes support mouse, trackpad, touch, and stylus; `READ` sets `pointer-events: none` on the overlay (keeping comment pins clickable).
3. **Export (`src/utils/pdfExport.ts`):**
   - `exportAnnotatedPdf()` fetches `/pdfs/<filename>.pdf`, loads it with `PDFDocument.load()` from `pdf-lib`, draws highlights (`page.drawRectangle` with darkened colors and stronger opacity), underlines (`page.drawLine`), and text boxes (page-positioned Parchment boxes rasterized with the site's Amiri font so Arabic remains visible in exports) with Y-axis flipped (`pdfY = pageHeight - normY * pageHeight`), and triggers download of `annotated-<filename>.pdf`.

---

## 5. YouTube IFrame Player API Integration

Implemented in `src/utils/youtubePlayer.ts` and `src/components/study/YouTubeLecturePlayer.tsx`:
- Uses an unmanaged child DOM node inside `hostRef` so `YT.Player` replacing its host `<div>` with an `<iframe>` never causes React `removeChild` errors when switching lessons, languages, or teachers.
- Supports real-time playback seconds capture (`capturePlaybackTime()`), predictable `seekToTime()`, cross-lesson jump from text-box lecture timestamps, and a manual `MM:SS` fallback when the YouTube API is unavailable.

---

## 6. Status: Completed vs. Remaining Next Steps

### Completed
- ✅ Mandatory `#0D0D0D` / `#710912` / `#362822` / `#EFE5D2` / `#C28D39` palette and editorial serif/body/`Amiri` Arabic typography.
- ✅ Real YouTube IFrame Player API integration (`YT.Player` capture, seek, teacher-switch stability, manual fallback).
- ✅ Local `/pdfs/<filename>.pdf` loading via `pdfjs-dist` (`legacy/build`) with scrollable pages, `IntersectionObserver` page indicator, zoom `-` / `+`, and `<` / `>` page navigation.
- ✅ Page-locked normalized pointer annotation tools (`READ`, `HIGHLIGHT`, `UNDERLINE`, `COMMENT`, color swatches, undo/clear) persisted in `localStorage` by PDF filename.
- ✅ Annotated PDF export via `pdf-lib` (`annotated-<filename>.pdf`).

### Remaining Next Steps
- **Curriculum Expansion:** Populate remaining Stage 1 'Aqidah books (*Al-Qawāʿid al-Arbaʿ*, *Kitāb at-Tawḥīd*, *Kashf ash-Shubuhāt*) and Stages 2–4 / Sciences 02–07 with local PDFs and video tracks.
- **Per-Track PDF Overrides:** Add optional `"pdf"` overrides on individual tracks in `stage1-aqidah-v2.json` if a teacher uses a distinct edition.
- **Export / Backup:** Add JSON export/import of `alBasirah_state_v4` for multi-device backup.
