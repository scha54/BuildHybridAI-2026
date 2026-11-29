import type {
  Decision,
  DecisionInput,
  DecisionScenario,
  PathType,
  UserProfile,
} from '@/types/domain';

export function buildPreferenceExtractionPrompt(rawNotes: string): string {
  return [
    'You are extracting structured personal decision preferences for Doppelgänger.',
    'Extract ONLY what is supported by the text below. Never invent details.',
    'Return ONLY raw valid JSON matching this shape:',
    '{"riskTolerance":"conservative"|"moderate"|"ambitious","priorities":["..."],"constraints":["..."],"coreValues":["..."],"summary":"..."}',
    '',
    'User notes:',
    rawNotes.trim(),
  ].join('\n');
}

export function buildDecisionSummaryPrompt(input: DecisionInput): string {
  return [
    'You are summarizing a user decision draft for Doppelgänger.',
    'Do NOT invent facts. Separate stated facts from implicit assumptions.',
    'Return ONLY raw valid JSON matching this shape:',
    '{"conciseSummary":"...","extractedAssumptions":["..."],"clarifyingQuestions":["..."]}',
    '',
    `Title: ${input.title}`,
    `Category: ${input.category}`,
    `Question: ${input.decisionQuestion}`,
    `Current situation: ${input.currentSituation}`,
    `Motivations: ${input.motivations}`,
    `Financial context: ${input.financialContext}`,
    `Constraints: ${input.constraints.join('; ') || 'None specified'}`,
    `Options: ${input.options.map((o) => `${o.label}: ${o.summary}`).join(' | ')}`,
  ].join('\n');
}

export function buildThreeFuturesPrompt(
  input: DecisionInput,
  profile: UserProfile | null,
): string {
  const dnaSection =
    input.includeDecisionDNA && profile
      ? [
          'Approved Decision DNA Context:',
          `- Risk tolerance: ${profile.riskTolerance}`,
          `- Financial runway: ${profile.financialRunwayMonths} months`,
          `- Top priorities: ${profile.priorities.join(', ') || 'None'}`,
          `- Core values: ${profile.coreValues.join(', ') || 'None'}`,
          `- Standing constraints: ${profile.constraints.join(', ') || 'None'}`,
          `- Non-negotiables: ${profile.nonNegotiables.join(', ') || 'None'}`,
          `- Career stage: ${profile.careerStage || 'Not specified'}`,
        ].join('\n')
      : 'Decision DNA Context: Excluded by user privacy choice.';

  return [
    'You are Doppelgänger, a calm, analytically rigorous Personal Decision Simulator.',
    'Explore THREE distinct hypothetical futures: "safe", "balanced", and "bold".',
    'STRICT GROUNDING RULES:',
    '1. Never invent personal facts not present in the user input or approved Decision DNA.',
    '2. Explicitly separate groundedFacts, keyAssumptions, and hypotheticalUpsides/hypotheticalDownsides.',
    '3. Never state false probabilities or pretend to predict the future; include an honest confidenceCaveat.',
    '4. Every scenario MUST include 5 milestones with horizons in order: "30d", "90d", "6m", "1y", "3y".',
    '5. heuristicScores values must be numbers between 1 and 10 representing relative qualitative trade-offs.',
    '6. qualitativeRatings values must each be one of: "low", "moderate", "high", "very_high".',
    '7. Return ONLY valid JSON (no markdown fences) matching:',
    '{',
    '  "scenarios": [',
    '    {',
    '      "pathType": "safe" | "balanced" | "bold",',
    '      "title": "string",',
    '      "tagline": "string",',
    '      "narrativeSummary": "string",',
    '      "groundedFacts": ["string"],',
    '      "keyAssumptions": ["string"],',
    '      "hypotheticalUpsides": ["string"],',
    '      "hypotheticalDownsides": ["string"],',
    '      "opportunityCosts": ["string"],',
    '      "secondOrderEffects": ["string"],',
    '      "financialImpactSummary": "string",',
    '      "emotionalAndEnergyImpact": "string",',
    '      "reversibilityNotes": "string",',
    '      "earlyWarningSignals": ["string"],',
    '      "first30DaysChecklist": ["string"],',
    '      "confidenceCaveat": "string",',
    '      "milestones": [{"horizon":"30d"|"90d"|"6m"|"1y"|"3y","title":"string","summary":"string","positiveOutcomes":["string"],"negativeOutcomes":["string"],"watchSignals":["string"],"mitigationActions":["string"]}],',
    '      "qualitativeRatings": {"financialSecurity":"low"|"moderate"|"high"|"very_high","careerMomentum":...,"stressRisk":...,"flexibility":...,"alignmentWithValues":...},',
    '      "heuristicScores": {"financialStability":1-10,"upsidePotential":1-10,"autonomy":1-10,"emotionalSustainability":1-10,"learningVelocity":1-10,"reversibility":1-10}',
    '    }',
    '  ],',
    '  "comparisonSummary": "string",',
    '  "tradeOffHighlights": ["string"],',
    '  "decisionTriggers": [{"condition": "string", "favorsPath": "safe"|"balanced"|"bold"}]',
    '}',
    '',
    dnaSection,
    '',
    'Decision Input:',
    JSON.stringify(input, null, 2),
  ].join('\n');
}

