import type { DistrictId } from '../types/game';
import { DISTRICT_QUEST_MAP } from '../data/quests/districtQuests';

export const SAVE_STORAGE_KEY = 'synapse-veridian-bay-save-v1';
export const STARTER_SYNAPSE_LINKS = ['SL-01', 'SL-04', 'SL-09'] as const;

export const REWARD_XP = {
  experiment: 75,
  quiz: 100,
  questStage: 120,
  synapseLink: 60,
} as const;

export interface DurableProgressData {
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
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface StorageWriteError {
  message: string;
  detail: string;
  failedCount: number;
  lastFailedAt: number;
}

function uniqueStrings<T extends string = string>(items: unknown): T[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item as T);
    }
  }
  return out;
}

export function createEmptyDurableData(resetEpoch = 0): DurableProgressData {
  return {
    xp: 0,
    completedTopicExperiments: [],
    masteredTopics: [],
    completedQuestStages: [],
    completedDistrictQuests: [],
    discoveredSynapseLinks: [...STARTER_SYNAPSE_LINKS],
    soundMuted: false,
    rewardLedger: {},
    soundMutedUpdatedAt: 0,
    resetEpoch,
  };
}

export function sumRewardLedger(ledger: Record<string, number>): number {
  let total = 0;
  for (const key of Object.keys(ledger)) {
    const val = ledger[key];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      total += val;
    }
  }
  return total;
}

/**
 * Normalizes both Round 1 saves (with rewardLedger) and legacy v1 saves (without rewardLedger).
 * Preserves compatible earned flags, preferences, and exact v1 XP without double-counting.
 */
export function normalizeDurableData(rawInput: unknown): DurableProgressData {
  if (!rawInput || typeof rawInput !== 'object') {
    return createEmptyDurableData(0);
  }

  const record = rawInput as Record<string, unknown>;
  const stateObj =
    record.state && typeof record.state === 'object'
      ? (record.state as Record<string, unknown>)
      : record;

  const completedTopicExperiments = uniqueStrings(stateObj.completedTopicExperiments);
  const masteredTopics = uniqueStrings(stateObj.masteredTopics);
  const completedQuestStages = uniqueStrings(stateObj.completedQuestStages);
  const completedDistrictQuests = uniqueStrings<DistrictId>(stateObj.completedDistrictQuests);
  const rawLinks = uniqueStrings(stateObj.discoveredSynapseLinks);
  const discoveredSynapseLinks = uniqueStrings([
    ...STARTER_SYNAPSE_LINKS,
    ...rawLinks,
  ]);

  const soundMuted = Boolean(stateObj.soundMuted);
  const soundMutedUpdatedAt =
    typeof stateObj.soundMutedUpdatedAt === 'number' && Number.isFinite(stateObj.soundMutedUpdatedAt)
      ? stateObj.soundMutedUpdatedAt
      : 0;
  const resetEpoch =
    typeof stateObj.resetEpoch === 'number' && Number.isFinite(stateObj.resetEpoch)
      ? stateObj.resetEpoch
      : 0;

  const hasExplicitLedger =
    stateObj.rewardLedger !== undefined &&
    stateObj.rewardLedger !== null &&
    typeof stateObj.rewardLedger === 'object' &&
    !Array.isArray(stateObj.rewardLedger);

  const ledger: Record<string, number> = {};
  if (hasExplicitLedger) {
    const rawLedger = stateObj.rewardLedger as Record<string, unknown>;
    for (const [k, v] of Object.entries(rawLedger)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        ledger[k] = v;
      }
    }
  }

  // Ensure every earned completion flag is backed by its canonical stable reward identity
  for (const topicId of completedTopicExperiments) {
    const key = `exp:${topicId}`;
    if (ledger[key] === undefined) ledger[key] = REWARD_XP.experiment;
  }
  for (const topicId of masteredTopics) {
    const key = `quiz:${topicId}`;
    if (ledger[key] === undefined) ledger[key] = REWARD_XP.quiz;
  }
  for (const stageId of completedQuestStages) {
    const key = `stage:${stageId}`;
    if (ledger[key] === undefined) ledger[key] = REWARD_XP.questStage;
  }
  for (const districtId of completedDistrictQuests) {
    const key = `district:${districtId}`;
    if (ledger[key] === undefined) {
      ledger[key] = DISTRICT_QUEST_MAP.get(districtId)?.xpReward ?? 350;
    }
  }

  // Handle legacy v1 saves that lacked rewardLedger
  if (!hasExplicitLedger) {
    const rawXp =
      typeof stateObj.xp === 'number' && Number.isFinite(stateObj.xp) && stateObj.xp >= 0
        ? stateObj.xp
        : 0;
    let remainingLegacyXp = rawXp - sumRewardLedger(ledger);

    const starterSet = new Set<string>(STARTER_SYNAPSE_LINKS);
    for (const linkId of discoveredSynapseLinks) {
      if (starterSet.has(linkId)) continue;
      const key = `synapse:${linkId}`;
      if (remainingLegacyXp >= REWARD_XP.synapseLink) {
        ledger[key] = REWARD_XP.synapseLink;
        remainingLegacyXp -= REWARD_XP.synapseLink;
      } else {
        // Bundled link unlocked via district quest (0 standalone XP)
        ledger[key] = 0;
      }
    }

    if (remainingLegacyXp > 0) {
      ledger['legacy:v1-preserved'] = remainingLegacyXp;
    }
  }

  return {
    xp: sumRewardLedger(ledger),
    completedTopicExperiments,
    masteredTopics,
    completedQuestStages,
    completedDistrictQuests,
    discoveredSynapseLinks,
    soundMuted,
    rewardLedger: ledger,
    soundMutedUpdatedAt,
    resetEpoch,
  };
}

