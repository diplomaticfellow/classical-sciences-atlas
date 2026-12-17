# Al-Baṣīrah Architecture & Data Schema (v2.0 — Editorial Aesthetics)

## Project Overview

**Al-Baṣīrah** is a local-first, curriculum-based study platform for Islamic sciences with dark/warm editorial aesthetics (dark slate/charcoal, amber/gold accents). The current implementation focuses on Stage 1 'Aqidah (Creed) featuring *Al-Usul ath-Thalathah* with two English tracks (Beginner & Detailed) and one Arabic track.

**Core Principle:** Minimal external dependencies, fully local state management via versioned `localStorage`, persistent session tracking across full page reloads, dark slate panels (slate-900/800) with warm amber accents (amber-600/500).

---

## File Structure & Responsibilities

```
src/
├── components/
│   ├── StudyBoard2.tsx         # Main study interface (3-col or 2-row layouts)
│   ├── AqidahView.tsx          # 'Aqidah local view (stage tabs + books)
│   ├── GlobalDashboard.tsx     # Dashboard overlay (legacy)
│   ├── StudyBoard.tsx          # Legacy component (kept for reference)
│   ├── GlobalDashboard.tsx     # Legacy component (kept for reference)
│   └── ui/                     # Shadcn UI components (existing)
├── hooks/
│   ├── useStudyState2.ts       # Core state management (versioned storage)
│   └── useStudyState.ts        # Legacy hook (deprecated)
├── data/
│   ├── stage1-aqidah-v2.json   # Curriculum: 1 book, 3 tracks, 60 lessons
│   └── [future stages]
├── routes/
│   ├── index.tsx               # Landing page + route dispatcher
│   └── [future routes]
└── styles.css                  # Global styles
```

---

## localStorage Schema (v2.0)

### Single Versioned Key: `alBasirah_state_v1`

**Structure:**
```typescript
interface AlBasirahState {
  v: 1; // version (for future migrations)
  
  // Completion state: "scienceId:bookId:trackId:lessonNumber" → boolean
  completedLessons: Record<string, boolean>;
  
  // Personal notes: "scienceId:bookId:trackId:lessonNumber" → note text
  notes: Record<string, string>;
  
  // Last position: for resume functionality
  lastPosition: {
    scienceId: string;         // e.g., "aqidah"
    bookId: string;            // e.g., "usul-ath-thalathah"
    trackId: string;           // e.g., "saleh-as-saleh"
    lessonIndex: number;       // 0-indexed lesson position
    seconds: number;           // YouTube current time (if available)
    timestamp: number;         // when this position was saved
  } | null;
  
  // Layout preference
  layoutMode: '3col' | 'lessons-below';
  
  // Active stage per science
  activeStage: Record<string, number>; // e.g., { "aqidah": 1 }
  
  // Last update timestamp
  lastUpdated: number;
}
```

**Example Value:**
```json
{
  "v": 1,
  "completedLessons": {
    "aqidah:usul-ath-thalathah:saleh-as-saleh:1": true,
    "aqidah:usul-ath-thalathah:saleh-as-saleh:2": true,
    "aqidah:usul-ath-thalathah:saleh-as-saleh:5": false
  },
  "notes": {
    "aqidah:usul-ath-thalathah:saleh-as-saleh:1": "Key point about Tawhid",
    "aqidah:usul-ath-thalathah:saleh-as-saleh:5": "Review hadith of Jibril, pp. 12-15"
  },
  "lastPosition": {
    "scienceId": "aqidah",
    "bookId": "usul-ath-thalathah",
    "trackId": "saleh-as-saleh",
    "lessonIndex": 5,
    "seconds": 1234,
    "timestamp": 1704067200000
  },
  "layoutMode": "lessons-below",
  "activeStage": { "aqidah": 1 },
  "lastUpdated": 1704067200000
}
```

**Key Features:**
- ✅ Single key (never fragmented)
- ✅ Atomic updates (no partial state loss)
- ✅ Saved on every change + `visibilitychange` + `beforeunload`
- ✅ Restored on mount and after navigation
- ✅ Versioned for future migrations

---

## Component Responsibilities

### StudyBoard2.tsx

**What it does:**
- Main study interface for a book/track
- Two layout modes (toggle between them, persist preference)
- YouTube player (16:9 iframe embed)
- Google Drive PDF viewer (tall, comfortable reading height)
- Lesson navigator with completion markers
- Personal notes (always visible)
- Language switching (EN | العربية)

