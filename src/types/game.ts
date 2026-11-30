export type Discipline = 'biology' | 'chemistry' | 'physics';

export type TierLevel = 'Core' | 'Supplement';

export type LabArchetype =
  | 'cell-osmosis'
  | 'enzyme-respiration'
  | 'greenhouse-eco'
  | 'human-physiology'
  | 'kinetic-states'
  | 'atomic-bonding'
  | 'reaction-kinetics'
  | 'titration-electro'
  | 'mechanics-energy'
  | 'optics-wave'
  | 'electromagnetism-circuit'
  | 'nuclear-space';

export interface LearningObjective {
  id: string;
  tier: TierLevel;
  text: string;
}

export interface LabParameterSpec {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  description?: string;
}

export interface ParameterCondition {
  paramKey: string;
  label: string;
  unit: string;
  min: number;
  max: number;
}

export interface PracticalObservationPrompt {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  wrongSelectionFeedback: string;
}

export interface ExperimentGoal {
  description: string;
  /** Human-readable target hint */
  hint: string;
  /** Explicit multi-parameter bounds used by mission display, telemetry, lab verification, and quest gates */
  conditions?: ParameterCondition[];
  /** Evaluates current lab parameters/metrics to check if the hands-on experiment goal is achieved */
  targetCheck: {
    paramKey: string;
    min: number;
    max: number;
    secondaryKey?: string;
    secondaryMin?: number;
    secondaryMax?: number;
    tertiaryKey?: string;
    tertiaryMin?: number;
    tertiaryMax?: number;
  };
  /** Optional minimum numeric readout threshold ensuring telemetry and verification never diverge */
  readoutCheck?: {
    telemetryLabel: string;
    minNumericValue: number;
    unit?: string;
  };
  /** Require user apparatus change away from untouched preset / reset state */
  requireManipulation?: boolean;
  /** Optional prediction-and-observation check required before practical credit is awarded */
  observationPrompt?: PracticalObservationPrompt;
  successObservation: string;
}

export interface MasteryQuestion {
  id: string;
  tier: TierLevel;
  scenarioPrompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  linkedTopicId?: string;
}

export interface CurriculumTopic {
  id: string; // e.g. 'B1', 'C4', 'P11'
  code: string; // e.g. '0610 B3', '0620 C4', '0625 P4.5'
  discipline: Discipline;
  title: string;
  subtitle: string;
  districtId: DistrictId;
  realLifeScenario: {
    location: string;
    everydayHook: string;
    practicalExample: string;
  };
  keyEquations: {
    latex: string;
    label: string;
    tier: TierLevel;
  }[];
  objectives: LearningObjective[];
  labArchetype: LabArchetype;
  labTitle: string;
  animationSummary: string;
  labPreset: Record<string, number>;
  experimentGoal: ExperimentGoal;
  masteryQuestions: MasteryQuestion[];
  /** Position in 3D Concept Constellation space */
  constellationPos: [number, number, number];
}

export interface SynapseLink {
  id: string;
  fromTopicId: string;
  toTopicId: string;
  bridgeTitle: string;
  mechanism: string;
  realWorldExample: string;
  districtId: DistrictId;
}

export type DistrictId =
  | 'harbour'
  | 'bakery'
  | 'clinic'
  | 'greenhouse'
  | 'microgrid'
  | 'observatory';

export interface QuestStage {
  id: string;
  stageNumber: number;
  title: string;
  discipline: Discipline;
  topicId: string;
  narrativeBrief: string;
  realWorldProblem: string;
  labInstruction: string;
  overrideGoal?: ExperimentGoal;
  completionInsight: string;
}

export interface SynapseWeaveChallenge {
  prompt: string;
  realLifeContext: string;
  /** Ordered sequence of 3 topic IDs forming the causal chain across disciplines */
  correctChain: [string, string, string];
  distractorTopicIds: string[];
  synthesisExplanation: string;
}

export interface DistrictQuest {
  id: string;
  districtId: DistrictId;
  title: string;
  crisisHeadline: string;
  npcName: string;
  npcRole: string;
  npcAvatarColor: string;
  worldPosition: [number, number, number];
  accentColor: string;
  summary: string;
  stages: QuestStage[];
  synapseChallenge: SynapseWeaveChallenge;
  xpReward: number;
}

export interface FieldHotspot {
  id: string;
  label: string;
  position: [number, number, number];
  discipline: Discipline;
  topicId: string;
  everydayObservation: string;
  sciencePrinciple: string;
}

export type GameViewMode =
  | 'title'
  | 'island'
  | 'quest-dialog'
  | 'lab'
  | 'constellation'
  | 'syllabus-codex';

export type ScannerLens = 'off' | 'biology' | 'chemistry' | 'physics' | 'synapse';
