import React from "react";
import { CheckCircle2, Circle } from "lucide-react";
import type { Lesson } from "@/data/curriculum";

interface LessonsPanelProps {
  lessons: Lesson[];
  activeLessonIndex: number;
  isLessonCompleted: (lessonNumber: number) => boolean;
  completedCount: number;
  isCurrentComplete: boolean;
  onSelectLesson: (index: number) => void;
  onToggleCurrentComplete: () => void;
  compact?: boolean;
}

export function LessonsPanel({
  lessons,
  activeLessonIndex,
  isLessonCompleted,
  completedCount,
  isCurrentComplete,
  onSelectLesson,
  onToggleCurrentComplete,
  compact = false,
}: LessonsPanelProps) {
  const totalLessons = lessons.length;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <div className={`bg-[#14100E] border border-[#362822] flex flex-col overflow-hidden min-h-0 ${
      compact ? "p-2.5 gap-2 flex-1" : "p-3.5 gap-3 h-full"
    }`}>
      <div className="flex items-center justify-between border-b border-[#362822] pb-2">
        <div>
          <h3 className="font-display text-sm text-[#C28D39] tracking-wide">Lessons</h3>
          <p className="font-body text-[11px] text-[#EFE5D2]/60 tabular-nums">
            {completedCount} of {totalLessons} completed ({pct}%)
          </p>
        </div>
        <div className="w-16 h-1.5 bg-[#362822] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#710912] to-[#C28D39] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto editorial-scroll space-y-1.5 pr-1 min-h-0">
        {lessons.map((lesson, idx) => {
          const active = idx === activeLessonIndex;
          const done = isLessonCompleted(lesson.lesson);

          return (
            <button
              key={lesson.lesson}
              onClick={() => onSelectLesson(idx)}
              className={`w-full text-left ${compact ? "px-2 py-1.5 text-[11px]" : "px-3 py-2 text-xs"} transition-all border flex items-start gap-2.5 cursor-pointer ${
                active
                  ? "bg-[#710912] border-[#C28D39] text-[#EFE5D2]"
                  : done
                    ? "bg-[#1a1411] border-[#362822] text-[#C28D39] hover:border-[#C28D39]/60"
                    : "bg-[#0D0D0D] border-[#362822] text-[#EFE5D2]/85 hover:border-[#C28D39]/50"
              }`}
            >
              <span className="mt-0.5 flex-shrink-0">
                {done ? (
                  <CheckCircle2
                    size={14}
                    className={active ? "text-[#EFE5D2]" : "text-[#C28D39]"}
                  />
                ) : (
                  <Circle size={14} className={active ? "text-[#EFE5D2]" : "text-[#362822]"} />
                )}
              </span>
              <span className={`font-body leading-snug ${compact ? "line-clamp-1" : "line-clamp-2"}`}>
                <span className="font-semibold mr-1.5 tabular-nums">{lesson.lesson}.</span>
                {lesson.title}
              </span>
            </button>
          );
        })}
      </div>

      <button
        onClick={onToggleCurrentComplete}
        className={`w-full ${compact ? "py-1.5 px-2 text-[10px]" : "py-2 px-3 text-xs"} font-body uppercase tracking-[0.12em] font-medium transition-colors border cursor-pointer flex-shrink-0 ${
          isCurrentComplete
            ? "bg-[#362822] border-[#C28D39] text-[#C28D39] hover:bg-[#362822]/80"
            : "bg-[#710912] border-[#C28D39]/45 text-[#EFE5D2] hover:bg-[#8a0d18]"
        }`}
      >
        {isCurrentComplete ? "✓ Lesson Completed" : "Mark Lesson Complete"}
      </button>
    </div>
  );
}
