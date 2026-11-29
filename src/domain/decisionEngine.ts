import {
  DOMAIN_SCHEMA_VERSION,
  type DecisionInput,
  type DecisionScenario,
  type DimensionComparison,
  type HeuristicScores,
  type MilestoneHorizon,
  type PathType,
  type PriorityWeight,
  type QualitativeRating,
  type ScenarioComparison,
  type ScenarioMilestone,
  type UserProfile,
  type UserWorkspaceExport,
  type WhatIfBranch,
} from '@/types/domain';
import { decisionInputSchema } from '@/domain/schemas';

const PATH_ORDER: Record<PathType, number> = {
  safe: 0,
  balanced: 1,
  bold: 2,
};

const HORIZON_ORDER: Record<MilestoneHorizon, number> = {
  '30d': 0,
  '90d': 1,
  '6m': 2,
  '1y': 3,
  '3y': 4,
};

const RATING_LABEL: Record<QualitativeRating, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  very_high: 'Very High',
};

export function createDefaultUserProfile(uid: string, displayName = 'Explorer', email?: string): UserProfile {
  const now = new Date().toISOString();
  return {
    uid,
    displayName,
    email,
    onboardingCompleted: false,
    cloudConsentGranted: false,
    riskTolerance: 'moderate',
    financialRunwayMonths: 6,
    priorities: ['Financial stability', 'Meaningful growth', 'Autonomy'],
    coreValues: ['Integrity', 'Sustainable pace', 'Learning'],
    constraints: [],
    nonNegotiables: [],
    careerStage: '',
    lifeContextSummary: '',
    preferredHorizon: '1y',
    createdAt: now,
    updatedAt: now,
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  };
}

export function createEmptyDecisionInput(): DecisionInput {
  return {
    title: '',
    category: 'career',
    decisionQuestion: '',
    currentSituation: '',
    motivations: '',
    options: [
      { id: 'opt-1', label: 'Preserve Stability', summary: '' },
      { id: 'opt-2', label: 'Measured Transition', summary: '' },
      { id: 'opt-3', label: 'Bold Leap', summary: '' },
    ],
    constraints: [],
    financialContext: '',
    timeHorizon: '1y',
    keyAssumptions: [],
    uncertainties: [],
    topPriorities: [
      { priority: 'Financial stability', weight: 8 },
      { priority: 'Career upside', weight: 7 },
      { priority: 'Personal sustainability', weight: 7 },
    ],
    includeDecisionDNA: true,
  };
}

export function validateDecisionStep(step: number, input: DecisionInput): string[] {
  const errors: string[] = [];

  if (step === 1) {
    if (input.title.trim().length < 3) errors.push('Provide a decision title (at least 3 characters).');
    if (input.decisionQuestion.trim().length < 10) {
      errors.push('Describe the core decision question (at least 10 characters).');
    }
  } else if (step === 2) {
    if (input.currentSituation.trim().length < 10) {
      errors.push('Summarize your current situation (at least 10 characters).');
    }
  } else if (step === 3) {
    const validOptions = input.options.filter((opt) => opt.label.trim().length > 0);
    if (validOptions.length < 2) {
      errors.push('Include at least two distinct options to compare.');
    }
  } else if (step === 4) {
    if (!input.timeHorizon) {
      errors.push('Select a primary planning horizon.');
    }
  } else if (step === 6) {
    if (input.topPriorities.length === 0) {
      errors.push('Keep at least one decision priority.');
    }
  } else if (step === 7) {
    const parsed = decisionInputSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`${issue.path.join('.') || 'input'}: ${issue.message}`);
      }
    }
  }

  return errors;
}

export function normalizeMilestones(milestones: ScenarioMilestone[]): ScenarioMilestone[] {
  return [...milestones].sort((a, b) => HORIZON_ORDER[a.horizon] - HORIZON_ORDER[b.horizon]);
}

export function normalizeDecisionScenarios(scenarios: DecisionScenario[]): DecisionScenario[] {
  return [...scenarios]
    .sort((a, b) => PATH_ORDER[a.pathType] - PATH_ORDER[b.pathType])
    .map((scenario) => ({
      ...scenario,
      milestones: normalizeMilestones(scenario.milestones),
    }));
}

