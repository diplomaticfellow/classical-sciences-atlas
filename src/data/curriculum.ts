import stage1AqidahRaw from "./stage1-aqidah-v2.json";

export interface PDFSource {
  filename?: string;
  viewUrl: string;
  previewUrl: string;
  label?: string;
}

export function getPdfFilename(pdf: PDFSource): string {
  if (pdf.filename) return pdf.filename;
  const raw = pdf.previewUrl || pdf.viewUrl;
  const clean = raw.split('#')[0]?.split('?')[0] ?? raw;
  const segment = clean.split('/').filter(Boolean).pop();
  return segment ? decodeURIComponent(segment) : 'document.pdf';
}

export interface Lesson {
  lesson: number;
  videoId: string;
  title: string;
}

export interface Track {
  id: string;
  label: string;
  level: string;
  /** Optional teacher-specific PDF edition if different from the book's default language PDF */
  pdf?: PDFSource;
  lessons: Lesson[];
}

export interface BookData {
  id: string;
  science: string;
  stage: number;
  title: string;
  arabicTitle: string;
  subtitle: string;
  pdfs: {
    en: PDFSource;
    ar: PDFSource;
  };
  tracks: {
    en: Track[];
    ar: Track[];
  };
}

export interface ScienceData {
  id: string;
  title: string;
  arabicTitle: string;
  books: BookData[];
}

export interface CurriculumDataset {
  sciences: ScienceData[];
}

export const stage1AqidahData = stage1AqidahRaw as CurriculumDataset;

export function getAqidahScience(): ScienceData | undefined {
  return stage1AqidahData.sciences.find((s) => s.id === "aqidah");
}

export function getTotalAqidahLessons(): number {
  const aqidah = getAqidahScience();
  if (!aqidah) return 0;
  return aqidah.books.reduce((bookSum, book) => {
    const enCount = book.tracks.en.reduce((sum, t) => sum + t.lessons.length, 0);
    const arCount = book.tracks.ar.reduce((sum, t) => sum + t.lessons.length, 0);
    return bookSum + enCount + arCount;
  }, 0);
}
