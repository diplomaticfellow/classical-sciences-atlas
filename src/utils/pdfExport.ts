import { PDFDocument, rgb, StandardFonts, type RGB } from "pdf-lib";
import type { PDFAnnotation } from "@/hooks/useStudyState3";

function parseHexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16);
    const g = parseInt(clean[1]! + clean[1]!, 16);
    const b = parseInt(clean[2]! + clean[2]!, 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return rgb(r / 255, g / 255, b / 255);
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return rgb(r / 255, g / 255, b / 255);
    }
  }
  // Fallback antique gold (#C28D39)
  return rgb(194 / 255, 141 / 255, 57 / 255);
}

/**
 * Standard Helvetica uses WinAnsi encoding; sanitize unsupported glyphs
 * so non-Latin comments never throw during PDF serialization.
 */
function toWinAnsiSafe(text: string): string {
  const sanitized = text.replace(/[^\x20-\x7E\xA0-\xFF]/g, "?").trim();
  return sanitized || "[Note]";
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word.slice(0, maxCharsPerLine);
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word.slice(0, maxCharsPerLine);
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

/**
 * Load raw PDF bytes with pdf-lib and draw all highlights, underlines, and comments
 * using flipped Y-axis coordinates (`pdfY = pageHeight - normY * pageHeight`).
 */
export async function buildAnnotatedPdfBytes(
  originalPdfBytes: ArrayBuffer | Uint8Array,
  annotations: PDFAnnotation[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(originalPdfBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const annot of annotations) {
    const page = pages[annot.page - 1];
    if (!page) continue;

    const { width: pageWidth, height: pageHeight } = page.getSize();
    const color = parseHexToRgb(annot.color);

    if (annot.type === "highlight") {
      const pdfX = annot.x * pageWidth;
      const pdfW = Math.max(2, annot.w * pageWidth);
      const pdfH = Math.max(2, annot.h * pageHeight);
      const pdfY = pageHeight - (annot.y + annot.h) * pageHeight;

      page.drawRectangle({
        x: pdfX,
        y: Math.max(0, pdfY),
        width: pdfW,
        height: pdfH,
        color,
        opacity: 0.35,
      });
    } else if (annot.type === "underline") {
      const pdfX1 = annot.x1 * pageWidth;
      const pdfX2 = annot.x2 * pageWidth;
      const pdfY1 = pageHeight - annot.y1 * pageHeight;
      const pdfY2 = pageHeight - annot.y2 * pageHeight;

      page.drawLine({
        start: { x: pdfX1, y: pdfY1 },
        end: { x: pdfX2, y: pdfY2 },
        thickness: 2,
        color,
        opacity: 0.9,
      });
    } else if (annot.type === "comment") {
      const pinX = Math.max(10, Math.min(pageWidth - 10, annot.x * pageWidth));
      const pinY = Math.max(10, Math.min(pageHeight - 10, pageHeight - annot.y * pageHeight));

      page.drawCircle({
        x: pinX,
        y: pinY,
        size: 6,
        color,
        borderColor: rgb(13 / 255, 13 / 255, 13 / 255),
        borderWidth: 1,
      });

      const safeText = toWinAnsiSafe(annot.text);
      const lines = wrapText(safeText, 30);
      const fontSize = 8;
      const lineHeight = 10;
      const boxWidth = 148;
      const boxHeight = Math.max(18, lines.length * lineHeight + 8);
      const boxX = Math.min(pinX + 10, Math.max(8, pageWidth - boxWidth - 8));
      const boxY = Math.max(8, Math.min(pinY - boxHeight / 2, pageHeight - boxHeight - 8));

      page.drawRectangle({
        x: boxX,
        y: boxY,
        width: boxWidth,
        height: boxHeight,
        color: rgb(239 / 255, 229 / 255, 210 / 255), // Parchment #EFE5D2
        borderColor: color,
        borderWidth: 1,
        opacity: 0.94,
      });

      lines.forEach((line, idx) => {
        page.drawText(line, {
          x: boxX + 5,
          y: boxY + boxHeight - 11 - idx * lineHeight,
          size: fontSize,
          font,
          color: rgb(13 / 255, 13 / 255, 13 / 255),
        });
      });
    }
  }

  return pdfDoc.save();
}

/**
 * Fetch `/pdfs/<filename>.pdf`, apply saved annotations via pdf-lib,
 * and trigger a browser download of `annotated-<filename>`.
 */
export async function exportAnnotatedPdf(
  pdfUrl: string,
  filename: string,
  annotations: PDFAnnotation[]
): Promise<void> {
  const response = await fetch(encodeURI(pdfUrl));
  if (!response.ok) {
    throw new Error(`Failed to fetch PDF (${response.status}): ${pdfUrl}`);
  }

  const originalBytes = await response.arrayBuffer();
  const annotatedBytes = await buildAnnotatedPdfBytes(originalBytes, annotations);

  const blob = new Blob([new Uint8Array(annotatedBytes)], { type: "application/pdf" });
  const blobUrl = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename.startsWith("annotated-") ? filename : `annotated-${filename}`;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  // Allow mobile browsers (Android Chrome / iOS Safari) enough time to read the Blob URL
  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 15000);
}
