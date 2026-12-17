import { useState, useEffect } from 'react';

export interface StudySession {
  bookId: string;
  language: 'en' | 'ar';
  explanationId: string;
  lessonIndex: number;
  layoutMode: 'right' | 'below';
  completedLessons: boolean[];
  notes: Record<number, string>;
  lastUpdated: number;
}

export interface DashboardState {
  completedLessons: number;
  totalLessons: number;
  activeStreak: number;
  savedNotesCount: number;
  lastSession: StudySession | null;
}

const STORAGE_KEY_SESSION = 'al-basirah-study-session';
const STORAGE_KEY_DASHBOARD = 'al-basirah-dashboard';

export function useStudyState(bookId: string) {
  const [session, setSession] = useState<StudySession | null>(null);
  const [dashboard, setDashboard] = useState<DashboardState | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_SESSION);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.bookId === bookId) {
          setSession(parsed);
        }
      }

      const dashStored = localStorage.getItem(STORAGE_KEY_DASHBOARD);
      if (dashStored) {
        setDashboard(JSON.parse(dashStored));
      }
    } catch (e) {
      console.error('Failed to load study state:', e);
    }
  }, [bookId]);

  // Save session to localStorage
  const saveSession = (newSession: Partial<StudySession>) => {
    const updated: StudySession = {
      ...session,
      bookId,
      lastUpdated: Date.now(),
      ...newSession,
    } as StudySession;
    setSession(updated);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(updated));
  };

  // Mark lesson complete and update dashboard
  const markLessonComplete = (lessonIndex: number, completed: boolean) => {
    setSession((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      updated.completedLessons[lessonIndex] = completed;
      updated.lastUpdated = Date.now();
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(updated));
      return updated;
    });

    // Update dashboard
    setDashboard((prev) => {
      const updated = {
        ...prev,
        completedLessons: (prev?.completedLessons || 0) + (completed ? 1 : -1),
        lastSession: session,
      } as DashboardState;
      localStorage.setItem(STORAGE_KEY_DASHBOARD, JSON.stringify(updated));
      return updated;
    });
  };

  // Auto-save notes
  const saveNote = (lessonIndex: number, note: string) => {
    setSession((prev) => {
      if (!prev) return null;
      const updated = { ...prev };
      updated.notes[lessonIndex] = note;
      updated.lastUpdated = Date.now();
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(updated));
      return updated;
    });
  };

  // Initialize new session
  const initializeSession = (
    language: 'en' | 'ar',
    explanationId: string,
    totalLessons: number
  ) => {
    const newSession: StudySession = {
      bookId,
      language,
      explanationId,
      lessonIndex: 0,
      layoutMode: 'right',
      completedLessons: new Array(totalLessons).fill(false),
      notes: {},
      lastUpdated: Date.now(),
    };
    setSession(newSession);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(newSession));
  };

  return {
    session,
    dashboard,
    saveSession,
    markLessonComplete,
    saveNote,
    initializeSession,
  };
}
