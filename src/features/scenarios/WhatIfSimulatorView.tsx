import * as React from 'react';
import { GitBranch, Sparkles } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/shared/toast-context';
import { getAppEnvironment } from '@/config/env';
import { mergeWhatIfBranch } from '@/domain/decisionEngine';
import { generateWhatIfOfflineTemplate } from '@/services/ai/demoTemplateGenerator';
import { hybridAIService } from '@/services/ai/hybridAIService';
import type {
  Decision,
  DecisionScenario,
  PathType,
  WhatIfBranch,
} from '@/types/domain';

interface WhatIfSimulatorViewProps {
  uid: string;
  decision: Decision;
  scenarios: DecisionScenario[];
  branches: WhatIfBranch[];
  cloudConsentGranted: boolean;
  readOnlyDemo?: boolean;
  onBranchCreated: (branch: WhatIfBranch) => Promise<void>;
}

const PRESETS = [
  {
    label: 'Timeline / Sales takes 2x longer',
    assumption: 'Key milestone or revenue conversion takes twice as long as expected.',
    detail: 'Evaluate runway impact, emotional load, and mitigation steps if momentum lags by 2x.',
    path: 'all' as const,
  },
  {
    label: 'Financial buffer drops 30%',
    assumption: 'Unexpected expense reduces operational financial cushion by 30%.',
    detail: 'Test resilience and early exit triggers under a tighter safety margin.',
    path: 'bold' as const,
  },
  {
    label: 'Unexpected competing offer arrives',
    assumption: 'A compelling low-risk alternative offer appears at Day 45.',
    detail: 'Compare regret and switching costs across paths if a strong alternative surfaces.',
    path: 'balanced' as const,
  },
];

