import * as React from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { AI_TASK_CLASSIFICATION } from '@/ai/taskConfig';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Progress } from '@/components/ui/Progress';
import { useToast } from '@/components/shared/toast-context';
import { getAppEnvironment } from '@/config/env';
import { useAuth } from '@/features/auth/auth-context';
import { getAppCheckStatus } from '@/services/firebase/appCheck';
import { getActiveRemoteConfig, refreshRemoteConfig } from '@/services/firebase/remoteConfig';
import {
  probeOnDeviceCapabilities,
  type BrowserAICapabilities,
} from '@/services/ai/browserCapabilities';
import { hybridAIService } from '@/services/ai/hybridAIService';
import { clearAITelemetryEvents, subscribeAITelemetry } from '@/services/ai/telemetryStore';
import type { InferenceMetadata } from '@/types/domain';

export default function DiagnosticsPage() {
  const { profile, grantCloudConsent } = useAuth();
  const { notify } = useToast();
  const env = React.useMemo(() => getAppEnvironment(), []);
  const [capabilities, setCapabilities] = React.useState<BrowserAICapabilities | null>(null);
  const [telemetry, setTelemetry] = React.useState<InferenceMetadata[]>([]);
  const [remoteConfig, setRemoteConfig] = React.useState(() => getActiveRemoteConfig());
  const [appCheckStatus] = React.useState(() => getAppCheckStatus());
  const [downloadProgress, setDownloadProgress] = React.useState<number | null>(null);
  const [initializingNano, setInitializingNano] = React.useState(false);
  const [probing, setProbing] = React.useState(false);

  const runProbe = React.useCallback(async () => {
    setProbing(true);
    try {
      const caps = await probeOnDeviceCapabilities();
      setCapabilities(caps);
      const rc = await refreshRemoteConfig();
      setRemoteConfig(rc);
    } finally {
      setProbing(false);
    }
  }, []);

  React.useEffect(() => {
    void runProbe();
    return subscribeAITelemetry(setTelemetry);
  }, [runProbe]);

  const handlePrepareDeviceModel = async () => {
    setInitializingNano(true);
    setDownloadProgress(0);
    try {
      const updatedCaps = await hybridAIService.initializeOnDeviceModel((progress) => {
        setDownloadProgress(Math.round(progress * 100));
      });
      setCapabilities(updatedCaps);
      notify({
        tone: 'success',
        title: 'On-device model initialization finished',
        description: `Availability: ${updatedCaps.availability}`,
      });
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Could not initialize on-device Gemini Nano',
        description: error instanceof Error ? error.message : 'Check Chrome flags and Firebase setup.',
      });
    } finally {
      setInitializingNano(false);
      setDownloadProgress(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="blue" className="mb-2">
            <Activity className="h-3 w-3" />
            Honest Hybrid Telemetry
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Hybrid AI Diagnostics
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Real-time inspection of Chrome Gemini Nano availability, Firebase AI Logic routing, App Check, and actual execution sources from{' '}
            <code className="font-mono text-xs">result.response.inferenceSource</code>.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void runProbe()} disabled={probing}>
          <RefreshCw className={`h-4 w-4 ${probing ? 'animate-spin' : ''}`} />
          Re-probe Environment
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-accent-emerald" />
                On-Device Gemini Nano
              </CardTitle>
              <Badge
                tone={
                  capabilities?.availability === 'available'
                    ? 'emerald'
                    : capabilities?.availability === 'downloadable'
                      ? 'blue'
                      : 'amber'
                }
              >
                {capabilities?.availability ?? 'probing...'}
              </Badge>
            </div>
            <CardDescription>
              Probed directly via <code className="font-mono text-xs">window.LanguageModel.availability()</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-text-secondary">
            <p>{capabilities?.notes ?? 'Checking browser Prompt API support...'}</p>
            {downloadProgress !== null && (
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Downloading Gemini Nano</span>
                  <span>{downloadProgress}%</span>
                </div>
                <Progress value={downloadProgress} />
              </div>
            )}
            <Button
              size="sm"
              variant="secondary"
              disabled={
                initializingNano ||
                !env.isFirebaseConfigured ||
                capabilities?.availability === 'unsupported'
              }
              onClick={() => void handlePrepareDeviceModel()}
            >
              <Download className="h-3.5 w-3.5" />
              {initializingNano ? 'Initializing...' : 'Prepare On-Device Model'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-accent-blue" />
                Firebase & Remote Config
              </CardTitle>
              <Badge tone={env.isFirebaseConfigured ? 'emerald' : 'amber'}>
                {env.isFirebaseConfigured ? 'Configured' : 'Demo Fallback'}
              </Badge>
            </div>
            <CardDescription>
              Active models & App Check status
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-text-secondary">
            <div className="flex justify-between">
              <span className="text-text-muted">Primary Cloud Model:</span>
              <code className="font-mono text-text-primary">{remoteConfig.cloudModelPrimary}</code>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Fast Fallback Model:</span>
              <code className="font-mono text-text-primary">{remoteConfig.cloudModelFast}</code>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Config Source:</span>
              <span>{remoteConfig.source}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">App Check:</span>
              <span>{appCheckStatus.initialized ? appCheckStatus.mode : 'Not initialized'}</span>
            </div>
            {!env.isFirebaseConfigured && (
              <p className="pt-1 text-accent-amber">
                Missing env keys: {env.missingFirebaseKeys.join(', ')}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                {profile?.cloudConsentGranted ? (
                  <ShieldCheck className="h-4 w-4 text-accent-emerald" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-accent-amber" />
                )}
                Cloud Inference Consent
              </CardTitle>
              <Badge tone={profile?.cloudConsentGranted ? 'emerald' : 'amber'}>
                {profile?.cloudConsentGranted ? 'Granted' : 'Not Granted'}
              </Badge>
            </div>
            <CardDescription>
              Required before any prompt is transmitted to cloud Gemini models
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-text-secondary">
            <p>
              {profile?.cloudConsentGranted
                ? 'You have granted consent for cloud Gemini reasoning and fallback.'
                : 'Cloud reasoning is currently blocked unless you grant explicit consent.'}
            </p>
            <Button
              size="sm"
              variant={profile?.cloudConsentGranted ? 'secondary' : 'primary'}
              onClick={() => void grantCloudConsent(!profile?.cloudConsentGranted)}
            >
              {profile?.cloudConsentGranted ? 'Revoke Cloud Consent' : 'Grant Cloud Consent'}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hybrid Routing Policy by Task</CardTitle>
          <CardDescription>
            Every AI task declares an explicit Firebase AI Logic InferenceMode rather than guessing execution location.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2 pr-4 font-medium">Task</th>
                  <th className="py-2 pr-4 font-medium">InferenceMode</th>
                  <th className="py-2 pr-4 font-medium">Cloud Tier</th>
                  <th className="py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {Object.values(AI_TASK_CLASSIFICATION).map((spec) => (
                  <tr key={spec.taskName}>
                    <td className="py-2.5 pr-4 font-medium text-text-primary">{spec.label}</td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={spec.modeLabel === 'prefer_on_device' ? 'emerald' : 'blue'}>
                        {spec.modeLabel}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-text-secondary">
                      {spec.modelTier === 'fast'
                        ? remoteConfig.cloudModelFast
                        : remoteConfig.cloudModelPrimary}
                    </td>
                    <td className="py-2.5 text-text-secondary">{spec.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Inference Telemetry</CardTitle>
            <CardDescription>
              Logged directly from SDK responses and offline demo templates in this session.
            </CardDescription>
          </div>
          {telemetry.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAITelemetryEvents}>
              Clear Log
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {telemetry.length === 0 ? (
            <Alert tone="info" title="No inference calls recorded yet">
              Run preference extraction, summarize a decision draft, or generate Three Futures to observe live telemetry entries here.
            </Alert>
          ) : (
            <div className="space-y-2.5">
              {telemetry.map((entry, idx) => (
                <div
                  key={`${entry.timestamp}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-surface/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-accent-emerald shrink-0" />
                    <div>
                      <p className="font-medium text-text-primary">{entry.taskName}</p>
                      <p className="text-text-muted">
                        Model: <code className="font-mono">{entry.modelId}</code> • {entry.latencyMs}ms
                        {entry.fallbackReason ? ` • ${entry.fallbackReason}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="neutral">{entry.modeUsed}</Badge>
                    <Badge
                      tone={
                        entry.actualSource === 'on_device'
                          ? 'emerald'
                          : entry.actualSource === 'in_cloud'
                            ? 'blue'
                            : 'amber'
                      }
                    >
                      {entry.actualSource}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
