import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { StudyBoard2 } from "./StudyBoard2";
import { useStudyState } from "@/hooks/useStudyState3";
import { getScienceById, type BookData } from "@/data/curriculum";

interface AqidahViewProps {
  scienceId?: string;
  initialBookId?: string;
  onBack: () => void;
  onDashboard: () => void;
  initialOpenStudyBoard?: boolean;
}

export function AqidahView({
  scienceId = "aqidah",
  initialBookId,
  onBack,
  onDashboard,
  initialOpenStudyBoard = false,
}: AqidahViewProps) {
  const { state, isLoaded, getCompletedCount, setActiveStage } = useStudyState();
  const science = useMemo(() => getScienceById(scienceId), [scienceId]);
  const books = useMemo(() => science?.books ?? [], [science]);
  // Resolve the resume target once after localStorage hydration. Keep the ref
  // set when the user returns from Study View so it does not auto-open again.
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [activeSubScience, setActiveSubScience] = useState("all");
  const resumeResolvedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || resumeResolvedRef.current) return;
    if (initialOpenStudyBoard) {
      resumeResolvedRef.current = true;
      const lastBook =
        state.lastPosition?.scienceId === scienceId ? state.lastPosition.bookId : undefined;
      setSelectedBookId(lastBook ?? initialBookId ?? books[0]?.id ?? null);
      return;
    }
    if (initialBookId) {
      resumeResolvedRef.current = true;
      setSelectedBookId(initialBookId);
    }
  }, [initialOpenStudyBoard, isLoaded, state.lastPosition, books, scienceId, initialBookId]);

  const activeStage = state.activeStage[scienceId] ?? 1;

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex items-center justify-center font-display">
        Loading curriculum...
      </div>
    );
  }

  if (!science) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] p-8 font-body">
        <button onClick={onBack} className="text-[#C28D39] mb-5 cursor-pointer">
          <ArrowLeft size={15} className="inline mr-2" /> Return to Library
        </button>
        This science has not been added to the curriculum catalogue.
      </div>
    );
  }

  const selectedBook: BookData | undefined = selectedBookId
    ? books.find((book) => book.id === selectedBookId)
    : undefined;
  const visibleBooks = initialBookId
    ? books.filter((book) => book.id === initialBookId)
    : books;
  const stageBooks = visibleBooks.filter((book) =>
    book.stage === activeStage && (activeSubScience === "all" || book.subScienceId === activeSubScience),
  );

  if (selectedBook) {
    return (
      <StudyBoard2
        scienceId={science.id}
        bookId={selectedBook.id}
        bookTitle={selectedBook.title}
        arabicTitle={selectedBook.arabicTitle}
        languages={selectedBook.languages}
        onBack={() => setSelectedBookId(null)}
        onDashboard={onDashboard}
      />
    );
  }

  const genericStageDescriptions: Record<number, { title: string; subtitle: string }> = {
    1: { title: "Stage 1 — Foundation", subtitle: "Begin with the introductory texts and explanations in this science." },
    2: { title: "Stage 2 — Deepening", subtitle: "Build on the foundational texts with more detailed study and explanation." },
    3: { title: "Stage 3 — Intermediate Texts", subtitle: "Study the intermediate texts and consolidate the principles of the science." },
    4: { title: "Stage 4 — Mastery", subtitle: "Progress to advanced works and sustained reference-level study." },
  };
  const aqidahStageDescriptions: Record<number, { title: string; subtitle: string }> = {
    1: { title: "Stage 1 — Foundation", subtitle: "Begin with the three fundamental principles and the greatest pillar of tawḥīd." },
    2: { title: "Stage 2 — Deepening", subtitle: "Aʿlām as-Sunnah al-Manshūrah, Maʿārij al-Qabūl, and Sullam al-Wuṣūl — video tracks coming soon." },
    3: { title: "Stage 3 — Intermediate Texts", subtitle: "Al-ʿAqīdah al-Wāsiṭiyyah, al-Ḥamawiyyah, and Lumʿat al-Iʿtiqād — video tracks coming soon." },
    4: { title: "Stage 4 — Mastery", subtitle: "At-Tadmuriyyah, al-ʿAqīdah al-Ṭaḥāwiyyah, and al-Saffārīniyyah — video tracks coming soon." },
  };
  const stageDescriptions = science.id === "aqidah" ? aqidahStageDescriptions : genericStageDescriptions;
  const stageMeta = stageDescriptions[activeStage] ?? stageDescriptions[1]!;

  return (
    <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex flex-col overflow-hidden">
      <header className="border-b border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between gap-4">
        <button onClick={onBack} className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-body text-[#C28D39] hover:text-[#EFE5D2] transition-colors cursor-pointer">
          <ArrowLeft size={15} /> Return to Library
        </button>
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-display text-xl text-[#EFE5D2] font-normal tracking-tight">{science.title}</h1>
          <span className="text-[#362822]">·</span>
          <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39]">{science.arabicTitle}</span>
        </div>
        <button onClick={onDashboard} className="px-4 py-1.5 border border-[#C28D39]/45 bg-[#710912] hover:bg-[#8a0d18] text-[#EFE5D2] font-body text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer">
          Dashboard
        </button>
      </header>

      <div className="flex-1 overflow-y-auto editorial-scroll bg-[#0D0D0D] p-6 sm:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8 border-b border-[#362822] pb-6">
            <p className="font-body text-[10px] uppercase tracking-[0.18em] text-[#C28D39] mb-2">Curriculum · Stage {activeStage}</p>
            <h2 className="font-display text-3xl text-[#EFE5D2] font-normal tracking-tight mb-2">{science.title}</h2>
            <p className="font-body text-sm text-[#EFE5D2]/70 max-w-2xl leading-relaxed">
              {science.description ?? "A structured path through the classical texts and explanations of this science."}
            </p>
          </div>

          {science.subSciences && science.subSciences.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filter by sub-science">
              <button onClick={() => setActiveSubScience("all")} className={`px-3 py-1.5 text-xs border ${activeSubScience === "all" ? "bg-[#710912] border-[#C28D39] text-[#EFE5D2]" : "border-[#362822] text-[#EFE5D2]/70"}`}>All sub-sciences</button>
              {science.subSciences.map((sub) => <button key={sub.id} onClick={() => setActiveSubScience(sub.id)} className={`px-3 py-1.5 text-xs border ${activeSubScience === sub.id ? "bg-[#710912] border-[#C28D39] text-[#EFE5D2]" : "border-[#362822] text-[#EFE5D2]/70"}`}>{sub.title}</button>)}
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-8 border-b border-[#362822] pb-4" role="tablist" aria-label="Curriculum stage">
            {[1, 2, 3, 4].map((stage) => {
              const active = activeStage === stage;
              return (
                <button key={stage} role="tab" aria-selected={active} onClick={() => setActiveStage(science.id, stage)}
                  className={`px-4 py-2 text-xs font-body uppercase tracking-[0.12em] transition-all cursor-pointer border ${
                    active ? "bg-[#710912] border-[#C28D39] text-[#EFE5D2]" : "bg-[#16110E] border-[#362822] text-[#EFE5D2]/70 hover:border-[#C28D39]/60 hover:text-[#EFE5D2]"
                  }`}>
                  Stage {stage}
                </button>
              );
            })}
          </div>

          <div className="bg-[#14100E] border border-[#362822] p-6">
            <div className="mb-6">
              <h3 className="font-display text-xl text-[#C28D39] font-normal mb-1">{stageMeta.title}</h3>
              <p className="font-body text-xs text-[#EFE5D2]/70">{stageMeta.subtitle}</p>
            </div>

            {stageBooks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stageBooks.map((book) => {
                  const languageEntries = Object.entries(book.languages);
                  const teacherCount = languageEntries.reduce((sum, [, data]) => sum + (data?.tracks.length ?? 0), 0);
                  return (
                    <button key={book.id} onClick={() => setSelectedBookId(book.id)}
                      className="p-6 bg-[#0D0D0D] border border-[#362822] hover:border-[#C28D39] transition-all group text-left cursor-pointer relative">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h4 className="font-display text-lg text-[#EFE5D2] group-hover:text-[#C28D39] transition-colors">{book.title}</h4>
                          <p className="font-body text-xs text-[#EFE5D2]/65 mt-0.5">{book.subtitle}</p>
                        </div>
                        <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39]">{book.arabicTitle}</span>
                      </div>
                      <div className="mt-5 pt-4 border-t border-[#362822] space-y-3">
                        {languageEntries.map(([lang, data]) => {
                          if (!data) return null;
                          return (
                            <div key={lang} className="space-y-1.5">
                              <span className="font-body text-[10px] uppercase tracking-[0.14em] text-[#C28D39] block">
                                {lang === "english" ? "English Explanations" : "الشروح العربية"}
                              </span>
                              {data.tracks.map((track) => {
                                const done = getCompletedCount(science.id, book.id, track.id);
                                const total = track.lessons.length;
                                const pct = total ? Math.round((done / total) * 100) : 0;
                                return (
                                  <div key={track.id} className="flex items-center gap-3 text-xs">
                                    <span className="font-body text-[#EFE5D2]/80 flex-1 truncate">{track.label}</span>
                                    <div className="flex items-center gap-2">
                                      <div className="w-20 h-1.5 bg-[#362822] overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-[#710912] to-[#C28D39] transition-all" style={{ width: `${pct}%` }} />
                                      </div>
                                      <span className="font-body text-[11px] text-[#EFE5D2]/60 w-10 text-right tabular-nums">{done}/{total}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#362822]/70 flex items-center justify-between text-[11px] font-body uppercase tracking-[0.12em] text-[#C28D39]">
                        <span className="inline-flex items-center gap-1.5"><BookOpen size={13} /> Open Study Board</span>
                        <span className="group-hover:translate-x-1 transition-transform">→</span>
                      </div>
                      <p className="mt-2 text-[10px] font-body text-[#EFE5D2]/45">
                        {teacherCount} teacher track{teacherCount === 1 ? "" : "s"} · {languageEntries.length} language{languageEntries.length === 1 ? "" : "s"}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-[#362822] bg-[#0D0D0D] px-5 py-8 text-center">
                <p className="font-display text-lg text-[#EFE5D2]">Curriculum entries coming soon</p>
                <p className="font-body text-xs text-[#EFE5D2]/55 mt-1">Books, teachers, lessons, and PDF editions will appear here when their data is added.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
