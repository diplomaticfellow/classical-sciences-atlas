/**
 * Stage 1 — ʿAqīdah (Creed & Theology)
 * First book: Al-Uṣūl ath-Thalāthah (The Three Fundamental Principles)
 */

export interface Lesson {
  lesson: number;
  videoId?: string;
  audioUrl?: string;
  title: string;
  pageUrl?: string;
}

export interface Explanation {
  language: "en" | "ar";
  teacher: string;
  lessons: Lesson[];
}

export interface Book {
  id: string;
  title: string;
  arabicTitle: string;
  stage: 1 | 2 | 3 | 4;
  matn: string;
  badge: "memorize" | "study" | "reading";
  note?: string;
  explanations: Explanation[];
  checklist: string[];
}

// ─── Al-Uṣūl ath-Thalāthah ────────────────────────────────────────────

export const alUsulAtThalathah: Book = {
  id: "usul-al-thalathah",
  title: "Al-Uṣūl ath-Thalāthah",
  arabicTitle: "الأُصُول الثَّلَاثَة",
  stage: 1,
  matn: "Al-Uṣūl ath-Thalāthah",
  badge: "memorize",
  note: "Full text memorization across two series",
  explanations: [
    {
      language: "en",
      teacher: "Dr. Saleh As-Saleh",
      lessons: [
        {
          lesson: 1,
          videoId: "tYX5UzTCFkc",
          title:
            "L1 - Introduction to the Three Fundamental Principles [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 2,
          videoId: "qtK4GQAzn3E",
          title:
            "L2 - Having Sure Knowledge of Allah, the Prophet & the Deen [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 3,
          videoId: "fSQW94sDJm0",
          title:
            "L3 - Acting According to and Calling to that Knowledge [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 4,
          videoId: "30Mt9BMaovE",
          title:
            "L4 - Patience & Perseverance in the First Three Things [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 5,
          videoId: "SE9BANISDZs",
          title:
            "L5 - Allah Created Us, Provided For Us & Did Not Leave Us Neglected [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 6,
          videoId: "FskQxo0JPQ0",
          title:
            "L6 - Worshiping Allah Alone & Al-Wala Wal-Bara [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 7,
          videoId: "5NCPsdld1IY",
          title: "L7 - The Greatest Matter of All [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 8,
          videoId: "ZIGV3AmIL20",
          title:
            "L8 - What is Shirk, its Types, and its Evil Consequences? [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 9,
          videoId: "aBcPMJMk-NI",
          title:
            "L9 - Identifying the Three Fundamental Principles [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 10,
          videoId: "kLt43oldPJo",
          title:
            "L10 - My Lord is Allah, My Creator & the One Whom I Worship [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 11,
          videoId: "Rvd-XZPOq84",
          title:
            "L11 - Knowing Allah Through His Signs and Creation [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 12,
          videoId: "qJ-6aZZPK90",
          title:
            "L12 - Allah Commanded With Different Types of Worship [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 13,
          videoId: "d0lpx4l1bPk",
          title:
            "L13 - Du'a of Request, Du'a of Worship, & Fear [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 14,
          videoId: "oNkZRclygEs",
          title:
            "L14 - Having Hope & Longing for Allah [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 15,
          videoId: "_XJ4wV1pwG0",
          title:
            "L15 - Tawakkul (Having Trust & Reliance on Allah) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 16,
          videoId: "PWZGYCcWtYM",
          title: "L16 - Dread, Humility & Awe [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 17,
          videoId: "qhhR4deeKfQ",
          title:
            "L17 - Turning to Allah with Repentance and Obedience & Asking For Help [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 18,
          videoId: "FzzriqoDMW4",
          title:
            "L18 - Seeking Refuge & Seeking Aid [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 19,
          videoId: "t5OsAkrYfsM",
          title:
            "L19 - Sacrificing for Allah [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 20,
          videoId: "QdUZn7e2Jro",
          title: "L20 - Vows [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 21,
          videoId: "zXEHCG8fqSc",
          title:
            "L21 - Second Principle: Knowledge of the Religion [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 22,
          videoId: "ZvDnu4WWQ4w",
          title: "L22 - The Pillars of Islam [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 23,
          videoId: "bDI-wxAnBV8",
          title:
            "L23 - Meaning of La ilaaha illa Allah [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 24,
          videoId: "2FqQtC2RqOc",
          title:
            'L24 - Meaning of: "Muhammad is the Messenger of Allah" [Dr. Saleh As-Saleh]',
        },
        {
          lesson: 25,
          videoId: "20R2kWBBB3w",
          title:
            "L25 - Salah (Prayer) & Zakat (Obligatory Charity) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 26,
          videoId: "SvKmxD93RvE",
          title:
            "L26 - Fasting, Hajj, & Iman [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 27,
          videoId: "mmplYi4_1DI",
          title:
            "L27 - The Pillars of Faith & Belief in Allah [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 28,
          videoId: "eQbL-EEhhUA",
          title:
            "L28 - Names and Attributes of Allah [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 29,
          videoId: "OHvwXIHd8Rc",
          title: "L29 - Belief in the Angels [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 30,
          videoId: "g9xDfwZolos",
          title: "L30 - Belief in the Books [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 31,
          videoId: "n9TrzCRe_Bc",
          title:
            "L31 - Belief in the Messengers (Part 1) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 32,
          videoId: "sN_KJBZE51M",
          title:
            "L32 - Belief in the Messengers (Part 2) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 33,
          videoId: "HAJgk4iW3Oc",
          title:
            "L33 - Belief in the Messengers (Part 3) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 34,
          videoId: "ScDQQuG7jSM",
          title: "L34 - Belief in the Last Day [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 35,
          videoId: "A7ojAqaFS0A",
          title:
            "L35 - Belief in the Pre-Decree: The Good & the Bad of It [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 36,
          videoId: "OvQ3gZ_BfZE",
          title: "L36 - The Third Matter: Ihsan [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 37,
          videoId: "Wa88--SIYJY",
          title: "L37 - The Hadith of Jibril [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 38,
          videoId: "TORBIQ70Z98",
          title:
            "L38 - Knowing the Prophet (Part 1) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 39,
          videoId: "05H6BgMPVxs",
          title:
            "L39 - Knowing the Prophet (Part 2) [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 40,
          videoId: "CN2KAf-qwl4",
          title: "L40 - Hijrah / Migration [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 41,
          videoId: "LKT0qUJg4Ds",
          title: "L41 - The Resurrection [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 42,
          videoId: "eqHV7bzMink",
          title:
            "L42 - Messengers & Taghut [Dr. Saleh As-Saleh]",
        },
        {
          lesson: 43,
          videoId: "5jxbqG1cdAU",
          title: "L43 - Tawhid [Dr. Saleh As-Saleh]",
        },
      ],
    },
    {
      language: "ar",
      teacher: "Shaykh Ṣāliḥ Āl ash-Shaykh",
      lessons: [
        {
          lesson: 1,
          videoId: "R5f3FFeRtto",
          title:
            "شرح ثلاثة الأصول (1) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 2,
          videoId: "6mbsXSYWLpA",
          title:
            "شرح ثلاثة الأصول (2) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 3,
          videoId: "VnMDAJvDjKo",
          title:
            "شرح ثلاثة الأصول (3) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 4,
          videoId: "_FRxvRNHZqw",
          title:
            "شرح ثلاثة الأصول (4) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 5,
          videoId: "pgg1Lv02tsg",
          title:
            "شرح ثلاثة الأصول (5) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 6,
          videoId: "K8vuV1b5MuM",
          title:
            "شرح ثلاثة الأصول (6) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 7,
          videoId: "70fgpn9wxXY",
          title:
            "شرح ثلاثة الأصول (7) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 8,
          videoId: "f58hBL_kYxE",
          title:
            "شرح ثلاثة الأصول (8) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
        {
          lesson: 9,
          videoId: "m-FDlePQTmg",
          title:
            "شرح ثلاثة الأصول (9) لمعالي الشيخ صالح آل الشيخ - عقيدة - كبار العلماء",
        },
      ],
    },
  ],
  checklist: [
    "Complete English series with Dr. Saleh As-Saleh (43 lessons)",
    "Complete Arabic series with Shaykh Ṣāliḥ Āl ash-Shaykh (9 lessons)",
    "Review key themes and principles",
    "Memorize core concepts",
  ],
};

export const stage1Books = [alUsulAtThalathah];
