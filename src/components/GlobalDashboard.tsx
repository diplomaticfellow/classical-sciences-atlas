import React from "react";
import { X, Clock, BookOpen, MessageSquare, RotateCcw, Play } from "lucide-react";
import { useStudyState } from "@/hooks/useStudyState3";
import { getTotalAqidahLessons } from "@/data/curriculum";

interface GlobalDashboardProps {
  onClose: () => void;
  onResume?: () => void;
}

export function GlobalDashboard({ onClose, onResume }: GlobalDashboardProps) {
  const { state, isLoaded, getOverallProgress } = useStudyState();

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0D0D0D]/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#0D0D0D] border border-[#362822] p-8 max-w-md w-full shadow-2xl">
          <p className="font-body text-[#EFE5D2]/80 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const totalCurriculumLessons = getTotalAqidahLessons();
  const { completed, total } = getOverallProgress(totalCurriculumLessons);
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const totalNotes = Object.values(state.timestampedNotes).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const totalAnnotations = Object.values(state.pdfAnnotations).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  const hasProgress =
    completed > 0 || totalNotes > 0 || totalAnnotations > 0 || state.lastPosition !== null;
  const lastUpdatedMins = Math.floor((Date.now() - state.lastUpdated) / 1000 / 60);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D0D0D]/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Study Dashboard"
    >
      <div className="bg-[#0D0D0D] border border-[#362822] p-7 max-w-md w-full shadow-2xl relative">
        {/* Top gold accent line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#710912] via-[#C28D39] to-[#710912]" />

        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#362822]">
          <div>
            <p className="font-body text-[10px] uppercase tracking-[0.16em] text-[#C28D39]">
              Al-Baṣīrah · Progress
            </p>
            <h2 className="font-display text-2xl text-[#EFE5D2] font-normal tracking-tight mt-0.5">
              Study Dashboard
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 border border-[#362822] hover:border-[#C28D39] text-[#EFE5D2]/70 hover:text-[#EFE5D2] transition-colors cursor-pointer"
            aria-label="Close dashboard"
          >
            <X size={16} />
          </button>
        </div>

        {!hasProgress ? (
          <div className="text-center py-8 border border-[#362822] bg-[#16110E] px-4">
            <BookOpen size={34} className="mx-auto text-[#C28D39]/70 mb-3" strokeWidth={1.3} />
            <p className="font-display text-lg text-[#EFE5D2]">No study sessions yet</p>
            <p className="font-body text-xs text-[#EFE5D2]/60 mt-1">
              Open a volume and begin a lesson to record your progress, notes, and annotations.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {/* Overall Progress */}
            <div className="bg-[#16110E] border border-[#362822] p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <BookOpen size={15} className="text-[#C28D39]" />
                  <span className="font-body text-[11px] uppercase tracking-[0.12em] text-[#C28D39] font-medium">
                    Curriculum Progress
                  </span>
                </div>
                <span className="font-display text-2xl text-[#EFE5D2]">{completionPercent}%</span>
              </div>
              <p className="font-body text-xs text-[#EFE5D2]/70 mb-3">
                {completed} of {total} lessons completed
              </p>
              <div className="h-1.5 bg-[#362822] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#710912] to-[#C28D39] transition-all duration-500"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>

            {/* Notes & Annotations */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#16110E] border border-[#362822] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Clock size={14} className="text-[#C28D39]" />
                  <span className="font-body text-[10px] uppercase tracking-[0.1em] text-[#EFE5D2]/70">
                    Pinned Notes
                  </span>
                </div>
                <div className="font-display text-2xl text-[#EFE5D2]">{totalNotes}</div>
                <p className="font-body text-[11px] text-[#EFE5D2]/55 mt-0.5">lecture timestamps</p>
              </div>

              <div className="bg-[#16110E] border border-[#362822] p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <MessageSquare size={14} className="text-[#C28D39]" />
                  <span className="font-body text-[10px] uppercase tracking-[0.1em] text-[#EFE5D2]/70">
                    PDF Marks
                  </span>
                </div>
                <div className="font-display text-2xl text-[#EFE5D2]">{totalAnnotations}</div>
                <p className="font-body text-[11px] text-[#EFE5D2]/55 mt-0.5">
                  saved on PDF pages
                </p>
              </div>
            </div>

            {/* Resume Position */}
            {state.lastPosition && (
              <div className="bg-[#16110E] border border-[#362822] p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <RotateCcw size={14} className="text-[#C28D39]" />
                    <span className="font-body text-[10px] uppercase tracking-[0.12em] text-[#C28D39]">
                      Last Session
                    </span>
                  </div>
                  <span className="font-body text-[11px] text-[#EFE5D2]/60">
                    {lastUpdatedMins < 1 ? "Just now" : `${lastUpdatedMins} min ago`}
                  </span>
                </div>
                <p className="font-display text-sm text-[#EFE5D2]">
                  Lesson {state.lastPosition.lessonIndex + 1} · {state.lastPosition.trackId}
                </p>
                {onResume && (
                  <button
                    onClick={onResume}
                    className="mt-3 w-full py-2 px-3 bg-[#710912] hover:bg-[#8a0d18] border border-[#C28D39]/40 text-[#EFE5D2] font-body text-xs uppercase tracking-[0.1em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play size={13} />
                    Resume Where You Left Off
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-5 py-2.5 px-4 bg-[#362822]/60 hover:bg-[#362822] text-[#EFE5D2] font-body text-xs uppercase tracking-[0.12em] transition-colors border border-[#362822] hover:border-[#C28D39]/50 cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
}
