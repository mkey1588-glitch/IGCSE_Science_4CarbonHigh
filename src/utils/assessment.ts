import type {
  CurriculumTopic,
  ExperimentGoal,
  MasteryQuestion,
  ParameterCondition,
} from '../types/game';
import { computeLiveTelemetry, type TelemetryReadout } from '../components/labs/labParameterSpecs';

const EPSILON = 1e-6;

function roundParam(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function isWithinBounds(value: number | undefined, min: number, max: number): boolean {
  if (value === undefined || Number.isNaN(value)) return false;
  const v = roundParam(value);
  return v >= roundParam(min) - EPSILON && v <= roundParam(max) + EPSILON;
}

export function hasChangedFromPreset(
  params: Record<string, number>,
  preset: Record<string, number>
): boolean {
  for (const key of Object.keys(preset)) {
    const cur = params[key];
    const base = preset[key];
    if (cur !== undefined && Math.abs(roundParam(cur) - roundParam(base)) > EPSILON) {
      return true;
    }
  }
  return false;
}

export function getEffectiveConditions(goal: ExperimentGoal): ParameterCondition[] {
  if (goal.conditions && goal.conditions.length > 0) {
    return goal.conditions;
  }
  const list: ParameterCondition[] = [
    {
      paramKey: goal.targetCheck.paramKey,
      label: goal.targetCheck.paramKey,
      unit: '',
      min: goal.targetCheck.min,
      max: goal.targetCheck.max,
    },
  ];
  if (goal.targetCheck.secondaryKey !== undefined) {
    list.push({
      paramKey: goal.targetCheck.secondaryKey,
      label: goal.targetCheck.secondaryKey,
      unit: '',
      min: goal.targetCheck.secondaryMin ?? -Infinity,
      max: goal.targetCheck.secondaryMax ?? Infinity,
    });
  }
  if (goal.targetCheck.tertiaryKey !== undefined) {
    list.push({
      paramKey: goal.targetCheck.tertiaryKey,
      label: goal.targetCheck.tertiaryKey,
      unit: '',
      min: goal.targetCheck.tertiaryMin ?? -Infinity,
      max: goal.targetCheck.tertiaryMax ?? Infinity,
    });
  }
  return list;
}

export interface PracticalEvaluationResult {
  apparatusMet: boolean;
  readoutMet: boolean;
  manipulationMet: boolean;
  observationMet: boolean;
  isComplete: boolean;
  unmetReasons: string[];
  telemetry: TelemetryReadout[];
}

/**
 * Single source of truth for practical assessment across:
 * - mission protocol checklist
 * - measured telemetry readout check
 * - success observation banner
 * - 75 XP lab verification & persistence
 * - District Quest stage gate
 */
export function evaluatePracticalAttempt(options: {
  topic: CurriculumTopic;
  goal?: ExperimentGoal;
  params: Record<string, number>;
  selectedObservationIndex?: number | null;
}): PracticalEvaluationResult {
  const { topic, params, selectedObservationIndex = null } = options;
  const goal = options.goal ?? topic.experimentGoal;
  const telemetry = computeLiveTelemetry(topic.labArchetype, params);
  const unmetReasons: string[] = [];

  // 1. Check all parameter bounds
  const conditions = getEffectiveConditions(goal);
  let apparatusMet = true;
  for (const cond of conditions) {
    const val = params[cond.paramKey];
    if (!isWithinBounds(val, cond.min, cond.max)) {
      apparatusMet = false;
      const rangeStr =
        cond.min === cond.max ? `${cond.min}` : `${cond.min}–${cond.max}`;
      const unitSuffix = cond.unit ? ` ${cond.unit}` : '';
      unmetReasons.push(
        `${cond.label}: currently ${val ?? 'unset'}${unitSuffix} (target ${rangeStr}${unitSuffix})`
      );
    }
  }

  // 2. Check measured telemetry readout threshold if specified
  let readoutMet = true;
  if (goal.readoutCheck) {
    const item = telemetry.find((t) => t.label === goal.readoutCheck!.telemetryLabel);
    const match = item?.value.match(/-?\d+(\.\d+)?/);
    const numericVal = match ? Number(match[0]) : NaN;
    if (Number.isNaN(numericVal) || numericVal + EPSILON < goal.readoutCheck.minNumericValue) {
      readoutMet = false;
      unmetReasons.push(
        `${goal.readoutCheck.telemetryLabel}: ${item?.value ?? '0'} (requires >= ${goal.readoutCheck.minNumericValue}${goal.readoutCheck.unit ? ` ${goal.readoutCheck.unit}` : ''})`
      );
    }
  }

  // 3. Separate preset preview from an earned practical manipulation
  const manipulationRequired = goal.requireManipulation ?? true;
  const manipulationMet = !manipulationRequired || hasChangedFromPreset(params, topic.labPreset);
  if (!manipulationMet) {
    unmetReasons.push('Adjust the apparatus controls from their initial preview preset to run a real trial.');
  }

  // 4. Check prediction-and-observation evidence if required (e.g. C3 Stoichiometry)
  let observationMet = true;
  if (goal.observationPrompt) {
    if (selectedObservationIndex === null || selectedObservationIndex === undefined) {
      observationMet = false;
      unmetReasons.push('Select your recorded observation below after configuring the apparatus.');
    } else if (selectedObservationIndex !== goal.observationPrompt.correctIndex) {
      observationMet = false;
      unmetReasons.push(goal.observationPrompt.wrongSelectionFeedback);
    }
  }

  const isComplete = apparatusMet && readoutMet && manipulationMet && observationMet;

  return {
    apparatusMet,
    readoutMet,
    manipulationMet,
    observationMet,
    isComplete,
    unmetReasons,
    telemetry,
  };
}

export interface QuizEvidenceMeta {
  tabLabel: string;
  buttonLabel: string;
  verifiedBadge: string;
  shortBadge: string;
  toastTitle: string;
  toastSubtitle: string;
  successFeedback: string;
}

/**
 * Labels quiz badges strictly according to the evidence established by the topic's questions
 * (e.g., a single Supplement scenario question never claims full Core + Supplement unit mastery).
 */
export function getQuizEvidenceMeta(
  topicId: string,
  questions: MasteryQuestion[]
): QuizEvidenceMeta {
  const coreCount = questions.filter((q) => q.tier === 'Core').length;
  const suppCount = questions.filter((q) => q.tier === 'Supplement').length;

  if (coreCount > 0 && suppCount > 0) {
    return {
      tabLabel: 'Concept Check',
      buttonLabel: 'Submit Core & Supplement Check (+100 XP)',
      verifiedBadge: `Core + Supplement Check (${questions.length} Qs)`,
      shortBadge: 'Core+Supp Check',
      toastTitle: `Core & Supplement Check Passed (${topicId})`,
      toastSubtitle: `+100 XP • ${coreCount} Core + ${suppCount} Supplement questions verified.`,
      successFeedback: `All ${questions.length} answers correct! Core & Supplement scenario check recorded.`,
    };
  }

  if (suppCount > 0 && coreCount === 0) {
    const qLabel = suppCount === 1 ? '1 Supplement Q' : `${suppCount} Supplement Qs`;
    return {
      tabLabel: 'Supplement Check',
      buttonLabel: `Submit Supplement Scenario Check (+100 XP)`,
      verifiedBadge: `Supplement Check Verified (${qLabel})`,
      shortBadge: `Supplement Check (${suppCount}Q)`,
      toastTitle: `Supplement Scenario Check Passed (${topicId})`,
      toastSubtitle: `+100 XP • Verified ${qLabel} (single-tier scenario evidence).`,
      successFeedback:
        suppCount === 1
          ? 'Correct! Supplement scenario question verified (establishes Supplement limiting-factor/stoichiometric reasoning for this item).'
          : `Correct! ${suppCount} Supplement scenario questions verified.`,
    };
  }

  const qLabel = coreCount === 1 ? '1 Core Q' : `${coreCount} Core Qs`;
  return {
    tabLabel: 'Core Check',
    buttonLabel: `Submit Core Scenario Check (+100 XP)`,
    verifiedBadge: `Core Check Verified (${qLabel})`,
    shortBadge: `Core Check (${coreCount}Q)`,
    toastTitle: `Core Scenario Check Passed (${topicId})`,
    toastSubtitle: `+100 XP • Verified ${qLabel} (single-tier scenario evidence).`,
    successFeedback:
      coreCount === 1
        ? 'Correct! Core scenario question verified (establishes Core application evidence for this item).'
        : `Correct! ${coreCount} Core scenario questions verified.`,
  };
}
