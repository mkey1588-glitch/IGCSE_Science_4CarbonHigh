import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DistrictId, GameViewMode, ScannerLens } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

export interface ToastNotification {
  id: string;
  title: string;
  subtitle: string;
  category: 'xp' | 'synapse' | 'quest' | 'mastery';
}

interface GameState {
  viewMode: GameViewMode;
  activeDistrictId: DistrictId | null;
  activeQuestId: string | null;
  activeStageIndex: number;
  activeTopicId: string;
  labEnteredFrom: 'quest' | 'constellation' | 'codex' | 'island';
  scannerLens: ScannerLens;
  timeOfDay: number; // 0..24 hours
  nearbyDistrictId: DistrictId | null;
  nearbyHotspotId: string | null;
  teleportTarget: [number, number, number] | null;
  cameraFirstPerson: boolean;

  // Persistent progression
  xp: number;
  completedTopicExperiments: string[];
  masteredTopics: string[];
  completedQuestStages: string[];
  completedDistrictQuests: DistrictId[];
  discoveredSynapseLinks: string[];
  soundMuted: boolean;

  // Ephemeral UI feedback
  toasts: ToastNotification[];

  // Actions
  startGame: () => void;
  setViewMode: (mode: GameViewMode) => void;
  openDistrictQuest: (districtId: DistrictId, questId: string) => void;
  openTopicLab: (topicId: string, source: 'quest' | 'constellation' | 'codex' | 'island', stageIdx?: number) => void;
  openConstellation: (focusTopicId?: string) => void;
  setScannerLens: (lens: ScannerLens) => void;
  setTimeOfDay: (hour: number) => void;
  setNearbyDistrict: (districtId: DistrictId | null) => void;
  setNearbyHotspot: (hotspotId: string | null) => void;
  teleportTo: (coords: [number, number, number], districtId?: DistrictId) => void;
  clearTeleport: () => void;
  toggleCameraFirstPerson: () => void;

  completeExperiment: (topicId: string) => void;
  completeMasteryQuiz: (topicId: string) => void;
  completeQuestStage: (stageId: string, nextStageIdx: number) => void;
  completeDistrictQuest: (districtId: DistrictId, xpBonus: number, unlockedSynapseIds: string[]) => void;
  discoverSynapseLink: (linkId: string, bridgeTitle?: string) => void;
  toggleMute: () => void;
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

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      viewMode: 'title',
      activeDistrictId: null,
      activeQuestId: null,
      activeStageIndex: 0,
      activeTopicId: 'B3',
      labEnteredFrom: 'island',
      scannerLens: 'off',
      timeOfDay: 10.5,
      nearbyDistrictId: null,
      nearbyHotspotId: null,
      teleportTarget: null,
      cameraFirstPerson: false,

      xp: 0,
      completedTopicExperiments: [],
      masteredTopics: [],
      completedQuestStages: [],
      completedDistrictQuests: [],
      discoveredSynapseLinks: ['SL-01', 'SL-04', 'SL-09'],
      soundMuted: false,

      toasts: [],

      startGame: () => {
        soundEngine.startAmbientOcean();
        soundEngine.playSuccessChord();
        set({ viewMode: 'island' });
      },

      setViewMode: (mode) => {
        soundEngine.playClick();
        set({ viewMode: mode });
      },

      openDistrictQuest: (districtId, questId) => {
        soundEngine.playClick();
        set({
          activeDistrictId: districtId,
          activeQuestId: questId,
          viewMode: 'quest-dialog',
        });
      },

      openTopicLab: (topicId, source, stageIdx) => {
        soundEngine.playClick();
        set((s) => ({
          activeTopicId: topicId,
          labEnteredFrom: source,
          activeStageIndex: stageIdx !== undefined ? stageIdx : s.activeStageIndex,
          viewMode: 'lab',
        }));
      },