**Props:**
```typescript
interface StudyBoardProps {
  scienceId: string;           // e.g., "aqidah"
  bookId: string;              // e.g., "usul-ath-thalathah"
  bookTitle: string;           // e.g., "Al-Usul ath-Thalathah"
  arabicTitle: string;         // e.g., "الأصول الثلاثة"
  pdfs: {
    en: { viewUrl: string; previewUrl: string };
    ar: { viewUrl: string; previewUrl: string };
  };
  tracks: { en: Track[]; ar: Track[] };
  onBack: () => void;
  onDashboard: () => void;
}
```

**Layout Modes:**

1. **3-column (`layoutMode: '3col'`):**
   ```
   Left (1/3)         | Middle (1/3)    | Right (1/3)
   Video (16:9)       | PDF             | Lessons
   + Notes            | (75vh min)      | + Completion
   ```

2. **Lessons Below (`layoutMode: 'lessons-below'`):**
   ```
   Video (50% height) | PDF (50% height)
   -------------------------------------------
   Lessons (flex)     | Notes (flex)
   ```

**Styling (Dark Editorial Aesthetic):**
- Background: `bg-slate-900` / `bg-slate-950`
- Panels: `bg-slate-800` with `border-slate-700`
- Accents: `text-amber-400` / `bg-amber-600` / `hover:bg-amber-700`
- Text: `text-slate-100` / `text-slate-300` / `text-slate-400`

**Key Features:**
- YouTube player: 16:9 aspect ratio, YouTube embed with referrer policy
- PDF viewer: `min-height: 75vh` or flex to fill column, Google Drive preview iframe
- Language toggle: Switches PDF + lessons + notes cleared
- Explanation selector: Dropdown when multiple teachers available
- Lesson list: Scrollable, completion markers (✓ or lesson number)
- Notes: Always visible, autosave on input change
- Navigation: Previous/Next buttons, lesson counter, completion count

### AqidahView.tsx

**What it does:**
- 'Aqidah local view showing stage selector + books
- Stage tabs (1–4) with coming-soon placeholders
- Books shown as clickable cards
- Clicking book opens StudyBoard2

**Props:**
```typescript
interface AqidahViewProps {
  onBack: () => void;
  onDashboard: () => void;
}
```

**Behavior:**
- Shows Stage 1 books only
- Stages 2–4 show placeholder "Coming soon"
- Books display track/language info
- Clicking book opens StudyBoard2 with that book's data

### useStudyState2.ts Hook

**What it does:**
- Manages all study session state
- Provides autosave to versioned `localStorage`
- Atomic state updates
- Restore on mount + after navigation

**Exported Functions:**
```typescript
{
  state: AlBasirahState;
  isLoaded: boolean;
  isLessonComplete(key: CompletionKey): boolean;
  toggleLessonComplete(key: CompletionKey): void;
  getNote(key: CompletionKey): string;
  saveNote(key: CompletionKey, note: string): void;
  setLastPosition(position: LastPosition): void;
  setLayoutMode(mode: '3col' | 'lessons-below'): void;
  setActiveStage(scienceId: string, stage: number): void;
  getCompletedCount(scienceId, bookId, trackId): number;
}
```

**localStorage Lifecycle:**
1. **On Mount:** Read `alBasirah_state_v1`, set `isLoaded = true`
2. **On State Change:** Immediately save to localStorage (via `saveState` callback)
3. **On Visibility Change:** Persist current state (guard against tab suspension)
4. **On Page Unload:** Persist current state (guard against immediate close)
5. **On Return:** Restore from localStorage (never wiped on reload)

---

## Data Schema (`stage1-aqidah-v2.json`)

**Current Test Slice:**
- 1 Science: 'Aqidah (العَقِيدَة)
- 1 Book: Al-Usul ath-Thalathah (الأصول الثلاثة)
- 3 Tracks:
  - English (Beginner): 8 lessons
  - English (Detailed): 43 lessons
  - Arabic (Standard): 9 lessons
- PDFs: English + Arabic via Google Drive

