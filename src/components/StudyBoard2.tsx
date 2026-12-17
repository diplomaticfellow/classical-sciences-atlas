import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ExternalLink, Clock, Trash2 } from 'lucide-react';
import { useStudyState, CompletionKey, TimestampedNote } from '@/hooks/useStudyState3';
import { loadYouTubeAPI, getCurrentPlaybackTime, seekToTime, formatTimestamp } from '@/utils/youtubePlayer';

interface Lesson {
  lesson: number;
  videoId: string;
  title: string;
}

interface Track {
  id: string;
  label: string;
  level: string;
  lessons: Lesson[];
}

interface StudyBoardProps {
  scienceId: string;
  bookId: string;
  bookTitle: string;
  arabicTitle: string;
  pdfs: {
    en: { viewUrl: string; previewUrl: string };
    ar: { viewUrl: string; previewUrl: string };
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
    deleteTimestampedNote,
    setLayoutMode, 
    setLastPosition 
  } = useStudyState();
  
  const videoPlayerRef = useRef<HTMLDivElement>(null);
  const youtubePlayerRef = useRef<unknown>(null);
  
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const [trackId, setTrackId] = useState<string>('');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [videoTime, setVideoTime] = useState(0);
  const [noteText, setNoteText] = useState('');
  const [timestampedNotes, setTimestampedNotes] = useState<TimestampedNote[]>([]);
  const [youtubeAPIReady, setYoutubeAPIReady] = useState(false);

  // Load YouTube API on mount
  useEffect(() => {
    loadYouTubeAPI().then(() => {
      setYoutubeAPIReady(true);
    }).catch((err) => {
      console.error('Failed to load YouTube API:', err);
    });
  }, []);

  // Initialize on mount
  useEffect(() => {
    if (!isLoaded) return;

    const availableTracks = tracks[language] || [];
    if (availableTracks.length > 0 && !trackId) {
      setTrackId(availableTracks[0].id);
    }

    const lastPos = state.lastPosition;
    if (lastPos && lastPos.scienceId === scienceId && lastPos.bookId === bookId) {
      setLanguage('en'); // language not stored in v3, default to EN
      setTrackId(lastPos.trackId);
      setLessonIndex(lastPos.lessonIndex);
      setVideoTime(lastPos.lectureSeconds);
    }
  }, [isLoaded]);

  // Load note when lesson changes
  useEffect(() => {
    if (!trackId || !isLoaded) return;
    const availableTracks = tracks[language] || [];
    const track = availableTracks.find(t => t.id === trackId);
    if (!track) return;
    
    const lesson = track.lessons[lessonIndex];
    if (lesson) {
      const key: CompletionKey = {
        scienceId,
        bookId,
        trackId,
        lessonNumber: lesson.lesson,
      };
      setNoteText(getGeneralNote(key));
      setTimestampedNotes(getTimestampedNotes(key));
    }
  }, [lessonIndex, trackId, language, isLoaded, scienceId, bookId, getGeneralNote, getTimestampedNotes]);

  // Update last position
  useEffect(() => {
    if (!isLoaded || !trackId) return;
    const availableTracks = tracks[language] || [];
    const track = availableTracks.find(t => t.id === trackId);
    if (!track) return;
    
    const lesson = track.lessons[lessonIndex];
    if (lesson) {
      setLastPosition({
        scienceId,
        bookId,
        trackId,
        lessonIndex,
        lectureSeconds: videoTime,
        timestamp: Date.now(),
      });
    }
  }, [lessonIndex, videoTime, trackId, language, isLoaded, scienceId, bookId, setLastPosition]);

  // Loading state
  if (!isLoaded) {
    return <div className="bg-slate-900 text-slate-100 flex items-center justify-center h-screen">Loading...</div>;
  }

  const currentTracks = tracks[language] || [];
  const currentTrack = currentTracks.find((t) => t.id === trackId) || currentTracks[0];
  
