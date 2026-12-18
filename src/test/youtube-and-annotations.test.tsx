import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act, renderHook } from "@testing-library/react";
import { PDFDocument } from "pdf-lib";
import {
  formatTimestamp,
  parseTimestamp,
  tryParseTimestamp,
  registerYouTubePlayer,
  capturePlaybackTime,
  seekToTime,
  unregisterYouTubePlayer,
  type YTWindow,
} from "@/utils/youtubePlayer";
import { useStudyState, STORAGE_KEY } from "@/hooks/useStudyState3";
import { buildAnnotatedPdfBytes } from "@/utils/pdfExport";
import { StudyBoard2 } from "@/components/StudyBoard2";
import { getAqidahScience, getPdfDocumentId, getPdfFilename } from "@/data/curriculum";

// Mock pdfjs-dist legacy module for jsdom tests (no real canvas/worker required)
vi.mock("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url", () => ({
  default: "/mock-pdf.worker.min.mjs",
}));

vi.mock("pdfjs-dist/legacy/build/pdf.mjs", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  version: "6.5.438",
  getDocument: vi.fn(() => ({
    promise: Promise.resolve({
      numPages: 3,
      getPage: vi.fn(async () => ({
        getViewport: ({ scale }: { scale: number }) => ({
          width: 600 * scale,
          height: 800 * scale,
        }),
        render: vi.fn(() => ({
          promise: Promise.resolve(),
          cancel: vi.fn(),
        })),
      })),
      destroy: vi.fn(async () => {}),
    }),
  })),
}));

function createMockYT() {
  const calls: { seekTo: Array<[number, boolean]>; pause: number; play: number } = {
    seekTo: [],
    pause: 0,
    play: 0,
  };
  let currentSeconds = 125;

  class MockPlayer {
    private iframeEl: HTMLIFrameElement | null = null;

    constructor(
      el: string | HTMLElement,
      options: { videoId?: string; events?: { onReady?: (ev: { target: MockPlayer }) => void } }
    ) {
      const host = typeof el === "string" ? document.getElementById(el) : el;
      if (host && host.parentNode) {
        const iframe = document.createElement("iframe");
        iframe.id = typeof el === "string" ? el : host.id;
        iframe.src = `https://www.youtube.com/embed/${options.videoId ?? ""}`;
        host.parentNode.replaceChild(iframe, host);
        this.iframeEl = iframe;
      }

      queueMicrotask(() => {
        options.events?.onReady?.({ target: this });
      });
    }
    getCurrentTime() {
      return currentSeconds;
    }
    getPlayerState() {
      return 1;
    }
    seekTo(seconds: number, allowSeekAhead: boolean) {
      currentSeconds = seconds;
      calls.seekTo.push([seconds, allowSeekAhead]);
    }
    pauseVideo() {
      calls.pause += 1;
    }
    playVideo() {
      calls.play += 1;
    }
    destroy() {
      if (this.iframeEl && this.iframeEl.parentNode) {
        this.iframeEl.parentNode.removeChild(this.iframeEl);
      }
    }
  }

  return {
    MockPlayer,
    calls,
    setTime: (s: number) => {
      currentSeconds = s;
    },
  };
}

describe("youtubePlayer utilities", () => {
  afterEach(() => {
    unregisterYouTubePlayer("test-player");
    delete (window as unknown as YTWindow).YT;
  });

  it("formats and parses MM:SS and HH:MM:SS timestamps strictly", () => {
    expect(formatTimestamp(0)).toBe("0:00");
    expect(formatTimestamp(125)).toBe("2:05");
    expect(formatTimestamp(3665)).toBe("1:01:05");

    expect(tryParseTimestamp("2:05")).toBe(125);
    expect(tryParseTimestamp("1:01:05")).toBe(3665);
    expect(tryParseTimestamp("45")).toBe(45);
    expect(tryParseTimestamp("2:75")).toBeNull();
    expect(tryParseTimestamp("abc")).toBeNull();
    expect(parseTimestamp("invalid")).toBe(0);
  });

  it("captures live playback time and seeks when YT.Player is ready", async () => {
    const mock = createMockYT();
    (window as unknown as YTWindow).YT = {
      Player: mock.MockPlayer as unknown as NonNullable<YTWindow["YT"]>["Player"],
    };

    registerYouTubePlayer("test-player", "RF7JhSi29Bs");
    await act(async () => {
      await Promise.resolve();
    });

    expect(capturePlaybackTime("test-player")).toEqual({ seconds: 125, available: true });
    mock.setTime(248);
    expect(capturePlaybackTime("test-player")).toEqual({ seconds: 248, available: true });

    const ok = seekToTime("test-player", 90, true);
    expect(ok).toBe(true);
    expect(mock.calls.seekTo).toEqual([[90, true]]);
    expect(mock.calls.pause).toBe(1);
  });
});