**Structure:**
```json
{
  "sciences": [
    {
      "id": "aqidah",
      "title": "'Aqidah",
      "arabicTitle": "العَقِيدَة",
      "books": [
        {
          "id": "usul-ath-thalathah",
          "science": "aqidah",
          "stage": 1,
          "title": "Al-Usul ath-Thalathah",
          "arabicTitle": "الأصول الثلاثة",
          "subtitle": "The Three Fundamental Principles",
          "pdfs": {
            "en": {
              "viewUrl": "https://drive.google.com/file/d/1JKFCA7MCoAR5Bn58-vshfvGsSKYISmVB/view?usp=sharing",
              "previewUrl": "https://drive.google.com/file/d/1JKFCA7MCoAR5Bn58-vshfvGsSKYISmVB/preview"
            },
            "ar": {
              "viewUrl": "https://drive.google.com/file/d/1j1EmjDfAp3X5rFFPIiBJxf5_YB_k0z4h/view?usp=sharing",
              "previewUrl": "https://drive.google.com/file/d/1j1EmjDfAp3X5rFFPIiBJxf5_YB_k0z4h/preview"
            }
          },
          "tracks": {
            "en": [ ... ],
            "ar": [ ... ]
          }
        }
      ]
    }
  ]
}
```

---

## User Flow

1. **Landing Page**
   - 7 stacked spines visible
   - Click "Dashboard" button → Opens dashboard/metrics overlay
   - Click "Aqidah" spine → Opens AqidahView

2. **Aqidah View**
   - Stage selector tabs (1–4)
   - Stage 1 shows books list
   - Click book → Opens StudyBoard2 with that book's first track

3. **Study Board**
   - Video player (top-left or top in 2-row)
   - PDF viewer (top-middle or top-right in 3-col, top-right in 2-row)
   - Lessons list + Notes (right in 3-col, bottom in 2-row)
   - Language toggle switches PDF + lessons
   - Explanation selector switches teacher (if multiple)
   - Layout toggle switches between 3-col and 2-row (persists)
   - Mark Complete → toggles completion marker
   - Personal notes → autosave on input
   - Next/Previous → navigate lessons
   - Back → returns to AqidahView
   - Dashboard → opens dashboard overlay

4. **Data Persistence**
   - Every state change → Saved to `alBasirah_state_v1`
   - Page reload → Restores from localStorage
   - Switch languages → Notes cleared (new language = new context)
   - View switch → State persists (can resume later)

---

## Styling & Aesthetics