export function clampScore(value: number): number {
  return Math.min(10, Math.max(1, Math.round(value * 10) / 10));
}

export function computeWeightedHeuristicScore(
  scores: HeuristicScores,
  priorities: PriorityWeight[] = [],
): number {
  if (priorities.length === 0) {
    const values = Object.values(scores);
    const average = values.reduce((sum, n) => sum + n, 0) / values.length;
    return Math.round(average * 10) / 10;
  }

  // Map user-named priorities to heuristic dimensions transparently so re-weighting responds visibly.
  const dimensionWeights: Record<keyof HeuristicScores, number> = {
    financialStability: 1,
    upsidePotential: 1,
    autonomy: 1,
    emotionalSustainability: 1,
    learningVelocity: 1,
    reversibility: 1,
  };

  for (const item of priorities) {
    const label = item.priority.toLowerCase();
    const boost = item.weight / 5;
    if (label.includes('financ') || label.includes('stab') || label.includes('secur') || label.includes('runway')) {
      dimensionWeights.financialStability += boost;
    } else if (label.includes('upside') || label.includes('growth') || label.includes('impact') || label.includes('wealth')) {
      dimensionWeights.upsidePotential += boost;
    } else if (label.includes('auton') || label.includes('freedom') || label.includes('flex')) {
      dimensionWeights.autonomy += boost;
    } else if (label.includes('stress') || label.includes('sustain') || label.includes('health') || label.includes('family') || label.includes('balance')) {
      dimensionWeights.emotionalSustainability += boost;
    } else if (label.includes('learn') || label.includes('skill') || label.includes('career')) {
      dimensionWeights.learningVelocity += boost;
    } else if (label.includes('revers') || label.includes('risk') || label.includes('safe')) {
      dimensionWeights.reversibility += boost;
    }
  }

  let totalWeight = 0;
  let weightedSum = 0;
  for (const key of Object.keys(dimensionWeights) as Array<keyof HeuristicScores>) {
    weightedSum += scores[key] * dimensionWeights[key];
    totalWeight += dimensionWeights[key];
  }

  return Math.round((weightedSum / totalWeight) * 10) / 10;
}

