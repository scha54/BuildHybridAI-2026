import { describe, expect, it } from 'vitest';
import {
  computeWeightedHeuristicScore,
  createDefaultUserProfile,
  createEmptyDecisionInput,
  deriveScenarioComparison,
  mergeWhatIfBranch,
  normalizeDecisionScenarios,
  serializeWorkspaceExport,
  validateDecisionStep,
} from '@/domain/decisionEngine';
import {
  generatedThreeFuturesResponseSchema,
  userProfileSchema,
} from '@/domain/schemas';
import {
  SAMPLE_DECISION,
  SAMPLE_SCENARIOS,
  SAMPLE_USER_PROFILE,
  SAMPLE_WHAT_IF_BRANCHES,
} from '@/domain/sampleDecision';

describe('Domain Schemas & Decision Engine', () => {
  it('validates the sample user profile and sample scenarios', () => {
    expect(userProfileSchema.safeParse(SAMPLE_USER_PROFILE).success).toBe(true);
    const threeFuturesCheck = generatedThreeFuturesResponseSchema.safeParse({
      scenarios: SAMPLE_SCENARIOS,
      comparisonSummary: 'Clear trade-offs across all three paths.',
      tradeOffHighlights: ['Runway vs speed', 'Security vs autonomy'],
      decisionTriggers: [
        { condition: 'Runway drops', favorsPath: 'safe' },
        { condition: 'Pilots convert', favorsPath: 'balanced' },
      ],
    });
    expect(threeFuturesCheck.success).toBe(true);
  });

  it('rejects malformed AI scenario payloads', () => {
    const malformed = generatedThreeFuturesResponseSchema.safeParse({
      scenarios: [{ pathType: 'safe', title: 'Incomplete' }],
      comparisonSummary: 'short',
      tradeOffHighlights: [],
      decisionTriggers: [],
    });
    expect(malformed.success).toBe(false);
  });

  it('validates decision wizard steps and catches missing fields', () => {
    const empty = createEmptyDecisionInput();
    expect(validateDecisionStep(1, empty).length).toBeGreaterThan(0);
    expect(validateDecisionStep(2, empty).length).toBeGreaterThan(0);
    expect(validateDecisionStep(3, empty)).toEqual([]);

    const validStep1 = {
      ...empty,
      title: 'Relocate for new role?',
      decisionQuestion: 'Should I move to Seattle for a staff engineering opportunity?',
    };
    expect(validateDecisionStep(1, validStep1)).toEqual([]);
  });

  it('normalizes scenario order (safe, balanced, bold) and milestone horizon order', () => {
    const reversed = [...SAMPLE_SCENARIOS].reverse().map((s) => ({
      ...s,
      milestones: [...s.milestones].reverse(),
    }));
    const normalized = normalizeDecisionScenarios(reversed);
    expect(normalized.map((s) => s.pathType)).toEqual(['safe', 'balanced', 'bold']);
    expect(normalized[0]?.milestones.map((m) => m.horizon)).toEqual(['30d', '90d', '6m', '1y', '3y']);
  });

  it('recomputes weighted heuristic scores when user priorities shift', () => {
    const safeScores = SAMPLE_SCENARIOS[0]!.heuristicScores;
    const boldScores = SAMPLE_SCENARIOS[2]!.heuristicScores;

    const stabilityFocus = [
      { priority: 'Financial stability', weight: 10 },
      { priority: 'Safety', weight: 10 },
    ];
    const autonomyFocus = [
      { priority: 'Autonomy & ownership', weight: 10 },
      { priority: 'Learning velocity', weight: 10 },
    ];

    expect(computeWeightedHeuristicScore(safeScores, stabilityFocus)).toBeGreaterThan(
      computeWeightedHeuristicScore(boldScores, stabilityFocus),
    );
    expect(computeWeightedHeuristicScore(boldScores, autonomyFocus)).toBeGreaterThan(
      computeWeightedHeuristicScore(safeScores, autonomyFocus),
    );
  });

  it('derives comparison matrix with explicit heuristic disclaimer', () => {
    const comparison = deriveScenarioComparison(SAMPLE_SCENARIOS, SAMPLE_DECISION.input.topPriorities);
    expect(comparison.dimensionComparisons.length).toBeGreaterThanOrEqual(5);
    expect(comparison.weightedHeuristicRanking).toHaveLength(3);
    expect(comparison.disclaimer).toMatch(/Heuristic Estimate/i);
  });

  it('applies what-if branches non-destructively while preserving original scenarios', () => {
    const originalBoldStability = SAMPLE_SCENARIOS[2]!.heuristicScores.financialStability;
    const branch = SAMPLE_WHAT_IF_BRANCHES[0]!;
    const branched = mergeWhatIfBranch(SAMPLE_SCENARIOS, branch);

    expect(SAMPLE_SCENARIOS[2]!.heuristicScores.financialStability).toBe(originalBoldStability);
    expect(branched[2]!.heuristicScores.financialStability).toBeLessThan(originalBoldStability);
    expect(branched[0]!.heuristicScores.financialStability).toBe(
      SAMPLE_SCENARIOS[0]!.heuristicScores.financialStability,
    );
  });

  it('creates default profile and serializes workspace export JSON', () => {
    const profile = createDefaultUserProfile('u-123', 'Alex', 'alex@example.com');
    expect(profile.cloudConsentGranted).toBe(false);
    const json = serializeWorkspaceExport({
      exportedAt: '2026-11-29T00:00:00.000Z',
      schemaVersion: 1,
      profile,
      decisions: [SAMPLE_DECISION],
      scenarios: SAMPLE_SCENARIOS,
      branches: SAMPLE_WHAT_IF_BRANCHES,
      journalEntries: [],
      conversations: [],
    });
    expect(JSON.parse(json).profile.uid).toBe('u-123');
  });
});
