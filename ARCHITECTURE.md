# Al-Baṣīrah Architecture & Data Schema (v2.0)

## Project Overview

**Al-Baṣīrah** is a local-first, curriculum-based study platform for Islamic sciences with dark/warm editorial aesthetics. The current implementation focuses on a lightweight test slice of Stage 1 'Aqidah (Creed) featuring the book *Al-Usul ath-Thalathah* with two English tracks (Beginner & Detailed) and one Arabic track.

**Core Principle:** Minimal external dependencies, fully local state management via versioned `localStorage`, persistent session tracking across full page reloads and view switches, dark slate/charcoal panels with warm amber/gold accents.

---

## File Structure & Responsibilities

```
src/
├── components/
│   ├── StudyBoard.tsx          # Main study interface: YouTube player, PDF embed, lessons list, notes
│   ├── GlobalDashboard.tsx     # Overlay dashboard: progress, streak, notes count, resume button
│   └── ui/                     # Shadcn UI components (existing)
├── hooks/
│   └── useStudyState.ts        # Custom hook managing study sessions, localStorage sync, progress tracking
├── data/
│   ├── stage1-aqidah-v2.json   # Test data: Book, tracks, lessons, PDFs
│   └── [future stages]
├── routes/
│   ├── index.tsx               # Landing page + spine selection + route to Study Board / Dashboard
│   └── [future routes]
├── styles.css                  # Global styles (existing)
└── [other existing files]
```

---

## Data Schema (Test Slice)

