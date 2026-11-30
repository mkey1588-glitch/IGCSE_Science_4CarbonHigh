import React from 'react';
import { Atom, BookOpen, Compass, FlaskConical, Network, Play, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export const TitleScreen: React.FC = () => {
  const startGame = useGameStore((s) => s.startGame);
  const openConstellation = useGameStore((s) => s.openConstellation);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const xp = useGameStore((s) => s.xp);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950/85 p-6 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-3xl border border-white/15 bg-slate-950/85 p-8 shadow-2xl backdrop-blur-xl sm:p-10">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
          <Sparkles className="h-4 w-4" />
          <span>Cambridge IGCSE Science RPG • 0610 Biology • 0620 Chemistry • 0625 Physics</span>
        </div>

        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          SYNAPSE
          <span className="block bg-gradient-to-r from-cyan-300 via-emerald-300 to-violet-400 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
            Chronicles of Veridian Bay
          </span>
        </h1>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Step onto a living 3D coastal island where Biology, Chemistry, and Physics are one interconnected reality.
          Investigate real-world crises across six districts, manipulate hands-on 3D virtual lab apparatus, and weave
          causal Synapse Chains spanning every Core &amp; Supplement IGCSE learning objective.
        </p>

        {/* Feature Pillars */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-950/25 p-4">
            <Compass className="h-5 w-5 text-emerald-400" />
            <div className="mt-2 text-sm font-bold text-white">6 Living Real-World Districts</div>
            <p className="mt-1 text-xs text-slate-300">
              Harbour desalination, artisan sourdough bakery, coastal clinic, hydroponic farm, microgrid &amp; observatory.
            </p>
          </div>
          <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/25 p-4">
            <FlaskConical className="h-5 w-5 text-cyan-400" />
            <div className="mt-2 text-sm font-bold text-white">47 Units &amp; 12 3D Virtual Labs</div>
            <p className="mt-1 text-xs text-slate-300">
              Titrate burettes, trigger total internal reflection, test sacrificial anodes, and watch enzymes denature in 3D.
            </p>
          </div>
          <div className="rounded-2xl border border-violet-400/25 bg-violet-950/25 p-4">
            <Atom className="h-5 w-5 text-violet-400" />
            <div className="mt-2 text-sm font-bold text-white">Cross-Science Synapse Weaver</div>
            <p className="mt-1 text-xs text-slate-300">
              Connect thermal physics, reaction kinetics, and cellular physiology in our 3D Concept Constellation.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={startGame}
            className="glow-cyan flex cursor-pointer items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-slate-950 transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            {xp > 0 ? `Continue Expedition (${completedDistricts.length}/6 Districts)` : 'Enter Veridian Bay (3D World)'}
          </button>

          <button
            type="button"
            onClick={() => openConstellation('B3')}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Network className="h-4 w-4" />
            3D Concept Constellation
          </button>

          <button
            type="button"
            onClick={() => setViewMode('syllabus-codex')}
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-slate-800/90 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-white/35"
          >
            <BookOpen className="h-4 w-4" />
            All 47 IGCSE Units &amp; Labs
          </button>
        </div>

        {/* Controls Footer */}
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/10 pt-4 text-[11px] text-slate-400">
          <span><strong className="text-slate-200">WASD / Arrows:</strong> Move</span>
          <span><strong className="text-slate-200">Drag / Q-E:</strong> Orbit Camera</span>
          <span><strong className="text-slate-200">Shift / Space:</strong> Sprint &amp; Jump</span>
          <span><strong className="text-slate-200">1-4 Keys:</strong> Tri-Lens Field Scanner</span>
          <span><strong className="text-slate-200">Tab:</strong> 3D Constellation</span>
          <span><strong className="text-slate-200">Click District / F:</strong> Start Quest</span>
        </div>
      </div>
    </div>
  );
};
