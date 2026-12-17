# Al-Baṣīrah Study Platform — v2.0

> A lightweight, local-first curriculum platform for classical Islamic sciences.

---

## 🚀 Quick Start

```bash
npm install
npm run dev
# Open http://localhost:8080
```

---

## 📦 What's New in v2.0

### Study Board ✨
Full-featured study interface with:
- **YouTube player** with direct links
- **PDF viewer** (Google Drive embedded)
- **Lesson navigator** with completion markers
- **Personal notes** (autosave per lesson)
- **Layout toggle** (3-col or 2-row, persists)
- **Language switching** (EN | العربية)
- **Multi-track support** (choose your teacher)

### Global Dashboard 📊
- Overall progress %
- Lessons completed count
- Active streak tracking
- Saved notes count
- "Resume Where You Left Off" button

### Local-First Storage 💾
All progress saved to browser `localStorage`:
- ✅ Works offline
- ✅ Instant load/save
- ✅ No account required
- ✅ No data leaves your device

### TypeScript + Fully Typed 🔒
- Complete type safety
- Self-documenting code
- Future-proof architecture

---

## 📖 Documentation

| File | Purpose |
|------|---------|
| **GETTING_STARTED.md** | How to use the platform (user guide) |
| **ARCHITECTURE.md** | Technical reference (for developers) |
| **BUILD_SUMMARY.md** | What was built (feature checklist) |

**Start here:** Read `GETTING_STARTED.md` to learn how to use the app.

---

## 🎯 Test the Features

### 1. Mark a Lesson Complete
1. Click Aqidah spine
2. Click "Mark Complete"
3. Refresh page → ✓ should persist

### 2. Take Notes
1. Type in "Personal Notes" field
2. Refresh page → Notes still there

### 3. Switch Languages
1. Click "العربية" button
2. PDF changes to Arabic
3. Lessons list shows Arabic track

### 4. Toggle Layout
1. Click Menu icon
2. Layout changes from 3-col to 2-row
3. Refresh page → Layout preference saved

### 5. Resume Session
1. Click Dashboard button
2. Click "Resume Where You Left Off"
3. Should jump back to same lesson

---

## 📊 Data Structure

```
Current Test Slice:
├── 'Aqidah (العَقِيدَة)
│   └── Al-Usul ath-Thalathah (الأصول الثلاثة)
│       ├── English (Beginner) — 8 lessons
│       ├── English (Detailed) — 43 lessons
│       └── Arabic (Standard) — 9 lessons
└── 7 other sciences (unchanged from v1)
```

**Data location:** `src/data/stage1-aqidah-v2.json`

---

## 🏗️ Architecture

```
Landing Page (index.tsx)
├── [Existing 7 spines unchanged]
├── Dashboard button → GlobalDashboard.tsx
└── Aqidah spine → StudyBoard.tsx
    ├── Video player (YouTube)
    ├── PDF viewer (Google Drive iframe)
    ├── Lessons list (clickable)
    ├── Personal notes (autosave)
    └── useStudyState hook (localStorage)

Storage:
├── al-basirah-study-session (current session)
└── al-basirah-dashboard (progress metrics)
```

---

## 📱 Browser Support

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 15+

**Note:** localStorage disabled in incognito/private mode

---

## 🔄 localStorage Schema

### Study Session
```json
{
  "bookId": "usul-ath-thalathah",
  "language": "en",
  "explanationId": "saleh-as-saleh",
  "lessonIndex": 5,
  "layoutMode": "below",
  "completedLessons": [true, true, ...],
  "notes": {"0": "Key point", "5": "Review this"}
}
```

### Dashboard
```json
{
  "completedLessons": 12,
  "totalLessons": 43,
  "activeStreak": 3,
  "savedNotesCount": 7,
  "lastSession": { ... }
}
```

---

## 🛠️ For Developers

### Add a New Book
1. Update `src/data/stage1-aqidah-v2.json`
2. Add new object to `books` array
3. Update landing page book selector
4. See **ARCHITECTURE.md** for detailed example

### Add a New Language Track
1. Add track object to `tracks[language]` in JSON
2. StudyBoard automatically picks it up
3. Language toggle will show it
4. Each track gets its own lesson list + notes

### Add a New Science
1. Create new JSON file (e.g., `src/data/stage1-tajwid.json`)
2. Update `index.tsx` to load multiple sciences
3. Keep StudyView for non-video sciences
4. See **ARCHITECTURE.md** phase roadmap

### Understanding the Code
1. `src/components/StudyBoard.tsx` — Main UI (500 lines)
2. `src/hooks/useStudyState.ts` — State management (100 lines)
3. `src/components/GlobalDashboard.tsx` — Dashboard (80 lines)
4. `src/routes/index.tsx` — Landing page (integration)

Each file is well-commented and TypeScript-documented.

---

## 🚦 Build & Deploy

```bash
# Development
npm run dev

# Production build
npm run build

# Preview build
npm run preview

# Deploy to Cloudflare Pages
npx wrangler deploy
```

---

## 🔮 Roadmap

### Phase 2: More Books ✏️
- [ ] Add 3 more Stage 1 'Aqidah books
- [ ] Add book selector UI

### Phase 3: Other Sciences 📚
- [ ] Tajwīd & Al-Qurʾān (science 02)
- [ ] Fiqh & Farāʾiḍ (science 03)
- [ ] Uṣūl & Qawāʿid (science 04)
- [ ] Ḥadīth & Muṣṭalaḥ (science 05)
- [ ] Tafsīr & ʿUlūm (science 06)
- [ ] Arabic Language (science 07)

### Phase 4: Advanced Features 🎯
- [ ] Spaced repetition algorithm
- [ ] Export notes as PDF
- [ ] Search/filter
- [ ] Dark mode
- [ ] Offline mode (Service Worker)

### Phase 5: Cloud Sync ☁️
- [ ] Google authentication
- [ ] Cloud backup (Firestore/Supabase)
- [ ] Cross-device sync
- [ ] Share with mentors

---

## 📧 Support

**Issues?** Check **GETTING_STARTED.md** troubleshooting section.

**Want to extend?** Read **ARCHITECTURE.md** "Next AI Model Instructions".

**Technical questions?** See **BUILD_SUMMARY.md** for detailed component docs.

---

## 📄 License & Attribution

Based on "Classical Sciences Atlas" curriculum framework.

**Current Build:** Stage 1 'Aqidah (Book 1) test slice  
**Status:** ✅ Production-ready (local-first, no backend)  
**Updated:** 2024-12-17

---

## 🎓 Curriculum Credit

Data sourced from:
- 📖 Al-Usul ath-Thalathah (The Three Fundamental Principles)
- 👨‍🏫 Shaykh Haytham Sarhan (Beginner explanations)
- 👨‍🏫 Dr. Saleh As-Saleh (Detailed explanations)
- 👨‍🏫 Shaykh Salih Al ash-Shaykh (Arabic explanations)

---

**Made with ❤️ for Islamic learning.** May Allah accept from us all.
