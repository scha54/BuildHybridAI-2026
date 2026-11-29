import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Info,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import type { DecisionScenario, PathType } from '@/types/domain';

interface ThreeFuturesViewProps {
  scenarios: DecisionScenario[];
  preferredPath?: PathType;
  onSelectPreferredPath?: (path: PathType) => void;
}

const PATH_BADGE_TONE: Record<PathType, 'emerald' | 'blue' | 'violet'> = {
  safe: 'emerald',
  balanced: 'blue',
  bold: 'violet',
};

export function ThreeFuturesView({
  scenarios,
  preferredPath,
  onSelectPreferredPath,
}: ThreeFuturesViewProps) {
  const [selectedPath, setSelectedPath] = React.useState<PathType>('balanced');
  const activeScenario =
    scenarios.find((s) => s.pathType === selectedPath) ?? scenarios[0];

  if (!activeScenario) {
    return (
      <Alert tone="warning" title="No scenarios available">
        Run or regenerate the simulation to inspect the Safe, Balanced, and Bold futures.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {scenarios.map((scenario) => {
          const isSelected = scenario.pathType === activeScenario.pathType;
          const isPreferred = preferredPath === scenario.pathType;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => setSelectedPath(scenario.pathType)}
              className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                isSelected
                  ? 'border-accent-blue bg-bg-surface shadow-lg'
                  : 'border-border-subtle bg-bg-elevated/80 hover:border-border-strong'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <Badge tone={PATH_BADGE_TONE[scenario.pathType]} className="uppercase">
                  {scenario.pathType} path
                </Badge>
                {isPreferred && <Badge tone="amber">Preferred</Badge>}
              </div>
              <h3 className="text-base font-semibold text-text-primary">{scenario.title}</h3>
              <p className="mt-1 text-xs text-text-secondary line-clamp-2">{scenario.tagline}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-text-muted">
                <span>Security: {scenario.qualitativeRatings.financialSecurity.replace('_', ' ')}</span>
                <span>•</span>
                <span>Momentum: {scenario.qualitativeRatings.careerMomentum.replace('_', ' ')}</span>
              </div>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={PATH_BADGE_TONE[activeScenario.pathType]} className="uppercase">
                  {activeScenario.pathType} path
                </Badge>
                {activeScenario.inferenceMeta && (
                  <Badge tone="neutral">
                    {activeScenario.inferenceMeta.actualSource} • {activeScenario.inferenceMeta.modelId}
                  </Badge>
                )}
              </div>
              <CardTitle className="text-xl pt-1">{activeScenario.title}</CardTitle>
              <CardDescription>{activeScenario.tagline}</CardDescription>
            </div>

            {onSelectPreferredPath && (
              <button
                type="button"
                onClick={() => onSelectPreferredPath(activeScenario.pathType)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  preferredPath === activeScenario.pathType
                    ? 'border-accent-emerald/50 bg-accent-emerald/15 text-accent-emerald'
                    : 'border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary'
                }`}
              >
                {preferredPath === activeScenario.pathType
                  ? '✓ Marked as Preferred Path'
                  : 'Mark as Preferred Path'}
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6 text-sm">
          <p className="text-text-secondary leading-relaxed">{activeScenario.narrativeSummary}</p>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-accent-emerald/30 bg-accent-emerald/5 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-emerald">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Grounded Facts
              </div>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {activeScenario.groundedFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-accent-amber/30 bg-accent-amber/5 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-amber">
                <AlertTriangle className="h-3.5 w-3.5" />
                Key Assumptions
              </div>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {activeScenario.keyAssumptions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-accent-blue/30 bg-accent-blue/5 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-blue">
                <Sparkles className="h-3.5 w-3.5" />
                Hypothetical Upsides
              </div>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {activeScenario.hypotheticalUpsides.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border-subtle bg-bg-surface/60 p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-accent-rose flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5" />
                Hypothetical Downsides & Risks
              </h4>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {activeScenario.hypotheticalDownsides.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-surface/60 p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                Opportunity Costs & Second-Order Effects
              </h4>
              <ul className="space-y-1.5 text-xs text-text-secondary list-disc pl-4">
                {activeScenario.opportunityCosts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
                {activeScenario.secondOrderEffects.map((item) => (
                  <li key={item} className="text-text-primary">
                    2nd-order: {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3 text-xs">
            <div className="rounded-xl border border-border-subtle p-3.5 space-y-1">
              <p className="font-semibold text-text-primary">Financial Impact</p>
              <p className="text-text-secondary">{activeScenario.financialImpactSummary}</p>
            </div>
            <div className="rounded-xl border border-border-subtle p-3.5 space-y-1">
              <p className="font-semibold text-text-primary">Emotional & Energy Impact</p>
              <p className="text-text-secondary">{activeScenario.emotionalAndEnergyImpact}</p>
            </div>
            <div className="rounded-xl border border-border-subtle p-3.5 space-y-1">
              <p className="font-semibold text-text-primary flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5 text-accent-blue" />
                Reversibility
              </p>
              <p className="text-text-secondary">{activeScenario.reversibilityNotes}</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-border-subtle p-4 space-y-2">
              <p className="font-semibold text-text-primary flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-accent-amber" />
                Early Warning Signals
              </p>
              <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                {activeScenario.earlyWarningSignals.map((sig) => (
                  <li key={sig}>{sig}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-border-subtle p-4 space-y-2">
              <p className="font-semibold text-text-primary flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-accent-emerald" />
                First 30-Days Action Checklist
              </p>
              <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                {activeScenario.first30DaysChecklist.map((stepItem) => (
                  <li key={stepItem}>{stepItem}</li>
                ))}
              </ul>
            </div>
          </div>

          <Alert tone="info" title="Confidence & Scope Caveat">
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{activeScenario.confidenceCaveat}</span>
            </div>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
