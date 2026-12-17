import React, { useEffect, useState } from 'react';
import { ArrowLeft, Menu, ChevronDown, ExternalLink, MessageSquare } from 'lucide-react';
import { useStudyState, StudySession } from '@/hooks/useStudyState';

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
  bookId: string;
  bookTitle: string;
  arabicTitle: string;
  pdfs: {
    en: { viewUrl: string; previewUrl: string };
    ar: { viewUrl: string; previewUrl: string };
  };
  tracks: { en: Track[]; ar: Track[] };
  onBack: () => void;
  onDashboardClick: () => void;
}

export function StudyBoard({
  bookId,
  bookTitle,
  arabicTitle,
  pdfs,
  tracks,
  onBack,
  onDashboardClick,
}: StudyBoardProps) {
  const { session, saveSession, markLessonComplete, saveNote, initializeSession } =
    useStudyState(bookId);
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const [explanationId, setExplanationId] = useState<string>('');
  const [layoutMode, setLayoutMode] = useState<'right' | 'below'>('right');
  const [noteText, setNoteText] = useState('');
  const [notePageRef, setNotePageRef] = useState('');

  const currentTracks = tracks[language] || [];
  const currentTrack = currentTracks.find((t) => t.id === explanationId) || currentTracks[0];

  // Initialize session on first load
  useEffect(() => {
    if (!session && currentTrack) {
      initializeSession(language, currentTrack.id, currentTrack.lessons.length);
      setExplanationId(currentTrack.id);
    }
  }, []);

  // Update when language changes
  useEffect(() => {
    const newTracks = tracks[language] || [];
    if (newTracks.length > 0) {
      const newExplanationId = newTracks[0].id;
      setExplanationId(newExplanationId);
      initializeSession(language, newExplanationId, newTracks[0].lessons.length);
    }
  }, [language]);

  // Load notes for current lesson
  useEffect(() => {
    if (session) {
      const currentNote = session.notes[session.lessonIndex] || '';
      setNoteText(currentNote);
    }
  }, [session?.lessonIndex, session?.notes]);

  if (!session || !currentTrack) {
    return <div className="p-8">Loading...</div>;
  }

  const currentLesson = currentTrack.lessons[session.lessonIndex];
  const totalLessons = currentTrack.lessons.length;
  const completedCount = session.completedLessons.filter(Boolean).length;
  const progressPercent = Math.round((completedCount / totalLessons) * 100);

  const handlePrevLesson = () => {
    if (session.lessonIndex > 0) {
      saveSession({ lessonIndex: session.lessonIndex - 1 });
    }
  };

  const handleNextLesson = () => {
    if (session.lessonIndex < totalLessons - 1) {
      saveSession({ lessonIndex: session.lessonIndex + 1 });
    }
  };

  const handleLayoutToggle = () => {
    const newLayout = layoutMode === 'right' ? 'below' : 'right';
    setLayoutMode(newLayout);
    saveSession({ layoutMode: newLayout });
  };

  const handleNoteChange = (text: string) => {
    setNoteText(text);
    saveNote(session.lessonIndex, text);
  };

  const pdfUrl = pdfs[language];

  return (
    <div className="fixed inset-0 bg-slate-50 z-40 flex flex-col">
      {/* Header Bar */}
      <div className="border-b border-slate-200 bg-white px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors"
            aria-label="Back to library"
          >
            <ArrowLeft size={18} /> Back
          </button>
          <div className="hidden sm:block">
            <h2 className="font-semibold text-slate-900">{bookTitle}</h2>
            <p className="text-xs text-slate-500" lang="ar" dir="rtl">{arabicTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Language Toggle */}
          <div className="flex gap-2 rounded-lg bg-slate-100 p-1">
            {(['en', 'ar'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
                  language === lang
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'en' ? 'EN' : 'العربية'}
              </button>
            ))}
          </div>

          {/* Layout Toggle */}
          <button
            onClick={handleLayoutToggle}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            title={layoutMode === 'right' ? 'Switch to Lessons Below' : 'Switch to Lessons Right'}
          >
            <Menu size={20} className="text-slate-600" />
          </button>

          {/* Dashboard Button */}
          <button
            onClick={onDashboardClick}
            className="px-4 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium transition-colors"
          >
            Dashboard
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-slate-600">Progress</span>
              <span className="text-sm font-bold text-slate-900">
                {completedCount} / {totalLessons}
              </span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-teal-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Layout: Lessons Right (3-column) */}
          {layoutMode === 'right' && (
            <div className="grid grid-cols-3 gap-6 h-[600px]">
              {/* Video Player */}
              <div className="col-span-1">
                <div className="bg-black rounded-lg overflow-hidden h-full flex flex-col">
                  <div className="relative flex-1 bg-black">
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
                  </div>
                  <div className="bg-slate-900 p-3">
                    <a
                      href={`https://www.youtube.com/watch?v=${currentLesson.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                    >
                      Open on YouTube <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>

              {/* PDF */}
              <div className="col-span-1">
                <div className="bg-white rounded-lg overflow-hidden h-full flex flex-col border border-slate-200">
                  <iframe
                    src={pdfUrl.previewUrl}
                    className="flex-1 w-full"
                    title="Book PDF"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                  <div className="bg-slate-50 p-3 border-t border-slate-200">
                    <a
                      href={pdfUrl.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Open PDF <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>

              {/* Lessons & Notes */}
              <div className="col-span-1 flex flex-col gap-4">
                <div className="bg-white rounded-lg p-4 border border-slate-200 flex-1 flex flex-col overflow-hidden">
                  <h3 className="font-semibold text-slate-900 mb-3">Lessons</h3>
                  <div className="flex-1 overflow-y-auto space-y-2 mb-4">
                    {currentTrack.lessons.map((lesson, idx) => (
                      <button
                        key={lesson.lesson}
                        onClick={() => saveSession({ lessonIndex: idx })}
                        className={`w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                          idx === session.lessonIndex
                            ? 'bg-blue-50 border border-blue-300 text-blue-900'
                            : session.completedLessons[idx]
                            ? 'bg-green-50 border border-green-200 text-green-900'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs">
                            {session.completedLessons[idx] ? '✓' : lesson.lesson}
                          </span>
                          <span className="text-xs line-clamp-2">{lesson.title}</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Completion Button */}
                  <button
                    onClick={() => {
                      markLessonComplete(
                        session.lessonIndex,
                        !session.completedLessons[session.lessonIndex]
                      );
                    }}
                    className={`w-full py-2 px-3 rounded text-sm font-medium transition-all ${
                      session.completedLessons[session.lessonIndex]
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                  >
                    {session.completedLessons[session.lessonIndex]
                      ? '✓ Completed'
                      : 'Mark Complete'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Layout: Lessons Below (2-column top, full below) */}
          {layoutMode === 'below' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6 h-[400px]">
                {/* Video Player */}
                <div className="bg-black rounded-lg overflow-hidden flex flex-col">
                  <div className="relative flex-1 bg-black">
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
                  </div>
                  <div className="bg-slate-900 p-3">
                    <a
                      href={`https://www.youtube.com/watch?v=${currentLesson.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                    >
                      Open on YouTube <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                {/* PDF */}
                <div className="bg-white rounded-lg overflow-hidden flex flex-col border border-slate-200">
                  <iframe
                    src={pdfUrl.previewUrl}
                    className="flex-1 w-full"
                    title="Book PDF"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                  <div className="bg-slate-50 p-3 border-t border-slate-200">
                    <a
                      href={pdfUrl.viewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Open PDF <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>

              {/* Lessons & Notes Below */}
              <div className="grid grid-cols-2 gap-6">
                {/* Lessons List */}
                <div className="bg-white rounded-lg p-4 border border-slate-200">
                  <h3 className="font-semibold text-slate-900 mb-3">All Lessons</h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {currentTrack.lessons.map((lesson, idx) => (
                      <button
                        key={lesson.lesson}
                        onClick={() => saveSession({ lessonIndex: idx })}
                        className={`w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                          idx === session.lessonIndex
                            ? 'bg-blue-50 border border-blue-300 text-blue-900'
                            : session.completedLessons[idx]
                            ? 'bg-green-50 border border-green-200 text-green-900'
                            : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs">
                            {session.completedLessons[idx] ? '✓' : lesson.lesson}
                          </span>
                          <span className="text-xs line-clamp-1">{lesson.title}</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Completion Button */}
                  <button
                    onClick={() => {
                      markLessonComplete(
                        session.lessonIndex,
                        !session.completedLessons[session.lessonIndex]
                      );
                    }}
                    className={`w-full mt-3 py-2 px-3 rounded text-sm font-medium transition-all ${
                      session.completedLessons[session.lessonIndex]
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                  >
                    {session.completedLessons[session.lessonIndex]
                      ? '✓ Completed'
                      : 'Mark Complete'}
                  </button>
                </div>

                {/* Personal Notes */}
                <div className="bg-white rounded-lg p-4 border border-slate-200 flex flex-col">
                  <div className="flex items-center gap-2 mb-3">
                    <MessageSquare size={18} className="text-slate-600" />
                    <h3 className="font-semibold text-slate-900">Personal Notes</h3>
                  </div>
                  <input
                    type="text"
                    placeholder="Page reference (e.g., p. 12-15)"
                    value={notePageRef}
                    onChange={(e) => setNotePageRef(e.target.value)}
                    className="mb-2 px-3 py-2 border border-slate-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <textarea
                    value={noteText}
                    onChange={(e) => handleNoteChange(e.target.value)}
                    placeholder="Your notes will auto-save..."
                    className="flex-1 px-3 py-2 border border-slate-200 rounded text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Lesson Navigation */}
          <div className="mt-8 flex gap-3 justify-center">
            <button
              onClick={handlePrevLesson}
              disabled={session.lessonIndex === 0}
              className="px-6 py-3 rounded-lg bg-slate-100 text-slate-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-200 transition-colors"
            >
              ← Previous
            </button>
            <span className="px-6 py-3 text-slate-600 font-medium">
              Lesson {session.lessonIndex + 1} of {totalLessons}
            </span>
            <button
              onClick={handleNextLesson}
              disabled={session.lessonIndex === totalLessons - 1}
              className="px-6 py-3 rounded-lg bg-blue-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-600 transition-colors"
            >
              Next →
            </button>
          </div>

          {/* Explanation Selector */}
          <div className="mt-8 bg-white rounded-lg p-6 border border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <ChevronDown size={20} className="text-slate-600" />
              <h3 className="font-semibold text-slate-900">Select Explanation</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {currentTracks.map((track) => (
                <button
                  key={track.id}
                  onClick={() => {
                    setExplanationId(track.id);
                    initializeSession(language, track.id, track.lessons.length);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    explanationId === track.id
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {track.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
