import React from 'react';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TOPIC_MAP } from '../data/curriculum/synapseGraph';
import { DISTRICT_QUEST_MAP } from '../data/quests/districtQuests';
import { evaluatePracticalAttempt, getQuizEvidenceMeta } from '../utils/assessment';
import { SAVE_STORAGE_KEY, type StorageLike } from '../store/persistence';
import { createGameStore, useGameStore } from '../store/gameStore';
import { App } from '../App';

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  public failWrites = false;

  public getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    if (this.failWrites) {
      throw new Error('QuotaExceededError: storage write blocked');
    }
    this.map.set(key, value);
  }

  public removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe('Round 1 — Requirement 1: B6 & C3 Practical Assessment and Quiz Evidence', () => {
  it('rejects B6 at 30 cm, 660 nm, and 0.01% CO2 (13 bubbles/min) with zero XP and no verified record', () => {
    const storage = new MemoryStorage();
    const store = createGameStore({ storage, attachWindowListeners: false });

    const res = store.getState().verifyAndCompleteExperiment({
      topicId: 'B6',
      params: { lampDistance: 30, wavelengthNm: 660, co2Conc: 0.01, nitrateRunoff: 35 },
    });

    const o2Readout = res.evaluation.telemetry.find((t) => t.label === 'O2 Evolution Rate');
    expect(o2Readout?.value).toBe('13 bubbles/min');
    expect(res.evaluation.isComplete).toBe(false);
    expect(res.awarded).toBe(false);
    expect(store.getState().xp).toBe(0);
    expect(store.getState().completedTopicExperiments).toEqual([]);
  });

  it('checks both sides of B6 CO2 (0.10%), distance (15–30 cm), and wavelength (640–680 nm) boundaries plus controlled CO2 series', () => {
    const b6 = TOPIC_MAP.get('B6')!;

    // Default preset check (75 cm, 540 nm, 0.03% CO2 -> 2 bubbles/min, incomplete)
    const presetEval = evaluatePracticalAttempt({ topic: b6, params: { ...b6.labPreset } });
    expect(
      presetEval.telemetry.find((t) => t.label === 'O2 Evolution Rate')?.value
    ).toBe('2 bubbles/min');
    expect(presetEval.isComplete).toBe(false);

    // Controlled CO2 series at fixed 30 cm and 660 nm
    const series = [
      { co2: 0.01, expectedBubbles: '13 bubbles/min', expectedPass: false },
      { co2: 0.04, expectedBubbles: '53 bubbles/min', expectedPass: false },
      { co2: 0.08, expectedBubbles: '107 bubbles/min', expectedPass: false },
      { co2: 0.09, expectedBubbles: '120 bubbles/min', expectedPass: false }, // Below 0.10% CO2 boundary!
      { co2: 0.1, expectedBubbles: '120 bubbles/min', expectedPass: true },
      { co2: 0.15, expectedBubbles: '120 bubbles/min', expectedPass: true },
      { co2: 0.2, expectedBubbles: '120 bubbles/min', expectedPass: true },
    ];
    for (const step of series) {
      const ev = evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 30, wavelengthNm: 660, co2Conc: step.co2, nitrateRunoff: 35 },
      });
      expect(ev.telemetry.find((t) => t.label === 'O2 Evolution Rate')?.value).toBe(
        step.expectedBubbles
      );
      expect(ev.isComplete).toBe(step.expectedPass);
    }

    // Distance boundaries at valid 660 nm and 0.12% CO2 (15–30 cm)
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 10, wavelengthNm: 660, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(false);
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 15, wavelengthNm: 660, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(true);
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 35, wavelengthNm: 660, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(false);

    // Wavelength boundaries at valid 25 cm and 0.12% CO2 (640–680 nm)
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 25, wavelengthNm: 630, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(false);
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 25, wavelengthNm: 640, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(true);
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 25, wavelengthNm: 680, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(true);
    expect(
      evaluatePracticalAttempt({
        topic: b6,
        params: { lampDistance: 25, wavelengthNm: 690, co2Conc: 0.12, nitrateRunoff: 35 },
      }).isComplete
    ).toBe(false);

    // Greenhouse quest stage 1 uses the exact same B6 goal without divergent override
    const ghStage1 = DISTRICT_QUEST_MAP.get('greenhouse')!.stages[0];
    expect(ghStage1.topicId).toBe('B6');
    expect(ghStage1.overrideGoal).toBeUndefined();
  });

  it('enforces C3 manipulation + observation check: untouched, reset, wrong evidence, and repeat add 0 XP; valid attempt awards 75 XP once', () => {
    const storage = new MemoryStorage();
    const store = createGameStore({ storage, attachWindowListeners: false });
    const c3 = TOPIC_MAP.get('C3')!;

    // 1. Untouched C3 preset -> 0 XP
    const untouched = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset },
      selectedObservationIndex: null,
    });
    expect(untouched.awarded).toBe(false);
    expect(store.getState().xp).toBe(0);

    // 2. Manipulated to Mode 2, Z=6, but wrong observation evidence (index 0 and index 2) -> 0 XP
    const wrong0 = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset, bondMode: 2, atomicNumber: 6 },
      selectedObservationIndex: 0,
    });
    expect(wrong0.awarded).toBe(false);
    expect(store.getState().xp).toBe(0);

    const wrong2 = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset, bondMode: 2, atomicNumber: 8 },
      selectedObservationIndex: 2,
    });
    expect(wrong2.awarded).toBe(false);
    expect(store.getState().xp).toBe(0);

    // 3. Reset back to preset even with correct observation index -> 0 XP
    const afterReset = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset },
      selectedObservationIndex: 1,
    });
    expect(afterReset.awarded).toBe(false);
    expect(store.getState().xp).toBe(0);

    // 4. Valid Mode 2, Z=6 + correct observation (index 1: 48 dm³ O2 -> 24 dm³ CO2) -> 75 XP once
    const valid = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset, bondMode: 2, atomicNumber: 6 },
      selectedObservationIndex: 1,
    });
    expect(valid.awarded).toBe(true);
    expect(store.getState().xp).toBe(75);
    expect(store.getState().completedTopicExperiments).toEqual(['C3']);

    // 5. Repeat submission -> 0 extra XP
    const repeat = store.getState().verifyAndCompleteExperiment({
      topicId: 'C3',
      params: { ...c3.labPreset, bondMode: 2, atomicNumber: 7 },
      selectedObservationIndex: 1,
    });
    expect(repeat.awarded).toBe(false);
    expect(store.getState().xp).toBe(75);

    // Also complete valid B6 and reload into a fresh store to verify persisted flags + 150 XP
    const b6Res = store.getState().verifyAndCompleteExperiment({
      topicId: 'B6',
      params: { lampDistance: 25, wavelengthNm: 660, co2Conc: 0.12, nitrateRunoff: 35 },
    });
    expect(b6Res.awarded).toBe(true);
    expect(store.getState().xp).toBe(150);

    const reloadedStore = createGameStore({ storage, attachWindowListeners: false });
    expect(reloadedStore.getState().xp).toBe(150);
    expect(reloadedStore.getState().completedTopicExperiments).toEqual(['C3', 'B6']);
  });

  it('labels quiz badges strictly according to question tier evidence', () => {
    const b6Meta = getQuizEvidenceMeta('B6', TOPIC_MAP.get('B6')!.masteryQuestions);
    expect(b6Meta.verifiedBadge).toBe('Supplement Check Verified (1 Supplement Q)');
    expect(b6Meta.shortBadge).toBe('Supplement Check (1Q)');
    expect(b6Meta.verifiedBadge).not.toMatch(/Unit Mastered/i);

    const b1Meta = getQuizEvidenceMeta('B1', TOPIC_MAP.get('B1')!.masteryQuestions);
    expect(b1Meta.verifiedBadge).toBe('Core + Supplement Check (2 Qs)');
  });
});