  if (!currentTrack) {
    return <div className="bg-slate-900 text-slate-100 p-8">No track available</div>;
  }

  const currentLesson = currentTrack.lessons[lessonIndex];
  const pdfUrl = pdfs[language];
  const layoutMode = state.layoutMode;

  const completionKey: CompletionKey = currentLesson
    ? { scienceId, bookId, trackId, lessonNumber: currentLesson.lesson }
    : { scienceId, bookId, trackId, lessonNumber: 0 };

  const isComplete = isLessonComplete(completionKey);
  const totalLessons = currentTrack.lessons.length;
  const completedInTrack = currentTrack.lessons.filter((_, idx) => 
    isLessonComplete({ scienceId, bookId, trackId, lessonNumber: (idx + 1) })
  ).length;

  const handleNoteChange = (text: string) => {
    setNoteText(text);
    saveGeneralNote(completionKey, text);
  };

  const handleAddTimestampedNote = (captureTimestamp: boolean = true) => {
    if (!noteText.trim()) return;
    
    let timestamp: number | undefined;
    if (captureTimestamp && youtubeAPIReady && youtubePlayerRef.current) {
      // Try to capture real video time from YouTube player
      const playerElementId = videoPlayerRef.current?.id || `yt-player-${scienceId}-${bookId}`;
      const capturedTime = getCurrentPlaybackTime(playerElementId);
      if (capturedTime > 0) {
        timestamp = capturedTime;
      }
    }
    
    addTimestampedNote(completionKey, noteText, timestamp);
    setNoteText('');
    setTimestampedNotes(getTimestampedNotes(completionKey));
  };

  const handleDeleteTimestampedNote = (noteId: string) => {
    deleteTimestampedNote(completionKey, noteId);
    setTimestampedNotes(getTimestampedNotes(completionKey));
  };

  const handleClickTimestamp = (timestamp: number | undefined) => {
    if (!timestamp || !youtubePlayerRef.current) return;
    const playerElementId = videoPlayerRef.current?.id || `yt-player-${scienceId}-${bookId}`;
    seekToTime(playerElementId, timestamp, true); // pause after seeking
  };

  const handleLanguageChange = (lang: 'en' | 'ar') => {
    setLanguage(lang);
    const newTracks = tracks[lang] || [];
    if (newTracks.length > 0) {
      setTrackId(newTracks[0].id);
      setLessonIndex(0);
      setNoteText('');
    }
  };

  const handleLayoutToggle = () => {
    setLayoutMode(layoutMode === '3col' ? 'lessons-below' : '3col');
  };

  const handlePrevLesson = () => {
    if (lessonIndex > 0) {
      setLessonIndex(lessonIndex - 1);
      setVideoTime(0);
    }
  };

  const handleNextLesson = () => {
    if (lessonIndex < totalLessons - 1) {
      setLessonIndex(lessonIndex + 1);
      setVideoTime(0);
    }
  };

