import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { getPdfFilename, type BookLanguageData, type PDFSource, type StudyLanguage } from "@/data/curriculum";
import {
  useStudyState,
  type CompletionKey,
  type TimestampedNote,
} from "@/hooks/useStudyState3";
import {
  YouTubeLecturePlayer,
  type PendingSeekRequest,
  type YouTubePlayerStatus,
} from "./study/YouTubeLecturePlayer";
import { NotesPanel } from "./study/NotesPanel";
import { LessonsPanel } from "./study/LessonsPanel";
import { PDFAnnotationPanel } from "./study/PDFAnnotationPanel";

interface StudyBoardProps {
  scienceId: string;
  bookId: string;
  bookTitle: string;
  arabicTitle: string;
  languages: Partial<Record<StudyLanguage, BookLanguageData>>;
  onBack: () => void;
  onDashboard: () => void;
}

export function StudyBoard2({
  scienceId,
  bookId,
  bookTitle,
  arabicTitle,
  languages,
  onBack,
  onDashboard,
}: StudyBoardProps) {
  const tracks = useMemo(() => ({
    en: languages.english?.tracks ?? [],
    ar: languages.arabic?.tracks ?? [],
  }), [languages]);
  const pdfs = useMemo(() => ({
    en: languages.english?.pdf,
    ar: languages.arabic?.pdf,
  }), [languages]);
  const defaultLanguage: "en" | "ar" =
    tracks.en.length > 0 && pdfs.en ? "en" : "ar";
  const enabledLanguages = (["en", "ar"] as const).filter(
    (lang) => tracks[lang].length > 0 && Boolean(pdfs[lang]),
  );

  const {
    state,
    isLoaded,
    isLessonComplete,
    toggleLessonComplete,
    getGeneralNote,
    saveGeneralNote,
    getTimestampedNotes,
    addTimestampedNote,
    updateTimestampedNote,
    deleteTimestampedNote,
    getPDFAnnotationsByFile,
    addPDFAnnotationByFile,
    updatePDFAnnotationByFile,
    deletePDFAnnotationByFile,
    undoLastPDFAnnotationByFile,
    clearPDFAnnotationsByFile,
    setLastPosition,
  } = useStudyState();

  const [language, setLanguage] = useState<"en" | "ar">(defaultLanguage);
  const [trackId, setTrackId] = useState<string>("");
  const [lessonIndex, setLessonIndex] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [noteText, setNoteText] = useState("");
  const [playerStatus, setPlayerStatus] = useState<YouTubePlayerStatus>("loading");
  const [pendingSeek, setPendingSeek] = useState<PendingSeekRequest | null>(null);
  const [notesCollapsed, setNotesCollapsed] = useState(false);
  const [activePdf, setActivePdf] = useState<PDFSource | null>(() => pdfs.en ?? pdfs.ar ?? null);
  const [teacherPdfPrompt, setTeacherPdfPrompt] = useState<{
    trackLabel: string;
    pdf: PDFSource;
  } | null>(null);

  const initializedRef = useRef(false);

  // Initialize language, track, lesson, and PDF on mount
  useEffect(() => {
    if (!isLoaded || initializedRef.current) return;
    initializedRef.current = true;

    const lastPos = state.lastPosition;
    if (lastPos && lastPos.scienceId === scienceId && lastPos.bookId === bookId) {
      const storedLanguage: "en" | "ar" =
        lastPos.language ??
        (tracks.ar.some((t) => t.id === lastPos.trackId) ? "ar" : "en");
      const inferredLang: "en" | "ar" =
        tracks[storedLanguage].length > 0 && pdfs[storedLanguage]
          ? storedLanguage
          : defaultLanguage;
      const langTracks = tracks[inferredLang] ?? [];
      const matchedTrack = langTracks.find((t) => t.id === lastPos.trackId) ?? langTracks[0];

      setLanguage(inferredLang);
      if (matchedTrack) {
        setTrackId(matchedTrack.id);
        const safeIdx = Math.min(
          Math.max(0, lastPos.lessonIndex),
          Math.max(0, matchedTrack.lessons.length - 1)
        );
        setLessonIndex(safeIdx);
        setActivePdf(matchedTrack.pdf ?? pdfs[inferredLang] ?? null);
      } else {
        setActivePdf(pdfs[inferredLang] ?? null);
      }
      if (lastPos.lectureSeconds > 0) {
        setLiveSeconds(lastPos.lectureSeconds);
      }
      return;
    }

    const initialTracks = tracks[defaultLanguage] ?? [];
    if (initialTracks[0]) {
      setTrackId(initialTracks[0].id);
      setActivePdf(initialTracks[0].pdf ?? pdfs[defaultLanguage] ?? null);
    }
  }, [isLoaded, state.lastPosition, scienceId, bookId, tracks, pdfs, defaultLanguage]);

  const currentTracks = tracks[language] ?? [];
  const currentTrack = currentTracks.find((t) => t.id === trackId) ?? currentTracks[0];
  const resolvedTrackId = currentTrack?.id ?? trackId;
  const currentLesson = currentTrack?.lessons[lessonIndex];

  // Load general note whenever lesson or teacher changes
  useEffect(() => {
    if (!isLoaded || !resolvedTrackId || !currentLesson) return;
    const key: CompletionKey = {
      scienceId,
      bookId,
      trackId: resolvedTrackId,
      lessonNumber: currentLesson.lesson,
    };
    setNoteText(getGeneralNote(key));
  }, [isLoaded, scienceId, bookId, resolvedTrackId, currentLesson, getGeneralNote]);

  // Persist last position (throttled to lesson/track changes or >= 5s playback progress)
  const lastSavedRef = useRef<{ trackId: string; lessonIndex: number; secs: number }>({
    trackId: "",
    lessonIndex: -1,
    secs: -1,
  });

  useEffect(() => {
    if (!isLoaded || !resolvedTrackId || !currentLesson) return;
    const prev = lastSavedRef.current;
    if (
      prev.trackId === resolvedTrackId &&
      prev.lessonIndex === lessonIndex &&
      Math.abs(liveSeconds - prev.secs) < 5
    ) {
      return;
    }
    lastSavedRef.current = { trackId: resolvedTrackId, lessonIndex, secs: liveSeconds };
    setLastPosition({
      scienceId,
      bookId,
      trackId: resolvedTrackId,
      language,
      lessonIndex,
      lectureSeconds: liveSeconds,
      timestamp: Date.now(),
    });
  }, [
    isLoaded,
    scienceId,
    bookId,
    resolvedTrackId,
    language,
    lessonIndex,
    liveSeconds,
    currentLesson,
    setLastPosition,
  ]);

  const handlePendingSeekHandled = useCallback(() => {
    setPendingSeek(null);
  }, []);

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex items-center justify-center font-display">
        Loading...
      </div>
    );
  }

  if (!currentTrack) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] p-8 font-body">
        No lecture tracks are configured for this book yet.
      </div>
    );
  }
  if (!activePdf) {
    return (
      <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] p-8 font-body">
        No PDF is configured for this language.
      </div>
    );
  }

  const basePlayerId = `yt-player-${scienceId}-${bookId}`;
  const activePlayerId = currentLesson ? `${basePlayerId}-${currentLesson.videoId}` : basePlayerId;

  const completionKey: CompletionKey = {
    scienceId,
    bookId,
    trackId: resolvedTrackId,
    lessonNumber: currentLesson?.lesson ?? 0,
  };

  const timestampedNotes: TimestampedNote[] = currentLesson
    ? getTimestampedNotes(completionKey)
    : [];
  const isComplete = currentLesson ? isLessonComplete(completionKey) : false;
  const totalLessons = currentTrack.lessons.length;
  const completedInTrack = currentTrack.lessons.filter((lesson) =>
    isLessonComplete({
      scienceId,
      bookId,
      trackId: resolvedTrackId,
      lessonNumber: lesson.lesson,
    })
  ).length;

  const activePdfFilename = getPdfFilename(activePdf);
  const pdfAnnotations = getPDFAnnotationsByFile(activePdfFilename);

  const handleLanguageChange = (nextLang: "en" | "ar") => {
    if (nextLang === language) return;
    const nextTracks = tracks[nextLang] ?? [];
    if (nextTracks.length === 0 || !pdfs[nextLang]) return;
    setLanguage(nextLang);
    const firstTrack = nextTracks[0];
    setTrackId(firstTrack?.id ?? "");
    setLessonIndex(0);
    setLiveSeconds(0);
    setPendingSeek(null);
    setTeacherPdfPrompt(null);
    setActivePdf(firstTrack?.pdf ?? pdfs[nextLang] ?? null);
  };

  const handleTrackChange = (nextTrackId: string) => {
    if (nextTrackId === resolvedTrackId) return;
    setTrackId(nextTrackId);
    setLessonIndex(0);
    setLiveSeconds(0);
    setPendingSeek(null);

    const nextTrack = currentTracks.find((t) => t.id === nextTrackId);
    if (nextTrack?.pdf && nextTrack.pdf.previewUrl !== activePdf.previewUrl) {
      setTeacherPdfPrompt({ trackLabel: nextTrack.label, pdf: nextTrack.pdf });
    } else {
      setTeacherPdfPrompt(null);
    }
  };

  const handleLessonClick = (idx: number) => {
    setLessonIndex(idx);
    setLiveSeconds(0);
    setPendingSeek(null);
  };

  const handleSeekTimestamp = (seconds: number, shouldPause: boolean) => {
    setPendingSeek({
      seconds,
      shouldPause,
      nonce: Date.now() + Math.random(),
    });
  };

  const handleJumpFromPDFAnnotation = (
    targetLessonNumber: number | undefined,
    seconds: number
  ) => {
    if (targetLessonNumber !== undefined && currentTrack) {
      const targetIdx = currentTrack.lessons.findIndex((l) => l.lesson === targetLessonNumber);
      if (targetIdx >= 0 && targetIdx !== lessonIndex) {
        setLessonIndex(targetIdx);
      }
    }
    handleSeekTimestamp(seconds, true);
  };

  const notesNode = (
    <NotesPanel
      playerId={activePlayerId}
      playerStatus={playerStatus}
      liveSeconds={liveSeconds}
      noteText={noteText}
      timestampedNotes={timestampedNotes}
      onNoteChange={(text) => {
        setNoteText(text);
        if (currentLesson) saveGeneralNote(completionKey, text);
      }}
      onAddTimestampedNote={(text, seconds, formatted) => {
        if (currentLesson) {
          addTimestampedNote(completionKey, text, seconds, formatted);
        }
      }}
      onUpdateTimestampedNote={(noteId, updates) => {
        if (currentLesson) updateTimestampedNote(completionKey, noteId, updates);
      }}
      onDeleteTimestampedNote={(noteId) => {
        if (currentLesson) deleteTimestampedNote(completionKey, noteId);
      }}
      onSeekTimestamp={handleSeekTimestamp}
      onMinimize={() => setNotesCollapsed(true)}
      compact={false}
    />
  );

  const pdfNode = (
    <PDFAnnotationPanel
      language={language}
      currentTrack={currentTrack}
      activePdf={activePdf}
      teacherPdfPrompt={teacherPdfPrompt}
      onAcceptTeacherPdf={() => {
        if (teacherPdfPrompt) {
          setActivePdf(teacherPdfPrompt.pdf);
          setTeacherPdfPrompt(null);
        }
      }}
      onDismissTeacherPdf={() => setTeacherPdfPrompt(null)}
      playerStatus={playerStatus}
      liveSeconds={liveSeconds}
      currentLessonNumber={currentLesson?.lesson ?? 1}
      currentLessonTitle={currentLesson?.title ?? ""}
      annotations={pdfAnnotations}
      onAddAnnotation={addPDFAnnotationByFile}
      onUpdateAnnotation={updatePDFAnnotationByFile}
      onDeleteAnnotation={deletePDFAnnotationByFile}
      onUndoAnnotation={undoLastPDFAnnotationByFile}
      onClearAnnotations={clearPDFAnnotationsByFile}
      onJumpToLectureTimestamp={handleJumpFromPDFAnnotation}
      notesCollapsed={notesCollapsed}
      onToggleNotes={() => setNotesCollapsed(false)}
    />
  );

  const lessonsNode = (
    <LessonsPanel
      lessons={currentTrack.lessons}
      activeLessonIndex={lessonIndex}
      isLessonCompleted={(lessonNumber) =>
        isLessonComplete({
          scienceId,
          bookId,
          trackId: resolvedTrackId,
          lessonNumber,
        })
      }
      completedCount={completedInTrack}
      isCurrentComplete={isComplete}
      onSelectLesson={handleLessonClick}
      onToggleCurrentComplete={() => {
        if (currentLesson) toggleLessonComplete(completionKey);
      }}
      compact
    />
  );

  return (
    <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex flex-col study-view-root">
      {/* Header */}
      <div className="border-b border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between gap-4 flex-shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-body font-medium text-[#C28D39] hover:text-[#EFE5D2] transition-colors cursor-pointer"
          >
            <ArrowLeft size={18} /> Back
          </button>
          <div className="hidden sm:block min-w-0">
            <h1 className="font-display font-semibold text-[#EFE5D2] truncate">{bookTitle}</h1>
            <p className="font-arabic text-xs text-[#C28D39]" lang="ar" dir="rtl">
              {arabicTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {enabledLanguages.length > 1 && (
            <div className="flex gap-1 bg-[#14100E] p-1 border border-[#362822]">
              {enabledLanguages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => handleLanguageChange(lang)}
                  className={`px-3 py-1.5 text-sm font-body font-medium transition-all cursor-pointer ${
                    language === lang
                      ? "bg-[#710912] text-[#EFE5D2] border border-[#C28D39]/50"
                      : "text-[#EFE5D2]/65 hover:text-[#C28D39]"
                  }`}
                >
                  {lang === "en" ? "EN" : "العربية"}
                </button>
              ))}
            </div>
          )}

          {/* Explanation Selector */}
          <select
            value={resolvedTrackId}
            onChange={(e) => handleTrackChange(e.target.value)}
            aria-label="Select teacher explanation"
            className="px-3 py-1.5 bg-[#14100E] border border-[#362822] text-[#EFE5D2] text-sm font-body font-medium hover:border-[#C28D39] transition-colors focus:outline-none focus:border-[#C28D39] cursor-pointer"
          >
            {currentTracks.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#0D0D0D] text-[#EFE5D2]">
                {t.label}
              </option>
            ))}
          </select>

          {/* Dashboard */}
          <button
            onClick={onDashboard}
            className="px-4 py-1.5 bg-[#710912] hover:bg-[#8a0d18] border border-[#C28D39]/45 text-[#EFE5D2] text-sm font-body font-semibold transition-all cursor-pointer"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* Main Content — 3-Column: Video+Lessons | PDF | Personal Notes */}
      <div className="study-view-main bg-[#0D0D0D]">
        <div className="study-view-columns flex gap-4 p-4">
          <div className="flex flex-col gap-4 study-view-column flex-1 min-w-0">
            {currentLesson && (
              <YouTubeLecturePlayer
                playerId={basePlayerId}
                videoId={currentLesson.videoId}
                title={currentLesson.title}
                pendingSeek={pendingSeek}
                onPendingSeekHandled={handlePendingSeekHandled}
                onStatusChange={setPlayerStatus}
                onTimeUpdate={setLiveSeconds}
              />
            )}
            {lessonsNode}
          </div>

          <div className="flex flex-col gap-4 study-view-column min-w-0" style={{ flex: notesCollapsed ? "2 1 0%" : "1 1 0%" }}>{pdfNode}</div>

          {!notesCollapsed && (
            <div className="flex flex-col gap-4 study-view-column flex-1 min-w-0">
              {notesNode}
            </div>
          )}
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="border-t border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between flex-shrink-0">
        <button
          onClick={() => lessonIndex > 0 && handleLessonClick(lessonIndex - 1)}
          disabled={lessonIndex === 0}
          className="px-4 py-2 bg-[#14100E] border border-[#362822] text-[#EFE5D2] font-body text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:border-[#C28D39] transition-colors cursor-pointer"
        >
          ← Previous
        </button>
        <span className="text-sm font-body text-[#EFE5D2]/70 font-medium tabular-nums">
          Lesson <span className="text-[#C28D39]">{lessonIndex + 1}</span> of {totalLessons} |{" "}
          {completedInTrack} completed
        </span>
        <button
          onClick={() => lessonIndex < totalLessons - 1 && handleLessonClick(lessonIndex + 1)}
          disabled={lessonIndex >= totalLessons - 1}
          className="px-4 py-2 bg-[#710912] hover:bg-[#8a0d18] border border-[#C28D39]/45 text-[#EFE5D2] font-body text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
