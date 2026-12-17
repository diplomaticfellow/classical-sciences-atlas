# Getting Started with Al-Baṣīrah Study Platform

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm 9+

### Installation

```bash
cd classical-sciences-atlas
npm install
npm run dev
```

The app will start at **http://localhost:8080/**

---

## What Was Built

A lightweight, local-first study platform for Stage 1 'Aqidah (Creed) featuring:

✅ **Landing Page** — 7 stacked book spines, preview card, Dashboard button  
✅ **Study Board** — Full study interface with YouTube player, PDF embed, lessons list, personal notes  
✅ **Dashboard** — Global progress overview, resume functionality  
✅ **localStorage Persistence** — All study state saved locally (no server required)  
✅ **Multi-track Support** — 2 English tracks + 1 Arabic track for 'Al-Usul ath-Thalathah'  
✅ **Layout Modes** — Toggle between lessons on right (3-col) or below (2-row)  

---

## How to Use

### 1. Landing Page
- **Click Dashboard button** (top-right of preview card) → Opens global dashboard
- **Click Aqidah spine** → Opens Study Board for 'Al-Usul ath-Thalathah'

### 2. Study Board
- **Language toggle (EN | العربية)** → Switches PDF + track + lessons
- **Explanation selector** → Choose between teachers for same language
- **Layout toggle (Menu icon)** → Switches between right-column and below layouts
- **Lesson list** → Click to jump to lesson (marked ✓ when complete)
- **Mark Complete** → Toggle completion status
- **Personal notes** → Type notes that autosave per lesson
- **Previous / Next buttons** → Navigate lessons

### 3. Dashboard
- **Resume button** → Jumps back to last active session
- **Progress bar** → Shows overall completion %
- **Back button** → Returns to landing page

---

## Key Features (Technical)

### localStorage Schema

**Study Session** (`al-basirah-study-session`)
```json
{
  "bookId": "usul-ath-thalathah",
  "language": "en",
  "explanationId": "saleh-as-saleh",
  "lessonIndex": 5,
  "layoutMode": "below",
  "completedLessons": [true, true, true, true, true, false, ...],
  "notes": { "0": "Key point", "5": "Review this" },
  "lastUpdated": 1704067200000
}
```

**Dashboard State** (`al-basirah-dashboard`)
```json
{
  "completedLessons": 12,
  "totalLessons": 43,
  "activeStreak": 3,
  "savedNotesCount": 7,
  "lastSession": { /* StudySession object */ }
}
```

### Component Structure

```
Landing Page (index.tsx)
├── Global Dashboard (GlobalDashboard.tsx)
└── Study Board (StudyBoard.tsx)
    ├── YouTube Player
    ├── PDF Viewer (Google Drive iframe)
    ├── Lessons List
    ├── Personal Notes
    └── Navigation Controls

useStudyState Hook (hooks/useStudyState.ts)
├── Loads/saves session from localStorage
├── Marks lessons complete
├── Autosaves notes
└── Initializes new sessions
```

---

## Data Structure

**Location:** `src/data/stage1-aqidah-v2.json`

Currently contains:
- 1 Science: 'Aqidah (العَقِيدَة)
- 1 Book: Al-Usul ath-Thalathah (الأصول الثلاثة)
- 3 Tracks:
  - English (Beginner) — 8 lessons
  - English (Detailed) — 43 lessons
  - Arabic (Standard) — 9 lessons
- PDFs for English + Arabic

---

## Testing the Features

### Test 1: Mark a Lesson Complete
1. Click **Aqidah** spine
2. Click **Mark Complete** button
3. Refresh page (Cmd+R or F5)
4. Lesson should still show ✓ checkmark

### Test 2: Take a Note
1. In Study Board, click **Personal Notes** textarea
2. Type a note: "This is important"
3. Refresh page
4. Note should still be there

### Test 3: Switch Languages
1. Click **العربية** button
2. PDF should change to Arabic
3. Lessons list should show Arabic track (9 lessons)
4. Notes should be cleared (new language = new state)

### Test 4: Toggle Layout
1. Click **Menu** icon (layout toggle)
2. Layout should change from 3-column to 2-row
3. Refresh page
4. Layout preference should persist

### Test 5: Resume Session
1. In Study Board, click **Dashboard** button (top-right)
2. Dashboard should show your progress
3. Click **Resume Where You Left Off**
4. Should jump back to the same lesson you were on

---

## Browser DevTools Inspection

**To verify localStorage is working:**

1. Open DevTools (F12 or Cmd+Shift+I)
2. Go to **Application** → **Local Storage** → `http://localhost:8080`
3. Look for keys:
   - `al-basirah-study-session`
   - `al-basirah-dashboard`

**To clear all data and start fresh:**
```javascript
// In console:
localStorage.removeItem('al-basirah-study-session');
localStorage.removeItem('al-basirah-dashboard');
location.reload();
```

---

## Next Steps (For Future Development)

### Phase 2: Add More Books
- [ ] Al-Qawāʿid al-Arbaʿ (The Four Fundamental Principles)
- [ ] Kitāb at-Tawḥīd (Book of Monotheism)
- [ ] Kashf ash-Shubuhāt (Removal of Doubts)
- Extend JSON data
- Add book selector in Study Board

### Phase 3: Other Sciences
- [ ] Tajwīd & Al-Qurʾān (science 02)
- [ ] Fiqh & Farāʾiḍ (science 03)
- [ ] ... (sciences 04–07)
- Update StudyView for non-video sciences

### Phase 4: Advanced Features
- [ ] Spaced repetition algorithm
- [ ] Export notes as PDF
- [ ] Search/filter lessons
- [ ] Dark mode
- [ ] Offline mode (Service Worker)

### Phase 5: Cloud Sync
- [ ] Google authentication
- [ ] Firestore/Supabase backend
- [ ] Cross-device sync
- [ ] Share notes with mentors

---

## Troubleshooting

### Study Board doesn't appear
**Check:** Browser console for errors (F12)  
**Solution:** Verify JSON file exists at `src/data/stage1-aqidah-v2.json`

### localStorage shows as empty
**Check:** Are you in incognito/private mode? (localStorage disabled there)  
**Solution:** Use regular browser window, or disable incognito mode

### Notes disappear after changing language
**Expected behavior** — Notes are stored per book + lesson, and lesson indices differ between tracks  
**Workaround:** Copy notes to external file before switching languages

### PDF doesn't load
**Check:** Google Drive link is correct and file is public  
**Check:** Use `previewUrl` not `viewUrl` in JSON  
**Alternative:** Test link directly: `https://drive.google.com/file/d/{FILE_ID}/preview`

---

## Architecture & Code Reference

For detailed technical documentation, see **ARCHITECTURE.md** in project root.

Key concepts:
- **Local-first:** All data lives in browser `localStorage`
- **No backend required:** Works fully offline
- **Future upgrade path:** localStorage can sync to cloud anytime
- **TypeScript:** Fully typed for reliability

---

## Support & Questions

Refer to **ARCHITECTURE.md** for:
- Detailed file structure
- localStorage schema reference
- Component responsibilities
- Example of adding new features
- Troubleshooting guide

---

**Last Updated:** 2024-12-17  
**Version:** 1.0 (Test Slice — Stage 1 'Aqidah Book 1)  
**Status:** ✅ Ready for local testing
