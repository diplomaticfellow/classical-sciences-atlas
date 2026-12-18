import { useState, useEffect, useCallback } from 'react';
import { formatTimestamp } from '@/utils/youtubePlayer';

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
  seconds?: number | undefined;
  formattedTime?: string | undefined;
  /** Legacy v3 field retained for backwards-compatible reads */
  timestamp?: number | undefined;
  createdAt: number;
  updatedAt: number;
}

export type PDFAnnotationType = 'highlight' | 'underline' | 'text';

export interface PDFAnnotationMeta {
  id: string;
  page: number;
  color: string;
  /** Optional link back to a specific lecture moment */
  lessonNumber?: number | undefined;
  lessonTitle?: string | undefined;
  lectureSeconds?: number | undefined;
  lectureTimestampFormatted?: string | undefined;
  createdAt: number;
  updatedAt: number;
}

export interface PDFHighlightAnnotation extends PDFAnnotationMeta {
  type: 'highlight';
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string | undefined;
}

export interface PDFUnderlineAnnotation extends PDFAnnotationMeta {
  type: 'underline';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  text?: string | undefined;
}

export interface PDFTextAnnotation extends PDFAnnotationMeta {
  type: 'text';
  /** Normalized page coordinates (0..1). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** PDF points / editor pixels at the base page scale. */
  fontSize?: number | undefined;
  text: string;
}

export type PDFAnnotation =
  | PDFHighlightAnnotation
  | PDFUnderlineAnnotation
  | PDFTextAnnotation;

export type NewPDFAnnotationInput =
  | {
      type: 'highlight';
      page: number;
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      text?: string | undefined;
      lessonNumber?: number | undefined;
      lessonTitle?: string | undefined;
      lectureSeconds?: number | undefined;
      lectureTimestampFormatted?: string | undefined;
    }
  | {
      type: 'underline';
      page: number;
      color: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      text?: string | undefined;
      lessonNumber?: number | undefined;
      lessonTitle?: string | undefined;
      lectureSeconds?: number | undefined;
      lectureTimestampFormatted?: string | undefined;
    }
  | {
      type: 'text';
      page: number;
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      fontSize?: number | undefined;
      text: string;
      lessonNumber?: number | undefined;
      lessonTitle?: string | undefined;
      lectureSeconds?: number | undefined;
      lectureTimestampFormatted?: string | undefined;
    };

export interface LastPosition {
  scienceId: string;
  bookId: string;
  trackId: string;
  language?: 'en' | 'ar' | undefined;
  lessonIndex: number;
  lectureSeconds: number;
  timestamp: number;
}

export interface AlBasirahStateV4 {
  v: 4;
  /** "scienceId:bookId:trackId:lessonNumber" -> boolean */
  completedLessons: Record<string, boolean>;
  /** "scienceId:bookId:trackId:lessonNumber" -> text */
  generalNotes: Record<string, string>;
  /** "scienceId:bookId:trackId:lessonNumber" -> TimestampedNote[] */
  timestampedNotes: Record<string, TimestampedNote[]>;
  /**
   * PDF annotations keyed strictly by PDF filename (e.g. "Thalāthah...pdf"),
   * using normalized 0..1 page coordinates so zooming/scrolling stay locked to the page.
   */
  pdfAnnotations: Record<string, PDFAnnotation[]>;
  lastPosition: LastPosition | null;
  layoutMode: '3col' | 'lessons-below';
  activeStage: Record<string, number>;
  lastUpdated: number;
}

export const STORAGE_KEY = 'alBasirah_state_v4';
export const LEGACY_STORAGE_KEY_V3 = 'alBasirah_state_v3';

const DEFAULT_STATE: AlBasirahStateV4 = {
  v: 4,
  completedLessons: {},
  generalNotes: {},
  timestampedNotes: {},
  pdfAnnotations: {},
  lastPosition: null,
  layoutMode: '3col',
  activeStage: { aqidah: 1 },
  lastUpdated: Date.now(),
};

