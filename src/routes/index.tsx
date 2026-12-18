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

const spines: Spine[] = getCurriculumSciences().map((science, index) => {
  const subScienceIds = science.subSciences?.map((sub) => sub.id) ?? ["all"];
  const stages = Object.fromEntries(subScienceIds.map((subScienceId) => [
    subScienceId,
    [1, 2, 3, 4].map((stageNumber) => ({
      label: `Stage ${stageNumber}`,
      books: science.books
        .filter((book) => book.stage === stageNumber && (subScienceId === "all" || book.subScienceId === subScienceId))
        .map((book) => ({ matn: book.title, badge: "study" as const, note: book.subtitle })),
      checklist: [],
    })),
  ]));
  return {
    id: science.id,
    number: String(index + 1).padStart(2, "0"),
    arabic: science.arabicTitle,
    roman: science.title,
    english: science.description ?? "Classical science curriculum",
    description: science.description ?? "A structured path through the books and explanations of this science.",
    scienceType: science.scienceType ?? "maqsudiyyah",
    subtopics: science.subSciences?.map((sub) => ({ id: sub.id, label: sub.title })),
    stages,
  };
});
const allSpines = spines;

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
  const [showScienceView, setShowScienceView] = useState(false);
  const [resumeStudyBoard, setResumeStudyBoard] = useState(false);
  const [activeScienceId, setActiveScienceId] = useState("aqidah");
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [showDashboard, setShowDashboard] = useState(false);
  const [dashboardInitialSection, setDashboardInitialSection] = useState<"dashboard" | "archive">("dashboard");
  useEffect(() => {
    const onGlobalSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDashboardInitialSection("archive");
        setShowDashboard(true);
      }
    };
    window.addEventListener("keydown", onGlobalSearch);
    return () => window.removeEventListener("keydown", onGlobalSearch);
  }, []);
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
      {showScienceView && (
        <ScienceView
          scienceId={activeScienceId}
          initialBookId={activeBookId ?? undefined}
          initialOpenStudyBoard={resumeStudyBoard}
          onBack={() => {
            setShowScienceView(false);
            setResumeStudyBoard(false);
            setActiveBookId(null);
          }}
          onDashboard={() => {
            setShowScienceView(false);
            setResumeStudyBoard(false);
            setActiveBookId(null);
            setShowDashboard(true);
          }}
        />
      )}

      {showDashboard && (
        <GlobalDashboard
          initialSection={dashboardInitialSection}
          onClose={() => setShowDashboard(false)}
          onOpenScience={(scienceId, resume = false, bookId) => {
            setShowDashboard(false);
            setActiveScienceId(scienceId);
            setActiveBookId(bookId ?? null);
            setResumeStudyBoard(resume);
            setShowScienceView(true);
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
              <button onClick={() => { setDashboardInitialSection("dashboard"); setShowDashboard(true); }} className="dashboard-hero-button">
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
                  setResumeStudyBoard(false);
                  setShowScienceView(true);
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
                          setResumeStudyBoard(false);
                          setShowScienceView(true);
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
