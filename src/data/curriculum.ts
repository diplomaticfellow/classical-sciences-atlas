import curriculumRaw from "./curriculum.json";

export interface PDFSource {
  filename?: string;
  viewUrl?: string;
  previewUrl?: string;
  label?: string;
}

export type StudyLanguage = "english" | "arabic";
export type LanguageCode = "en" | "ar";

export interface Lesson {
  lesson: number;
  videoId: string;
  title: string;
}

export interface Track {
  id: string;
  label: string;
  level: string;
  /** Optional teacher-specific PDF edition when it differs from the language default. */
  pdf?: PDFSource;
  lessons: Lesson[];
}

export interface BookLanguageData {
  pdf?: PDFSource;
  tracks: Track[];
}

export interface BookData {
  id: string;
  science: string;
  stage: number;
  subScienceId?: string;
  author?: string;
  tags?: string[];
  description?: string;
  sourceUrl?: string;
  title: string;
  arabicTitle: string;
  subtitle: string;
  /** Omit a language key when the book has no material in that language. */
  languages: Partial<Record<StudyLanguage, BookLanguageData>>;
}

export interface ScienceData {
  id: string;
  title: string;
  arabicTitle: string;
  description?: string;
  books: BookData[];
  subSciences?: { id: string; title: string; arabicTitle?: string }[];
}

export interface CurriculumDataset {
  sciences: ScienceData[];
}

/** Dashboard catalogue entries remain visible before books are populated. */
export const SCIENCE_CATALOGUE: Omit<ScienceData, "books">[] = [
  { id: "aqidah", title: "'Aqīdah", arabicTitle: "العَقِيدَة", description: "Creed and the foundations of sound belief." },
  { id: "tajwid_quran", title: "Tajwīd & Al-Qurʾān", arabicTitle: "التَّجْوِيد وَالقُرْآن", description: "Qurʾān recitation, memorisation, revision, and tajwīd." },
  { id: "fiqh_faraid", title: "Fiqh & Farāʾiḍ", arabicTitle: "الفِقْه وَالفَرَائِض", description: "Worship, jurisprudence, and inheritance." },
  { id: "usul_qawaid", title: "Uṣūl al-Fiqh & Qawāʿid", arabicTitle: "أُصُول الفِقْه وَالقَوَاعِد", description: "Principles of jurisprudence and legal maxims." },
  { id: "hadith_mustalah", title: "Ḥadīth & Muṣṭalaḥ", arabicTitle: "الحَدِيث وَمُصْطَلَحُهُ", description: "Prophetic traditions and the sciences of transmission." },
  { id: "tafsir_ulum", title: "Tafsīr & ʿUlūm al-Qurʾān", arabicTitle: "التَّفْسِير وَعُلُومُ الْقُرْآن", description: "Qurʾānic exegesis and its foundational sciences." },
  { id: "arabic_language", title: "Arabic Language", arabicTitle: "اللُّغَة العَرَبِيَّة", description: "Arabic grammar, morphology, and language foundations." },
];

export const curriculumData = curriculumRaw as CurriculumDataset;
/** Backwards-compatible alias for existing imports. */
export const stage1AqidahData = curriculumData;

export function getCurriculumSciences(): ScienceData[] {
  return curriculumData.sciences;
}

export function getScienceById(scienceId: string): ScienceData | undefined {
  return getCurriculumSciences().find((science) => science.id === scienceId);
}

export function getAqidahScience(): ScienceData | undefined {
  return getScienceById("aqidah");
}

export function getTotalCurriculumLessons(sciences = getCurriculumSciences()): number {
  return sciences.reduce(
    (scienceSum, science) =>
      scienceSum +
      science.books.reduce(
        (bookSum, book) =>
          bookSum +
          Object.values(book.languages).reduce(
            (languageSum, languageData) =>
              languageSum +
              (languageData?.tracks.reduce((trackSum, track) => trackSum + track.lessons.length, 0) ?? 0),
            0,
          ),
        0,
      ),
    0,
  );
}

export function getTotalAqidahLessons(): number {
  const aqidah = getAqidahScience();
  return aqidah ? getTotalCurriculumLessons([aqidah]) : 0;
}

export function getPdfFilename(pdf: PDFSource): string {
  // The stored filename must describe the actual asset being rendered.
  // Prefer the URL basename so a renamed/replaced public PDF cannot leave
  // the viewer label or annotation storage key pointing at an obsolete file.
  const raw = pdf.previewUrl || pdf.viewUrl || pdf.filename || "document.pdf";
  const clean = raw.split("#")[0]?.split("?")[0] ?? raw;
  const segment = clean.split("/").filter(Boolean).pop();
  return segment ? decodeURIComponent(segment) : pdf.filename ?? "document.pdf";
}

/** Stable per-edition annotation identity; unlike filenames, this cannot collide across books. */
export function getPdfDocumentId(scienceId: string, bookId: string, language: StudyLanguage | LanguageCode, pdf: PDFSource): string {
  const asset = pdf.previewUrl || pdf.viewUrl || pdf.filename || "unnamed-pdf";
  const normalizedLanguage = language === "en" ? "english" : language === "ar" ? "arabic" : language;
  return [scienceId, bookId, normalizedLanguage, asset].join("::");
}
