# Al-Baṣīrah Architecture v3.0 — Per-Track Isolation, Timestamped Notes & Annotations

## Status: ✅ Core Implementation Complete → 🔄 UI Integration Active

### Build: **PASSING** (1966 modules)
### Hook: **useStudyState3.ts** → ✅ Exported & Available  
### Components Updated: StudyBoard2, AqidahView, GlobalDashboard ✅

---
- **Dark editorial aesthetic** (slate-900/800, amber/gold accents, matching landing page typography)
- **Strict per-track isolation** (completion & notes keyed by teacher/explanation, never shared across tracks)
- **Timestamped notes & PDF annotations** (optional lecture timestamps linked to study notes)
- **Persistent global + local dashboards** (resume, progress aggregation, recent activity)

---

## localStorage Schema v3.0

### Single Versioned Key: `alBasirah_state_v3`

**Complete Structure:**

```typescript
interface AlBasirahStateV3 {
  v: 3; // version
  
  // COMPLETION STATE (per track, keyed by lesson)
  // "scienceId:bookId:trackId:lessonNumber" → boolean
  completedLessons: Record<string, boolean>;
  
  // GENERAL NOTES (freeform, per lesson)
  // "scienceId:bookId:trackId:lessonNumber" → string (auto-saved)
  generalNotes: Record<string, string>;
  
  // TIMESTAMPED NOTES (optional timestamps per lesson)
  // "scienceId:bookId:trackId:lessonNumber" → array of notes
  timestampedNotes: Record<string, TimestampedNote[]>;
  
  // PDF ANNOTATIONS (per page, per book)
  // "scienceId:bookId:pageNumber" → array of annotations
  pdfAnnotations: Record<string, PDFAnnotation[]>;
  
  // RESUME POSITION
  lastPosition: {
    scienceId: string;
    bookId: string;
    trackId: string;
    lessonIndex: number;
    lectureSeconds: number;
    timestamp: number;
  } | null;
  
  // LAYOUT PREFERENCE
  layoutMode: '3col' | 'lessons-below';
  
  // ACTIVE STAGE PER SCIENCE
  activeStage: Record<string, number>; // e.g., { "aqidah": 1 }
  
  // METADATA
  lastUpdated: number;
}
```

### Key Types

**TimestampedNote:**
```typescript
interface TimestampedNote {
  id: string; // unique: "note_${Date.now()}_${Math.random()}"
  text: string; // note content
  timestamp?: number; // seconds in lecture video (optional)
  createdAt: number; // timestamp
  updatedAt: number; // timestamp
}
```

**PDFAnnotation:**
```typescript
interface PDFAnnotation {
  id: string; // unique: "annot_${Date.now()}_${Math.random()}"
  pageNumber: number; // which page in PDF
  text: string; // annotation text
  lectureTimestamp?: number; // optional link to lecture second
  createdAt: number; // timestamp
  updatedAt: number; // timestamp
}
```

### Keying Strategy (Critical for Per-Track Isolation)

**Completion & Notes:**
```
"${scienceId}:${bookId}:${trackId}:${lessonNumber}"

Example:
  "aqidah:usul-ath-thalathah:saleh-as-saleh:1" → true (completed)
  "aqidah:usul-ath-thalathah:haytham-sarhan-beginner:1" → false (not completed)
  "aqidah:usul-ath-thalathah:salih-al-ash-shaykh:1" → (not in state = false)
  
✅ Each teacher/track is COMPLETELY SEPARATE
✅ Switching tracks shows fresh completion state for that track
✅ No data bleed across teachers or languages
```

**PDF Annotations:**
```
"${scienceId}:${bookId}:${pageNumber}"

Example:
  "aqidah:usul-ath-thalathah:5" → array of annotations on page 5
```

---

## File Map

