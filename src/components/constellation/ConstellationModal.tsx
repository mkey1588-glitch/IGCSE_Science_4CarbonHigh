import React, { Suspense, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, Line, OrbitControls, Stars } from '@react-three/drei';
import { FlaskConical, Search, Sparkles, X } from 'lucide-react';
import { ALL_TOPICS, LINKS_BY_TOPIC, SYNAPSE_LINKS, TOPIC_MAP } from '../../data/curriculum/synapseGraph';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import type { Discipline } from '../../types/game';

const DISC_COLOR: Record<Discipline, string> = {
  biology: '#10b981',
  chemistry: '#f59e0b',
  physics: '#8b5cf6',
};

export const ConstellationModal: React.FC = () => {
  const activeTopicId = useGameStore((s) => s.activeTopicId);
  const discoveredLinks = useGameStore((s) => s.discoveredSynapseLinks);
  const completedExperiments = useGameStore((s) => s.completedTopicExperiments);
  const masteredTopics = useGameStore((s) => s.masteredTopics);

  const setViewMode = useGameStore((s) => s.setViewMode);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const discoverSynapseLink = useGameStore((s) => s.discoverSynapseLink);

  const [selectedId, setSelectedId] = useState<string>(activeTopicId || 'B3');
  const [filterDisc, setFilterDisc] = useState<'all' | Discipline>('all');
  const [query, setQuery] = useState('');

  const selectedTopic = TOPIC_MAP.get(selectedId) ?? ALL_TOPICS[0];
  const relatedLinks = LINKS_BY_TOPIC.get(selectedTopic.id) ?? [];

  const filteredIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    return new Set(
      ALL_TOPICS.filter((t) => {
        if (filterDisc !== 'all' && t.discipline !== filterDisc) return false;
        if (!q) return true;
        return (
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q)
        );
      }).map((t) => t.id)
    );
  }, [filterDisc, query]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/90 px-5 py-3 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">
              THE SYNAPSE NEXUS — 3D IGCSE Concept Constellation
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            All 47 Biology (Emerald), Chemistry (Amber), and Physics (Violet) units linked by real-world causal bridges
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Discipline Filter Pills */}
          {(['all', 'biology', 'chemistry', 'physics'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setFilterDisc(d);
              }}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                filterDisc === d
                  ? 'bg-cyan-500 text-slate-950'
                  : 'border border-white/15 bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              {d === 'all' ? 'All (47)' : d}
            </button>
          ))}

          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter unit (e.g. Osmosis, P11)..."
              className="w-48 rounded-lg border border-white/15 bg-slate-950 py-1 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setViewMode('island')}
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-4 w-4" /> Close [Esc]
          </button>
        </div>
      </header>

      {/* Main 3D Star-Map + Inspector Drawer */}
      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        <div className="relative min-h-[340px] lg:col-span-8">
          <Canvas camera={{ position: [0, 3, 34], fov: 50 }} dpr={[1, 1.75]}>
            <color attach="background" args={['#030712']} />
            <ambientLight intensity={0.7} />
            <pointLight position={[0, 10, 15]} intensity={1.4} />
            <Suspense fallback={null}>
              <Stars radius={95} depth={45} count={2800} factor={3.5} saturation={0.5} fade />

              {/* Synapse Filament Bridges */}
              {SYNAPSE_LINKS.map((link) => {
                const fromT = TOPIC_MAP.get(link.fromTopicId);
                const toT = TOPIC_MAP.get(link.toTopicId);
                if (!fromT || !toT) return null;
                const touchesSelected =
                  link.fromTopicId === selectedTopic.id || link.toTopicId === selectedTopic.id;
                const isDiscovered = discoveredLinks.includes(link.id);

                return (
                  <Line
                    key={link.id}
                    points={[fromT.constellationPos, toT.constellationPos]}
                    color={touchesSelected ? '#22d3ee' : isDiscovered ? '#38bdf8' : '#334155'}
                    lineWidth={touchesSelected ? 3.2 : isDiscovered ? 1.6 : 0.8}
                    transparent
                    opacity={touchesSelected ? 0.95 : isDiscovered ? 0.55 : 0.25}
                  />
                );
              })}

              {/* 47 Syllabus Concept Star Nodes */}
              {ALL_TOPICS.map((tp) => {
                const visible = filteredIds.has(tp.id);
                const isSel = tp.id === selectedTopic.id;
                const isDone =
                  completedExperiments.includes(tp.id) || masteredTopics.includes(tp.id);
                const baseColor = DISC_COLOR[tp.discipline];

                return (
                  <group
                    key={tp.id}
                    position={tp.constellationPos}
                    visible={visible}
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playClick();
                      setSelectedId(tp.id);
                    }}
                  >
                    <mesh scale={isSel ? 1.65 : 1.0}>
                      <sphereGeometry args={[0.52, 18, 18]} />
                      <meshStandardMaterial
                        color={isSel ? '#ffffff' : baseColor}
                        emissive={baseColor}
                        emissiveIntensity={isSel ? 2.2 : isDone ? 1.3 : 0.65}
                      />
                    </mesh>
                    <Html position={[0, 0.85, 0]} center zIndexRange={[5, 0]}>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedId(tp.id);
                        }}
                        className={`cursor-pointer select-none whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                          isSel
                            ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-400/50'
                            : 'bg-slate-900/85 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        {tp.id} {isDone ? '★' : ''}
                      </button>
                    </Html>
                  </group>
                );
              })}
            </Suspense>
            <OrbitControls enablePan enableZoom minDistance={12} maxDistance={58} autoRotate autoRotateSpeed={0.35} />
          </Canvas>

          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2 text-xs backdrop-blur">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Biology (0610)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Chemistry (0620)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Physics (0625)
            </span>
            <span className="text-slate-400">• Click any Star Node to inspect & launch its 3D Lab</span>
          </div>
        </div>

        {/* Right Inspector Column */}
        <aside className="flex flex-col justify-between overflow-y-auto border-t border-white/10 bg-slate-900/90 p-5 lg:col-span-4 lg:border-l lg:border-t-0">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                  {selectedTopic.code}
                </span>
                <span className="text-xs capitalize text-slate-400">
                  District: {selectedTopic.districtId}
                </span>
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-white">{selectedTopic.title}</h3>
              <p className="mt-1 text-xs text-slate-400">{selectedTopic.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={() => openTopicLab(selectedTopic.id, 'constellation')}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
            >
              <FlaskConical className="h-4 w-4" />
              Launch 3D Animation & Virtual Lab
            </button>

            <div className="rounded-xl border border-white/10 bg-slate-950/80 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Everyday Real-World Grounding
              </div>
              <div className="mt-0.5 text-xs font-semibold text-white">
                {selectedTopic.realLifeScenario.location}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {selectedTopic.realLifeScenario.everydayHook}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Connected Cross-Discipline Synapses ({relatedLinks.length})
              </div>
              {relatedLinks.map((lk) => {
                const partnerId = lk.fromTopicId === selectedTopic.id ? lk.toTopicId : lk.fromTopicId;
                const partner = TOPIC_MAP.get(partnerId);
                return (
                  <div
                    key={lk.id}
                    className="rounded-xl border border-white/10 bg-slate-950/75 p-3 transition hover:border-cyan-400/60"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                      <span>
                        {lk.fromTopicId} ⟷ {lk.toTopicId}
                      </span>
                      {partner && (
                        <button
                          type="button"
                          onClick={() => {
                            discoverSynapseLink(lk.id, lk.bridgeTitle);
                            setSelectedId(partner.id);
                          }}
                          className="cursor-pointer underline hover:text-white"
                        >
                          Focus {partner.id} →
                        </button>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-white">{lk.bridgeTitle}</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{lk.mechanism}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
