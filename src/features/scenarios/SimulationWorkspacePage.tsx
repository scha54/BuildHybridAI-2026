import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Sparkles } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { useToast } from '@/components/shared/toast-context';
import { normalizeDecisionScenarios } from '@/domain/decisionEngine';
import {
  SAMPLE_CONVERSATIONS,
  SAMPLE_DECISION,
  SAMPLE_DECISION_ID,
  SAMPLE_JOURNAL_ENTRIES,
  SAMPLE_SCENARIOS,
  SAMPLE_UID,
  SAMPLE_USER_PROFILE,
  SAMPLE_WHAT_IF_BRANCHES,
} from '@/domain/sampleDecision';
import { useAuth } from '@/features/auth/auth-context';
import { createId } from '@/lib/utils';
import { ThreeFuturesView } from '@/features/scenarios/ThreeFuturesView';
import { TimelineExplorerView } from '@/features/scenarios/TimelineExplorerView';
import { ComparisonDashboardView } from '@/features/scenarios/ComparisonDashboardView';
import { WhatIfSimulatorView } from '@/features/scenarios/WhatIfSimulatorView';
import { DecisionJournalView } from '@/features/scenarios/DecisionJournalView';
import { CompanionChatView } from '@/features/scenarios/CompanionChatView';
import type {
  AIConversation,
  Decision,
  DecisionScenario,
  JournalEntry,
  PathType,
  WhatIfBranch,
} from '@/types/domain';