export function WhatIfSimulatorView({
  uid,
  decision,
  scenarios,
  branches,
  cloudConsentGranted,
  readOnlyDemo,
  onBranchCreated,
}: WhatIfSimulatorViewProps) {
  const { notify } = useToast();
  const env = React.useMemo(() => getAppEnvironment(), []);

  const [assumptionChanged, setAssumptionChanged] = React.useState('');
  const [promptDetail, setPromptDetail] = React.useState('');
  const [affectedPath, setAffectedPath] = React.useState<PathType | 'all'>('all');
  const [selectedBranchId, setSelectedBranchId] = React.useState<string | null>(
    branches[0]?.id ?? null,
  );
  const [running, setRunning] = React.useState(false);

  const activeBranch = branches.find((b) => b.id === selectedBranchId) ?? branches[0] ?? null;
  const branchedScenarios = React.useMemo(
    () => (activeBranch ? mergeWhatIfBranch(scenarios, activeBranch) : scenarios),
    [activeBranch, scenarios],
  );

  const handleRunBranch = async (useOfflineTemplate = false) => {
    if (assumptionChanged.trim().length < 5) {
      notify({
        tone: 'error',
        title: 'Describe the assumption to challenge',
        description: 'Enter at least 5 characters or pick a preset above.',
      });
      return;
    }

    setRunning(true);
    try {
      let branch: WhatIfBranch;
      if (env.isFirebaseConfigured && !useOfflineTemplate && !readOnlyDemo) {
        const res = await hybridAIService.generateWhatIfBranch(
          uid,
          decision,
          scenarios,
          assumptionChanged.trim(),
          promptDetail.trim() || assumptionChanged.trim(),
          affectedPath,
          { cloudConsentGranted },
        );
        branch = res.data;
      } else {
        const res = generateWhatIfOfflineTemplate(
          uid,
          decision,
          assumptionChanged.trim(),
          promptDetail.trim() || assumptionChanged.trim(),
          affectedPath,
        );
        branch = res.branch;
      }

      await onBranchCreated(branch);
      setSelectedBranchId(branch.id);
      setAssumptionChanged('');
      setPromptDetail('');
      notify({
        tone: 'success',
        title: 'What-If branch created',
        description: 'Original baseline scenarios remain untouched.',
      });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Could not run What-If branch',
        description: error instanceof Error ? error.message : 'Check cloud consent or try offline template.',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-accent-violet" />
              Challenge an Assumption (Non-Destructive)
            </CardTitle>
            <Badge tone="blue">ONLY_IN_CLOUD / Offline Demo</Badge>
          </div>
          <CardDescription>
            Stress-test your baseline simulation against surprises. Your original Safe, Balanced, and Bold futures remain preserved.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAssumptionChanged(preset.assumption);
                  setPromptDetail(preset.detail);
                  setAffectedPath(preset.path);
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="whatif-assumption" className="text-xs font-medium text-text-secondary">
                What assumption changes?
              </label>
              <Input
                id="whatif-assumption"
                value={assumptionChanged}
                onChange={(e) => setAssumptionChanged(e.target.value)}
                placeholder="e.g., What if enterprise sales cycles take 6 months instead of 2?"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="whatif-path" className="text-xs font-medium text-text-secondary">
                Target Path
              </label>
              <Select
                id="whatif-path"
                value={affectedPath}
                onChange={(e) => setAffectedPath(e.target.value as PathType | 'all')}
              >
                <option value="all">All Three Paths</option>
                <option value="safe">Safe Path</option>
                <option value="balanced">Balanced Path</option>
                <option value="bold">Bold Path</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="whatif-detail" className="text-xs font-medium text-text-secondary">
              Additional Stress-Test Context (optional)
            </label>
            <Textarea
              id="whatif-detail"
              rows={2}
              value={promptDetail}
              onChange={(e) => setPromptDetail(e.target.value)}
              placeholder="Specify conditions, thresholds, or fallback rules to evaluate..."
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {env.isFirebaseConfigured && !readOnlyDemo ? (
              <>
                <Button
                  type="button"
                  disabled={running || !cloudConsentGranted}
                  onClick={() => void handleRunBranch(false)}
                >
                  <Sparkles className="h-4 w-4" />
                  {running ? 'Simulating Branch...' : 'Run What-If Branch (Cloud Gemini)'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={running}
                  onClick={() => void handleRunBranch(true)}
                >
                  Run Offline Template Branch
                </Button>
              </>
            ) : (
              <Button
                type="button"
                disabled={running}
                onClick={() => void handleRunBranch(true)}
              >
                <Sparkles className="h-4 w-4" />
                {running ? 'Simulating Branch...' : 'Simulate What-If Branch'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {branches.length === 0 ? (
        <Alert tone="info" title="No What-If branches yet">
          Run a preset or custom assumption challenge above to compare how it shifts your baseline futures.
        </Alert>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-2.5 lg:col-span-1">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
              Saved Branches ({branches.length})
            </p>
            {branches.map((branch) => (
              <button
                key={branch.id}
                type="button"
                onClick={() => setSelectedBranchId(branch.id)}
                className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  activeBranch?.id === branch.id
                    ? 'border-accent-violet bg-bg-surface'
                    : 'border-border-subtle bg-bg-elevated/70 hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge tone="violet" className="uppercase">
                    {branch.affectedPathType}
                  </Badge>
                  <span className="text-[11px] text-text-muted">
                    {branch.createdAt.slice(0, 10)}
                  </span>
                </div>
                <p className="text-sm font-medium text-text-primary">{branch.title}</p>
                <p className="mt-1 text-xs text-text-muted line-clamp-2">
                  {branch.assumptionChanged}
                </p>
              </button>
            ))}
          </div>

          {activeBranch && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>{activeBranch.title}</CardTitle>
                  <Badge tone="neutral">Non-destructive overlay</Badge>
                </div>
                <CardDescription>{activeBranch.assumptionChanged}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <p className="text-sm text-text-secondary leading-relaxed">
                  {activeBranch.impactSummary}
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border-subtle p-3 space-y-1.5">
                    <p className="font-semibold text-accent-blue">Revised Trade-Offs</p>
                    <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                      {activeBranch.revisedTradeOffs.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-border-subtle p-3 space-y-1.5">
                    <p className="font-semibold text-accent-rose">Revised Risks</p>
                    <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                      {activeBranch.revisedRisks.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-border-subtle p-3 space-y-1.5">
                    <p className="font-semibold text-accent-emerald">Mitigations</p>
                    <ul className="list-disc pl-4 space-y-1 text-text-secondary">
                      {activeBranch.revisedMitigations.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-border-subtle bg-bg-surface/60 p-3.5 space-y-2">
                  <p className="font-semibold text-text-primary">
                    Baseline vs. Branched Heuristic Stability (Estimate)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {scenarios.map((orig, idx) => {
                      const next = branchedScenarios[idx] ?? orig;
                      return (
                        <div
                          key={orig.id}
                          className="rounded-lg border border-border-subtle bg-bg-elevated p-2.5"
                        >
                          <p className="font-medium uppercase text-text-muted">{orig.pathType}</p>
                          <p className="mt-1 text-text-primary">
                            Stability: {orig.heuristicScores.financialStability.toFixed(1)} →{' '}
                            <span className="font-semibold text-accent-blue">
                              {next.heuristicScores.financialStability.toFixed(1)}
                            </span>
                          </p>
                          <p className="text-text-secondary">
                            Sustainability: {orig.heuristicScores.emotionalSustainability.toFixed(1)}{' '}
                            → {next.heuristicScores.emotionalSustainability.toFixed(1)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
