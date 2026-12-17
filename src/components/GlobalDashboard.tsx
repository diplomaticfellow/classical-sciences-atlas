import React from 'react';
import { X, Clock, BookOpen, MessageSquare, RotateCcw } from 'lucide-react';
import { useStudyState } from '@/hooks/useStudyState3';

interface GlobalDashboardProps {
  onClose: () => void;
}

export function GlobalDashboard({ onClose }: GlobalDashboardProps) {
  const { state, isLoaded, getOverallProgress } = useStudyState();

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center">
        <div className="bg-slate-800 rounded-lg shadow-2xl border border-slate-700 p-8 max-w-md w-full mx-4">
          <p className="text-slate-300">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const { completed, total } = getOverallProgress();
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const totalNotes = Object.keys(state.timestampedNotes).reduce(
    (sum, key) => sum + (state.timestampedNotes[key]?.length || 0),
    0
  );
  const totalAnnotations = Object.keys(state.pdfAnnotations).reduce(
    (sum, key) => sum + (state.pdfAnnotations[key]?.length || 0),
    0
  );

  const hasProgress = completed > 0 || totalNotes > 0 || totalAnnotations > 0;
  const lastUpdatedMins = Math.floor((Date.now() - state.lastUpdated) / 1000 / 60);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg shadow-2xl border border-slate-700 p-8 max-w-md w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-100">Dashboard</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors"
            aria-label="Close dashboard"
          >
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        {!hasProgress ? (
          <div className="text-center py-8">
            <BookOpen size={40} className="mx-auto text-slate-600 mb-3" />
            <p className="text-slate-400 font-medium">No study sessions yet</p>
            <p className="text-xs text-slate-500 mt-1">Start a lesson to track your progress</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Overall Progress */}
            <div className="bg-gradient-to-br from-amber-900/30 to-amber-800/20 rounded-lg p-4 border border-amber-700/40">
              <div className="flex items-center gap-3 mb-2">
                <BookOpen size={18} className="text-amber-400" />
                <span className="text-sm font-semibold text-amber-300">Overall Progress</span>
              </div>
              <div className="text-3xl font-bold text-amber-100 mb-2">{completionPercent}%</div>
              <p className="text-xs text-amber-200 mb-3">{completed} of {total} lessons</p>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-600 to-amber-500 transition-all duration-500"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>

            {/* Timestamped Notes */}
            <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/20 rounded-lg p-4 border border-blue-700/40">
              <div className="flex items-center gap-3 mb-2">
                <Clock size={18} className="text-blue-400" />
                <span className="text-sm font-semibold text-blue-300">Timestamped Notes</span>
              </div>
              <div className="text-2xl font-bold text-blue-100">{totalNotes}</div>
              <p className="text-xs text-blue-200 mt-1">notes with video timestamps</p>
            </div>

            {/* PDF Annotations */}
            <div className="bg-gradient-to-br from-teal-900/30 to-teal-800/20 rounded-lg p-4 border border-teal-700/40">
              <div className="flex items-center gap-3 mb-2">
                <MessageSquare size={18} className="text-teal-400" />
                <span className="text-sm font-semibold text-teal-300">PDF Annotations</span>
              </div>
              <div className="text-2xl font-bold text-teal-100">{totalAnnotations}</div>
              <p className="text-xs text-teal-200 mt-1">notes on book pages</p>
            </div>

            {/* Resume Position */}
            {state.lastPosition && (
              <div className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-lg p-4 border border-slate-600">
                <div className="flex items-center gap-2 mb-2">
                  <RotateCcw size={16} className="text-slate-400" />
                  <span className="text-xs font-medium text-slate-400">Last Update</span>
                </div>
                <p className="text-sm text-slate-300">
                  {lastUpdatedMins < 1 ? 'Just now' : `${lastUpdatedMins} min ago`}
                </p>
              </div>
            )}
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-6 py-2.5 px-4 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 font-medium text-sm transition-colors border border-slate-600 hover:border-slate-500"
        >
          Close
        </button>
      </div>
    </div>
  );
}
