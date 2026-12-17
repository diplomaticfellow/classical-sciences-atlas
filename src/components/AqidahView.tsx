import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { StudyBoard2 } from "./StudyBoard2";
import { useStudyState } from "@/hooks/useStudyState3";
import { getAqidahScience, type BookData } from "@/data/curriculum";

interface AqidahViewProps {
  onBack: () => void;
  onDashboard: () => void;
  initialOpenStudyBoard?: boolean;
}

export function AqidahView({
  onBack,
  onDashboard,
  initialOpenStudyBoard = false,
}: AqidahViewProps) {
  const { state, isLoaded, getCompletedCount, setActiveStage } = useStudyState();
  const aqidahScience = getAqidahScience();
  const books = useMemo(() => aqidahScience?.books ?? [], [aqidahScience]);

  const [selectedBookId, setSelectedBookId] = useState<string | null>(() => {
    if (initialOpenStudyBoard) {
      return state.lastPosition?.bookId ?? books[0]?.id ?? null;
    }
    return null;
  });

  useEffect(() => {
    if (initialOpenStudyBoard && isLoaded && !selectedBookId) {
      setSelectedBookId(state.lastPosition?.bookId ?? books[0]?.id ?? null);
    }
  }, [initialOpenStudyBoard, isLoaded, selectedBookId, state.lastPosition, books]);

  const activeStage = state.activeStage["aqidah"] ?? 1;

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex items-center justify-center font-display">
        Loading ʿAqīdah library...
      </div>
    );
  }

  const selectedBook: BookData | undefined = selectedBookId
    ? (books.find((b) => b.id === selectedBookId) ?? books[0])
    : undefined;

  if (selectedBookId && selectedBook) {
    return (
      <StudyBoard2
        scienceId="aqidah"
        bookId={selectedBook.id}
        bookTitle={selectedBook.title}
        arabicTitle={selectedBook.arabicTitle}
        pdfs={selectedBook.pdfs}
        tracks={selectedBook.tracks}
        onBack={() => setSelectedBookId(null)}
        onDashboard={onDashboard}
      />
    );
  }

  const stageDescriptions: Record<number, { title: string; subtitle: string }> = {
    1: {
      title: "Stage 1 — Foundation",
      subtitle: "Begin with the three fundamental principles and the greatest pillar of tawḥīd.",
    },
    2: {
      title: "Stage 2 — Deepening",
      subtitle:
        "Aʿlām as-Sunnah al-Manshūrah, Maʿārij al-Qabūl, and Sullam al-Wuṣūl — video tracks coming soon.",
    },
    3: {
      title: "Stage 3 — Intermediate Texts",
      subtitle:
        "Al-ʿAqīdah al-Wāsiṭiyyah, al-Ḥamawiyyah, and Lumʿat al-Iʿtiqād — video tracks coming soon.",
    },
    4: {
      title: "Stage 4 — Mastery",
      subtitle:
        "At-Tadmuriyyah, al-ʿAqīdah al-Ṭaḥāwiyyah, and al-Saffārīniyyah — video tracks coming soon.",
    },
  };

  const stageMeta = stageDescriptions[activeStage] ?? stageDescriptions[1]!;

  return (
    <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="border-b border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-body text-[#C28D39] hover:text-[#EFE5D2] transition-colors cursor-pointer"
        >
          <ArrowLeft size={15} /> Return to Library
        </button>

        <div className="flex items-center gap-3">
          <h1 className="font-display text-xl text-[#EFE5D2] font-normal tracking-tight">
            ʿAqīdah
          </h1>
          <span className="text-[#362822]">·</span>
          <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39]">
            العَقِيدَة
          </span>
        </div>

        <button
          onClick={onDashboard}
          className="px-4 py-1.5 border border-[#C28D39]/45 bg-[#710912] hover:bg-[#8a0d18] text-[#EFE5D2] font-body text-[11px] uppercase tracking-[0.12em] font-medium transition-colors cursor-pointer"
        >
          Dashboard
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto editorial-scroll bg-[#0D0D0D] p-6 sm:p-8">
        <div className="max-w-5xl mx-auto">
          {/* Volume Intro */}
          <div className="mb-8 border-b border-[#362822] pb-6">
            <p className="font-body text-[10px] uppercase tracking-[0.18em] text-[#C28D39] mb-2">
              Volume 01 · Creed &amp; Theology
            </p>
            <h2 className="font-display text-3xl text-[#EFE5D2] font-normal tracking-tight mb-2">
              The Science of Creed
            </h2>
            <p className="font-body text-sm text-[#EFE5D2]/70 max-w-2xl leading-relaxed">
              The foundation of worship — knowing Allah, His rights, and the articles of sound
              belief across four progressive stages.
            </p>
          </div>

          {/* Stage Tabs */}
          <div className="flex flex-wrap gap-2 mb-8 border-b border-[#362822] pb-4" role="tablist">
            {[1, 2, 3, 4].map((stage) => {
              const isActive = activeStage === stage;
              return (
                <button
                  key={stage}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveStage("aqidah", stage)}
                  className={`px-4 py-2 text-xs font-body uppercase tracking-[0.12em] transition-all cursor-pointer border ${
                    isActive
                      ? "bg-[#710912] border-[#C28D39] text-[#EFE5D2]"
                      : "bg-[#16110E] border-[#362822] text-[#EFE5D2]/70 hover:border-[#C28D39]/60 hover:text-[#EFE5D2]"
                  }`}
                >
                  Stage {stage}
                </button>
              );
            })}
          </div>

          {/* Stage Content */}
          {activeStage === 1 ? (
            <div className="bg-[#14100E] border border-[#362822] p-6">
              <div className="mb-6">
                <h3 className="font-display text-xl text-[#C28D39] font-normal mb-1">
                  {stageMeta.title}
                </h3>
                <p className="font-body text-xs text-[#EFE5D2]/70">{stageMeta.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {books.map((book) => (
                  <button
                    key={book.id}
                    onClick={() => setSelectedBookId(book.id)}
                    className="p-6 bg-[#0D0D0D] border border-[#362822] hover:border-[#C28D39] transition-all group text-left cursor-pointer relative"
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h4 className="font-display text-lg text-[#EFE5D2] group-hover:text-[#C28D39] transition-colors">
                          {book.title}
                        </h4>
                        <p className="font-body text-xs text-[#EFE5D2]/65 mt-0.5">
                          {book.subtitle}
                        </p>
                      </div>
                      <span lang="ar" dir="rtl" className="font-arabic text-xl text-[#C28D39]">
                        {book.arabicTitle}
                      </span>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#362822] space-y-3">
                      {(["en", "ar"] as const).map((lang) => {
                        const langTracks = book.tracks[lang] ?? [];
                        if (langTracks.length === 0) return null;
                        return (
                          <div key={lang} className="space-y-1.5">
                            <span className="font-body text-[10px] uppercase tracking-[0.14em] text-[#C28D39] block">
                              {lang === "en" ? "English Explanations" : "الشروح العربية"}
                            </span>
                            {langTracks.map((track) => {
                              const completed = getCompletedCount("aqidah", book.id, track.id);
                              const total = track.lessons.length;
                              const percentage =
                                total > 0 ? Math.round((completed / total) * 100) : 0;
                              return (
                                <div key={track.id} className="flex items-center gap-3 text-xs">
                                  <span className="font-body text-[#EFE5D2]/80 flex-1 truncate">
                                    {track.label}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <div className="w-20 h-1.5 bg-[#362822] overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-[#710912] to-[#C28D39] transition-all"
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                    <span className="font-body text-[11px] text-[#EFE5D2]/60 w-10 text-right tabular-nums">
                                      {completed}/{total}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#362822]/70 flex items-center justify-between text-[11px] font-body uppercase tracking-[0.12em] text-[#C28D39]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen size={13} /> Open Study Board
                      </span>
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-[#14100E] border border-[#362822] p-6">
              <h3 className="font-display text-xl text-[#C28D39] font-normal mb-2">
                {stageMeta.title}
              </h3>
              <p className="font-body text-sm text-[#EFE5D2]/70">{stageMeta.subtitle}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
