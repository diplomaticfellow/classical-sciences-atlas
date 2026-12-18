import React, { useState } from "react";
import { Clock, Trash2, Pencil, Check, X, Play, Pause, PanelRightClose } from "lucide-react";
import type { TimestampedNote } from "@/hooks/useStudyState3";
import { capturePlaybackTime, formatTimestamp, tryParseTimestamp } from "@/utils/youtubePlayer";
import type { YouTubePlayerStatus } from "./YouTubeLecturePlayer";

interface NotesPanelProps {
  playerId: string;
  playerStatus: YouTubePlayerStatus;
  liveSeconds: number;
  noteText: string;
  timestampedNotes: TimestampedNote[];
  onNoteChange: (text: string) => void;
  onAddTimestampedNote: (text: string, seconds: number, formattedTime: string) => void;
  onUpdateTimestampedNote: (noteId: string, updates: Partial<TimestampedNote>) => void;
  onDeleteTimestampedNote: (noteId: string) => void;
  onSeekTimestamp: (seconds: number, shouldPause: boolean) => void;
  onMinimize: () => void;
  compact?: boolean;
}

export function NotesPanel({
  playerId,
  playerStatus,
  liveSeconds,
  noteText,
  timestampedNotes,
  onNoteChange,
  onAddTimestampedNote,
  onUpdateTimestampedNote,
  onDeleteTimestampedNote,
  onSeekTimestamp,
  onMinimize,
  compact = false,
}: NotesPanelProps) {
  const [pinText, setPinText] = useState("");
  const [manualMode, setManualMode] = useState(false);
  const [manualTimeInput, setManualTimeInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editTimeInput, setEditTimeInput] = useState("");

  const showManualInput = playerStatus !== "ready" || manualMode;

  const handlePinTimestamp = () => {
    setPinError(null);
    const textToSave = pinText.trim() || noteText.trim();
    if (!textToSave) {
      setPinError("Enter a note to pin with this timestamp.");
      return;
    }

    let resolvedSeconds: number | null = null;

    if (!manualMode && playerStatus === "ready") {
      const snap = capturePlaybackTime(playerId);
      if (snap.available) {
        resolvedSeconds = snap.seconds;
      }
    }

    if (resolvedSeconds === null) {
      // Fallback to manual timestamp input rather than silently saving 00:00
      const parsed = tryParseTimestamp(manualTimeInput);
      if (parsed === null) {
        setPinError(
          playerStatus === "ready"
            ? "Enter a valid time (MM:SS or HH:MM:SS)."
            : "Player API unavailable — enter time manually (MM:SS, e.g. 04:15).",
        );
        return;
      }
      resolvedSeconds = parsed;
    }

    const formatted = formatTimestamp(resolvedSeconds);
    onAddTimestampedNote(textToSave, resolvedSeconds, formatted);
    if (pinText.trim()) {
      setPinText("");
    }
    if (showManualInput) {
      setManualTimeInput("");
    }
  };

  const startEdit = (note: TimestampedNote) => {
    const secs = note.seconds ?? note.timestamp ?? 0;
    setEditingId(note.id);
    setEditText(note.text);
    setEditTimeInput(note.formattedTime ?? formatTimestamp(secs));
  };

  const saveEdit = (note: TimestampedNote) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    const parsedSecs = tryParseTimestamp(editTimeInput);
    const nextSeconds = parsedSecs ?? note.seconds ?? note.timestamp ?? 0;
    onUpdateTimestampedNote(note.id, {
      text: trimmed,
      seconds: nextSeconds,
      formattedTime: formatTimestamp(nextSeconds),
    });
    setEditingId(null);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#14100E] border border-[#362822] p-3.5 overflow-hidden min-h-0">
      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#362822] flex-shrink-0">
        <div>
          <h3 className="font-display text-sm text-[#C28D39] tracking-wide">Personal Notes</h3>
          <p className="font-body text-[10px] text-[#EFE5D2]/50 mt-0.5">
            {timestampedNotes.length} timestamped passages
          </p>
        </div>
        <button
          type="button"
          onClick={onMinimize}
          className="inline-flex items-center gap-1.5 px-2 py-1 border border-[#362822] hover:border-[#C28D39] text-[10px] font-body uppercase tracking-[0.08em] text-[#EFE5D2]/65 hover:text-[#C28D39] cursor-pointer"
          aria-label="Minimize personal notes"
          title="Minimize personal notes and expand the PDF"
        >
          <PanelRightClose size={12} />
          <span>Minimize</span>
        </button>
      </div>

      {/* Pinned Timestamped Notes */}
      {timestampedNotes.length > 0 && (
        <div
          className={`notes-timestamp-list mb-2.5 pb-2.5 border-b border-[#362822] overflow-y-auto editorial-scroll space-y-2 flex-shrink-0 ${
            compact ? "max-h-[32%] min-h-[56px]" : "max-h-[38%] min-h-[72px]"
          }`}
        >
          <p className="font-body text-[9px] uppercase tracking-[0.12em] text-[#C28D39]/80 pb-1">
            Timestamped passages · scroll independently
          </p>
          {timestampedNotes.map((note) => {
            const secs = note.seconds ?? note.timestamp;
            const timeLabel =
              note.formattedTime ?? (secs !== undefined ? formatTimestamp(secs) : undefined);
            const isEditing = editingId === note.id;

            return (
              <div
                key={note.id}
                className="bg-[#0D0D0D] border border-[#362822] px-2.5 py-2 text-xs"
              >
                {isEditing ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editTimeInput}
                        onChange={(e) => setEditTimeInput(e.target.value)}
                        placeholder="MM:SS"
                        className="w-20 bg-[#16110E] border border-[#362822] px-2 py-1 text-[11px] text-[#C28D39] font-body focus:outline-none focus:border-[#C28D39]"
                      />
                      <div className="flex-1" />
                      <button
                        onClick={() => saveEdit(note)}
                        className="text-[#C28D39] hover:text-[#EFE5D2] p-0.5 cursor-pointer"
                        title="Save"
                      >
                        <Check size={13} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="text-[#EFE5D2]/50 hover:text-[#EFE5D2] p-0.5 cursor-pointer"
                        title="Cancel"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      className="w-full bg-[#16110E] border border-[#362822] px-2 py-1 text-xs text-[#EFE5D2] font-body focus:outline-none focus:border-[#C28D39]"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      {secs !== undefined && timeLabel ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onSeekTimestamp(secs, false)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#710912]/80 hover:bg-[#710912] border border-[#C28D39]/40 text-[#EFE5D2] font-body text-[11px] tabular-nums transition-colors cursor-pointer"
                            title="Jump and play at this timestamp"
                          >
                            <Play size={10} />
                            {timeLabel}
                          </button>
                          <button
                            onClick={() => onSeekTimestamp(secs, true)}
                            className="p-0.5 border border-[#362822] hover:border-[#C28D39] text-[#C28D39] transition-colors cursor-pointer"
                            title="Seek and pause at this timestamp"
                          >
                            <Pause size={10} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[#EFE5D2]/40">Note</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => startEdit(note)}
                          className="text-[#EFE5D2]/45 hover:text-[#C28D39] transition-colors cursor-pointer"
                          title="Edit note"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          onClick={() => onDeleteTimestampedNote(note.id)}
                          className="text-[#EFE5D2]/45 hover:text-[#710912] transition-colors cursor-pointer"
                          title="Delete note"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                    <p className="font-body text-[#EFE5D2]/90 leading-relaxed whitespace-pre-wrap">
                      {note.text}
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pin Timestamp Capture Form */}
      <div className="mb-2.5 pb-2.5 border-b border-[#362822] space-y-1.5 flex-shrink-0">
        <input
          type="text"
          value={pinText}
          onChange={(e) => {
            setPinText(e.target.value);
            if (pinError) setPinError(null);
          }}
          placeholder="Timestamp note (or leave empty to pin general note)..."
          className="w-full bg-[#0D0D0D] text-[#EFE5D2] placeholder-[#EFE5D2]/40 px-2.5 py-1.5 border border-[#362822] text-xs font-body focus:outline-none focus:border-[#C28D39]"
        />

        <div className="flex items-center gap-2">
          {showManualInput ? (
            <input
              type="text"
              value={manualTimeInput}
              onChange={(e) => {
                setManualTimeInput(e.target.value);
                if (pinError) setPinError(null);
              }}
              placeholder="MM:SS"
              aria-label="Manual timestamp"
              className="w-24 bg-[#0D0D0D] text-[#C28D39] placeholder-[#EFE5D2]/35 px-2 py-1.5 border border-[#362822] text-xs font-body tabular-nums focus:outline-none focus:border-[#C28D39]"
            />
          ) : (
            <span className="px-2 py-1.5 bg-[#0D0D0D] border border-[#362822] text-[11px] font-body text-[#C28D39] tabular-nums">
              {formatTimestamp(liveSeconds)}
            </span>
          )}

          {playerStatus === "ready" && (
            <button
              type="button"
              onClick={() => setManualMode((v) => !v)}
              className="px-2 py-1.5 border border-[#362822] hover:border-[#C28D39]/60 text-[10px] font-body uppercase tracking-[0.08em] text-[#EFE5D2]/65 hover:text-[#EFE5D2] cursor-pointer"
              title="Toggle manual timestamp entry"
            >
              {manualMode ? "Auto" : "Edit"}
            </button>
          )}

          <button
            type="button"
            onClick={handlePinTimestamp}
            className="flex-1 py-1.5 px-3 bg-[#710912] hover:bg-[#8a0d18] border border-[#C28D39]/40 text-[#EFE5D2] text-[11px] font-body uppercase tracking-[0.1em] font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Clock size={12} />
            Pin Timestamp
          </button>
        </div>

        {pinError && <p className="font-body text-[11px] text-[#C28D39]">{pinError}</p>}
      </div>

      {/* General Lesson Notes (Autosaved) */}
      <textarea
        value={noteText}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder="General lesson notes (auto-saved per teacher & lesson)..."
        className="flex-1 min-h-[88px] bg-[#0D0D0D] text-[#EFE5D2] placeholder-[#EFE5D2]/35 px-3 py-2 border border-[#362822] resize-none text-xs font-body leading-relaxed focus:outline-none focus:border-[#C28D39] editorial-scroll"
      />
    </div>
  );
}