/**
 * Commutative, idempotent merge of two durable states:
 * - Unrelated completions union together
 * - Each stable reward identity commits XP once
 * - Preferences (soundMuted) resolve by latest mutation timestamp
 * - Explicit profile resets advance resetEpoch cleanly
 */
export function mergeDurableData(
  stored: DurableProgressData,
  incoming: DurableProgressData
): DurableProgressData {
  // Prefer newer sound preference across any epoch
  const useIncomingSound =
    incoming.soundMutedUpdatedAt > stored.soundMutedUpdatedAt ||
    (incoming.soundMutedUpdatedAt === stored.soundMutedUpdatedAt && stored.soundMutedUpdatedAt === 0 && incoming.soundMuted);
  const mergedSoundMuted = useIncomingSound ? incoming.soundMuted : stored.soundMuted;
  const mergedSoundUpdatedAt = Math.max(stored.soundMutedUpdatedAt, incoming.soundMutedUpdatedAt);

  if (incoming.resetEpoch > stored.resetEpoch) {
    return {
      ...incoming,
      xp: sumRewardLedger(incoming.rewardLedger),
      soundMuted: mergedSoundMuted,
      soundMutedUpdatedAt: mergedSoundUpdatedAt,
    };
  }
  if (stored.resetEpoch > incoming.resetEpoch) {
    return {
      ...stored,
      xp: sumRewardLedger(stored.rewardLedger),
      soundMuted: mergedSoundMuted,
      soundMutedUpdatedAt: mergedSoundUpdatedAt,
    };
  }

  const mergedLedger: Record<string, number> = { ...stored.rewardLedger };
  for (const [k, v] of Object.entries(incoming.rewardLedger)) {
    const prev = mergedLedger[k];
    mergedLedger[k] = prev === undefined ? v : Math.max(prev, v);
  }

  return {
    xp: sumRewardLedger(mergedLedger),
    completedTopicExperiments: uniqueStrings([
      ...stored.completedTopicExperiments,
      ...incoming.completedTopicExperiments,
    ]),
    masteredTopics: uniqueStrings([...stored.masteredTopics, ...incoming.masteredTopics]),
    completedQuestStages: uniqueStrings([
      ...stored.completedQuestStages,
      ...incoming.completedQuestStages,
    ]),
    completedDistrictQuests: uniqueStrings<DistrictId>([
      ...stored.completedDistrictQuests,
      ...incoming.completedDistrictQuests,
    ]),
    discoveredSynapseLinks: uniqueStrings([
      ...STARTER_SYNAPSE_LINKS,
      ...stored.discoveredSynapseLinks,
      ...incoming.discoveredSynapseLinks,
    ]),
    soundMuted: mergedSoundMuted,
    rewardLedger: mergedLedger,
    soundMutedUpdatedAt: mergedSoundUpdatedAt,
    resetEpoch: stored.resetEpoch,
  };
}

export function readDurableFromStorage(storage: StorageLike | null): DurableProgressData | null {
  if (!storage) return null;
  const raw = storage.getItem(SAVE_STORAGE_KEY);
  if (!raw) return null;
  const parsed: unknown = JSON.parse(raw);
  return normalizeDurableData(parsed);
}

export function serializeDurableEnvelope(data: DurableProgressData): string {
  return JSON.stringify({
    state: data,
    version: 1,
  });
}