### Input Data: `src/data/stage1-aqidah-v2.json`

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
              "viewUrl": "https://drive.google.com/file/d/.../view",
              "previewUrl": "https://drive.google.com/file/d/.../preview"
            },
            "ar": { /* same structure */ }
          },
          "tracks": {
            "en": [
              {
                "id": "haytham-sarhan-beginner",
                "label": "Shaykh Haytham Sarhan (Beginner)",
                "level": "Beginner",
                "lessons": [
                  { "lesson": 1, "videoId": "...", "title": "..." },
                  ...
                ]
              },
              {
                "id": "saleh-as-saleh",
                "label": "Dr. Saleh As-Saleh",
                "level": "Detailed",
                "lessons": [ ... ]
              }
            ],
            "ar": [ /* Arabic tracks */ ]
          }
        }
      ]
    }
  ]
}
```

### localStorage Keys & Schemas

#### 1. **Study Session** (`al-basirah-study-session`)
Stores active lesson, layout preference, completion status, and notes per book.

```typescript
interface StudySession {
  bookId: string;                    // e.g., "usul-ath-thalathah"
  language: 'en' | 'ar';            // Active language track
  explanationId: string;            // e.g., "saleh-as-saleh"
  lessonIndex: number;              // Current lesson index (0-indexed)
  layoutMode: 'right' | 'below';    // Lessons position: right column vs below
  completedLessons: boolean[];      // Per-lesson completion flags
  notes: Record<number, string>;    // Lesson index → note text
  lastUpdated: number;              // Timestamp
}
```

**Example stored value:**
```json
{
  "bookId": "usul-ath-thalathah",
  "language": "en",
  "explanationId": "saleh-as-saleh",
  "lessonIndex": 5,
  "layoutMode": "below",
  "completedLessons": [true, true, true, true, true, false, ...],
  "notes": {
    "0": "Key point about Tawhid",
    "5": "Review hadith of Jibril"
  },
  "lastUpdated": 1704067200000
}
```

#### 2. **Dashboard State** (`al-basirah-dashboard`)
Aggregated progress metrics for the global dashboard overlay.

```typescript
interface DashboardState {
  completedLessons: number;         // Total completed lessons across all books
  totalLessons: number;             // Total lessons in curriculum (or current book)
  activeStreak: number;             // Days with activity (optional: implement later)
  savedNotesCount: number;          // Count of notes with text (optional: implement later)
  lastSession: StudySession | null; // Last active session (for "Resume")
}
```

**Example stored value:**
```json
{
  "completedLessons": 12,
  "totalLessons": 43,
  "activeStreak": 3,
  "savedNotesCount": 7,
  "lastSession": { /* StudySession object */ }
}
```

---

## Component Responsibilities

### `StudyBoard.tsx`

**What it does:**
- Displays YouTube player (3-column layout: Video | PDF | Lessons; or 2-row layout: Video+PDF top, Lessons+Notes below)
- Renders PDF preview via Google Drive iframe
- Lists lessons with completion markers
- Autosaves notes to `localStorage` on input
- Tracks lesson completion and updates progress bar

**Props:**
```typescript
interface StudyBoardProps {
  bookId: string;
  bookTitle: string;
  arabicTitle: string;
  pdfs: { en: { viewUrl, previewUrl }, ar: { viewUrl, previewUrl } };
  tracks: { en: Track[], ar: Track[] };
  onBack: () => void;
  onDashboardClick: () => void;
}
```

**Key Features:**
- Language toggle (EN | العربية) → Switches PDF + track + explanations
- Explanation selector dropdown → Allows switching between multiple teachers for same track
- Layout toggle button (Menu icon) → Toggles between "right" and "below" layouts, persists to `localStorage`
- "Open on YouTube" link beside video
- "Open PDF in Drive" link beside PDF
- Completion buttons persist state to `useStudyState` hook
- Personal notes textarea autosaves per lesson

### `GlobalDashboard.tsx`

**What it does:**
- Overlay modal showing overall progress, active streak, saved notes count
- Resume button to jump back to last active session
- Styled with gradient cards for visual appeal

**Props:**
```typescript
interface GlobalDashboardProps {
  dashboard: DashboardState | null;
  onResumeClick: () => void;
  onClose: () => void;
}
```

**Key Features:**
- Progress bar with percentage
- "Resume Where You Left Off" button (enabled if `lastSession` exists)
- Responsive layout (single column, centered)

### `useStudyState.ts` Hook

**What it does:**
- Manages all study session state (lesson index, completed flags, notes)
- Provides autosave to `localStorage` with timestamp
- Retrieves and restores state on component mount
- Updates both study session and dashboard state atomically

**Exported Functions:**
```typescript
{
  session: StudySession | null;
  dashboard: DashboardState | null;
  saveSession(partial: Partial<StudySession>): void;
  markLessonComplete(lessonIndex: number, completed: boolean): void;
  saveNote(lessonIndex: number, note: string): void;
  initializeSession(language, explanationId, totalLessons): void;
}
```

---

## Landing Page (index.tsx) Enhancements

### Existing Behavior
- Left panel with brand lockup, title, preview card for selected spine
- Center panel with 7 stacked book spines (clickable, hover-preview active spine)
- Science type filter (All, Maqṣūdiyyah, Āliyyah)
- When a science is clicked, opens StudyView (old interface)

### New Behavior
- **Dashboard Button** in preview card header (top-right of preview card)
  - Clicking opens `GlobalDashboard` overlay
  - Overlay has "Resume" button that:
    1. Closes dashboard
    2. Opens `StudyBoard` with last session book/language/explanation
    3. Jumps to last lesson index

- **Aqidah Book Click** (ID: "aqidah")
  - Loads `stageData.sciences` from JSON
  - Finds first book (`usul-ath-thalathah`)
  - Opens `StudyBoard` directly instead of old `StudyModal` or `StudyView`
  - Passes all track/PDF/book data to StudyBoard

---

## User Flow

1. **Landing Page** → User sees 7 spines, clicks Dashboard button in preview card
2. **Dashboard Opens** → Shows progress (or "No sessions yet" if first time)
3. **Resume or Select Book** → 
   - If resuming: StudyBoard opens with last book/language/lesson
   - If selecting aqidah: StudyBoard opens with default language (en) and first track
4. **Study Board** → User watches video, reads PDF, marks lessons complete, adds notes
5. **Layout Toggle** → User can switch between right-column and below layouts (persists)
6. **Language Switch** → Switches track + PDF language, resets lesson index to 0
7. **Explanation Selector** → Switches teacher/explanation without changing language
8. **Dashboard Button in Header** → Navigates back to dashboard
9. **Back Button** → Closes Study Board, returns to landing page

---

## Completed Features

✅ Study Board with 3-column layout (Video | PDF | Lessons)  
✅ Alternative 2-row layout (Video+PDF top, Lessons+Notes below)  
✅ YouTube player with direct link  
✅ Google Drive PDF embed with direct link  
✅ Language toggle (EN | العربية)  
✅ Explanation selector (multiple teachers per language)  
✅ Lesson list with completion markers  
✅ Mark Complete button  
✅ Personal notes textarea with autosave  
✅ Progress bar  
✅ Global Dashboard overlay  
✅ Resume Where You Left Off  
✅ localStorage persistence for all state  
✅ Test data: Stage 1 'Aqidah (1 book, 2 English tracks, 1 Arabic track)  

---

## Remaining Steps (Backlog)

### Phase 2: Additional Stage 1 Books
- [ ] Add remaining 3 Stage 1 'Aqidah books:
  - Al-Qawāʿid al-Arbaʿ
  - Kitāb at-Tawḥīd
  - Kashf ash-Shubuhāt
- [ ] Update data schema to support multiple books per science
- [ ] Add book selector in Study Board or landing page

### Phase 3: Other Sciences & Stages
- [ ] Extend JSON data for Tajwīd & Al-Qurʾān (science 02)
- [ ] Extend JSON data for Fiqh & Farāʾiḍ (science 03)
- [ ] ... (sciences 04–07)
- [ ] Add stage selector in landing page
- [ ] Update StudyView component for sciences without video lessons

### Phase 4: Advanced Features
- [ ] Active streak calculation (days with study activity)
- [ ] Saved notes count aggregation
- [ ] Search/filter lessons
- [ ] Export notes as PDF
- [ ] Print study plan
- [ ] Spaced repetition algorithm for revision
- [ ] Offline mode (Service Worker)

### Phase 5: Cloud Sync (Optional)
- [ ] Google authentication
- [ ] Cloud backup of `localStorage` to Firestore/Supabase
- [ ] Sync across devices
- [ ] Teacher/mentor review of notes

---

## Technical Decisions

### Why localStorage + No Backend?
- **Local-first:** Users control their data, no account required
- **Instant feedback:** No network latency for state updates
- **Offline:** Works without internet
- **Privacy:** Notes and progress stay on user's device
- **Future upgrade path:** localStorage can sync to cloud anytime

### Why Custom Hook Instead of React Context?
- Easier to test and compose
- Cleaner separation of concerns (hook handles state + persistence)
- Flexible API for multiple components to share state

### Why Google Drive PDFs?
- Free hosting for PDFs
- Direct preview via iframe (no external dependencies)
- Easy to update (replace PDF, link stays same)
- Alternative: Migrate to Cloudinary or S3 later if needed

### Why localStorage Keys Include Book ID?
- Supports multiple books per session (future-proof)
- Prevents key collisions as curriculum expands

---

## Next AI Model Instructions

1. **Before making changes**, read this file and the JSON schema in `src/data/stage1-aqidah-v2.json`
2. **When adding new sciences/stages:**
   - Extend JSON structure (add books, tracks, lessons)
   - Update `StudyBoard` props if needed (e.g., add `subtitle`)
   - Create new data file following `stage1-aqidah-v2.json` format
3. **When adding new features:**
   - Update `useStudyState` hook to persist new fields
   - Update localStorage schemas in this file
   - Ensure all state keys are documented here
4. **When refactoring:**
   - Preserve localStorage key names (breaking change = data loss)
   - Add migration logic if schema changes (e.g., rename key, transform data)
5. **Testing:**
   - Open DevTools → Application → localStorage
   - Verify keys match schema documented here
   - Reload page and check state restores correctly

---

## Example: Adding a New Book

1. **Update `src/data/stage1-aqidah-v2.json`:**
   ```json
   {
     "id": "al-qawaid-al-arbah",
     "science": "aqidah",
     "stage": 1,
     "title": "Al-Qawāʿid al-Arbaʿ",
     "arabicTitle": "القواعد الأربع",
     "pdfs": { ... },
     "tracks": { ... }
   }
   ```

2. **Update index.tsx** to load multiple books:
   ```typescript
   const aqidahBooks = stageData.sciences.find(s => s.id === "aqidah")?.books || [];
   // Add book selector in Study Board or landing page
   ```

3. **Document in ARCHITECTURE.md** (this file) under "Remaining Steps"

---

## Example: Adding a New Language Track

1. Add new track object to `pdfs[language]` and `tracks[language]`:
   ```json
   {
     "id": "new-shaykh",
     "label": "Shaykh Name",
     "level": "Level",
     "lessons": [ { "lesson": 1, "videoId": "...", "title": "..." }, ... ]
   }
   ```

2. **StudyBoard automatically handles it:**
   - Language toggle will show it
   - Explanation selector will include it
   - Notes and completion state are per-track (keyed by explanationId)

---

## Example: Storing Streak Data

Future implementation (Phase 2):
```typescript
interface StudyDay {
  date: string;        // YYYY-MM-DD
  lessonsCompleted: number;
  minutesSpent: number;
}

localStorage.setItem('al-basirah-study-history', JSON.stringify([
  { "date": "2024-01-02", "lessonsCompleted": 3, "minutesSpent": 45 },
  { "date": "2024-01-03", "lessonsCompleted": 2, "minutesSpent": 30 },
  { "date": "2024-01-04", "lessonsCompleted": 5, "minutesSpent": 90 }
]));
```

Then calculate streak by checking consecutive dates.

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Study Board doesn't load after refresh | Check DevTools → Application → localStorage; verify `al-basirah-study-session` exists |
| Notes disappear | Check if book ID or lesson index changed; notes are keyed by `bookId` + `lessonIndex` |
| Dashboard shows 0 progress | Ensure `al-basirah-dashboard` is populated; mark a lesson complete to initialize |
| PDF doesn't preview | Verify Google Drive link is public and correct (previewUrl not viewUrl) |
| Lessons aren't syncing between devices | Expected (local-first). Cloud sync planned for Phase 5 |

---

**Last Updated:** 2024-12-17  
**Author:** Handoff for future AI models  
**Version:** 1.0 (Test Slice — Stage 1 'Aqidah Book 1 only)
