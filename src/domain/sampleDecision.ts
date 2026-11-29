import {
  DOMAIN_SCHEMA_VERSION,
  type AIConversation,
  type Decision,
  type DecisionScenario,
  type JournalEntry,
  type ScenarioComparison,
  type UserProfile,
  type WhatIfBranch,
} from '@/types/domain';
import { deriveScenarioComparison } from '@/domain/decisionEngine';

export const SAMPLE_UID = 'demo-explorer';
export const SAMPLE_DECISION_ID = 'sample-ai-startup-leap';

export const SAMPLE_USER_PROFILE: UserProfile = {
  uid: SAMPLE_UID,
  displayName: 'Maya Lin (Sample Persona)',
  onboardingCompleted: true,
  cloudConsentGranted: false,
  riskTolerance: 'moderate',
  financialRunwayMonths: 9,
  priorities: ['Autonomy & ownership', '12-month financial safety', 'Accelerated AI learning'],
  coreValues: ['Intellectual honesty', 'Sustainable craft', 'Long-term agency'],
  constraints: ['9 months liquid savings', '$3,400/mo fixed living expenses', 'No external dependents'],
  nonNegotiables: ['Keep at least 4 months emergency reserve untouched'],
  careerStage: 'Senior Product Engineer (6 years experience)',
  lifeContextSummary:
    'Fictional sample persona exploring whether to leave a stable senior engineering role to build a B2B workflow AI startup.',
  preferredHorizon: '1y',
  createdAt: '2026-11-01T09:00:00.000Z',
  updatedAt: '2026-11-15T10:30:00.000Z',
  schemaVersion: DOMAIN_SCHEMA_VERSION,
};

