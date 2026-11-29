import {
  DOMAIN_SCHEMA_VERSION,
  type AIConversation,
  type Decision,
  type DecisionScenario,
  type JournalEntry,
  type UserProfile,
  type UserWorkspaceExport,
  type WhatIfBranch,
} from '@/types/domain';
import { createDefaultUserProfile, normalizeDecisionScenarios } from '@/domain/decisionEngine';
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
import type { WorkspaceStorageService } from '@/services/storage/types';

const STORAGE_PREFIX = 'doppelganger.workspace.v1';

interface LocalWorkspaceStore {
  profile: UserProfile | null;
  decisions: Record<string, Decision>;
  scenarios: Record<string, DecisionScenario[]>;
  branches: Record<string, WhatIfBranch[]>;
  journal: Record<string, JournalEntry[]>;
  conversations: Record<string, AIConversation[]>;
}

function getStorageKey(uid: string): string {
  return `${STORAGE_PREFIX}.${uid}`;
}

function createSeededDemoStore(uid: string): LocalWorkspaceStore {
  const isDefaultSample = uid === SAMPLE_UID;
  const profile: UserProfile = isDefaultSample
    ? { ...SAMPLE_USER_PROFILE }
    : {
        ...createDefaultUserProfile(uid, 'Demo Explorer'),
        onboardingCompleted: true,
        riskTolerance: 'moderate',
        financialRunwayMonths: 9,
      };

  const sampleDecision: Decision = {
    ...SAMPLE_DECISION,
    uid,
  };

  return {
    profile,
    decisions: {
      [SAMPLE_DECISION_ID]: sampleDecision,
    },
    scenarios: {
      [SAMPLE_DECISION_ID]: SAMPLE_SCENARIOS.map((s) => ({ ...s, uid })),
    },
    branches: {
      [SAMPLE_DECISION_ID]: SAMPLE_WHAT_IF_BRANCHES.map((b) => ({ ...b, uid })),
    },
    journal: {
      [SAMPLE_DECISION_ID]: SAMPLE_JOURNAL_ENTRIES.map((j) => ({ ...j, uid })),
    },
    conversations: {
      [SAMPLE_DECISION_ID]: SAMPLE_CONVERSATIONS.map((c) => ({ ...c, uid })),
    },
  };
}

function readStore(uid: string): LocalWorkspaceStore {
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) {
      const seeded = createSeededDemoStore(uid);
      writeStore(uid, seeded);
      return seeded;
    }
    return JSON.parse(raw) as LocalWorkspaceStore;
  } catch {
    return createSeededDemoStore(uid);
  }
}

function writeStore(uid: string, store: LocalWorkspaceStore): void {
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export class LocalDemoStorageService implements WorkspaceStorageService {
  readonly mode = 'local_demo' as const;

  async getProfile(uid: string): Promise<UserProfile | null> {
    return readStore(uid).profile;
  }

  async saveProfile(profile: UserProfile): Promise<UserProfile> {
    const store = readStore(profile.uid);
    const updated: UserProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
    store.profile = updated;
    writeStore(profile.uid, store);
    return updated;
  }

  async listDecisions(uid: string): Promise<Decision[]> {
    const store = readStore(uid);
    return Object.values(store.decisions).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  async getDecision(uid: string, decisionId: string): Promise<Decision | null> {
    const store = readStore(uid);
    return store.decisions[decisionId] ?? null;
  }

  async saveDecision(decision: Decision): Promise<Decision> {
    const store = readStore(decision.uid);
    const updated: Decision = {
      ...decision,
      title: decision.input.title || decision.title,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
    store.decisions[decision.id] = updated;
    writeStore(decision.uid, store);
    return updated;
  }

  async deleteDecision(uid: string, decisionId: string): Promise<void> {
    const store = readStore(uid);
    delete store.decisions[decisionId];
    delete store.scenarios[decisionId];
    delete store.branches[decisionId];
    delete store.journal[decisionId];
    delete store.conversations[decisionId];
    writeStore(uid, store);
  }

  async listScenarios(uid: string, decisionId: string): Promise<DecisionScenario[]> {
    const store = readStore(uid);
    return normalizeDecisionScenarios(store.scenarios[decisionId] ?? []);
  }

  async saveScenarios(
    uid: string,
    decisionId: string,
    scenarios: DecisionScenario[],
  ): Promise<void> {
    const store = readStore(uid);
    store.scenarios[decisionId] = normalizeDecisionScenarios(scenarios);
    writeStore(uid, store);
  }

  async listBranches(uid: string, decisionId: string): Promise<WhatIfBranch[]> {
    const store = readStore(uid);
    return [...(store.branches[decisionId] ?? [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }

  async saveBranch(branch: WhatIfBranch): Promise<WhatIfBranch> {
    const store = readStore(branch.uid);
    const existing = store.branches[branch.decisionId] ?? [];
    store.branches[branch.decisionId] = [
      branch,
      ...existing.filter((item) => item.id !== branch.id),
    ];
    writeStore(branch.uid, store);
    return branch;
  }

  async listJournalEntries(uid: string, decisionId: string): Promise<JournalEntry[]> {
    const store = readStore(uid);
    return [...(store.journal[decisionId] ?? [])].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  async saveJournalEntry(entry: JournalEntry): Promise<JournalEntry> {
    const store = readStore(entry.uid);
    const existing = store.journal[entry.decisionId] ?? [];
    const updated: JournalEntry = {
      ...entry,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
    store.journal[entry.decisionId] = [
      updated,
      ...existing.filter((item) => item.id !== entry.id),
    ];
    writeStore(entry.uid, store);
    return updated;
  }

  async deleteJournalEntry(uid: string, decisionId: string, entryId: string): Promise<void> {
    const store = readStore(uid);
    const existing = store.journal[decisionId] ?? [];
    store.journal[decisionId] = existing.filter((item) => item.id !== entryId);
    writeStore(uid, store);
  }

  async listConversations(uid: string, decisionId: string): Promise<AIConversation[]> {
    const store = readStore(uid);
    return [...(store.conversations[decisionId] ?? [])].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  async saveConversation(conversation: AIConversation): Promise<AIConversation> {
    const store = readStore(conversation.uid);
    const existing = store.conversations[conversation.decisionId] ?? [];
    const updated: AIConversation = {
      ...conversation,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
    store.conversations[conversation.decisionId] = [
      updated,
      ...existing.filter((item) => item.id !== conversation.id),
    ];
    writeStore(conversation.uid, store);
    return updated;
  }

  async exportWorkspace(uid: string): Promise<UserWorkspaceExport> {
    const store = readStore(uid);
    return {
      exportedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
      profile: store.profile,
      decisions: Object.values(store.decisions),
      scenarios: Object.values(store.scenarios).flat(),
      branches: Object.values(store.branches).flat(),
      journalEntries: Object.values(store.journal).flat(),
      conversations: Object.values(store.conversations).flat(),
    };
  }

  async deleteAllUserData(uid: string): Promise<void> {
    try {
      window.localStorage.removeItem(getStorageKey(uid));
    } catch {
      // Ignore
    }
  }
}