// ─── Key Helpers ──────────────────────────────────────────────────────

export function getCompletionKey(key: CompletionKey): string {
  return `${key.scienceId}:${key.bookId}:${key.trackId}:${key.lessonNumber}`;
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ─── Migration & Storage Helpers ──────────────────────────────────────

interface LegacyStateV3 {
  v?: number;
  completedLessons?: Record<string, boolean>;
  generalNotes?: Record<string, string>;
  timestampedNotes?: Record<string, TimestampedNote[]>;
  lastPosition?: LastPosition | null;
  layoutMode?: '3col' | 'lessons-below';
  activeStage?: Record<string, number>;
  lastUpdated?: number;
}

function migrateLegacyV3State(raw: LegacyStateV3): AlBasirahStateV4 {
  const migratedNotes: Record<string, TimestampedNote[]> = {};
  if (raw.timestampedNotes) {
    for (const [k, notes] of Object.entries(raw.timestampedNotes)) {
      migratedNotes[k] = notes.map((n) => {
        const secs = n.seconds ?? n.timestamp;
        return {
          ...n,
          seconds: secs,
          formattedTime:
            n.formattedTime ?? (secs !== undefined ? formatTimestamp(secs) : undefined),
        };
      });
    }
  }

  return {
    v: 4,
    completedLessons: raw.completedLessons ?? {},
    generalNotes: raw.generalNotes ?? {},
    timestampedNotes: migratedNotes,
    pdfAnnotations: {},
    lastPosition: raw.lastPosition ?? null,
    layoutMode: raw.layoutMode ?? '3col',
    activeStage: raw.activeStage ?? { aqidah: 1 },
    lastUpdated: raw.lastUpdated ?? Date.now(),
  };
}

function normalizePDFAnnotations(value: unknown): Record<string, PDFAnnotation[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const normalized: Record<string, PDFAnnotation[]> = {};
  for (const [filename, rawList] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(rawList)) continue;
    normalized[filename] = rawList.flatMap((raw): PDFAnnotation[] => {
      if (!raw || typeof raw !== "object") return [];
      const item = raw as Record<string, unknown>;
      // Preserve previously saved comment pins as page-positioned text boxes.
      if (item.type === "comment" && typeof item.text === "string") {
        const x = Math.max(0, Math.min(0.68, Number(item.x) || 0));
        const y = Math.max(0, Math.min(0.82, Number(item.y) || 0));
        return [{
          ...(item as unknown as PDFAnnotationMeta),
          type: "text",
          x,
          y,
          w: Math.min(0.3, 1 - x),
          h: Math.min(0.14, 1 - y),
          fontSize: 11,
          text: item.text,
        }];
      }
      if (item.type === "highlight" || item.type === "underline" || item.type === "text") {
        return [item as unknown as PDFAnnotation];
      }
      return [];
    });
  }
  return normalized;
}

function readPersistedState(): AlBasirahStateV4 {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_STATE;
  }

  try {
    const v4Raw = window.localStorage.getItem(STORAGE_KEY);
    if (v4Raw) {
      const parsed = JSON.parse(v4Raw) as Partial<AlBasirahStateV4>;
      return {
        ...DEFAULT_STATE,
        ...parsed,
        v: 4,
        completedLessons: parsed.completedLessons ?? {},
        generalNotes: parsed.generalNotes ?? {},
        timestampedNotes: parsed.timestampedNotes ?? {},
        pdfAnnotations: normalizePDFAnnotations(parsed.pdfAnnotations),
        activeStage: parsed.activeStage ?? { aqidah: 1 },
      };
    }

    const v3Raw = window.localStorage.getItem(LEGACY_STORAGE_KEY_V3);
    if (v3Raw) {
      const migrated = migrateLegacyV3State(JSON.parse(v3Raw) as LegacyStateV3);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch (err) {
    console.error('Failed to load study state from localStorage:', err);
  }

  return DEFAULT_STATE;
}

function writePersistedState(state: AlBasirahStateV4): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save study state to localStorage:', err);
  }
}

