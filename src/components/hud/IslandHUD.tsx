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
  const openCodex = useGameStore((s) => s.openCodex);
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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Bar: Left Scientist Rank + Right Global Tools */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        {/* Scientist Rank & Mastery Telemetry */}
        <div
          aria-label="Learner Progress Summary"
          className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur-md sm:px-4 sm:py-3"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cyan-500/20 font-mono text-xs font-bold text-cyan-300 sm:h-7 sm:w-7">
              L{rank.level}
            </span>
            <div>
              <div className="text-xs font-bold text-white">{rank.title}</div>
              <div data-testid="hud-xp-readout" className="font-mono text-[11px] text-cyan-300">
                {xp} / {rank.nextXp} XP
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-1.5 text-[11px] text-slate-300">
            <span>
              Districts: <strong className="text-emerald-400">{completedDistricts.length}/6</strong>
            </span>
            <span data-testid="hud-labs-readout">
              Labs: <strong className="text-cyan-300">{completedExperiments.length}/47</strong>
            </span>
            <span>
              Synapses: <strong className="text-violet-300">{discoveredLinks.length}/{SYNAPSE_LINKS.length}</strong>
            </span>
          </div>
        </div>

        {/* Top-Right Quick Actions & Solar Time Slider */}
        <nav
          aria-label="Primary Expedition Tools"
          className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2"
        >
          <button
            type="button"
            data-focus-id="hud-open-codex"
            onClick={() => openCodex('island', 'hud-open-codex')}
            aria-label="Open 47 IGCSE Units Curriculum Codex (Shortcut C)"
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-slate-950/90 px-3 py-2 text-xs font-bold text-slate-100 shadow-lg backdrop-blur transition hover:border-cyan-400"
          >
            <BookOpen className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            47 IGCSE Units [C]
          </button>

          <button
            type="button"
            data-focus-id="hud-open-constellation"
            onClick={() => openConstellation(undefined, 'island', 'hud-open-constellation')}
            aria-label="Open 3D Concept Constellation Map (Shortcut M)"
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-slate-950/90 px-3 py-2 text-xs font-bold text-cyan-300 shadow-lg backdrop-blur transition hover:bg-cyan-950/80"
          >
            <Network className="h-4 w-4" aria-hidden="true" />
            Constellation [M]
          </button>

          {/* Dynamic Island Solar Clock (Drives Ocean Shader & LDR Streetlamps live!) */}
          <div className="hidden items-center gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 text-xs backdrop-blur sm:flex">
            <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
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
            aria-label={
              cameraFirstPerson
                ? 'Switch to Third-Person Camera (Shortcut V)'
                : 'Switch to First-Person Camera (Shortcut V)'
            }
            title="Toggle First-Person / Third-Person Camera [V]"
            className="flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-slate-950/85 px-2.5 py-2 text-xs font-semibold text-slate-200 backdrop-blur hover:border-cyan-400"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {cameraFirstPerson ? '1st' : '3rd'}
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={soundMuted ? 'Unmute Audio' : 'Mute Audio'}
            aria-pressed={soundMuted}
            title="Toggle Audio"
            className="cursor-pointer rounded-xl border border-white/15 bg-slate-950/85 p-2 text-slate-200 backdrop-blur hover:border-cyan-400"
          >
            {soundMuted ? (
              <VolumeX className="h-4 w-4 text-rose-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>

      {/* Bottom Row: Fast-Travel District Bar + Tri-Lens Scanner Dock */}
      <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-3">
        {/* Fast-Travel District Compass */}
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-slate-950/85 p-2 backdrop-blur-md sm:p-2.5">
          <div className="mb-1 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3 w-3 text-cyan-400" aria-hidden="true" />
            Fast-Travel Districts
          </div>
          <div className="flex flex-wrap gap-1">
            {DISTRICT_QUESTS.map((q) => {
              const done = completedDistricts.includes(q.districtId);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => teleportTo(q.worldPosition, q.districtId)}
                  aria-label={`Teleport to ${q.districtId} district (${q.title})`}
                  className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold capitalize transition sm:px-2.5 ${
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
        <div className="pointer-events-auto flex flex-col items-start gap-2 sm:items-center">
          {nearbyQuest && (
            <button
              type="button"
              data-focus-id={`hud-quest-prompt-${nearbyQuest.districtId}`}
              onClick={() =>
                openDistrictQuest(
                  nearbyQuest.districtId,
                  nearbyQuest.id,
                  `hud-quest-prompt-${nearbyQuest.districtId}`
                )
              }
              className="glow-cyan flex cursor-pointer items-center gap-2 rounded-full border border-cyan-300 bg-slate-950/95 px-4 py-2 text-xs font-extrabold text-cyan-200 shadow-xl"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Press [F] or Click: Speak with {nearbyQuest.npcName} ({nearbyQuest.title})
              </span>
            </button>
          )}

          <div
            role="group"
            aria-label="Tri-Lens Field Scanner"
            className="flex flex-wrap items-center gap-1 rounded-2xl border border-white/15 bg-slate-950/85 p-1.5 shadow-xl backdrop-blur-md sm:gap-1.5 sm:p-2"
          >
            <span className="flex items-center gap-1 px-1.5 text-[11px] font-bold text-slate-400">
              <Scan className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Scanner:
            </span>
            {LENS_BUTTONS.map((lb) => {
              const active = scannerLens === lb.id;
              return (
                <button
                  key={lb.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScannerLens(lb.id)}
                  className={`cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold transition sm:px-2.5 sm:text-xs ${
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