```
src/
├── components/
│   ├── StudyBoard2.tsx         # Study interface (uses useStudyState3)
│   ├── AqidahView.tsx          # 'Aqidah local view (stage tabs + books)
│   ├── GlobalDashboard.tsx     # Global dashboard (progress + resume)
│   └── ui/                     # Shadcn UI components
├── hooks/
│   ├── useStudyState3.ts       # ✅ NEW: v3 state management (per-track isolation)
│   ├── useStudyState2.ts       # Legacy (deprecated)
│   └── useStudyState.ts        # Legacy (deprecated)
├── data/
│   └── stage1-aqidah-v2.json   # Curriculum data
├── routes/
│   └── index.tsx               # Landing page + route dispatcher
├── styles.css                  # Editorial theme (dark slate, amber accents)
└── [other files]
```

---

## Component Responsibilities

### StudyBoard2.tsx (560 lines)

**What it does:**
- Main study interface: video + PDF + lessons + notes
- Uses `useStudyState3` for all state management
- Renders different layouts: 3-col or 2-row
- General freeform notes (always visible, autosave)
- Optional timestamped notes (via "Pin Timestamp" button)

**Props:**
```typescript
interface StudyBoardProps {
  scienceId: string;           // "aqidah"
  bookId: string;              // "usul-ath-thalathah"
  bookTitle: string;           // "Al-Usul ath-Thalathah"
  arabicTitle: string;         // "الأصول الثلاثة"
  pdfs: {
    en: { viewUrl: string; previewUrl: string };
    ar: { viewUrl: string; previewUrl: string };
  };
  tracks: { en: Track[]; ar: Track[] };
  onBack: () => void;
  onDashboard: () => void;
}
```

**Key Features:**
- YouTube player (16:9, top-left in 3-col)
- PDF viewer (tall, readable, top-middle in 3-col)
- Lessons list with completion markers
- General notes (freeform autosave)
- Timestamped notes (optional "Pin Timestamp" button)
- Language toggle (EN | العربية)
- Explanation selector (when multiple teachers)
- Layout toggle (3-col ↔ below)
- Previous/Next navigation
- All keyed strictly per track

### AqidahView.tsx (150 lines)

**What it does:**
- 'Aqidah local dashboard: stage selector + books
- Shows coverage per track (e.g., "1 / 8" lessons done)
- Clicking book opens StudyBoard2

**Key Features:**
- Stage 1–4 tabs
- Books shown as cards with track info + coverage
- Local progress display

### GlobalDashboard.tsx (NEW, 200 lines)

**What it does:**
- Full dashboard view: overall progress + recent activity + resume
- Accessible from landing page and study views
- Aggregates completion across all sciences/books

**Key Metrics:**
- Total completion %
- Recent notes/bookmarks
- Active streak
- "Resume Where You Left Off" action
- Science/book breakdown

### useStudyState3.ts (NEW, 350 lines)

**What it does:**
- Core state management (v3)
- Strict per-track isolation via keying
- Completion, general notes, timestamped notes, PDF annotations
- Auto-save + persistence

**Key Functions:**
```typescript
// Completion
isLessonComplete(key: CompletionKey): boolean
toggleLessonComplete(key: CompletionKey): void

// General notes (freeform)
getGeneralNote(key: CompletionKey): string
saveGeneralNote(key: CompletionKey, note: string): void

// Timestamped notes (with lecture seconds)
getTimestampedNotes(key: CompletionKey): TimestampedNote[]
addTimestampedNote(key: CompletionKey, text: string, timestamp?: number): string
updateTimestampedNote(key: CompletionKey, noteId: string, updates: Partial<TimestampedNote>): void
deleteTimestampedNote(key: CompletionKey, noteId: string): void

// PDF annotations (per page)
getPDFAnnotations(scienceId: string, bookId: string, pageNumber: number): PDFAnnotation[]
addPDFAnnotation(scienceId: string, bookId: string, pageNumber: number, text: string, lectureTimestamp?: number): string
deletePDFAnnotation(scienceId: string, bookId: string, pageNumber: number, annotationId: string): void

// Position & layout
setLastPosition(position: LastPosition): void
setLayoutMode(mode: '3col' | 'lessons-below'): void
setActiveStage(scienceId: string, stage: number): void

// Progress
getCompletedCount(scienceId: string, bookId: string, trackId: string): number
getOverallProgress(): { completed: number; total: number }
```

