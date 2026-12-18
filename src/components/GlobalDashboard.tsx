import React, { useEffect, useMemo, useState } from "react";
import { StudyArchive } from "./StudyArchive";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  Home,
  LibraryBig,
  MessageSquareText,
  Search,
  NotebookPen,
  Settings2,
  StickyNote,
  X,
} from "lucide-react";
import { useStudyState } from "@/hooks/useStudyState3";
import {
  getCurriculumSciences,
  getTotalCurriculumLessons,
  type BookData,
  type ScienceData,
} from "@/data/curriculum";

type DashboardSection = "dashboard" | "notes" | "subjects" | "archive" | "settings";

interface GlobalDashboardProps {
  initialSection?: DashboardSection;
  onClose: () => void;
  onOpenScience: (scienceId: string, resume?: boolean, bookId?: string) => void;
}

function countBookLessons(book: BookData): number {
  return Object.values(book.languages).reduce(
    (total, language) =>
      total + (language?.tracks.reduce((trackTotal, track) => trackTotal + track.lessons.length, 0) ?? 0),
    0,
  );
}

function countBookCompletions(
  completedLessons: Record<string, boolean>,
  scienceId: string,
  bookId: string,
): number {
  const prefix = `${scienceId}:${bookId}:`;
  return Object.entries(completedLessons).reduce(
    (total, [key, done]) => total + (done && key.startsWith(prefix) ? 1 : 0),
    0,
  );
}

function bookById(sciences: ScienceData[], scienceId: string, bookId: string): BookData | undefined {
  return sciences.find((science) => science.id === scienceId)?.books.find((book) => book.id === bookId);
}

function scienceLabel(sciences: ScienceData[], scienceId: string): string {
  return sciences.find((science) => science.id === scienceId)?.title ?? scienceId;
}

function languageLabel(language: string): string {
  return language === "english" ? "English" : "العربية";
}

