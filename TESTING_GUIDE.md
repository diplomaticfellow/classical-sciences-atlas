# Al-Baṣīrah v2.0 — Testing Guide

## 🚀 Quick Start

```bash
cd /home/danialjeelani/Downloads/classical-sciences-atlas
npm run dev
```

Then open: **http://localhost:8080**

---

## 📋 Test Checklist

### Visual & Layout
- [ ] Page loads without errors
- [ ] Landing page shows 7 book spines
- [ ] Dashboard button visible (top-right of preview card, amber accent)
- [ ] Dark theme: slate backgrounds, amber accents
- [ ] No harsh white boxes or blue buttons

### Aqidah Navigation
- [ ] Click Aqidah spine → AqidahView opens
- [ ] See Stage 1–4 tabs
- [ ] Stage 1 shows "Al-Usul ath-Thalathah" book card
- [ ] Stages 2–4 show "Coming soon" placeholder
- [ ] Book card shows track info (English, العربية, etc.)

### Study Board
- [ ] Click book → StudyBoard2 opens
- [ ] YouTube player visible (16:9 aspect, top-left in 3-col)
- [ ] PDF viewer visible (tall, readable, top-middle in 3-col)
- [ ] Lessons list visible (right in 3-col)
- [ ] Personal notes visible (below video in 3-col or bottom-right)
- [ ] Video plays (click play button)
- [ ] PDF shows readable pages

### Language Switching
- [ ] Click "EN" button → Active (amber), English lessons shown
- [ ] Click "العربية" button → Active, Arabic lessons shown
- [ ] PDF changes to Arabic when language changes
- [ ] Lessons list updates

### Explanation Selector
- [ ] If multiple tracks per language, dropdown appears
- [ ] Switching explanations updates lesson list
- [ ] Lesson indices may differ (8 lessons vs 43 lessons)

### Completion & Notes
- [ ] Click "Mark Complete" → Button turns green ✓
- [ ] Type note → Autosaves (no save button needed)
- [ ] Lesson in list gets completion marker (✓ or number)
- [ ] Completion counter updates (X / Y)

### Layout Toggle
- [ ] Click layout button (menu icon) → Switches to 2-row
- [ ] Video + PDF now on top row (wider, more horizontal space)
- [ ] Lessons + Notes on bottom row
- [ ] Click toggle again → Back to 3-col layout
- [ ] Preference persists on reload

### Persistence
- [ ] Write note → Hard refresh (Cmd+Shift+R)
- [ ] Note still there ✅
- [ ] Mark lesson complete → Reload
- [ ] Completion marker still there ✅
- [ ] Switch layout → Reload
- [ ] Layout preference still active ✅
- [ ] Go to different lesson → Reload
- [ ] Lesson index still correct ✅

### Navigation
- [ ] Previous button: disabled on first lesson, works otherwise
- [ ] Next button: works, disabled on last lesson
- [ ] Lesson counter shows "X of Y"
- [ ] Completion counter shows "X / Y Completed"
- [ ] Back button returns to AqidahView ✅
- [ ] Dashboard button works ✅

### Error Handling
- [ ] No red errors in console (F12)
- [ ] No "Failed to fetch" messages
- [ ] No localStorage errors
- [ ] Page doesn't blank or show "Something went wrong"

---

## 🔧 Troubleshooting

### "Something went wrong" Error
1. Open DevTools (F12)
2. Check Console tab for red errors
3. Look for specific error message
4. Check network tab (any failed requests?)
5. Try hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)

### Notes Not Saving
1. Check DevTools → Application → localStorage
2. Look for `alBasirah_state_v1` key
3. Should contain notes in JSON
4. If missing, localStorage might be disabled
5. Try: Disable incognito mode (localStorage blocked there)

### PDF Not Loading
1. Right-click PDF → Open image in new tab
2. Should show preview of book
3. Check if Google Drive URL is accessible
4. Try: Copy previewUrl link manually in browser

### Lessons List Empty
1. Check if track loaded correctly
2. Verify book has lessons array
3. Check browser console for errors
4. Try: Hard refresh (Cmd+Shift+R)

---

## 📊 Expected Data

**Book:** Al-Usul ath-Thalathah (الأصول الثلاثة)

**English Tracks:**
1. Shaykh Haytham Sarhan (Beginner) — 8 lessons
2. Dr. Saleh As-Saleh (Detailed) — 43 lessons

**Arabic Track:**
1. Shaykh Salih Al ash-Shaykh (Standard) — 9 lessons

**PDFs:**
- English: 1 PDF (readable, embedded in iframe)
- Arabic: 1 PDF (readable, embedded in iframe)

---

## 🎨 Visual Checks

**Dark Editorial Aesthetic:**
- ✅ Background is dark slate (not white)
- ✅ Panels are slate-800 (not light gray)
- ✅ Borders are slate-700 (not bright)
- ✅ Accent buttons are amber-600 (not blue)
- ✅ Text is light slate-100 (readable on dark)
- ✅ No harsh contrasts

**Component Layout:**
- ✅ 3-column layout: Video (1/3) | PDF (1/3) | Lessons (1/3)
- ✅ 2-row layout: Video+PDF top (50%) | Lessons+Notes bottom (50%)
- ✅ All elements visible without horizontal scroll
- ✅ PDF is tall and readable (not squished)

---

## 🚀 When Everything Works

You should be able to:

1. ✅ Click Aqidah spine
2. ✅ See stage selector
3. ✅ Click book
4. ✅ Watch video
5. ✅ Read PDF
6. ✅ Take notes
7. ✅ Mark complete
8. ✅ Switch language
9. ✅ Switch layout
10. ✅ Hard refresh → All persists

If all 10 work, the app is **ready for use**! 🎉

---

## 📞 Debug Info to Report

If something doesn't work, provide:

1. **What you clicked:**
   - e.g., "Clicked Aqidah spine, then clicked book"

2. **What you expected:**
   - e.g., "Expected StudyBoard2 to open"

3. **What happened instead:**
   - e.g., "Page shows 'Something went wrong'"

4. **Browser console error (if any):**
   - Open F12 → Console → Copy error message

5. **localStorage contents (if relevant):**
   - Open F12 → Application → localStorage → `alBasirah_state_v1`
   - Copy the JSON (or just check if key exists)

---

**Status:** ✅ Ready for Testing  
**Build:** Passing  
**Dev Server:** http://localhost:8080