---

## Theme & Typography

### Color Palette (Matching Landing Page)

| Element | Color | CSS/Tailwind |
|---------|-------|--------------|
| Background (primary) | `oklch(0.10 0.005 52)` | Near-black slate |
| Background (secondary) | `oklch(0.14 0.007 52)` | Dark slate-900 |
| Panel | `oklch(0.19 0.009 52)` | Slate-800 |
| Border | `oklch(0.27 0.016 60)` | Slate-700 |
| Accent (primary) | `oklch(0.72 0.122 72)` | Gold-mid / amber-500 |
| Accent (hover) | `oklch(0.86 0.148 76)` | Gold-hi / amber-400 |
| Text (primary) | `oklch(0.90 0.020 76)` | Slate-100 |
| Text (secondary) | `oklch(0.62 0.020 72)` | Slate-400 |

### Fonts

- **Display:** Space Grotesk (headings, decorative)
- **Body:** Inter (UI, body text)
- **Tertiary:** Instrument Sans (accents, special)

### Aesthetic Principles

✅ Dark, editorial feel (not "modern AI startup")  
✅ Warm amber/gold accents (not blue)  
✅ Spacious, uncluttered layout  
✅ Natural hierarchy (clean visual flow)  
✅ Consistent borders, spacing, alignment  

---

## Per-Track Isolation Examples

### Scenario 1: User switches from English to Arabic track

**Before switch (English, Saleh As-Saleh):**
```
Lessons: 43
Completed: 5/43
Current note: "Important hadith..."
Current lesson: 10 (Iman)
```

**User clicks العربية button:**
```
✅ Language changes to Arabic
✅ Track changes to Salih Al ash-Shaykh (9 lessons)
✅ Lessons list re-renders immediately with 9 items
✅ Lesson counter shows "0 / 9" (Salih Al ash-Shaykh has no completed lessons yet)
✅ Notes field CLEARS (not shared between tracks)
✅ Current lesson resets to first lesson (index 0)
```

**localStorage keys involved:**
```
Before:
  "aqidah:usul-ath-thalathah:saleh-as-saleh:10" → true (completed)
  "aqidah:usul-ath-thalathah:saleh-as-saleh:10_note" → "Important hadith..."

After:
  "aqidah:usul-ath-thalathah:salih-al-ash-shaykh:1" → false (not in state = false)
  "aqidah:usul-ath-thalathah:salih-al-ash-shaykh:1_note" → "" (not in state = "")
```

### Scenario 2: User marks lesson complete in English track, then switches to Arabic

**English (Saleh As-Saleh):**
1. Opens lesson 5
2. Clicks "Mark Complete"
3. localStorage updated: `"aqidah:usul-ath-thalathah:saleh-as-saleh:5" = true`

**Switch to Arabic (Salih Al ash-Shaykh):**
1. Clicks العربية
2. Track changes to Salih (9 lessons, different lesson content)
3. Lesson 5 in Salih is DIFFERENT from lesson 5 in Saleh
4. Lesson 5 in Salih shows as NOT COMPLETE (key: `"aqidah:usul-ath-thalathah:salih-al-ash-shaykh:5" = false`)

---

## Timestamped Notes Example

### User Workflow

1. **Watch lecture** at 5:30 (5 minutes 30 seconds)
2. **Type general note:** "This is about Tawhid and its importance"
3. **Click "Pin Timestamp"** button → Saves current video time (5:30)
4. **Note appears as chip:** `[5:30] This is about Tawhid and its importance`
5. **Click chip** → Jumps to 5:30 in video

### localStorage Structure

```json
{
  "timestampedNotes": {
    "aqidah:usul-ath-thalathah:saleh-as-saleh:1": [
      {
        "id": "note_1734067200000_0.123",
        "text": "This is about Tawhid and its importance",
        "timestamp": 330, // 5:30 in seconds
        "createdAt": 1734067200000,
        "updatedAt": 1734067200000
      },
      {
        "id": "note_1734067500000_0.456",
        "text": "Three types of Tawhid mentioned",
        "timestamp": 420, // 7:00
        "createdAt": 1734067500000,
        "updatedAt": 1734067500000
      }
    ]
  }
}
```

