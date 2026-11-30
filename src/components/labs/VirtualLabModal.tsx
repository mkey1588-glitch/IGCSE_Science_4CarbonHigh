import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  ArrowLeft,
  Beaker,
  BookOpen,
  CheckCircle2,
  Network,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import { LINKS_BY_TOPIC, TOPIC_MAP } from '../../data/curriculum/synapseGraph';
import { DISTRICT_QUEST_MAP } from '../../data/quests/districtQuests';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import { MathFormula } from '../ui/MathFormula';
import { computeLiveTelemetry, LAB_PARAMETER_SPECS } from './labParameterSpecs';
import {
  CellOsmosisScene,
  EnzymeRespirationScene,
  GreenhouseEcoScene,
  HumanPhysiologyScene,
} from './BiologyLabScenes';
import {
  AtomicBondingScene,
  KineticStatesScene,
  ReactionKineticsScene,
  TitrationElectroScene,
} from './ChemistryLabScenes';
import {
  ElectromagnetismCircuitScene,
  MechanicsEnergyScene,
  NuclearSpaceScene,
  OpticsWaveScene,
} from './PhysicsLabScenes';
import type { LabArchetype } from '../../types/game';

function renderArchetypeScene(archetype: LabArchetype, params: Record<string, number>) {
  switch (archetype) {
    case 'cell-osmosis':
      return <CellOsmosisScene params={params} />;
    case 'enzyme-respiration':
      return <EnzymeRespirationScene params={params} />;
    case 'greenhouse-eco':
      return <GreenhouseEcoScene params={params} />;
    case 'human-physiology':
      return <HumanPhysiologyScene params={params} />;
    case 'kinetic-states':
      return <KineticStatesScene params={params} />;
    case 'atomic-bonding':
      return <AtomicBondingScene params={params} />;
    case 'reaction-kinetics':
      return <ReactionKineticsScene params={params} />;
    case 'titration-electro':
      return <TitrationElectroScene params={params} />;
    case 'mechanics-energy':
      return <MechanicsEnergyScene params={params} />;
    case 'optics-wave':
      return <OpticsWaveScene params={params} />;
    case 'electromagnetism-circuit':
      return <ElectromagnetismCircuitScene params={params} />;
    case 'nuclear-space':
      return <NuclearSpaceScene params={params} />;
  }
}