  const handleLessonClick = (idx: number) => {
    setLessonIndex(idx);
    setVideoTime(0);
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-700 bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors"
          >
            <ArrowLeft size={18} /> Back
          </button>
          <div className="hidden sm:block">
            <h1 className="font-semibold text-slate-100">{bookTitle}</h1>
            <p className="text-xs text-slate-400" lang="ar" dir="rtl">{arabicTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Language Toggle */}
          <div className="flex gap-1 rounded-lg bg-slate-800 p-1 border border-slate-700">
            {(['en', 'ar'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
                  language === lang
                    ? 'bg-amber-600 text-slate-100 shadow-lg'
                    : 'text-slate-400 hover:text-amber-300'
                }`}
              >
                {lang === 'en' ? 'EN' : 'العربية'}
              </button>
            ))}
          </div>

          {/* Explanation Selector */}
          {currentTracks.length > 1 && (
            <select
              value={trackId}
              onChange={(e) => {
                setTrackId(e.target.value);
                setLessonIndex(0);
                setNoteText('');
              }}
              className="px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-100 text-sm font-medium hover:border-amber-600 transition-colors"
            >
              {currentTracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          )}

          {/* Layout Toggle */}
          <button
            onClick={handleLayoutToggle}
            className="px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-400 hover:text-amber-300 text-sm font-medium transition-colors"
            title={layoutMode === '3col' ? 'Lessons Below' : 'Lessons Right'}
          >
            {layoutMode === '3col' ? '⌘' : '⟨⟩'}
          </button>

          {/* Dashboard */}
          <button
            onClick={onDashboard}
            className="px-4 py-1.5 rounded bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-slate-900 text-sm font-semibold transition-all shadow-lg"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden bg-slate-900">
        {layoutMode === '3col' ? (
          /* 3-Column Layout */
          <div className="h-full flex gap-4 p-4">
            {/* Left: Lecture + Notes */}
            <div className="flex flex-col gap-4 w-1/3">
              {/* Video Player */}
              <div className="flex-shrink-0">
                <div className="bg-slate-950 rounded-lg overflow-hidden border border-slate-700 shadow-xl" style={{ aspectRatio: '16/9' }}>
                  {currentLesson && (
                    <iframe
                      key={currentLesson.videoId}
                      width="100%"
                      height="100%"
                      src={`https://www.youtube.com/embed/${currentLesson.videoId}?rel=0&modestbranding=1`}
                      title={currentLesson.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      style={{ border: 'none' }}
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  )}
                </div>
                {currentLesson && (
                  <div className="mt-2">
                    <a
                      href={`https://www.youtube.com/watch?v=${currentLesson.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      Open on YouTube <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              {/* Personal Notes */}
              <div className="flex-1 flex flex-col bg-slate-800 rounded-lg border border-slate-700 p-4 overflow-hidden">
                <h3 className="text-sm font-semibold text-amber-400 mb-2">Personal Notes</h3>
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Timestamped Notes */}
                  {timestampedNotes.length > 0 && (
                    <div className="mb-3 pb-3 border-b border-slate-700 overflow-y-auto flex-1 min-h-0">
                      <p className="text-xs text-slate-500 mb-2 font-medium">Timestamped Notes:</p>
                      <div className="space-y-2">
                        {timestampedNotes.map((note) => (
                          <div key={note.id} className="bg-slate-900 rounded px-2 py-2 border border-slate-600 text-xs">
                            <div className="flex items-start gap-2 justify-between mb-1">
                              {note.timestamp !== undefined && (
                                <span className="inline-flex items-center gap-1 text-amber-300 cursor-pointer hover:text-amber-200" onClick={() => handleClickTimestamp(note.timestamp)}>
                                  <Clock size={12} />
                                  {formatTimestamp(note.timestamp)}
                                </span>
                              )}
                              <button
                                onClick={() => handleDeleteTimestampedNote(note.id)}
                                className="text-slate-500 hover:text-red-400 transition-colors"
                                title="Delete note"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                            <p className="text-slate-300 line-clamp-2">{note.text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* General Notes Textarea */}
                  <textarea
                    value={noteText}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    placeholder="Add notes here (auto-saved)..."
                    className="flex-1 bg-slate-900 text-slate-100 placeholder-slate-500 rounded px-3 py-2 border border-slate-600 resize-none text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                  
                  {/* Add Timestamped Note Button */}
                  <button
                    onClick={() => handleAddTimestampedNote(videoTime)}
                    disabled={!noteText.trim()}
                    className="mt-2 w-full py-2 px-3 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-slate-900 disabled:text-slate-500 text-xs font-semibold rounded transition-colors flex items-center justify-center gap-2"
                    title="Pin current note with video timestamp"
                  >
                    <Clock size={14} />
                    Pin Timestamp
                  </button>
                </div>
              </div>
            </div>

            {/* Middle: Book/PDF */}
            <div className="flex flex-col gap-4 w-1/3">
              <div className="flex-1 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden shadow-xl" style={{ minHeight: '75vh' }}>
                <iframe
                  src={pdfUrl.previewUrl}
                  className="w-full h-full"
                  title="Book PDF"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <div className="flex items-center justify-between bg-slate-800 rounded-lg border border-slate-700 p-3">
                <span className="text-xs text-slate-400 font-medium">{language === 'en' ? 'PDF' : 'الملف'}</span>
                <a
                  href={pdfUrl.viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 font-medium"
                >
                  Open in Drive <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* Right: Lessons List */}
            <div className="flex flex-col gap-4 w-1/3">
              <div className="bg-slate-800 rounded-lg border border-slate-700 p-4 flex flex-col gap-3 h-full overflow-hidden">
                <div>
                  <h3 className="text-sm font-semibold text-amber-400 mb-1">Lessons</h3>
                  <p className="text-xs text-slate-400">{completedInTrack} / {totalLessons}</p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                  {currentTrack.lessons.map((lesson, idx) => (
                    <button
                      key={lesson.lesson}
                      onClick={() => handleLessonClick(idx)}
                      className={`w-full text-left px-3 py-2 rounded text-sm transition-all border ${
                        idx === lessonIndex
                          ? 'bg-amber-600 border-amber-500 text-slate-900 font-medium'
                          : isLessonComplete({ scienceId, bookId, trackId, lessonNumber: lesson.lesson })
                          ? 'bg-slate-700 border-slate-600 text-green-400'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-semibold">{isLessonComplete({ scienceId, bookId, trackId, lessonNumber: lesson.lesson }) ? '✓' : lesson.lesson}</span>
                      <span className="ml-2 line-clamp-2 text-xs">{lesson.title}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => toggleLessonComplete(completionKey)}
                  className={`w-full py-2 px-3 rounded text-sm font-medium transition-all ${
                    isComplete
                      ? 'bg-green-900 text-green-200 hover:bg-green-800'
                      : 'bg-amber-600 text-slate-900 hover:bg-amber-700'
                  }`}
                >
                  {isComplete ? '✓ Completed' : 'Mark Complete'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Lessons Below Layout */
          <div className="h-full flex flex-col gap-4 p-4 overflow-y-auto">
            {/* Top: Video + PDF */}
            <div className="flex gap-4 flex-shrink-0" style={{ height: '50vh' }}>
              {/* Video */}
              <div className="flex-1 flex flex-col">
                <div className="flex-1 bg-slate-950 rounded-lg overflow-hidden border border-slate-700 shadow-xl">
                  {currentLesson && (
                    <iframe
                      key={currentLesson.videoId}
                      width="100%"
                      height="100%"
                      src={`https://www.youtube.com/embed/${currentLesson.videoId}?rel=0&modestbranding=1`}
                      title={currentLesson.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      style={{ border: 'none' }}
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  )}
                </div>
                {currentLesson && (
                  <div className="mt-2">
                    <a
                      href={`https://www.youtube.com/watch?v=${currentLesson.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 font-medium"
                    >
                      Open on YouTube <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              {/* PDF */}
              <div className="flex-1 flex flex-col">
                <div className="flex-1 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden shadow-xl">
                  <iframe
                    src={pdfUrl.previewUrl}
                    className="w-full h-full"
                    title="Book PDF"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between bg-slate-800 rounded-lg border border-slate-700 p-3">
                  <span className="text-xs text-slate-400 font-medium">{language === 'en' ? 'PDF' : 'الملف'}</span>
                  <a
                    href={pdfUrl.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 font-medium"
                  >
                    Open in Drive <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>

            {/* Bottom: Lessons + Notes */}
            <div className="flex gap-4 flex-1 overflow-hidden min-h-0">
              {/* Lessons List */}
              <div className="flex-1 bg-slate-800 rounded-lg border border-slate-700 p-4 flex flex-col overflow-hidden">
                <h3 className="text-sm font-semibold text-amber-400 mb-2">Lessons</h3>
                <div className="flex-1 overflow-y-auto space-y-2 pr-2 mb-3">
                  {currentTrack.lessons.map((lesson, idx) => (
                    <button
                      key={lesson.lesson}
                      onClick={() => handleLessonClick(idx)}
                      className={`w-full text-left px-3 py-2 rounded text-sm transition-all border ${
                        idx === lessonIndex
                          ? 'bg-amber-600 border-amber-500 text-slate-900 font-medium'
                          : isLessonComplete({ scienceId, bookId, trackId, lessonNumber: lesson.lesson })
                          ? 'bg-slate-700 border-slate-600 text-green-400'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-semibold text-xs">{isLessonComplete({ scienceId, bookId, trackId, lessonNumber: lesson.lesson }) ? '✓' : lesson.lesson}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => toggleLessonComplete(completionKey)}
                  className={`w-full py-2 px-3 rounded text-sm font-medium transition-all ${
                    isComplete
                      ? 'bg-green-900 text-green-200 hover:bg-green-800'
                      : 'bg-amber-600 text-slate-900 hover:bg-amber-700'
                  }`}
                >
                  {isComplete ? '✓' : 'Mark'}
                </button>
              </div>

              {/* Notes */}
              <div className="flex-1 bg-slate-800 rounded-lg border border-slate-700 p-4 flex flex-col overflow-hidden">
                <h3 className="text-sm font-semibold text-amber-400 mb-2">Notes</h3>
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Timestamped Notes */}
                  {timestampedNotes.length > 0 && (
                    <div className="mb-2 pb-2 border-b border-slate-700 overflow-y-auto flex-shrink-0 max-h-24">
                      <p className="text-xs text-slate-500 mb-1 font-medium">Recent:</p>
                      <div className="space-y-1">
                        {timestampedNotes.slice(-3).map((note) => (
                          <div key={note.id} className="bg-slate-900 rounded px-2 py-1 border border-slate-600 text-xs flex items-start gap-2 justify-between">
                            <div className="flex-1 min-w-0">
                              {note.timestamp !== undefined && (
                                <span className="inline-flex items-center gap-1 text-amber-300 text-xs mb-1 cursor-pointer hover:text-amber-200" onClick={() => handleClickTimestamp(note.timestamp)}>
                                  <Clock size={10} />
                                  {formatTimestamp(note.timestamp)}
                                </span>
                              )}
                              <p className="text-slate-300 line-clamp-1 text-xs">{note.text}</p>
                            </div>
                            <button
                              onClick={() => handleDeleteTimestampedNote(note.id)}
                              className="text-slate-500 hover:text-red-400 transition-colors flex-shrink-0"
                              title="Delete"
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Textarea */}
                  <textarea
                    value={noteText}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    placeholder="Add notes (auto-saved)..."
                    className="flex-1 bg-slate-900 text-slate-100 placeholder-slate-500 rounded px-3 py-2 border border-slate-600 resize-none text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                  
                  {/* Button */}
                  <button
                    onClick={() => handleAddTimestampedNote(videoTime)}
                    disabled={!noteText.trim()}
                    className="mt-2 w-full py-1.5 px-2 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-700 disabled:cursor-not-allowed text-slate-900 disabled:text-slate-500 text-xs font-semibold rounded transition-colors"
                  >
                    <Clock size={12} className="inline mr-1" />
                    Pin
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="border-t border-slate-700 bg-slate-900 px-6 py-4 flex items-center justify-between">
        <button
          onClick={handlePrevLesson}
          disabled={lessonIndex === 0}
          className="px-4 py-2 rounded bg-slate-800 border border-slate-700 text-slate-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors"
        >
          ← Previous
        </button>
        <span className="text-sm text-slate-400 font-medium">
          Lesson {lessonIndex + 1} of {totalLessons} | {completedInTrack} completed
        </span>
        <button
          onClick={handleNextLesson}
          disabled={lessonIndex === totalLessons - 1}
          className="px-4 py-2 rounded bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-slate-900 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
