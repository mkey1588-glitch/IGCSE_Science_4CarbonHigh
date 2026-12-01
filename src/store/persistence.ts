import type { DistrictId } from '../types/game';
import { ALL_TOPICS, SYNAPSE_LINKS } from '../data/curriculum/synapseGraph';
import { DISTRICT_QUESTS, DISTRICT_QUEST_MAP } from '../data/quests/districtQuests';

export const SAVE_STORAGE_KEY = 'synapse-veridian-bay-save-v1';
export const OP_KEY_PREFIX = 'synapse-veridian-op:';
export const PREF_SOUND_OP_KEY = `${OP_KEY_PREFIX}pref:soundMuted`;
export const META_RESET_OP_KEY = `${OP_KEY_PREFIX}meta:reset`;
export const LEGACY_V1_OP_KEY = `${OP_KEY_PREFIX}legacy:v1-preserved`;

export const STARTER_SYNAPSE_LINKS = ['SL-01', 'SL-04', 'SL-09'] as const;

export const REWARD_XP = {
  experiment: 75,
  quiz: 100,
  questStage: 120,
  synapseLink: 60,
} as const;

export type RewardKind = 'exp' | 'quiz' | 'stage' | 'district' | 'synapse' | 'legacy';

export interface RewardOpRecord {
  type: 'reward';
  rewardId: string; // e.g. 'exp:B6', 'exp:C3'
  kind: RewardKind;
  targetId: string; // e.g. 'B6', 'C3'
  xp: number;
  epoch: number;
  extraSynapseIds?: string[];
  committedAt: number;
}

export interface SoundPrefOpRecord {
  type: 'pref-sound';
  soundMuted: boolean;
  updatedAt: number;
}

export interface ResetMetaOpRecord {
  type: 'meta-reset';
  epoch: number;
  updatedAt: number;
}

export type DurableOpRecord = RewardOpRecord | SoundPrefOpRecord | ResetMetaOpRecord;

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
  schemaVersion?: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

export interface StorageWriteError {
  message: string;
  detail: string;
  failedCount: number;
  pendingCount: number;
  lastFailedAt: number;
}

export function opKeyForReward(rewardId: string): string {
  return `${OP_KEY_PREFIX}${rewardId}`;
}

// Precompute canonical op keys so pure { getItem, setItem } StorageLike adapters need no key enumeration
const KNOWN_REWARD_OP_KEYS: string[] = [
  ...ALL_TOPICS.map((t) => opKeyForReward(`exp:${t.id}`)),
  ...ALL_TOPICS.map((t) => opKeyForReward(`quiz:${t.id}`)),
  ...DISTRICT_QUESTS.flatMap((q) => q.stages.map((s) => opKeyForReward(`stage:${s.id}`))),
  ...DISTRICT_QUESTS.map((q) => opKeyForReward(`district:${q.districtId}`)),
  ...SYNAPSE_LINKS.map((l) => opKeyForReward(`synapse:${l.id}`)),
  LEGACY_V1_OP_KEY,
];

const KNOWN_REWARD_KEY_SET = new Set<string>(KNOWN_REWARD_OP_KEYS);
const seenDynamicRewardOpKeys = new Set<string>();

function collectRewardOpKeys(storage: StorageLike): string[] {
  const keys = new Set<string>(KNOWN_REWARD_OP_KEYS);
  for (const dyn of seenDynamicRewardOpKeys) {
    keys.add(dyn);
  }
  if (typeof storage.length === 'number' && typeof storage.key === 'function') {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (
        k &&
        k.startsWith(OP_KEY_PREFIX) &&
        k !== PREF_SOUND_OP_KEY &&
        k !== META_RESET_OP_KEY
      ) {
        keys.add(k);
      }
    }
  }
  return Array.from(keys);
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
    schemaVersion: 2,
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
 * Normalizes both Round 1/1.1 saves (with rewardLedger) and legacy v1 saves (without rewardLedger).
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
  const schemaVersion =
    typeof stateObj.schemaVersion === 'number' ? stateObj.schemaVersion : undefined;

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
    schemaVersion,
  };
}

