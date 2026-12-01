import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {
  commitDurableOperations,
  createEmptyDurableData,
  opKeyForReward,
  readDurableFromStorage,
  SAVE_STORAGE_KEY,
  type DurableOpRecord,
  type StorageLike,
} from '../store/persistence';
import { createGameStore, useGameStore } from '../store/gameStore';
import { App } from '../App';

/**
 * Deterministic interleaving storage adapter:
 * Captures the old value on `getItem` for Store A, executes Store B's commit before returning
 * that already-captured old value to Store A, and optionally freezes all reads during A's turn.
 */
class InterleavingStorageAdapter implements StorageLike {
  private map = new Map<string, string>();
  public failWrites = false;
  public onCaptureHook: (() => void) | null = null;
  public freezeSnapshotForOuterCaller = false;
  private frozenMap: Map<string, string> | null = null;

  public getItem(key: string): string | null {
    if (this.frozenMap) {
      return this.frozenMap.get(key) ?? null;
    }

    const capturedOld = this.map.get(key) ?? null;

    if (key === SAVE_STORAGE_KEY && this.onCaptureHook) {
      const hook = this.onCaptureHook;
      this.onCaptureHook = null;
      const snapshotBeforePeer = this.freezeSnapshotForOuterCaller
        ? new Map(this.map)
        : null;

      // Peer (Store B) runs to completion against real storage before returning capturedOld to Store A
      hook();

      if (snapshotBeforePeer) {
        this.frozenMap = snapshotBeforePeer;
      }
    }

    return capturedOld;
  }

  public setItem(key: string, value: string): void {
    if (this.failWrites) {
      throw new Error('QuotaExceededError: simulated blocked storage write');
    }
    this.map.set(key, value);
  }

  public removeItem(key: string): void {
    if (this.failWrites) {
      throw new Error('QuotaExceededError: simulated blocked storage remove');
    }
    this.map.delete(key);
  }

  public clearFrozenSnapshot(): void {
    this.frozenMap = null;
  }
}

