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
  createEmptyDurableData,
  mergeDurableData,
  readDurableFromStorage,
  REWARD_XP,
  SAVE_STORAGE_KEY,
  serializeDurableEnvelope,
  sumRewardLedger,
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

export type OverlayReturnSource = 'title' | 'island' | 'codex' | 'lab' | 'quest';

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
  /** Maps destination return view -> data-focus-id of launching control */
  returnFocusTargets: Partial<Record<GameViewMode, string>>;
  pendingFocusId: string | null;

  scannerLens: ScannerLens;
  timeOfDay: number; // 0..24 hours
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

  // Storage health & recovery
  hasUnsavedChanges: boolean;
  storageError: StorageWriteError | null;

  // Ephemeral UI feedback
  toasts: ToastNotification[];

  // Actions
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

  completeExperiment: (topicId: string) => boolean;
  verifyAndCompleteExperiment: (options: {
    topicId: string;
    params: Record<string, number>;
    selectedObservationIndex?: number | null;
  }) => { awarded: boolean; evaluation: PracticalEvaluationResult };
  completeMasteryQuiz: (topicId: string) => boolean;
  completeQuestStage: (stageId: string, nextStageIdx: number) => boolean;
  completeDistrictQuest: (districtId: DistrictId, xpBonus: number, unlockedSynapseIds: string[]) => boolean;
  discoverSynapseLink: (linkId: string, bridgeTitle?: string) => boolean;
  toggleMute: () => void;

  retrySave: () => boolean;
  exportSaveJson: () => string;
  syncFromStorage: () => void;
  pushToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetProgress: () => void;
}

// Mutable 60fps ref shared between player controller, ocean/lighting, and minimap without React re-renders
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

/**
 * Factory creating a durable Zustand game store instance.
 * Exported so automated tests can instantiate two independent real store instances sharing storage.
 */