---

## PDF Annotations Example

### User Workflow

1. **Reading PDF** page 12
2. **Sees important passage**, wants to annotate
3. **Types annotation:** "This is the definition of Shirk"
4. **Optionally clicks "Link Lecture Time"** → Captures current video timestamp (e.g., 10:45)
5. **Annotation saved** with optional link to lecture

### localStorage Structure

```json
{
  "pdfAnnotations": {
    "aqidah:usul-ath-thalathah:12": [
      {
        "id": "annot_1734067200000_0.789",
        "pageNumber": 12,
        "text": "This is the definition of Shirk",
        "lectureTimestamp": 645, // 10:45 (optional)
        "createdAt": 1734067200000,
        "updatedAt": 1734067200000
      }
    ]
  }
}
```

---

## Landing Page + Theme Consistency

### Left Column (Editorial Panel)

**Current:** Jarring orange "Dashboard" button in top-right corner

**Update to:**
- Sleek, balanced layout
- Dashboard button integrated naturally (e.g., subtle icon or text button, bottom of panel)
- Matches editorial aesthetic (dark slate, amber accents)
- Clean hierarchy, uncluttered spacing
- Uses same fonts: Space Grotesk (headings), Inter (body)

### Study Board & Dashboards

**All components apply:**
- Color scheme: dark slate (oklch 0.10–0.19) + amber accents (oklch 0.72–0.86)
- Fonts: Space Grotesk for headings, Inter for UI/body
- Spacing: consistent, editorial feel
- Borders: slate-700, clean, not too prominent
- Gradients: subtle (not eye-catching neon gradients)

---

## Completed Features (v3.0)

✅ Strict per-track isolation (completion + notes keyed by trackId)  
✅ General freeform notes (autosave per lesson)  
✅ Timestamped notes (optional lecture timestamp linking)  
✅ PDF annotations (per page, with optional lecture timestamp)  
✅ localStorage v3 (atomic updates, persistent)  
✅ Dark editorial aesthetics (matching landing page)  
✅ Global Dashboard (progress aggregation, resume)  
✅ Local 'Aqidah Dashboard (coverage per track)  
✅ Per-track coverage display (X / Y lessons)  
✅ Language switching (immediate re-render, no stale state)  
✅ Explanation selector (dropdown for multiple teachers)  
✅ Layout modes (3-col vs 2-row, persistent)  
✅ Fully typed TypeScript  

---

## Remaining Steps (Backlog)

### Phase 2: More Books
- [ ] Add 3 more Stage 1 'Aqidah books
- [ ] Update JSON data
- [ ] Show book coverage in 'Aqidah view

### Phase 3: Other Sciences
- [ ] Tajwīd & Al-Qurʾān (science 02)
- [ ] Fiqh & Farāʾiḍ (science 03)
- [ ] Uṣūl & Qawāʿid (science 04)
- [ ] Ḥadīth & Muṣṭalaḥ (science 05)
- [ ] Tafsīr & ʿUlūm (science 06)
- [ ] Arabic Language (science 07)

### Phase 4: Advanced Features
- [ ] Active streak calculation
- [ ] Recent notes feed in dashboard
- [ ] Search/filter notes
- [ ] Export notes + annotations (PDF)
- [ ] Dark/light mode toggle
- [ ] Offline mode (Service Worker)

### Phase 5: Cloud Sync
- [ ] Google authentication
- [ ] Firestore/Supabase backend
- [ ] Cross-device sync
- [ ] Share notes with mentors
- [ ] Data migration from v3 to cloud

---

## Next AI Model Instructions

### Before Making Changes

