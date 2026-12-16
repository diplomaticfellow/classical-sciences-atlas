import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, Check } from "lucide-react";
import { useRef, useState } from "react";

type Stage = {
  name: string;
  matn: string;
  sharh: string;
};

type Volume = {
  id: string;
  number: string;
  arabic: string;
  roman: string;
  english: string;
  subtitle: string;
  description: string;
  surface: string;
  primers: string[];
  stages: Stage[];
  checklist: string[];
};

const volumes: Volume[] = [
  {
    id: "aqidah",
    number: "01",
    arabic: "العَقِيدَة",
    roman: "ʿAqīdah",
    english: "Creed & Theology",
    subtitle: "The roots of a life of worship",
    description:
      "Begin with the knowledge upon which worship is built: knowing Allah, His rights, and the foundations of sound belief.",
    surface: "volume--wine",
    primers: ["Al-Uṣūl ath-Thalāthah", "Kitāb at-Tawḥīd", "Al-ʿAqīdah al-Wāsiṭiyyah"],
    stages: [
      { name: "First principles", matn: "Al-Uṣūl ath-Thalāthah", sharh: "Sharḥ al-Uṣūl ath-Thalāthah · Muḥammad ibn Ṣāliḥ al-ʿUthaymīn" },
      { name: "The meaning of worship", matn: "Kitāb at-Tawḥīd", sharh: "Fatḥ al-Majīd · ʿAbd ar-Raḥmān ibn Ḥasan Āl ash-Shaykh" },
      { name: "Creed in detail", matn: "Al-ʿAqīdah al-Wāsiṭiyyah", sharh: "Sharḥ al-ʿAqīdah al-Wāsiṭiyyah · Muḥammad ibn Ṣāliḥ al-ʿUthaymīn" },
    ],
    checklist: ["Recite the three foundational questions from memory", "Trace the chapters of Kitāb at-Tawḥīd", "Review key evidences with a teacher"],
  },
  {
    id: "tajwid",
    number: "02",
    arabic: "التَّجْوِيد وَالقُرْآن",
    roman: "Tajwīd & Qurʾān",
    english: "Recitation",
    subtitle: "A measured, attentive recitation",
    description:
      "Approach the Qurʾān with care: learn the language of tajwīd, then bring its rules to life through careful recitation.",
    surface: "volume--forest",
    primers: ["Tuḥfat al-Aṭfāl", "Al-Muqaddimah al-Jazariyyah"],
    stages: [
      { name: "A first map of tajwīd", matn: "Tuḥfat al-Aṭfāl", sharh: "A concise teacher-led sharḥ with regular oral practice" },
      { name: "Articulation & qualities", matn: "Al-Muqaddimah al-Jazariyyah", sharh: "A qualified reciter’s explanation, applied verse by verse" },
      { name: "Recitation in practice", matn: "Selected sūrahs with a teacher", sharh: "Listening, correction, and steady revision" },
    ],
    checklist: ["Read the matn aloud and mark its rules", "Apply one rule in a short recitation", "Review recitation with a qualified teacher"],
  },
  {
    id: "fiqh",
    number: "03",
    arabic: "الفِقْه",
    roman: "Fiqh",
    english: "Islamic Jurisprudence",
    subtitle: "Knowledge made present in practice",
    description:
      "Study the rulings of worship and daily life in an ordered way, attending to evidence, practice, and the adab of learning.",
    surface: "volume--espresso",
    primers: ["Ādāb al-Mashy ilā aṣ-Ṣalāh", "ʿUmdat al-Fiqh", "Zād al-Mustaqniʿ"],
    stages: [
      { name: "The path to prayer", matn: "Ādāb al-Mashy ilā aṣ-Ṣalāh", sharh: "A guided reading with attention to the acts and manners of prayer" },
      { name: "Worship & transactions", matn: "ʿUmdat al-Fiqh", sharh: "Al-ʿUddah fī Sharḥ al-ʿUmdah · Bahāʾ ad-Dīn al-Maqdisī" },
      { name: "A wider legal map", matn: "Zād al-Mustaqniʿ", sharh: "Ar-Rawḍ al-Murbiʿ · Manṣūr al-Buhūtī" },
    ],
    checklist: ["Map the chapter and its principal rulings", "Connect each ruling to its evidence", "Review practical cases with a teacher"],
  },
  {
    id: "usul",
    number: "04",
    arabic: "أُصُول الفِقْه",
    roman: "Uṣūl al-Fiqh",
    english: "Principles of Jurisprudence",
    subtitle: "The principles behind legal reasoning",
    description:
      "Learn how scholars approach legal proofs and derive rulings, building the vocabulary and structure that make fiqh intelligible.",
    surface: "volume--navy",
    primers: ["Al-Waraqāt", "Al-Uṣūl min ʿIlm al-Uṣūl"],
    stages: [
      { name: "Essential terms", matn: "Al-Waraqāt", sharh: "Sharḥ al-Waraqāt · Jalāl ad-Dīn al-Maḥallī" },
      { name: "Evidence & indication", matn: "Al-Waraqāt, studied by topic", sharh: "Compare the matn’s terms with worked examples in fiqh" },
      { name: "A connected method", matn: "Al-Uṣūl min ʿIlm al-Uṣūl", sharh: "Sharḥ al-Uṣūl min ʿIlm al-Uṣūl · Muḥammad ibn Ṣāliḥ al-ʿUthaymīn" },
    ],
    checklist: ["Build a glossary of foundational terms", "Classify examples of legal evidence", "Explain one principle in your own words"],
  },
  {
    id: "hadith",
    number: "05",
    arabic: "الحَدِيث",
    roman: "Ḥadīth",
    english: "Prophetic Traditions",
    subtitle: "The transmitted words and way",
    description:
      "Meet the Prophetic tradition through carefully chosen collections, learning to read reports with reverence, context, and precision.",
    surface: "volume--oxblood",
    primers: ["Al-Arbaʿūn an-Nawawiyyah", "ʿUmdat al-Aḥkām", "Bulūgh al-Marām"],
    stages: [
      { name: "Forty foundations", matn: "Al-Arbaʿūn an-Nawawiyyah", sharh: "Jāmiʿ al-ʿUlūm wa-l-Ḥikam · Ibn Rajab al-Ḥanbalī" },
      { name: "Reports on worship", matn: "ʿUmdat al-Aḥkām", sharh: "Iḥkām al-Aḥkām · Ibn Daqīq al-ʿĪd" },
      { name: "A broader collection", matn: "Bulūgh al-Marām", sharh: "Subul as-Salām · Muḥammad ibn Ismāʿīl aṣ-Ṣanʿānī" },
    ],
    checklist: ["Read each report with its chapter heading", "Note the narrator and key vocabulary", "Discuss context and application with a teacher"],
  },
  {
    id: "mustalah",
    number: "06",
    arabic: "مُصْطَلَح الحَدِيث",
    roman: "Muṣṭalaḥ al-Ḥadīth",
    english: "Ḥadīth Terminology",
    subtitle: "The language of transmission",
    description:
      "Discover the terms and careful distinctions scholars use to understand the transmission and classification of ḥadīth.",
    surface: "volume--forest",
    primers: ["Al-Bayqūniyyah", "Nukhbat al-Fikar"],
    stages: [
      { name: "Core categories", matn: "Al-Manẓūmah al-Bayqūniyyah", sharh: "Sharḥ al-Manẓūmah al-Bayqūniyyah · Muḥammad ibn Ṣāliḥ al-ʿUthaymīn" },
      { name: "A terminology map", matn: "Review of the Bayqūniyyah", sharh: "Organize categories with examples from familiar collections" },
      { name: "A deeper framework", matn: "Nukhbat al-Fikar", sharh: "Nuzhat an-Naẓar · Ibn Ḥajar al-ʿAsqalānī" },
    ],
    checklist: ["Recite and define the principal categories", "Sort examples using the new terminology", "Review difficult distinctions with a teacher"],
  },
  {
    id: "tafsir",
    number: "07",
    arabic: "التَّفْسِير وَأُصُولُهُ",
    roman: "Tafsīr & Uṣūl",
    english: "Qurʾānic Exegesis",
    subtitle: "Reading revelation with understanding",
    description:
      "Study the principles that guide interpretation, then read the meanings of the Qurʾān with attention to language and context.",
    surface: "volume--espresso",
    primers: ["Muqaddimah fī Uṣūl at-Tafsīr", "Tafsīr as-Saʿdī"],
    stages: [
      { name: "Principles of interpretation", matn: "Muqaddimah fī Uṣūl at-Tafsīr", sharh: "A guided reading of the principles and their examples" },
      { name: "Reading a concise tafsīr", matn: "Taysīr al-Karīm ar-Raḥmān (Tafsīr as-Saʿdī)", sharh: "Read alongside the Arabic text, with a teacher or reliable translation" },
      { name: "Connected passages", matn: "Selected sūrahs from Tafsīr as-Saʿdī", sharh: "Compare themes, vocabulary, and cross-references" },
    ],
    checklist: ["Read the passage before its explanation", "Note recurring words and themes", "Summarize a passage without losing its context"],
  },
  {
    id: "arabic",
    number: "08",
    arabic: "اللُّغَة العَرَبِيَّة: النَّحْو وَالصَّرْف",
    roman: "Al-Lughah al-ʿArabiyyah",
    english: "Naḥw & Ṣarf · Arabic Language",
    subtitle: "The language of the source texts",
    description:
      "Build a working relationship with Arabic through grammar, morphology, and steady reading—tools for meeting the classical texts directly.",
    surface: "volume--navy",
    primers: ["Durūs al-Lughah al-ʿArabiyyah", "Al-Ājurrūmiyyah", "Qaṭr an-Nadā"],
    stages: [
      { name: "A first vocabulary", matn: "Durūs al-Lughah al-ʿArabiyyah", sharh: "The course lessons, read aloud with regular written exercises" },
      { name: "Grammar foundations", matn: "Al-Ājurrūmiyyah", sharh: "A concise teacher-led sharḥ with sentence parsing practice" },
      { name: "A fuller grammar", matn: "Qaṭr an-Nadā", sharh: "A guided reading of Ibn Hishām’s explanation and examples" },
    ],
    checklist: ["Review vocabulary aloud each day", "Parse a short Arabic sentence", "Read a paragraph and mark its grammatical structure"],
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Foundational Library — A path through the Islamic sciences" },
      { name: "description", content: "An editorial reading room for a structured journey through the classical Islamic sciences." },
      { property: "og:title", content: "The Foundational Library" },
      { property: "og:description", content: "A considered path through the classical Islamic sciences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [activeId, setActiveId] = useState(volumes[0]?.id ?? "aqidah");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<Record<string, boolean[]>>({});
  const touchPreview = useRef(false);
  const activeVolume = volumes.find((volume) => volume.id === activeId) ?? volumes[0]!;
  const openedVolume = volumes.find((volume) => volume.id === openedId);
  const activeTasks = completed[activeVolume.id] ?? [];
  const completeCount = activeTasks.filter(Boolean).length;

  const openVolume = (id: string) => {
    setActiveId(id);
    setOpenedId(id);
  };

  const toggleTask = (taskIndex: number) => {
    const volumeId = activeVolume.id;
    setCompleted((previous) => {
      const current = previous[volumeId] ?? [];
      return {
        ...previous,
        [volumeId]: activeVolume.checklist.map((_, index) =>
          index === taskIndex ? !(current[index] ?? false) : (current[index] ?? false),
        ),
      };
    });
  };

  return (
    <main className="library-layout">
      <a className="skip-link" href="#library">Skip to the book collection</a>
      <aside className="editorial-panel" aria-label="About the curriculum">
        <div className="editorial-panel__inner">
          <div className="brand-lockup">
            <span className="brand-seal" aria-hidden="true">
              <svg viewBox="0 0 48 48" role="presentation">
                <path d="M24 5 28 17 40 12 33 23 44 29 31 30 33 43 24 34 15 43 17 30 4 29 15 23 8 12 20 17Z" />
                <circle cx="24" cy="24" r="5" />
              </svg>
            </span>
            <span className="brand-lockup__copy">
              <span className="brand-lockup__name">The Foundational Library</span>
              <span className="brand-lockup__arabic" lang="ar" dir="rtl">مَكْتَبَةُ العِلْمِ</span>
            </span>
            <span className="brand-lockup__edition">EST. MMXXIV</span>
          </div>

          <div className="editorial-intro">
            <p className="eyebrow"><span className="eyebrow__rule" /> A considered course of study</p>
            <h1>Learn the<br /><em>foundations.</em></h1>
            <p className="editorial-intro__body">
              A guided passage through the sciences that have carried knowledge across generations — one text, one teacher, one careful reading at a time.
            </p>
          </div>

          <div className="journey-marker" aria-label={`Volume ${activeVolume.number} of 08 selected`}>
            <div className="journey-marker__top">
              <span>THE READING PATH</span>
              <span>{activeVolume.number} <i>/</i> 08</span>
            </div>
            <div className="journey-marker__track" aria-hidden="true">
              <span style={{ width: `${(Number(activeVolume.number) / volumes.length) * 100}%` }} />
            </div>
            <p>{activeVolume.number === "01" ? "Begin with what grounds the heart." : `Now exploring ${activeVolume.roman}.`}</p>
          </div>

          <section className="preview-card" aria-live="polite" aria-label="Selected volume preview">
            <div className="preview-card__label">
              <span><span className="status-dot" /> ON THE READING STAND</span>
              <span className="preview-card__number">NO. {activeVolume.number}</span>
            </div>
            <p className="preview-card__arabic" lang="ar" dir="rtl">{activeVolume.arabic}</p>
            <h2>{activeVolume.roman}</h2>
            <p className="preview-card__english">{activeVolume.english}</p>
            <p className="preview-card__description">{activeVolume.description}</p>
            <div className="preview-card__primers">
              <span className="preview-card__primers-label">CORE MATN</span>
              <p>{activeVolume.primers.join(" · ")}</p>
            </div>
            <button className="preview-card__button" onClick={() => openVolume(activeVolume.id)}>
              Open this science <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </section>

          <div className="editorial-footer">
            <span>READ SLOWLY · RETURN OFTEN</span>
            <span>بِسْمِ اللهِ</span>
          </div>
        </div>
      </aside>

      <section className="library-stage" id="library" aria-label="Classical science library">
        <div className="library-stage__inner">
          <header className="stage-header">
            <div>
              <p className="stage-header__eyebrow">A LIBRARY OF THE ESSENTIALS</p>
              <h2>{openedVolume ? "The study room" : "Eight sciences. One path."}</h2>
            </div>
            <div className="stage-header__count">
              <span className="stage-header__count-dot" />
              <span>{openedVolume ? `VOLUME ${openedVolume.number} / 08` : "THE COLLECTION · 08 VOLUMES"}</span>
            </div>
          </header>

          {openedVolume ? (
            <div className={`study-spread ${openedVolume.surface}`} key={openedVolume.id}>
              <div className="study-paper">
                <div className="study-paper__topline">
                  <button className="return-button" onClick={() => setOpenedId(null)}>
                    <ArrowLeft size={15} strokeWidth={1.6} aria-hidden="true" /> Return to library stack
                  </button>
                  <span>THE FOUNDATIONAL LIBRARY <i>·</i> {openedVolume.number}</span>
                </div>
                <div className="study-paper__heading">
                  <p className="study-paper__kicker">THE {openedVolume.number}TH SCIENCE</p>
                  <p className="study-paper__arabic" lang="ar" dir="rtl">{openedVolume.arabic}</p>
                  <h2>{openedVolume.roman}</h2>
                  <p className="study-paper__english">{openedVolume.english}</p>
                  <p className="study-paper__intro">{openedVolume.description}</p>
                </div>

                <div className="study-content-grid">
                  <section className="roadmap" aria-labelledby="roadmap-title">
                    <div className="section-heading">
                      <div>
                        <span className="section-heading__overline">THE READING SEQUENCE</span>
                        <h3 id="roadmap-title">A measured progression</h3>
                      </div>
                      <BookOpen size={18} strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <div className="roadmap-list">
                      {openedVolume.stages.map((stage, index) => (
                        <article className="roadmap-item" key={stage.name}>
                          <span className="roadmap-item__index">0{index + 1}</span>
                          <div className="roadmap-item__copy">
                            <span className="roadmap-item__stage">{stage.name}</span>
                            <h4>{stage.matn}</h4>
                            <p><span>SHARḤ</span>{stage.sharh}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>

                  <aside className="study-checklist" aria-label="Study progress checklist">
                    <div className="checklist-heading">
                      <div>
                        <span className="section-heading__overline">YOUR MURAJAʿAH</span>
                        <h3>Study notes</h3>
                      </div>
                      <span className="checklist-heading__count">{completeCount}<i> / </i>{openedVolume.checklist.length}</span>
                    </div>
                    <p className="checklist-intro">A few quiet markers for the work ahead.</p>
                    <div className="checklist-items">
                      {openedVolume.checklist.map((task, index) => {
                        const checked = (completed[openedVolume.id]?.[index] ?? false);
                        return (
                          <button
                            className={`checklist-item${checked ? " checklist-item--done" : ""}`}
                            key={task}
                            aria-pressed={checked}
                            onClick={() => toggleTask(index)}
                          >
                            <span className="checklist-item__box">{checked && <Check size={12} strokeWidth={2} aria-hidden="true" />}</span>
                            <span>{task}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="checklist-progress" aria-label={`${completeCount} of ${openedVolume.checklist.length} study notes complete`}>
                      <div><span style={{ width: `${(completeCount / openedVolume.checklist.length) * 100}%` }} /></div>
                      <p>{completeCount === openedVolume.checklist.length ? "A good day's work." : "Progress, at your own pace."}</p>
                    </div>
                  </aside>
                </div>
                <footer className="study-paper__footer">
                  <span>Knowledge is taken step by step.</span>
                  <span>{openedVolume.number} <i>·</i> 08</span>
                </footer>
              </div>
              <div className="study-cover" aria-hidden="true">
                <span className="study-cover__top">THE FOUNDATIONAL LIBRARY</span>
                <span className="study-cover__rule" />
                <span className="study-cover__arabic" lang="ar" dir="rtl">{openedVolume.arabic}</span>
                <span className="study-cover__title">{openedVolume.roman}</span>
                <span className="study-cover__bottom">{openedVolume.number} <i>·</i> CLASSICAL SCIENCES</span>
              </div>
            </div>
          ) : (
            <>
              <div className="stack-note">
                <span>SELECT A VOLUME TO PREVIEW</span>
                <span><i /> Hover, then open a book</span>
              </div>
              <div className="book-stack" role="list" aria-label="Eight classical sciences">
                {volumes.map((volume, index) => (
                  <button
                    className={`book ${volume.surface} book--offset-${index % 4}${activeId === volume.id ? " book--active" : ""}`}
                    key={volume.id}
                    role="listitem"
                    aria-label={`Open volume ${volume.number}: ${volume.roman}, ${volume.english}`}
                    aria-pressed={activeId === volume.id}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setActiveId(volume.id);
                    }}
                    onFocus={() => setActiveId(volume.id)}
                    onPointerDown={(event) => { touchPreview.current = event.pointerType === "touch"; }}
                    onClick={() => {
                      if (touchPreview.current && activeId !== volume.id) {
                        setActiveId(volume.id);
                        touchPreview.current = false;
                        return;
                      }
                      touchPreview.current = false;
                      openVolume(volume.id);
                    }}
                  >
                    <span className="book__pages" aria-hidden="true" />
                    <span className="book__top-edge" aria-hidden="true" />
                    <span className="book__face">
                      <span className="book__rule book__rule--top" />
                      <span className="book__line">
                        <span className="book__imprint">AL-MAKTABAH · {volume.number}</span>
                        <span className="book__arabic" lang="ar" dir="rtl">{volume.arabic}</span>
                        <span className="book__medallion" aria-hidden="true">
                          <svg viewBox="0 0 32 32"><path d="M16 2 19 10 27 6 22 14 30 17 21 19 24 28 16 22 8 28 11 19 2 17 10 14 5 6 13 10Z" /><circle cx="16" cy="16" r="3" /></svg>
                        </span>
                        <span className="book__title">{volume.roman} <i>·</i> {volume.english}</span>
                        <span className="book__subtitle">{volume.subtitle}</span>
                        <span className="book__volume">{volume.number}</span>
                      </span>
                      <span className="book__rule book__rule--bottom" />
                    </span>
                    <span className="book__shadow" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <footer className="stack-footer">
                <span>CLASSICAL TEXTS · A GUIDED SEQUENCE</span>
                <span>08 VOLUMES <i>·</i> ONE CONTINUOUS PATH</span>
              </footer>
            </>
          )}
        </div>
      </section>
    </main>
  );
}