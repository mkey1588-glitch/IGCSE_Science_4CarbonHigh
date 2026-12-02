import React, { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { BookOpen, Compass, FlaskConical, MonitorOff } from 'lucide-react';
import { IslandTerrainMesh, OceanAndSky } from './OceanAndSky';
import { DistrictBuildings } from './DistrictBuildings';
import { PlayerController } from './PlayerController';
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { isWebGLAvailable } from '../../utils/webgl';
import { DISTRICT_QUESTS } from '../../data/quests/districtQuests';
import { useGameStore } from '../../store/gameStore';

export const IslandCanvas: React.FC = () => {
  const [webglSupported, setWebglSupported] = useState<boolean>(() => isWebGLAvailable());
  const viewMode = useGameStore((s) => s.viewMode);
  const openCodex = useGameStore((s) => s.openCodex);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const openDistrictQuest = useGameStore((s) => s.openDistrictQuest);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);

  const fallbackHub = (
    <div
      data-testid="non-webgl-island-fallback"
      className="fixed inset-0 z-0 flex flex-col justify-center overflow-y-auto bg-gradient-to-b from-slate-950 via-cyan-950/25 to-slate-950 p-4 sm:p-8"
    >
      {viewMode === 'island' && (
        <div className="mx-auto my-20 w-full max-w-4xl rounded-2xl border border-cyan-400/35 bg-slate-900/95 p-5 text-slate-100 shadow-2xl backdrop-blur-md sm:p-6">
          <div className="flex items-start gap-3">
            <MonitorOff className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Veridian Bay — Classroom 2D Expedition Mode (WebGL Unavailable)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                3D WebGL graphics could not be initialized on this browser or device. Full IGCSE
                practical labs (including B6 Plant Nutrition and C3 Stoichiometry), live telemetry
                readouts, district quests, and durable progress saving remain ready below.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              data-focus-id="fallback-open-codex"
              onClick={() => openCodex('island', 'fallback-open-codex')}
              className="flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-300"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Browse All 47 IGCSE Units (Codex)
            </button>
            <button
              type="button"
              data-focus-id="fallback-open-b6"
              onClick={() => openTopicLab('B6', 'island', undefined, 'fallback-open-b6')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Run B6 Plant Nutrition Lab
            </button>
            <button
              type="button"
              data-focus-id="fallback-open-c3"
              onClick={() => openTopicLab('C3', 'island', undefined, 'fallback-open-c3')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Run C3 Stoichiometry Lab
            </button>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Compass className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              6 Veridian Bay District Quests
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {DISTRICT_QUESTS.map((q) => {
                const done = completedDistricts.includes(q.districtId);
                const focusId = `fallback-quest-${q.districtId}`;
                return (
                  <button
                    key={q.id}
                    type="button"
                    data-focus-id={focusId}
                    onClick={() => openDistrictQuest(q.districtId, q.id, focusId)}
                    className="cursor-pointer rounded-xl border border-white/15 bg-slate-950/80 p-3 text-left transition hover:border-cyan-400"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase text-cyan-300">
                      <span>{q.districtId}</span>
                      <span>{done ? '✓ Restored' : 'Active Crisis'}</span>
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-white">{q.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{q.npcName}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (!webglSupported) {
    return fallbackHub;
  }

  return (
    <WebGLErrorBoundary
      fallback={fallbackHub}
      onError={() => setWebglSupported(false)}
    >
      <div className="fixed inset-0 z-0 h-screen w-screen">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ fov: 52, near: 0.2, far: 300, position: [0, 8, 28] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <OceanAndSky />
            <IslandTerrainMesh />
            <DistrictBuildings />
            <PlayerController />
            <EffectComposer multisampling={0}>
              <Bloom
                intensity={0.45}
                luminanceThreshold={0.78}
                luminanceSmoothing={0.25}
                mipmapBlur
              />
            </EffectComposer>
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