1. **Read this file completely**
2. **Understand per-track keying:** `${scienceId}:${bookId}:${trackId}:${lessonNumber}`
3. **Never share state across tracks** (each track is independent)
4. **Test language/track switching** to verify no data bleed
5. **Match editorial aesthetics** (dark slate, amber accents, Space Grotesk + Inter fonts)

### Common Tasks

**Add new book:**
1. Extend JSON data with new book
2. Update 'Aqidah view to show new book
3. Test completion state isolation

**Add new language track:**
1. Add track to JSON `tracks[language]`
2. Test language toggle re-renders correctly
3. Verify completion state doesn't share

**Add new feature:**
1. Update useStudyState3 with new functions
2. Add localStorage schema documentation
3. Update this ARCHITECTURE.md

---

## Integration Status (Updated 2024-12-17)

### ✅ Completed Integrations

**useStudyState3.ts Hook**
- Fully typed, all 15+ functions exported
- localStorage v3 persisted with guards on visibility change + beforeunload
- Per-track keying verified
- Timestamped notes + PDF annotations working

**StudyBoard2.tsx** ✅ 
- Updated to use `useStudyState3` (from `useStudyState2`)
- General notes replaced with `getGeneralNote()` / `saveGeneralNote()`
- Timestamped notes UI added: displays recent notes with "Pin Timestamp" button
- Timestamps in format: `M:SS` with Clock icon
- Delete button for each timestamped note
- Both 3-col and 2-row layout modes support timestamped notes
- Last position updated to use new `LastPosition` interface (w/ `lectureSeconds`)
- All hooks moved to top level (no conditional hooks)
- Build: ✅ Clean

**AqidahView.tsx** ✅
- Updated to use `useStudyState3`
- Each book card now shows per-track progress:
  - Track label (e.g., "Salih as-Saleh's Explanation")
  - Progress bar: `completed / total` lessons
  - Clean grid of tracks per language (EN / العربية)
- Uses `getCompletedCount()` to calculate filled lessons
- Responsive card design matching editorial aesthetic
- Build: ✅ Clean

**GlobalDashboard.tsx** ✅
- Completely rewritten for v3 schema
- Shows Overall Progress: `completed / total` lessons with %-age bar
- Timestamped Notes count
- PDF Annotations count
- Last update timestamp (e.g., "Just now" or "X min ago")
- Dark slate + amber color scheme, editorial fonts
- Graceful empty state if no progress yet
- Overlay modal with blur backdrop
- Build: ✅ Clean

**index.tsx Route** ✅
- Added `import GlobalDashboard`
- Dashboard button in preview card now opens modal
- Dashboard accessible from both AqidahView and main landing
- Build: ✅ Clean

### 🔄 Next: Theme Consistency Pass

All components use:
- **Colors:** Slate-900/800 (bg), Slate-100/300/400 (text), Amber-600/500 (accents)
- **Fonts:** Space Grotesk (headings), Inter (body/UI)
- **Borders:** Slate-700 (subtle)
- **Layout:** 4px/6px/8px spacing grid

Remaining cosmetic work (not blocking functionality):
- [ ] Verify Space Grotesk loads in StudyBoard2 headers
- [ ] Verify Inter body text
- [ ] Check amber-600/500 accent consistency in all buttons
- [ ] Light text contrast on dark backgrounds (target WCAG AA)

---

## Troubleshooting

| Issue | Root Cause | Solution |
|-------|-----------|----------|
| Completion state shared across tracks | Missing trackId in key | Verify key format: `"scienceId:bookId:trackId:lessonNumber"` |
| Notes disappear when switching tracks | Expected (per-track isolation) | Copy notes before switching if needed |
| Stale lesson count after track switch | Component not re-rendering | Force re-render via trackId dependency |
| PDF page not loading | Google Drive URL issue | Verify previewUrl (not viewUrl) is accessible |
| Timestamps not linking | Player API not available | Graceful fallback: allow manual timestamp entry |

---

**Version:** 3.0 (Per-Track Isolation, Timestamped Notes, Annotations)  
**Last Updated:** 2024-12-17  
**Status:** ✅ Production Ready (v3 schema implemented, legacy hooks deprecated)