export function GlobalDashboard({ initialSection = "dashboard", onClose, onOpenScience }: GlobalDashboardProps) {
  const { state, isLoaded, getOverallProgress } = useStudyState();
  const [section, setSection] = useState<DashboardSection>(initialSection);
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSection("archive");
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);
  const [scienceFilter, setScienceFilter] = useState("all");
  const sciences = useMemo(() => getCurriculumSciences(), []);
  const totalCurriculumLessons = getTotalCurriculumLessons(sciences);

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0D0D0D] text-[#EFE5D2] flex items-center justify-center p-6">
        <div className="font-body text-sm text-[#EFE5D2]/70">Loading your study dashboard…</div>
      </div>
    );
  }

  const { completed, total } = getOverallProgress(totalCurriculumLessons);
  const overallPercent = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const generalNotesCount = Object.values(state.generalNotes).filter((note) => note.trim().length > 0).length;
  const timestampedNotesCount = Object.values(state.timestampedNotes).reduce((sum, notes) => sum + notes.length, 0);
  const pdfAnnotationsCount = Object.values(state.pdfAnnotations).reduce((sum, annotations) => sum + annotations.length, 0);
  const allNotesCount = generalNotesCount + timestampedNotesCount + pdfAnnotationsCount;
  const populatedBooks = sciences.flatMap((science) =>
    science.books.map((book) => ({ science, book })),
  );
  const activeBooksCount = populatedBooks.filter(({ science, book }) =>
    countBookCompletions(state.completedLessons, science.id, book.id) > 0 ||
    (state.lastPosition?.scienceId === science.id && state.lastPosition?.bookId === book.id),
  ).length;

  const lastPosition = state.lastPosition;
  const lastBook = lastPosition
    ? bookById(sciences, lastPosition.scienceId, lastPosition.bookId)
    : undefined;
  const lastScience = lastPosition
    ? sciences.find((science) => science.id === lastPosition.scienceId)
    : undefined;
  const lastTrack = lastBook && lastPosition
    ? Object.values(lastBook.languages)
        .flatMap((language) => language?.tracks ?? [])
        .find((track) => track.id === lastPosition.trackId)
    : undefined;
  const defaultResume = populatedBooks[0];
  const resumeScienceId = lastBook && lastScience ? lastScience.id : defaultResume?.science.id;
  const resumeBookTitle = lastBook?.title ?? defaultResume?.book.title ?? "No books published yet";
  const resumeLesson = lastPosition && lastBook
    ? `Lesson ${lastPosition.lessonIndex + 1}`
    : defaultResume
      ? "Begin with the first lesson"
      : "Curriculum coming soon";
  const resumeTeacher = lastTrack?.label ?? (defaultResume ? "Choose an explanation" : "No teacher track available");
  const resumeDescription = lastScience
    ? `${lastScience.title} · ${resumeTeacher}`
    : defaultResume
      ? `${defaultResume.science.title} · ${resumeTeacher}`
      : "New books and lesson tracks will appear here.";
  const filteredSciences = sciences.filter((science) =>
    scienceFilter === "all" || science.id === scienceFilter,
  );

  const generalNotes = Object.entries(state.generalNotes)
    .filter(([, note]) => note.trim().length > 0)
    .sort((a, b) => b[0].localeCompare(a[0]));
  const timestampedNotes = Object.entries(state.timestampedNotes)
    .flatMap(([key, notes]) => notes.map((note) => ({ key, note })))
    .sort((a, b) => b.note.updatedAt - a.note.updatedAt);
  const pdfAnnotationGroups = Object.entries(state.pdfAnnotations)
    .map(([filename, annotations]) => {
      const asset = filename.includes("::") ? filename.split("::").slice(-1)[0] ?? filename : filename;
      const label = asset.split("/").filter(Boolean).slice(-1)[0] ?? asset;
      return { filename, label: decodeURIComponent(label), annotations };
    })
    .filter((group) => group.annotations.length > 0);

  const navItems: { id: DashboardSection; label: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", icon: <Home size={16} /> },
    { id: "archive", label: "My Study Archive", icon: <LibraryBig size={16} /> },
    { id: "notes", label: "Lesson Notes & Annotations", icon: <StickyNote size={16} /> },
    { id: "subjects", label: "Subjects / Sciences", icon: <LibraryBig size={16} /> },
    { id: "settings", label: "Settings", icon: <Settings2 size={16} /> },
  ];

  const sectionTitle: Record<DashboardSection, string> = {
    dashboard: "Your Study Dashboard",
    notes: "Lesson Notes & Annotations",
    archive: "My Study Archive",
    subjects: "Subjects & Sciences",
    settings: "Study Settings",
  };

  const renderBookCard = (science: ScienceData, book: BookData) => {
    const totalLessons = countBookLessons(book);
    const completedLessons = countBookCompletions(state.completedLessons, science.id, book.id);
    const progress = totalLessons > 0 ? Math.min(100, Math.round(completedLessons / totalLessons * 100)) : 0;
    const languageEntries = Object.entries(book.languages).filter(([, data]) => Boolean(data));
    const teacherCount = languageEntries.reduce((sum, [, data]) => sum + (data?.tracks.length ?? 0), 0);

    return (
      <article key={`${science.id}:${book.id}`} className="dashboard-book-card">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="dashboard-overline">{science.title}</p>
            <h3 className="font-display text-lg text-[#EFE5D2] mt-1">{book.title}</h3>
            <p className="font-body text-xs text-[#EFE5D2]/55 mt-1">{book.subtitle}</p>
          </div>
          <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39] text-right shrink-0">
            {book.arabicTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4">
          {languageEntries.map(([language]) => (
            <span key={language} className="dashboard-language-chip">{languageLabel(language)}</span>
          ))}
          <span className="dashboard-language-chip">{teacherCount} teacher{teacherCount === 1 ? "" : "s"}</span>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-3 text-[11px] font-body text-[#EFE5D2]/65 mb-2">
            <span>Study progress</span>
            <span className="tabular-nums">{completedLessons} / {totalLessons} lectures · {progress}%</span>
          </div>
          <div className="dashboard-progress-track">
            <div className="dashboard-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <button onClick={() => onOpenScience(science.id, false, book.id)} className="dashboard-open-button mt-5">
          Open Book Dashboard <ArrowRight size={14} />
        </button>
      </article>
    );
  };

  const renderScienceCards = () => (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      {filteredSciences.map((science) => (
        science.books.length > 0
          ? science.books.map((book) => renderBookCard(science, book))
          : (
            <article key={science.id} className="dashboard-book-card dashboard-book-card--placeholder">
              <p className="dashboard-overline">Subject · Not yet populated</p>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl text-[#EFE5D2] mt-2">{science.title}</h3>
                <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39]">{science.arabicTitle}</span>
              </div>
              <p className="font-body text-xs leading-relaxed text-[#EFE5D2]/55 mt-3">
                {science.description ?? "Books, teachers, lecture playlists, and PDFs will be added here."}
              </p>
              <span className="dashboard-coming-soon mt-5">Coming soon</span>
            </article>
          )
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#0D0D0D] text-[#EFE5D2] overflow-y-auto">
      <div className="dashboard-shell min-h-full">
        <aside className="dashboard-sidebar">
          <div className="dashboard-sidebar__heading">
            <span className="dashboard-sidebar__eyebrow">Al-Baṣīrah</span>
            <span className="font-display text-xl text-[#EFE5D2]">Study Space</span>
            <span className="font-arabic text-sm text-[#C28D39]" lang="ar" dir="rtl">مساحة الدراسة</span>
          </div>

          <nav className="dashboard-nav" aria-label="Dashboard navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`dashboard-nav__item ${section === item.id ? "dashboard-nav__item--active" : ""}`}
                aria-current={section === item.id ? "page" : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="dashboard-sidebar__footer">
            <div className="dashboard-sidebar__status">
              <span className="dashboard-status-dot" />
              <span>Progress saved locally</span>
            </div>
            <button onClick={onClose} className="dashboard-nav__item dashboard-nav__item--back">
              <ArrowRight size={16} className="rotate-180" />
              <span>Return to Library</span>
            </button>
          </div>
        </aside>

        <main className="dashboard-main">
          <header className="dashboard-topbar">
            <div>
              <p className="dashboard-overline">Student Progress & Curriculum</p>
              <h1 className="font-display text-2xl sm:text-3xl text-[#EFE5D2] mt-1">{sectionTitle[section]}</h1>
            </div>
            <div className="flex items-center gap-2"><button onClick={() => setSection("archive")} className="dashboard-filter inline-flex items-center gap-2"><Search size={13}/> Search <kbd className="text-[10px] opacity-60">Ctrl/⌘K</kbd></button><button onClick={onClose} className="dashboard-close-button" aria-label="Close dashboard">
              <X size={17} />
            </button></div>
          </header>

          {section === "dashboard" && (
            <div className="dashboard-content space-y-5">
              <section className="grid grid-cols-1 md:grid-cols-3 gap-3" aria-label="Study summary">
                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-card__label"><CheckCircle2 size={14} /> Lectures completed</span>
                  <div className="dashboard-stat-card__value">{completed}<span> / {total}</span></div>
                  <div className="dashboard-progress-track mt-3">
                    <div className="dashboard-progress-fill" style={{ width: `${overallPercent}%` }} />
                  </div>
                  <p className="dashboard-stat-card__hint">{overallPercent}% of populated curriculum lectures</p>
                </article>
                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-card__label"><NotebookPen size={14} /> Notes & annotations</span>
                  <div className="dashboard-stat-card__value">{allNotesCount}</div>
                  <p className="dashboard-stat-card__hint">{generalNotesCount} lesson notes · {timestampedNotesCount} pinned · {pdfAnnotationsCount} PDF marks</p>
                </article>
                <article className="dashboard-stat-card">
                  <span className="dashboard-stat-card__label"><Activity size={14} /> Active books</span>
                  <div className="dashboard-stat-card__value">{activeBooksCount}<span> / {populatedBooks.length}</span></div>
                  <p className="dashboard-stat-card__hint">Books with saved study activity</p>
                </article>
              </section>

              <section className="dashboard-resume-card">
                <div className="min-w-0 flex-1">
                  <p className="dashboard-overline">Continue studying</p>
                  <h2 className="font-display text-xl sm:text-2xl text-[#EFE5D2] mt-2">{resumeBookTitle}</h2>
                  <p className="font-body text-xs sm:text-sm text-[#EFE5D2]/65 mt-1">{resumeDescription}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    <span className="dashboard-resume-pill"><BookOpen size={12} /> {resumeLesson}</span>
                    {lastTrack && <span className="dashboard-resume-pill"><MessageSquareText size={12} /> {lastTrack.label}</span>}
                  </div>
                </div>
                <button
                  onClick={() => resumeScienceId && onOpenScience(resumeScienceId, true, lastBook?.id ?? defaultResume?.book.id)}
                  disabled={!resumeScienceId}
                  className="dashboard-resume-button shrink-0"
                >
                  <span>{lastBook && lastScience ? "Resume lesson" : "Start studying"}</span>
                  <ArrowRight size={15} />
                </button>
              </section>

              <section>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
                  <div>
                    <p className="dashboard-overline">Your learning path</p>
                    <h2 className="font-display text-xl text-[#EFE5D2] mt-1">Curriculum & Books</h2>
                  </div>
                  <button onClick={() => setSection("subjects")} className="dashboard-text-link">
                    All subjects <ArrowRight size={13} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <button onClick={() => setScienceFilter("all")} className={`dashboard-filter ${scienceFilter === "all" ? "dashboard-filter--active" : ""}`}>All sciences</button>
                  {sciences.map((science) => (
                    <button key={science.id} onClick={() => setScienceFilter(science.id)} className={`dashboard-filter ${scienceFilter === science.id ? "dashboard-filter--active" : ""}`}>
                      {science.title}
                    </button>
                  ))}
                </div>
                {renderScienceCards()}
              </section>
            </div>
          )}

          {section === "subjects" && (
            <div className="dashboard-content">
              <div className="mb-4">
                <p className="font-body text-sm text-[#EFE5D2]/65">Browse the sciences and open a populated book dashboard. Subjects without structured material are marked as coming soon.</p>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                <button onClick={() => setScienceFilter("all")} className={`dashboard-filter ${scienceFilter === "all" ? "dashboard-filter--active" : ""}`}>All sciences</button>
                {sciences.map((science) => (
                  <button key={science.id} onClick={() => setScienceFilter(science.id)} className={`dashboard-filter ${scienceFilter === science.id ? "dashboard-filter--active" : ""}`}>
                    {science.title}
                  </button>
                ))}
              </div>
              {renderScienceCards()}
            </div>
          )}

          {section === "archive" && <StudyArchive sciences={sciences} onOpenBook={(scienceId, bookId) => onOpenScience(scienceId, false, bookId)} />}



          {section === "notes" && (
            <div className="dashboard-content space-y-5">
              <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <article className="dashboard-stat-card"><span className="dashboard-stat-card__label"><FileText size={14} /> General notes</span><div className="dashboard-stat-card__value">{generalNotesCount}</div></article>
                <article className="dashboard-stat-card"><span className="dashboard-stat-card__label"><Clock3 size={14} /> Timestamped notes</span><div className="dashboard-stat-card__value">{timestampedNotesCount}</div></article>
                <article className="dashboard-stat-card"><span className="dashboard-stat-card__label"><MessageSquareText size={14} /> PDF annotations</span><div className="dashboard-stat-card__value">{pdfAnnotationsCount}</div></article>
              </section>

              <section className="dashboard-notes-section">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="font-display text-xl text-[#EFE5D2]">Lesson notes</h2>
                  <span className="dashboard-muted-label">{generalNotes.length} saved</span>
                </div>
                {generalNotes.length ? generalNotes.map(([key, note]) => {
                  const [scienceId, bookId, trackId, lessonNumber] = key.split(":");
                  const book = bookById(sciences, scienceId ?? "", bookId ?? "");
                  return (
                    <article key={key} className="dashboard-note-card">
                      <p className="dashboard-overline">{scienceLabel(sciences, scienceId ?? "")} · {book?.title ?? bookId} · {trackId}</p>
                      <p className="font-body text-sm text-[#EFE5D2]/85 whitespace-pre-wrap mt-2">{note}</p>
                      <span className="dashboard-note-meta">Lesson {lessonNumber}</span>
                    </article>
                  );
                }) : <p className="dashboard-empty-state">Your general lesson notes will appear here.</p>}
              </section>

              <section className="dashboard-notes-section">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="font-display text-xl text-[#EFE5D2]">Pinned lecture moments</h2>
                  <span className="dashboard-muted-label">{timestampedNotes.length} saved</span>
                </div>
                {timestampedNotes.length ? timestampedNotes.map(({ key, note }) => (
                  <article key={note.id} className="dashboard-note-card">
                    <p className="dashboard-overline">{key}</p>
                    <p className="font-body text-sm text-[#EFE5D2]/85 mt-2">{note.text}</p>
                    <span className="dashboard-note-meta">{note.formattedTime ?? "Lecture timestamp not set"}</span>
                  </article>
                )) : <p className="dashboard-empty-state">Pinned notes linked to lecture timestamps will appear here.</p>}
              </section>

              <section className="dashboard-notes-section">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="font-display text-xl text-[#EFE5D2]">PDF annotations</h2>
                  <span className="dashboard-muted-label">{pdfAnnotationsCount} marks</span>
                </div>
                {pdfAnnotationGroups.length ? pdfAnnotationGroups.map(({ filename, label, annotations }) => (
                  <article key={filename} className="dashboard-note-card">
                    <p className="font-body text-sm text-[#EFE5D2] break-all">{label}</p>
                    <span className="dashboard-note-meta">{annotations.length} annotation{annotations.length === 1 ? "" : "s"}</span>
                  </article>
                )) : <p className="dashboard-empty-state">Highlights, underlines, and page-positioned text boxes will appear here.</p>}
              </section>
            </div>
          )}

          {section === "settings" && (
            <div className="dashboard-content max-w-3xl space-y-4">
              <article className="dashboard-settings-card">
                <p className="dashboard-overline">Storage</p>
                <h2 className="font-display text-xl text-[#EFE5D2] mt-2">This browser</h2>
                <p className="font-body text-sm text-[#EFE5D2]/65 mt-2 leading-relaxed">
                  Study progress, notes, lecture timestamps, and PDF annotations are saved to this browser's local storage. They are not currently synced to a remote account.
                </p>
                <div className="dashboard-settings-row"><span>Storage key</span><code>alBasirah_state_v4</code></div>
                <div className="dashboard-settings-row"><span>Current schema</span><strong>Version 4</strong></div>
                <div className="dashboard-settings-row"><span>Populated curriculum lectures</span><strong>{totalCurriculumLessons}</strong></div>
              </article>
              <article className="dashboard-settings-card">
                <p className="dashboard-overline">Language availability</p>
                <h2 className="font-display text-xl text-[#EFE5D2] mt-2">Book-specific languages</h2>
                <p className="font-body text-sm text-[#EFE5D2]/65 mt-2 leading-relaxed">
                  Each book exposes only the languages that have a PDF and at least one teacher track in its curriculum data. The Study View hides the language selector when only one language is available.
                </p>
              </article>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