describe("useStudyState3 normalized PDF annotations keyed by filename", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists highlight, underline, and text-box marks by PDF filename and supports undo & clear", () => {
    const { result } = renderHook(() => useStudyState());
    const filename = "Thalāthah Al-Uṣūl Wa Adillatuhā The Three Fundamentals and Its Proofs.pdf";

    act(() => {
      result.current.addPDFAnnotationByFile(filename, {
        type: "highlight",
        page: 1,
        color: "#C28D39",
        x: 0.1,
        y: 0.2,
        w: 0.4,
        h: 0.05,
      });
      result.current.addPDFAnnotationByFile(filename, {
        type: "underline",
        page: 1,
        color: "#710912",
        x1: 0.15,
        y1: 0.35,
        x2: 0.65,
        y2: 0.35,
      });
      result.current.addPDFAnnotationByFile(filename, {
        type: "text",
        page: 2,
        color: "#70442B",
        x: 0.42,
        y: 0.32,
        w: 0.3,
        h: 0.16,
        fontSize: 11,
        text: "Key proof from Surah Al-Asr",
      });
    });

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    expect(stored.pdfAnnotations[filename]).toHaveLength(3);
    expect(result.current.getPDFAnnotationsByFile(filename)).toHaveLength(3);

    act(() => {
      result.current.undoLastPDFAnnotationByFile(filename);
    });
    expect(result.current.getPDFAnnotationsByFile(filename)).toHaveLength(2);

    act(() => {
      result.current.clearPDFAnnotationsByFile(filename);
    });
    expect(result.current.getPDFAnnotationsByFile(filename)).toHaveLength(0);
  });
});

describe("Aqeedah language PDF assets", () => {
  it("uses the replacement public PDF for the Arabic viewer and annotation key", () => {
    const book = getAqidahScience()!.books[0]!;
    const arabicPdf = book.languages.arabic!.pdf;

    expect(arabicPdf.previewUrl).toBe("/pdfs/aqidah/Stage%201/%5BAR%5D%20usul%20al%20thalathah.pdf");
    expect(arabicPdf.viewUrl).toBe("/pdfs/aqidah/Stage%201/%5BAR%5D%20usul%20al%20thalathah.pdf");
    expect(getPdfFilename(arabicPdf)).toBe("[AR] usul al thalathah.pdf");
  });
});

describe("legacy PDF comment migration", () => {
  it("converts previously saved comment pins into editable text boxes", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      v: 4,
      pdfAnnotations: {
        "legacy.pdf": [{
          id: "old-comment",
          type: "comment",
          page: 1,
          color: "#5E8C61",
          x: 0.4,
          y: 0.35,
          text: "Old saved comment",
          createdAt: 1,
          updatedAt: 1,
        }],
      },
    }));
    const { result } = renderHook(() => useStudyState());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.getPDFAnnotationsByFile("legacy.pdf")[0]).toMatchObject({
      id: "old-comment",
      type: "text",
      text: "Old saved comment",
      x: 0.4,
      y: 0.35,
      w: 0.3,
      h: 0.14,
    });
  });
});

describe("pdf-lib export (buildAnnotatedPdfBytes)", () => {
  it("draws normalized highlights, underlines, and text boxes (including non-ASCII) into a valid PDF", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([600, 800]);
    const rawBytes = await doc.save();

    const outputBytes = await buildAnnotatedPdfBytes(rawBytes, [
      {
        id: "h1",
        page: 1,
        type: "highlight",
        color: "#C28D39",
        x: 0.1,
        y: 0.2,
        w: 0.5,
        h: 0.05,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: "u1",
        page: 1,
        type: "underline",
        color: "#710912",
        x1: 0.1,
        y1: 0.4,
        x2: 0.6,
        y2: 0.4,
        createdAt: 2,
        updatedAt: 2,
      },
      {
        id: "c1",
        page: 1,
        type: "text",
        color: "#70442B",
        x: 0.3,
        y: 0.5,
        w: 0.35,
        h: 0.18,
        fontSize: 11,
        text: "Note with Arabic: الأصول الثلاثة",
        createdAt: 3,
        updatedAt: 3,
      },
    ]);

    const reloaded = await PDFDocument.load(outputBytes);
    expect(reloaded.getPageCount()).toBe(1);
    expect(outputBytes.byteLength).toBeGreaterThan(rawBytes.byteLength);
  });
});

