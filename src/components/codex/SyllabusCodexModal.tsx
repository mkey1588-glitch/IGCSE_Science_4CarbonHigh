import React, { useMemo, useRef } from 'react';
import { BookOpen, CheckCircle2, FlaskConical, Network, Search, Sparkles, X } from 'lucide-react';
import { ALL_TOPICS } from '../../data/curriculum/synapseGraph';
import { useGameStore } from '../../store/gameStore';
import { getQuizEvidenceMeta } from '../../utils/assessment';
import { useDialogFocusTrap } from '../../hooks/useFocusManagement';
import type { Discipline } from '../../types/game';

export const SyllabusCodexModal: React.FC = () => {
  const dialogRef = useRef<HTMLDivElement>(null);

  const completedExperiments = useGameStore((s) => s.completedTopicExperiments);
  const masteredTopics = useGameStore((s) => s.masteredTopics);
  const tab = useGameStore((s) => s.codexDisciplineTab);
  const search = useGameStore((s) => s.codexSearch);

  const setTab = useGameStore((s) => s.setCodexDisciplineTab);
  const setSearch = useGameStore((s) => s.setCodexSearch);
  const closeCodex = useGameStore((s) => s.closeCodex);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const openConstellation = useGameStore((s) => s.openConstellation);

  useDialogFocusTrap(dialogRef, closeCodex);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_TOPICS.filter((t) => {
      if (tab !== 'all' && t.discipline !== tab) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.realLifeScenario.everydayHook.toLowerCase().includes(q)
      );
    });
  }, [tab, search]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="codex-dialog-title"
      className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-xl"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/90 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
          <div>
            <h2 id="codex-dialog-title" className="font-display text-base font-bold text-white sm:text-lg">
              Cambridge IGCSE Science Curriculum Codex (0610 / 0620 / 0625)
            </h2>
            <p className="text-[11px] text-slate-400 sm:text-xs">
              Core &amp; Supplement Progress • {completedExperiments.length}/47 Practical Labs Verified •{' '}
              {masteredTopics.length}/47 Scenario Checks Passed
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div role="group" aria-label="Filter by Science Discipline" className="flex flex-wrap gap-1.5">
            {(['all', 'biology', 'chemistry', 'physics'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={tab === d}
                onClick={() => setTab(d)}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold capitalize transition ${
                  tab === d
                    ? 'bg-cyan-500 text-slate-950'
                    : 'border border-white/15 bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {d === 'all' ? 'All 47 Units' : d}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <label htmlFor="codex-search" className="sr-only">
              Search IGCSE units or real-life scenarios
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="codex-search"
              data-focus-id="codex-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic (e.g. Plant Nutrition, C3)..."
              className="w-full rounded-lg border border-white/15 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 sm:w-56"
            />
          </div>

          <button
            type="button"
            onClick={closeCodex}
            aria-label="Close Curriculum Codex"
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" /> Close
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-6">
        {filtered.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-slate-900/80 p-6 text-center text-xs text-slate-300">
            No IGCSE units match &ldquo;{search}&rdquo;. Clear the search filter to browse all 47 units.
          </div>
        ) : (
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((tp) => {
              const labDone = completedExperiments.includes(tp.id);
              const quizDone = masteredTopics.includes(tp.id);
              const quizMeta = getQuizEvidenceMeta(tp.id, tp.masteryQuestions);
              const labFocusId = `codex-lab-${tp.id}`;
              const constFocusId = `codex-constellation-${tp.id}`;

              const borderAccent =
                tp.discipline === 'biology'
                  ? 'border-emerald-500/30 hover:border-emerald-400'
                  : tp.discipline === 'chemistry'
                  ? 'border-amber-500/30 hover:border-amber-400'
                  : 'border-violet-500/30 hover:border-violet-400';

              return (
                <article
                  key={tp.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-slate-900/80 p-4 transition ${borderAccent}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                        {tp.code}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {labDone && (
                          <span className="flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Lab Verified
                          </span>
                        )}
                        {quizDone && (
                          <span className="flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                            <Sparkles className="h-3 w-3" aria-hidden="true" /> {quizMeta.shortBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-2 font-display text-base font-bold text-white">{tp.title}</h3>
                    <p className="mt-1 text-xs text-slate-400">{tp.subtitle}</p>

                    <div className="mt-3 rounded-lg bg-slate-950/70 p-2.5 text-[11px] leading-relaxed text-slate-300">
                      <strong className="text-amber-300">{tp.realLifeScenario.location}: </strong>
                      {tp.realLifeScenario.everydayHook}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      data-focus-id={labFocusId}
                      aria-label={`Open ${tp.id} ${tp.title} Virtual Lab`}
                      onClick={() => openTopicLab(tp.id, 'codex', undefined, labFocusId)}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-cyan-500 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      Open Virtual Lab
                    </button>
                    <button
                      type="button"
                      data-focus-id={constFocusId}
                      aria-label={`Inspect ${tp.id} ${tp.title} in Concept Constellation`}
                      onClick={() => openConstellation(tp.id, 'codex', constFocusId)}
                      title="Inspect in Concept Constellation"
                      className="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-white/15 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400"
                    >
                      <Network className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
