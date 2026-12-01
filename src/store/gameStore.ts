import { create } from 'zustand';
import type { DistrictId, GameViewMode, ScannerLens } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { TOPIC_MAP } from '../data/curriculum/synapseGraph';
import {
  evaluatePracticalAttempt,
  getQuizEvidenceMeta,
  type PracticalEvaluationResult,
} from '../utils/assessment';
import {
  applyOpRecordToData,
  commitDurableOperations,
  createEmptyDurableData,
  mergeDurableData,
  META_RESET_OP_KEY,
  opKeyForReward,
  PREF_SOUND_OP_KEY,
  readDurableFromStorage,
  REWARD_XP,
  SAVE_STORAGE_KEY,
  serializeDurableEnvelope,
  type DurableOpRecord,
  type DurableProgressData,
  type StorageLike,
  type StorageWriteError,
} from './persistence';

export interface ToastNotification {
  id: string;
  title: string;
  subtitle: string;
  category: 'xp' | 'synapse' | 'quest' | 'mastery' | 'warning';
}

export interface HeldTransactionBarrier {
  capturedRollupRaw: string | null;
  capturedAt: number;
  queuedKeys: string[];
}

export interface GameState {
  viewMode: GameViewMode;
  activeDistrictId: DistrictId | null;
  activeQuestId: string | null;
  activeStageIndex: number;
  activeTopicId: string;
  labEnteredFrom: 'quest' | 'constellation' | 'codex' | 'island' | 'title';
  constellationEnteredFrom: 'island' | 'lab' | 'codex' | 'title';
  codexEnteredFrom: 'island' | 'title';
  codexSearch: string;
  codexDisciplineTab: 'all' | 'biology' | 'chemistry' | 'physics';
  returnFocusTargets: Partial<Record<GameViewMode, string>>;
  pendingFocusId: string | null;

  scannerLens: ScannerLens;
  timeOfDay: number;
  nearbyDistrictId: DistrictId | null;
  nearbyHotspotId: string | null;
  teleportTarget: [number, number, number] | null;
  cameraFirstPerson: boolean;

  // Durable learner progress & preferences
  xp: number;
  completedTopicExperiments: string[];
  masteredTopics: string[];
  completedQuestStages: string[];
  completedDistrictQuests: DistrictId[];
  discoveredSynapseLinks: string[];
  soundMuted: boolean;
  rewardLedger: Record<string, number>;
  soundMutedUpdatedAt: number;
  resetEpoch: number;

  // Storage health, pending operations & QA transaction barrier
  hasUnsavedChanges: boolean;
  pendingOperationKeys: string[];
  storageError: StorageWriteError | null;
  debugHoldWrites: boolean;
  debugSimulateStorageFailure: boolean;
  heldBarrier: HeldTransactionBarrier | null;

  // Ephemeral UI feedback
  toasts: ToastNotification[];

  // Navigation & World Actions
  startGame: (launcherFocusId?: string) => void;
  setViewMode: (mode: GameViewMode, restoreFocus?: boolean) => void;
  openCodex: (source: 'island' | 'title', launcherFocusId?: string) => void;
  closeCodex: () => void;
  setCodexSearch: (search: string) => void;
  setCodexDisciplineTab: (tab: 'all' | 'biology' | 'chemistry' | 'physics') => void;
  openDistrictQuest: (districtId: DistrictId, questId: string, launcherFocusId?: string) => void;
  openTopicLab: (
    topicId: string,
    source: 'quest' | 'constellation' | 'codex' | 'island' | 'title',
    stageIdx?: number,
    launcherFocusId?: string
  ) => void;
  openConstellation: (
    focusTopicId?: string,
    source?: 'island' | 'lab' | 'codex' | 'title',
    launcherFocusId?: string
  ) => void;
  closeConstellation: () => void;
  clearPendingFocus: () => void;