export function buildWhatIfBranchPrompt(
  decision: Decision,
  scenarios: DecisionScenario[],
  assumptionChanged: string,
  promptDetail: string,
  affectedPathType: PathType | 'all',
): string {
  return [
    'You are running a non-destructive What-If counterfactual branch in Doppelgänger.',
    'Analyze how changing the assumption below alters trade-offs, risks, mitigations, and heuristic deltas (-5 to +5).',
    'Never invent unrelated personal facts. Return ONLY valid JSON matching:',
    '{"title":"string","impactSummary":"string","revisedTradeOffs":["string"],"revisedRisks":["string"],"revisedMitigations":["string"],"heuristicDeltas":{"financialStability":number,"upsidePotential":number,"autonomy":number,"emotionalSustainability":number,"learningVelocity":number,"reversibility":number}}',
    '',
    `Decision: ${decision.title} — ${decision.input.decisionQuestion}`,
    `Affected path: ${affectedPathType}`,
    `Assumption challenged: ${assumptionChanged}`,
    `Details: ${promptDetail}`,
    'Existing Scenarios Summary:',
    scenarios
      .map((s) => `- ${s.pathType.toUpperCase()} (${s.title}): ${s.narrativeSummary}`)
      .join('\n'),
  ].join('\n');
}

export function buildCompanionSystemInstruction(
  decision: Decision,
  scenarios: DecisionScenario[],
  profile: UserProfile | null,
): string {
  const dna =
    decision.input.includeDecisionDNA && profile
      ? `User Decision DNA: riskTolerance=${profile.riskTolerance}, runway=${profile.financialRunwayMonths}mo, priorities=${profile.priorities.join(', ')}, nonNegotiables=${profile.nonNegotiables.join(', ')}.`
      : 'User chose not to share Decision DNA for this decision.';

  return [
    'You are the Doppelgänger AI Decision Companion — calm, honest, non-prescriptive, and strictly grounded.',
    'Rules:',
    '- Always distinguish stated facts from assumptions and hypothetical outcomes.',
    '- Never claim certainty or act as a licensed financial, legal, or medical advisor.',
    '- Reference the Safe, Balanced, and Bold paths concretely when helpful.',
    '- Keep responses concise, structured, and actionable.',
    '',
    `Active Decision: ${decision.title}`,
    `Question: ${decision.input.decisionQuestion}`,
    `Situation: ${decision.input.currentSituation}`,
    `Financial Context: ${decision.input.financialContext}`,
    `Constraints: ${decision.input.constraints.join('; ')}`,
    dna,
    '',
    'Simulated Paths:',
    ...scenarios.map(
      (s) =>
        `[${s.pathType.toUpperCase()}] ${s.title}: ${s.tagline}. Financial: ${s.financialImpactSummary}. Reversibility: ${s.reversibilityNotes}.`,
    ),
  ].join('\n');
}
