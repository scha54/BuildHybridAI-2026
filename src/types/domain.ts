export const DOMAIN_SCHEMA_VERSION = 1 as const;

export type RiskTolerance = 'conservative' | 'moderate' | 'ambitious';
export type TimeHorizon = '6m' | '1y' | '3y' | '5y';
export type MilestoneHorizon = '30d' | '90d' | '6m' | '1y' | '3y';
export type PathType = 'safe' | 'balanced' | 'bold';
export type DecisionCategory =
  | 'career'
  | 'finance'
  | 'relocation'
  | 'education'
  | 'startup'
  | 'relationship'
  | 'lifestyle'
  | 'other';
export type DecisionStatus = 'draft' | 'simulating' | 'completed' | 'archived';
export type QualitativeRating = 'low' | 'moderate' | 'high' | 'very_high';
export type InferenceSourceLabel = 'on_device' | 'in_cloud' | 'unknown';
export type InferenceModeLabel =
  | 'prefer_on_device'
  | 'only_on_device'
  | 'only_in_cloud'
  | 'prefer_in_cloud';

export interface InferenceMetadata {
  taskName: string;
  modeUsed: InferenceModeLabel;
  actualSource: InferenceSourceLabel;
  modelId: string;
  latencyMs: number;
  fallbackUsed: boolean;
  fallbackReason?: string;
  timestamp: string;
  schemaVersion: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  onboardingCompleted: boolean;
  cloudConsentGranted: boolean;
  cloudConsentUpdatedAt?: string;
  riskTolerance: RiskTolerance;
  financialRunwayMonths: number;
  priorities: string[];
  coreValues: string[];
  constraints: string[];
  nonNegotiables: string[];
  careerStage: string;
  lifeContextSummary: string;
  preferredHorizon: TimeHorizon;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface DecisionOption {
  id: string;
  label: string;
  summary: string;
}

export interface PriorityWeight {
  priority: string;
  weight: number;
}

export interface DecisionInput {
  title: string;
  category: DecisionCategory;
  decisionQuestion: string;
  currentSituation: string;
  motivations: string;
  options: DecisionOption[];
  constraints: string[];
  financialContext: string;
  timeHorizon: TimeHorizon;
  keyAssumptions: string[];
  uncertainties: string[];
  topPriorities: PriorityWeight[];
  aiSummary?: string;
  extractedAssumptions?: string[];
  includeDecisionDNA: boolean;
}

export interface Decision {
  id: string;
  uid: string;
  title: string;
  status: DecisionStatus;
  isSample?: boolean;
  input: DecisionInput;
  preferredPath?: PathType;
  actualOutcomeSummary?: string;
  inferenceMeta?: InferenceMetadata;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface ScenarioMilestone {
  horizon: MilestoneHorizon;
  title: string;
  summary: string;
  positiveOutcomes: string[];
  negativeOutcomes: string[];
  watchSignals: string[];
  mitigationActions: string[];
}

export interface QualitativeRatings {
  financialSecurity: QualitativeRating;
  careerMomentum: QualitativeRating;
  stressRisk: QualitativeRating;
  flexibility: QualitativeRating;
  alignmentWithValues: QualitativeRating;
}

export interface HeuristicScores {
  financialStability: number;
  upsidePotential: number;
  autonomy: number;
  emotionalSustainability: number;
  learningVelocity: number;
  reversibility: number;
}

export interface DecisionScenario {
  id: string;
  decisionId: string;
  uid: string;
  pathType: PathType;
  title: string;
  tagline: string;
  narrativeSummary: string;
  groundedFacts: string[];
  keyAssumptions: string[];
  hypotheticalUpsides: string[];
  hypotheticalDownsides: string[];
  opportunityCosts: string[];
  secondOrderEffects: string[];
  financialImpactSummary: string;
  emotionalAndEnergyImpact: string;
  reversibilityNotes: string;
  earlyWarningSignals: string[];
  first30DaysChecklist: string[];
  confidenceCaveat: string;
  milestones: ScenarioMilestone[];
  qualitativeRatings: QualitativeRatings;
  heuristicScores: HeuristicScores;
  inferenceMeta?: InferenceMetadata;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface DimensionComparison {
  dimension: string;
  safe: string;
  balanced: string;
  bold: string;
}

export interface DecisionTrigger {
  condition: string;
  favorsPath: PathType;
}

export interface ScenarioComparison {
  decisionId: string;
  summary: string;
  tradeOffHighlights: string[];
  decisionTriggers: DecisionTrigger[];
  dimensionComparisons: DimensionComparison[];
  weightedHeuristicRanking: Array<{
    pathType: PathType;
    title: string;
    weightedScore: number;
  }>;
  disclaimer: string;
}

export interface WhatIfBranch {
  id: string;
  decisionId: string;
  uid: string;
  title: string;
  assumptionChanged: string;
  promptDetail: string;
  affectedPathType: PathType | 'all';
  impactSummary: string;
  revisedTradeOffs: string[];
  revisedRisks: string[];
  revisedMitigations: string[];
  heuristicDeltas: Partial<HeuristicScores>;
  inferenceMeta?: InferenceMetadata;
  createdAt: string;
  schemaVersion: number;
}

export type JournalEntryType = 'reflection' | 'preference' | 'outcome';

export interface JournalEntry {
  id: string;
  decisionId: string;
  uid: string;
  entryType: JournalEntryType;
  title: string;
  content: string;
  selectedPath?: PathType;
  confidenceLevel?: number;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  inferenceMeta?: InferenceMetadata;
}

export interface AIConversation {
  id: string;
  decisionId: string;
  uid: string;
  title: string;
  messages: AIChatMessage[];
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface PreferenceExtractionResult {
  riskTolerance?: RiskTolerance;
  priorities: string[];
  constraints: string[];
  coreValues: string[];
  summary: string;
}

export interface DecisionSummaryResult {
  conciseSummary: string;
  extractedAssumptions: string[];
  clarifyingQuestions: string[];
}

export interface UserWorkspaceExport {
  exportedAt: string;
  schemaVersion: number;
  profile: UserProfile | null;
  decisions: Decision[];
  scenarios: DecisionScenario[];
  branches: WhatIfBranch[];
  journalEntries: JournalEntry[];
  conversations: AIConversation[];
}
