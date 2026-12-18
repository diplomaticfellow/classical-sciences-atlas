import { describe, expect, it } from "vitest";
import { getCurriculumSciences } from "@/data/curriculum";

describe("unified curriculum catalogue", () => {
  const sciences = getCurriculumSciences();

  it("contains the seven core sciences and their staged book catalogues", () => {
    expect(sciences.map((science) => science.id)).toEqual(expect.arrayContaining([
      "aqidah",
      "tajwid_quran",
      "fiqh_faraid",
      "usul_qawaid",
      "hadith_mustalah",
      "tafsir_ulum",
      "arabic_language",
    ]));
    expect(sciences.reduce((total, science) => total + science.books.length, 0)).toBeGreaterThanOrEqual(100);
  });

  it("keeps book IDs unique within each science and sub-science references valid", () => {
    for (const science of sciences) {
      const ids = science.books.map((book) => book.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const book of science.books) {
        expect(book.science).toBe(science.id);
        if (book.subScienceId) {
          expect(science.subSciences?.some((sub) => sub.id === book.subScienceId)).toBe(true);
        }
      }
    }
  });

  it("validates all configured lecture lesson identifiers and titles", () => {
    for (const science of sciences) {
      for (const book of science.books) {
        for (const language of Object.values(book.languages)) {
          for (const track of language?.tracks ?? []) {
            expect(track.id.length).toBeGreaterThan(0);
            for (const lesson of track.lessons) {
              expect(lesson.lesson).toBeGreaterThan(0);
              expect(lesson.videoId.length).toBeGreaterThan(0);
              expect(lesson.title.length).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });
});