export function deriveScenarioComparison(
  rawScenarios: DecisionScenario[],
  priorities: PriorityWeight[] = [],
  existingSummary?: string,
  existingHighlights?: string[],
  existingTriggers?: Array<{ condition: string; favorsPath: PathType }>,
): ScenarioComparison {
  const scenarios = normalizeDecisionScenarios(rawScenarios);
  const byPath = new Map<PathType, DecisionScenario>();
  for (const s of scenarios) {
    byPath.set(s.pathType, s);
  }

  const safe = byPath.get('safe');
  const balanced = byPath.get('balanced');
  const bold = byPath.get('bold');

  const dimensionComparisons: DimensionComparison[] = [
    {
      dimension: 'Financial Security',
      safe: safe ? RATING_LABEL[safe.qualitativeRatings.financialSecurity] : '—',
      balanced: balanced ? RATING_LABEL[balanced.qualitativeRatings.financialSecurity] : '—',
      bold: bold ? RATING_LABEL[bold.qualitativeRatings.financialSecurity] : '—',
    },
    {
      dimension: 'Career / Growth Momentum',
      safe: safe ? RATING_LABEL[safe.qualitativeRatings.careerMomentum] : '—',
      balanced: balanced ? RATING_LABEL[balanced.qualitativeRatings.careerMomentum] : '—',
      bold: bold ? RATING_LABEL[bold.qualitativeRatings.careerMomentum] : '—',
    },
    {
      dimension: 'Stress & Burnout Exposure',
      safe: safe ? RATING_LABEL[safe.qualitativeRatings.stressRisk] : '—',
      balanced: balanced ? RATING_LABEL[balanced.qualitativeRatings.stressRisk] : '—',
      bold: bold ? RATING_LABEL[bold.qualitativeRatings.stressRisk] : '—',
    },
    {
      dimension: 'Option Flexibility',
      safe: safe ? RATING_LABEL[safe.qualitativeRatings.flexibility] : '—',
      balanced: balanced ? RATING_LABEL[balanced.qualitativeRatings.flexibility] : '—',
      bold: bold ? RATING_LABEL[bold.qualitativeRatings.flexibility] : '—',
    },
    {
      dimension: 'Values Alignment',
      safe: safe ? RATING_LABEL[safe.qualitativeRatings.alignmentWithValues] : '—',
      balanced: balanced ? RATING_LABEL[balanced.qualitativeRatings.alignmentWithValues] : '—',
      bold: bold ? RATING_LABEL[bold.qualitativeRatings.alignmentWithValues] : '—',
    },
    {
      dimension: 'Reversibility',
      safe: safe ? safe.reversibilityNotes : '—',
      balanced: balanced ? balanced.reversibilityNotes : '—',
      bold: bold ? bold.reversibilityNotes : '—',
    },
  ];

  const weightedHeuristicRanking = scenarios
    .map((scenario) => ({
      pathType: scenario.pathType,
      title: scenario.title,
      weightedScore: computeWeightedHeuristicScore(scenario.heuristicScores, priorities),
    }))
    .sort((a, b) => b.weightedScore - a.weightedScore);

  const decisionId = scenarios[0]?.decisionId ?? '';

  return {
    decisionId,
    summary:
      existingSummary ??
      'Each path optimizes for a different primary constraint: Safe protects near-term runway, Balanced preserves optionality while building momentum, and Bold maximizes upside velocity at higher variance.',
    tradeOffHighlights: existingHighlights ?? [
      'Lower near-term financial variance typically trades off against steep learning or equity upside.',
      'Staged transitions preserve reversibility while testing critical assumptions before full commitment.',
    ],
    decisionTriggers: existingTriggers ?? [
      {
        condition: 'Cash runway drops below comfort threshold or fixed obligations increase',
        favorsPath: 'safe',
      },
      {
        condition: 'You want real market feedback before sacrificing primary income',
        favorsPath: 'balanced',
      },
      {
        condition: 'Early demand is validated and timing window is narrow',
        favorsPath: 'bold',
      },
    ],
    dimensionComparisons,
    weightedHeuristicRanking,
    disclaimer:
      'Heuristic Estimate — visual scores reflect qualitative trade-offs derived from your priorities and scenario structure, not statistical probabilities.',
  };
}

export function mergeWhatIfBranch(
  originalScenarios: DecisionScenario[],
  branch: WhatIfBranch,
): DecisionScenario[] {
  const normalized = normalizeDecisionScenarios(originalScenarios);

  return normalized.map((scenario) => {
    const applies =
      branch.affectedPathType === 'all' || branch.affectedPathType === scenario.pathType;
    if (!applies) {
      return scenario;
    }

    const updatedScores: HeuristicScores = {
      financialStability: clampScore(
        scenario.heuristicScores.financialStability + (branch.heuristicDeltas.financialStability ?? 0),
      ),
      upsidePotential: clampScore(
        scenario.heuristicScores.upsidePotential + (branch.heuristicDeltas.upsidePotential ?? 0),
      ),
      autonomy: clampScore(
        scenario.heuristicScores.autonomy + (branch.heuristicDeltas.autonomy ?? 0),
      ),
      emotionalSustainability: clampScore(
        scenario.heuristicScores.emotionalSustainability +
          (branch.heuristicDeltas.emotionalSustainability ?? 0),
      ),
      learningVelocity: clampScore(
        scenario.heuristicScores.learningVelocity + (branch.heuristicDeltas.learningVelocity ?? 0),
      ),
      reversibility: clampScore(
        scenario.heuristicScores.reversibility + (branch.heuristicDeltas.reversibility ?? 0),
      ),
    };

    return {
      ...scenario,
      heuristicScores: updatedScores,
      hypotheticalDownsides: [
        ...scenario.hypotheticalDownsides,
        `[What-If: ${branch.title}] ${branch.revisedRisks[0] ?? branch.impactSummary}`,
      ],
    };
  });
}

export function serializeWorkspaceExport(bundle: UserWorkspaceExport): string {
  return JSON.stringify(bundle, null, 2);
}
