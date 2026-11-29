import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/shared/toast-context';
import { getAppEnvironment } from '@/config/env';
import {
  createEmptyDecisionInput,
  validateDecisionStep,
} from '@/domain/decisionEngine';
import { useAuth } from '@/features/auth/auth-context';
import { createId } from '@/lib/utils';
import {
  generateThreeFuturesOfflineTemplate,
  summarizeDecisionOfflineTemplate,
} from '@/services/ai/demoTemplateGenerator';
import { hybridAIService } from '@/services/ai/hybridAIService';
import {
  DOMAIN_SCHEMA_VERSION,
  type Decision,
  type DecisionCategory,
  type DecisionInput,
  type InferenceMetadata,
  type TimeHorizon,
} from '@/types/domain';

const STEPS = [
  'Core Question',
  'Situation',
  'Options',
  'Constraints',
  'Assumptions',
  'Priorities',
  'Review & Simulate',
] as const;

type SimulationStage =
  | 'idle'
  | 'validating'
  | 'routing_ai'
  | 'synthesizing'
  | 'persisting';

export default function DecisionWizardPage() {
  const { user, profile, storage, grantCloudConsent } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draft');
  const env = React.useMemo(() => getAppEnvironment(), []);

  const [step, setStep] = React.useState(1);
  const [decisionId, setDecisionId] = React.useState(() => draftIdParam ?? createId('dec'));
  const [createdAt, setCreatedAt] = React.useState(() => new Date().toISOString());
  const [input, setInput] = React.useState<DecisionInput>(() => createEmptyDecisionInput());
  const [stepErrors, setStepErrors] = React.useState<string[]>([]);

  const [newConstraint, setNewConstraint] = React.useState('');
  const [newAssumption, setNewAssumption] = React.useState('');
  const [newUncertainty, setNewUncertainty] = React.useState('');
  const [newPriority, setNewPriority] = React.useState('');

  const [summarizing, setSummarizing] = React.useState(false);
  const [summaryMeta, setSummaryMeta] = React.useState<InferenceMetadata | null>(null);
  const [clarifyingQuestions, setClarifyingQuestions] = React.useState<string[]>([]);
  const [savingDraft, setSavingDraft] = React.useState(false);
  const [stage, setStage] = React.useState<SimulationStage>('idle');
  const isSubmittingRef = React.useRef(false);

  React.useEffect(() => {
    if (!draftIdParam || !user) return;
    void storage.getDecision(user.uid, draftIdParam).then((existing) => {
      if (existing) {
        setDecisionId(existing.id);
        setCreatedAt(existing.createdAt);
        setInput(existing.input);
      }
    });
  }, [draftIdParam, storage, user]);

  const handleNext = () => {
    const errors = validateDecisionStep(step, input);
    setStepErrors(errors);
    if (errors.length === 0 && step < 7) {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    setStepErrors([]);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSaveDraft = async () => {
    if (!user) return;
    setSavingDraft(true);
    try {
      const draft: Decision = {
        id: decisionId,
        uid: user.uid,
        title: input.title.trim() || 'Untitled Decision Draft',
        status: 'draft',
        input: {
          ...input,
          title: input.title.trim() || 'Untitled Decision Draft',
          decisionQuestion:
            input.decisionQuestion.trim() || 'Draft decision question pending completion.',
          currentSituation:
            input.currentSituation.trim() || 'Draft current situation pending completion.',
        },
        createdAt,
        updatedAt: new Date().toISOString(),
        schemaVersion: DOMAIN_SCHEMA_VERSION,
      };
      await storage.saveDecision(draft);
      notify({
        tone: 'success',
        title: 'Draft saved',
        description: 'You can resume this draft anytime from your Dashboard.',
      });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Could not save draft',
        description: error instanceof Error ? error.message : 'Check required fields.',
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleRunLocalSummary = async () => {
    const errors = validateDecisionStep(7, input);
    if (errors.length > 0) {
      setStepErrors(errors);
      return;
    }

    setSummarizing(true);
    try {
      if (env.isFirebaseConfigured) {
        const res = await hybridAIService.summarizeDecision(input, {
          cloudConsentGranted: Boolean(profile?.cloudConsentGranted),
        });
        setInput((prev) => ({
          ...prev,
          aiSummary: res.data.conciseSummary,
          extractedAssumptions: res.data.extractedAssumptions,
        }));
        setClarifyingQuestions(res.data.clarifyingQuestions);
        setSummaryMeta(res.inferenceMeta);
      } else {
        const res = summarizeDecisionOfflineTemplate(input);
        setInput((prev) => ({
          ...prev,
          aiSummary: res.data.conciseSummary,
          extractedAssumptions: res.data.extractedAssumptions,
        }));
        setClarifyingQuestions(res.data.clarifyingQuestions);
        setSummaryMeta(res.inferenceMeta);
      }
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Summarization paused',
        description: error instanceof Error ? error.message : 'Could not summarize draft.',
      });
    } finally {
      setSummarizing(false);
    }
  };

  const handleRunSimulation = async (useOfflineTemplate = false) => {
    if (!user || isSubmittingRef.current) return;
    const errors = validateDecisionStep(7, input);
    setStepErrors(errors);
    if (errors.length > 0) return;

    isSubmittingRef.current = true;
    try {
      setStage('validating');
      const baseDecision: Decision = {
        id: decisionId,
        uid: user.uid,
        title: input.title.trim(),
        status: 'simulating',
        input,
        createdAt,
        updatedAt: new Date().toISOString(),
        schemaVersion: DOMAIN_SCHEMA_VERSION,
      };

      setStage('routing_ai');
      let scenarios;
      let inferenceMeta: InferenceMetadata;

      if (env.isFirebaseConfigured && !useOfflineTemplate) {
        setStage('synthesizing');
        const res = await hybridAIService.generateThreeFutures(
          user.uid,
          decisionId,
          input,
          profile,
          { cloudConsentGranted: Boolean(profile?.cloudConsentGranted) },
        );
        scenarios = res.data.scenarios;
        inferenceMeta = res.inferenceMeta;
      } else {
        setStage('synthesizing');
        const res = generateThreeFuturesOfflineTemplate(user.uid, decisionId, input, profile);
        scenarios = res.scenarios;
        inferenceMeta = res.inferenceMeta;
      }

      setStage('persisting');
      await storage.saveDecision({
        ...baseDecision,
        status: 'completed',
        inferenceMeta,
      });
      await storage.saveScenarios(user.uid, decisionId, scenarios);

      notify({
        tone: 'success',
        title: 'Three Futures ready',
        description: `Executed via ${inferenceMeta.modelId} (${inferenceMeta.actualSource}).`,
      });
      navigate(`/decisions/${decisionId}`);
    } catch (error) {
      setStage('idle');
      notify({
        tone: 'error',
        title: 'Simulation failed',
        description:
          error instanceof Error ? error.message : 'Unable to complete Three Futures simulation.',
      });
    } finally {
      isSubmittingRef.current = false;
    }
  };

  if (stage !== 'idle') {
    const stageOrder: SimulationStage[] = [
      'validating',
      'routing_ai',
      'synthesizing',
      'persisting',
    ];
    const currentIdx = stageOrder.indexOf(stage);
    const stageLabels = [
      'Validating structured decision inputs & privacy boundaries',
      'Evaluating Hybrid AI route & cloud sharing consent',
      'Synthesizing Safe, Balanced, and Bold futures (19-point depth)',
      'Saving normalized scenarios to your private workspace',
    ];

    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card>
          <CardHeader>
            <Badge tone="blue" className="w-fit">
              <Sparkles className="h-3 w-3 animate-pulse" />
              Simulation in Progress
            </Badge>
            <CardTitle className="pt-2">Generating Three Futures for &ldquo;{input.title}&rdquo;</CardTitle>
            <CardDescription>
              Real-time pipeline state — no simulated progress timers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={((currentIdx + 1) / stageOrder.length) * 100} />
            <ul className="space-y-2.5 text-sm">
              {stageLabels.map((label, idx) => {
                const done = idx < currentIdx;
                const active = idx === currentIdx;
                return (
                  <li key={label} className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        done
                          ? 'text-accent-emerald'
                          : active
                            ? 'text-accent-blue animate-pulse'
                            : 'text-text-muted/40'
                      }`}
                    />
                    <span className={active ? 'text-text-primary font-medium' : 'text-text-muted'}>
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
            Step {step} of 7 — {STEPS[step - 1]}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Decision Simulation Wizard
          </h1>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={savingDraft}
          onClick={() => void handleSaveDraft()}
        >
          <Save className="h-4 w-4" />
          {savingDraft ? 'Saving...' : 'Save Draft'}
        </Button>
      </div>

      <div className="space-y-2">
        <Progress value={(step / 7) * 100} />
        <div className="flex flex-wrap gap-1.5">
          {STEPS.map((label, index) => {
            const stepNum = index + 1;
            const active = stepNum === step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (stepNum <= step) {
                    setStepErrors([]);
                    setStep(stepNum);
                  }
                }}
                className={`rounded-lg px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent-blue/20 text-accent-blue font-medium border border-accent-blue/40'
                    : stepNum < step
                      ? 'bg-bg-surface text-text-secondary hover:text-text-primary'
                      : 'text-text-muted'
                }`}
              >
                {stepNum}. {label}
              </button>
            );
          })}
        </div>
      </div>

      {stepErrors.length > 0 && (
        <Alert tone="error" title="Please resolve before continuing">
          <ul className="list-disc pl-4 space-y-1">
            {stepErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6 space-y-5">
          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="wiz-title" className="text-xs font-medium text-text-secondary">
                  Decision Title
                </label>
                <Input
                  id="wiz-title"
                  value={input.title}
                  onChange={(e) => setInput({ ...input, title: e.target.value })}
                  placeholder="e.g., Should I leave my senior role to build an AI startup?"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="wiz-category" className="text-xs font-medium text-text-secondary">
                  Domain Category
                </label>
                <Select
                  id="wiz-category"
                  value={input.category}
                  onChange={(e) =>
                    setInput({ ...input, category: e.target.value as DecisionCategory })
                  }
                >
                  <option value="career">Career</option>
                  <option value="startup">Startup / Founding</option>
                  <option value="finance">Finance & Wealth</option>
                  <option value="relocation">Relocation</option>
                  <option value="education">Education</option>
                  <option value="relationship">Relationship / Family</option>
                  <option value="lifestyle">Lifestyle</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="wiz-question" className="text-xs font-medium text-text-secondary">
                  Core Decision Question
                </label>
                <Textarea
                  id="wiz-question"
                  rows={3}
                  value={input.decisionQuestion}
                  onChange={(e) => setInput({ ...input, decisionQuestion: e.target.value })}
                  placeholder="Frame the concrete fork you are evaluating..."
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="wiz-situation" className="text-xs font-medium text-text-secondary">
                  Current Situation (Stated Facts)
                </label>
                <Textarea
                  id="wiz-situation"
                  rows={4}
                  value={input.currentSituation}
                  onChange={(e) => setInput({ ...input, currentSituation: e.target.value })}
                  placeholder="Describe your concrete baseline: current role, savings, commitments, momentum..."
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="wiz-motivations" className="text-xs font-medium text-text-secondary">
                  Core Motivations
                </label>
                <Textarea
                  id="wiz-motivations"
                  rows={3}
                  value={input.motivations}
                  onChange={(e) => setInput({ ...input, motivations: e.target.value })}
                  placeholder="What are you optimizing for or hoping to change?"
                />
              </div>
            </>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-text-secondary">
                Define 2 to 6 distinct options. Doppelgänger will synthesize Safe, Balanced, and Bold paths grounded in these choices.
              </p>
              {input.options.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="rounded-xl border border-border-subtle bg-bg-surface/60 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-text-muted">Option {idx + 1}</span>
                    {input.options.length > 2 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setInput({
                            ...input,
                            options: input.options.filter((item) => item.id !== opt.id),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-accent-rose" />
                      </Button>
                    )}
                  </div>
                  <Input
                    value={opt.label}
                    onChange={(e) =>
                      setInput({
                        ...input,
                        options: input.options.map((item) =>
                          item.id === opt.id ? { ...item, label: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder="Option name"
                  />
                  <Textarea
                    rows={2}
                    value={opt.summary}
                    onChange={(e) =>
                      setInput({
                        ...input,
                        options: input.options.map((item) =>
                          item.id === opt.id ? { ...item, summary: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder="Brief description of what this option entails"
                  />
                </div>
              ))}
              {input.options.length < 6 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setInput({
                      ...input,
                      options: [
                        ...input.options,
                        { id: createId('opt'), label: '', summary: '' },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Option
                </Button>
              )}
            </div>
          )}

          {step === 4 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="wiz-horizon" className="text-xs font-medium text-text-secondary">
                    Primary Decision Horizon
                  </label>
                  <Select
                    id="wiz-horizon"
                    value={input.timeHorizon}
                    onChange={(e) =>
                      setInput({ ...input, timeHorizon: e.target.value as TimeHorizon })
                    }
                  >
                    <option value="6m">6 Months</option>
                    <option value="1y">1 Year</option>
                    <option value="3y">3 Years</option>
                    <option value="5y">5 Years</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="wiz-finance" className="text-xs font-medium text-text-secondary">
                    Financial Context & Runway
                  </label>
                  <Input
                    id="wiz-finance"
                    value={input.financialContext}
                    onChange={(e) => setInput({ ...input, financialContext: e.target.value })}
                    placeholder="e.g., $25k operational savings, $3k/mo burn"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-text-secondary">
                  Hard Constraints
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newConstraint}
                    onChange={(e) => setNewConstraint(e.target.value)}
                    placeholder="Add constraint (e.g., Keep $10k emergency fund untouched)"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newConstraint.trim()) {
                        e.preventDefault();
                        setInput({
                          ...input,
                          constraints: [...input.constraints, newConstraint.trim()],
                        });
                        setNewConstraint('');
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!newConstraint.trim()) return;
                      setInput({
                        ...input,
                        constraints: [...input.constraints, newConstraint.trim()],
                      });
                      setNewConstraint('');
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {input.constraints.map((c, idx) => (
                    <Badge key={`${c}-${idx}`} tone="neutral" className="gap-1.5">
                      <span>{c}</span>
                      <button
                        type="button"
                        aria-label={`Remove constraint ${c}`}
                        onClick={() =>
                          setInput({
                            ...input,
                            constraints: input.constraints.filter((_, i) => i !== idx),
                          })
                        }
                        className="hover:text-accent-rose cursor-pointer"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-text-secondary">
                  Key Assumptions (What must hold true?)
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newAssumption}
                    onChange={(e) => setNewAssumption(e.target.value)}
                    placeholder="e.g., First 2 customers convert within 90 days"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!newAssumption.trim()) return;
                      setInput({
                        ...input,
                        keyAssumptions: [...input.keyAssumptions, newAssumption.trim()],
                      });
                      setNewAssumption('');
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {input.keyAssumptions.map((item, idx) => (
                    <Badge key={`${item}-${idx}`} tone="amber" className="gap-1.5">
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setInput({
                            ...input,
                            keyAssumptions: input.keyAssumptions.filter((_, i) => i !== idx),
                          })
                        }
                        className="cursor-pointer"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-text-secondary">
                  Major Uncertainties / Unknowns
                </label>
                <div className="flex gap-2">
                  <Input
                    value={newUncertainty}
                    onChange={(e) => setNewUncertainty(e.target.value)}
                    placeholder="e.g., Enterprise security review cycle length"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!newUncertainty.trim()) return;
                      setInput({
                        ...input,
                        uncertainties: [...input.uncertainties, newUncertainty.trim()],
                      });
                      setNewUncertainty('');
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {input.uncertainties.map((item, idx) => (
                    <Badge key={`${item}-${idx}`} tone="neutral" className="gap-1.5">
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setInput({
                            ...input,
                            uncertainties: input.uncertainties.filter((_, i) => i !== idx),
                          })
                        }
                        className="cursor-pointer"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs text-text-secondary">
                Weight what matters most (1–10). You can also re-weight dynamically in the Comparison Dashboard after simulation.
              </p>
              <div className="space-y-3">
                {input.topPriorities.map((item, idx) => (
                  <div
                    key={item.priority}
                    className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-surface/60 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-text-primary">{item.priority}</span>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={item.weight}
                        aria-label={`Weight for ${item.priority}`}
                        onChange={(e) =>
                          setInput({
                            ...input,
                            topPriorities: input.topPriorities.map((p, i) =>
                              i === idx ? { ...p, weight: Number(e.target.value) } : p,
                            ),
                          })
                        }
                        className="accent-accent-blue"
                      />
                      <span className="w-6 text-right font-mono text-xs text-text-secondary">
                        {item.weight}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  placeholder="Add priority (e.g., Geographic flexibility)"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (!newPriority.trim()) return;
                    setInput({
                      ...input,
                      topPriorities: [
                        ...input.topPriorities,
                        { priority: newPriority.trim(), weight: 7 },
                      ],
                    });
                    setNewPriority('');
                  }}
                >
                  Add Priority
                </Button>
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-border-subtle bg-bg-surface/60 p-4 space-y-2 text-xs text-text-secondary">
                <p className="text-sm font-semibold text-text-primary">{input.title}</p>
                <p>{input.decisionQuestion}</p>
                <p>
                  <strong>Options ({input.options.length}):</strong>{' '}
                  {input.options.map((o) => o.label).join(' • ')}
                </p>
                <p>
                  <strong>Horizon:</strong> {input.timeHorizon} • <strong>Constraints:</strong>{' '}
                  {input.constraints.length}
                </p>
              </div>

              <div className="rounded-xl border border-border-subtle p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-accent-emerald" />
                    <span className="text-sm font-medium text-text-primary">
                      Local-First Brief Summary & Assumption Check
                    </span>
                  </div>
                  <Badge tone="emerald">PREFER_ON_DEVICE</Badge>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={summarizing}
                  onClick={() => void handleRunLocalSummary()}
                >
                  {summarizing ? 'Summarizing...' : 'Summarize & Extract Hidden Assumptions'}
                </Button>

                {input.aiSummary && (
                  <Alert tone="info" title="Structured Brief">
                    <div className="space-y-2 mt-1">
                      <p>{input.aiSummary}</p>
                      {summaryMeta && (
                        <p className="text-[11px] text-text-muted">
                          Source: {summaryMeta.actualSource} ({summaryMeta.modelId})
                        </p>
                      )}
                      {clarifyingQuestions.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5">
                          {clarifyingQuestions.map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Alert>
                )}
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-border-subtle p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={input.includeDecisionDNA}
                  onChange={(e) => setInput({ ...input, includeDecisionDNA: e.target.checked })}
                  className="mt-1 accent-accent-blue"
                />
                <div className="text-xs">
                  <span className="font-medium text-text-primary block">
                    Include My Decision DNA ({profile?.riskTolerance ?? 'moderate'} risk,{' '}
                    {profile?.financialRunwayMonths ?? 0}mo runway)
                  </span>
                  <span className="text-text-muted">
                    Uncheck to run this simulation purely from the inputs entered in this wizard.
                  </span>
                </div>
              </label>

              {env.isFirebaseConfigured && !profile?.cloudConsentGranted && (
                <Alert tone="warning" title="Cloud AI Consent Required for Live Gemini Simulation">
                  <div className="space-y-2 mt-1">
                    <p>
                      Generating Three Futures uses Gemini 3+ in the cloud (`ONLY_IN_CLOUD`). Grant consent below, or run using the offline template.
                    </p>
                    <Button size="sm" onClick={() => void grantCloudConsent(true)}>
                      <ShieldCheck className="h-4 w-4" />
                      Grant Cloud AI Consent
                    </Button>
                  </div>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="secondary" disabled={step === 1} onClick={handleBack}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {step < 7 ? (
          <Button type="button" onClick={handleNext}>
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {env.isFirebaseConfigured ? (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void handleRunSimulation(true)}
                >
                  Use Offline Template
                </Button>
                <Button
                  type="button"
                  disabled={!profile?.cloudConsentGranted}
                  onClick={() => void handleRunSimulation(false)}
                >
                  <Sparkles className="h-4 w-4" />
                  Generate Three Futures (Hybrid AI)
                </Button>
              </>
            ) : (
              <Button type="button" onClick={() => void handleRunSimulation(true)}>
                <Sparkles className="h-4 w-4" />
                Generate Three Futures (Demo Template)
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
