import React, { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { getPdfFilename, type PDFSource, type Track } from "@/data/curriculum";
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
  pdfs: {
    en: PDFSource;
    ar: PDFSource;
  };
  tracks: { en: Track[]; ar: Track[] };
  onBack: () => void;
  onDashboard: () => void;
}

export function StudyBoard2({
  scienceId,
  bookId,
  bookTitle,
  arabicTitle,
  pdfs,
  tracks,
  onBack,
  onDashboard,
}: StudyBoardProps) {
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
    setLayoutMode,
    setLastPosition,
  } = useStudyState();

  const [language, setLanguage] = useState<"en" | "ar">("en");
  const [trackId, setTrackId] = useState<string>("");
  const [lessonIndex, setLessonIndex] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [noteText, setNoteText] = useState("");
  const [playerStatus, setPlayerStatus] = useState<YouTubePlayerStatus>("loading");
  const [pendingSeek, setPendingSeek] = useState<PendingSeekRequest | null>(null);
  const [activePdf, setActivePdf] = useState<PDFSource>(pdfs.en);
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
      const inferredLang: "en" | "ar" =
        lastPos.language ??
        (tracks.ar.some((t) => t.id === lastPos.trackId) ? "ar" : "en");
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
        setActivePdf(matchedTrack.pdf ?? pdfs[inferredLang]);
      } else {
        setActivePdf(pdfs[inferredLang]);
      }
      if (lastPos.lectureSeconds > 0) {
        setLiveSeconds(lastPos.lectureSeconds);
      }
      return;
    }

    const defaultTracks = tracks.en ?? [];
    if (defaultTracks[0]) {
      setTrackId(defaultTracks[0].id);
      setActivePdf(defaultTracks[0].pdf ?? pdfs.en);
    } else if (tracks.ar[0]) {
      setLanguage("ar");
      setTrackId(tracks.ar[0].id);
      setActivePdf(tracks.ar[0].pdf ?? pdfs.ar);
    }
  }, [isLoaded, state.lastPosition, scienceId, bookId, tracks, pdfs]);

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
        <p>No track available. Available languages: {Object.keys(tracks).join(", ")}. Available tracks for {language}: {tracks[language]?.map(t => t.id).join(", ") || "none"}.</p>
      </div>
    );
  }

  const layoutMode = state.layoutMode;
  const basePlayerId = `yt-player-${scienceId}-${bookId}-${layoutMode}`;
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

  const activePdfFilename = activePdf ? getPdfFilename(activePdf) : 'document.pdf';
  const pdfAnnotations = getPDFAnnotationsByFile(activePdfFilename);

  const handleLanguageChange = (nextLang: "en" | "ar") => {
    if (nextLang === language) {
      console.log("Language already set to", nextLang);
      return;
    }
    console.log("Switching from", language, "to", nextLang);
    const nextTracks = tracks[nextLang] ?? [];
    console.log("Next tracks for", nextLang, ":", nextTracks.length);
    if (nextTracks.length === 0) {
      // If no tracks for this language, don't proceed (keep previous language)
      console.warn(`No tracks found for language: ${nextLang}`);
      return;
    }
    console.log("Setting language to", nextLang);
    setLanguage(nextLang);
    const firstTrack = nextTracks[0];
    console.log("Setting track to", firstTrack?.id);
    setTrackId(firstTrack?.id ?? "");
    setLessonIndex(0);
    setLiveSeconds(0);
    setPendingSeek(null);
    setTeacherPdfPrompt(null);
    setActivePdf(firstTrack?.pdf ?? pdfs[nextLang]);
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
      compact={layoutMode === "lessons-below"}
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
      minFrameHeight={layoutMode === "3col" ? "66vh" : undefined}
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
    />
  );

  return (
    <div className="fixed inset-0 z-40 bg-[#0D0D0D] text-[#EFE5D2] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between gap-4">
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
          {/* Language Toggle */}
          <div className="flex gap-1 bg-[#14100E] p-1 border border-[#362822]">
            {(["en", "ar"] as const).map((lang) => (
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

          {/* Layout Toggle (original ⌘ / ⟨⟩ toggle) */}
          <button
            onClick={() => setLayoutMode(layoutMode === "3col" ? "lessons-below" : "3col")}
            className="px-3 py-1.5 bg-[#14100E] border border-[#362822] text-[#C28D39] hover:border-[#C28D39] text-sm font-body font-medium transition-colors cursor-pointer"
            title={layoutMode === "3col" ? "Lessons Below" : "Lessons Right"}
          >
            {layoutMode === "3col" ? "⌘" : "⟨⟩"}
          </button>

          {/* Dashboard */}
          <button
            onClick={onDashboard}
            className="px-4 py-1.5 bg-[#710912] hover:bg-[#8a0d18] border border-[#C28D39]/45 text-[#EFE5D2] text-sm font-body font-semibold transition-all cursor-pointer"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* Main Content — Preserves Exact 3-Column & Lessons-Below Format */}
      <div className="flex-1 overflow-hidden bg-[#0D0D0D]">
        {layoutMode === "3col" ? (
          /* 3-Column Layout: Video+Notes (1/3) | PDF (1/3) | Lessons (1/3) */
          <div className="h-full flex gap-4 p-4">
            <div className="flex flex-col gap-4 w-1/3 min-h-0">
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
              {notesNode}
            </div>

            <div className="flex flex-col gap-4 w-1/3 min-h-0">{pdfNode}</div>

            <div className="flex flex-col gap-4 w-1/3 min-h-0">{lessonsNode}</div>
          </div>
        ) : (
          /* Lessons Below Layout: Video+PDF top (50vh) | Lessons+Notes bottom */
          <div className="h-full flex flex-col gap-4 p-4 overflow-y-auto">
            <div className="flex gap-4 flex-shrink-0" style={{ height: "50vh" }}>
              <div className="flex-1 flex flex-col min-h-0">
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
              </div>
              <div className="flex-1 flex flex-col min-h-0">{pdfNode}</div>
            </div>

            <div className="flex gap-4 flex-1 overflow-hidden min-h-0">
              <div className="flex-1 flex flex-col min-h-0">{lessonsNode}</div>
              <div className="flex-1 flex flex-col min-h-0">{notesNode}</div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="border-t border-[#362822] bg-[#0D0D0D] px-6 py-4 flex items-center justify-between">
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