export function applyOpRecordToData(
  base: DurableProgressData,
  op: DurableOpRecord
): DurableProgressData {
  if (op.type === 'meta-reset') {
    if (op.epoch > base.resetEpoch) {
      const resetBase = createEmptyDurableData(op.epoch);
      resetBase.soundMuted = base.soundMuted;
      resetBase.soundMutedUpdatedAt = base.soundMutedUpdatedAt;
      return resetBase;
    }
    return base;
  }

  if (op.type === 'pref-sound') {
    if (op.updatedAt >= base.soundMutedUpdatedAt) {
      return {
        ...base,
        soundMuted: op.soundMuted,
        soundMutedUpdatedAt: op.updatedAt,
      };
    }
    return base;
  }

  // RewardOpRecord
  if (op.epoch < base.resetEpoch) {
    return base;
  }

  const workingBase =
    op.epoch > base.resetEpoch
      ? {
          ...createEmptyDurableData(op.epoch),
          soundMuted: base.soundMuted,
          soundMutedUpdatedAt: base.soundMutedUpdatedAt,
        }
      : base;

  const nextLedger: Record<string, number> = { ...workingBase.rewardLedger };
  const prevVal = nextLedger[op.rewardId];
  nextLedger[op.rewardId] = prevVal === undefined ? op.xp : Math.max(prevVal, op.xp);

  let completedTopicExperiments = workingBase.completedTopicExperiments;
  let masteredTopics = workingBase.masteredTopics;
  let completedQuestStages = workingBase.completedQuestStages;
  let completedDistrictQuests = workingBase.completedDistrictQuests;
  let discoveredSynapseLinks = workingBase.discoveredSynapseLinks;

  if (op.kind === 'exp') {
    completedTopicExperiments = uniqueStrings([...completedTopicExperiments, op.targetId]);
  } else if (op.kind === 'quiz') {
    masteredTopics = uniqueStrings([...masteredTopics, op.targetId]);
  } else if (op.kind === 'stage') {
    completedQuestStages = uniqueStrings([...completedQuestStages, op.targetId]);
  } else if (op.kind === 'district') {
    completedDistrictQuests = uniqueStrings<DistrictId>([
      ...completedDistrictQuests,
      op.targetId as DistrictId,
    ]);
    if (op.extraSynapseIds && op.extraSynapseIds.length > 0) {
      discoveredSynapseLinks = uniqueStrings([...discoveredSynapseLinks, ...op.extraSynapseIds]);
      for (const lid of op.extraSynapseIds) {
        if (nextLedger[`synapse:${lid}`] === undefined) {
          nextLedger[`synapse:${lid}`] = 0;
        }
      }
    }
  } else if (op.kind === 'synapse') {
    discoveredSynapseLinks = uniqueStrings([...discoveredSynapseLinks, op.targetId]);
  }

  return {
    ...workingBase,
    xp: sumRewardLedger(nextLedger),
    completedTopicExperiments,
    masteredTopics,
    completedQuestStages,
    completedDistrictQuests,
    discoveredSynapseLinks,
    rewardLedger: nextLedger,
    schemaVersion: 2,
  };
}

