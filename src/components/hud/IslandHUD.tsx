import React from 'react';
import {
  BookOpen,
  Eye,
  MapPin,
  Network,
  Scan,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DISTRICT_QUESTS } from '../../data/quests/districtQuests';
import { SYNAPSE_LINKS } from '../../data/curriculum/synapseGraph';
import { getScientistRank, useGameStore } from '../../store/gameStore';
import type { ScannerLens } from '../../types/game';

const LENS_BUTTONS: { id: ScannerLens; keyHint: string; label: string; color: string }[] = [
  { id: 'off', keyHint: '0', label: 'Naked Eye', color: 'bg-slate-700 text-slate-200' },
  { id: 'biology', keyHint: '1', label: 'Bio-Lens', color: 'bg-emerald-500 text-slate-950' },
  { id: 'chemistry', keyHint: '2', label: 'Chem-Lens', color: 'bg-amber-400 text-slate-950' },
  { id: 'physics', keyHint: '3', label: 'Phys-Lens', color: 'bg-violet-400 text-slate-950' },
  { id: 'synapse', keyHint: '4', label: 'Synapse Arcs', color: 'bg-cyan-400 text-slate-950' },
];

export const IslandHUD: React.FC = () => {
  const xp = useGameStore((s) => s.xp);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);
  const completedExperiments = useGameStore((s) => s.completedTopicExperiments);
  const discoveredLinks = useGameStore((s) => s.discoveredSynapseLinks);
  const scannerLens = useGameStore((s) => s.scannerLens);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const nearbyDistrictId = useGameStore((s) => s.nearbyDistrictId);
  const cameraFirstPerson = useGameStore((s) => s.cameraFirstPerson);
  const soundMuted = useGameStore((s) => s.soundMuted);

  const openConstellation = useGameStore((s) => s.openConstellation);
  const setViewMode = useGameStore((s) => s.setViewMode);
  const setScannerLens = useGameStore((s) => s.setScannerLens);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const teleportTo = useGameStore((s) => s.teleportTo);
  const openDistrictQuest = useGameStore((s) => s.openDistrictQuest);
  const toggleCameraFirstPerson = useGameStore((s) => s.toggleCameraFirstPerson);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const rank = getScientistRank(xp);
  const nearbyQuest = nearbyDistrictId
    ? DISTRICT_QUESTS.find((q) => q.districtId === nearbyDistrictId)
    : undefined;

  const formattedClock = `${String(Math.floor(timeOfDay)).padStart(2, '0')}:${String(
    Math.round((timeOfDay % 1) * 60) % 60
  ).padStart(2, '0')}`;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4">
      {/* Top Bar: Left Scientist Rank + Right Global Tools */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Scientist Rank & Mastery Telemetry */}
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 font-mono text-xs font-bold text-cyan-300">
              L{rank.level}
            </span>
            <div>
              <div className="text-xs font-bold text-white">{rank.title}</div>
              <div className="font-mono text-[11px] text-cyan-300">
                {xp} / {rank.nextXp} XP
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3 border-t border-white/10 pt-2 text-[11px] text-slate-300">
            <span>
              Districts: <strong className="text-emerald-400">{completedDistricts.length}/6</strong>
            </span>
            <span>
              3D Labs: <strong className="text-cyan-300">{completedExperiments.length}/47</strong>
            </span>
            <span>
              Synapses: <strong className="text-violet-300">{discoveredLinks.length}/{SYNAPSE_LINKS.length}</strong>
            </span>
          </div>
        </div>

        {/* Top-Right Quick Actions & Solar Time Slider */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openConstellation()}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-cyan-300 shadow-lg backdrop-blur transition hover:bg-cyan-950/80"
          >
            <Network className="h-4 w-4" />
            Constellation [Tab]
          </button>

          <button
            type="button"
            onClick={() => setViewMode('syllabus-codex')}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-slate-200 shadow-lg backdrop-blur transition hover:border-cyan-400"
          >
            <BookOpen className="h-4 w-4 text-emerald-400" />
            47 IGCSE Units [C]
          </button>

          {/* Dynamic Island Solar Clock (Drives Ocean Shader & LDR Streetlamps live!) */}
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 text-xs backdrop-blur">
            <Sun className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono text-[11px] text-slate-200">{formattedClock}</span>
            <input
              type="range"
              aria-label="Island Time of Day"
              min={0}
              max={23.9}
              step={0.25}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(Number(e.target.value))}
              className="h-1.5 w-20 cursor-pointer appearance-none rounded-lg bg-slate-700 accent-amber-400"
            />
          </div>

          <button
            type="button"
            onClick={toggleCameraFirstPerson}
            className="flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur hover:border-cyan-400"
            title="Toggle First-Person / Third-Person Camera [V]"
          >
            <Eye className="h-4 w-4" />
            {cameraFirstPerson ? '1st' : '3rd'}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="cursor-pointer rounded-xl border border-white/15 bg-slate-950/85 p-2 text-slate-200 backdrop-blur hover:border-cyan-400"
            title="Toggle Audio"
          >
            {soundMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
          </button>
        </div>
      </div>

      {/* Bottom Row: Fast-Travel District Bar + Tri-Lens Scanner Dock */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Fast-Travel District Compass */}
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/80 p-2.5 backdrop-blur-md">
          <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3 w-3 text-cyan-400" />
            Fast-Travel Districts (Click to Teleport)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DISTRICT_QUESTS.map((q) => {
              const done = completedDistricts.includes(q.districtId);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => teleportTo(q.worldPosition, q.districtId)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                    done
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/10 bg-slate-900/90 text-slate-200 hover:border-cyan-400'
                  }`}
                >
                  {done ? '✓ ' : ''}
                  {q.districtId}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Contextual NPC Interaction Prompt + Tri-Lens Field Scanner */}
        <div className="pointer-events-auto flex flex-col items-center gap-2">
          {nearbyQuest && (
            <button
              type="button"
              onClick={() => openDistrictQuest(nearbyQuest.districtId, nearbyQuest.id)}
              className="glow-cyan flex cursor-pointer items-center gap-2 rounded-full border border-cyan-300 bg-slate-950/95 px-5 py-2 text-xs font-extrabold text-cyan-200 shadow-xl"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              Press [F] or Click: Speak with {nearbyQuest.npcName} ({nearbyQuest.title})
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/85 p-2 shadow-xl backdrop-blur-md">
            <span className="flex items-center gap-1 px-2 text-[11px] font-bold text-slate-400">
              <Scan className="h-3.5 w-3.5 text-cyan-400" />
              Scanner:
            </span>
            {LENS_BUTTONS.map((lb) => {
              const active = scannerLens === lb.id;
              return (
                <button
                  key={lb.id}
                  type="button"
                  onClick={() => setScannerLens(lb.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    active ? lb.color : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  [{lb.keyHint}] {lb.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