**Color Palette:**
- Primary BG: `slate-900` (#0f172a)
- Secondary BG: `slate-800` (#1e293b)
- Accent: `amber-600` (#d97706)
- Accent Hover: `amber-700` (#b45309)
- Text Primary: `slate-100` (#f1f5f9)
- Text Secondary: `slate-300` (#cbd5e1)
- Text Tertiary: `slate-400` (#94a3b8)
- Border: `slate-700` (#334155)

**Component Styling:**
- Panels: `rounded-lg border border-slate-700 bg-slate-800`
- Buttons (Primary): `bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600`
- Buttons (Secondary): `bg-slate-800 border border-slate-700 hover:border-amber-600`
- Input: `bg-slate-900 border border-slate-600 text-slate-100 focus:ring-2 focus:ring-amber-600`
- Links: `text-amber-400 hover:text-amber-300`

---

## Completed Features (v2.0)

✅ StudyBoard2 with 3-column layout (Video | PDF | Lessons)  
✅ Alternative 2-row layout (Video+PDF top, Lessons+Notes bottom)  
✅ YouTube player (16:9, embedded iframe)  
✅ Google Drive PDF viewer (tall, readable container)  
✅ Language toggle (EN | العربية)  
✅ Explanation selector (multiple teachers)  
✅ Lesson navigator with completion markers  
✅ Personal notes (always visible, autosave)  
✅ Layout toggle with localStorage persistence  
✅ AqidahView (stage tabs + books selector)  
✅ localStorage v1 with atomic state updates  
✅ State persist on visibility change + beforeunload  
✅ State restore on mount + after navigation  
✅ Dark/warm editorial aesthetics  
✅ Responsive design  
✅ Fully typed TypeScript  

---

## Remaining Steps (Backlog)

### Phase 2: More Books
- [ ] Add 3 more Stage 1 'Aqidah books:
  - Al-Qawāʿid al-Arbaʿ
  - Kitāb at-Tawḥīd
  - Kashf ash-Shubuhāt
- [ ] Update JSON data
- [ ] Add book selector in AqidahView

### Phase 3: Other Sciences
- [ ] Tajwīd & Al-Qurʾān (science 02)
- [ ] Fiqh & Farāʾiḍ (science 03)
- [ ] Uṣūl & Qawāʿid (science 04)
- [ ] Ḥadīth & Muṣṭalaḥ (science 05)
- [ ] Tafsīr & ʿUlūm (science 06)
- [ ] Arabic Language (science 07)
- [ ] Add science-specific views
- [ ] Update StudyView for non-video sciences

### Phase 4: Advanced Features
- [ ] Spaced repetition algorithm
- [ ] Export notes as PDF
- [ ] Search/filter lessons
- [ ] Dark mode toggle (already dark, add light mode)
- [ ] Offline mode (Service Worker)
- [ ] Active streak calculation
- [ ] Saved notes aggregation

### Phase 5: Cloud Sync
- [ ] Google authentication
- [ ] Firestore/Supabase backend
- [ ] Cross-device sync
- [ ] Share notes with mentors
- [ ] Data migration from v1 to cloud

---

## Technical Decisions

### Why localStorage?
- ✅ User owns their data (no tracking)
- ✅ Instant load/save (no latency)
- ✅ Works offline
- ✅ Privacy-first
- ✅ Can sync to cloud later (Phase 5)

### Why Single Versioned Key?
- ✅ Atomic updates (no partial state loss)
- ✅ Easier to migrate (increment version, write migration logic)
- ✅ Prevents key collisions
- ✅ Cleaner localStorage namespace

### Why Save on Visibility Change + Beforeunload?
- ✅ Guards against tab suspension (hidden tabs)
- ✅ Saves state before browser closes
- ✅ Prevents data loss in edge cases

### Why Dark Aesthetics?
- ✅ Warm amber accents reduce eye strain
- ✅ Editorial feel matches Islamic scholarship aesthetic
- ✅ Improves focus on content
- ✅ Aligns with modern design trends

---

## Browser Compatibility

- ✅ Chrome 60+
- ✅ Firefox 55+
- ✅ Safari 11+
- ✅ Edge 15+

**Important:** localStorage disabled in incognito/private mode.

---

## Next AI Model Instructions

Before making ANY changes:

1. **Read this file completely**
2. **Understand localStorage schema** (single versioned key `alBasirah_state_v1`)
3. **Don't rename keys** (breaking change = data loss)
4. **Test locally** before pushing
5. **Update this file** when adding features
6. **Maintain dark aesthetic** (amber accents, slate backgrounds)
7. **Keep TypeScript strict**

### Example: Adding New Book

1. Add to `src/data/stage1-aqidah-v2.json`:
   ```json
   {
     "id": "al-qawaid-al-arbah",
     "title": "Al-Qawāʿid al-Arbaʿ",
     "arabicTitle": "القواعد الأربع",
     "pdfs": { ... },
     "tracks": { ... }
   }
   ```

2. Update AqidahView.tsx to show new book in Stage 1

3. Test: Verify completion state and notes persist correctly

### Example: Adding New Track

1. Add track object to `tracks[language]` in JSON
2. StudyBoard2 auto-detects via explanation selector
3. Each track gets own lesson list + completion/notes keys

### Example: Migrating localStorage

1. Create new version key: `alBasirah_state_v2`
2. Add migration logic in `useStudyState2.ts`:
   ```typescript
   const migrate = (oldState: AlBasirahState): AlBasirahState => {
     // Transform old state → new state
     return { ...oldState, v: 2, /* new fields */ };
   };
   ```
3. On first load, check if old key exists and migrate

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| State doesn't persist | Check DevTools → Application → localStorage; verify `alBasirah_state_v1` exists |
| Notes disappear | Expected if language changes (notes are keyed per track); copy notes before switching |
| PDF doesn't load | Verify Google Drive URL is public; use `previewUrl` not `viewUrl` |
| Lessons don't complete | Check console for errors; verify localStorage is enabled (not in incognito) |
| Layout toggle doesn't persist | Verify `layoutMode` is updated in state; check `beforeunload` handler |
| State resets on reload | Check if browser privacy settings block localStorage; try incognito mode |

---

**Version:** 2.0 (Editorial Aesthetics)  
**Last Updated:** 2024-12-17  
**Status:** ✅ Production Ready (Test Slice)
