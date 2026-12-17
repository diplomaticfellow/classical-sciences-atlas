import { useState, useEffect, useCallback } from 'react';

// ─── Type Definitions ─────────────────────────────────────────────────

export interface CompletionKey {
  scienceId: string;
  bookId: string;
  trackId: string;
  lessonNumber: number;
}

export interface TimestampedNote {
  id: string;
  text: string;
  timestamp?: number; // seconds in lecture video
  createdAt: number;
  updatedAt: number;
}

export interface PDFAnnotation {
  id: string;
  pageNumber: number;
  text: string;
  lectureTimestamp?: number; // optional link back to lecture timestamp
  lectureSeconds?: number; // optional video seconds (for precise seeking)
  type?: 'comment' | 'highlight' | 'underline'; // annotation type
  color?: string; // highlight color if applicable
  createdAt: number;
  updatedAt: number;
}

export interface LastPosition {
  scienceId: string;
  bookId: string;
  trackId: string;
  lessonIndex: number;
  lectureSeconds: number;
  timestamp: number;
}

export interface AlBasirahStateV3 {
  v: 3; // version
  
  // Completion: "scienceId:bookId:trackId:lessonNumber" → boolean
  completedLessons: Record<string, boolean>;
  
  // General notes (freeform): "scienceId:bookId:trackId:lessonNumber" → text
  generalNotes: Record<string, string>;
  
  // Timestamped notes: "scienceId:bookId:trackId:lessonNumber" → array of notes with timestamps
  timestampedNotes: Record<string, TimestampedNote[]>;
  
  // PDF annotations: "scienceId:bookId:pageNumber" → array of annotations
  pdfAnnotations: Record<string, PDFAnnotation[]>;
  
  // Last position (resume)
  lastPosition: LastPosition | null;
  
  // Layout preference
  layoutMode: '3col' | 'lessons-below';
  
  // Active stage per science
  activeStage: Record<string, number>;
  
  // Timestamp
  lastUpdated: number;
}

const STORAGE_KEY = 'alBasirah_state_v3';

const DEFAULT_STATE: AlBasirahStateV3 = {
  v: 3,
  completedLessons: {},
  generalNotes: {},
  timestampedNotes: {},
  pdfAnnotations: {},
  lastPosition: null,
  layoutMode: '3col',
  activeStage: { aqidah: 1 },
  lastUpdated: Date.now(),
};

// ─── Helper Functions ─────────────────────────────────────────────────

function getCompletionKey(key: CompletionKey): string {
  return `${key.scienceId}:${key.bookId}:${key.trackId}:${key.lessonNumber}`;
}

function getPDFAnnotationKey(scienceId: string, bookId: string, pageNumber: number): string {
  return `${scienceId}:${bookId}:${pageNumber}`;
}

// ─── Main Hook ─────────────────────────────────────────────────