export const SAMPLE_DECISION: Decision = {
  id: SAMPLE_DECISION_ID,
  uid: SAMPLE_UID,
  title: 'Should I leave my stable job to build an AI startup?',
  status: 'completed',
  isSample: true,
  preferredPath: 'balanced',
  input: {
    title: 'Should I leave my stable job to build an AI startup?',
    category: 'startup',
    decisionQuestion:
      'Should I resign from my senior engineering role now to pursue an AI developer-tools startup full-time, transition via a staged nights-and-weekends bridge, or stay and pursue an internal AI lead track?',
    currentSituation:
      'I earn $185k base + equity at a stable mid-stage SaaS company. I have 9 months of liquid runway ($30k accessible, keeping $12k untouched reserve) and an early prototype with 3 design-partner calls lined up.',
    motivations:
      'I want greater product ownership, faster learning velocity, and asymmetric upside without risking irreversible financial distress.',
    options: [
      {
        id: 'opt-safe',
        label: 'Stay & Lead Internal AI Initiative',
        summary: 'Keep full salary, pitch an internal AI tooling squad, and build optionality with zero runway burn.',
      },
      {
        id: 'opt-balanced',
        label: '6-Month Staged Bridge & Design Partners',
        summary: 'Negotiate 4-day week or scoped role, validate 2 paid pilots first, then resign only on traction triggers.',
      },
      {
        id: 'opt-bold',
        label: 'Resign Now & Build Full-Time',
        summary: 'Give notice within 30 days, commit 100% to customer discovery and MVP shipping on 9-month runway.',
      },
    ],
    constraints: [
      'Protect $12k emergency reserve untouched',
      'Monthly burn cannot exceed $3,400',
      'Respect employer IP / conflict-of-interest boundaries',
    ],
    financialContext: '9 months total savings ($30k liquid, $12k strict emergency floor = $18k operational runway).',
    timeHorizon: '1y',
    keyAssumptions: [
      'At least 2 of 3 design partners have urgent budget for workflow automation',
      'I can re-enter senior engineering hiring within 3 months if needed',
    ],
    uncertainties: [
      'Enterprise sales cycles may exceed 4–6 months',
      'Employer IP review could restrict side-project overlap',
    ],
    topPriorities: [
      { priority: 'Financial stability', weight: 8 },
      { priority: 'Career upside & ownership', weight: 8 },
      { priority: 'Learning velocity', weight: 9 },
      { priority: 'Personal sustainability', weight: 7 },
    ],
    aiSummary:
      'A classic asymmetric career fork balancing $18k operational runway against early B2B design-partner momentum.',
    extractedAssumptions: [
      'Design-partner interest translates into paid pilots within 90 days',
      'Senior engineering market re-entry remains resilient over 12 months',
    ],
    includeDecisionDNA: true,
  },
  inferenceMeta: {
    taskName: 'generate_three_futures',
    modeUsed: 'only_in_cloud',
    actualSource: 'in_cloud',
    modelId: 'sample-precomputed-fixture',
    latencyMs: 0,
    fallbackUsed: false,
    timestamp: '2026-11-15T10:35:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
  createdAt: '2026-11-15T10:30:00.000Z',
  updatedAt: '2026-11-15T10:35:00.000Z',
  schemaVersion: DOMAIN_SCHEMA_VERSION,
};

export const SAMPLE_SCENARIOS: DecisionScenario[] = [
  {
    id: 'safe',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    pathType: 'safe',
    title: 'Safe Path: Internal AI Anchor',
    tagline: 'Compound financial safety and domain authority inside your current company.',
    narrativeSummary:
      'You remain in your senior engineering seat while pitching an internal AI productivity charter. Your $30k reserve grows rather than shrinks, and you gain enterprise AI architecture experience on company time, though equity upside and full autonomy remain bounded.',
    groundedFacts: [
      'Preserves $185k salary and existing equity vesting schedule.',
      'Keeps $12k emergency reserve and $18k operational savings intact.',
    ],
    keyAssumptions: [
      'Leadership approves an internal AI tooling charter within 60–90 days.',
      'Internal scope satisfies your itch for ownership for at least 12 months.',
    ],
    hypotheticalUpsides: [
      'Zero personal runway stress while shipping production AI features at enterprise scale.',
      'Stronger resume signal if you launch a company 12–18 months later with larger savings.',
    ],
    hypotheticalDownsides: [
      'Bureaucratic prioritization may slow iteration speed compared to an independent startup.',
      'Persistent regret if a competitor captures your specific market wedge this year.',
    ],
    opportunityCosts: [
      'Delayed independent founder learning curve and customer-facing sales reps.',
      'Capped upside compared to owning founder equity.',
    ],
    secondOrderEffects: [
      'Accumulating 15+ months of savings unlocks much calmer founder optionality next year.',
    ],
    financialImpactSummary:
      'Cashflow positive every month; runway expands from 9 months toward 14+ months over 1 year.',
    emotionalAndEnergyImpact:
      'Low financial anxiety, moderate risk of restlessness if internal politics stall execution.',
    reversibilityNotes: 'Highly reversible — you can still resign in 6 or 12 months from a stronger balance sheet.',
    earlyWarningSignals: [
      'Internal AI charter is deferred twice in quarterly planning.',
      'You feel disengaged despite stable compensation.',
    ],
    first30DaysChecklist: [
      'Draft a crisp 2-page internal AI tooling proposal with measurable ROI.',
      'Automate monthly savings transfer to expand founder runway.',
      'Set a 90-day satisfaction checkpoint on your calendar.',
    ],
    confidenceCaveat:
      'Hypothetical exploration grounded in your stated compensation and runway — not a guarantee of internal promotion.',
    milestones: [
      {
        horizon: '30d',
        title: 'Internal Charter Proposal',
        summary: 'Pitch internal AI workflow initiative while reviewing IP policy.',
        positiveOutcomes: ['Immediate income stability', 'Clear stakeholder alignment test'],
        negativeOutcomes: ['May expose lack of executive sponsorship'],
        watchSignals: ['VP engineering sponsor response'],
        mitigationActions: ['Define a 6-week internal proof-of-concept'],
      },
      {
        horizon: '90d',
        title: 'First Production Pilot',
        summary: 'Ship internal AI workflow tool and measure team adoption.',
        positiveOutcomes: ['Portfolio case study', 'Savings reserve grows by ~$6k'],
        negativeOutcomes: ['Slower shipping cadence due to compliance reviews'],
        watchSignals: ['Weekly active internal users'],
        mitigationActions: ['Negotiate dedicated 20% innovation sprint time'],
      },
      {
        horizon: '6m',
        title: 'Scope vs. Restlessness Check',
        summary: 'Evaluate whether internal ownership satisfies long-term ambitions.',
        positiveOutcomes: ['12+ months liquid runway achieved'],
        negativeOutcomes: ['Opportunity cost if external market moves rapidly'],
        watchSignals: ['Energy level on Monday mornings'],
        mitigationActions: ['Re-evaluate external launch with double the runway'],
      },
      {
        horizon: '1y',
        title: 'Staff-Level Leverage or Clean Launchpad',
        summary: 'Either step into Staff/Principal AI Lead or depart with substantial savings.',
        positiveOutcomes: ['High financial resilience', 'Strong technical credibility'],
        negativeOutcomes: ['Still unproven in independent B2B sales'],
        watchSignals: ['External customer conversations'],
        mitigationActions: ['Run structured customer discovery before any future leap'],
      },
      {
        horizon: '3y',
        title: 'Compounded Career Security',
        summary: 'High savings cushion and senior leadership track record.',
        positiveOutcomes: ['Low downside risk profile', 'Strong optionality'],
        negativeOutcomes: ['Possible lingering "what if I had founded earlier" question'],
        watchSignals: ['Long-term fulfillment score'],
        mitigationActions: ['Keep advising or angel-mentoring early teams'],
      },
    ],
    qualitativeRatings: {
      financialSecurity: 'very_high',
      careerMomentum: 'moderate',
      stressRisk: 'low',
      flexibility: 'high',
      alignmentWithValues: 'moderate',
    },
    heuristicScores: {
      financialStability: 9.5,
      upsidePotential: 5.5,
      autonomy: 5.0,
      emotionalSustainability: 8.5,
      learningVelocity: 6.5,
      reversibility: 9.5,
    },
    createdAt: '2026-11-15T10:35:00.000Z',
    updatedAt: '2026-11-15T10:35:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
  {
    id: 'balanced',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    pathType: 'balanced',
    title: 'Balanced Path: Staged Bridge & Paid Validation',
    tagline: 'Validate real willingness-to-pay before burning personal savings.',
    narrativeSummary:
      'You verify IP clearance cleanly, keep your salary for 90–150 days (or negotiate a 4-day schedule), and convert your 3 design-partner calls into concrete pilot commitments before resigning. You only cross full-time once clear traction triggers are met.',
    groundedFacts: [
      'Uses your 3 existing design-partner calls as an immediate validation filter.',
      'Honors your $12k emergency reserve and strict IP boundary constraint.',
    ],
    keyAssumptions: [
      'Employer legal/IP review permits non-competing evening/weekend exploration (or 4-day arrangement).',
      'You can sustain focused discovery sprints without burning out.',
    ],
    hypotheticalUpsides: [
      'De-risks market demand before touching your $18k operational runway.',
      'Preserves full salary while learning B2B sales objection handling.',
    ],
    hypotheticalDownsides: [
      'Split focus means slower product iteration than full-time founders.',
      'High evening workload during the 90-day validation window.',
    ],
    opportunityCosts: [
      'Social/leisure time compressed during the bridge quarter.',
    ],
    secondOrderEffects: [
      'Walking into full-time founding with a signed LOI or paid pilot makes angel/pre-seed conversations dramatically easier.',
    ],
    financialImpactSummary:
      'Near-zero burn during validation phase; full $18k operational runway preserved for the post-validation launch.',
    emotionalAndEnergyImpact:
      'Moderate-to-high time pressure, cushioned by strong financial peace of mind.',
    reversibilityNotes: 'Very high reversibility during the first 90 days; clear trigger rules prevent drift.',
    earlyWarningSignals: [
      'Design partners praise demos but refuse even a $500/mo paid pilot.',
      'Sleep or daytime job performance drops below acceptable baseline.',
    ],
    first30DaysChecklist: [
      'Confirm employer moonlighting / IP boundary in writing.',
      'Complete all 3 design-partner discovery calls with pricing tests.',
      'Define a written "go full-time" trigger (e.g., 2 paid pilots or $3k MRR commitments).',
    ],
    confidenceCaveat:
      'Assumes your current role leaves ~12–15 weekly hours of high-focus energy for external validation.',
    milestones: [
      {
        horizon: '30d',
        title: 'IP Clearance & Discovery Sprint',
        summary: 'Verify IP boundaries and run structured pricing conversations with 3 partners.',
        positiveOutcomes: ['Zero runway spent', 'Real buyer feedback'],
        negativeOutcomes: ['Schedule tightness'],
        watchSignals: ['Willingness to share real workflow data'],
        mitigationActions: ['Timebox bridge work to 12 hours/week'],
      },
      {
        horizon: '90d',
        title: 'Paid Pilot Gate',
        summary: 'Convert at least 1–2 design partners into scoped paid pilots.',
        positiveOutcomes: ['Validated problem urgency', 'Runway still intact'],
        negativeOutcomes: ['May realize wedge needs pivoting'],
        watchSignals: ['Signed pilot agreement or paid invoice'],
        mitigationActions: ['Use pre-defined trigger criteria to decide leap vs. pivot'],
      },
      {
        horizon: '6m',
        title: 'Controlled Full-Time Transition',
        summary: 'Resign smoothly once pilot traction clears trigger threshold.',
        positiveOutcomes: ['Full focus with initial revenue signal'],
        negativeOutcomes: ['Runway clock starts ticking'],
        watchSignals: ['Pilot retention and weekly usage'],
        mitigationActions: ['Keep burn strictly under $3,400/mo'],
      },
      {
        horizon: '1y',
        title: 'Seed Readiness or Clean Pivot',
        summary: 'Evaluate 6 months of full-time traction against revenue and growth benchmarks.',
        positiveOutcomes: ['High learning velocity with disciplined downside'],
        negativeOutcomes: ['If traction stalls, ~5 months savings consumed'],
        watchSignals: ['Net dollar retention across early customers'],
        mitigationActions: ['Keep senior engineering network warm for fast re-entry if needed'],
      },
      {
        horizon: '3y',
        title: 'Compounded Agency',
        summary: 'Either scaling a validated B2B product or holding high-leverage founder experience.',
        positiveOutcomes: ['High autonomy and ownership'],
        negativeOutcomes: ['Startup volatility persists through year 2–3'],
        watchSignals: ['Customer acquisition repeatability'],
        mitigationActions: ['Maintain personal reserve discipline'],
      },
    ],
    qualitativeRatings: {
      financialSecurity: 'high',
      careerMomentum: 'high',
      stressRisk: 'moderate',
      flexibility: 'very_high',
      alignmentWithValues: 'very_high',
    },
    heuristicScores: {
      financialStability: 8.2,
      upsidePotential: 8.4,
      autonomy: 7.8,
      emotionalSustainability: 7.2,
      learningVelocity: 8.5,
      reversibility: 8.6,
    },
    createdAt: '2026-11-15T10:35:00.000Z',
    updatedAt: '2026-11-15T10:35:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
  {
    id: 'bold',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    pathType: 'bold',
    title: 'Bold Path: Immediate Full-Time Founder Leap',
    tagline: 'Give notice within 30 days and bet 100% on speed of iteration.',
    narrativeSummary:
      'You resign quickly to eliminate IP ambiguity and dedicate 50+ hours/week to customer discovery, MVP iteration, and enterprise distribution. With $18k operational runway (~5.3 months before hitting your $12k floor), execution speed and early revenue or pre-seed traction become decisive.',
    groundedFacts: [
      'Eliminates employer IP conflict-of-interest ambiguity immediately.',
      'Operational runway before touching your $12k emergency floor is ~5.3 months at $3,400/mo.',
    ],
    keyAssumptions: [
      'You can close initial revenue or external capital within ~5 months.',
      'Re-entering the senior engineering job market takes <= 3 months if you pause.',
    ],
    hypotheticalUpsides: [
      'Fastest possible shipping velocity and complete mental freedom.',
      'Strong signal of conviction to early customers and investors.',
    ],
    hypotheticalDownsides: [
      'Enterprise procurement cycles longer than 4 months can compress runway abruptly.',
      'Elevated financial anxiety around month 4 if revenue is still zero.',
    ],
    opportunityCosts: [
      '~$15k/month gross salary foregone immediately.',
    ],
    secondOrderEffects: [
      'Forces extreme clarity on customer pain points — no comfort cushion to mask weak demand.',
    ],
    financialImpactSummary:
      'Burns ~$3,400/month immediately; hits $12k emergency floor after ~5.3 months without income or funding.',
    emotionalAndEnergyImpact:
      'Maximum creative autonomy paired with high financial urgency after month 3.',
    reversibilityNotes:
      'Moderately reversible via job re-entry, though savings cushion cannot be rebuilt instantly.',
    earlyWarningSignals: [
      'Month 3 arrives with zero paid pilots or clear customer commitments.',
      'Burn creeps above $3,400/month.',
    ],
    first30DaysChecklist: [
      'Lock monthly personal budget strictly at or below $3,400.',
      'Run 15 customer discovery interviews in first 21 days.',
      'Set a non-negotiable Month-4 runway checkpoint for consulting or re-employment.',
    ],
    confidenceCaveat:
      'Runway calculation is strict arithmetic ($18k / $3.4k ≈ 5.3 months) excluding taxes or unexpected expenses.',
    milestones: [
      {
        horizon: '30d',
        title: 'Clean Exit & Customer Blitz',
        summary: 'Complete handoff and run 15+ discovery interviews.',
        positiveOutcomes: ['100% focus', 'Zero IP overhang'],
        negativeOutcomes: ['Immediate end of paycheck'],
        watchSignals: ['Interview-to-pilot conversion rate'],
        mitigationActions: ['Start fractional/consulting warm leads as backup'],
      },
      {
        horizon: '90d',
        title: 'MVP Live with Design Partners',
        summary: 'Ship production workflows to initial design partners and test pricing.',
        positiveOutcomes: ['Rapid product-market learning'],
        negativeOutcomes: ['Only ~2.3 months left before $12k floor'],
        watchSignals: ['Paid conversion within 30 days of MVP'],
        mitigationActions: ['Trigger fractional engineering bridge if unpaid by day 105'],
      },
      {
        horizon: '6m',
        title: 'Revenue Bridge or Pre-Seed Milestone',
        summary: 'Reach self-sustaining pilot revenue, pre-seed backing, or execute planned pivot.',
        positiveOutcomes: ['High founder momentum'],
        negativeOutcomes: ['Emergency reserve boundary reached if no revenue'],
        watchSignals: ['MRR + pipeline velocity'],
        mitigationActions: ['Protect $12k floor rigorously as agreed'],
      },
      {
        horizon: '1y',
        title: 'Full Independence or Rapid Reset',
        summary: 'Operating a growing startup or back in a senior role with hard-won founder reps.',
        positiveOutcomes: ['Unmatched ownership experience'],
        negativeOutcomes: ['Higher variance in savings trajectory'],
        watchSignals: ['Customer retention and founder energy'],
        mitigationActions: ['Document learnings regardless of outcome'],
      },
      {
        horizon: '3y',
        title: 'High-Variance Asymmetric Outcome',
        summary: 'Potential category-defining company or accelerated executive trajectory.',
        positiveOutcomes: ['Maximum long-term upside ceiling'],
        negativeOutcomes: ['Higher cumulative stress across early years'],
        watchSignals: ['Team sustainability and market pull'],
        mitigationActions: ['Build peer founder support network early'],
      },
    ],
    qualitativeRatings: {
      financialSecurity: 'low',
      careerMomentum: 'very_high',
      stressRisk: 'high',
      flexibility: 'moderate',
      alignmentWithValues: 'high',
    },
    heuristicScores: {
      financialStability: 4.2,
      upsidePotential: 9.6,
      autonomy: 9.8,
      emotionalSustainability: 5.4,
      learningVelocity: 9.7,
      reversibility: 5.8,
    },
    createdAt: '2026-11-15T10:35:00.000Z',
    updatedAt: '2026-11-15T10:35:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
];

export const SAMPLE_COMPARISON: ScenarioComparison = deriveScenarioComparison(
  SAMPLE_SCENARIOS,
  SAMPLE_DECISION.input.topPriorities,
  'The Safe path compounds $185k income stability, the Balanced bridge tests real willingness-to-pay before burning your $18k operational runway, and the Bold leap maximizes iteration speed with a ~5.3-month clock to your $12k floor.',
  [
    'Operational runway before touching your $12k floor is ~5.3 months — making B2B sales cycle length the single biggest risk factor.',
    'A 90-day Balanced validation bridge converts market demand from an assumption into an observed fact before resigning.',
    'If IP boundaries block side exploration completely, Safe vs. Bold becomes a cleaner binary choice.',
  ],
  [
    { condition: 'Employer blocks all external projects via strict IP clause', favorsPath: 'bold' },
    { condition: '2+ design partners commit to paid pilots during discovery', favorsPath: 'balanced' },
    { condition: 'Fixed monthly obligations increase or hiring freezes deepen', favorsPath: 'safe' },
  ],
);

export const SAMPLE_WHAT_IF_BRANCHES: WhatIfBranch[] = [
  {
    id: 'branch-sales-cycle',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    title: 'What if enterprise sales cycles take 6 months instead of 2?',
    assumptionChanged: 'Time to first paid B2B pilot triples from 60 days to 180 days.',
    promptDetail: 'Test what happens to runway and stress if enterprise security reviews delay revenue past month 5.',
    affectedPathType: 'bold',
    impactSummary:
      'On the Bold path, a 6-month sales cycle hits your $12k emergency reserve floor before the first invoice clears. The Balanced bridge absorbs that delay cleanly because salary covers the waiting period.',
    revisedTradeOffs: [
      'Bold path requires adding 10 hrs/week of fractional engineering or switching to faster SMB buyers.',
      'Balanced path becomes significantly stronger if enterprise procurement is slow.',
    ],
    revisedRisks: ['Cash crunch at Month 5 before pilot revenue lands.'],
    revisedMitigations: ['Line up 1 fractional client ($4k/mo) or target self-serve team buyers first.'],
    heuristicDeltas: {
      financialStability: -2.0,
      emotionalSustainability: -1.5,
      reversibility: -0.8,
    },
    createdAt: '2026-11-15T10:40:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
];

export const SAMPLE_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'journal-initial-reflection',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    entryType: 'reflection',
    title: 'Why the 90-day trigger feels honest',
    content:
      'Seeing the $18k operational runway math laid out clearly made me realize I was underestimating B2B procurement delays. Setting a 2-paid-pilot trigger gives me courage without recklessness.',
    selectedPath: 'balanced',
    confidenceLevel: 4,
    createdAt: '2026-11-15T11:00:00.000Z',
    updatedAt: '2026-11-15T11:00:00.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
];

export const SAMPLE_CONVERSATIONS: AIConversation[] = [
  {
    id: 'conv-sample-1',
    decisionId: SAMPLE_DECISION_ID,
    uid: SAMPLE_UID,
    title: 'Exploring the Balanced bridge',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content: 'What is the single biggest risk if I choose the Balanced bridge?',
        createdAt: '2026-11-15T11:05:00.000Z',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content:
          'Based on your inputs, the biggest structural risk on the Balanced path is ambiguity around your employer IP agreement — followed by evening fatigue diluting your design-partner calls. Confirming IP boundaries in writing during Week 1 removes the first risk before you invest 90 days.',
        createdAt: '2026-11-15T11:05:05.000Z',
      },
    ],
    createdAt: '2026-11-15T11:05:00.000Z',
    updatedAt: '2026-11-15T11:05:05.000Z',
    schemaVersion: DOMAIN_SCHEMA_VERSION,
  },
];
