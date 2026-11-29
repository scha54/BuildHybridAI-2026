import { z } from 'zod';
import { DOMAIN_SCHEMA_VERSION } from '@/types/domain';

export const riskToleranceSchema = z.enum(['conservative', 'moderate', 'ambitious']);
export const timeHorizonSchema = z.enum(['6m', '1y', '3y', '5y']);
export const milestoneHorizonSchema = z.enum(['30d', '90d', '6m', '1y', '3y']);
export const pathTypeSchema = z.enum(['safe', 'balanced', 'bold']);
export const decisionCategorySchema = z.enum([
  'career',
  'finance',
  'relocation',
  'education',
  'startup',
  'relationship',
  'lifestyle',
  'other',
]);
export const decisionStatusSchema = z.enum(['draft', 'simulating', 'completed', 'archived']);
export const qualitativeRatingSchema = z.enum(['low', 'moderate', 'high', 'very_high']);
export const inferenceSourceSchema = z.enum(['on_device', 'in_cloud', 'unknown']);
export const inferenceModeSchema = z.enum([
  'prefer_on_device',
  'only_on_device',
  'only_in_cloud',
  'prefer_in_cloud',
]);

export const inferenceMetadataSchema = z.object({
  taskName: z.string().min(1).max(120),
  modeUsed: inferenceModeSchema,
  actualSource: inferenceSourceSchema,
  modelId: z.string().min(1).max(120),
  latencyMs: z.number().min(0).max(600_000),
  fallbackUsed: z.boolean(),
  fallbackReason: z.string().max(400).optional(),
  timestamp: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const userProfileSchema = z.object({
  uid: z.string().min(1).max(128),
  displayName: z.string().min(1).max(120),
  email: z.string().email().max(240).optional(),
  onboardingCompleted: z.boolean(),
  cloudConsentGranted: z.boolean(),
  cloudConsentUpdatedAt: z.string().max(64).optional(),
  riskTolerance: riskToleranceSchema,
  financialRunwayMonths: z.number().min(0).max(240),
  priorities: z.array(z.string().min(1).max(80)).max(12),
  coreValues: z.array(z.string().min(1).max(80)).max(12),
  constraints: z.array(z.string().min(1).max(160)).max(12),
  nonNegotiables: z.array(z.string().min(1).max(160)).max(12),
  careerStage: z.string().max(160),
  lifeContextSummary: z.string().max(1500),
  preferredHorizon: timeHorizonSchema,
  createdAt: z.string().min(1).max(64),
  updatedAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const decisionOptionSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(160),
  summary: z.string().max(800),
});

export const priorityWeightSchema = z.object({
  priority: z.string().min(1).max(80),
  weight: z.number().int().min(1).max(10),
});

export const decisionInputSchema = z.object({
  title: z.string().min(3).max(180),
  category: decisionCategorySchema,
  decisionQuestion: z.string().min(10).max(500),
  currentSituation: z.string().min(10).max(2500),
  motivations: z.string().max(1500),
  options: z.array(decisionOptionSchema).min(2).max(6),
  constraints: z.array(z.string().min(1).max(200)).max(15),
  financialContext: z.string().max(1200),
  timeHorizon: timeHorizonSchema,
  keyAssumptions: z.array(z.string().min(1).max(240)).max(15),
  uncertainties: z.array(z.string().min(1).max(240)).max(15),
  topPriorities: z.array(priorityWeightSchema).min(1).max(8),
  aiSummary: z.string().max(1200).optional(),
  extractedAssumptions: z.array(z.string().max(240)).max(12).optional(),
  includeDecisionDNA: z.boolean(),
});

export const decisionSchema = z.object({
  id: z.string().min(1).max(128),
  uid: z.string().min(1).max(128),
  title: z.string().min(1).max(180),
  status: decisionStatusSchema,
  isSample: z.boolean().optional(),
  input: decisionInputSchema,
  preferredPath: pathTypeSchema.optional(),
  actualOutcomeSummary: z.string().max(2000).optional(),
  inferenceMeta: inferenceMetadataSchema.optional(),
  createdAt: z.string().min(1).max(64),
  updatedAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const scenarioMilestoneSchema = z.object({
  horizon: milestoneHorizonSchema,
  title: z.string().min(1).max(140),
  summary: z.string().min(1).max(1000),
  positiveOutcomes: z.array(z.string().min(1).max(280)).min(1).max(6),
  negativeOutcomes: z.array(z.string().min(1).max(280)).min(1).max(6),
  watchSignals: z.array(z.string().min(1).max(280)).min(1).max(6),
  mitigationActions: z.array(z.string().min(1).max(280)).min(1).max(6),
});

export const qualitativeRatingsSchema = z.object({
  financialSecurity: qualitativeRatingSchema,
  careerMomentum: qualitativeRatingSchema,
  stressRisk: qualitativeRatingSchema,
  flexibility: qualitativeRatingSchema,
  alignmentWithValues: qualitativeRatingSchema,
});

export const heuristicScoresSchema = z.object({
  financialStability: z.number().min(1).max(10),
  upsidePotential: z.number().min(1).max(10),
  autonomy: z.number().min(1).max(10),
  emotionalSustainability: z.number().min(1).max(10),
  learningVelocity: z.number().min(1).max(10),
  reversibility: z.number().min(1).max(10),
});

export const generatedScenarioPayloadSchema = z.object({
  pathType: pathTypeSchema,
  title: z.string().min(2).max(120),
  tagline: z.string().min(4).max(220),
  narrativeSummary: z.string().min(20).max(2000),
  groundedFacts: z.array(z.string().min(1).max(320)).min(1).max(8),
  keyAssumptions: z.array(z.string().min(1).max(320)).min(1).max(8),
  hypotheticalUpsides: z.array(z.string().min(1).max(320)).min(1).max(8),
  hypotheticalDownsides: z.array(z.string().min(1).max(320)).min(1).max(8),
  opportunityCosts: z.array(z.string().min(1).max(320)).min(1).max(6),
  secondOrderEffects: z.array(z.string().min(1).max(320)).min(1).max(6),
  financialImpactSummary: z.string().min(5).max(800),
  emotionalAndEnergyImpact: z.string().min(5).max(800),
  reversibilityNotes: z.string().min(5).max(800),
  earlyWarningSignals: z.array(z.string().min(1).max(280)).min(1).max(6),
  first30DaysChecklist: z.array(z.string().min(1).max(280)).min(1).max(8),
  confidenceCaveat: z.string().min(5).max(500),
  milestones: z.array(scenarioMilestoneSchema).min(3).max(5),
  qualitativeRatings: qualitativeRatingsSchema,
  heuristicScores: heuristicScoresSchema,
});

export const decisionScenarioSchema = generatedScenarioPayloadSchema.extend({
  id: z.string().min(1).max(128),
  decisionId: z.string().min(1).max(128),
  uid: z.string().min(1).max(128),
  inferenceMeta: inferenceMetadataSchema.optional(),
  createdAt: z.string().min(1).max(64),
  updatedAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const generatedThreeFuturesResponseSchema = z.object({
  scenarios: z.array(generatedScenarioPayloadSchema).length(3),
  comparisonSummary: z.string().min(10).max(1200),
  tradeOffHighlights: z.array(z.string().min(1).max(320)).min(2).max(6),
  decisionTriggers: z
    .array(
      z.object({
        condition: z.string().min(3).max(280),
        favorsPath: pathTypeSchema,
      }),
    )
    .min(2)
    .max(6),
});

export const generatedWhatIfResponseSchema = z.object({
  title: z.string().min(2).max(140),
  impactSummary: z.string().min(10).max(1400),
  revisedTradeOffs: z.array(z.string().min(1).max(320)).min(1).max(6),
  revisedRisks: z.array(z.string().min(1).max(320)).min(1).max(6),
  revisedMitigations: z.array(z.string().min(1).max(320)).min(1).max(6),
  heuristicDeltas: z.object({
    financialStability: z.number().min(-5).max(5).optional(),
    upsidePotential: z.number().min(-5).max(5).optional(),
    autonomy: z.number().min(-5).max(5).optional(),
    emotionalSustainability: z.number().min(-5).max(5).optional(),
    learningVelocity: z.number().min(-5).max(5).optional(),
    reversibility: z.number().min(-5).max(5).optional(),
  }),
});

export const whatIfBranchSchema = z.object({
  id: z.string().min(1).max(128),
  decisionId: z.string().min(1).max(128),
  uid: z.string().min(1).max(128),
  title: z.string().min(1).max(140),
  assumptionChanged: z.string().min(1).max(300),
  promptDetail: z.string().min(1).max(1000),
  affectedPathType: z.union([pathTypeSchema, z.literal('all')]),
  impactSummary: z.string().min(1).max(1500),
  revisedTradeOffs: z.array(z.string().min(1).max(320)).max(6),
  revisedRisks: z.array(z.string().min(1).max(320)).max(6),
  revisedMitigations: z.array(z.string().min(1).max(320)).max(6),
  heuristicDeltas: heuristicScoresSchema.partial(),
  inferenceMeta: inferenceMetadataSchema.optional(),
  createdAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const journalEntrySchema = z.object({
  id: z.string().min(1).max(128),
  decisionId: z.string().min(1).max(128),
  uid: z.string().min(1).max(128),
  entryType: z.enum(['reflection', 'preference', 'outcome']),
  title: z.string().min(1).max(160),
  content: z.string().min(1).max(4000),
  selectedPath: pathTypeSchema.optional(),
  confidenceLevel: z.number().int().min(1).max(5).optional(),
  createdAt: z.string().min(1).max(64),
  updatedAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const aiChatMessageSchema = z.object({
  id: z.string().min(1).max(128),
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(8000),
  createdAt: z.string().min(1).max(64),
  inferenceMeta: inferenceMetadataSchema.optional(),
});

export const aiConversationSchema = z.object({
  id: z.string().min(1).max(128),
  decisionId: z.string().min(1).max(128),
  uid: z.string().min(1).max(128),
  title: z.string().min(1).max(160),
  messages: z.array(aiChatMessageSchema).max(100),
  createdAt: z.string().min(1).max(64),
  updatedAt: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive().default(DOMAIN_SCHEMA_VERSION),
});

export const preferenceExtractionResultSchema = z.object({
  riskTolerance: riskToleranceSchema.optional(),
  priorities: z.array(z.string().min(1).max(100)).max(8),
  constraints: z.array(z.string().min(1).max(180)).max(8),
  coreValues: z.array(z.string().min(1).max(100)).max(8),
  summary: z.string().min(4).max(600),
});

export const decisionSummaryResultSchema = z.object({
  conciseSummary: z.string().min(10).max(800),
  extractedAssumptions: z.array(z.string().min(1).max(240)).max(8),
  clarifyingQuestions: z.array(z.string().min(1).max(240)).max(5),
});