export function createGameStore(options?: CreateGameStoreOptions) {
  const getStorage = (): StorageLike | null => {
    if (options && 'storage' in options) {
      return options.storage ?? null;
    }
    return resolveDefaultStorage();
  };

  let initialDurable = createEmptyDurableData(0);
  let initialStorageError: StorageWriteError | null = null;

  try {
    const loaded = readDurableFromStorage(getStorage());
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
      lastFailedAt: Date.now(),
    };
  }

  const store = create<GameState>()((set, get) => {
    const commitDurable = (nextSlice: DurableProgressData): boolean => {
      const storage = getStorage();
      if (!storage) {
        set((prev) => ({
          ...nextSlice,
          hasUnsavedChanges: true,
          storageError: {
            message:
              'Browser storage is unavailable (private/kiosk restrictions). Keep this tab open and retry or export your backup JSON.',
            detail: 'localStorage unavailable',
            failedCount: (prev.storageError?.failedCount ?? 0) + 1,
            lastFailedAt: Date.now(),
          },
        }));
        return false;
      }

      try {
        const latestOnDisk = readDurableFromStorage(storage);
        const merged = latestOnDisk ? mergeDurableData(latestOnDisk, nextSlice) : nextSlice;
        storage.setItem(SAVE_STORAGE_KEY, serializeDurableEnvelope(merged));
        soundEngine.setMuted(merged.soundMuted);
        set({
          ...merged,
          hasUnsavedChanges: false,
          storageError: null,
        });
        return true;
      } catch (err) {
        soundEngine.setMuted(nextSlice.soundMuted);
        set((prev) => ({
          ...nextSlice,
          hasUnsavedChanges: true,
          storageError: {
            message:
              'Failed to save progress to browser storage. Your earned XP and lab completions are held safely in memory—free storage or re-enable access and click Retry Save.',
            detail: err instanceof Error ? err.message : String(err),
            failedCount: (prev.storageError?.failedCount ?? 0) + 1,
            lastFailedAt: Date.now(),
          },
        }));
        return false;
      }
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
      storageError: initialStorageError,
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
        const nextLedger = { ...state.rewardLedger, [rewardId]: REWARD_XP.experiment };
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(state),
          completedTopicExperiments: [...state.completedTopicExperiments, topicId],
          rewardLedger: nextLedger,
          xp: sumRewardLedger(nextLedger),
        };
        commitDurable(nextSlice);
        get().pushToast({
          title: `Practical Experiment Verified (${topicId})`,
          subtitle: `+${REWARD_XP.experiment} XP • Hands-on lab objective recorded!`,
          category: 'xp',
        });
        return true;
      },

      verifyAndCompleteExperiment: ({ topicId, params, selectedObservationIndex = null }) => {
        const topic = TOPIC_MAP.get(topicId);
        if (!topic) {
          soundEngine.playError();
          return {
            awarded: false,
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
          return { awarded: false, evaluation };
        }
        const awarded = get().completeExperiment(topicId);
        return { awarded, evaluation };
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

        const nextLedger = { ...state.rewardLedger, [rewardId]: REWARD_XP.quiz };
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(state),
          masteredTopics: [...state.masteredTopics, topicId],
          rewardLedger: nextLedger,
          xp: sumRewardLedger(nextLedger),
        };
        commitDurable(nextSlice);
        get().pushToast({
          title: meta.toastTitle,
          subtitle: meta.toastSubtitle,
          category: 'mastery',
        });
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

        const nextLedger = { ...state.rewardLedger, [rewardId]: REWARD_XP.questStage };
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(get()),
          completedQuestStages: [...state.completedQuestStages, stageId],
          rewardLedger: nextLedger,
          xp: sumRewardLedger(nextLedger),
        };
        commitDurable(nextSlice);
        get().pushToast({
          title: 'Quest Stage Stabilized!',
          subtitle: `+${REWARD_XP.questStage} XP • Cross-discipline telemetry fed to next stage.`,
          category: 'quest',
        });
        return true;
      },

      completeDistrictQuest: (districtId, xpBonus, unlockedSynapseIds) => {
        const state = get();
        const rewardId = `district:${districtId}`;
        const already =
          state.completedDistrictQuests.includes(districtId) ||
          state.rewardLedger[rewardId] !== undefined;
        soundEngine.playSynapseLink();

        const mergedLinks = Array.from(
          new Set([...state.discoveredSynapseLinks, ...unlockedSynapseIds])
        );

        if (already) {
          const nextSlice: DurableProgressData = {
            ...extractDurableSlice(state),
            discoveredSynapseLinks: mergedLinks,
          };
          commitDurable(nextSlice);
          return false;
        }

        const nextLedger = { ...state.rewardLedger, [rewardId]: xpBonus };
        for (const lid of unlockedSynapseIds) {
          if (nextLedger[`synapse:${lid}`] === undefined) {
            nextLedger[`synapse:${lid}`] = 0;
          }
        }
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(state),
          completedDistrictQuests: [...state.completedDistrictQuests, districtId],
          discoveredSynapseLinks: mergedLinks,
          rewardLedger: nextLedger,
          xp: sumRewardLedger(nextLedger),
        };
        commitDurable(nextSlice);
        get().pushToast({
          title: `District Restored: ${districtId.toUpperCase()}!`,
          subtitle: `+${xpBonus} XP • Synapse Cascade woven across Bio, Chem & Physics!`,
          category: 'synapse',
        });
        return true;
      },

      discoverSynapseLink: (linkId, bridgeTitle) => {
        const state = get();
        const rewardId = `synapse:${linkId}`;
        if (
          state.discoveredSynapseLinks.includes(linkId) &&
          state.rewardLedger[rewardId] !== undefined
        ) {
          return false;
        }
        if (state.discoveredSynapseLinks.includes(linkId)) {
          return false;
        }
        soundEngine.playSynapseLink();
        const nextLedger = { ...state.rewardLedger, [rewardId]: REWARD_XP.synapseLink };
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(state),
          discoveredSynapseLinks: [...state.discoveredSynapseLinks, linkId],
          rewardLedger: nextLedger,
          xp: sumRewardLedger(nextLedger),
        };
        commitDurable(nextSlice);
        get().pushToast({
          title: 'Synapse Link Discovered!',
          subtitle: `${bridgeTitle ?? linkId} (+${REWARD_XP.synapseLink} XP)`,
          category: 'synapse',
        });
        return true;
      },

      toggleMute: () => {
        const state = get();
        const nextMuted = !state.soundMuted;
        const now = Date.now();
        const nextSlice: DurableProgressData = {
          ...extractDurableSlice(state),
          soundMuted: nextMuted,
          soundMutedUpdatedAt: Math.max(now, state.soundMutedUpdatedAt + 1),
        };
        commitDurable(nextSlice);
      },

      retrySave: () => {
        const state = get();
        const ok = commitDurable(extractDurableSlice(state));
        if (ok) {
          get().pushToast({
            title: 'Progress Saved to Browser Storage',
            subtitle: 'All pending XP, lab completions, and preferences are now persisted.',
            category: 'xp',
          });
        }
        return ok;
      },

      exportSaveJson: () => {
        return serializeDurableEnvelope(extractDurableSlice(get()));
      },

      syncFromStorage: () => {
        try {
          const disk = readDurableFromStorage(getStorage());
          if (!disk) return;
          const current = extractDurableSlice(get());
          const merged = mergeDurableData(disk, current);
          soundEngine.setMuted(merged.soundMuted);
          set({ ...merged });
        } catch {
          // Ignore transient cross-tab read error; local state remains intact
        }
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
        const fresh = createEmptyDurableData(state.resetEpoch + 1);
        fresh.soundMuted = state.soundMuted;
        fresh.soundMutedUpdatedAt = state.soundMutedUpdatedAt;
        set({ activeStageIndex: 0 });
        commitDurable(fresh);
      },
    };
  });

  const shouldAttach =
    options?.attachWindowListeners ??
    (typeof window !== 'undefined' && (!options || !('storage' in options)));

  if (shouldAttach && typeof window !== 'undefined') {
    window.addEventListener('storage', (e: StorageEvent) => {
      if (e.key === SAVE_STORAGE_KEY) {
        store.getState().syncFromStorage();
      }
    });
  }

  return store;
}

export const useGameStore = createGameStore();
