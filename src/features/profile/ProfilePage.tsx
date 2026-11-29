import * as React from 'react';
import { Cpu, Save, Sparkles } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/shared/toast-context';
import { getAppEnvironment } from '@/config/env';
import { createDefaultUserProfile } from '@/domain/decisionEngine';
import { useAuth } from '@/features/auth/auth-context';
import { extractPreferencesOfflineTemplate } from '@/services/ai/demoTemplateGenerator';
import { hybridAIService } from '@/services/ai/hybridAIService';
import type {
  InferenceMetadata,
  PreferenceExtractionResult,
  RiskTolerance,
  TimeHorizon,
  UserProfile,
} from '@/types/domain';

function splitList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function ProfilePage() {
  const { user, profile, saveProfile } = useAuth();
  const { notify } = useToast();
  const env = React.useMemo(() => getAppEnvironment(), []);

  const [form, setForm] = React.useState<UserProfile>(() =>
    profile ?? createDefaultUserProfile(user?.uid ?? 'demo', user?.displayName ?? 'Explorer'),
  );
  const [prioritiesText, setPrioritiesText] = React.useState(() => form.priorities.join(', '));
  const [valuesText, setValuesText] = React.useState(() => form.coreValues.join(', '));
  const [constraintsText, setConstraintsText] = React.useState(() => form.constraints.join(', '));
  const [nonNegText, setNonNegText] = React.useState(() => form.nonNegotiables.join(', '));
  const [saving, setSaving] = React.useState(false);

  const [rawNotes, setRawNotes] = React.useState('');
  const [extracting, setExtracting] = React.useState(false);
  const [extracted, setExtracted] = React.useState<{
    data: PreferenceExtractionResult;
    meta: InferenceMetadata;
  } | null>(null);

  React.useEffect(() => {
    if (profile) {
      setForm(profile);
      setPrioritiesText(profile.priorities.join(', '));
      setValuesText(profile.coreValues.join(', '));
      setConstraintsText(profile.constraints.join(', '));
      setNonNegText(profile.nonNegotiables.join(', '));
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        ...form,
        onboardingCompleted: true,
        priorities: splitList(prioritiesText),
        coreValues: splitList(valuesText),
        constraints: splitList(constraintsText),
        nonNegotiables: splitList(nonNegText),
      });
      notify({
        tone: 'success',
        title: 'Decision DNA saved',
        description: 'Your personal context is updated for future simulations.',
      });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Save failed',
        description: error instanceof Error ? error.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExtractPreferences = async () => {
    if (rawNotes.trim().length < 10) {
      notify({
        tone: 'error',
        title: 'Add a few sentences first',
        description: 'Paste at least 10 characters describing your priorities or constraints.',
      });
      return;
    }

    setExtracting(true);
    try {
      if (env.isFirebaseConfigured) {
        const res = await hybridAIService.extractPreferences(rawNotes, {
          cloudConsentGranted: form.cloudConsentGranted,
        });
        setExtracted({ data: res.data, meta: res.inferenceMeta });
      } else {
        const res = extractPreferencesOfflineTemplate(rawNotes);
        setExtracted({ data: res.data, meta: res.inferenceMeta });
      }
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Extraction paused',
        description: error instanceof Error ? error.message : 'Check cloud consent or try offline template.',
      });
    } finally {
      setExtracting(false);
    }
  };

  const applyExtracted = () => {
    if (!extracted) return;
    if (extracted.data.riskTolerance) {
      setForm((prev) => ({ ...prev, riskTolerance: extracted.data.riskTolerance! }));
    }
    if (extracted.data.priorities.length > 0) {
      setPrioritiesText(extracted.data.priorities.join(', '));
    }
    if (extracted.data.coreValues.length > 0) {
      setValuesText(extracted.data.coreValues.join(', '));
    }
    if (extracted.data.constraints.length > 0) {
      setConstraintsText(extracted.data.constraints.join(', '));
    }
    setForm((prev) => ({
      ...prev,
      lifeContextSummary: prev.lifeContextSummary || extracted.data.summary,
    }));
    notify({
      tone: 'success',
      title: 'Applied extracted preferences',
      description: 'Review the fields below and click Save Decision DNA to persist.',
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          My Decision DNA
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Define your standing risk tolerance, financial buffer, values, and constraints. You control per decision whether this profile is shared with Cloud AI.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-accent-emerald" />
              Local-First Preference Extractor
            </CardTitle>
            <Badge tone="emerald">PREFER_ON_DEVICE</Badge>
          </div>
          <CardDescription>
            Paste raw journal notes about what matters to you. Runs on-device with Chrome Gemini Nano when available (falls back to cloud if consented, or offline template in Demo mode).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            rows={3}
            placeholder="Example: I want high learning velocity and autonomy, but I cannot risk dropping below 4 months of emergency savings because of rent obligations..."
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={extracting}
              onClick={() => void handleExtractPreferences()}
            >
              <Sparkles className="h-4 w-4 text-accent-blue" />
              {extracting ? 'Extracting...' : 'Extract Preferences'}
            </Button>
            {extracted && (
              <Badge
                tone={
                  extracted.meta.actualSource === 'on_device'
                    ? 'emerald'
                    : extracted.meta.actualSource === 'in_cloud'
                      ? 'blue'
                      : 'amber'
                }
              >
                Source: {extracted.meta.actualSource} ({extracted.meta.modelId})
              </Badge>
            )}
          </div>

          {extracted && (
            <Alert tone="info" title="Extracted Preferences Ready to Apply">
              <div className="space-y-2 mt-1">
                <p>{extracted.data.summary}</p>
                <p>
                  <strong>Priorities:</strong> {extracted.data.priorities.join(', ') || 'None'}
                </p>
                <p>
                  <strong>Constraints:</strong> {extracted.data.constraints.join(', ') || 'None'}
                </p>
                <Button type="button" size="sm" onClick={applyExtracted}>
                  Apply to Decision DNA Form
                </Button>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      <form onSubmit={(e) => void handleSave(e)}>
        <Card>
          <CardHeader>
            <CardTitle>Profile Parameters</CardTitle>
            <CardDescription>
              Comma-separated values keep tags tidy and readable across your simulations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="dna-name" className="text-xs font-medium text-text-secondary">
                  Display Name
                </label>
                <Input
                  id="dna-name"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dna-stage" className="text-xs font-medium text-text-secondary">
                  Current Role / Life Stage
                </label>
                <Input
                  id="dna-stage"
                  value={form.careerStage}
                  onChange={(e) => setForm({ ...form, careerStage: e.target.value })}
                  placeholder="e.g., Senior Engineer, Graduate Student, Founder"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="dna-risk" className="text-xs font-medium text-text-secondary">
                  Risk Tolerance
                </label>
                <Select
                  id="dna-risk"
                  value={form.riskTolerance}
                  onChange={(e) =>
                    setForm({ ...form, riskTolerance: e.target.value as RiskTolerance })
                  }
                >
                  <option value="conservative">Conservative — protect downside first</option>
                  <option value="moderate">Moderate — staged bets with safety gates</option>
                  <option value="ambitious">Ambitious — maximize asymmetric upside</option>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="dna-runway" className="text-xs font-medium text-text-secondary">
                    Runway (months)
                  </label>
                  <Input
                    id="dna-runway"
                    type="number"
                    min={0}
                    max={240}
                    value={form.financialRunwayMonths}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        financialRunwayMonths: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="dna-horizon" className="text-xs font-medium text-text-secondary">
                    Default Horizon
                  </label>
                  <Select
                    id="dna-horizon"
                    value={form.preferredHorizon}
                    onChange={(e) =>
                      setForm({ ...form, preferredHorizon: e.target.value as TimeHorizon })
                    }
                  >
                    <option value="6m">6 Months</option>
                    <option value="1y">1 Year</option>
                    <option value="3y">3 Years</option>
                    <option value="5y">5 Years</option>
                  </Select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dna-priorities" className="text-xs font-medium text-text-secondary">
                Top Priorities (comma-separated)
              </label>
              <Input
                id="dna-priorities"
                value={prioritiesText}
                onChange={(e) => setPrioritiesText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dna-values" className="text-xs font-medium text-text-secondary">
                Core Values (comma-separated)
              </label>
              <Input
                id="dna-values"
                value={valuesText}
                onChange={(e) => setValuesText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dna-constraints" className="text-xs font-medium text-text-secondary">
                Standing Constraints (comma-separated)
              </label>
              <Input
                id="dna-constraints"
                value={constraintsText}
                onChange={(e) => setConstraintsText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dna-nonneg" className="text-xs font-medium text-text-secondary">
                Non-Negotiables (comma-separated)
              </label>
              <Input
                id="dna-nonneg"
                value={nonNegText}
                onChange={(e) => setNonNegText(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="dna-summary" className="text-xs font-medium text-text-secondary">
                Life Context Summary
              </label>
              <Textarea
                id="dna-summary"
                rows={3}
                value={form.lifeContextSummary}
                onChange={(e) => setForm({ ...form, lifeContextSummary: e.target.value })}
                placeholder="Brief context that frames major decisions..."
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Decision DNA'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