describe("StudyBoard2 pdfjs-dist canvas + YouTube integration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    delete (window as unknown as YTWindow).YT;
    vi.restoreAllMocks();
  });

  it("renders pdfjs pages, captures YT timestamps, records page-locked annotations across lessons, zooms, and switches teachers without crashing", async () => {
    const mock = createMockYT();
    mock.setTime(185); // 3:05
    (window as unknown as YTWindow).YT = {
      Player: mock.MockPlayer as unknown as NonNullable<YTWindow["YT"]>["Player"],
    };

    const book = getAqidahScience()!.books[0]!;
    const mockEnglishPdf = { filename: "mock-english.pdf", viewUrl: "/mock-english.pdf", previewUrl: "/mock-english.pdf" };
    const enFilename = getPdfDocumentId("aqidah", book.id, "english", mockEnglishPdf);
    const testLanguages = { ...book.languages, english: { ...book.languages.english!, pdf: mockEnglishPdf } };

    render(
      <StudyBoard2
        scienceId="aqidah"
        bookId={book.id}
        bookTitle={book.title}
        arabicTitle={book.arabicTitle}
        languages={testLanguages}
        onBack={() => {}}
        onDashboard={() => {}}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Live 3:05/)).toBeInTheDocument();
      expect(screen.getByTestId("pdf-page-indicator")).toHaveTextContent("p. 1 / 3");
    });

    // Zoom in and verify percentage updates cleanly
    fireEvent.click(screen.getByLabelText("Zoom in"));
    expect(screen.getByText("115%")).toBeInTheDocument();

    // Pin timestamped note using real YT.Player time
    fireEvent.change(screen.getByPlaceholderText(/Timestamp note/i), {
      target: { value: "Key definition of worship" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Pin Timestamp/i }));
    fireEvent.click(screen.getByRole("button", { name: /3:05/ }));
    expect(mock.calls.seekTo).toContainEqual([185, true]);

    // Draw and save a text box on page 1.
    fireEvent.click(screen.getByRole("button", { name: "TEXT BOX" }));
    const overlay1 = screen.getByTestId("pdf-page-overlay-1");
    fireEvent.pointerDown(overlay1, { clientX: 120, clientY: 140, pointerId: 1 });
    fireEvent.pointerUp(overlay1, { clientX: 240, clientY: 205, pointerId: 1 });

    const linkLectureTime = screen.getByRole("checkbox");
    fireEvent.click(linkLectureTime);
    const textBoxInput = screen.getByPlaceholderText(/Write on the page/i);
    fireEvent.change(textBoxInput, { target: { value: "Pinned text on page 1" } });
    fireEvent.click(screen.getByRole("button", { name: /Save text/i }));

    expect(screen.getByText("Pinned text on page 1")).toBeInTheDocument();
    const storedAfterPin = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    expect(storedAfterPin.pdfAnnotations[enFilename]).toHaveLength(1);
    expect(storedAfterPin.pdfAnnotations[enFilename][0]).toMatchObject({
      type: "text",
      text: "Pinned text on page 1",
      lectureSeconds: 185,
      lectureTimestampFormatted: "3:05",
    });

    // Move to Lesson 2 -> text box remains locked on page 1 of the PDF
    fireEvent.click(screen.getByText(/L2 - Concise Explanation/));
    await waitFor(() => {
      expect(screen.getByText("Pinned text on page 1")).toBeInTheDocument();
    });

    // Switch to Dr. Saleh As-Saleh -> no crash
    fireEvent.change(screen.getByLabelText("Select teacher explanation"), {
      target: { value: "saleh-as-saleh" },
    });
    await waitFor(() => {
      expect(
        screen.getByText(/L1 - Introduction to the Three Fundamental Principles/)
      ).toBeInTheDocument();
    });

    // Switch to Arabic track (الشيخ صالح آل الشيخ) -> loads Arabic PDF cleanly without crash
    fireEvent.click(screen.getByRole("button", { name: "العربية" }));
    await waitFor(() => {
      expect(screen.getByText(/شرح ثلاثة الأصول \(1\)/)).toBeInTheDocument();
    });
  });
});


describe("PDF-only Study View", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("opens and annotates a PDF even when no lecture track has been added", async () => {
    render(
      <StudyBoard2
        scienceId="hadith_mustalah"
        bookId="pdf-only-book"
        bookTitle="PDF-only book"
        arabicTitle=""
        languages={{
          english: {
            pdf: {
              filename: "pdf-only-book.pdf",
              viewUrl: "/pdfs/pdf-only-book.pdf",
              previewUrl: "/pdfs/pdf-only-book.pdf",
            },
            tracks: [],
          },
        }}
        onBack={() => {}}
        onDashboard={() => {}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("pdf-page-indicator")).toHaveTextContent("p. 1 / 3");
    });
    expect(screen.getByText(/No lecture tracks are registered/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Select teacher explanation")).not.toBeInTheDocument();
  });
});