// ─── Main Hook ────────────────────────────────────────────────────────

export function useStudyState() {
  const [state, setState] = useState<AlBasirahStateV4>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setState(readPersistedState());
    setIsLoaded(true);
  }, []);

  const updateState = useCallback((updater: (prev: AlBasirahStateV4) => AlBasirahStateV4) => {
    setState((prev) => {
      const next: AlBasirahStateV4 = {
        ...updater(prev),
        v: 4,
        lastUpdated: Date.now(),
      };
      writePersistedState(next);
      return next;
    });
  }, []);

  // ─── Completion Management ─────────────────────────────────────────

  const isLessonComplete = useCallback(
    (key: CompletionKey): boolean => {
      return Boolean(state.completedLessons[getCompletionKey(key)]);
    },
    [state.completedLessons]
  );

  const toggleLessonComplete = useCallback(
    (key: CompletionKey) => {
      const keyStr = getCompletionKey(key);
      updateState((prev) => ({
        ...prev,
        completedLessons: {
          ...prev.completedLessons,
          [keyStr]: !prev.completedLessons[keyStr],
        },
      }));
    },
    [updateState]
  );

  // ─── General Notes Management ───────────────────────────────────────

  const getGeneralNote = useCallback(
    (key: CompletionKey): string => {
      return state.generalNotes[getCompletionKey(key)] ?? '';
    },
    [state.generalNotes]
  );

  const saveGeneralNote = useCallback(
    (key: CompletionKey, note: string) => {
      const keyStr = getCompletionKey(key);
      updateState((prev) => {
        const nextNotes = { ...prev.generalNotes };
        if (note.trim()) {
          nextNotes[keyStr] = note;
        } else {
          delete nextNotes[keyStr];
        }
        return { ...prev, generalNotes: nextNotes };
      });
    },
    [updateState]
  );

  // ─── Timestamped Notes Management ───────────────────────────────────

  const getTimestampedNotes = useCallback(
    (key: CompletionKey): TimestampedNote[] => {
      return state.timestampedNotes[getCompletionKey(key)] ?? [];
    },
    [state.timestampedNotes]
  );

  const addTimestampedNote = useCallback(
    (key: CompletionKey, text: string, seconds?: number, formattedTime?: string): string => {
      const keyStr = getCompletionKey(key);
      const id = createId('note');
      const now = Date.now();
      const resolvedFormatted =
        formattedTime ?? (seconds !== undefined ? formatTimestamp(seconds) : undefined);

      const newNote: TimestampedNote = {
        id,
        text,
        seconds,
        formattedTime: resolvedFormatted,
        createdAt: now,
        updatedAt: now,
      };

      updateState((prev) => {
        const existing = prev.timestampedNotes[keyStr] ?? [];
        return {
          ...prev,
          timestampedNotes: {
            ...prev.timestampedNotes,
            [keyStr]: [...existing, newNote],
          },
        };
      });
      return id;
    },
    [updateState]
  );

  const updateTimestampedNote = useCallback(
    (key: CompletionKey, noteId: string, updates: Partial<TimestampedNote>) => {
      const keyStr = getCompletionKey(key);
      updateState((prev) => {
        const list = prev.timestampedNotes[keyStr];
        if (!list) return prev;
        return {
          ...prev,
          timestampedNotes: {
            ...prev.timestampedNotes,
            [keyStr]: list.map((n) =>
              n.id === noteId ? { ...n, ...updates, updatedAt: Date.now() } : n
            ),
          },
        };
      });
    },
    [updateState]
  );

  const deleteTimestampedNote = useCallback(
    (key: CompletionKey, noteId: string) => {
      const keyStr = getCompletionKey(key);
      updateState((prev) => {
        const list = prev.timestampedNotes[keyStr];
        if (!list) return prev;
        const filtered = list.filter((n) => n.id !== noteId);
        const nextMap = { ...prev.timestampedNotes };
        if (filtered.length === 0) {
          delete nextMap[keyStr];
        } else {
          nextMap[keyStr] = filtered;
        }
        return { ...prev, timestampedNotes: nextMap };
      });
    },
    [updateState]
  );

  // ─── Per-PDF-Filename Annotations Management ────────────────────────
  /** Copy legacy filename-keyed marks to a stable book/edition key without deleting the originals. */
  const migratePDFAnnotationsToDocument = useCallback((documentKey: string, legacyFilename: string) => {
    if (!documentKey || !legacyFilename || documentKey === legacyFilename) return;
    updateState((prev) => {
      if (prev.pdfAnnotations[documentKey] || !prev.pdfAnnotations[legacyFilename]?.length) return prev;
      return { ...prev, pdfAnnotations: { ...prev.pdfAnnotations, [documentKey]: [...prev.pdfAnnotations[legacyFilename]!] } };
    });
  }, [updateState]);


  const getPDFAnnotationsByFile = useCallback(
    (pdfFilename: string): PDFAnnotation[] => {
      const list = state.pdfAnnotations[pdfFilename] ?? [];
      return [...list].sort((a, b) =>
        a.page !== b.page ? a.page - b.page : a.createdAt - b.createdAt
      );
    },
    [state.pdfAnnotations]
  );

  const addPDFAnnotationByFile = useCallback(
    (pdfFilename: string, input: NewPDFAnnotationInput): PDFAnnotation => {
      const id = createId('annot');
      const now = Date.now();
      const formatted =
        input.lectureTimestampFormatted ??
        (input.lectureSeconds !== undefined ? formatTimestamp(input.lectureSeconds) : undefined);

      const created: PDFAnnotation = {
        ...input,
        id,
        page: Math.max(1, Math.floor(input.page)),
        lectureTimestampFormatted: formatted,
        createdAt: now,
        updatedAt: now,
      };

      updateState((prev) => {
        const existing = prev.pdfAnnotations[pdfFilename] ?? [];
        return {
          ...prev,
          pdfAnnotations: {
            ...prev.pdfAnnotations,
            [pdfFilename]: [...existing, created],
          },
        };
      });

      return created;
    },
    [updateState]
  );

  const updatePDFAnnotationByFile = useCallback(
    (
      pdfFilename: string,
      annotationId: string,
      updates: {
        text?: string;
        x?: number;
        y?: number;
        w?: number;
        h?: number;
        fontSize?: number;
        color?: string;
        lessonNumber?: number | undefined;
        lessonTitle?: string | undefined;
        lectureSeconds?: number | undefined;
        lectureTimestampFormatted?: string | undefined;
      }
    ) => {
      updateState((prev) => {
        const list = prev.pdfAnnotations[pdfFilename];
        if (!list) return prev;
        return {
          ...prev,
          pdfAnnotations: {
            ...prev.pdfAnnotations,
            [pdfFilename]: list.map((annot) => {
              if (annot.id !== annotationId) return annot;
              const nextSeconds =
                updates.lectureSeconds !== undefined
                  ? updates.lectureSeconds
                  : annot.lectureSeconds;
              const nextFormatted =
                updates.lectureTimestampFormatted !== undefined
                  ? updates.lectureTimestampFormatted
                  : nextSeconds !== undefined
                    ? formatTimestamp(nextSeconds)
                    : annot.lectureTimestampFormatted;
              return {
                ...annot,
                ...updates,
                lectureSeconds: nextSeconds,
                lectureTimestampFormatted: nextFormatted,
                updatedAt: Date.now(),
              } as PDFAnnotation;
            }),
          },
        };
      });
    },
    [updateState]
  );

  const deletePDFAnnotationByFile = useCallback(
    (pdfFilename: string, annotationId: string) => {
      updateState((prev) => {
        const list = prev.pdfAnnotations[pdfFilename];
        if (!list) return prev;
        const filtered = list.filter((a) => a.id !== annotationId);
        const nextMap = { ...prev.pdfAnnotations };
        if (filtered.length === 0) {
          delete nextMap[pdfFilename];
        } else {
          nextMap[pdfFilename] = filtered;
        }
        return { ...prev, pdfAnnotations: nextMap };
      });
    },
    [updateState]
  );

  const undoLastPDFAnnotationByFile = useCallback(
    (pdfFilename: string) => {
      updateState((prev) => {
        const list = prev.pdfAnnotations[pdfFilename];
        if (!list || list.length === 0) return prev;
        // Remove the most recently created annotation
        let newestIdx = 0;
        for (let i = 1; i < list.length; i++) {
          if ((list[i]?.createdAt ?? 0) >= (list[newestIdx]?.createdAt ?? 0)) {
            newestIdx = i;
          }
        }
        const nextList = list.filter((_, idx) => idx !== newestIdx);
        const nextMap = { ...prev.pdfAnnotations };
        if (nextList.length === 0) {
          delete nextMap[pdfFilename];
        } else {
          nextMap[pdfFilename] = nextList;
        }
        return { ...prev, pdfAnnotations: nextMap };
      });
    },
    [updateState]
  );

  const clearPDFAnnotationsByFile = useCallback(
    (pdfFilename: string) => {
      updateState((prev) => {
        const nextMap = { ...prev.pdfAnnotations };
        delete nextMap[pdfFilename];
        return { ...prev, pdfAnnotations: nextMap };
      });
    },
    [updateState]
  );

  // ─── Position & Layout ─────────────────────────────────────────────

  const setLastPosition = useCallback(
    (position: LastPosition) => {
      updateState((prev) => ({ ...prev, lastPosition: position }));
    },
    [updateState]
  );

  const setLayoutMode = useCallback(
    (mode: '3col' | 'lessons-below') => {
      updateState((prev) => ({ ...prev, layoutMode: mode }));
    },
    [updateState]
  );

  const setActiveStage = useCallback(
    (scienceId: string, stage: number) => {
      updateState((prev) => ({
        ...prev,
        activeStage: { ...prev.activeStage, [scienceId]: stage },
      }));
    },
    [updateState]
  );

  // ─── Progress Aggregation ──────────────────────────────────────────

  const getCompletedCount = useCallback(
    (scienceId: string, bookId: string, trackId: string): number => {
      const prefix = `${scienceId}:${bookId}:${trackId}:`;
      let count = 0;
      for (const [key, done] of Object.entries(state.completedLessons)) {
        if (done && key.startsWith(prefix)) {
          count++;
        }
      }
      return count;
    },
    [state.completedLessons]
  );

  const getOverallProgress = useCallback(
    (totalCurriculumLessons?: number): { completed: number; total: number } => {
      const completed = Object.values(state.completedLessons).filter(Boolean).length;
      const total =
        totalCurriculumLessons !== undefined && totalCurriculumLessons > 0
          ? totalCurriculumLessons
          : Math.max(Object.keys(state.completedLessons).length, completed);
      return { completed, total };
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

    // PDF annotations keyed by PDF filename
    getPDFAnnotationsByFile,
    migratePDFAnnotationsToDocument,
    addPDFAnnotationByFile,
    updatePDFAnnotationByFile,
    deletePDFAnnotationByFile,
    undoLastPDFAnnotationByFile,
    clearPDFAnnotationsByFile,

    // Position & layout
    setLastPosition,
    setLayoutMode,
    setActiveStage,

    // Progress
    getCompletedCount,
    getOverallProgress,
  };
}
