import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Book, Explanation, Lesson } from "@/data/stage1-aqidah";
import { cn } from "@/lib/utils";

interface StudyModalProps {
  book: Book;
  onClose: () => void;
}

export function StudyModal({ book, onClose }: StudyModalProps) {
  const [language, setLanguage] = useState<"en" | "ar">("en");
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [completed, setCompleted] = useState<Record<string, boolean[]>>(() => {
    try {
      const stored = localStorage.getItem("study-progress");
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("study-progress", JSON.stringify(completed));
  }, [completed]);

  // Get current explanation based on selected language
  const currentExplanation = book.explanations.find(
    (exp) => exp.language === language
  );
  if (!currentExplanation) return null;

  const currentLesson = currentExplanation.lessons[currentLessonIndex];
  const totalLessons = currentExplanation.lessons.length;

  // Track progress for this specific explanation
  const progressKey = `${book.id}__${language}`;
  const lessonProgress = completed[progressKey] || new Array(totalLessons).fill(false);

  const toggleLessonComplete = (index: number) => {
    setCompleted((prev) => {
      const updated = { ...prev };
      const current = updated[progressKey] || new Array(totalLessons).fill(false);
      current[index] = !current[index];
      updated[progressKey] = current;
      return updated;
    });
  };

  const completedCount = lessonProgress.filter(Boolean).length;
  const progressPercent = Math.round((completedCount / totalLessons) * 100);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && currentLessonIndex < totalLessons - 1) {
        setCurrentLessonIndex((prev) => prev + 1);
      }
      if (e.key === "ArrowLeft" && currentLessonIndex > 0) {
        setCurrentLessonIndex((prev) => prev - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentLessonIndex, totalLessons, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm">
      <div
        ref={modalRef}
        className="h-full w-full overflow-y-auto bg-gradient-to-b from-slate-50 to-slate-100"
      >
        {/* Header Bar */}
        <div className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-4 px-6 py-4">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 transition-colors hover:text-slate-900"
              aria-label="Close study view"
            >
              <ArrowLeft size={18} /> Back
            </button>

            <div className="flex items-center gap-6">
              {/* Language Toggle */}
              <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
                {["en", "ar"].map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      setLanguage(lang as "en" | "ar");
                      setCurrentLessonIndex(0);
                    }}
                    className={cn(
                      "px-4 py-2 rounded font-medium text-sm transition-all",
                      language === lang
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {lang === "en" ? "English" : "العربية"}
                  </button>
                ))}
              </div>

              {/* Progress */}
              <div className="text-right">
                <div className="text-xs font-medium text-slate-600">Progress</div>
                <div className="text-sm font-bold text-slate-900">
                  {completedCount}/{totalLessons}
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-1 w-full bg-slate-200">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-teal-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Main Content */}
        <div className="mx-auto max-w-4xl px-6 py-8">
          {/* Book Title Section */}
          <div className="mb-8 border-b border-slate-200 pb-6">
            <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
              Stage 1 · ʿAqīdah
            </div>
            <h1 className="mb-1 font-['Space_Grotesk'] text-4xl font-bold text-slate-900">
              {book.title}
            </h1>
            <p className="mb-3 text-lg text-slate-600 font-['Space_Grotesk']">
              {book.arabicTitle}
            </p>
            <p className="text-sm text-slate-700 leading-relaxed max-w-2xl">
              {book.note}
            </p>
            <div className="mt-4 flex gap-3">
              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
                  book.badge === "memorize"
                    ? "bg-purple-100 text-purple-700"
                    : book.badge === "study"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-amber-100 text-amber-700"
                )}
              >
                <span className="inline-block h-2 w-2 rounded-full bg-current" />
                {book.badge}
              </span>
            </div>
          </div>

          {/* Video Player */}
          <div className="mb-8 overflow-hidden rounded-lg bg-black shadow-lg">
            {currentLesson?.videoId ? (
              <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
                <iframe
                  key={currentLesson.videoId}
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${currentLesson.videoId}?rel=0&modestbranding=1`}
                  title={currentLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ border: "none" }}
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            ) : (
              <div className="flex items-center justify-center bg-slate-900 py-32 text-slate-400">
                <p>No video available for this lesson</p>
              </div>
            )}
          </div>

          {/* Lesson Info & Navigation */}
          <div className="mb-8 rounded-lg border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Lesson {currentLessonIndex + 1} of {totalLessons}
                </div>
                <h2 className="font-['Space_Grotesk'] text-2xl font-bold text-slate-900">
                  {currentLesson?.title}
                </h2>
              </div>
              <button
                onClick={() => toggleLessonComplete(currentLessonIndex)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-4 py-2 font-medium text-sm transition-all",
                  lessonProgress[currentLessonIndex]
                    ? "bg-green-100 text-green-700 hover:bg-green-200"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                )}
              >
                {lessonProgress[currentLessonIndex] ? (
                  <>✓ Completed</>
                ) : (
                  <>Mark Complete</>
                )}
              </button>
            </div>

            {/* Lesson Navigation */}
            <div className="flex gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setCurrentLessonIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentLessonIndex === 0}
                className="px-4 py-2 rounded-lg bg-slate-100 font-medium text-sm text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-200 transition-colors"
              >
                ← Previous
              </button>

              <div className="flex-1 flex items-center justify-center text-xs text-slate-600">
                Use arrow keys to navigate
              </div>

              <button
                onClick={() =>
                  setCurrentLessonIndex((prev) =>
                    Math.min(totalLessons - 1, prev + 1)
                  )
                }
                disabled={currentLessonIndex === totalLessons - 1}
                className="px-4 py-2 rounded-lg bg-blue-500 font-medium text-sm text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-colors"
              >
                Next →
              </button>
            </div>
          </div>

          {/* Lessons Sidebar */}
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h3 className="mb-4 font-['Space_Grotesk'] text-lg font-bold text-slate-900">
              All Lessons ({totalLessons})
            </h3>
            <div className="grid max-h-96 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {currentExplanation.lessons.map((lesson, idx) => (
                <button
                  key={lesson.lesson}
                  onClick={() => setCurrentLessonIndex(idx)}
                  className={cn(
                    "rounded-lg px-4 py-3 text-left font-medium text-sm transition-all border",
                    currentLessonIndex === idx
                      ? "border-blue-500 bg-blue-50 text-blue-900"
                      : lessonProgress[idx]
                      ? "border-green-200 bg-green-50 text-green-900 hover:bg-green-100"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span className="font-bold text-xs flex-shrink-0 mt-0.5">
                      {lessonProgress[idx] ? "✓" : lesson.lesson}
                    </span>
                    <span className="text-xs line-clamp-2">{lesson.title}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Footer spacer */}
          <div className="mt-16" />
        </div>
      </div>
    </div>
  );
}
