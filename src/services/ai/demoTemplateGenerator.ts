import {
  DOMAIN_SCHEMA_VERSION,
  type Decision,
  type DecisionInput,
  type DecisionScenario,
  type DecisionSummaryResult,
  type InferenceMetadata,
  type PathType,
  type PreferenceExtractionResult,
  type UserProfile,
  type WhatIfBranch,
} from '@/types/domain';
import { createId } from '@/lib/utils';
import { recordAITelemetry } from '@/services/ai/telemetryStore';

function createOfflineTemplateMeta(taskName: string): InferenceMetadata {
  const meta: InferenceMetadata = {
    taskName,
    modeUsed: 'prefer_on_device',
    actualSource: 'unknown',
    modelId: 'offline-demo-template',
    latencyMs: 12,
    fallbackUsed: false,
    fallbackReason: 'Offline Demo Template used (Firebase AI Logic not configured or skipped).',
    timestamp: new Date().toISOString(),
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  };
  recordAITelemetry(meta);
  return meta;
}

export function extractPreferencesOfflineTemplate(rawNotes: string): {
  data: PreferenceExtractionResult;
  inferenceMeta: InferenceMetadata;
} {
  const lower = rawNotes.toLowerCase();
  const riskTolerance =
    lower.includes('safe') || lower.includes('conservative') || lower.includes('protect')
      ? 'conservative'
      : lower.includes('aggressive') || lower.includes('bold') || lower.includes('all-in')
        ? 'ambitious'
        : 'moderate';

  const sentences = rawNotes
    .split(/[\n.;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);

  return {
    data: {
      riskTolerance,
      priorities: sentences.slice(0, 3).map((s) => s.slice(0, 70)),
      constraints: sentences.filter((s) => /must|cannot|need|limit|month|budget/i.test(s)).slice(0, 3),
      coreValues: ['Clarity', 'Sustainable pace', 'Agency'],
      summary: `Offline template summary (${riskTolerance} posture) derived directly from your notes.`,
    },
    inferenceMeta: createOfflineTemplateMeta('extract_preferences'),
  };
}

export function summarizeDecisionOfflineTemplate(input: DecisionInput): {
  data: DecisionSummaryResult;
  inferenceMeta: InferenceMetadata;
} {
  return {
    data: {
      conciseSummary: `${input.title}: ${input.decisionQuestion} (${input.options.length} options across a ${input.timeHorizon} horizon).`,
      extractedAssumptions:
        input.keyAssumptions.length > 0
          ? input.keyAssumptions
          : [
              'Current financial runway estimate remains accurate during transition.',
              'Primary external market conditions stay broadly stable.',
            ],
      clarifyingQuestions: [
        'What concrete checkpoint at 90 days would cause you to reverse or adjust course?',
        'Which single constraint is truly non-negotiable versus negotiable?',
      ],
    },
    inferenceMeta: createOfflineTemplateMeta('summarize_decision'),
  };
}

export function generateThreeFuturesOfflineTemplate(
  uid: string,
  decisionId: string,
  input: DecisionInput,
  profile: UserProfile | null,
): {
  scenarios: DecisionScenario[];
  inferenceMeta: InferenceMetadata;
} {
  const now = new Date().toISOString();
  const inferenceMeta = createOfflineTemplateMeta('generate_three_futures');
  const firstConstraint = input.constraints[0] ?? 'Keep core financial obligations protected';
  const runwayText = profile
    ? `${profile.financialRunwayMonths} months stated runway`
    : input.financialContext || 'Stated financial context';

  const buildPath = (
    pathType: PathType,
    title: string,
    tagline: string,
    narrativeSummary: string,
    scores: DecisionScenario['heuristicScores'],
    ratings: DecisionScenario['qualitativeRatings'],
  ): DecisionScenario => ({
    id: pathType,
    decisionId,
    uid,
    pathType,
    title,
    tagline,
    narrativeSummary,
    groundedFacts: [
      `Decision question: ${input.decisionQuestion}`,
      `Financial context: ${runwayText}`,
      `Primary constraint: ${firstConstraint}`,
    ],
    keyAssumptions:
      input.keyAssumptions.length > 0
        ? input.keyAssumptions.slice(0, 3)
        : ['Stated timeline and financial constraints remain accurate over the next 12 months.'],
    hypotheticalUpsides: [
      pathType === 'safe'
        ? 'Protects baseline stability and builds reserve.'
        : pathType === 'balanced'
          ? 'Tests real-world traction before full irreversible commitment.'
          : 'Unlocks maximum speed, autonomy, and asymmetric upside.',
    ],
    hypotheticalDownsides: [
      pathType === 'safe'
        ? 'Slower pace toward ambitious long-term goals.'
        : pathType === 'balanced'
          ? 'Requires disciplined timeboxing across competing commitments.'
          : 'Higher short-term volatility and thinner safety margin.',
    ],
    opportunityCosts: [
      pathType === 'bold'
        ? 'Immediate baseline income/predictability foregone.'
        : 'Full-speed single-threaded commitment delayed.',
    ],
    secondOrderEffects: [
      'Early feedback loops compound confidence and sharpen future decision criteria.',
    ],
    financialImpactSummary: `Modeled against your stated context (${runwayText}) — offline template summary.`,
    emotionalAndEnergyImpact:
      pathType === 'safe'
        ? 'Lower financial anxiety; watch for stagnation risk.'
        : pathType === 'balanced'
          ? 'Balanced urgency with structured safety gates.'
          : 'High energy autonomy paired with acute uncertainty pressure.',
    reversibilityNotes:
      pathType === 'bold'
        ? 'Requires an explicit fallback trigger to keep reversal clean.'
        : 'High reversibility within the first 90 days.',
    earlyWarningSignals: ['Key milestone missed twice in a row', 'Burn or stress exceeds threshold'],
    first30DaysChecklist: [
      'Write down objective 90-day success and stop triggers.',
      'Validate the riskiest assumption with low-cost evidence.',
      'Protect your top non-negotiable constraint on your calendar.',
    ],
    confidenceCaveat:
      'Generated using Doppelgänger Offline Demo Template (not live Gemini inference). Configure Firebase AI Logic for live personalized synthesis.',
    milestones: (['30d', '90d', '6m', '1y', '3y'] as const).map((horizon) => ({
      horizon,
      title: `${horizon.toUpperCase()} Checkpoint — ${pathType.toUpperCase()}`,
      summary: `Structured ${horizon} review for "${input.title}" under the ${pathType} posture.`,
      positiveOutcomes: ['Clearer evidence on primary assumptions'],
      negativeOutcomes: ['Potential friction if assumptions weaken'],
      watchSignals: ['Progress against primary constraint'],
      mitigationActions: ['Review journal & recalibrate priority weights'],
    })),
    qualitativeRatings: ratings,
    heuristicScores: scores,
    inferenceMeta,
    createdAt: now,
    updatedAt: now,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  });

  return {
    scenarios: [
      buildPath(
        'safe',
        `Safe Path: ${input.options[0]?.label ?? 'Preserve Stability'}`,
        'Protect downside and compound optionality deliberately.',
        `Prioritizes protecting "${firstConstraint}" while steadily preparing optionality around "${input.title}".`,
        {
          financialStability: 9,
          upsidePotential: 5.5,
          autonomy: 5.5,
          emotionalSustainability: 8.5,
          learningVelocity: 6.5,
          reversibility: 9.2,
        },
        {
          financialSecurity: 'very_high',
          careerMomentum: 'moderate',
          stressRisk: 'low',
          flexibility: 'high',
          alignmentWithValues: 'moderate',
        },
      ),
      buildPath(
        'balanced',
        `Balanced Path: ${input.options[1]?.label ?? 'Staged Transition'}`,
        'Stage commitment behind measurable validation gates.',
        `Uses staged milestones to test "${input.keyAssumptions[0] ?? 'your primary assumption'}" before risking full commitment.`,
        {
          financialStability: 7.8,
          upsidePotential: 8.1,
          autonomy: 7.6,
          emotionalSustainability: 7.4,
          learningVelocity: 8.3,
          reversibility: 8.4,
        },
        {
          financialSecurity: 'high',
          careerMomentum: 'high',
          stressRisk: 'moderate',
          flexibility: 'very_high',
          alignmentWithValues: 'high',
        },
      ),
      buildPath(
        'bold',
        `Bold Path: ${input.options[2]?.label ?? input.options[1]?.label ?? 'Full Commitment'}`,
        'Commit decisively to maximize learning speed and asymmetric upside.',
        `Focuses 100% momentum on "${input.title}" while tracking strict early-warning guardrails.`,
        {
          financialStability: 4.5,
          upsidePotential: 9.4,
          autonomy: 9.5,
          emotionalSustainability: 5.8,
          learningVelocity: 9.6,
          reversibility: 5.5,
        },
        {
          financialSecurity: 'low',
          careerMomentum: 'very_high',
          stressRisk: 'high',
          flexibility: 'moderate',
          alignmentWithValues: 'high',
        },
      ),
    ],
    inferenceMeta,
  };
}

export function generateWhatIfOfflineTemplate(
  uid: string,
  decision: Decision,
  assumptionChanged: string,
  promptDetail: string,
  affectedPathType: PathType | 'all',
): { branch: WhatIfBranch; inferenceMeta: InferenceMetadata } {
  const inferenceMeta = createOfflineTemplateMeta('generate_what_if_branch');
  return {
    branch: {
      id: createId('branch'),
      decisionId: decision.id,
      uid,
      title: `What if: ${assumptionChanged.slice(0, 90)}`,
      assumptionChanged,
      promptDetail,
      affectedPathType,
      impactSummary: `Offline Demo Template analysis for "${decision.title}": shifting "${assumptionChanged}" increases sensitivity on ${affectedPathType.toUpperCase()} execution margins and rewards preserving reversible milestones.`,
      revisedTradeOffs: [
        'Greater value placed on preserving liquid buffer and modular milestones.',
        'Lower tolerance for unvalidated fixed commitments.',
      ],
      revisedRisks: ['Extended timeline before assumption settles into confirmed reality.'],
      revisedMitigations: ['Add an explicit 60-day check-in before scaling burn or commitment.'],
      heuristicDeltas: {
        financialStability: -1.2,
        emotionalSustainability: -0.8,
        reversibility: -0.5,
      },
      inferenceMeta,
      createdAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    },
    inferenceMeta,
  };
}

export function generateCompanionOfflineReply(
  decision: Decision,
  message: string,
): { content: string; inferenceMeta: InferenceMetadata } {
  const inferenceMeta = createOfflineTemplateMeta('companion_chat');
  return {
    content: [
      `Offline Demo Companion response regarding "${decision.title}":`,
      '',
      `You asked: "${message.trim()}"`,
      '- **Grounded Fact:** Your stated planning horizon is `' +
        decision.input.timeHorizon +
        '` with ' +
        decision.input.options.length +
        ' options.',
      '- **Trade-off Lens:** Compare whether your key assumptions (' +
        (decision.input.keyAssumptions[0] ?? 'listed in the wizard') +
        ') can be tested cheaply under the Balanced path before accepting Bold downside.',
      '',
      '_Note: Configure Firebase AI Logic + cloud consent to chat with live Gemini 3+ models._',
    ].join('\n'),
    inferenceMeta,
  };
}
