import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, FlaskConical, Sparkles, X, Zap } from 'lucide-react';
import { DISTRICT_QUEST_MAP } from '../../data/quests/districtQuests';
import { SYNAPSE_LINKS, TOPIC_MAP } from '../../data/curriculum/synapseGraph';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import { useDialogFocusTrap } from '../../hooks/useFocusManagement';

export const QuestDialogModal: React.FC = () => {
  const dialogRef = useRef<HTMLDivElement>(null);

  const activeDistrictId = useGameStore((s) => s.activeDistrictId);
  const completedStages = useGameStore((s) => s.completedQuestStages);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);

  const setViewMode = useGameStore((s) => s.setViewMode);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const completeDistrictQuest = useGameStore((s) => s.completeDistrictQuest);

  const handleClose = () => setViewMode('island');
  useDialogFocusTrap(dialogRef, handleClose);

  const quest = activeDistrictId ? DISTRICT_QUEST_MAP.get(activeDistrictId) : undefined;

  const [weaveChain, setWeaveChain] = useState<string[]>([]);
  const [weaveFeedback, setWeaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const candidateTopicIds = useMemo(() => {
    if (!quest) return [];
    const combined = [...quest.synapseChallenge.correctChain, ...quest.synapseChallenge.distractorTopicIds];
    return combined.slice().sort((a, b) => a.localeCompare(b));
  }, [quest]);

  if (!quest) return null;

  const allStagesDone = quest.stages.every((st) => completedStages.includes(st.id));
  const districtRestored = completedDistricts.includes(quest.districtId);

  const toggleWeaveNode = (topicId: string) => {
    soundEngine.playClick();
    setWeaveFeedback(null);
    setWeaveChain((prev) => {
      if (prev.includes(topicId)) return prev.filter((id) => id !== topicId);
      if (prev.length >= 3) return prev;
      return [...prev, topicId];
    });
  };

  const handleVerifySynapseWeave = () => {
    const target = quest.synapseChallenge.correctChain;
    const isExact =
      weaveChain.length === 3 &&
      weaveChain[0] === target[0] &&
      weaveChain[1] === target[1] &&
      weaveChain[2] === target[2];

    if (isExact) {
      const districtLinks = SYNAPSE_LINKS.filter((l) => l.districtId === quest.districtId).map((l) => l.id);
      completeDistrictQuest(quest.districtId, quest.xpReward, districtLinks);
      setWeaveFeedback({
        ok: true,
        text: quest.synapseChallenge.synthesisExplanation,
      });
    } else {
      soundEngine.playError();
      setWeaveFeedback({
        ok: false,
        text: 'Causal sequence mismatch! Trace the physical/chemical driver first, then the intermediate process, then the biological/systemic outcome.',
      });
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-dialog-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-md sm:p-4"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-slate-950/80 p-4 sm:p-5">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-extrabold text-slate-950 shadow-lg sm:h-12 sm:w-12 sm:text-lg"
              style={{ backgroundColor: quest.accentColor }}
              aria-hidden="true"
            >
              {quest.npcName
                .split(' ')
                .slice(-2)
                .map((n) => n[0])
                .join('')}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {quest.districtId} District Crisis
                </span>
                {districtRestored && (
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    ✓ District Restored
                  </span>
                )}
              </div>
              <h2 id="quest-dialog-title" className="font-display text-lg font-bold text-white sm:text-xl">
                {quest.title}
              </h2>
              <p className="text-xs text-slate-400">
                {quest.npcName} • {quest.npcRole}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-focus-id="quest-close-btn"
            aria-label="Close Quest Briefing"
            onClick={handleClose}
            className="cursor-pointer rounded-lg border border-white/10 bg-slate-800 p-2 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Quest Body */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5">
          {/* Everyday Crisis Banner */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Live Field Situation
            </div>
            <div className="mt-0.5 text-sm font-bold text-white">{quest.crisisHeadline}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{quest.summary}</p>
          </div>

          {/* 3 Cross-Discipline Hands-On Lab Stages */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Phase 1: Hands-On Cross-Science Lab Investigations (3 Stages)
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {quest.stages.map((st, idx) => {
                const isDone = completedStages.includes(st.id);
                const prevDone = idx === 0 || completedStages.includes(quest.stages[idx - 1].id);
                const stageBtnId = `quest-stage-btn-${st.id}`;
                const discColors =
                  st.discipline === 'biology'
                    ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-300'
                    : st.discipline === 'chemistry'
                    ? 'border-amber-400/40 bg-amber-950/30 text-amber-300'
                    : 'border-violet-400/40 bg-violet-950/30 text-violet-300';

                return (
                  <div
                    key={st.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                      isDone
                        ? 'border-emerald-400/50 bg-emerald-950/25'
                        : 'border-white/10 bg-slate-950/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${discColors}`}>
                          {st.discipline} • {st.topicId}
                        </span>
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-label="Stage Completed" />
                        ) : (
                          <span className="text-[11px] font-mono text-slate-400">Stage {st.stageNumber}</span>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-white">{st.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{st.narrativeBrief}</p>
                      {isDone && (
                        <p className="mt-2 rounded-lg bg-emerald-500/10 p-2 text-[11px] text-emerald-200">
                          {st.completionInsight}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      data-focus-id={stageBtnId}
                      onClick={() => openTopicLab(st.topicId, 'quest', idx, stageBtnId)}
                      className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                        isDone
                          ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                          : prevDone
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20 hover:bg-cyan-400'
                          : 'border border-white/15 bg-slate-800 text-slate-200 hover:border-cyan-400'
                      }`}
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      {isDone ? 'Revisit Virtual Lab' : 'Enter Virtual Lab'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Phase 2: Cross-Discipline Synapse Weaver Puzzle */}
          <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-slate-950 via-cyan-950/20 to-violet-950/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Phase 2: Synapse Weaver — Synthesize Cross-Science Interconnections
                </span>
              </div>
              <span className="text-xs font-semibold text-amber-300">Reward: +{quest.xpReward} XP</span>
            </div>

            <p className="mt-2 text-xs font-medium text-white">{quest.synapseChallenge.prompt}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{quest.synapseChallenge.realLifeContext}</p>

            {/* 3 Causal Chain Slots */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[0, 1, 2].map((slotIdx) => {
                const chosenId = weaveChain[slotIdx];
                const chosenTopic = chosenId ? TOPIC_MAP.get(chosenId) : undefined;
                return (
                  <React.Fragment key={slotIdx}>
                    <button
                      type="button"
                      aria-label={
                        chosenTopic
                          ? `Chain Step ${slotIdx + 1}: ${chosenTopic.id} ${chosenTopic.title} (click to remove)`
                          : `Chain Step ${slotIdx + 1}: Empty slot`
                      }
                      onClick={() => chosenId && toggleWeaveNode(chosenId)}
                      className={`min-h-[54px] min-w-[150px] flex-1 cursor-pointer rounded-xl border p-2.5 text-left transition ${
                        chosenTopic
                          ? 'border-cyan-400 bg-cyan-500/15 text-white'
                          : 'border-dashed border-white/20 bg-slate-900/60 text-slate-500'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase text-cyan-300">
                        Step {slotIdx + 1} {chosenTopic ? `• ${chosenTopic.id}` : '(Select Below)'}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-semibold">
                        {chosenTopic ? chosenTopic.title : 'Empty Synapse Node'}
                      </div>
                    </button>
                    {slotIdx < 2 && <ArrowRight className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Candidate Topic Chips */}
            <div className="mt-3 flex flex-wrap gap-2">
              {candidateTopicIds.map((tid) => {
                const tp = TOPIC_MAP.get(tid);
                if (!tp) return null;
                const selectedIdx = weaveChain.indexOf(tid);
                const isSelected = selectedIdx !== -1;
                return (
                  <button
                    key={tid}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleWeaveNode(tid)}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      isSelected
                        ? 'border-cyan-300 bg-cyan-500 font-bold text-slate-950'
                        : 'border-white/15 bg-slate-900/90 text-slate-200 hover:border-cyan-400/60'
                    }`}
                  >
                    {isSelected ? `[#${selectedIdx + 1}] ` : ''}
                    {tp.id}: {tp.title}
                  </button>
                );
              })}
            </div>

            {weaveFeedback && (
              <div
                role="status"
                className={`mt-3 rounded-lg border p-3 text-xs leading-relaxed ${
                  weaveFeedback.ok
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                    : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                }`}
              >
                {weaveFeedback.text}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400">
                {allStagesDone
                  ? 'All 3 lab stages verified! Weave the 3-node causal chain to restore the district.'
                  : 'Tip: Complete the 3 hands-on labs above first, then weave the causal chain.'}
              </span>
              <button
                type="button"
                onClick={handleVerifySynapseWeave}
                disabled={weaveChain.length < 3}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  weaveChain.length === 3
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110'
                    : 'cursor-not-allowed bg-slate-800 text-slate-500'
                }`}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Ignite Synapse Cascade
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
