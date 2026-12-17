import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, Trash2, Check, X, Clock } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist/types/src/display/api";
import type {
  NewPDFAnnotationInput,
  PDFAnnotation,
  PDFCommentAnnotation,
} from "@/hooks/useStudyState3";
import { formatTimestamp } from "@/utils/youtubePlayer";

export type PDFToolMode = "read" | "highlight" | "underline" | "comment";

interface PDFPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  defaultAspectRatio: number;
  activeTool: PDFToolMode;
  activeColor: string;
  annotations: PDFAnnotation[];
  selectedCommentId: string | null;
  draftComment: { page: number; x: number; y: number; color: string } | null;
  currentLessonNumber: number;
  currentLessonTitle: string;
  liveSeconds: number;
  playerReady: boolean;
  onSelectComment: (id: string | null) => void;
  onOpenCommentDraft: (page: number, x: number, y: number) => void;
  onCancelCommentDraft: () => void;
  onAddAnnotation: (input: NewPDFAnnotationInput) => void;
  onUpdateComment: (id: string, text: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onJumpToLectureTimestamp: (lessonNumber: number | undefined, seconds: number) => void;
  registerPageElement: (pageNumber: number, el: HTMLDivElement | null) => void;
}

export function PDFPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  defaultAspectRatio,
  activeTool,
  activeColor,
  annotations,
  selectedCommentId,
  draftComment,
  currentLessonNumber,
  currentLessonTitle,
  liveSeconds,
  playerReady,
  onSelectComment,
  onOpenCommentDraft,
  onCancelCommentDraft,
  onAddAnnotation,
  onUpdateComment,
  onDeleteAnnotation,
  onJumpToLectureTimestamp,
  registerPageElement,
}: PDFPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [isNearViewport, setIsNearViewport] = useState(pageNumber <= 3);
  const [baseSize, setBaseSize] = useState<{ width: number; height: number } | null>(null);

  // Pointer drag state for highlight / underline
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  // Inline comment draft & edit text state
  const [draftText, setDraftText] = useState("");
  const [linkLectureTime, setLinkLectureTime] = useState(false);
  const [editText, setEditText] = useState("");
  const [isEditingSelected, setIsEditingSelected] = useState(false);

  const selectedComment: PDFCommentAnnotation | null =
    (annotations.find(
      (a): a is PDFCommentAnnotation => a.id === selectedCommentId && a.type === "comment"
    ) as PDFCommentAnnotation | undefined) ?? null;

  useEffect(() => {
    setIsEditingSelected(false);
    if (selectedComment) {
      setEditText(selectedComment.text);
    }
  }, [selectedCommentId, selectedComment]);

  useEffect(() => {
    if (draftComment && draftComment.page === pageNumber) {
      setDraftText("");
      setLinkLectureTime(false);
    }
  }, [draftComment, pageNumber]);

  // Observe proximity to viewport so large PDFs render lazily without stalling mobile devices
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsNearViewport(true);
          }
        }
      },
      { rootMargin: "700px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const targetCssWidth = Math.max(220, (containerWidth > 0 ? containerWidth - 24 : 360) * zoom);
  const cssWidth = targetCssWidth;
  const cssHeight = baseSize
    ? (baseSize.height / baseSize.width) * cssWidth
    : cssWidth * defaultAspectRatio;

  // Render PDF page into <canvas> when visible & dimensions/zoom update
  useEffect(() => {
    if (!isNearViewport) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled) return;
        const unscaled = page.getViewport({ scale: 1 });
        setBaseSize((prev) =>
          prev && prev.width === unscaled.width && prev.height === unscaled.height
            ? prev
            : { width: unscaled.width, height: unscaled.height }
        );

        const canvas = canvasRef.current;
        if (!canvas) return;

        const displayScale = targetCssWidth / unscaled.width;
        const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const renderViewport = page.getViewport({ scale: displayScale * dpr });

        canvas.width = Math.max(1, Math.floor(renderViewport.width));
        canvas.height = Math.max(1, Math.floor(renderViewport.height));

        // Fill canvas with white before rendering so pages without an
        // explicit background (common in Arabic PDFs) don't appear black
        // against the dark scroll container.
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        renderTask = page.render({
          canvas,
          viewport: renderViewport,
        });

        return renderTask.promise;
      })
      .catch((err: unknown) => {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        if (!cancelled) {
          console.error(`Failed to render PDF page ${pageNumber}:`, err);
        }
      });

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore cancellation errors
        }
      }
    };
  }, [pdfDoc, pageNumber, isNearViewport, targetCssWidth]);

  const getRelativeCoords = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 0.5, y: 0.5 };
    }
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === "read") return;
    if ((e.target as HTMLElement).closest("[data-annot-ui]")) return;

    const pt = getRelativeCoords(e.clientX, e.clientY);

    if (activeTool === "comment") {
      onSelectComment(null);
      onOpenCommentDraft(pageNumber, pt.x, pt.y);
      return;
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // jsdom or unsupported pointer capture
    }
    setDragOrigin(pt);
    setDragCurrent(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOrigin || (activeTool !== "highlight" && activeTool !== "underline")) return;
    setDragCurrent(getRelativeCoords(e.clientX, e.clientY));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOrigin || !dragCurrent) {
      setDragOrigin(null);
      setDragCurrent(null);
      return;
    }

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }

    if (activeTool === "highlight") {
      const x = Math.min(dragOrigin.x, dragCurrent.x);
      const y = Math.min(dragOrigin.y, dragCurrent.y);
      const w = Math.max(0.05, Math.abs(dragCurrent.x - dragOrigin.x));
      const h = Math.max(0.024, Math.abs(dragCurrent.y - dragOrigin.y));

      onAddAnnotation({
        type: "highlight",
        page: pageNumber,
        color: activeColor,
        x,
        y,
        w: Math.min(1 - x, w),
        h: Math.min(1 - y, h),
      });
    } else if (activeTool === "underline") {
      const x1 = Math.min(dragOrigin.x, dragCurrent.x);
      const x2 = Math.max(x1 + 0.05, Math.max(dragOrigin.x, dragCurrent.x));
      const lineY = dragOrigin.y;

      onAddAnnotation({
        type: "underline",
        page: pageNumber,
        color: activeColor,
        x1,
        y1: lineY,
        x2: Math.min(1, x2),
        y2: lineY,
      });
    }

    setDragOrigin(null);
    setDragCurrent(null);
  };

  const handleSaveCommentDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftComment || !draftText.trim()) return;

    onAddAnnotation({
      type: "comment",
      page: pageNumber,
      color: draftComment.color,
      x: draftComment.x,
      y: draftComment.y,
      text: draftText.trim(),
      lessonNumber: linkLectureTime ? currentLessonNumber : undefined,
      lessonTitle: linkLectureTime ? currentLessonTitle : undefined,
      lectureSeconds: linkLectureTime && playerReady ? liveSeconds : undefined,
      lectureTimestampFormatted:
        linkLectureTime && playerReady ? formatTimestamp(liveSeconds) : undefined,
    });
    onCancelCommentDraft();
  };

  const isDraftOnThisPage = draftComment !== null && draftComment.page === pageNumber;

  // Compute live drag preview
  const previewHighlight =
    dragOrigin && dragCurrent && activeTool === "highlight"
      ? {
          x: Math.min(dragOrigin.x, dragCurrent.x),
          y: Math.min(dragOrigin.y, dragCurrent.y),
          w: Math.max(0.03, Math.abs(dragCurrent.x - dragOrigin.x)),
          h: Math.max(0.02, Math.abs(dragCurrent.y - dragOrigin.y)),
        }
      : null;

  const previewUnderline =
    dragOrigin && dragCurrent && activeTool === "underline"
      ? {
          x1: Math.min(dragOrigin.x, dragCurrent.x),
          x2: Math.max(
            Math.min(dragOrigin.x, dragCurrent.x) + 0.03,
            Math.max(dragOrigin.x, dragCurrent.x)
          ),
          y: dragOrigin.y,
        }
      : null;

  const highlights = annotations.filter((a) => a.type === "highlight");
  const underlines = annotations.filter((a) => a.type === "underline");
  const comments = annotations.filter((a) => a.type === "comment");

  return (
    <div
      data-page={pageNumber}
      ref={(el) => {
        wrapperRef.current = el;
        registerPageElement(pageNumber, el);
      }}
      style={{ width: `${cssWidth}px`, height: `${cssHeight}px` }}
      className="relative mx-auto bg-white shadow-lg flex-shrink-0 select-none"
    >
      {/* 1. Rendered PDF.js Page Canvas */}
      <canvas
        ref={canvasRef}
        style={{ width: `${cssWidth}px`, height: `${cssHeight}px`, display: "block" }}
      />

      {/* 2. Page-Locked Overlaid Annotation Layer */}
      <div
        ref={overlayRef}
        data-testid={`pdf-page-overlay-${pageNumber}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setDragOrigin(null);
          setDragCurrent(null);
        }}
        style={{
          touchAction: activeTool === "read" ? "auto" : "none",
        }}
        className={`absolute inset-0 ${
          activeTool === "read"
            ? "pointer-events-none"
            : activeTool === "comment"
              ? "pointer-events-auto cursor-cell"
              : "pointer-events-auto cursor-crosshair"
        }`}
      >
        {/* Saved Highlights */}
        {highlights.map((item) => (
          <div
            key={item.id}
            style={{
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              width: `${item.w * 100}%`,
              height: `${item.h * 100}%`,
              backgroundColor: item.color,
              opacity: 0.35,
              mixBlendMode: "multiply",
            }}
            className="absolute pointer-events-none"
          />
        ))}

        {/* Saved Underlines (SVG scaled to page percentage) */}
        {underlines.length > 0 || previewUnderline ? (
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {underlines.map((line) => (
              <line
                key={line.id}
                x1={`${line.x1 * 100}%`}
                y1={`${line.y1 * 100}%`}
                x2={`${line.x2 * 100}%`}
                y2={`${line.y2 * 100}%`}
                stroke={line.color}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            ))}
            {previewUnderline && (
              <line
                x1={`${previewUnderline.x1 * 100}%`}
                y1={`${previewUnderline.y * 100}%`}
                x2={`${previewUnderline.x2 * 100}%`}
                y2={`${previewUnderline.y * 100}%`}
                stroke={activeColor}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray="4 2"
              />
            )}
          </svg>
        ) : null}

        {/* Live Highlight Drag Preview */}
        {previewHighlight && (
          <div
            style={{
              left: `${previewHighlight.x * 100}%`,
              top: `${previewHighlight.y * 100}%`,
              width: `${previewHighlight.w * 100}%`,
              height: `${previewHighlight.h * 100}%`,
              backgroundColor: activeColor,
              opacity: 0.35,
              mixBlendMode: "multiply",
            }}
            className="absolute pointer-events-none border border-[#0D0D0D]/40"
          />
        )}

        {/* Saved Comment Pins (clickable even in READ mode) */}
        {comments.map((pin) => {
          const isSelected = selectedCommentId === pin.id;
          return (
            <button
              key={pin.id}
              type="button"
              data-annot-ui
              onClick={(e) => {
                e.stopPropagation();
                onSelectComment(isSelected ? null : pin.id);
              }}
              style={{
                left: `${pin.x * 100}%`,
                top: `${pin.y * 100}%`,
                backgroundColor: pin.color,
                color: pin.color === "#710912" ? "#EFE5D2" : "#0D0D0D",
              }}
              title={pin.text}
              className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border border-[#0D0D0D] shadow-md flex items-center justify-center cursor-pointer transition-transform ${
                isSelected ? "scale-125 ring-2 ring-[#EFE5D2]" : "hover:scale-110"
              }`}
            >
              <MessageSquare size={11} />
            </button>
          );
        })}

        {/* Selected Comment Popover */}
        {selectedComment && (
          <div
            data-annot-ui
            style={{
              left: `${Math.min(Math.max(selectedComment.x * 100, 8), 55)}%`,
              top: `${Math.min(selectedComment.y * 100 + 3, 72)}%`,
            }}
            className="pointer-events-auto absolute z-20 w-56 bg-[#0D0D0D] border border-[#C28D39] p-2.5 shadow-2xl text-xs space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-[10px] uppercase tracking-[0.1em] text-[#C28D39]">
                Page {pageNumber} · Note
              </span>
              <div className="flex items-center gap-1.5">
                {selectedComment.lectureSeconds !== undefined && (
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToLectureTimestamp(
                        selectedComment.lessonNumber,
                        selectedComment.lectureSeconds!
                      )
                    }
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#710912] text-[#EFE5D2] text-[10px] font-body tabular-nums cursor-pointer"
                  >
                    <Clock size={9} />
                    {selectedComment.lectureTimestampFormatted ??
                      formatTimestamp(selectedComment.lectureSeconds)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAnnotation(selectedComment.id);
                    onSelectComment(null);
                  }}
                  className="text-[#EFE5D2]/60 hover:text-[#710912] cursor-pointer"
                  title="Delete note"
                >
                  <Trash2 size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectComment(null)}
                  className="text-[#EFE5D2]/60 hover:text-[#EFE5D2] cursor-pointer"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {isEditingSelected ? (
              <div className="space-y-1.5">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={2}
                  className="w-full bg-[#16110E] border border-[#362822] px-2 py-1 text-xs text-[#EFE5D2] font-body focus:outline-none focus:border-[#C28D39]"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditingSelected(false)}
                    className="px-2 py-0.5 border border-[#362822] text-[10px] text-[#EFE5D2]/70 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editText.trim()) {
                        onUpdateComment(selectedComment.id, editText.trim());
                        setIsEditingSelected(false);
                      }
                    }}
                    className="px-2 py-0.5 bg-[#710912] text-[#EFE5D2] text-[10px] cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <p
                onClick={() => setIsEditingSelected(true)}
                className="font-body text-[#EFE5D2] leading-relaxed whitespace-pre-wrap cursor-text"
                title="Click to edit note"
              >
                {selectedComment.text}
              </p>
            )}
          </div>
        )}

        {/* Inline Draft Comment Popover */}
        {isDraftOnThisPage && draftComment && (
          <form
            data-annot-ui
            onSubmit={handleSaveCommentDraft}
            style={{
              left: `${Math.min(Math.max(draftComment.x * 100, 6), 52)}%`,
              top: `${Math.min(draftComment.y * 100 + 3, 68)}%`,
            }}
            className="pointer-events-auto absolute z-20 w-56 bg-[#0D0D0D] border border-[#C28D39] p-2.5 shadow-2xl text-xs space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-xs text-[#C28D39]">
                Add Comment (p. {pageNumber})
              </span>
              <button
                type="button"
                onClick={onCancelCommentDraft}
                className="text-[#EFE5D2]/60 hover:text-[#EFE5D2] cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
            <textarea
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={2}
              placeholder="Write your note here..."
              className="w-full bg-[#16110E] border border-[#362822] px-2 py-1 text-xs text-[#EFE5D2] placeholder-[#EFE5D2]/40 font-body focus:outline-none focus:border-[#C28D39]"
              autoFocus
            />
            {playerReady && (
              <label className="inline-flex items-center gap-1.5 text-[10px] font-body text-[#EFE5D2]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkLectureTime}
                  onChange={(e) => setLinkLectureTime(e.target.checked)}
                  className="accent-[#C28D39]"
                />
                <Clock size={10} className="text-[#C28D39]" />
                <span>
                  Link L{currentLessonNumber} ({formatTimestamp(liveSeconds)})
                </span>
              </label>
            )}
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={onCancelCommentDraft}
                className="px-2 py-1 border border-[#362822] text-[10px] font-body text-[#EFE5D2]/70 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!draftText.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#710912] hover:bg-[#8a0d18] disabled:opacity-45 border border-[#C28D39]/45 text-[#EFE5D2] text-[10px] font-body uppercase tracking-[0.08em] cursor-pointer"
              >
                <Check size={10} /> Save
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