      openConstellation: (focusTopicId) => {
        soundEngine.playScannerToggle();
        set((s) => ({
          activeTopicId: focusTopicId ?? s.activeTopicId,
          viewMode: 'constellation',
        }));
      },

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
        if (state.completedTopicExperiments.includes(topicId)) return;
        soundEngine.playSuccessChord();
        set({
          completedTopicExperiments: [...state.completedTopicExperiments, topicId],
          xp: state.xp + 75,
        });
        get().pushToast({
          title: `Virtual Experiment Verified (${topicId})`,
          subtitle: '+75 XP • Hands-on lab objective achieved!',
          category: 'xp',
        });
      },

      completeMasteryQuiz: (topicId) => {
        const state = get();
        if (state.masteredTopics.includes(topicId)) return;
        soundEngine.playSuccessChord();
        set({
          masteredTopics: [...state.masteredTopics, topicId],
          xp: state.xp + 100,
        });
        get().pushToast({
          title: `IGCSE Unit Mastered: ${topicId}`,
          subtitle: '+100 XP • Core & Supplement objectives verified!',
          category: 'mastery',
        });
      },

      completeQuestStage: (stageId, nextStageIdx) => {
        const state = get();
        const already = state.completedQuestStages.includes(stageId);
        soundEngine.playSuccessChord();
        set({
          completedQuestStages: already
            ? state.completedQuestStages
            : [...state.completedQuestStages, stageId],
          activeStageIndex: nextStageIdx,
          xp: already ? state.xp : state.xp + 120,
        });
        if (!already) {
          get().pushToast({
            title: 'Quest Stage Stabilized!',
            subtitle: '+120 XP • Cross-discipline telemetry fed to next stage.',
            category: 'quest',
          });
        }
      },

      completeDistrictQuest: (districtId, xpBonus, unlockedSynapseIds) => {
        const state = get();
        const already = state.completedDistrictQuests.includes(districtId);
        soundEngine.playSynapseLink();
        const mergedLinks = Array.from(new Set([...state.discoveredSynapseLinks, ...unlockedSynapseIds]));
        set({
          completedDistrictQuests: already
            ? state.completedDistrictQuests
            : [...state.completedDistrictQuests, districtId],
          discoveredSynapseLinks: mergedLinks,
          xp: already ? state.xp : state.xp + xpBonus,
        });
        if (!already) {
          get().pushToast({
            title: `District Restored: ${districtId.toUpperCase()}!`,
            subtitle: `+${xpBonus} XP • Synapse Cascade woven across Bio, Chem & Physics!`,
            category: 'synapse',
          });
        }
      },

      discoverSynapseLink: (linkId, bridgeTitle) => {
        const state = get();
        if (state.discoveredSynapseLinks.includes(linkId)) return;
        soundEngine.playSynapseLink();
        set({
          discoveredSynapseLinks: [...state.discoveredSynapseLinks, linkId],
          xp: state.xp + 60,
        });
        get().pushToast({
          title: 'Synapse Link Discovered!',
          subtitle: `${bridgeTitle ?? linkId} (+60 XP)`,
          category: 'synapse',
        });
      },

      toggleMute: () => {
        const next = !get().soundMuted;
        soundEngine.setMuted(next);
        set({ soundMuted: next });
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
        set({
          xp: 0,
          completedTopicExperiments: [],
          masteredTopics: [],
          completedQuestStages: [],
          completedDistrictQuests: [],
          discoveredSynapseLinks: ['SL-01', 'SL-04', 'SL-09'],
          activeStageIndex: 0,
        });
      },
    }),
    {
      name: 'synapse-veridian-bay-save-v1',
      partialize: (state) => ({
        xp: state.xp,
        completedTopicExperiments: state.completedTopicExperiments,
        masteredTopics: state.masteredTopics,
        completedQuestStages: state.completedQuestStages,
        completedDistrictQuests: state.completedDistrictQuests,
        discoveredSynapseLinks: state.discoveredSynapseLinks,
        soundMuted: state.soundMuted,
      }),
    }
  )
);