  setScannerLens: (lens: ScannerLens) => void;
  setTimeOfDay: (hour: number) => void;
  setNearbyDistrict: (districtId: DistrictId | null) => void;
  setNearbyHotspot: (hotspotId: string | null) => void;
  teleportTo: (coords: [number, number, number], districtId?: DistrictId) => void;
  clearTeleport: () => void;
  toggleCameraFirstPerson: () => void;

  // Durable Scoring & Preference Mutations
  completeExperiment: (topicId: string) => boolean;
  verifyAndCompleteExperiment: (options: {
    topicId: string;
    params: Record<string, number>;
    selectedObservationIndex?: number | null;
  }) => { awarded: boolean; persisted: boolean; evaluation: PracticalEvaluationResult };
  completeMasteryQuiz: (topicId: string) => boolean;
  completeQuestStage: (stageId: string, nextStageIdx: number) => boolean;
  completeDistrictQuest: (districtId: DistrictId, xpBonus: number, unlockedSynapseIds: string[]) => boolean;
  discoverSynapseLink: (linkId: string, bridgeTitle?: string) => boolean;
  toggleMute: () => void;

  // Persistence Recovery & Observable Barrier Controls
  retrySave: () => boolean;
  exportSaveJson: () => string;
  syncFromStorage: () => void;
  setDebugHoldWrites: (hold: boolean) => void;
  releaseHeldWrites: () => boolean;
  setDebugSimulateStorageFailure: (fail: boolean) => void;

  pushToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetProgress: () => void;
}

export const playerTransformRef = {
  position: [0, 2.2, 18] as [number, number, number],
  rotationY: Math.PI,
  speed: 0,
};

export function getScientistRank(xp: number): { title: string; nextXp: number; level: number } {
  if (xp < 300) return { title: 'Junior Field Cadet', nextXp: 300, level: 1 };
  if (xp < 800) return { title: 'Island Lab Investigator', nextXp: 800, level: 2 };
  if (xp < 1600) return { title: 'Cross-Systems Analyst', nextXp: 1600, level: 3 };
  if (xp < 2800) return { title: 'Synapse Fellow (Extended)', nextXp: 2800, level: 4 };
  if (xp < 4200) return { title: 'Principal IGCSE Architect', nextXp: 4200, level: 5 };
  return { title: 'Chief Veridian Laureate', nextXp: 6000, level: 6 };
}

function extractDurableSlice(s: GameState): DurableProgressData {
  return {
    xp: s.xp,
    completedTopicExperiments: s.completedTopicExperiments,
    masteredTopics: s.masteredTopics,
    completedQuestStages: s.completedQuestStages,
    completedDistrictQuests: s.completedDistrictQuests,
    discoveredSynapseLinks: s.discoveredSynapseLinks,
    soundMuted: s.soundMuted,
    rewardLedger: s.rewardLedger,
    soundMutedUpdatedAt: s.soundMutedUpdatedAt,
    resetEpoch: s.resetEpoch,
    schemaVersion: 2,
  };
}

function resolveDefaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export interface CreateGameStoreOptions {
  storage?: StorageLike | null;
  attachWindowListeners?: boolean;
}