export function useStudyState() {
  const [state, setState] = useState<AlBasirahStateV3>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AlBasirahStateV3;
        setState(parsed);
      }
    } catch (e) {
      console.error('Failed to load study state:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage immediately on change
  const saveState = useCallback((updates: Partial<AlBasirahStateV3>) => {
    setState((prev) => {
      const updated: AlBasirahStateV3 = {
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

  // Guard on visibility change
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

  // Guard on beforeunload
  useEffect(() => {
    const handleBeforeUnload = () => {
      const current = JSON.parse(localStorage.getItem(STORAGE_KEY) || JSON.stringify(DEFAULT_STATE));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // ─── Completion Management ─────────────────────────────────────────

  const isLessonComplete = useCallback(
    (key: CompletionKey): boolean => {
      const keyStr = getCompletionKey(key);
      return state.completedLessons[keyStr] || false;
    },
    [state.completedLessons]
  );

  const toggleLessonComplete = useCallback(
    (key: CompletionKey) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.completedLessons };
      updated[keyStr] = !updated[keyStr];
      saveState({ completedLessons: updated });
    },
    [state.completedLessons, saveState]
  );

  // ─── General Notes Management ───────────────────────────────────────

  const getGeneralNote = useCallback(
    (key: CompletionKey): string => {
      const keyStr = getCompletionKey(key);
      return state.generalNotes[keyStr] || '';
    },
    [state.generalNotes]
  );

  const saveGeneralNote = useCallback(
    (key: CompletionKey, note: string) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.generalNotes };
      if (note.trim()) {
        updated[keyStr] = note;
      } else {
        delete updated[keyStr];
      }
      saveState({ generalNotes: updated });
    },
    [state.generalNotes, saveState]
  );

  // ─── Timestamped Notes Management ───────────────────────────────────

  const getTimestampedNotes = useCallback(
    (key: CompletionKey): TimestampedNote[] => {
      const keyStr = getCompletionKey(key);
      return state.timestampedNotes[keyStr] || [];
    },
    [state.timestampedNotes]
  );

  const addTimestampedNote = useCallback(
    (key: CompletionKey, text: string, timestamp?: number) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.timestampedNotes };
      if (!updated[keyStr]) updated[keyStr] = [];
      
      const newNote: TimestampedNote = {
        id: `note_${Date.now()}_${Math.random()}`,
        text,
        timestamp,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      updated[keyStr].push(newNote);
      saveState({ timestampedNotes: updated });
      return newNote.id;
    },
    [state.timestampedNotes, saveState]
  );

  const updateTimestampedNote = useCallback(
    (key: CompletionKey, noteId: string, updates: Partial<TimestampedNote>) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.timestampedNotes };
      if (!updated[keyStr]) return;
      
      const idx = updated[keyStr].findIndex(n => n.id === noteId);
      if (idx >= 0) {
        updated[keyStr][idx] = {
          ...updated[keyStr][idx],
          ...updates,
          updatedAt: Date.now(),
        };
        saveState({ timestampedNotes: updated });
      }
    },
    [state.timestampedNotes, saveState]
  );

  const deleteTimestampedNote = useCallback(
    (key: CompletionKey, noteId: string) => {
      const keyStr = getCompletionKey(key);
      const updated = { ...state.timestampedNotes };
      if (!updated[keyStr]) return;
      
      updated[keyStr] = updated[keyStr].filter(n => n.id !== noteId);
      if (updated[keyStr].length === 0) {
        delete updated[keyStr];
      }
      saveState({ timestampedNotes: updated });
    },
    [state.timestampedNotes, saveState]
  );

  // ─── PDF Annotations Management ─────────────────────────────────────

  const getPDFAnnotations = useCallback(
    (scienceId: string, bookId: string, pageNumber: number): PDFAnnotation[] => {
      const keyStr = getPDFAnnotationKey(scienceId, bookId, pageNumber);
      return state.pdfAnnotations[keyStr] || [];
    },
    [state.pdfAnnotations]
  );

  const addPDFAnnotation = useCallback(
    (scienceId: string, bookId: string, pageNumber: number, text: string, lectureTimestamp?: number) => {
      const keyStr = getPDFAnnotationKey(scienceId, bookId, pageNumber);
      const updated = { ...state.pdfAnnotations };
      if (!updated[keyStr]) updated[keyStr] = [];
      
      const newAnnotation: PDFAnnotation = {
        id: `annot_${Date.now()}_${Math.random()}`,
        pageNumber,
        text,
        lectureTimestamp,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      updated[keyStr].push(newAnnotation);
      saveState({ pdfAnnotations: updated });
      return newAnnotation.id;
    },
    [state.pdfAnnotations, saveState]
  );

  const deletePDFAnnotation = useCallback(
    (scienceId: string, bookId: string, pageNumber: number, annotationId: string) => {
      const keyStr = getPDFAnnotationKey(scienceId, bookId, pageNumber);
      const updated = { ...state.pdfAnnotations };
      if (!updated[keyStr]) return;
      
      updated[keyStr] = updated[keyStr].filter(a => a.id !== annotationId);
      if (updated[keyStr].length === 0) {
        delete updated[keyStr];
      }
      saveState({ pdfAnnotations: updated });
    },
    [state.pdfAnnotations, saveState]
  );

  // ─── Position & Layout ─────────────────────────────────────────────

  const setLastPosition = useCallback(
    (position: LastPosition) => {
      saveState({ lastPosition: position });
    },
    [saveState]
  );

  const setLayoutMode = useCallback(
    (mode: '3col' | 'lessons-below') => {
      saveState({ layoutMode: mode });
    },
    [saveState]
  );

  const setActiveStage = useCallback(
    (scienceId: string, stage: number) => {
      const updated = { ...state.activeStage };
      updated[scienceId] = stage;
      saveState({ activeStage: updated });
    },
    [state.activeStage, saveState]
  );

  // ─── Progress Aggregation ──────────────────────────────────────────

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

  const getTotalLessonsInTrack = useCallback(
    (trackLessons: any[]): number => {
      return trackLessons.length;
    },
    []
  );

  const getOverallProgress = useCallback(
    (): { completed: number; total: number } => {
      const completed = Object.values(state.completedLessons).filter(Boolean).length;
      const total = Object.keys(state.completedLessons).length + completed;
      return { completed, total: Math.max(total, 1) };
    },
    [state.completedLessons]
  );

  return {
    state,
    isLoaded,
    
    // Completion
    isLessonComplete,
    toggleLessonComplete,
    
    // General notes
    getGeneralNote,
    saveGeneralNote,
    
    // Timestamped notes
    getTimestampedNotes,
    addTimestampedNote,
    updateTimestampedNote,
    deleteTimestampedNote,
    
    // PDF annotations
    getPDFAnnotations,
    addPDFAnnotation,
    deletePDFAnnotation,
    
    // Position & layout
    setLastPosition,
    setLayoutMode,
    setActiveStage,
    
    // Progress
    getCompletedCount,
    getTotalLessonsInTrack,
    getOverallProgress,
  };
}