export default function SimulationWorkspacePage({
  isDemoRoute = false,
}: {
  isDemoRoute?: boolean;
}) {
  const { decisionId } = useParams<{ decisionId: string }>();
  const { user, profile, storage, grantCloudConsent } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [decision, setDecision] = React.useState<Decision | null>(null);
  const [scenarios, setScenarios] = React.useState<DecisionScenario[]>([]);
  const [branches, setBranches] = React.useState<WhatIfBranch[]>([]);
  const [journalEntries, setJournalEntries] = React.useState<JournalEntry[]>([]);
  const [conversations, setConversations] = React.useState<AIConversation[]>([]);
  const [activeTab, setActiveTab] = React.useState('futures');

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      if (isDemoRoute) {
        if (!cancelled) {
          setDecision(SAMPLE_DECISION);
          setScenarios(normalizeDecisionScenarios(SAMPLE_SCENARIOS));
          setBranches(SAMPLE_WHAT_IF_BRANCHES);
          setJournalEntries(SAMPLE_JOURNAL_ENTRIES);
          setConversations(SAMPLE_CONVERSATIONS);
          setLoading(false);
        }
        return;
      }

      if (!user || !decisionId) {
        setLoading(false);
        return;
      }

      try {
        const [dec, scens, brs, jrn, convs] = await Promise.all([
          storage.getDecision(user.uid, decisionId),
          storage.listScenarios(user.uid, decisionId),
          storage.listBranches(user.uid, decisionId),
          storage.listJournalEntries(user.uid, decisionId),
          storage.listConversations(user.uid, decisionId),
        ]);
        if (!cancelled) {
          setDecision(dec);
          setScenarios(normalizeDecisionScenarios(scens));
          setBranches(brs);
          setJournalEntries(jrn);
          setConversations(convs);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [decisionId, isDemoRoute, storage, user]);

  const handleCloneSampleToWorkspace = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    const newId = createId('dec');
    const now = new Date().toISOString();
    const clonedDecision: Decision = {
      ...SAMPLE_DECISION,
      id: newId,
      uid: user.uid,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    };
    const clonedScenarios = SAMPLE_SCENARIOS.map((s) => ({
      ...s,
      decisionId: newId,
      uid: user.uid,
      createdAt: now,
      updatedAt: now,
    }));
    await storage.saveDecision(clonedDecision);
    await storage.saveScenarios(user.uid, newId, clonedScenarios);
    notify({
      tone: 'success',
      title: 'Sample cloned to your workspace',
      description: 'You can now save What-If branches and journal notes privately.',
    });
    navigate(`/decisions/${newId}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-4">
        <Skeleton className="h-10 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!decision) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <Alert tone="warning" title="Decision simulation not found">
          This decision may have been deleted or belongs to another account.
        </Alert>
        <Link to="/dashboard">
          <Button variant="secondary">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const effectiveUid = isDemoRoute ? SAMPLE_UID : (user?.uid ?? SAMPLE_UID);
  const effectiveProfile = isDemoRoute ? SAMPLE_USER_PROFILE : profile;

  const handleUpdatePreferredPath = async (path: PathType) => {
    const updated: Decision = {
      ...decision,
      preferredPath: path,
      updatedAt: new Date().toISOString(),
    };
    setDecision(updated);
    if (!isDemoRoute && user) {
      await storage.saveDecision(updated);
    }
    notify({
      tone: 'success',
      title: `Marked ${path.toUpperCase()} as preferred path`,
    });
  };

  const tabs: TabItem[] = [
    {
      id: 'futures',
      label: 'Three Futures',
      content: (
        <ThreeFuturesView
          scenarios={scenarios}
          preferredPath={decision.preferredPath}
          onSelectPreferredPath={(path) => void handleUpdatePreferredPath(path)}
        />
      ),
    },
    {
      id: 'timeline',
      label: 'Timeline Explorer',
      content: <TimelineExplorerView scenarios={scenarios} />,
    },
    {
      id: 'compare',
      label: 'Compare & Re-Weight',
      content: (
        <ComparisonDashboardView
          scenarios={scenarios}
          initialPriorities={decision.input.topPriorities}
        />
      ),
    },
    {
      id: 'whatif',
      label: `What-If? (${branches.length})`,
      content: (
        <WhatIfSimulatorView
          uid={effectiveUid}
          decision={decision}
          scenarios={scenarios}
          branches={branches}
          cloudConsentGranted={Boolean(effectiveProfile?.cloudConsentGranted)}
          readOnlyDemo={isDemoRoute}
          onBranchCreated={async (branch) => {
            setBranches((prev) => [branch, ...prev]);
            if (!isDemoRoute && user) {
              await storage.saveBranch(branch);
            }
          }}
        />
      ),
    },
    {
      id: 'journal',
      label: `Journal (${journalEntries.length})`,
      content: (
        <DecisionJournalView
          uid={effectiveUid}
          decisionId={decision.id}
          entries={journalEntries}
          preferredPath={decision.preferredPath}
          onSaveEntry={async (entry) => {
            setJournalEntries((prev) => [entry, ...prev.filter((e) => e.id !== entry.id)]);
            if (!isDemoRoute && user) {
              await storage.saveJournalEntry(entry);
            }
          }}
          onDeleteEntry={async (entryId) => {
            setJournalEntries((prev) => prev.filter((e) => e.id !== entryId));
            if (!isDemoRoute && user) {
              await storage.deleteJournalEntry(user.uid, decision.id, entryId);
            }
          }}
          onUpdatePreferredPath={handleUpdatePreferredPath}
        />
      ),
    },
    {
      id: 'companion',
      label: 'AI Companion',
      content: (
        <CompanionChatView
          uid={effectiveUid}
          decision={decision}
          scenarios={scenarios}
          profile={effectiveProfile}
          conversations={conversations}
          cloudConsentGranted={Boolean(effectiveProfile?.cloudConsentGranted)}
          readOnlyDemo={isDemoRoute}
          onSaveConversation={async (conv) => {
            setConversations([conv]);
            if (!isDemoRoute && user) {
              await storage.saveConversation(conv);
            }
          }}
          onGrantConsent={() => grantCloudConsent(true)}
        />
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={isDemoRoute ? '/' : '/dashboard'}
              className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isDemoRoute ? 'Home' : 'Dashboard'}
            </Link>
            {(isDemoRoute || decision.id === SAMPLE_DECISION_ID || decision.isSample) && (
              <Badge tone="amber">Fictional Sample Scenario — Maya Lin</Badge>
            )}
            <Badge tone="neutral" className="capitalize">
              {decision.input.category} • {decision.input.timeHorizon}
            </Badge>
            {decision.preferredPath && (
              <Badge tone="violet" className="uppercase">
                Preferred: {decision.preferredPath}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            {decision.title}
          </h1>
          <p className="text-sm text-text-secondary max-w-3xl">
            {decision.input.decisionQuestion}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isDemoRoute && (
            <Button variant="secondary" size="sm" onClick={() => void handleCloneSampleToWorkspace()}>
              <Copy className="h-4 w-4" />
              Clone to My Workspace
            </Button>
          )}
          <Link to="/decisions/new">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              New Decision
            </Button>
          </Link>
        </div>
      </div>

      <Tabs items={tabs} activeId={activeTab} onChange={setActiveTab} />
    </div>
  );
}
