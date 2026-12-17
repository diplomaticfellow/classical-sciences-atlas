import { useState, useEffect, useCallback } from 'react';

export interface CompletionKey {
  scienceId: string;
  bookId: string;
  trackId: string;
  lessonNumber: number;
}

export interface NotesKey extends CompletionKey {
  pageNote?: string;
}

export interface LastPosition {
  scienceId: string;
  bookId: string;
  trackId: string;
  lessonIndex: number;
  seconds: number;
  timestamp: number;
}

export interface AlBasirahState {
  v: 1; // version
  completedLessons: Record<string, boolean>; // keyed by "scienceId:bookId:trackId:lessonNumber"
  notes: Record<string, string>; // keyed by "scienceId:bookId:trackId:lessonNumber"
  lastPosition: LastPosition | null;
  layoutMode: '3col' | 'lessons-below';
  activeStage: Record<string, number>; // keyed by scienceId, default 1
  lastUpdated: number;
}

const STORAGE_KEY = 'alBasirah_state_v1';

const DEFAULT_STATE: AlBasirahState = {
  v: 1,
  completedLessons: {},
  notes: {},
  lastPosition: null,
  layoutMode: '3col',
  activeStage: { aqidah: 1 },
  lastUpdated: Date.now(),
};

export function useStudyState() {
  const [state, setState] = useState<AlBasirahState>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AlBasirahState;
        setState(parsed);
      }
    } catch (e) {
      console.error('Failed to load study state:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage immediately on change
  const saveState = useCallback((updates: Partial<AlBasirahState>) => {
    setState((prev) => {
      const updated: AlBasirahState = {
        ...prev,
        ...updates,
        lastUpdated: Date.now(),
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save study state:', e);
      }
      return updated;
    });
  }, []);

  // Save on visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || JSON.stringify(DEFAULT_STATE));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Save on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || JSON.stringify(DEFAULT_STATE));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Helper to get completion key string
  const getCompletionKey = (key: CompletionKey): string => {
    return `${key.scienceId}:${key.bookId}:${key.trackId}:${key.lessonNumber}`;
  };

  // Check if lesson is complete
  const isLessonComplete = useCallback(
    (key: CompletionKey): boolean => {
      const keyStr = getCompletionKey(key);
      return state.completedLessons[keyStr] || false;
    },
    [state.completedLessons]
  );

  // Toggle lesson completion
  const toggleLessonComplete = useCallback(
    (key: CompletionKey) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.completedLessons };
      updated[keyStr] = !updated[keyStr];
      saveState({ completedLessons: updated });
    },
    [state.completedLessons, saveState]
  );

  // Get note for lesson
  const getNote = useCallback(
    (key: CompletionKey): string => {
      const keyStr = getCompletionKey(key);
      return state.notes[keyStr] || '';
    },
    [state.notes]
  );

  // Save note for lesson
  const saveNote = useCallback(
    (key: CompletionKey, note: string) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.notes };
      if (note.trim()) {
        updated[keyStr] = note;
      } else {
        delete updated[keyStr];
      }
      saveState({ notes: updated });
    },
    [state.notes, saveState]
  );

  // Set last position
  const setLastPosition = useCallback(
    (position: LastPosition) => {
      saveState({ lastPosition: position });
    },
    [saveState]
  );

  // Set layout mode
  const setLayoutMode = useCallback(
    (mode: '3col' | 'lessons-below') => {
      saveState({ layoutMode: mode });
    },
    [saveState]
  );

  // Set active stage for science
  const setActiveStage = useCallback(
    (scienceId: string, stage: number) => {
      const updated = { ...state.activeStage };
      updated[scienceId] = stage;
      saveState({ activeStage: updated });
    },
    [state.activeStage, saveState]
  );

  // Get completion count for a book/track
  const getCompletedCount = useCallback(
    (scienceId: string, bookId: string, trackId: string): number => {
      let count = 0;
      Object.entries(state.completedLessons).forEach(([key, completed]) => {
        if (completed && key.startsWith(`${scienceId}:${bookId}:${trackId}:`)) {
          count++;
        }
      });
      return count;
    },
    [state.completedLessons]
  );

  return {
    state,
    isLoaded,
    isLessonComplete,
    toggleLessonComplete,
    getNote,
    saveNote,
    setLastPosition,
    setLayoutMode,
    setActiveStage,
    getCompletedCount,
  };
}
