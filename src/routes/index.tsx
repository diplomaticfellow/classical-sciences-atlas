import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { ScienceView } from "@/components/ScienceView";
import { GlobalDashboard } from "@/components/GlobalDashboard";
import { getCurriculumSciences } from "@/data/curriculum";

// ─── Types ────────────────────────────────────────────────────────────────────

type ScienceType = "maqsudiyyah" | "aliyyah";

type BookEntry = {
  matn: string;
  badge?: "memorize" | "study" | "reading";
  note?: string;
};

type StageData = {
  label: string;
  subtopic?: string; // which pill this belongs to, e.g. "fiqh" | "faraid"
  books: BookEntry[];
  checklist: string[];
};

type SubtopicPill = { id: string; label: string };

type Spine = {
  id: string;
  number: string;
  arabic: string;
  roman: string;
  english: string;
  description: string;
  scienceType: ScienceType;
  subtopics?: SubtopicPill[]; // undefined = no pills
  stages: Record<string, StageData[]>; // keyed by subtopic id (or "all")
};

// ─── Curriculum data ──────────────────────────────────────────────────────────

const spines: Spine[] = [
  {
    id: "aqidah",
    number: "01",
    arabic: "العَقِيدَة",
    roman: "ʿAqīdah",
    english: "Creed",
    description:
      "The foundation of worship — knowing Allah, His rights, and the articles of sound belief across four progressive stages.",
    scienceType: "maqsudiyyah",
    stages: {
      all: [
        {
          label: "Stage 1",
          books: [
            { matn: "Al-Uṣūl ath-Thalāthah", badge: "memorize" },
            { matn: "Al-Qawāʿid al-Arbaʿ", badge: "memorize" },
            { matn: "Kitāb at-Tawḥīd", badge: "memorize", note: "Full text memorization" },
            { matn: "Kashf ash-Shubuhāt", badge: "study" },
          ],
          checklist: [
            "Memorize Al-Uṣūl ath-Thalāthah",
            "Memorize Al-Qawāʿid al-Arbaʿ",
            "Memorize Kitāb at-Tawḥīd",
            "Study Kashf ash-Shubuhāt with a teacher",
          ],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Aʿlām as-Sunnah al-Manshūrah", badge: "study" },
            { matn: "Maʿārij al-Qabūl — al-Ḥāfiẓ al-Ḥakamī", badge: "study" },
            { matn: "Sullam al-Wuṣūl", badge: "memorize" },
          ],
          checklist: [
            "Study Aʿlām as-Sunnah al-Manshūrah",
            "Study Maʿārij al-Qabūl",
            "Memorize Sullam al-Wuṣūl",
          ],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Sharḥ Al-ʿAqīdah al-Wāsiṭiyyah — Ibn Taymiyyah", badge: "study" },
            { matn: "Sharḥ Al-ʿAqīdah al-Ḥamawiyyah — Ibn Taymiyyah", badge: "study" },
            { matn: "Lumʿat al-Iʿtiqād — al-Maqdisī", badge: "study" },
            { matn: "Al-Lāmiyyah", badge: "memorize" },
            { matn: "Al-Ḥā'iyyah", badge: "memorize" },
          ],
          checklist: [
            "Study Al-Wāsiṭiyyah explanation",
            "Study Al-Ḥamawiyyah explanation",
            "Study Lumʿat al-Iʿtiqād",
            "Memorize Al-Lāmiyyah & Al-Ḥā'iyyah",
          ],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "At-Tadmuriyyah — Ibn Taymiyyah", badge: "study", note: "Master-level study" },
            { matn: "Al-ʿAqīdah al-Ṭaḥāwiyyah", badge: "study" },
            { matn: "Al-Saffārīniyyah", badge: "memorize", note: "Memorize the poem" },
          ],
          checklist: [
            "Master At-Tadmuriyyah",
            "Study Al-Ṭaḥāwiyyah",
            "Memorize Al-Saffārīniyyah poem",
          ],
        },
      ],
    },
  },
  {
    id: "tajwid_quran",
    number: "02",
    arabic: "التَّجْوِيد وَالقُرْآن",
    roman: "Tajwīd & Al-Qurʾān",
    english: "Recitation, Ḥifẓ & Revision",
    description:
      "Qurʾān memorization targets and tajwīd foundations across all four stages — recitation is a lifelong practice.",
    scienceType: "maqsudiyyah",
    subtopics: [
      { id: "quran", label: "Al-Qurʾān" },
      { id: "tajwid", label: "Tajwīd" },
    ],
    stages: {
      quran: [
        {
          label: "Stage 1",
          books: [
            { matn: "Daily Qurʾān revision — minimum 1 juzʾ weekly", badge: "memorize" },
            { matn: "Memorization of new portions with a qualified teacher", badge: "memorize" },
          ],
          checklist: [
            "Establish a daily ḥifẓ schedule",
            "Review at least 1 juzʾ per week",
            "Recite to a qualified teacher regularly",
          ],
        },
        {
          label: "Stage 2",
          books: [
            {
              matn: "Increase memorization targets — minimum half the Qurʾān memorized",
              badge: "memorize",
            },
            { matn: "Strengthen previous memorization through daily murājaʿah", badge: "memorize" },
          ],
          checklist: [
            "Memorize to half the Qurʾān minimum",
            "Daily murājaʿah routine established",
            "Recite complete sections to a teacher",
          ],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Complete memorization of the Qurʾān", badge: "memorize" },
            { matn: "Structured revision cycle (khatmah per month)", badge: "memorize" },
          ],
          checklist: [
            "Complete full Qurʾān memorization",
            "Establish monthly khatmah revision cycle",
          ],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Maintain memorization — minimum one khatmah per month", badge: "memorize" },
            { matn: "Study of variant readings (Qirāʾāt) if able", badge: "study" },
          ],
          checklist: ["Maintain monthly khatmah", "Explore Qirāʾāt studies if possible"],
        },
      ],
      tajwid: [
        {
          label: "Stage 1",
          books: [
            { matn: "Tuḥfat al-Aṭfāl", badge: "memorize" },
            { matn: "Applied tajwīd practice with a qualified reciter", badge: "study" },
          ],
          checklist: ["Memorize Tuḥfat al-Aṭfāl", "Practice each rule with a qualified reciter"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Al-Muqaddimah al-Jazariyyah", badge: "memorize" },
            { matn: "Ghāyat al-Murīd — applied study", badge: "study" },
          ],
          checklist: ["Memorize Al-Jazariyyah", "Study Ghāyat al-Murīd with application"],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Review and consolidate all tajwīd rules", badge: "study" },
            { matn: "Deepen recitation with a ḥāfiẓ teacher", badge: "study" },
          ],
          checklist: ["Consolidate all tajwīd rules", "Regular recitation sessions with a ḥāfiẓ"],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Mastery of practical tajwīd through consistent recitation", badge: "study" },
          ],
          checklist: ["Maintain mastery through daily recitation"],
        },
      ],
    },
  },
  {
    id: "fiqh_faraid",
    number: "03",
    arabic: "الفِقْه وَالفَرَائِض",
    roman: "Fiqh & Farāʾiḍ",
    english: "Jurisprudence & Inheritance",
    description:
      "The rulings of worship, transactions, and inheritance law — studied systematically from introductory matn to advanced reference works.",
    scienceType: "maqsudiyyah",
    subtopics: [
      { id: "fiqh", label: "Fiqh" },
      { id: "faraid", label: "Farāʾiḍ" },
    ],
    stages: {
      fiqh: [
        {
          label: "Stage 1",
          books: [
            { matn: "Manhāj as-Sālikīn — as-Saʿdī", badge: "study" },
            { matn: "Al-Fiqh al-Muyassar — al-Fawzān", badge: "study" },
          ],
          checklist: ["Study Manhāj as-Sālikīn", "Study Al-Fiqh al-Muyassar"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "ʿUmdat al-Fiqh — Ibn Qudāmah", badge: "study" },
            { matn: "Ash-Sharḥ al-Mumtiʿ — Ibn ʿUthaymīn", badge: "study" },
          ],
          checklist: ["Study ʿUmdat al-Fiqh", "Study Ash-Sharḥ al-Mumtiʿ"],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Zād al-Mustaqniʿ — al-Ḥajjāwī", badge: "study" },
            { matn: "Ar-Rawḍ al-Murbiʿ — al-Buhūtī", badge: "study" },
          ],
          checklist: ["Study Zād al-Mustaqniʿ with its sharḥ", "Study Ar-Rawḍ al-Murbiʿ"],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Al-Mughnī — Ibn Qudāmah", badge: "reading", note: "Reference-level reading" },
          ],
          checklist: ["Study Al-Mughnī as a reference work", "Master complex legal discussions"],
        },
      ],
      faraid: [
        {
          label: "Stage 1",
          books: [{ matn: "Tashīl al-Farāʾiḍ — Ibn ʿUthaymīn", badge: "study" }],
          checklist: ["Study Tashīl al-Farāʾiḍ", "Solve practice inheritance problems"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Al-Burhāniyyah", badge: "memorize" },
            { matn: "Applied practice — worked case studies", badge: "study" },
          ],
          checklist: ["Memorize Al-Burhāniyyah poem", "Work through case studies"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Ar-Raḥbiyyah", badge: "memorize" }],
          checklist: ["Memorize Ar-Raḥbiyyah", "Apply all rules to complex cases"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "At-Taḥqīqāt al-Marḍiyyah — al-Fawzān", badge: "study" }],
          checklist: ["Study At-Taḥqīqāt al-Marḍiyyah", "Master contemporary inheritance issues"],
        },
      ],
    },
  },
  {
    id: "usul_qawaid",
    number: "04",
    arabic: "أُصُول الفِقْه وَالقَوَاعِد",
    roman: "Uṣūl al-Fiqh & Qawāʿid",
    english: "Principles & Legal Maxims",
    description:
      "The methodology of legal derivation and the foundational maxims that organise jurisprudence — from first terms to advanced works.",
    scienceType: "aliyyah",
    subtopics: [
      { id: "usul", label: "Uṣūl al-Fiqh" },
      { id: "qawaid", label: "Qawāʿid Fiqhiyyah" },
    ],
    stages: {
      usul: [
        {
          label: "Stage 1",
          books: [{ matn: "Matn al-Uṣūl — Ibn ʿUthaymīn explanation", badge: "study" }],
          checklist: [
            "Study Matn al-Uṣūl with Ibn ʿUthaymīn's explanation",
            "Build a glossary of usūl terminology",
          ],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Al-Waraqāt — al-Juwaynī", badge: "memorize" },
            { matn: "Maʿālim Uṣūl al-Fiqh — al-Jawzū", badge: "study" },
            { matn: "Naẓm al-Waraqāt", badge: "memorize" },
          ],
          checklist: [
            "Study and memorize Al-Waraqāt",
            "Study Maʿālim Uṣūl al-Fiqh",
            "Memorize Naẓm al-Waraqāt",
          ],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Qawāʿid al-Uṣūl wa Maʿāqid al-Fuṣūl", badge: "study" },
            { matn: "Dhākhirat al-Uṣūliyyīn fī Uṣūl al-Fiqh", badge: "study" },
          ],
          checklist: ["Study Qawāʿid al-Uṣūl", "Study Dhākhirat al-Uṣūliyyīn"],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Iʿlām al-Muwaqqiʿīn — Ibn al-Qayyim", badge: "study" },
            { matn: "Mukhtaṣar at-Taḥrīr — Ibn al-Futooh", badge: "study" },
          ],
          checklist: ["Study Iʿlām al-Muwaqqiʿīn", "Study Mukhtaṣar at-Taḥrīr"],
        },
      ],
      qawaid: [
        {
          label: "Stage 1",
          books: [
            { matn: "Al-Qawāʿid al-Fiqhiyyah — Ibn Saʿdī poem & explanation", badge: "memorize" },
          ],
          checklist: ["Memorize Ibn Saʿdī's poem", "Study the explanation of each maxim"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Al-Qawāʿid al-Fiqhiyyah — Ibn ʿUthaymīn explanation", badge: "study" },
            { matn: "Five major qawāʿid with Ibn Taymiyyah's perspective", badge: "study" },
          ],
          checklist: ["Study Ibn ʿUthaymīn's explanation", "Study the five major maxims in depth"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Taḥrīr al-Fawā'id — Ibn Rajab", badge: "study" }],
          checklist: ["Study Taḥrīr al-Fawā'id", "Apply maxims to real fiqh problems"],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Al-Ashbāh wa an-Naẓā'ir — Ibn Nujaym / as-Suyūṭī", badge: "reading" },
            { matn: "Al-Qawāʿid wa al-Fawā'id al-Uṣūliyyah — Ibn al-Laḥḥām", badge: "reading" },
          ],
          checklist: ["Read Al-Ashbāh wa an-Naẓā'ir", "Read Al-Qawāʿid wa al-Fawā'id al-Uṣūliyyah"],
        },
      ],
    },
  },
  {
    id: "hadith_mustalah",
    number: "05",
    arabic: "الحَدِيث وَمُصْطَلَحُهُ",
    roman: "Ḥadīth & Muṣṭalaḥ",
    english: "Prophetic Traditions & Terminology",
    description:
      "The transmitted words of the Prophet ﷺ and the science of evaluating and classifying their transmission chains.",
    scienceType: "maqsudiyyah",
    subtopics: [
      { id: "hadith", label: "Ḥadīth" },
      { id: "mustalah", label: "Muṣṭalaḥ al-Ḥadīth" },
    ],
    stages: {
      hadith: [
        {
          label: "Stage 1",
          books: [
            { matn: "Al-Arbaʿūn an-Nawawiyyah + Ibn Rajab's addition", badge: "memorize" },
            { matn: "Jāmiʿ al-ʿUlūm wa-l-Ḥikam — Ibn Rajab (explanation)", badge: "study" },
          ],
          checklist: [
            "Memorize the 40 + 8 ḥadīths",
            "Study Jāmiʿ al-ʿUlūm wa-l-Ḥikam",
            "Study the explanation by Ibn ʿUthaymīn",
          ],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "ʿUmdat al-Aḥkām — ʿAbd al-Ghanī al-Maqdisī", badge: "memorize" },
            { matn: "Taysīr al-ʿAllām sharḥ ʿUmdat al-Aḥkām", badge: "study" },
          ],
          checklist: ["Memorize ʿUmdat al-Aḥkām", "Study Taysīr al-ʿAllām"],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Bulūgh al-Marām — Ibn Ḥajar", badge: "study" },
            { matn: "Tawḍīḥ al-Aḥkām sharḥ Bulūgh al-Marām — al-Bassām", badge: "study" },
          ],
          checklist: ["Study Bulūgh al-Marām", "Study al-Bassām's explanation"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Subul as-Salām — aṣ-Ṣanʿānī", badge: "study" }],
          checklist: ["Study Subul as-Salām in full"],
        },
      ],
      mustalah: [
        {
          label: "Stage 1",
          books: [
            { matn: "Al-Bayqūniyyah", badge: "memorize" },
            { matn: "Taysīr Muṣṭalaḥ al-Ḥadīth — Maḥmūd al-Ṭaḥḥān", badge: "study" },
          ],
          checklist: ["Memorize Al-Bayqūniyyah", "Study Taysīr Muṣṭalaḥ al-Ḥadīth"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Muṣṭalaḥ al-Ḥadīth — Ibn ʿUthaymīn", badge: "study" },
            { matn: "Nuzhat an-Naẓar — Ibn Ḥajar", badge: "study" },
          ],
          checklist: ["Study Ibn ʿUthaymīn's Muṣṭalaḥ", "Study Nuzhat an-Naẓar"],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Al-Mūqiẓah — adh-Dhahabī", badge: "study" },
            { matn: "Irshād Ṭullāb al-Ḥaqā'iq — an-Nawawī", badge: "study" },
            { matn: "Qaṣb as-Sukkar — az-Zarkashī", badge: "study" },
          ],
          checklist: ["Study Al-Mūqiẓah", "Study Irshād Ṭullāb al-Ḥaqā'iq", "Study Qaṣb as-Sukkar"],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "ʿUlūm al-Ḥadīth — Ibn aṣ-Ṣalāḥ", badge: "study" },
            { matn: "Tadrīb ar-Rāwī — as-Suyūṭī", badge: "reading" },
            { matn: "Fatḥ al-Mughīth — as-Sakhāwī", badge: "reading" },
          ],
          checklist: ["Study ʿUlūm al-Ḥadīth", "Read Tadrīb ar-Rāwī", "Read Fatḥ al-Mughīth"],
        },
      ],
    },
  },
  {
    id: "tafsir_ulum",
    number: "06",
    arabic: "التَّفْسِير وَعُلُومُ الْقُرْآن",
    roman: "Tafsīr & ʿUlūm al-Qurʾān",
    english: "Exegesis & Qurʾānic Sciences",
    description:
      "Understanding the Qurʾān through its own principles — from concise tafsīr to the deep sciences of interpretation.",
    scienceType: "maqsudiyyah",
    subtopics: [
      { id: "tafsir", label: "Tafsīr" },
      { id: "ulum", label: "ʿUlūm al-Qurʾān" },
    ],
    stages: {
      tafsir: [
        {
          label: "Stage 1",
          books: [{ matn: "Tafsīr as-Saʿdī — Taysīr al-Karīm ar-Raḥmān", badge: "study" }],
          checklist: [
            "Read Tafsīr as-Saʿdī from Al-Fātiḥah to completion",
            "Take notes on key themes per sūrah",
          ],
        },
        {
          label: "Stage 2",
          books: [{ matn: "Al-Miṣbāḥ al-Munīr — as-Saʿdī", badge: "study" }],
          checklist: ["Study Al-Miṣbāḥ al-Munīr systematically"],
        },
        {
          label: "Stage 3",
          books: [
            { matn: "Tafsīr al-Baghawī — Maʿālim at-Tanzīl", badge: "study" },
            { matn: "Tafsīr Ibn Kathīr", badge: "study" },
          ],
          checklist: ["Study Tafsīr al-Baghawī", "Study Tafsīr Ibn Kathīr for selected sūrahs"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Aḥkām al-Qurʾān — Ibn al-ʿArabī or al-Qurṭubī", badge: "reading" }],
          checklist: ["Study legal tafsīr — Ibn al-ʿArabī or al-Qurṭubī"],
        },
      ],
      ulum: [
        {
          label: "Stage 1",
          books: [{ matn: "Muqaddimat at-Tafsīr commentary — Ibn ʿUthaymīn", badge: "study" }],
          checklist: ["Study Ibn ʿUthaymīn's commentary on Muqaddimat at-Tafsīr"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Al-Qawāʿid al-Ḥisān li-Tafsīr al-Qurʾān — as-Saʿdī", badge: "study" },
            { matn: "Asbāb an-Nuzūl — al-Wāḥidī", badge: "study" },
          ],
          checklist: ["Study Al-Qawāʿid al-Ḥisān", "Study Asbāb an-Nuzūl"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "At-Tafsīr wa al-Mufassirūn — adh-Dhahabī", badge: "study" }],
          checklist: ["Study At-Tafsīr wa al-Mufassirūn"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Imtāʿ Dhawī al-ʿIrfān — al-Jābirī & al-Ṭāhirī", badge: "study" }],
          checklist: ["Study Imtāʿ Dhawī al-ʿIrfān"],
        },
      ],
    },
  },
  {
    id: "arabic_language",
    number: "07",
    arabic: "اللُّغَة العَرَبِيَّة",
    roman: "Al-Lughah al-ʿArabiyyah",
    english: "Naḥw, Ṣarf, Balāghah & Adab",
    description:
      "The language of the source texts — grammar, morphology, rhetoric, and classical literature across all four stages.",
    scienceType: "aliyyah",
    subtopics: [
      { id: "nahw", label: "Naḥw" },
      { id: "sarf", label: "Ṣarf" },
      { id: "balagha", label: "Balāghah" },
      { id: "adab", label: "Adab" },
    ],
    stages: {
      nahw: [
        {
          label: "Stage 1",
          books: [
            { matn: "Al-Ājurrūmiyyah", badge: "memorize" },
            { matn: "Sharḥ Al-Ājurrūmiyyah — Ibn ʿUthaymīn", badge: "study" },
          ],
          checklist: ["Memorize Al-Ājurrūmiyyah", "Study Ibn ʿUthaymīn's explanation"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Mulḥat al-Iʿrāb — al-Ḥarīrī", badge: "memorize" },
            { matn: "Ad-Durrah al-Yatīmah", badge: "memorize" },
          ],
          checklist: ["Memorize Mulḥat al-Iʿrāb", "Memorize Ad-Durrah al-Yatīmah"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Sharḥ Qaṭr an-Nadā — Ibn Hishām", badge: "study" }],
          checklist: [
            "Study Sharḥ Qaṭr an-Nadā in full",
            "Parse complete paragraphs from classical texts",
          ],
        },
        {
          label: "Stage 4",
          books: [
            { matn: "Alfiyyat Ibn Mālik", badge: "memorize" },
            { matn: "Sharḥ Ibn ʿAqīl", badge: "study" },
          ],
          checklist: ["Memorize Alfiyyat Ibn Mālik", "Study Sharḥ Ibn ʿAqīl"],
        },
      ],
      sarf: [
        {
          label: "Stage 1",
          books: [{ matn: "Introduction to Arabic morphology with a teacher", badge: "study" }],
          checklist: ["Learn the 10 verb forms", "Practice conjugation daily"],
        },
        {
          label: "Stage 2",
          books: [
            { matn: "Lāmiyyat al-Afʿāl — Ibn Mālik", badge: "memorize" },
            { matn: "Taṣrīf al-ʿIzzī", badge: "memorize" },
          ],
          checklist: ["Memorize Lāmiyyat al-Afʿāl", "Memorize Taṣrīf al-ʿIzzī"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Shadhā al-ʿArf fī Fann aṣ-Ṣarf — al-Ḥamalāwī", badge: "study" }],
          checklist: ["Study Shadhā al-ʿArf completely"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Advanced ṣarf applied through classical text reading", badge: "study" }],
          checklist: ["Apply ṣarf mastery to classical texts"],
        },
      ],
      balagha: [
        {
          label: "Stage 1",
          books: [{ matn: "Introduction to balāghah — teacher-led", badge: "study" }],
          checklist: ["Learn the three branches: Maʿānī, Bayān, Badīʿ"],
        },
        {
          label: "Stage 2",
          books: [{ matn: "Balāghah explanation — Ibn ʿUthaymīn", badge: "study" }],
          checklist: ["Study Ibn ʿUthaymīn's balāghah explanation"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Jawhar al-Maknūn — al-Akhḍarī with explanation", badge: "study" }],
          checklist: ["Study Jawhar al-Maknūn with explanation"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Apply balāghah analysis to Qurʾān and poetry", badge: "study" }],
          checklist: ["Analyse Qurʾānic passages rhetorically"],
        },
      ],
      adab: [
        {
          label: "Stage 1",
          books: [{ matn: "Rawḍat al-ʿUqalā' — Ibn Ḥibbān", badge: "reading" }],
          checklist: ["Read Rawḍat al-ʿUqalā'"],
        },
        {
          label: "Stage 2",
          books: [{ matn: "Jawāhir al-Adab — al-Hāshimī", badge: "study" }],
          checklist: ["Study Jawāhir al-Adab"],
        },
        {
          label: "Stage 3",
          books: [{ matn: "Al-Muʿallaqāt — the seven pre-Islamic odes", badge: "study" }],
          checklist: ["Study the Muʿallaqāt with explanation"],
        },
        {
          label: "Stage 4",
          books: [{ matn: "Maqāmāt al-Ḥarīrī", badge: "reading" }],
          checklist: ["Read Maqāmāt al-Ḥarīrī"],
        },
      ],
    },
  },
];

// Sciences added to curriculum.json automatically appear in the landing library.
const configuredScienceIds = new Set(spines.map((spine) => spine.id));
const additionalSpines: Spine[] = getCurriculumSciences()
  .filter((science) => !configuredScienceIds.has(science.id))
  .map((science, index) => ({
    id: science.id,
    number: String(spines.length + index + 1).padStart(2, "0"),
    arabic: science.arabicTitle,
    roman: science.title,
    english: science.description ?? "Classical science curriculum",
    description: science.description ?? "A structured path through the books and explanations of this science.",
    scienceType: "aliyyah",
    subtopics: science.subSciences?.map((sub) => ({ id: sub.id, label: sub.title })),
    stages: { all: [] },
  }));
const allSpines = [...spines, ...additionalSpines];

// ─── Book colors (7 spines) ───────────────────────────────────────────────────

const spineColors = [
  "oklch(0.14 0.008 46)", // 01 — near-black charcoal
  "oklch(0.23 0.11  18)", // 02 — deep maroon
  "oklch(0.18 0.062 248)", // 03 — dark navy
  "oklch(0.20 0.055 32)", // 04 — dark brown
  "oklch(0.21 0.090 14)", // 05 — oxblood red
  "oklch(0.18 0.050 150)", // 06 — very dark forest green
  "oklch(0.16 0.012 50)", // 07 — dark espresso
];

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Al-Baṣīrah — Clarity Through Core Texts" },
      {
        name: "description",
        content: "A structured path through the classical Islamic sciences — Stages 1–4.",
      },
      { property: "og:title", content: "Al-Baṣīrah" },
      { property: "og:description", content: "Clarity through core texts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// ─── Component ────────────────────────────────────────────────────────────────

function Index() {
  const [activeId, setActiveId] = useState(spines[0]?.id ?? "aqidah");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [scienceFilter, setScienceFilter] = useState<"all" | ScienceType>("all");
  const [showAqidah, setShowAqidah] = useState(false);
  const [resumeAqidahBoard, setResumeAqidahBoard] = useState(false);
  const [activeScienceId, setActiveScienceId] = useState("aqidah");
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [showDashboard, setShowDashboard] = useState(false);
  // Per-spine: active stage index (0-3)
  const [activeStages, setActiveStages] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem("al-basirah-stages") ?? "{}");
    } catch {
      return {};
    }
  });
  // Per-spine: active subtopic pill
  const [activeSubtopics, setActiveSubtopics] = useState<Record<string, string>>({});
  // Per-spine per-stage per-item checklist completion
  const [completed, setCompleted] = useState<Record<string, boolean[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem("al-basirah-completed") ?? "{}");
    } catch {
      return {};
    }
  });

  const touchPreview = useRef(false);

  const activeSpine = allSpines.find((s) => s.id === activeId) ?? allSpines[0]!;
  const openedSpine = allSpines.find((s) => s.id === openedId);

  // Persist progress
  useEffect(() => {
    localStorage.setItem("al-basirah-stages", JSON.stringify(activeStages));
  }, [activeStages]);
  useEffect(() => {
    localStorage.setItem("al-basirah-completed", JSON.stringify(completed));
  }, [completed]);

  const openSpine = (id: string) => {
    setActiveId(id);
    setOpenedId(id);
  };

  const getSubtopic = (spine: Spine) =>
    activeSubtopics[spine.id] ?? spine.subtopics?.[0]?.id ?? "all";

  const getStageIndex = (spineId: string) => activeStages[spineId] ?? 0;

  const setStageIndex = (spineId: string, idx: number) =>
    setActiveStages((prev) => ({ ...prev, [spineId]: idx }));

  const getStageData = (spine: Spine): StageData[] => {
    const sub = getSubtopic(spine);
    return spine.stages[sub] ?? spine.stages["all"] ?? [];
  };

  const completionKey = (spineId: string, stageIdx: number, sub: string) =>
    `${spineId}__${sub}__${stageIdx}`;

  const getCompleted = (spine: Spine): boolean[] => {
    const key = completionKey(spine.id, getStageIndex(spine.id), getSubtopic(spine));
    return completed[key] ?? [];
  };

  const toggleTask = (spine: Spine, taskIdx: number) => {
    const key = completionKey(spine.id, getStageIndex(spine.id), getSubtopic(spine));
    const stages = getStageData(spine);
    const stage = stages[getStageIndex(spine.id)];
    if (!stage) return;
    setCompleted((prev) => {
      const cur = prev[key] ?? [];
      return {
        ...prev,
        [key]: stage.checklist.map((_, i) =>
          i === taskIdx ? !(cur[i] ?? false) : (cur[i] ?? false),
        ),
      };
    });
  };

  const filteredSpines = allSpines.filter(
    (s) => scienceFilter === "all" || s.scienceType === scienceFilter,
  );

  return (
    <>
      {showAqidah && (
        <ScienceView
          scienceId={activeScienceId}
          initialBookId={activeBookId ?? undefined}
          initialOpenStudyBoard={resumeAqidahBoard}
          onBack={() => {
            setShowAqidah(false);
            setResumeAqidahBoard(false);
            setActiveBookId(null);
          }}
          onDashboard={() => {
            setShowAqidah(false);
            setResumeAqidahBoard(false);
            setActiveBookId(null);
            setShowDashboard(true);
          }}
        />
      )}

      {showDashboard && (
        <GlobalDashboard
          onClose={() => setShowDashboard(false)}
          onOpenScience={(scienceId, resume = false, bookId) => {
            setShowDashboard(false);
            setActiveScienceId(scienceId);
            setActiveBookId(bookId ?? null);
            setResumeAqidahBoard(resume);
            setShowAqidah(true);
          }}
        />
      )}

      <main className="library-layout">
        <a className="skip-link" href="#panel">
          Skip to content
        </a>

        {/* ── LEFT: landing panel ── */}
        <aside className="editorial-panel" id="panel" aria-label="About the curriculum">
          <div className="editorial-panel__inner">
            <div className="brand-lockup">
              <span className="brand-seal" aria-hidden="true">
                <svg viewBox="0 0 48 48">
                  <path
                    d="M24 5 28 17 40 12 33 23 44 29 31 30 33 43 24 34 15 43 17 30 4 29 15 23 8 12 20 17Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.9"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.9"
                  />
                </svg>
              </span>
              <div className="brand-lockup__copy">
                <span className="brand-lockup__name">Al-Baṣīrah</span>
                <span className="brand-lockup__arabic" lang="ar" dir="rtl">
                  البَصِيرَة
                </span>
              </div>
            </div>

            <div className="editorial-intro">
              <h1>
                Clarity through
                <br />
                <em>core texts.</em>
              </h1>
              <p className="editorial-intro__body">
                A structured passage through the sciences that have carried knowledge across
                generations.
              </p>
              <button onClick={() => setShowDashboard(true)} className="dashboard-hero-button">
                <BookOpen size={14} /> Open Study Dashboard <ArrowRight size={14} />
              </button>
            </div>

            <div className="preview-card" aria-live="polite" aria-label="Selected volume preview">
              <div className="preview-card__header">
                <span className="preview-card__number">
                  {activeSpine.number} <i>/</i> {String(allSpines.length).padStart(2, "0")}
                </span>
                <div className="flex items-center gap-3">
                  <span className="status-dot" aria-hidden="true" />
                </div>
              </div>
              <p className="preview-card__arabic" lang="ar" dir="rtl">
                {activeSpine.arabic}
              </p>
              <h2>{activeSpine.roman}</h2>
              <p className="preview-card__english">{activeSpine.english}</p>
              <button
                className="preview-card__button"
                onClick={() => {
                  setActiveScienceId(activeSpine.id);
                  setActiveBookId(null);
                  setResumeAqidahBoard(false);
                  setShowAqidah(true);
                }}
              >
                Open <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* ── RIGHT: book stack / study view ── */}
        <section className="library-stage" id="library" aria-label="Classical science library">
          <div className="library-stage__inner">
            {openedSpine ? (
              /* ── Study view ── */
              <StudyView
                spine={openedSpine}
                stageIdx={getStageIndex(openedSpine.id)}
                subtopic={getSubtopic(openedSpine)}
                completedItems={getCompleted(openedSpine)}
                onBack={() => setOpenedId(null)}
                onStageChange={(i) => setStageIndex(openedSpine.id, i)}
                onSubtopicChange={(sub) =>
                  setActiveSubtopics((prev) => ({ ...prev, [openedSpine.id]: sub }))
                }
                onToggleTask={(i) => toggleTask(openedSpine, i)}
              />
            ) : (
              /* ── Book pile ── */
              <>
                {/* Science type filter */}
                <div className="science-filter" role="group" aria-label="Filter by science type">
                  {(["all", "maqsudiyyah", "aliyyah"] as const).map((f) => (
                    <button
                      key={f}
                      className={`science-filter__btn${scienceFilter === f ? " science-filter__btn--active" : ""}`}
                      onClick={() => setScienceFilter(f)}
                    >
                      {f === "all" ? "All" : f === "maqsudiyyah" ? "Maqṣūdiyyah" : "Āliyyah"}
                    </button>
                  ))}
                </div>

                <div className="book-pile" role="list" aria-label="Seven classical sciences">
                  {filteredSpines.map((spine, idx) => {
                    const globalIdx = allSpines.indexOf(spine);
                    return (
                      <button
                        key={spine.id}
                        className={`book book--i${idx % 7}${activeId === spine.id ? " book--active" : ""}`}
                        style={
                          {
                            "--bk": spineColors[globalIdx] ?? spineColors[0],
                          } as React.CSSProperties
                        }
                        role="listitem"
                        aria-label={`Volume ${spine.number}: ${spine.roman}`}
                        aria-pressed={activeId === spine.id}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") setActiveId(spine.id);
                        }}
                        onFocus={() => setActiveId(spine.id)}
                        onPointerDown={(e) => {
                          touchPreview.current = e.pointerType === "touch";
                        }}
                        onClick={() => {
                          if (touchPreview.current && activeId !== spine.id) {
                            setActiveId(spine.id);
                            touchPreview.current = false;
                            return;
                          }
                          touchPreview.current = false;
                          setActiveScienceId(spine.id);
                          setActiveBookId(null);
                          setResumeAqidahBoard(false);
                          setShowAqidah(true);
                        }}
                      >
                        <span className="book__spine" aria-hidden="true">
                          <span className="book__rule book__rule--t1" />
                          <span className="book__rule book__rule--t2" />
                          <span className="book__rule book__rule--b1" />
                          <span className="book__rule book__rule--b2" />
                          <span className="book__orn book__orn--tl">
                            <svg viewBox="0 0 24 24" fill="none">
                              <path
                                d="M1 1 Q12 1 12 12 Q12 1 23 1"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <path
                                d="M1 1 Q1 12 12 12 Q1 12 1 23"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <circle cx="1" cy="1" r="1.4" fill="currentColor" />
                              <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                            </svg>
                          </span>
                          <span className="book__orn book__orn--tr">
                            <svg viewBox="0 0 24 24" fill="none">
                              <path
                                d="M23 1 Q12 1 12 12 Q12 1 1 1"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <path
                                d="M23 1 Q23 12 12 12 Q23 12 23 23"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <circle cx="23" cy="1" r="1.4" fill="currentColor" />
                              <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                            </svg>
                          </span>
                          <span className="book__orn book__orn--bl">
                            <svg viewBox="0 0 24 24" fill="none">
                              <path
                                d="M1 23 Q12 23 12 12 Q12 23 23 23"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <path
                                d="M1 23 Q1 12 12 12 Q1 12 1 1"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <circle cx="1" cy="23" r="1.4" fill="currentColor" />
                            </svg>
                          </span>
                          <span className="book__orn book__orn--br">
                            <svg viewBox="0 0 24 24" fill="none">
                              <path
                                d="M23 23 Q12 23 12 12 Q12 23 1 23"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <path
                                d="M23 23 Q23 12 12 12 Q23 12 23 1"
                                stroke="currentColor"
                                strokeWidth="0.9"
                              />
                              <circle cx="23" cy="23" r="1.4" fill="currentColor" />
                            </svg>
                          </span>
                          <span className="book__content">
                            <span className="book__imprint">AL-BAṢĪRAH · {spine.number}</span>
                            <span className="book__arabic" lang="ar" dir="rtl">
                              {spine.arabic}
                            </span>
                            <span className="book__star" aria-hidden="true">
                              <svg viewBox="0 0 36 36">
                                <path
                                  d="M18 2L21 11 30 7 25 15 34 18 25 21 30 29 21 25 18 34 15 25 6 29 11 21 2 18 11 15 6 7 15 11Z"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="0.9"
                                />
                                <circle
                                  cx="18"
                                  cy="18"
                                  r="4.5"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="0.8"
                                />
                                <circle cx="18" cy="18" r="1.8" fill="currentColor" />
                              </svg>
                            </span>
                            <span className="book__roman">{spine.roman}</span>
                            <span className="book__english">{spine.english}</span>
                            <span className="book__num">{spine.number}</span>
                          </span>
                        </span>
                        <span className="book__top" aria-hidden="true" />
                        <span className="book__pages" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

// ─── Study view component ─────────────────────────────────────────────────────

function StudyView({
  spine,
  stageIdx,
  subtopic,
  completedItems,
  onBack,
  onStageChange,
  onSubtopicChange,
  onToggleTask,
}: {
  spine: Spine;
  stageIdx: number;
  subtopic: string;
  completedItems: boolean[];
  onBack: () => void;
  onStageChange: (i: number) => void;
  onSubtopicChange: (sub: string) => void;
  onToggleTask: (i: number) => void;
}) {
  const stages = spine.stages[subtopic] ?? spine.stages["all"] ?? [];
  const stage = stages[stageIdx] ?? stages[0];
  const completeCount = completedItems.filter(Boolean).length;
  const totalTasks = stage?.checklist.length ?? 0;

  return (
    <div className="study-spread" key={`${spine.id}-${subtopic}-${stageIdx}`}>
      <div className="study-paper">
        {/* Top bar */}
        <div className="study-paper__topline">
          <button className="return-button" onClick={onBack}>
            <ArrowLeft size={14} strokeWidth={1.5} aria-hidden="true" /> Back
          </button>
          <span>
            {spine.number} <i>·</i> {String(allSpines.length).padStart(2, "0")}
          </span>
        </div>

        {/* Heading */}
        <div className="study-paper__heading">
          <p className="study-paper__kicker">VOLUME {spine.number}</p>
          <p className="study-paper__arabic" lang="ar" dir="rtl">
            {spine.arabic}
          </p>
          <h2>{spine.roman}</h2>
          <p className="study-paper__english">{spine.english}</p>
          <p className="study-paper__intro">{spine.description}</p>
        </div>

        {/* Subtopic pills */}
        {spine.subtopics && (
          <div className="pill-row" role="group" aria-label="Sub-topic filter">
            {spine.subtopics.map((pill) => (
              <button
                key={pill.id}
                className={`pill${subtopic === pill.id ? " pill--active" : ""}`}
                onClick={() => {
                  onSubtopicChange(pill.id);
                  onStageChange(0);
                }}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}

        {/* Stage tabs */}
        <div className="stage-tabs" role="tablist" aria-label="Curriculum stage">
          {stages.map((s, i) => (
            <button
              key={s.label}
              role="tab"
              aria-selected={stageIdx === i}
              className={`stage-tab${stageIdx === i ? " stage-tab--active" : ""}`}
              onClick={() => onStageChange(i)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Stage content */}
        {stage && (
          <div className="study-content-grid">
            {/* Book list */}
            <section className="book-list-section" aria-label="Books for this stage">
              <div className="section-heading">
                <div>
                  <span className="section-heading__overline">CURRICULUM</span>
                  <h3>
                    {stage.label} — {spine.roman}
                  </h3>
                </div>
              </div>
              <div className="book-list">
                {stage.books.map((book, i) => (
                  <div className="book-entry" key={i}>
                    <div className="book-entry__main">
                      <span className="book-entry__matn">{book.matn}</span>
                      {book.note && <span className="book-entry__note">{book.note}</span>}
                    </div>
                    {book.badge && (
                      <span className={`badge badge--${book.badge}`}>
                        {book.badge === "memorize"
                          ? "Matn"
                          : book.badge === "study"
                            ? "Study"
                            : "Reading"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Checklist */}
            <aside className="study-checklist" aria-label="Study checklist">
              <div className="checklist-heading">
                <div>
                  <span className="section-heading__overline">CHECKLIST</span>
                  <h3>Goals</h3>
                </div>
                <span className="checklist-heading__count">
                  {completeCount}
                  <i> / </i>
                  {totalTasks}
                </span>
              </div>
              <div className="checklist-items">
                {stage.checklist.map((task, i) => {
                  const checked = completedItems[i] ?? false;
                  return (
                    <button
                      key={task}
                      className={`checklist-item${checked ? " checklist-item--done" : ""}`}
                      aria-pressed={checked}
                      onClick={() => onToggleTask(i)}
                    >
                      <span className="checklist-item__box">
                        {checked && (
                          <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                            <path
                              d="M1.5 4.5L3.5 6.5L7.5 2.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <span>{task}</span>
                    </button>
                  );
                })}
              </div>
              <div className="checklist-progress">
                <div>
                  <span
                    style={{ width: `${totalTasks > 0 ? (completeCount / totalTasks) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
