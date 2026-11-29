import * as React from 'react';
import { ChevronDown, ChevronUp, Clock, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import type { DecisionScenario, MilestoneHorizon, PathType } from '@/types/domain';

const HORIZONS: Array<{ value: MilestoneHorizon | 'all'; label: string }> = [
  { value: 'all', label: 'All Horizons' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '6m', label: '6 Months' },
  { value: '1y', label: '1 Year' },
  { value: '3y', label: '3 Years' },
];

export function TimelineExplorerView({ scenarios }: { scenarios: DecisionScenario[] }) {
  const [horizonFilter, setHorizonFilter] = React.useState<MilestoneHorizon | 'all'>('all');
  const [pathFilter, setPathFilter] = React.useState<PathType | 'all'>('all');
  const [expandedKey, setExpandedKey] = React.useState<string | null>('balanced-30d');

  const visibleScenarios = scenarios.filter(
    (s) => pathFilter === 'all' || s.pathType === pathFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter timeline horizon">
          {HORIZONS.map((h) => (
            <button
              key={h.value}
              type="button"
              onClick={() => setHorizonFilter(h.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                horizonFilter === h.value
                  ? 'bg-accent-blue text-slate-950'
                  : 'border border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              {h.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter timeline path">
          {(['all', 'safe', 'balanced', 'bold'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPathFilter(p)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium uppercase transition-colors cursor-pointer ${
                pathFilter === p
                  ? 'bg-accent-violet text-white'
                  : 'border border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {visibleScenarios.map((scenario) => {
          const milestones = scenario.milestones.filter(
            (m) => horizonFilter === 'all' || m.horizon === horizonFilter,
          );
          const tone =
            scenario.pathType === 'safe'
              ? 'emerald'
              : scenario.pathType === 'balanced'
                ? 'blue'
                : 'violet';

          return (
            <Card key={scenario.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Badge tone={tone} className="uppercase">
                    {scenario.pathType}
                  </Badge>
                  <CardTitle>{scenario.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {milestones.map((m) => {
                  const key = `${scenario.pathType}-${m.horizon}`;
                  const isOpen = expandedKey === key || horizonFilter !== 'all';

                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-border-subtle bg-bg-surface/60 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedKey(isOpen ? null : key)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-bg-muted/40"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Badge tone={tone} className="font-mono shrink-0">
                            <Clock className="h-3 w-3" />
                            {m.horizon}
                          </Badge>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-text-primary">{m.title}</p>
                            <p className="text-xs text-text-muted truncate">{m.summary}</p>
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-text-muted shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-text-muted shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="border-t border-border-subtle px-4 py-3 grid gap-3 sm:grid-cols-2 text-xs">
                          <div>
                            <p className="font-semibold text-accent-emerald mb-1">
                              Positive Outcomes
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                              {m.positiveOutcomes.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-accent-rose mb-1">
                              Negative Outcomes / Friction
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                              {m.negativeOutcomes.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-accent-amber mb-1">Watch Signals</p>
                            <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                              {m.watchSignals.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-semibold text-accent-blue mb-1 flex items-center gap-1">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Mitigation Actions
                            </p>
                            <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                              {m.mitigationActions.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