export const VirtualLabModal: React.FC = () => {
  const activeTopicId = useGameStore((s) => s.activeTopicId);
  const labEnteredFrom = useGameStore((s) => s.labEnteredFrom);
  const activeDistrictId = useGameStore((s) => s.activeDistrictId);
  const activeStageIndex = useGameStore((s) => s.activeStageIndex);
  const completedExperiments = useGameStore((s) => s.completedTopicExperiments);
  const masteredTopics = useGameStore((s) => s.masteredTopics);

  const setViewMode = useGameStore((s) => s.setViewMode);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const openConstellation = useGameStore((s) => s.openConstellation);
  const completeExperiment = useGameStore((s) => s.completeExperiment);
  const completeMasteryQuiz = useGameStore((s) => s.completeMasteryQuiz);
  const completeQuestStage = useGameStore((s) => s.completeQuestStage);
  const discoverSynapseLink = useGameStore((s) => s.discoverSynapseLink);

  const topic = TOPIC_MAP.get(activeTopicId) ?? TOPIC_MAP.get('B3')!;
  const specs = LAB_PARAMETER_SPECS[topic.labArchetype];
  const connectedLinks = LINKS_BY_TOPIC.get(topic.id) ?? [];

  const [params, setParams] = useState<Record<string, number>>(() => ({ ...topic.labPreset }));
  const [activeTab, setActiveTab] = useState<'experiment' | 'objectives' | 'synapse' | 'quiz'>('experiment');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  // Reset lab sliders to topic preset when switching topics
  useEffect(() => {
    setParams({ ...topic.labPreset });
    setSelectedAnswers({});
    setQuizFeedback(null);
  }, [topic]);

  // Active Quest Stage context (if player launched this lab from a District Quest)
  const activeQuest = activeDistrictId ? DISTRICT_QUEST_MAP.get(activeDistrictId) : undefined;
  const currentQuestStage =
    labEnteredFrom === 'quest' && activeQuest && activeStageIndex < activeQuest.stages.length
      ? activeQuest.stages[activeStageIndex]
      : undefined;

  const goal = currentQuestStage?.overrideGoal ?? topic.experimentGoal;

  const isGoalMet = useMemo(() => {
    const tc = goal.targetCheck;
    const v1 = params[tc.paramKey];
    if (v1 === undefined || v1 < tc.min || v1 > tc.max) return false;
    if (tc.secondaryKey !== undefined) {
      const v2 = params[tc.secondaryKey];
      if (
        v2 === undefined ||
        v2 < (tc.secondaryMin ?? -Infinity) ||
        v2 > (tc.secondaryMax ?? Infinity)
      ) {
        return false;
      }
    }
    return true;
  }, [params, goal]);

  const telemetry = useMemo(
    () => computeLiveTelemetry(topic.labArchetype, params),
    [topic.labArchetype, params]
  );

  const expDone = completedExperiments.includes(topic.id);
  const quizDone = masteredTopics.includes(topic.id);

  const handleVerifyExperiment = () => {
    if (!isGoalMet) {
      soundEngine.playError();
      return;
    }
    completeExperiment(topic.id);
    if (currentQuestStage) {
      completeQuestStage(currentQuestStage.id, activeStageIndex + 1);
    }
  };

  const handleBack = () => {
    if (labEnteredFrom === 'quest') {
      setViewMode('quest-dialog');
    } else if (labEnteredFrom === 'constellation') {
      setViewMode('constellation');
    } else if (labEnteredFrom === 'codex') {
      setViewMode('syllabus-codex');
    } else {
      setViewMode('island');
    }
  };

  const handleCheckQuiz = () => {
    const allCorrect = topic.masteryQuestions.every(
      (q) => selectedAnswers[q.id] === q.correctIndex
    );
    if (allCorrect) {
      completeMasteryQuiz(topic.id);
      setQuizFeedback('All answers correct! Core & Supplement mastery recorded.');
    } else {
      soundEngine.playError();
      setQuizFeedback('Review the scenario explanations below and adjust your selection.');
    }
  };

  const disciplineBadge =
    topic.discipline === 'biology'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
      : topic.discipline === 'chemistry'
      ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
      : 'bg-violet-500/20 text-violet-300 border-violet-400/40';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-xl">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/90 px-5 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {labEnteredFrom === 'quest' ? 'Back to Quest Briefing' : 'Return'}
          </button>
          <span className={`rounded-md border px-2.5 py-0.5 text-xs font-bold uppercase ${disciplineBadge}`}>
            {topic.code}
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-white sm:text-lg">{topic.title}</h2>
            <p className="text-xs text-slate-400">{topic.labTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {expDone && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Lab Verified
            </span>
          )}
          {quizDone && (
            <span className="flex items-center gap-1 rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" /> Unit Mastered
            </span>
          )}
          <button
            type="button"
            onClick={() => openConstellation(topic.id)}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Network className="h-4 w-4" />
            View in 3D Constellation
          </button>
        </div>
      </header>

      {/* Main Split Workbench: Left 3D Interactive Stage + Right Hands-On Controls & Curriculum */}
      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* Left 7 Cols: Live 3D Concept Animation & Telemetry */}
        <div className="relative flex flex-col border-b border-white/10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 lg:col-span-7 lg:border-b-0 lg:border-r">
          {/* Everyday Real-Life Grounding Ribbon */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/70 px-4 py-2 text-xs">
            <div>
              <span className="font-bold text-cyan-300">Real-Life Context ({topic.realLifeScenario.location}): </span>
              <span className="text-slate-300">{topic.realLifeScenario.everydayHook}</span>
            </div>
          </div>

          {/* 3D Interactive Viewport */}
          <div className="relative min-h-[290px] flex-1">
            <Canvas camera={{ position: [0, 0.7, 5.8], fov: 46 }} dpr={[1, 1.75]}>
              <color attach="background" args={['#060b19']} />
              <ambientLight intensity={0.65} />
              <directionalLight position={[5, 7, 5]} intensity={1.35} />
              <pointLight position={[-4, -2, 3]} intensity={0.55} color="#38bdf8" />
              <gridHelper args={[10, 16, '#1e293b', '#0f172a']} position={[0, -2.15, 0]} />
              <Suspense fallback={null}>
                {renderArchetypeScene(topic.labArchetype, params)}
              </Suspense>
              <OrbitControls enablePan={false} minDistance={3.2} maxDistance={9.5} />
            </Canvas>

            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur">
              Drag to Orbit 360° • Scroll to Zoom • Adjust Apparatus Sliders →
            </div>
          </div>

          {/* Live Scientific Telemetry Bar */}
          <div className="grid grid-cols-2 gap-2 border-t border-white/10 bg-slate-900/90 p-3 sm:grid-cols-4">
            {telemetry.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2"
              >
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {item.label}
                </div>
                <div
                  className={`mt-0.5 font-mono text-xs font-bold ${
                    item.status === 'optimal'
                      ? 'text-emerald-400'
                      : item.status === 'warning'
                      ? 'text-rose-400'
                      : 'text-cyan-300'
                  }`}
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Tabbed Workbench (Hands-On Experiment | IGCSE Objectives | Synapse Links | Mastery Check) */}
        <div className="flex flex-col overflow-hidden bg-slate-900/60 lg:col-span-5">
          {/* Sub-Navigation Tabs */}
          <div className="grid grid-cols-4 border-b border-white/10 bg-slate-950/60 text-xs font-semibold">
            {[
              { id: 'experiment', label: 'Hands-On Lab', icon: Beaker },
              { id: 'objectives', label: 'IGCSE Syllabus', icon: BookOpen },
              { id: 'synapse', label: `Synapses (${connectedLinks.length})`, icon: Network },
              { id: 'quiz', label: 'Mastery Check', icon: Target },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab(t.id as typeof activeTab);
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 border-b-2 py-3 transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {activeTab === 'experiment' && (
              <>
                {/* Active Quest Stage Callout if entered from Quest */}
                {currentQuestStage && (
                  <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Active District Quest • Stage {currentQuestStage.stageNumber} of 3
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">{currentQuestStage.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                      {currentQuestStage.narrativeBrief}
                    </p>
                  </div>
                )}

                {/* Experiment Target Card */}
                <div
                  className={`rounded-xl border p-4 transition ${
                    isGoalMet
                      ? 'border-emerald-400/60 bg-emerald-950/40'
                      : 'border-cyan-500/30 bg-slate-950/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      Hands-On Experiment Protocol
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setParams({ ...topic.labPreset });
                      }}
                      className="flex cursor-pointer items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset Apparatus
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{goal.description}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    <strong className="text-slate-300">Lab Hint:</strong> {goal.hint}
                  </p>

                  {isGoalMet && (
                    <div className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-500/15 p-2.5 text-xs text-emerald-200">
                      <strong>Scientific Observation: </strong>
                      {goal.successObservation}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleVerifyExperiment}
                    className={`mt-3 w-full cursor-pointer rounded-lg py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      isGoalMet
                        ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {currentQuestStage && isGoalMet
                      ? 'Record Telemetry & Complete Quest Stage →'
                      : isGoalMet
                      ? 'Log Verified Experiment (+75 XP)'
                      : 'Adjust Apparatus Sliders Below to Hit Target'}
                  </button>

                  {currentQuestStage && completedExperiments.includes(topic.id) && (
                    <button
                      type="button"
                      onClick={() => setViewMode('quest-dialog')}
                      className="mt-2 w-full cursor-pointer rounded-lg border border-cyan-400/50 bg-cyan-500/20 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                    >
                      Return to {activeQuest?.npcName} Briefing →
                    </button>
                  )}
                </div>

                {/* Interactive Apparatus Parameter Sliders */}
                <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/75 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Apparatus Controls
                  </div>
                  {specs.map((sp) => {
                    const val = params[sp.key] ?? sp.defaultValue;
                    return (
                      <div key={sp.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor={`param-${sp.key}`} className="font-medium text-slate-200">
                            {sp.label}
                          </label>
                          <span className="font-mono text-cyan-300">
                            {val} {sp.unit}
                          </span>
                        </div>
                        <input
                          id={`param-${sp.key}`}
                          type="range"
                          min={sp.min}
                          max={sp.max}
                          step={sp.step}
                          value={val}
                          onChange={(e) => {
                            soundEngine.playExperimentAction('pulse');
                            setParams((prev) => ({
                              ...prev,
                              [sp.key]: Number(e.target.value),
                            }));
                          }}
                          className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Key Equations */}
                {topic.keyEquations.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-slate-950/75 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Governing IGCSE Formulae & Principles
                    </div>
                    {topic.keyEquations.map((eq, i) => (
                      <div
                        key={i}
                        className="overflow-x-auto rounded-lg border border-white/5 bg-slate-900/90 p-2.5"
                      >
                        <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{eq.label}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">{eq.tier}</span>
                        </div>
                        <MathFormula latex={eq.latex} className="text-sm text-white" />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTab === 'objectives' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-slate-950/75 p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Practical Everyday Example
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {topic.realLifeScenario.practicalExample}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Required Cambridge IGCSE Learning Objectives
                  </div>
                  {topic.objectives.map((obj) => (
                    <div
                      key={obj.id}
                      className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-white">{obj.id}</span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            obj.tier === 'Supplement'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {obj.tier}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{obj.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'synapse' && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-slate-300">
                  Every scientific phenomenon in Veridian Bay connects across Biology, Chemistry, and Physics.
                  Click any Synapse Bridge below to discover the link (+60 XP) and jump straight into its paired 3D Lab!
                </p>
                {connectedLinks.map((link) => {
                  const otherId = link.fromTopicId === topic.id ? link.toTopicId : link.fromTopicId;
                  const otherTopic = TOPIC_MAP.get(otherId);
                  return (
                    <div
                      key={link.id}
                      className="rounded-xl border border-cyan-500/30 bg-slate-950/80 p-3.5 transition hover:border-cyan-400"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                        <span>
                          {link.fromTopicId} ⟷ {link.toTopicId}
                        </span>
                        <span className="uppercase text-slate-400">{link.districtId}</span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-white">{link.bridgeTitle}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{link.mechanism}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] text-emerald-300">
                          Ex: {link.realWorldExample}
                        </span>
                        {otherTopic && (
                          <button
                            type="button"
                            onClick={() => {
                              discoverSynapseLink(link.id, link.bridgeTitle);
                              openTopicLab(otherTopic.id, labEnteredFrom);
                            }}
                            className="cursor-pointer rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-500/35"
                          >
                            Jump to {otherTopic.id} →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'quiz' && (
              <div className="space-y-4">
                {topic.masteryQuestions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="space-y-2.5 rounded-xl border border-white/10 bg-slate-950/80 p-4"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-cyan-300">Scenario Question {qIdx + 1}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">{q.tier}</span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed text-white">{q.scenarioPrompt}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = selectedAnswers[q.id] === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSelectedAnswers((s) => ({ ...s, [q.id]: oIdx }));
                            }}
                            className={`w-full cursor-pointer rounded-lg border p-2.5 text-left text-xs transition ${
                              chosen
                                ? 'border-cyan-400 bg-cyan-500/20 text-white'
                                : 'border-white/10 bg-slate-900/80 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizFeedback && (
                      <div className="rounded-lg bg-slate-900 p-2.5 text-[11px] leading-relaxed text-slate-300">
                        <strong className="text-cyan-300">IGCSE Explanation: </strong>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {quizFeedback && (
                  <div className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 p-3 text-xs font-semibold text-cyan-200">
                    {quizFeedback}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCheckQuiz}
                  className="w-full cursor-pointer rounded-lg bg-cyan-500 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400"
                >
                  Verify IGCSE Unit Mastery (+100 XP)
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