describe('Round 1 — Requirement 2: Cross-Tab Merge, Idempotent Ledger, Storage Recovery & v1 Migration', () => {
  it('preserves Tab A completion and XP when older Tab B toggles audio mute', () => {
    const sharedStorage = new MemoryStorage();
    const tabA = createGameStore({ storage: sharedStorage, attachWindowListeners: false });
    const tabB = createGameStore({ storage: sharedStorage, attachWindowListeners: false });

    // Tab A completes B6 (+75 XP)
    tabA.getState().completeExperiment('B6');
    expect(tabA.getState().xp).toBe(75);

    // Older Tab B (still holding 0 XP in memory prior to commit) toggles audio mute
    expect(tabB.getState().xp).toBe(0);
    tabB.getState().toggleMute();

    // Both reloaded tabs retain B6, 75 XP, and soundMuted = true
    const reloadedA = createGameStore({ storage: sharedStorage, attachWindowListeners: false });
    const reloadedB = createGameStore({ storage: sharedStorage, attachWindowListeners: false });
    expect(reloadedA.getState().xp).toBe(75);
    expect(reloadedA.getState().completedTopicExperiments).toEqual(['B6']);
    expect(reloadedA.getState().soundMuted).toBe(true);
    expect(reloadedB.getState().xp).toBe(75);
    expect(reloadedB.getState().soundMuted).toBe(true);
  });

  it('merges distinct rewards in both commit orders (A->B and B->A) and deduplicates identical rewards', () => {
    // Order 1: A commits B6, then B commits C3
    const storage1 = new MemoryStorage();
    const a1 = createGameStore({ storage: storage1, attachWindowListeners: false });
    const b1 = createGameStore({ storage: storage1, attachWindowListeners: false });
    a1.getState().completeExperiment('B6');
    b1.getState().completeExperiment('C3');
    const reload1 = createGameStore({ storage: storage1, attachWindowListeners: false });
    expect(reload1.getState().xp).toBe(150);
    expect(reload1.getState().completedTopicExperiments).toEqual(['B6', 'C3']);

    // Order 2: B commits C3, then A commits B6
    const storage2 = new MemoryStorage();
    const a2 = createGameStore({ storage: storage2, attachWindowListeners: false });
    const b2 = createGameStore({ storage: storage2, attachWindowListeners: false });
    b2.getState().completeExperiment('C3');
    a2.getState().completeExperiment('B6');
    const reload2 = createGameStore({ storage: storage2, attachWindowListeners: false });
    expect(reload2.getState().xp).toBe(150);
    expect(reload2.getState().completedTopicExperiments).toEqual(['C3', 'B6']);

    // Duplicate completion across unsynced tabs awards 75 XP once
    const storageDup = new MemoryStorage();
    const dupA = createGameStore({ storage: storageDup, attachWindowListeners: false });
    const dupB = createGameStore({ storage: storageDup, attachWindowListeners: false });
    dupA.getState().completeExperiment('B6');
    dupB.getState().completeExperiment('B6');
    const reloadDup = createGameStore({ storage: storageDup, attachWindowListeners: false });
    expect(reloadDup.getState().xp).toBe(75);
    expect(reloadDup.getState().completedTopicExperiments).toEqual(['B6']);
  });

  it('retains two failed operations on retry without extra XP and persists sound preference after reload', () => {
    const storage = new MemoryStorage();
    const store = createGameStore({ storage, attachWindowListeners: false });

    // Force storage writes to fail for two distinct operations + sound preference toggle
    storage.failWrites = true;
    store.getState().completeExperiment('B6'); // Op 1 (+75 XP)
    expect(store.getState().storageError).not.toBeNull();
    expect(store.getState().hasUnsavedChanges).toBe(true);

    store.getState().completeExperiment('C3'); // Op 2 (+75 XP -> 150 XP)
    store.getState().toggleMute(); // Preference change while failing
    expect(store.getState().xp).toBe(150);
    expect(store.getState().soundMuted).toBe(true);
    expect(store.getState().storageError?.failedCount).toBe(3);

    // Restore storage and retry (including an extra retry call to confirm idempotency)
    storage.failWrites = false;
    expect(store.getState().retrySave()).toBe(true);
    expect(store.getState().retrySave()).toBe(true);
    expect(store.getState().storageError).toBeNull();
    expect(store.getState().hasUnsavedChanges).toBe(false);
    expect(store.getState().xp).toBe(150);

    // Reload from storage and assert persisted state
    const afterReload = createGameStore({ storage, attachWindowListeners: false });
    expect(afterReload.getState().xp).toBe(150);
    expect(afterReload.getState().completedTopicExperiments).toEqual(['B6', 'C3']);
    expect(afterReload.getState().soundMuted).toBe(true);
  });

  it('hydrates an older valid v1 save cleanly without losing rewards or double-counting', () => {
    const storage = new MemoryStorage();
    const legacyV1Envelope = JSON.stringify({
      state: {
        xp: 270,
        completedTopicExperiments: ['C12', 'B5'],
        masteredTopics: [],
        completedQuestStages: ['harbour-s1'],
        completedDistrictQuests: [],
        discoveredSynapseLinks: ['SL-01', 'SL-04', 'SL-09'],
        soundMuted: true,
      },
      version: 1,
    });
    storage.setItem(SAVE_STORAGE_KEY, legacyV1Envelope);

    const store = createGameStore({ storage, attachWindowListeners: false });
    expect(store.getState().xp).toBe(270);
    expect(store.getState().completedTopicExperiments).toEqual(['C12', 'B5']);
    expect(store.getState().completedQuestStages).toEqual(['harbour-s1']);
    expect(store.getState().soundMuted).toBe(true);

    // Re-completing C12 does not add duplicate XP; completing B6 adds +75 -> 345
    expect(store.getState().completeExperiment('C12')).toBe(false);
    expect(store.getState().xp).toBe(270);
    expect(store.getState().completeExperiment('B6')).toBe(true);
    expect(store.getState().xp).toBe(345);
  });
});

