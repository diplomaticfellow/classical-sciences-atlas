import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, NotebookPen, Search, Plus, Trash2 } from "lucide-react";
import { useStudyState } from "@/hooks/useStudyState3";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import type { ScienceData, BookData, StudyLanguage } from "@/data/curriculum";

type PersonalNote = {
  id: string;
  title: string;
  body: string;
  scienceId: string;
  bookId: string;
  tags: string;
  updatedAt: number;
};

const NOTES_KEY = "alBasirah_personal_notes_v1";

function readNotes(): PersonalNote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function pdfUrl(book: BookData, language: StudyLanguage): string | undefined {
  const source = book.languages[language]?.pdf;
  return source?.viewUrl || source?.previewUrl;
}

export function StudyArchive({
  sciences,
  onOpenBook,
}: {
  sciences: ScienceData[];
  onOpenBook: (scienceId: string, bookId: string) => void;
}) {
  const { state } = useStudyState();
  const [mode, setMode] = useState<"library" | "notes">("library");
  const [scienceId, setScienceId] = useState("all");
  const [stage, setStage] = useState("all");
  const [subScienceId, setSubScienceId] = useState("all");
  const [language, setLanguage] = useState("all");
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<PersonalNote[]>(readNotes);
  const [pdfTextMatches, setPdfTextMatches] = useState<{ id: string; scienceId: string; bookId: string; title: string; page: number; snippet: string }[]>([]);
  const [pdfSearchStatus, setPdfSearchStatus] = useState("");
  const [editing, setEditing] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [noteScience, setNoteScience] = useState("aqidah");
  const [noteBook, setNoteBook] = useState("");

  const books = useMemo(
    () => sciences.flatMap((science) => science.books.map((book) => ({ science, book }))),
    [sciences],
  );
  useEffect(() => {
    const term = query.trim().toLocaleLowerCase();
    if (term.length < 2) {
      setPdfTextMatches([]);
      setPdfSearchStatus("");
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const sources = books.flatMap(({ science, book }) =>
        (["arabic", "english"] as StudyLanguage[]).flatMap((lang) => {
          const languageData = book.languages[lang];
          if (!languageData) return [];
          const editions = [languageData.pdf, ...languageData.tracks.map((track) => track.pdf)].filter(Boolean);
          return editions.map((pdf) => ({
            scienceId: science.id,
            bookId: book.id,
            title: book.title,
            url: pdf!.previewUrl || pdf!.viewUrl,
          })).filter((source) => Boolean(source.url));
        }),
      );
      const uniqueSources = [...new Map(sources.map((source) => [source.url, source])).values()];
      if (uniqueSources.length === 0) {
        setPdfTextMatches([]);
        setPdfSearchStatus("No PDFs are registered in the catalogue yet.");
        return;
      }
      setPdfSearchStatus(`Searching text in ${uniqueSources.length} PDF edition(s)…`);
      const matches: typeof pdfTextMatches = [];
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        const assetBase = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/`;
        for (const source of uniqueSources) {
          if (cancelled) return;
          let task: { promise: Promise<any>; destroy?: () => Promise<void> } | null = null;
          try {
            task = pdfjs.getDocument({
              url: source.url,
              cMapUrl: `${assetBase}cmaps/`,
              cMapPacked: true,
              standardFontDataUrl: `${assetBase}standard_fonts/`,
              useWorkerFetch: true,
              useSystemFonts: true,
            }) as unknown as typeof task;
            const document = await task.promise;
            for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
              if (cancelled) break;
              const page = await document.getPage(pageNumber);
              const content = await page.getTextContent();
              const pageText = content.items.map((item: { str?: string }) => item.str ?? "").join(" ");
              const lower = pageText.toLocaleLowerCase();
              const matchAt = lower.indexOf(term);
              if (matchAt >= 0) {
                const start = Math.max(0, matchAt - 100);
                const end = Math.min(pageText.length, matchAt + term.length + 160);
                matches.push({
                  id: `${source.scienceId}:${source.bookId}:${source.url}:${pageNumber}`,
                  scienceId: source.scienceId,
                  bookId: source.bookId,
                  title: source.title,
                  page: pageNumber,
                  snippet: `${start > 0 ? "…" : ""}${pageText.slice(start, end).trim()}${end < pageText.length ? "…" : ""}`,
                });
                if (matches.length >= 100) break;
              }
            }
            await document.destroy();
          } catch (error) {
            console.warn("PDF text search skipped an unreadable edition:", source.url, error);
            if (task?.destroy) await task.destroy().catch(() => {});
          }
          if (matches.length >= 100) break;
        }
      } catch (error) {
        console.warn("Unable to initialize PDF text search", error);
        if (!cancelled) setPdfSearchStatus("PDF text search is unavailable in this browser session.");
      }
      if (!cancelled) {
        setPdfTextMatches(matches);
        setPdfSearchStatus(`Searched ${uniqueSources.length} PDF edition(s) · ${matches.length} matching page(s)`);
      }
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, books]);

  const filteredBooks = books.filter(({ science, book }) => {
    const matchesScience = scienceId === "all" || science.id === scienceId;
    const matchesStage = stage === "all" || String(book.stage) === stage;
    const matchesSubScience = subScienceId === "all" || book.subScienceId === subScienceId;
    const matchesLanguage = language === "all" || Boolean(book.languages[language as StudyLanguage]);
    const haystack = [science.title, science.arabicTitle, book.title, book.arabicTitle, book.subtitle, book.author, book.description, ...(book.tags ?? [])].filter(Boolean).join(" ").toLowerCase();
    return matchesScience && matchesStage && matchesSubScience && matchesLanguage && haystack.includes(query.toLowerCase());
  });
  const filteredNotes = notes.filter((note) => {
    const matchesScience = scienceId === "all" || note.scienceId === scienceId;
    const haystack = [note.title, note.body, note.tags].join(" ").toLowerCase();
    return matchesScience && haystack.includes(query.toLowerCase());
  });

  const persistNotes = (next: PersonalNote[]) => {
    setNotes(next);
    try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(next)); } catch (error) {
      console.error("Unable to save personal notes", error);
    }
  };

  const saveNote = () => {
    if (!noteTitle.trim() && !noteBody.trim()) return;
    const now = Date.now();
    const next: PersonalNote[] = editingNoteId
      ? notes.map((note) => note.id === editingNoteId ? {
          ...note,
          title: noteTitle.trim() || "Untitled note",
          body: noteBody.trim(),
          scienceId: noteScience,
          bookId: noteBook,
          updatedAt: now,
        } : note)
      : [{
          id: `note_${now}_${Math.random().toString(36).slice(2, 8)}`,
          title: noteTitle.trim() || "Untitled note",
          body: noteBody.trim(),
          scienceId: noteScience,
          bookId: noteBook,
          tags: "",
          updatedAt: now,
        }, ...notes];
    persistNotes(next);
    setNoteTitle("");
    setNoteBody("");
    setEditingNoteId(null);
    setEditing(false);
  };

  const startEditingNote = (note: PersonalNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteBody(note.body);
    setNoteScience(note.scienceId);
    setNoteBook(note.bookId);
    setEditing(true);
    setMode("notes");
  };

  const noteBooks = sciences.find((science) => science.id === noteScience)?.books ?? [];
  const queryLower = query.toLowerCase();
  const globalMatches = query.trim() ? [
    ...notes.filter((note) => [note.title, note.body, note.tags].join(" ").toLowerCase().includes(queryLower))
      .map((note) => ({ id: "personal:" + note.id, kind: "Personal note", title: note.title, body: note.body })),
    ...books.filter(({ science, book }) => [science.title, science.arabicTitle, book.title, book.arabicTitle, book.subtitle, book.author, book.description, ...(book.tags ?? [])].filter(Boolean).join(" ").toLowerCase().includes(queryLower))
      .map(({ science, book }) => ({ id: "book:" + science.id + ":" + book.id, kind: "Book", title: science.title + " · " + book.title, body: book.subtitle || book.description || "", scienceId: science.id, bookId: book.id })),
    ...pdfTextMatches.map((match) => ({ id: "pdf-text:" + match.id, kind: "PDF text · Page " + match.page, title: match.title, body: match.snippet, scienceId: match.scienceId, bookId: match.bookId })),
    ...Object.entries(state.generalNotes)
      .filter(([, body]) => body.toLowerCase().includes(queryLower))
      .map(([key, body]) => ({ id: "lesson:" + key, kind: "Lesson note", title: key.replaceAll(":", " · "), body })),
    ...Object.entries(state.timestampedNotes).flatMap(([key, items]) =>
      items.filter((item) => item.text.toLowerCase().includes(queryLower))
        .map((item) => ({ id: "timestamp:" + item.id, kind: "Lecture moment", title: key.replaceAll(":", " · "), body: item.text })),
    ),
    ...Object.entries(state.pdfAnnotations).flatMap(([filename, items]) =>
      items.filter((item) => typeof item.text === "string" && item.text.toLowerCase().includes(queryLower))
        .map((item) => ({ id: "pdf:" + item.id, kind: "PDF text annotation", title: filename + " · Page " + item.page, body: item.text ?? "" })),
    ),
  ] : [];


  return (
    <div className="dashboard-content space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="dashboard-overline">Your personal study workspace</p>
          <h2 className="font-display text-2xl text-[#EFE5D2] mt-1">My Study Archive</h2>
          <p className="font-body text-xs text-[#EFE5D2]/55 mt-1">Books, independent reading, and your own study notes.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setMode("library")} className={`dashboard-filter ${mode === "library" ? "dashboard-filter--active" : ""}`}><BookOpen size={13} className="inline mr-1"/> PDF Library</button>
          <button onClick={() => setMode("notes")} className={`dashboard-filter ${mode === "notes" ? "dashboard-filter--active" : ""}`}><NotebookPen size={13} className="inline mr-1"/> Personal Notes</button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        {sciences.map((science) => (
          <article key={science.id} className="dashboard-settings-card !p-3">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="font-display text-lg text-[#EFE5D2]">{science.title}</h3><p lang="ar" dir="rtl" className="font-arabic text-sm text-[#C28D39]">{science.arabicTitle}</p></div>
              <span className="dashboard-muted-label">{science.books.length} books</span>
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => { setScienceId(science.id); setMode("library"); }} className="dashboard-open-button !mt-0 !py-2 flex-1"><BookOpen size={13}/> Library</button>
              <button onClick={() => { setScienceId(science.id); setMode("notes"); }} className="dashboard-open-button !mt-0 !py-2 flex-1"><NotebookPen size={13}/> Notes</button>
            </div>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <label className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#EFE5D2]/45"/>
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search books, Arabic titles, lessons, PDFs, and personal notes…" className="w-full bg-[#14100E] border border-[#362822] text-[#EFE5D2] pl-9 pr-3 py-2 text-xs outline-none focus:border-[#C28D39]"/>
        </label>
        <select value={scienceId} onChange={(event) => { setScienceId(event.target.value); setSubScienceId("all"); }} className="dashboard-filter bg-[#14100E]">
          <option value="all">All sciences</option>{sciences.map((science) => <option key={science.id} value={science.id}>{science.title}</option>)}
        </select>
        {mode === "library" && <>
          <select value={subScienceId} onChange={(event) => setSubScienceId(event.target.value)} className="dashboard-filter bg-[#14100E]">
            <option value="all">All sub-sciences</option>{(sciences.find((science) => science.id === scienceId)?.subSciences ?? []).map((sub) => <option key={sub.id} value={sub.id}>{sub.title}</option>)}
          </select>
          <select value={stage} onChange={(event) => setStage(event.target.value)} className="dashboard-filter bg-[#14100E]">
            <option value="all">All stages</option>{[1,2,3,4].map((value) => <option key={value} value={String(value)}>Stage {value}</option>)}
          </select>
          <select value={language} onChange={(event) => setLanguage(event.target.value)} className="dashboard-filter bg-[#14100E]">
            <option value="all">All languages</option><option value="arabic">Arabic</option><option value="english">English</option>
          </select>
        </>}
        {mode === "notes" && <button onClick={() => { setEditingNoteId(null); setNoteTitle(""); setNoteBody(""); setEditing((value) => !value); }} className="dashboard-open-button !mt-0"><Plus size={14}/> New note</button>}
      </div>

      {query.trim() && (
        <section className="dashboard-notes-section space-y-2">
          <div className="flex items-center justify-between"><h3 className="font-display text-lg text-[#EFE5D2]">Global matches in your study data</h3><span className="dashboard-muted-label">{globalMatches.length} matches</span></div>
          {pdfSearchStatus && <p className="text-[11px] text-[#EFE5D2]/55">{pdfSearchStatus}</p>}
          {globalMatches.map((match) => <article key={match.id} className="dashboard-note-card"><p className="dashboard-overline">{match.kind}</p><p className="text-xs text-[#C28D39] mt-1">{match.title}</p><p className="font-body text-sm text-[#EFE5D2]/80 whitespace-pre-wrap mt-2">{match.body}</p>{"scienceId" in match && "bookId" in match && <button onClick={() => onOpenBook(match.scienceId, match.bookId)} className="dashboard-text-link mt-2">Open Study View →</button>}</article>)}
          {globalMatches.length === 0 && <p className="dashboard-empty-state">No matching lesson notes, lecture moments, or text annotations.</p>}
        </section>
      )}

      {mode === "library" ? (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {filteredBooks.map(({ science, book }) => {
            const editions = (["arabic", "english"] as StudyLanguage[]).filter((lang) => book.languages[lang] && (!language || language === "all" || language === lang));
            return <article key={science.id + ":" + book.id} className="dashboard-book-card">
              <p className="dashboard-overline">{science.title} · Stage {book.stage}</p>
              <div className="flex justify-between gap-3 mt-1"><div><h3 className="font-display text-lg text-[#EFE5D2]">{book.title}</h3><p className="text-xs text-[#EFE5D2]/55 mt-1">{book.subtitle}</p></div><span lang="ar" dir="rtl" className="font-arabic text-lg text-[#C28D39]">{book.arabicTitle}</span></div>
              <div className="flex flex-wrap gap-2 mt-4">
                {editions.map((lang) => <span key={lang} className="dashboard-language-chip">{lang === "arabic" ? "العربية" : "English"} · {book.languages[lang]?.tracks.length ?? 0} tracks</span>)}
                {editions.length === 0 && <span className="text-xs text-[#EFE5D2]/45">No language tracks registered yet.</span>}
                {(["arabic", "english"] as StudyLanguage[]).some((lang) => Boolean(pdfUrl(book, lang))) && <span className="text-xs text-[#EFE5D2]/45">PDF reader linked</span>}
              </div>
              <button onClick={() => onOpenBook(science.id, book.id)} className="dashboard-open-button mt-4"><BookOpen size={13}/> Open Study View <ArrowLeft size={12} className="rotate-180"/></button>
            </article>;
          })}
          {filteredBooks.length === 0 && <p className="dashboard-empty-state">No books match these filters. Add PDF editions to the curriculum catalogue to populate this library.</p>}
        </section>
      ) : (
        <section className="space-y-3">
          {editing && <article className="dashboard-settings-card space-y-3">
            <input value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} placeholder="Note title" className="w-full bg-[#0D0D0D] border border-[#362822] text-[#EFE5D2] px-3 py-2 text-sm"/>
            <textarea value={noteBody} onChange={(event) => setNoteBody(event.target.value)} placeholder="Write your personal study note…" rows={6} className="w-full bg-[#0D0D0D] border border-[#362822] text-[#EFE5D2] px-3 py-2 text-sm"/>
            <div className="flex flex-wrap gap-2">
              <select value={noteScience} onChange={(event) => { setNoteScience(event.target.value); setNoteBook(""); }} className="dashboard-filter bg-[#0D0D0D]">{sciences.map((science) => <option key={science.id} value={science.id}>{science.title}</option>)}</select>
              <select value={noteBook} onChange={(event) => setNoteBook(event.target.value)} className="dashboard-filter bg-[#0D0D0D]"><option value="">No linked book</option>{noteBooks.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}</select>
              <button onClick={saveNote} className="dashboard-open-button !mt-0">{editingNoteId ? "Save changes" : "Save note"}</button>
              <button onClick={() => { setEditing(false); setEditingNoteId(null); }} className="dashboard-filter">Cancel</button>
            </div>
          </article>}
          {filteredNotes.map((note) => <article key={note.id} className="dashboard-note-card">
            <div className="flex items-start justify-between gap-3"><div><p className="dashboard-overline">{sciences.find((science) => science.id === note.scienceId)?.title ?? note.scienceId}{note.bookId ? " · " + (books.find((entry) => entry.science.id === note.scienceId && entry.book.id === note.bookId)?.book.title ?? note.bookId) : ""}</p><h3 className="font-display text-lg text-[#EFE5D2] mt-1">{note.title}</h3></div><div className="flex items-center gap-2"><button onClick={() => startEditingNote(note)} className="text-xs text-[#C28D39] hover:text-[#EFE5D2]">Edit</button><button onClick={() => persistNotes(notes.filter((item) => item.id !== note.id))} className="text-[#EFE5D2]/45 hover:text-[#C28D39]" aria-label="Delete note"><Trash2 size={14}/></button></div></div>
            <p className="font-body text-sm text-[#EFE5D2]/80 whitespace-pre-wrap mt-2">{note.body}</p>
            <span className="dashboard-note-meta">{new Date(note.updatedAt).toLocaleString()}</span>
          </article>)}
          {filteredNotes.length === 0 && <p className="dashboard-empty-state">No personal notes yet. Create one to start building your study archive.</p>}
        </section>
      )}
      <p className="text-[10px] text-[#EFE5D2]/40 font-body">Personal notes are currently stored in this browser only. Export and cross-device sync will be added separately.</p>
    </div>
  );
}