describe('Round 1.1 — Deterministic Read-Merge-Write Interleave & Cold Reload Durability', () => {
  it('retains both B6 and C3 (150 XP) via persistence entry point under forward and reverse interleave', () => {
    // Forward direction at persistence entry point: A commits B6 while B interleaves C3
    const storageFwd = new InterleavingStorageAdapter();
    storageFwd.freezeSnapshotForOuterCaller = true;

    const opB6 = new Map<string, DurableOpRecord>([
      [
        opKeyForReward('exp:B6'),
        {
          type: 'reward',
          rewardId: 'exp:B6',
          kind: 'exp',
          targetId: 'B6',
          xp: 75,
          epoch: 0,
          committedAt: 100,
        },
      ],
    ]);
    const opC3 = new Map<string, DurableOpRecord>([
      [
        opKeyForReward('exp:C3'),
        {
          type: 'reward',
          rewardId: 'exp:C3',
          kind: 'exp',
          targetId: 'C3',
          xp: 75,
          epoch: 0,
          committedAt: 101,
        },
      ],
    ]);

    storageFwd.onCaptureHook = () => {
      const bRes = commitDurableOperations(storageFwd, opC3, {
        ...createEmptyDurableData(0),
        xp: 75,
        completedTopicExperiments: ['C3'],
        rewardLedger: { 'exp:C3': 75 },
      });
      expect(bRes.persisted).toBe(true);
    };

    const aRes = commitDurableOperations(storageFwd, opB6, {
      ...createEmptyDurableData(0),
      xp: 75,
      completedTopicExperiments: ['B6'],
      rewardLedger: { 'exp:B6': 75 },
    });
    storageFwd.clearFrozenSnapshot();
    expect(aRes.persisted).toBe(true);

    const coldFwd = readDurableFromStorage(storageFwd)!;
    expect(coldFwd.xp).toBe(150);
    expect(coldFwd.completedTopicExperiments).toEqual(expect.arrayContaining(['B6', 'C3']));
    expect(coldFwd.completedTopicExperiments).toHaveLength(2);

    // Reverse direction at persistence entry point: B commits C3 while A interleaves B6
    const storageRev = new InterleavingStorageAdapter();
    storageRev.freezeSnapshotForOuterCaller = true;

    storageRev.onCaptureHook = () => {
      const innerRes = commitDurableOperations(storageRev, opB6, {
        ...createEmptyDurableData(0),
        xp: 75,
        completedTopicExperiments: ['B6'],
        rewardLedger: { 'exp:B6': 75 },
      });
      expect(innerRes.persisted).toBe(true);
    };

    const outerRes = commitDurableOperations(storageRev, opC3, {
      ...createEmptyDurableData(0),
      xp: 75,
      completedTopicExperiments: ['C3'],
      rewardLedger: { 'exp:C3': 75 },
    });
    storageRev.clearFrozenSnapshot();
    expect(outerRes.persisted).toBe(true);

    const coldRev = readDurableFromStorage(storageRev)!;
    expect(coldRev.xp).toBe(150);
    expect(coldRev.completedTopicExperiments).toEqual(expect.arrayContaining(['B6', 'C3']));
    expect(coldRev.completedTopicExperiments).toHaveLength(2);
  });

  it('retains both B6 and C3 (150 XP) across two separate game stores on a third cold-reloaded store (forward & reverse)', () => {
    const validB6Params = { lampDistance: 25, wavelengthNm: 660, co2Conc: 0.12, nitrateRunoff: 35 };
    const validC3Params = { atomicNumber: 6, neutronOffset: 0, bondMode: 2, crackingTemp: 25 };

    // 1. Forward: Store A captures old storage for B6 -> Store B commits C3 -> Store A finishes write -> Cold Store C
    const forwardStorage = new InterleavingStorageAdapter();
    forwardStorage.freezeSnapshotForOuterCaller = true;
    const storeA1 = createGameStore({ storage: forwardStorage, attachWindowListeners: false });
    const storeB1 = createGameStore({ storage: forwardStorage, attachWindowListeners: false });

    let b1Accepted = false;
    forwardStorage.onCaptureHook = () => {
      const resB = storeB1.getState().verifyAndCompleteExperiment({
        topicId: 'C3',
        params: validC3Params,
        selectedObservationIndex: 1,
      });
      b1Accepted = resB.awarded && resB.persisted;
    };

    const resA1 = storeA1.getState().verifyAndCompleteExperiment({
      topicId: 'B6',
      params: validB6Params,
    });
    forwardStorage.clearFrozenSnapshot();

    expect(resA1.awarded && resA1.persisted).toBe(true);
    expect(b1Accepted).toBe(true);

    // Third store constructed directly from disk state before any compensating action
    const coldStoreForward = createGameStore({
      storage: forwardStorage,
      attachWindowListeners: false,
    });
    expect(coldStoreForward.getState().xp).toBe(150);
    expect(coldStoreForward.getState().completedTopicExperiments).toEqual(
      expect.arrayContaining(['B6', 'C3'])
    );
    expect(coldStoreForward.getState().completedTopicExperiments).toHaveLength(2);

    // 2. Reverse: Store B captures old storage for C3 -> Store A commits B6 -> Store B finishes write -> Cold Store C
    const reverseStorage = new InterleavingStorageAdapter();
    reverseStorage.freezeSnapshotForOuterCaller = true;
    const storeA2 = createGameStore({ storage: reverseStorage, attachWindowListeners: false });
    const storeB2 = createGameStore({ storage: reverseStorage, attachWindowListeners: false });

    let a2Accepted = false;
    reverseStorage.onCaptureHook = () => {
      const resA = storeA2.getState().verifyAndCompleteExperiment({
        topicId: 'B6',
        params: validB6Params,
      });
      a2Accepted = resA.awarded && resA.persisted;
    };

    const resB2 = storeB2.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: validC3Params,
      selectedObservationIndex: 1,
    });
    reverseStorage.clearFrozenSnapshot();

    expect(resB2.awarded && resB2.persisted).toBe(true);
    expect(a2Accepted).toBe(true);

    const coldStoreReverse = createGameStore({
      storage: reverseStorage,
      attachWindowListeners: false,
    });
    expect(coldStoreReverse.getState().xp).toBe(150);
    expect(coldStoreReverse.getState().completedTopicExperiments).toEqual(
      expect.arrayContaining(['B6', 'C3'])
    );
    expect(coldStoreReverse.getState().completedTopicExperiments).toHaveLength(2);
  });

  it('awards exactly one 75 XP increment when two stores race the same confirmed reward (B6 vs B6)', () => {
    const raceStorage = new InterleavingStorageAdapter();
    raceStorage.freezeSnapshotForOuterCaller = true;
    const storeA = createGameStore({ storage: raceStorage, attachWindowListeners: false });
    const storeB = createGameStore({ storage: raceStorage, attachWindowListeners: false });

    raceStorage.onCaptureHook = () => {
      expect(storeB.getState().completeExperiment('B6')).toBe(true);
    };
    expect(storeA.getState().completeExperiment('B6')).toBe(true);
    raceStorage.clearFrozenSnapshot();

    const coldStore = createGameStore({ storage: raceStorage, attachWindowListeners: false });
    expect(coldStore.getState().xp).toBe(75);
    expect(coldStore.getState().completedTopicExperiments).toEqual(['B6']);
  });

  it('preserves both practical reward and concurrent audio preference under interleaved commits in both directions', () => {
    // Direction 1: A commits B6 while B interleaves toggleMute
    const s1 = new InterleavingStorageAdapter();
    s1.freezeSnapshotForOuterCaller = true;
    const a1 = createGameStore({ storage: s1, attachWindowListeners: false });
    const b1 = createGameStore({ storage: s1, attachWindowListeners: false });

    s1.onCaptureHook = () => {
      b1.getState().toggleMute();
    };
    a1.getState().completeExperiment('B6');
    s1.clearFrozenSnapshot();

    const cold1 = createGameStore({ storage: s1, attachWindowListeners: false });
    expect(cold1.getState().xp).toBe(75);
    expect(cold1.getState().completedTopicExperiments).toEqual(['B6']);
    expect(cold1.getState().soundMuted).toBe(true);

    // Direction 2: B starts toggleMute while A interleaves B6
    const s2 = new InterleavingStorageAdapter();
    s2.freezeSnapshotForOuterCaller = true;
    const a2 = createGameStore({ storage: s2, attachWindowListeners: false });
    const b2 = createGameStore({ storage: s2, attachWindowListeners: false });

    s2.onCaptureHook = () => {
      a2.getState().completeExperiment('B6');
    };
    b2.getState().toggleMute();
    s2.clearFrozenSnapshot();

    const cold2 = createGameStore({ storage: s2, attachWindowListeners: false });
    expect(cold2.getState().xp).toBe(75);
    expect(cold2.getState().completedTopicExperiments).toEqual(['B6']);
    expect(cold2.getState().soundMuted).toBe(true);
  });

  it('handles blocked writes, multiple pending ops, unrelated peer commits, and repeated retry without losing data or duplicating XP', () => {
    const shared = new InterleavingStorageAdapter();
    const storeA = createGameStore({ storage: shared, attachWindowListeners: false });
    const storeB = createGameStore({ storage: shared, attachWindowListeners: false });

    // Store B commits B5 normally while storage is healthy (75 XP on disk)
    expect(storeB.getState().completeExperiment('B5')).toBe(true);

    // Storage fails for Store A during multiple operations (B6 + C3 + audio mute)
    shared.failWrites = true;
    storeA.getState().completeExperiment('B6');
    storeA.getState().completeExperiment('C3');
    storeA.getState().toggleMute();

    expect(storeA.getState().hasUnsavedChanges).toBe(true);
    expect(storeA.getState().pendingOperationKeys).toHaveLength(3);
    expect(storeA.getState().storageError?.pendingCount).toBe(3);

    // Meanwhile storage recovers and Store B commits another distinct lab (P1, +75 XP on disk)
    shared.failWrites = false;
    expect(storeB.getState().completeExperiment('P1')).toBe(true);

    // Store A retries repeatedly: retains B5 + P1 + B6 + C3 = 300 XP and soundMuted = true with zero extra XP
    expect(storeA.getState().retrySave()).toBe(true);
    expect(storeA.getState().retrySave()).toBe(true);
    expect(storeA.getState().retrySave()).toBe(true);
    expect(storeA.getState().hasUnsavedChanges).toBe(false);
    expect(storeA.getState().storageError).toBeNull();

    const cold = createGameStore({ storage: shared, attachWindowListeners: false });
    expect(cold.getState().xp).toBe(300);
    expect(cold.getState().completedTopicExperiments).toEqual(
      expect.arrayContaining(['B5', 'P1', 'B6', 'C3'])
    );
    expect(cold.getState().completedTopicExperiments).toHaveLength(4);
    expect(cold.getState().soundMuted).toBe(true);
  });

  it('handles legacy v1 save migration AND an older unpatched v1 tab overwriting SAVE_STORAGE_KEY during upgrade', () => {
    const storage = new InterleavingStorageAdapter();

    // 1. Pre-existing v1 save (from first release a2ba05d — no rewardLedger or schemaVersion)
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        state: {
          xp: 270,
          completedTopicExperiments: ['C12', 'B5'],
          masteredTopics: [],
          completedQuestStages: ['harbour-s1'],
          completedDistrictQuests: [],
          discoveredSynapseLinks: ['SL-01', 'SL-04', 'SL-09'],
          soundMuted: false,
        },
        version: 0,
      })
    );

    // 2. Upgraded Round 1.1 tab hydrates and completes B6 (+75 -> 345 XP)
    const upgradedTab = createGameStore({ storage, attachWindowListeners: false });
    expect(upgradedTab.getState().xp).toBe(270);
    expect(upgradedTab.getState().completeExperiment('B6')).toBe(true);
    expect(upgradedTab.getState().xp).toBe(345);

    // 3. Simulate an older unpatched v1 tab (still open from before upgrade) completing C3 and
    //    blindly overwriting SAVE_STORAGE_KEY without B6 or rewardLedger!
    storage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({
        state: {
          xp: 345,
          completedTopicExperiments: ['C12', 'B5', 'C3'],
          masteredTopics: [],
          completedQuestStages: ['harbour-s1'],
          completedDistrictQuests: [],
          discoveredSynapseLinks: ['SL-01', 'SL-04', 'SL-09'],
          soundMuted: true,
        },
        version: 0,
      })
    );

    // 4. Cold reload reconstructs all 4 labs (C12, B5, C3, B6) + harbour-s1 = 420 XP with zero duplicate XP
    const coldAfterOlderTab = createGameStore({ storage, attachWindowListeners: false });
    expect(coldAfterOlderTab.getState().xp).toBe(420);
    expect(coldAfterOlderTab.getState().completedTopicExperiments).toEqual(
      expect.arrayContaining(['C12', 'B5', 'C3', 'B6'])
    );
    expect(coldAfterOlderTab.getState().completedTopicExperiments).toHaveLength(4);
    expect(coldAfterOlderTab.getState().soundMuted).toBe(true);
  });

  it('enforces reset semantics across epochs while preserving audio preference and post-reset rewards', () => {
    const storage = new InterleavingStorageAdapter();
    const store = createGameStore({ storage, attachWindowListeners: false });

    store.getState().completeExperiment('B6');
    store.getState().completeExperiment('C3');
    store.getState().toggleMute();
    expect(store.getState().xp).toBe(150);
    expect(store.getState().soundMuted).toBe(true);

    // Explicit reset clears progress to 0 XP while preserving soundMuted preference
    store.getState().resetProgress();
    const coldAfterReset = createGameStore({ storage, attachWindowListeners: false });
    expect(coldAfterReset.getState().xp).toBe(0);
    expect(coldAfterReset.getState().completedTopicExperiments).toEqual([]);
    expect(coldAfterReset.getState().soundMuted).toBe(true);
    expect(coldAfterReset.getState().resetEpoch).toBe(1);

    // Completing B6 again in the new epoch persists cleanly at 75 XP
    expect(coldAfterReset.getState().completeExperiment('B6')).toBe(true);
    const coldAfterReEarn = createGameStore({ storage, attachWindowListeners: false });
    expect(coldAfterReEarn.getState().xp).toBe(75);
    expect(coldAfterReEarn.getState().completedTopicExperiments).toEqual(['B6']);
  });

  it('shows Save Pending badge in VirtualLabModal when storage is unavailable and transitions to Lab Verified on Retry Save', () => {
    window.__FORCE_WEBGL_FAILURE__ = true;
    window.localStorage.clear();
    useGameStore.getState().resetProgress();
    useGameStore.getState().setDebugSimulateStorageFailure(true);
    useGameStore.setState({ viewMode: 'title' });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Open 47 IGCSE Units & Labs/i }));
    fireEvent.change(screen.getByLabelText(/Search IGCSE units/i), {
      target: { value: 'Plant Nutrition' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Open B6 Plant Nutrition Virtual Lab/i }));

    fireEvent.change(screen.getByLabelText(/Grow-Lamp Distance/i), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText(/Photon Wavelength/i), { target: { value: '660' } });
    fireEvent.change(screen.getByLabelText(/Greenhouse CO2 Level/i), { target: { value: '0.12' } });
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));

    // Proper pending state + alert banner while storage writes are blocked
    expect(screen.getByTestId('lab-pending-badge')).toHaveTextContent(/Save Pending/i);
    expect(screen.getByTestId('storage-error-banner')).toBeInTheDocument();

    // Restore storage and click Retry Save -> transitions to Lab Verified
    act(() => {
      useGameStore.getState().setDebugSimulateStorageFailure(false);
    });
    fireEvent.click(screen.getByRole('button', { name: /Retry Save/i }));
    expect(screen.getByTestId('lab-verified-badge')).toHaveTextContent(/Lab Verified/i);
    expect(screen.queryByTestId('storage-error-banner')).not.toBeInTheDocument();
  });
});