export function mergeDurableData(
  stored: DurableProgressData,
  incoming: DurableProgressData
): DurableProgressData {
  const useIncomingSound =
    incoming.soundMutedUpdatedAt > stored.soundMutedUpdatedAt ||
    (incoming.soundMutedUpdatedAt === stored.soundMutedUpdatedAt &&
      stored.soundMutedUpdatedAt === 0 &&
      incoming.soundMuted);
  const mergedSoundMuted = useIncomingSound ? incoming.soundMuted : stored.soundMuted;
  const mergedSoundUpdatedAt = Math.max(stored.soundMutedUpdatedAt, incoming.soundMutedUpdatedAt);

  if (incoming.resetEpoch > stored.resetEpoch) {
    return {
      ...incoming,
      xp: sumRewardLedger(incoming.rewardLedger),
      soundMuted: mergedSoundMuted,
      soundMutedUpdatedAt: mergedSoundUpdatedAt,
      schemaVersion: 2,
    };
  }
  if (stored.resetEpoch > incoming.resetEpoch) {
    return {
      ...stored,
      xp: sumRewardLedger(stored.rewardLedger),
      soundMuted: mergedSoundMuted,
      soundMutedUpdatedAt: mergedSoundUpdatedAt,
      schemaVersion: 2,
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
    schemaVersion: 2,
  };
}

function safeParseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Deterministic replay from storage:
 * Combines any compatible/legacy `SAVE_STORAGE_KEY` snapshot (including writes from an older v1 tab)
 * with all independent `synapse-veridian-op:*` operation records at the active reset epoch.
 */
export function readDurableFromStorage(
  storage: StorageLike | null,
  preCapturedRollupRaw?: string | null
): DurableProgressData | null {
  if (!storage) return null;

  const rawRollup =
    preCapturedRollupRaw !== undefined
      ? preCapturedRollupRaw
      : storage.getItem(SAVE_STORAGE_KEY);
  const parsedRollupObj = safeParseJson<unknown>(rawRollup);
  const rollup = parsedRollupObj ? normalizeDurableData(parsedRollupObj) : null;

  const resetMeta = safeParseJson<ResetMetaOpRecord>(storage.getItem(META_RESET_OP_KEY));
  const soundPref = safeParseJson<SoundPrefOpRecord>(storage.getItem(PREF_SOUND_OP_KEY));

  const activeEpoch = Math.max(
    resetMeta?.type === 'meta-reset' ? resetMeta.epoch : 0,
    rollup?.resetEpoch ?? 0
  );

  let state: DurableProgressData;
  let foundAnyData = Boolean(rollup || resetMeta || soundPref);

  if (rollup && rollup.resetEpoch === activeEpoch) {
    state = { ...rollup, schemaVersion: 2 };
  } else {
    state = createEmptyDurableData(activeEpoch);
    if (rollup) {
      // Preserve older sound preference across reset unless superseded by newer pref op
      state.soundMuted = rollup.soundMuted;
      state.soundMutedUpdatedAt = rollup.soundMutedUpdatedAt;
    }
  }

  // Replay all independent per-identity reward operation records
  const candidateKeys = collectRewardOpKeys(storage);
  for (const key of candidateKeys) {
    const rawOp = storage.getItem(key);
    if (!rawOp) continue;
    const op = safeParseJson<RewardOpRecord>(rawOp);
    if (op && op.type === 'reward' && op.epoch >= activeEpoch) {
      foundAnyData = true;
      state = applyOpRecordToData(state, op);
    }
  }

  // Replay independent sound preference record
  if (soundPref && soundPref.type === 'pref-sound') {
    // If an older unpatched v1 tab (no schemaVersion) just wrote soundMuted while soundPref existed:
    // keep explicit timestamped soundPref unless rollup is legacy-only and had no prior soundPref
    state = applyOpRecordToData(state, soundPref);
  }

  if (!foundAnyData) return null;
  return state;
}

export function serializeDurableEnvelope(data: DurableProgressData): string {
  return JSON.stringify({
    state: { ...data, schemaVersion: 2 },
    version: 1,
  });
}

/**
 * Converts legacy v1 migrated rewards into independent op records so that if an older unpatched v1 tab
 * remains open and later overwrites `SAVE_STORAGE_KEY`, pre-existing migrated rewards remain durable too.
 */
export function buildBackfillOpsFromLegacy(data: DurableProgressData): Map<string, RewardOpRecord> {
  const ops = new Map<string, RewardOpRecord>();
  const now = Date.now();
  const epoch = data.resetEpoch;

  for (const id of data.completedTopicExperiments) {
    const rewardId = `exp:${id}`;
    ops.set(opKeyForReward(rewardId), {
      type: 'reward',
      rewardId,
      kind: 'exp',
      targetId: id,
      xp: data.rewardLedger[rewardId] ?? REWARD_XP.experiment,
      epoch,
      committedAt: now,
    });
  }
  for (const id of data.masteredTopics) {
    const rewardId = `quiz:${id}`;
    ops.set(opKeyForReward(rewardId), {
      type: 'reward',
      rewardId,
      kind: 'quiz',
      targetId: id,
      xp: data.rewardLedger[rewardId] ?? REWARD_XP.quiz,
      epoch,
      committedAt: now,
    });
  }
  for (const id of data.completedQuestStages) {
    const rewardId = `stage:${id}`;
    ops.set(opKeyForReward(rewardId), {
      type: 'reward',
      rewardId,
      kind: 'stage',
      targetId: id,
      xp: data.rewardLedger[rewardId] ?? REWARD_XP.questStage,
      epoch,
      committedAt: now,
    });
  }
  for (const id of data.completedDistrictQuests) {
    const rewardId = `district:${id}`;
    ops.set(opKeyForReward(rewardId), {
      type: 'reward',
      rewardId,
      kind: 'district',
      targetId: id,
      xp: data.rewardLedger[rewardId] ?? (DISTRICT_QUEST_MAP.get(id)?.xpReward ?? 350),
      epoch,
      committedAt: now,
    });
  }
  const starterSet = new Set<string>(STARTER_SYNAPSE_LINKS);
  for (const id of data.discoveredSynapseLinks) {
    if (starterSet.has(id)) continue;
    const rewardId = `synapse:${id}`;
    ops.set(opKeyForReward(rewardId), {
      type: 'reward',
      rewardId,
      kind: 'synapse',
      targetId: id,
      xp: data.rewardLedger[rewardId] ?? 0,
      epoch,
      committedAt: now,
    });
  }
  if ((data.rewardLedger['legacy:v1-preserved'] ?? 0) > 0) {
    ops.set(LEGACY_V1_OP_KEY, {
      type: 'reward',
      rewardId: 'legacy:v1-preserved',
      kind: 'legacy',
      targetId: 'v1-preserved',
      xp: data.rewardLedger['legacy:v1-preserved'],
      epoch,
      committedAt: now,
    });
  }
  return ops;
}

export interface CommitOperationsResult {
  persisted: boolean;
  data: DurableProgressData;
  remainingPending: Map<string, DurableOpRecord>;
  errorDetail?: string;
}

/**
 * Persistence entry point for flushing one or more queued operation records to `StorageLike`:
 * 1. Captures current rollup (`SAVE_STORAGE_KEY`) and backfills any legacy v1 rewards if needed.
 * 2. Writes each operation to its own independent key (`synapse-veridian-op:<identity>`), removing
 *    each op from `pendingOps` only after its individual `setItem` succeeds.
 * 3. Replays all durable op keys + rollup so concurrent/interleaved commits never overwrite each other.
 */
export function commitDurableOperations(
  storage: StorageLike | null,
  pendingOps: Map<string, DurableOpRecord>,
  fallbackInMemory: DurableProgressData,
  preCapturedRollupRaw?: string | null
): CommitOperationsResult {
  const remaining = new Map<string, DurableOpRecord>(pendingOps);

  if (!storage) {
    return {
      persisted: false,
      data: fallbackInMemory,
      remainingPending: remaining,
      errorDetail: 'localStorage unavailable',
    };
  }

  try {
    // 1. Capture current rollup value (deterministic interleave hooks on SAVE_STORAGE_KEY fire here)
    const capturedRollupRaw =
      preCapturedRollupRaw !== undefined
        ? preCapturedRollupRaw
        : storage.getItem(SAVE_STORAGE_KEY);
    const parsedRollup = safeParseJson<unknown>(capturedRollupRaw);
    const normalizedRollup = parsedRollup ? normalizeDurableData(parsedRollup) : null;

    // If migrating a legacy v1 save that lacked schemaVersion 2, ensure its rewards also have op keys
    if (normalizedRollup && normalizedRollup.schemaVersion !== 2) {
      const backfill = buildBackfillOpsFromLegacy(normalizedRollup);
      for (const [bKey, bOp] of backfill.entries()) {
        if (!remaining.has(bKey)) {
          storage.setItem(bKey, JSON.stringify(bOp));
        }
      }
    }

    // 2. Write each independent operation record to its own stable storage key
    for (const [opKey, opRecord] of Array.from(remaining.entries())) {
      if (
        opRecord.type === 'reward' &&
        !KNOWN_REWARD_KEY_SET.has(opKey)
      ) {
        seenDynamicRewardOpKeys.add(opKey);
      }

      storage.setItem(opKey, JSON.stringify(opRecord));
      remaining.delete(opKey);

      // On explicit reset, best-effort prune superseded reward keys if adapter implements removeItem
      if (opRecord.type === 'meta-reset' && typeof storage.removeItem === 'function') {
        for (const rKey of collectRewardOpKeys(storage)) {
          const existing = safeParseJson<RewardOpRecord>(storage.getItem(rKey));
          if (existing && existing.epoch < opRecord.epoch) {
            storage.removeItem(rKey);
          }
        }
      }
    }

    // 3. Replay complete state across all independent op keys + rollup and write updated rollup snapshot
    const replayed = readDurableFromStorage(storage, capturedRollupRaw) ?? fallbackInMemory;
    const merged = mergeDurableData(replayed, fallbackInMemory);
    storage.setItem(SAVE_STORAGE_KEY, serializeDurableEnvelope(merged));

    // Re-read once more without stale capturedRollupRaw so in-memory state includes any interleaved peer writes
    const finalDurable = readDurableFromStorage(storage) ?? merged;

    return {
      persisted: true,
      data: finalDurable,
      remainingPending: remaining,
    };
  } catch (err) {
    return {
      persisted: false,
      data: fallbackInMemory,
      remainingPending: remaining,
      errorDetail: err instanceof Error ? err.message : String(err),
    };
  }
}