export function createGameStore(options?: CreateGameStoreOptions) {
  const pendingOps = new Map<string, DurableOpRecord>();

  const getRawStorage = (): StorageLike | null => {
    if (options && 'storage' in options) {
      return options.storage ?? null;
    }
    return resolveDefaultStorage();
  };

  let initialDurable = createEmptyDurableData(0);
  let initialStorageError: StorageWriteError | null = null;

  try {
    const loaded = readDurableFromStorage(getRawStorage());
    if (loaded) {
      initialDurable = loaded;
      soundEngine.setMuted(loaded.soundMuted);
    }
  } catch (err) {
    initialStorageError = {
      message:
        'Saved progress could not be read from browser storage. Changes in this tab are kept in memory until storage is available.',
      detail: err instanceof Error ? err.message : String(err),
      failedCount: 1,
      pendingCount: 0,
      lastFailedAt: Date.now(),
    };
  }

  const store = create<GameState>()((set, get) => {
    const getEffectiveStorage = (): StorageLike | null => {
      const base = getRawStorage();
      if (!base) return null;
      if (get().debugSimulateStorageFailure) {
        return {
          getItem: (k: string) => base.getItem(k),
          setItem: () => {
            throw new Error('SimulatedError: storage writes blocked for verification');
          },
        };
      }
      return base;
    };

    const enqueueAndFlush = (opKey: string, opRecord: DurableOpRecord): boolean => {
      const currentState = get();

      // On reset, discard superseded reward ops from earlier epochs while keeping sound preference ops
      if (opRecord.type === 'meta-reset') {
        for (const [k, existing] of Array.from(pendingOps.entries())) {
          if (existing.type === 'reward' && existing.epoch < opRecord.epoch) {
            pendingOps.delete(k);
          }
        }
      }

      pendingOps.set(opKey, opRecord);
      const optimisticSlice = applyOpRecordToData(extractDurableSlice(currentState), opRecord);
      soundEngine.setMuted(optimisticSlice.soundMuted);

      // Observable QA transaction barrier mode: capture old storage value now and hold write until released
      if (currentState.debugHoldWrites) {
        const rawStore = getEffectiveStorage();
        let capturedRaw: string | null = null;
        try {
          capturedRaw =
            currentState.heldBarrier !== null
              ? currentState.heldBarrier.capturedRollupRaw
              : rawStore?.getItem(SAVE_STORAGE_KEY) ?? null;
        } catch {
          capturedRaw = null;
        }
        set({
          ...optimisticSlice,
          hasUnsavedChanges: true,
          pendingOperationKeys: Array.from(pendingOps.keys()),
          heldBarrier: {
            capturedRollupRaw: capturedRaw,
            capturedAt: currentState.heldBarrier?.capturedAt ?? Date.now(),
            queuedKeys: Array.from(pendingOps.keys()),
          },
        });
        return false;
      }

      const result = commitDurableOperations(
        getEffectiveStorage(),
        pendingOps,
        optimisticSlice
      );

      pendingOps.clear();
      for (const [k, v] of result.remainingPending.entries()) {
        pendingOps.set(k, v);
      }

      soundEngine.setMuted(result.data.soundMuted);

      if (result.persisted) {
        set({
          ...result.data,
          hasUnsavedChanges: false,
          pendingOperationKeys: [],
          storageError: null,
          heldBarrier: null,
        });
        return true;
      }

      set((prev) => ({
        ...result.data,
        hasUnsavedChanges: true,
        pendingOperationKeys: Array.from(pendingOps.keys()),
        storageError: {
          message:
            'Failed to save progress to browser storage. Your pending XP and lab completions are held in memory—free storage or re-enable access and click Retry Save.',
          detail: result.errorDetail ?? 'Storage write error',
          failedCount: (prev.storageError?.failedCount ?? 0) + 1,
          pendingCount: pendingOps.size,
          lastFailedAt: Date.now(),
        },
      }));
      return false;
    };

    return {
      viewMode: 'title',
      activeDistrictId: null,
      activeQuestId: null,
      activeStageIndex: 0,
      activeTopicId: 'B3',
      labEnteredFrom: 'island',
      constellationEnteredFrom: 'island',
      codexEnteredFrom: 'island',
      codexSearch: '',
      codexDisciplineTab: 'all',
      returnFocusTargets: {},
      pendingFocusId: null,

      scannerLens: 'off',
      timeOfDay: 10.5,
      nearbyDistrictId: null,
      nearbyHotspotId: null,
      teleportTarget: null,
      cameraFirstPerson: false,

      ...initialDurable,
      hasUnsavedChanges: false,
      pendingOperationKeys: [],
      storageError: initialStorageError,
      debugHoldWrites: false,
      debugSimulateStorageFailure: false,
      heldBarrier: null,
      toasts: [],

      startGame: (launcherFocusId) => {
        soundEngine.startAmbientOcean();
        soundEngine.playSuccessChord();
        set((s) => ({
          viewMode: 'island',
          returnFocusTargets: launcherFocusId
            ? { ...s.returnFocusTargets, title: launcherFocusId }
            : s.returnFocusTargets,
          pendingFocusId: 'hud-open-codex',
        }));
      },

      setViewMode: (mode, restoreFocus = true) => {
        soundEngine.playClick();
        set((s) => ({
          viewMode: mode,
          pendingFocusId: restoreFocus ? s.returnFocusTargets[mode] ?? null : null,
        }));
      },

      openCodex: (source, launcherFocusId) => {
        soundEngine.playClick();
        set((s) => ({
          codexEnteredFrom: source,
          viewMode: 'syllabus-codex',
          returnFocusTargets: launcherFocusId
            ? { ...s.returnFocusTargets, [source]: launcherFocusId }
            : s.returnFocusTargets,
          pendingFocusId: 'codex-search-input',
        }));
      },

      closeCodex: () => {
        soundEngine.playClick();
        set((s) => {
          const targetMode: GameViewMode = s.codexEnteredFrom === 'title' ? 'title' : 'island';
          return {
            viewMode: targetMode,
            pendingFocusId: s.returnFocusTargets[targetMode] ?? 'hud-open-codex',
          };
        });
      },

      setCodexSearch: (search) => set({ codexSearch: search }),
      setCodexDisciplineTab: (tab) => set({ codexDisciplineTab: tab }),

      openDistrictQuest: (districtId, questId, launcherFocusId) => {
        soundEngine.playClick();
        set((s) => ({
          activeDistrictId: districtId,
          activeQuestId: questId,
          viewMode: 'quest-dialog',
          returnFocusTargets: launcherFocusId
            ? { ...s.returnFocusTargets, island: launcherFocusId }
            : s.returnFocusTargets,
          pendingFocusId: 'quest-close-btn',
        }));
      },

      openTopicLab: (topicId, source, stageIdx, launcherFocusId) => {
        soundEngine.playClick();
        const returnMode: GameViewMode =
          source === 'codex'
            ? 'syllabus-codex'
            : source === 'quest'
            ? 'quest-dialog'
            : source === 'constellation'
            ? 'constellation'
            : source === 'title'
            ? 'title'
            : 'island';

        set((s) => ({
          activeTopicId: topicId,
          labEnteredFrom: source,
          activeStageIndex: stageIdx !== undefined ? stageIdx : s.activeStageIndex,
          viewMode: 'lab',
          returnFocusTargets: launcherFocusId
            ? { ...s.returnFocusTargets, [returnMode]: launcherFocusId }
            : s.returnFocusTargets,
          pendingFocusId: 'lab-first-control',
        }));
      },

      openConstellation: (focusTopicId, source, launcherFocusId) => {
        soundEngine.playScannerToggle();
        set((s) => {
          const inferredSource: 'island' | 'lab' | 'codex' | 'title' =
            source ??
            (s.viewMode === 'lab'
              ? 'lab'
              : s.viewMode === 'syllabus-codex'
              ? 'codex'
              : s.viewMode === 'title'
              ? 'title'
              : 'island');
          const returnMode: GameViewMode =
            inferredSource === 'codex' ? 'syllabus-codex' : inferredSource;
          return {
            activeTopicId: focusTopicId ?? s.activeTopicId,
            constellationEnteredFrom: inferredSource,
            viewMode: 'constellation',
            returnFocusTargets: launcherFocusId
              ? { ...s.returnFocusTargets, [returnMode]: launcherFocusId }
              : s.returnFocusTargets,
            pendingFocusId: 'constellation-unit-select',
          };
        });
      },

      closeConstellation: () => {
        soundEngine.playClick();
        set((s) => {
          const targetMode: GameViewMode =
            s.constellationEnteredFrom === 'codex'
              ? 'syllabus-codex'
              : s.constellationEnteredFrom;
          const fallbackFocus =
            targetMode === 'lab'
              ? 'lab-open-constellation'
              : targetMode === 'syllabus-codex'
              ? `codex-constellation-${s.activeTopicId}`
              : targetMode === 'title'
              ? 'title-open-constellation'
              : 'hud-open-constellation';
          return {
            viewMode: targetMode,
            pendingFocusId: s.returnFocusTargets[targetMode] ?? fallbackFocus,
          };
        });
      },

      clearPendingFocus: () => set({ pendingFocusId: null }),

      setScannerLens: (lens) => {
        soundEngine.playScannerToggle();
        set({ scannerLens: lens });
      },

      setTimeOfDay: (hour) => set({ timeOfDay: ((hour % 24) + 24) % 24 }),

      setNearbyDistrict: (districtId) => {
        if (get().nearbyDistrictId !== districtId) {
          set({ nearbyDistrictId: districtId });
        }
      },

      setNearbyHotspot: (hotspotId) => {
        if (get().nearbyHotspotId !== hotspotId) {
          set({ nearbyHotspotId: hotspotId });
        }
      },

      teleportTo: (coords, districtId) => {
        soundEngine.playScannerToggle();
        set({
          teleportTarget: coords,
          activeDistrictId: districtId ?? get().activeDistrictId,
          viewMode: 'island',
        });
      },

      clearTeleport: () => set({ teleportTarget: null }),

      toggleCameraFirstPerson: () => {
        soundEngine.playClick();
        set((s) => ({ cameraFirstPerson: !s.cameraFirstPerson }));
      },

      completeExperiment: (topicId) => {
        const state = get();
        const rewardId = `exp:${topicId}`;
        if (
          state.completedTopicExperiments.includes(topicId) ||
          state.rewardLedger[rewardId] !== undefined
        ) {
          return false;
        }
        soundEngine.playSuccessChord();
        const persisted = enqueueAndFlush(opKeyForReward(rewardId), {
          type: 'reward',
          rewardId,
          kind: 'exp',
          targetId: topicId,
          xp: REWARD_XP.experiment,
          epoch: state.resetEpoch,
          committedAt: Date.now(),
        });
        get().pushToast(
          persisted
            ? {
                title: `Practical Experiment Verified (${topicId})`,
                subtitle: `+${REWARD_XP.experiment} XP • Hands-on lab objective recorded!`,
                category: 'xp',
              }
            : {
                title: `Practical Verified — Save Pending (${topicId})`,
                subtitle: `+${REWARD_XP.experiment} XP held in memory • Retry Save when storage is ready.`,
                category: 'warning',
              }
        );
        return true;
      },

      verifyAndCompleteExperiment: ({ topicId, params, selectedObservationIndex = null }) => {
        const topic = TOPIC_MAP.get(topicId);
        if (!topic) {
          soundEngine.playError();
          return {
            awarded: false,
            persisted: false,
            evaluation: {
              apparatusMet: false,
              readoutMet: false,
              manipulationMet: false,
              observationMet: false,
              isComplete: false,
              unmetReasons: ['Unknown curriculum topic.'],
              telemetry: [],
            },
          };
        }
        const evaluation = evaluatePracticalAttempt({
          topic,
          params,
          selectedObservationIndex,
        });
        if (!evaluation.isComplete) {
          soundEngine.playError();
          return { awarded: false, persisted: false, evaluation };
        }
        const awarded = get().completeExperiment(topicId);
        const persisted = !get().hasUnsavedChanges;
        return { awarded, persisted, evaluation };
      },

      completeMasteryQuiz: (topicId) => {
        const state = get();
        const rewardId = `quiz:${topicId}`;
        if (state.masteredTopics.includes(topicId) || state.rewardLedger[rewardId] !== undefined) {
          return false;
        }
        soundEngine.playSuccessChord();
        const topic = TOPIC_MAP.get(topicId);
        const meta = topic
          ? getQuizEvidenceMeta(topicId, topic.masteryQuestions)
          : {
              toastTitle: `Scenario Check Passed (${topicId})`,
              toastSubtitle: `+${REWARD_XP.quiz} XP • Scenario check recorded.`,
            };

        const persisted = enqueueAndFlush(opKeyForReward(rewardId), {
          type: 'reward',
          rewardId,
          kind: 'quiz',
          targetId: topicId,
          xp: REWARD_XP.quiz,
          epoch: state.resetEpoch,
          committedAt: Date.now(),
        });

        get().pushToast(
          persisted
            ? {
                title: meta.toastTitle,
                subtitle: meta.toastSubtitle,
                category: 'mastery',
              }
            : {
                title: `${meta.toastTitle} (Save Pending)`,
                subtitle: `+${REWARD_XP.quiz} XP held in memory • Retry Save when storage is ready.`,
                category: 'warning',
              }
        );
        return true;
      },

      completeQuestStage: (stageId, nextStageIdx) => {
        const state = get();
        const rewardId = `stage:${stageId}`;
        const already =
          state.completedQuestStages.includes(stageId) ||
          state.rewardLedger[rewardId] !== undefined;
        soundEngine.playSuccessChord();

        set({ activeStageIndex: nextStageIdx });
        if (already) return false;

        const persisted = enqueueAndFlush(opKeyForReward(rewardId), {
          type: 'reward',
          rewardId,
          kind: 'stage',
          targetId: stageId,
          xp: REWARD_XP.questStage,
          epoch: state.resetEpoch,
          committedAt: Date.now(),
        });

        get().pushToast(
          persisted
            ? {
                title: 'Quest Stage Stabilized!',
                subtitle: `+${REWARD_XP.questStage} XP • Cross-discipline telemetry fed to next stage.`,
                category: 'quest',
              }
            : {
                title: 'Quest Stage Stabilized (Save Pending)',
                subtitle: `+${REWARD_XP.questStage} XP held in memory • Retry Save when storage is ready.`,
                category: 'warning',
              }
        );
        return true;
      },

      completeDistrictQuest: (districtId, xpBonus, unlockedSynapseIds) => {
        const state = get();
        const rewardId = `district:${districtId}`;
        const already =
          state.completedDistrictQuests.includes(districtId) ||
          state.rewardLedger[rewardId] !== undefined;
        soundEngine.playSynapseLink();

        if (already) return false;

        const persisted = enqueueAndFlush(opKeyForReward(rewardId), {
          type: 'reward',
          rewardId,
          kind: 'district',
          targetId: districtId,
          xp: xpBonus,
          epoch: state.resetEpoch,
          extraSynapseIds: unlockedSynapseIds,
          committedAt: Date.now(),
        });

        get().pushToast(
          persisted
            ? {
                title: `District Restored: ${districtId.toUpperCase()}!`,
                subtitle: `+${xpBonus} XP • Synapse Cascade woven across Bio, Chem & Physics!`,
                category: 'synapse',
              }
            : {
                title: `District Restored (Save Pending): ${districtId.toUpperCase()}`,
                subtitle: `+${xpBonus} XP held in memory • Retry Save when storage is ready.`,
                category: 'warning',
              }
        );
        return true;
      },

      discoverSynapseLink: (linkId, bridgeTitle) => {
        const state = get();
        const rewardId = `synapse:${linkId}`;
        if (
          state.discoveredSynapseLinks.includes(linkId) ||
          state.rewardLedger[rewardId] !== undefined
        ) {
          return false;
        }
        soundEngine.playSynapseLink();
        const persisted = enqueueAndFlush(opKeyForReward(rewardId), {
          type: 'reward',
          rewardId,
          kind: 'synapse',
          targetId: linkId,
          xp: REWARD_XP.synapseLink,
          epoch: state.resetEpoch,
          committedAt: Date.now(),
        });
        get().pushToast(
          persisted
            ? {
                title: 'Synapse Link Discovered!',
                subtitle: `${bridgeTitle ?? linkId} (+${REWARD_XP.synapseLink} XP)`,
                category: 'synapse',
              }
            : {
                title: 'Synapse Link Discovered (Save Pending)',
                subtitle: `${bridgeTitle ?? linkId} (+${REWARD_XP.synapseLink} XP held in memory)`,
                category: 'warning',
              }
        );
        return true;
      },

      toggleMute: () => {
        const state = get();
        const nextMuted = !state.soundMuted;
        const updatedAt = Math.max(Date.now(), state.soundMutedUpdatedAt + 1);
        enqueueAndFlush(PREF_SOUND_OP_KEY, {
          type: 'pref-sound',
          soundMuted: nextMuted,
          updatedAt,
        });
      },

      retrySave: () => {
        const state = get();
        const result = commitDurableOperations(
          getEffectiveStorage(),
          pendingOps,
          extractDurableSlice(state),
          state.heldBarrier?.capturedRollupRaw
        );

        pendingOps.clear();
        for (const [k, v] of result.remainingPending.entries()) {
          pendingOps.set(k, v);
        }

        soundEngine.setMuted(result.data.soundMuted);

        if (result.persisted) {
          const hadPending = state.hasUnsavedChanges || state.storageError !== null;
          set({
            ...result.data,
            hasUnsavedChanges: false,
            pendingOperationKeys: [],
            storageError: null,
            heldBarrier: null,
            debugHoldWrites: false,
          });
          if (hadPending) {
            get().pushToast({
              title: 'Progress Saved to Browser Storage',
              subtitle: 'All pending XP, lab completions, and preferences are now persisted.',
              category: 'xp',
            });
          }
          return true;
        }

        set((prev) => ({
          ...result.data,
          hasUnsavedChanges: true,
          pendingOperationKeys: Array.from(pendingOps.keys()),
          storageError: {
            message:
              'Failed to save progress to browser storage. Your pending XP and lab completions remain safely in memory.',
            detail: result.errorDetail ?? 'Storage write error',
            failedCount: (prev.storageError?.failedCount ?? 0) + 1,
            pendingCount: pendingOps.size,
            lastFailedAt: Date.now(),
          },
        }));
        return false;
      },

      exportSaveJson: () => {
        return serializeDurableEnvelope(extractDurableSlice(get()));
      },

      syncFromStorage: () => {
        try {
          const disk = readDurableFromStorage(getRawStorage());
          if (!disk) return;
          let merged = mergeDurableData(disk, extractDurableSlice(get()));
          for (const op of pendingOps.values()) {
            merged = applyOpRecordToData(merged, op);
          }
          soundEngine.setMuted(merged.soundMuted);
          set({ ...merged });
        } catch {
          // Ignore transient cross-tab read error; local state remains intact
        }
      },

      setDebugHoldWrites: (hold) => {
        set({ debugHoldWrites: hold });
      },

      releaseHeldWrites: () => {
        set({ debugHoldWrites: false });
        return get().retrySave();
      },

      setDebugSimulateStorageFailure: (fail) => {
        set({ debugSimulateStorageFailure: fail });
      },

      pushToast: (toast) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
        setTimeout(() => {
          get().dismissToast(id);
        }, 4600);
      },

      dismissToast: (id) => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      },

      resetProgress: () => {
        const state = get();
        let diskEpoch = 0;
        try {
          diskEpoch = readDurableFromStorage(getRawStorage())?.resetEpoch ?? 0;
        } catch {
          diskEpoch = 0;
        }
        const nextEpoch = Math.max(state.resetEpoch, diskEpoch) + 1;
        set({ activeStageIndex: 0 });
        enqueueAndFlush(META_RESET_OP_KEY, {
          type: 'meta-reset',
          epoch: nextEpoch,
          updatedAt: Date.now(),
        });
      },
    };
  });

  const shouldAttach =
    options?.attachWindowListeners ??
    (typeof window !== 'undefined' && (!options || !('storage' in options)));

  if (shouldAttach && typeof window !== 'undefined') {
    window.addEventListener('storage', (e: StorageEvent) => {
      if (
        !e.key ||
        e.key === SAVE_STORAGE_KEY ||
        e.key.startsWith('synapse-veridian-op:')
      ) {
        // Do not auto-sync over an active debug transaction barrier hold before release
        if (store.getState().heldBarrier) return;
        store.getState().syncFromStorage();
      }
    });
  }

  return store;
}

export const useGameStore = createGameStore();
