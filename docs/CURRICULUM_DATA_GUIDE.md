# Curriculum data: the only file you need to edit

All seven sciences are loaded from `src/data/curriculum.json`. The reusable science catalogue, book dashboard, lecture Study View, PDF reader, notes, progress, annotations, and search are generated from this data. Do not create a science-specific React component when adding a science or book.

## Adding a science

Add an object to `sciences`:

```json
{
  "id": "hadith_mustalah",
  "title": "Hadith & Mustalah",
  "arabicTitle": "الحديث ومصطلحه",
  "description": "Hadith texts and terminology.",
  "subSciences": [
    { "id": "hadith", "title": "Hadith", "arabicTitle": "الحديث" },
    { "id": "mustalah", "title": "Mustalah al-Hadith", "arabicTitle": "مصطلح الحديث" }
  ],
  "books": []
}
```

## Adding a book

Append a book object to that science's `books` array. The IDs must be stable and unique within their parent:

```json
{
  "id": "al-arbaeen-an-nawawiyyah",
  "science": "hadith_mustalah",
  "subScienceId": "hadith",
  "stage": 1,
  "title": "Al-Arbaʿūn an-Nawawiyyah",
  "arabicTitle": "الأربعون النووية",
  "subtitle": "Forty Hadith",
  "author": "Imam al-Nawawi",
  "tags": ["hadith", "memorisation", "beginner"],
  "description": "A foundational collection of hadith.",
  "sourceUrl": "https://example.org/book",
  "languages": {
    "arabic": {
      "pdf": {
        "filename": "al-arbaeen-ar.pdf",
        "viewUrl": "/pdfs/hadith_mustalah/stage-1/al-arbaeen-ar.pdf",
        "previewUrl": "/pdfs/hadith_mustalah/stage-1/al-arbaeen-ar.pdf"
      },
      "tracks": [
        {
          "id": "teacher-name-ar",
          "label": "Shaykh Example",
          "level": "Beginner",
          "lessons": [
            { "lesson": 1, "videoId": "YOUTUBE_VIDEO_ID", "title": "Introduction" },
            { "lesson": 2, "videoId": "YOUTUBE_VIDEO_ID_2", "title": "Hadith 1" }
          ]
        }
      ]
    },
    "english": {
      "tracks": [
        {
          "id": "teacher-name-en",
          "label": "Shaykh Example",
          "level": "Beginner",
          "lessons": [
            { "lesson": 1, "videoId": "YOUTUBE_VIDEO_ID_3", "title": "Introduction" }
          ]
        }
      ]
    }
  }
}
```

## Rules

- `science` must match the parent science ID; `subScienceId` must match one of its `subSciences[].id` values.
- `stage` is a number (normally 1–4).
- A language can contain lecture tracks, a PDF, or both. A PDF is optional; the Study Board still works without one.
- Each track's `lessons` array drives the lesson list, YouTube player, completion tracking, timestamped notes, and progress.
- Each lesson needs a stable sequential `lesson`, YouTube `videoId`, and display `title`.
- PDF files belong under `public/pdfs/...`; use the public URL beginning with `/pdfs/...`. Keep filenames unique where possible. Annotation storage is keyed by science, book, language, and PDF asset; old filename-keyed marks are copied forward automatically.
- Teacher-specific PDF editions can be set on a track using the same `pdf` object shape.
- Omit a language key if no material exists in that language. Do not invent placeholder YouTube IDs.
- The existing Aqidah record has been retained in the unified file. The other six sciences are ready for books to be added.
- Personal notes, lesson notes, lecture timestamps, progress, and PDF annotations are separate from this catalogue and are not overwritten when curriculum JSON is edited.

After editing this one JSON file, commit it. No component or route changes should be necessary.
