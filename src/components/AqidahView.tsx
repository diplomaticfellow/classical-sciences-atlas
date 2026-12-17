import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { StudyBoard2 } from './StudyBoard2';
import { useStudyState } from '@/hooks/useStudyState3';
import stageData from '@/data/stage1-aqidah-v2.json';

interface AqidahViewProps {
  onBack: () => void;
  onDashboard: () => void;
}

export function AqidahView({ onBack, onDashboard }: AqidahViewProps) {
  const { state, isLoaded, getCompletedCount } = useStudyState();
  const [showStudyBoard, setShowStudyBoard] = useState(false);
  const [activeStage, setActiveStage] = useState(state.activeStage['aqidah'] || 1);

  if (!isLoaded) return <div className="bg-slate-900 text-slate-100 flex items-center justify-center h-screen">Loading...</div>;

  if (showStudyBoard) {
    const aqidahScience = stageData.sciences[0];
    const book = aqidahScience.books[0];
    return (
      <StudyBoard2
        scienceId="aqidah"
        bookId={book.id}
        bookTitle={book.title}
        arabicTitle={book.arabicTitle}
        pdfs={book.pdfs}
        tracks={book.tracks}
        onBack={() => setShowStudyBoard(false)}
        onDashboard={onDashboard}
      />
    );
  }

  const aqidahScience = stageData.sciences[0];
  const books = aqidahScience.books || [];

  return (
    <div className="fixed inset-0 z-40 bg-slate-900 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-700 bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors"
        >
          <ArrowLeft size={18} /> Back
        </button>

        <h1 className="text-xl font-bold text-slate-100 flex items-center gap-3">
          <span>ʿAqīdah</span>
          <span lang="ar" dir="rtl" className="text-lg text-amber-400">العَقِيدَة</span>
        </h1>

        <button
          onClick={onDashboard}
          className="px-4 py-1.5 rounded bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-slate-900 text-sm font-semibold transition-all"
        >
          Dashboard
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-slate-900 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Title */}
          <div className="mb-8">
            <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold mb-2">Creed & Theology</p>
            <p className="text-slate-400 text-sm max-w-2xl">
              The foundation of worship — knowing Allah, His rights, and the articles of sound belief across four progressive stages.
            </p>
          </div>

          {/* Stage Tabs */}
          <div className="flex gap-2 mb-8 border-b border-slate-700 pb-4">
            {[1, 2, 3, 4].map((stage) => (
              <button
                key={stage}
                onClick={() => setActiveStage(stage)}
                className={`px-4 py-2 rounded text-sm font-medium transition-all ${
                  activeStage === stage
                    ? 'bg-amber-600 text-slate-900 shadow-lg'
                    : 'bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-600'
                }`}
              >
                Stage {stage}
              </button>
            ))}
          </div>

          {/* Stage Content */}
          {activeStage === 1 && (
            <div className="space-y-6">
              <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
                <h2 className="text-lg font-bold text-amber-400 mb-4">Stage 1: Foundation</h2>
                <p className="text-slate-300 text-sm mb-6">
                  Begin with the three fundamental principles and the greatest pillar of tawhid.
                </p>

                {/* Books Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {books.map((book) => (
                    <button
                      key={book.id}
                      onClick={() => setShowStudyBoard(true)}
                      className="p-6 bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600 rounded-lg hover:from-slate-600 hover:to-slate-700 hover:border-amber-600 transition-all group text-left"
                    >
                      <h3 className="font-bold text-slate-100 group-hover:text-amber-400 transition-colors mb-1">{book.title}</h3>
                      <p className="text-xs text-slate-400 mb-3" lang="ar" dir="rtl">{book.arabicTitle}</p>
                      <p className="text-sm text-slate-300 mb-4">{book.subtitle}</p>

                      <div className="flex flex-wrap gap-2">
                        {Object.keys(book.tracks).map((lang) => {
                          const tracks = book.tracks[lang as keyof typeof book.tracks];
                          return (
                            <div key={lang} className="flex flex-col gap-1 w-full">
                              <span className="text-xs font-medium text-amber-400">
                                {lang === 'en' ? 'English' : 'العربية'}
                              </span>
                              <div className="space-y-1">
                                {tracks.map((track) => {
                                  const completed = getCompletedCount('aqidah', book.id, track.id);
                                  const total = track.lessons.length;
                                  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
                                  return (
                                    <div key={track.id} className="flex items-center gap-2 text-xs">
                                      <span className="text-slate-400 flex-1 truncate">{track.label}</span>
                                      <div className="flex items-center gap-1">
                                        <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                          <div
                                            className="h-full bg-gradient-to-r from-amber-600 to-amber-500 transition-all"
                                            style={{ width: `${percentage}%` }}
                                          />
                                        </div>
                                        <span className="text-slate-400 w-10 text-right">{completed}/{total}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeStage === 2 && (
            <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
              <h2 className="text-lg font-bold text-amber-400 mb-4">Stage 2: Deepening</h2>
              <p className="text-slate-400">Coming soon...</p>
            </div>
          )}

          {activeStage === 3 && (
            <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
              <h2 className="text-lg font-bold text-amber-400 mb-4">Stage 3: Advanced Study</h2>
              <p className="text-slate-400">Coming soon...</p>
            </div>
          )}

          {activeStage === 4 && (
            <div className="bg-slate-800 rounded-lg border border-slate-700 p-6">
              <h2 className="text-lg font-bold text-amber-400 mb-4">Stage 4: Mastery</h2>
              <p className="text-slate-400">Coming soon...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
