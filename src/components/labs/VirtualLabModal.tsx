import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  ArrowLeft,
  Beaker,
  BookOpen,
  CheckCircle2,
  Layers,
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
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { isWebGLAvailable } from '../../utils/webgl';
import { evaluatePracticalAttempt, getQuizEvidenceMeta } from '../../utils/assessment';
import { useDialogFocusTrap } from '../../hooks/useFocusManagement';
import { LAB_PARAMETER_SPECS } from './labParameterSpecs';
import { SchematicLabBench } from './SchematicLabBench';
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
  const dialogRef = useRef<HTMLDivElement>(null);

  const activeTopicId = useGameStore((s) => s.activeTopicId);
  const labEnteredFrom = useGameStore((s) => s.labEnteredFrom);
  const activeDistrictId = useGameStore((s) => s.activeDistrictId);
  const activeStageIndex = useGameStore((s) => s.activeStageIndex);
  const completedExperiments = useGameStore((s) => s.completedTopicExperiments);
  const masteredTopics = useGameStore((s) => s.masteredTopics);
  const pendingOperationKeys = useGameStore((s) => s.pendingOperationKeys);

  const setViewMode = useGameStore((s) => s.setViewMode);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const openConstellation = useGameStore((s) => s.openConstellation);
  const completeExperiment = useGameStore((s) => s.completeExperiment);
  const completeMasteryQuiz = useGameStore((s) => s.completeMasteryQuiz);
  const completeQuestStage = useGameStore((s) => s.completeQuestStage);
  const discoverSynapseLink = useGameStore((s) => s.discoverSynapseLink);

  const topic = TOPIC_MAP.get(activeTopicId) ?? TOPIC_MAP.get('B6')!;
  const specs = LAB_PARAMETER_SPECS[topic.labArchetype];
  const connectedLinks = LINKS_BY_TOPIC.get(topic.id) ?? [];
  const quizMeta = useMemo(
    () => getQuizEvidenceMeta(topic.id, topic.masteryQuestions),
    [topic.id, topic.masteryQuestions]
  );

  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGLAvailable());
  const [prefer2dBench, setPrefer2dBench] = useState<boolean>(false);
  const [mobileOrbitUnlocked, setMobileOrbitUnlocked] = useState<boolean>(false);

  const [params, setParams] = useState<Record<string, number>>(() => ({ ...topic.labPreset }));
  const [selectedObsIdx, setSelectedObsIdx] = useState<number | null>(null);
  const [attemptFeedback, setAttemptFeedback] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'experiment' | 'objectives' | 'synapse' | 'quiz'>('experiment');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  // Reset lab sliders & observation state when switching topics
  useEffect(() => {
    setParams({ ...topic.labPreset });
    setSelectedObsIdx(null);
    setAttemptFeedback(null);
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

  // Single unified practical assessment across mission display, telemetry, lab reward, and quest gate
  const evaluation = useMemo(
    () =>
      evaluatePracticalAttempt({
        topic,
        goal,
        params,
        selectedObservationIndex: selectedObsIdx,
      }),
    [topic, goal, params, selectedObsIdx]
  );

  const { isComplete: isGoalMet, telemetry } = evaluation;
  const expDone = completedExperiments.includes(topic.id);
  const expPending = pendingOperationKeys.includes(`synapse-veridian-op:exp:${topic.id}`);
  const quizDone = masteredTopics.includes(topic.id);

  const handleBack = () => {
    if (labEnteredFrom === 'quest') {
      setViewMode('quest-dialog');
    } else if (labEnteredFrom === 'constellation') {
      setViewMode('constellation');
    } else if (labEnteredFrom === 'codex') {
      setViewMode('syllabus-codex');
    } else if (labEnteredFrom === 'title') {
      setViewMode('title');
    } else {
      setViewMode('island');
    }
  };

  useDialogFocusTrap(dialogRef, handleBack);

  const handleResetApparatus = () => {
    soundEngine.playClick();
    setParams({ ...topic.labPreset });
    setSelectedObsIdx(null);
    setAttemptFeedback('Apparatus reset to unverified preview state.');
  };

  const handleVerifyExperiment = () => {
    if (!evaluation.isComplete) {
      soundEngine.playError();
      setAttemptFeedback(
        evaluation.unmetReasons[0] ?? 'Complete all apparatus and observation requirements first.'
      );
      return;
    }
    const newlyAwarded = completeExperiment(topic.id);
    if (currentQuestStage) {
      completeQuestStage(currentQuestStage.id, activeStageIndex + 1);
    }
    const stillPending = useGameStore.getState().hasUnsavedChanges;
    setAttemptFeedback(
      !newlyAwarded
        ? 'Practical record already verified—no duplicate XP awarded.'
        : stillPending
        ? 'Practical verified in memory (+75 XP), pending save to browser storage—use Retry Save when storage is available.'
        : 'Verified practical record saved (+75 XP).'
    );
  };

  const handleCheckQuiz = () => {
    const allCorrect = topic.masteryQuestions.every(
      (q) => selectedAnswers[q.id] === q.correctIndex
    );
    if (allCorrect) {
      completeMasteryQuiz(topic.id);
      setQuizFeedback(quizMeta.successFeedback);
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
      : 'bg-violet-500/20 text-violet-300 border-violet-300/40';

  const use2dStage = !webglOk || prefer2dBench;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="virtual-lab-title"
      className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-xl"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-slate-900/90 px-4 py-2.5 sm:px-5 sm:py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            aria-label={labEnteredFrom === 'quest' ? 'Back to Quest Briefing' : 'Return from Virtual Lab'}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {labEnteredFrom === 'quest' ? 'Back to Quest Briefing' : 'Return'}
          </button>
          <span className={`rounded-md border px-2 py-0.5 text-xs font-bold uppercase ${disciplineBadge}`}>
            {topic.code}
          </span>
          <div>
            <h2 id="virtual-lab-title" className="font-display text-sm font-bold text-white sm:text-lg">
              {topic.title}
            </h2>
            <p className="text-[11px] text-slate-400 sm:text-xs">{topic.labTitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {expDone && expPending ? (
            <span
              data-testid="lab-pending-badge"
              className="flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200"
            >
              Save Pending (75 XP in memory)
            </span>
          ) : expDone ? (
            <span
              data-testid="lab-verified-badge"
              className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Lab Verified
            </span>
          ) : (
            <span
              data-testid="lab-preview-badge"
              className="rounded-full border border-white/15 bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-300"
            >
              Unverified Apparatus
            </span>
          )}

          {quizDone && (
            <span
              data-testid="quiz-verified-badge"
              className="flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-1 text-xs font-semibold text-cyan-300"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> {quizMeta.verifiedBadge}
            </span>
          )}

          {webglOk && (
            <button
              type="button"
              onClick={() => setPrefer2dBench((v) => !v)}
              aria-pressed={prefer2dBench}
              className="flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
            >
              <Layers className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              {prefer2dBench ? '3D Stage' : '2D Bench'}
            </button>
          )}

          <button
            type="button"
            data-focus-id="lab-open-constellation"
            onClick={() => openConstellation(topic.id, 'lab', 'lab-open-constellation')}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
          >
            <Network className="h-4 w-4" aria-hidden="true" />
            View in Constellation [M]
          </button>
        </div>
      </header>

      {/* Main Split Workbench: Scroll-safe on mobile (390 × 844), split 12-col on desktop */}
      <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y lg:grid lg:grid-cols-12 lg:overflow-hidden">
        {/* Left 7 Cols: Live 3D / 2D Stage & Telemetry */}
        <div className="relative flex flex-col border-b border-white/10 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 lg:col-span-7 lg:border-b-0 lg:border-r">
          {/* Everyday Real-Life Grounding Ribbon */}
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/70 px-4 py-2 text-xs">
            <div>
              <span className="font-bold text-cyan-300">
                Real-Life Context ({topic.realLifeScenario.location}):{' '}
              </span>
              <span className="text-slate-300">{topic.realLifeScenario.everydayHook}</span>
            </div>
          </div>

          {/* 3D Interactive Viewport OR Non-WebGL 2D Schematic Bench */}
          <div className="relative h-56 sm:h-64 lg:h-auto lg:min-h-[290px] lg:flex-1">
            {use2dStage ? (
              <SchematicLabBench
                topic={topic}
                params={params}
                telemetry={telemetry}
                webglFallbackReason={!webglOk}
              />
            ) : (
              <WebGLErrorBoundary
                fallback={
                  <SchematicLabBench
                    topic={topic}
                    params={params}
                    telemetry={telemetry}
                    webglFallbackReason
                  />
                }
                onError={() => setWebglOk(false)}
              >
                {/* On narrow touch screens (<1024px), keep vertical touch-scroll unlocked unless 3D Orbit is toggled */}
                <div
                  className={`h-full w-full ${
                    mobileOrbitUnlocked ? '' : 'pointer-events-none lg:pointer-events-auto'
                  }`}
                >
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
                </div>

                <div className="pointer-events-none absolute bottom-2.5 left-3 hidden rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur lg:block">
                  Drag to Orbit 360° • Scroll to Zoom • Adjust Apparatus Sliders →
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOrbitUnlocked((v) => !v)}
                  aria-pressed={mobileOrbitUnlocked}
                  className="absolute bottom-2.5 right-3 cursor-pointer rounded-lg border border-white/15 bg-slate-950/85 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 backdrop-blur lg:hidden"
                >
                  {mobileOrbitUnlocked ? 'Lock 3D (Scroll Page)' : 'Unlock 3D Touch Orbit'}
                </button>
              </WebGLErrorBoundary>
            )}
          </div>

          {/* Live Scientific Telemetry Bar */}
          <div
            aria-label="Live Apparatus Telemetry"
            className="grid grid-cols-2 gap-2 border-t border-white/10 bg-slate-900/90 p-3 sm:grid-cols-4"
          >
            {telemetry.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-white/10 bg-slate-950/80 px-3 py-2"
              >
                <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  {item.label}
                </div>
                <div
                  data-testid={`telemetry-${item.label}`}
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

        {/* Right 5 Cols: Tabbed Workbench */}
        <div className="flex flex-col bg-slate-900/60 lg:col-span-5 lg:overflow-hidden">
          {/* Sub-Navigation Tabs (Visible labels on both mobile 390px and desktop) */}
          <div
            role="tablist"
            aria-label="Virtual Lab Sections"
            className="grid grid-cols-4 border-b border-white/10 bg-slate-950/60 text-[11px] font-semibold sm:text-xs"
          >
            {[
              { id: 'experiment', label: 'Hands-On Lab', icon: Beaker },
              { id: 'objectives', label: 'Syllabus', icon: BookOpen },
              { id: 'synapse', label: `Synapses (${connectedLinks.length})`, icon: Network },
              { id: 'quiz', label: quizMeta.tabLabel, icon: Target },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab(t.id as typeof activeTab);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-1 border-b-2 px-1 py-2.5 transition sm:flex-row sm:gap-1.5 sm:py-3 ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-300'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4 p-4 sm:p-5 lg:flex-1 lg:overflow-y-auto">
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

                {/* Interactive Apparatus Parameter Sliders (Placed above submit for natural keyboard/touch order) */}
                <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/75 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Apparatus Controls
                    </span>
                    <button
                      type="button"
                      onClick={handleResetApparatus}
                      className="flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset Apparatus
                    </button>
                  </div>

                  {specs.map((sp, idx) => {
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
                          data-focus-id={idx === 0 ? 'lab-first-control' : undefined}
                          type="range"
                          min={sp.min}
                          max={sp.max}
                          step={sp.step}
                          value={val}
                          onChange={(e) => {
                            soundEngine.playExperimentAction('pulse');
                            setAttemptFeedback(null);
                            setParams((prev) => ({
                              ...prev,
                              [sp.key]: Number(e.target.value),
                            }));
                          }}
                          className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Experiment Protocol, Observation Check & Verification Action */}
                <div
                  className={`rounded-xl border p-4 transition ${
                    isGoalMet
                      ? 'border-emerald-400/60 bg-emerald-950/40'
                      : 'border-cyan-500/30 bg-slate-950/70'
                  }`}
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Hands-On Experiment Protocol
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{goal.description}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    <strong className="text-slate-300">Lab Hint:</strong> {goal.hint}
                  </p>

                  {/* Prediction-and-Observation Check (e.g. C3 Stoichiometry) */}
                  {goal.observationPrompt && (
                    <fieldset className="mt-3 space-y-1.5 rounded-lg border border-white/10 bg-slate-900/90 p-3">
                      <legend className="px-1 text-[11px] font-bold text-amber-300">
                        Record Practical Observation
                      </legend>
                      <p className="text-xs leading-relaxed text-slate-200">
                        {goal.observationPrompt.prompt}
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {goal.observationPrompt.options.map((opt, oIdx) => {
                          const selected = selectedObsIdx === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => {
                                soundEngine.playClick();
                                setAttemptFeedback(null);
                                setSelectedObsIdx(oIdx);
                              }}
                              className={`w-full cursor-pointer rounded-lg border p-2 text-left text-xs transition ${
                                selected
                                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                                  : 'border-white/10 bg-slate-950/80 text-slate-300 hover:border-white/25'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  )}

                  {isGoalMet && (
                    <div
                      role="status"
                      className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-500/15 p-2.5 text-xs text-emerald-200"
                    >
                      <strong>Scientific Observation: </strong>
                      {goal.successObservation}
                    </div>
                  )}

                  {attemptFeedback && (
                    <div
                      role="status"
                      className={`mt-2.5 rounded-lg border p-2.5 text-xs ${
                        isGoalMet
                          ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-200'
                          : 'border-rose-400/40 bg-rose-950/60 text-rose-200'
                      }`}
                    >
                      {attemptFeedback}
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="verify-experiment-btn"
                    onClick={handleVerifyExperiment}
                    className={`mt-3 w-full cursor-pointer rounded-lg py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      isGoalMet
                        ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {currentQuestStage && isGoalMet
                      ? 'Record Telemetry & Complete Quest Stage →'
                      : expDone && isGoalMet
                      ? 'Practical Record Verified (75 XP Earned)'
                      : isGoalMet
                      ? 'Log Verified Experiment (+75 XP)'
                      : 'Verify Practical Setup (+75 XP when target met)'}
                  </button>

                  {currentQuestStage && expDone && (
                    <button
                      type="button"
                      onClick={() => setViewMode('quest-dialog')}
                      className="mt-2 w-full cursor-pointer rounded-lg border border-cyan-400/50 bg-cyan-500/20 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                    >
                      Return to {activeQuest?.npcName} Briefing →
                    </button>
                  )}
                </div>

                {/* Key Equations */}
                {topic.keyEquations.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-slate-950/75 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Governing IGCSE Formulae &amp; Principles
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
                  Click any Synapse Bridge below to discover the link (+60 XP) and jump straight into its paired Lab!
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
                      <div className="mt-2 flex items-center justify-between gap-2">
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
                            className="shrink-0 cursor-pointer rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-500/35"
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
                <div className="rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-[11px] text-slate-300">
                  <strong className="text-cyan-300">Assessment Scope:</strong>{' '}
                  {topic.masteryQuestions.length === 1
                    ? `1 ${topic.masteryQuestions[0].tier} scenario question (establishes ${topic.masteryQuestions[0].tier} reasoning for this scenario; pair with the hands-on practical lab above).`
                    : `${topic.masteryQuestions.length} scenario questions spanning Core and Supplement tiers.`}
                </div>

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
                            aria-pressed={chosen}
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
                  <div
                    role="status"
                    className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 p-3 text-xs font-semibold text-cyan-200"
                  >
                    {quizFeedback}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCheckQuiz}
                  className="w-full cursor-pointer rounded-lg bg-cyan-500 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400"
                >
                  {quizMeta.buttonLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
