import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/shared/toast-context';
import { useAuth } from '@/features/auth/auth-context';
import type { Decision } from '@/types/domain';

export default function DashboardPage() {
  const { user, profile, storage, grantCloudConsent } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [decisions, setDecisions] = React.useState<Decision[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pendingDelete, setPendingDelete] = React.useState<Decision | null>(null);

  const loadDecisions = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await storage.listDecisions(user.uid);
      setDecisions(list);
    } finally {
      setLoading(false);
    }
  }, [storage, user]);

  React.useEffect(() => {
    void loadDecisions();
  }, [loadDecisions]);

  const handleConfirmDelete = async () => {
    if (!user || !pendingDelete) return;
    await storage.deleteDecision(user.uid, pendingDelete.id);
    setDecisions((prev) => prev.filter((item) => item.id !== pendingDelete.id));
    notify({
      tone: 'success',
      title: 'Decision deleted',
      description: `Removed "${pendingDelete.title}".`,
    });
    setPendingDelete(null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Decision Workspace
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage your Decision DNA, explore active simulations, or launch a new 3-futures fork.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/demo">
            <Button variant="secondary">
              <Compass className="h-4 w-4" />
              Sample Decision
            </Button>
          </Link>
          <Link to="/decisions/new">
            <Button>
              <PlusCircle className="h-4 w-4" />
              New Simulation
            </Button>
          </Link>
        </div>
      </div>

      {profile && !profile.onboardingCompleted && (
        <Alert tone="info" title="Complete your privacy & cloud AI preference">
          <div className="space-y-3 mt-1">
            <p>
              Doppelgänger runs lightweight extraction on-device when Gemini Nano is ready, and requires your explicit permission before sending decision context to Gemini in the cloud.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void grantCloudConsent(true)}>
                <ShieldCheck className="h-4 w-4" />
                Enable Cloud AI Reasoning (Recommended)
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void grantCloudConsent(false)}
              >
                Keep Local / Offline Template Only
              </Button>
            </div>
          </div>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-accent-violet" />
                My Decision DNA
              </CardTitle>
              <Badge tone={profile?.cloudConsentGranted ? 'emerald' : 'amber'}>
                {profile?.cloudConsentGranted ? 'Cloud AI Enabled' : 'Local Only'}
              </Badge>
            </div>
            <CardDescription>
              Standing values, constraints, and financial cushion used when you opt in.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-text-secondary">
            <div className="flex justify-between">
              <span className="text-text-muted">Risk Posture:</span>
              <span className="font-medium capitalize text-text-primary">
                {profile?.riskTolerance ?? 'moderate'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Liquid Runway:</span>
              <span className="font-medium text-text-primary">
                {profile?.financialRunwayMonths ?? 0} months
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Default Horizon:</span>
              <span className="font-medium text-text-primary">
                {profile?.preferredHorizon ?? '1y'}
              </span>
            </div>
            <div className="pt-1 flex flex-wrap gap-1.5">
              {(profile?.priorities ?? []).slice(0, 4).map((priority) => (
                <Badge key={priority} tone="neutral">
                  {priority}
                </Badge>
              ))}
            </div>
            <div className="pt-2">
              <Link to="/profile">
                <Button variant="secondary" size="sm" className="w-full">
                  Edit Decision DNA
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Your Decision Simulations</CardTitle>
              <CardDescription>
                {user?.isDemo
                  ? 'Stored locally in your browser (Demo Mode).'
                  : 'Synced privately to your Firestore workspace.'}
              </CardDescription>
            </div>
            <Badge tone="neutral">{decisions.length} total</Badge>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : decisions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-strong p-8 text-center space-y-3">
                <Sparkles className="h-6 w-6 text-accent-blue mx-auto" />
                <p className="text-sm font-medium text-text-primary">No simulations yet</p>
                <p className="text-xs text-text-muted">
                  Start the 7-step Decision Wizard or inspect our fictional AI startup sample first.
                </p>
                <div className="flex justify-center gap-2">
                  <Button size="sm" onClick={() => navigate('/decisions/new')}>
                    Start Decision Wizard
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/demo')}>
                    View Sample
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {decisions.map((decision) => (
                  <div
                    key={decision.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-surface/60 p-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={decision.isSample ? `/decisions/${decision.id}` : `/decisions/${decision.id}`}
                          className="text-sm font-semibold text-text-primary hover:text-accent-blue transition-colors truncate"
                        >
                          {decision.title}
                        </Link>
                        {decision.isSample && <Badge tone="amber">Fictional Sample</Badge>}
                        <Badge tone={decision.status === 'completed' ? 'emerald' : 'neutral'}>
                          {decision.status}
                        </Badge>
                        {decision.preferredPath && (
                          <Badge tone="violet">Preferred: {decision.preferredPath}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-text-muted line-clamp-1">
                        {decision.input.decisionQuestion}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={
                          decision.status === 'draft'
                            ? `/decisions/new?draft=${decision.id}`
                            : `/decisions/${decision.id}`
                        }
                      >
                        <Button size="sm" variant="secondary">
                          {decision.status === 'draft' ? 'Resume Draft' : 'Open'}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${decision.title}`}
                        onClick={() => setPendingDelete(decision)}
                      >
                        <Trash2 className="h-4 w-4 text-accent-rose" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete simulation?"
        description="This permanently removes the decision, its three scenarios, What-If branches, journal entries, and companion history."
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void handleConfirmDelete()}>
            Delete Permanently
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
