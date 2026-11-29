import type {
  AIConversation,
  Decision,
  DecisionScenario,
  JournalEntry,
  UserProfile,
  UserWorkspaceExport,
  WhatIfBranch,
} from '@/types/domain';

export interface WorkspaceStorageService {
  readonly mode: 'firestore' | 'local_demo';
  getProfile(uid: string): Promise<UserProfile | null>;
  saveProfile(profile: UserProfile): Promise<UserProfile>;
  listDecisions(uid: string): Promise<Decision[]>;
  getDecision(uid: string, decisionId: string): Promise<Decision | null>;
  saveDecision(decision: Decision): Promise<Decision>;
  deleteDecision(uid: string, decisionId: string): Promise<void>;
  listScenarios(uid: string, decisionId: string): Promise<DecisionScenario[]>;
  saveScenarios(uid: string, decisionId: string, scenarios: DecisionScenario[]): Promise<void>;
  listBranches(uid: string, decisionId: string): Promise<WhatIfBranch[]>;
  saveBranch(branch: WhatIfBranch): Promise<WhatIfBranch>;
  listJournalEntries(uid: string, decisionId: string): Promise<JournalEntry[]>;
  saveJournalEntry(entry: JournalEntry): Promise<JournalEntry>;
  deleteJournalEntry(uid: string, decisionId: string, entryId: string): Promise<void>;
  listConversations(uid: string, decisionId: string): Promise<AIConversation[]>;
  saveConversation(conversation: AIConversation): Promise<AIConversation>;
  exportWorkspace(uid: string): Promise<UserWorkspaceExport>;
  deleteAllUserData(uid: string): Promise<void>;
}
