import React, { useState } from 'react';
import { Atom, BookOpen, Compass, FlaskConical, Network, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export const TitleScreen: React.FC = () => {
  const startGame = useGameStore((s) => s.startGame);
  const openConstellation = useGameStore((s) => s.openConstellation);
  const openCodex = useGameStore((s) => s.openCodex);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const xp = useGameStore((s) => s.xp);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);
  const completedLabs = useGameStore((s) => s.completedTopicExperiments);

  const [confirmReset, setConfirmReset] = useState(false);

  const hasSavedProgress = xp > 0 || completedLabs.length > 0 || completedDistricts.length > 0;

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overscroll-contain touch-pan-y bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-slate-950/90 p-4 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex min-h-full max-w-4xl items-start justify-center py-2 sm:items-center">
        <div className="w-full rounded-3xl border border-white/15 bg-slate-950/90 p-5 shadow-2xl backdrop-blur-xl sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-cyan-300 sm:text-xs">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cambridge IGCSE Science RPG • 0610 Biology • 0620 Chemistry • 0625 Physics</span>
          </div>

          <h1 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-6xl">
            SYNAPSE
            <span className="block bg-gradient-to-r from-cyan-300 via-emerald-300 to-violet-400 bg-clip-text text-xl font-bold text-transparent sm:text-3xl">
              Chronicles of Veridian Bay
            </span>
          </h1>

          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-base">
            Step onto a living coastal island where Biology, Chemistry, and Physics are one interconnected reality.
            Investigate real-world crises across six districts, run hands-on virtual lab protocols, and weave
            causal Synapse Chains across all 47 IGCSE units.
          </p>

          {/* Primary Entry & Classroom Direct Routes (Above the fold even at 390 × 844) */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
            <button
              type="button"
              data-focus-id="title-enter-world"
              onClick={() => startGame('title-enter-world')}
              className="glow-cyan flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition hover:brightness-110 sm:px-7 sm:py-3.5 sm:text-sm"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {hasSavedProgress
                ? `Continue Expedition (${xp} XP • ${completedDistricts.length}/6 Districts)`
                : 'Enter Veridian Bay (3D World)'}
            </button>

            <button
              type="button"
              data-focus-id="title-open-codex"
              onClick={() => openCodex('title', 'title-open-codex')}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-3 text-xs font-bold uppercase tracking-wider text-emerald-200 transition hover:bg-emerald-500/25 sm:px-5 sm:py-3.5"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Open 47 IGCSE Units &amp; Labs
            </button>

            <button
              type="button"
              data-focus-id="title-open-constellation"
              onClick={() => openConstellation('B6', 'title', 'title-open-constellation')}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-3 text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/25 sm:px-5 sm:py-3.5"
            >
              <Network className="h-4 w-4" aria-hidden="true" />
              Concept Constellation [M]
            </button>
          </div>

          {/* Feature Pillars */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:mt-6 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/25 p-3.5 sm:p-4">
              <Compass className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <div className="mt-1.5 text-sm font-bold text-white">6 Living Real-World Districts</div>
              <p className="mt-1 text-xs text-slate-300">
                Harbour desalination, artisan sourdough bakery, coastal clinic, hydroponic farm, microgrid &amp; observatory.
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/25 p-3.5 sm:p-4">
              <FlaskConical className="h-5 w-5 text-cyan-400" aria-hidden="true" />
              <div className="mt-1.5 text-sm font-bold text-white">47 Units &amp; Practical Labs</div>
              <p className="mt-1 text-xs text-slate-300">
                Test B6 limiting factors, verify C3 molar gas volumes, titrate burettes, and run 2D/3D experiments.
              </p>
            </div>
            <div className="rounded-2xl border border-violet-400/25 bg-violet-950/25 p-3.5 sm:p-4">
              <Atom className="h-5 w-5 text-violet-400" aria-hidden="true" />
              <div className="mt-1.5 text-sm font-bold text-white">Cross-Science Synapse Weaver</div>
              <p className="mt-1 text-xs text-slate-300">
                Connect thermal physics, reaction kinetics, and cellular physiology in our Concept Constellation.
              </p>
            </div>
          </div>

          {/* Controls & Optional Classroom Profile Reset */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px] text-slate-400">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span><strong className="text-slate-200">Tab / Shift+Tab:</strong> Navigate UI</span>
              <span><strong className="text-slate-200">WASD / Arrows:</strong> Move</span>
              <span><strong className="text-slate-200">1–4 Keys:</strong> Tri-Lens Scanner</span>
              <span><strong className="text-slate-200">C:</strong> 47 IGCSE Units</span>
              <span><strong className="text-slate-200">M:</strong> Constellation Map</span>
              <span><strong className="text-slate-200">F:</strong> District Quest</span>
            </div>

            {hasSavedProgress && (
              <div className="flex items-center gap-2">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:border-rose-400 hover:text-rose-200"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset Profile
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        resetProgress();
                        setConfirmReset(false);
                      }}
                      className="cursor-pointer rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-rose-400"
                    >
                      Confirm Reset (0 XP)
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer rounded-lg border border-white/15 bg-slate-800 px-2 py-1 text-[11px] text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