describe('Round 1 — Requirement 3: Keyboard Navigation, Search Editing & Non-WebGL Recovery Route', () => {
  beforeEach(() => {
    window.__FORCE_WEBGL_FAILURE__ = true;
    window.localStorage.clear();
    useGameStore.getState().resetProgress();
    useGameStore.setState({
      viewMode: 'title',
      codexSearch: '',
      codexDisciplineTab: 'all',
    });
  });

  it('does not hijack Tab on Title or World, supports non-WebGL recovery, search editing, and B6 + C3 verification', () => {
    render(<App />);

    // Title screen Tab event is NOT preventDefaulted
    const enterBtn = screen.getByRole('button', { name: /Enter Veridian Bay/i });
    enterBtn.focus();
    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      code: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    const notCancelledOnTitle = window.dispatchEvent(tabEvent);
    expect(notCancelledOnTitle).toBe(true);
    expect(useGameStore.getState().viewMode).toBe('title');

    // Enter world -> Non-WebGL Classroom 2D Expedition Mode renders cleanly
    fireEvent.click(enterBtn);
    expect(useGameStore.getState().viewMode).toBe('island');
    expect(screen.getByTestId('non-webgl-island-fallback')).toBeInTheDocument();

    // Pressing Tab in the world does NOT open Constellation
    const worldTabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      code: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    expect(window.dispatchEvent(worldTabEvent)).toBe(true);
    expect(useGameStore.getState().viewMode).toBe('island');

    // Open Codex and type "Plant Nutrition" (includes 'm', 'c', 'n') without triggering shortcuts
    fireEvent.click(screen.getByRole('button', { name: /Open 47 IGCSE Units Curriculum Codex/i }));
    expect(useGameStore.getState().viewMode).toBe('syllabus-codex');

    const searchInput = screen.getByLabelText(/Search IGCSE units/i) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'Plant Nutrition' } });
    fireEvent.keyDown(searchInput, { key: 'm', code: 'KeyM' });
    expect(useGameStore.getState().viewMode).toBe('syllabus-codex');
    expect(searchInput.value).toBe('Plant Nutrition');

    // Launch B6 in non-WebGL mode -> SchematicLabBench renders with working controls
    fireEvent.click(screen.getByRole('button', { name: /Open B6 Plant Nutrition Virtual Lab/i }));
    expect(useGameStore.getState().viewMode).toBe('lab');
    expect(screen.getByTestId('schematic-lab-bench')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Grow-Lamp Distance/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/Photon Wavelength/i), { target: { value: '660' } });
    fireEvent.change(screen.getByLabelText(/Greenhouse CO2 Level/i), { target: { value: '0.01' } });
    expect(screen.getByTestId('telemetry-O2 Evolution Rate')).toHaveTextContent('13 bubbles/min');

    // Attempt at 0.01% CO2 rejects with 0 XP
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(0);

    // Raise CO2 to 0.10% -> 120 bubbles/min -> awards 75 XP
    fireEvent.change(screen.getByLabelText(/Greenhouse CO2 Level/i), { target: { value: '0.1' } });
    expect(screen.getByTestId('telemetry-O2 Evolution Rate')).toHaveTextContent('120 bubbles/min');
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(75);
    expect(useGameStore.getState().completedTopicExperiments).toContain('B6');

    // Inspect Constellation from B6 Lab via non-conflicting M shortcut and return cleanly
    act(() => {
      fireEvent.keyDown(window, { key: 'm', code: 'KeyM' });
    });
    expect(useGameStore.getState().viewMode).toBe('constellation');
    expect(screen.getByTestId('constellation-2d-fallback')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Close Concept Constellation/i }));
    expect(useGameStore.getState().viewMode).toBe('lab');
  });

  it('exercises C3 UI practical flow (untouched, wrong observation, reset, valid attempt, repeat) in non-WebGL mode', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Open 47 IGCSE Units & Labs/i }));

    const searchInput = screen.getByLabelText(/Search IGCSE units/i);
    fireEvent.change(searchInput, { target: { value: 'Stoichiometry' } });
    fireEvent.click(screen.getByRole('button', { name: /Open C3 Stoichiometry Virtual Lab/i }));

    // 1. Untouched C3 -> 0 XP
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(0);

    // 2. Switch Mode to 2, choose wrong evidence -> 0 XP
    fireEvent.change(screen.getByLabelText(/Mode \(0:Atom 1:Lattice 2:Moles 3:Cracking\)/i), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /24 dm³ O2 required/i }));
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(0);

    // 3. Reset Apparatus clears setup & selection -> 0 XP
    fireEvent.click(screen.getByRole('button', { name: /Reset Apparatus/i }));
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(0);

    // 4. Configure Mode 2 + select correct observation (48 dm³ O2 -> 24 dm³ CO2) -> 75 XP once
    fireEvent.change(screen.getByLabelText(/Mode \(0:Atom 1:Lattice 2:Moles 3:Cracking\)/i), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /48 dm³ O2 required/i }));
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(75);
    expect(useGameStore.getState().completedTopicExperiments).toEqual(['C3']);

    // 5. Repeat submission -> still 75 XP
    fireEvent.click(screen.getByTestId('verify-experiment-btn'));
    expect(useGameStore.getState().xp).toBe(75);
  });

  it('surfaces StorageStatusBanner alert when localStorage.setItem fails and clears on Retry Save', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    render(<App />);
    act(() => {
      useGameStore.getState().completeExperiment('B6');
      useGameStore.getState().toggleMute();
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Progress Not Saved to Browser Storage/i);
    expect(useGameStore.getState().xp).toBe(75);

    // Restore storage and click Retry Save in the UI banner
    spy.mockRestore();
    fireEvent.click(screen.getByRole('button', { name: /Retry Save/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(useGameStore.getState().xp).toBe(75);
    expect(useGameStore.getState().soundMuted).toBe(true);
  });
});
