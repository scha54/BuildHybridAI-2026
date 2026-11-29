import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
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
import {
  aiConversationSchema,
  decisionScenarioSchema,
  decisionSchema,
  journalEntrySchema,
  userProfileSchema,
  whatIfBranchSchema,
} from '@/domain/schemas';
import { normalizeDecisionScenarios } from '@/domain/decisionEngine';
import { getFirebaseDb } from '@/services/firebase/app';
import type { WorkspaceStorageService } from '@/services/storage/types';

function requireDb(): Firestore {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error('Firestore is not configured. Check your Firebase environment variables.');
  }
  return db;
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (entry !== undefined) {
        clean[key] = stripUndefinedDeep(entry);
      }
    }
    return clean as T;
  }
  return value;
}

export class FirestoreStorageService implements WorkspaceStorageService {
  readonly mode = 'firestore' as const;

  async getProfile(uid: string): Promise<UserProfile | null> {
    const db = requireDb();
    const snap = await getDoc(doc(db, 'users', uid, 'profile', 'main'));
    if (!snap.exists()) return null;
    const parsed = userProfileSchema.safeParse(snap.data());
    return parsed.success ? parsed.data : null;
  }

  async saveProfile(profile: UserProfile): Promise<UserProfile> {
    const db = requireDb();
    const payload = userProfileSchema.parse({
      ...profile,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    });
    await setDoc(doc(db, 'users', payload.uid, 'profile', 'main'), stripUndefinedDeep(payload));
    return payload;
  }

  async listDecisions(uid: string): Promise<Decision[]> {
    const db = requireDb();
    const q = query(collection(db, 'users', uid, 'decisions'), orderBy('updatedAt', 'desc'));
    const snaps = await getDocs(q);
    const items: Decision[] = [];
    for (const docSnap of snaps.docs) {
      const parsed = decisionSchema.safeParse(docSnap.data());
      if (parsed.success) items.push(parsed.data);
    }
    return items;
  }

  async getDecision(uid: string, decisionId: string): Promise<Decision | null> {
    const db = requireDb();
    const snap = await getDoc(doc(db, 'users', uid, 'decisions', decisionId));
    if (!snap.exists()) return null;
    const parsed = decisionSchema.safeParse(snap.data());
    return parsed.success ? parsed.data : null;
  }

  async saveDecision(decision: Decision): Promise<Decision> {
    const db = requireDb();
    const payload = decisionSchema.parse({
      ...decision,
      title: decision.input.title || decision.title,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    });
    await setDoc(
      doc(db, 'users', payload.uid, 'decisions', payload.id),
      stripUndefinedDeep(payload),
    );
    return payload;
  }

  async deleteDecision(uid: string, decisionId: string): Promise<void> {
    const db = requireDb();
    const subcollections = ['scenarios', 'branches', 'journal', 'conversations'] as const;
    const batch = writeBatch(db);

    for (const sub of subcollections) {
      const snaps = await getDocs(collection(db, 'users', uid, 'decisions', decisionId, sub));
      for (const item of snaps.docs) {
        batch.delete(item.ref);
      }
    }

    batch.delete(doc(db, 'users', uid, 'decisions', decisionId));
    await batch.commit();
  }

  async listScenarios(uid: string, decisionId: string): Promise<DecisionScenario[]> {
    const db = requireDb();
    const snaps = await getDocs(collection(db, 'users', uid, 'decisions', decisionId, 'scenarios'));
    const parsedList: DecisionScenario[] = [];
    for (const item of snaps.docs) {
      const parsed = decisionScenarioSchema.safeParse(item.data());
      if (parsed.success) parsedList.push(parsed.data);
    }
    return normalizeDecisionScenarios(parsedList);
  }

  async saveScenarios(
    uid: string,
    decisionId: string,
    scenarios: DecisionScenario[],
  ): Promise<void> {
    const db = requireDb();
    const batch = writeBatch(db);
    for (const scenario of normalizeDecisionScenarios(scenarios)) {
      const payload = decisionScenarioSchema.parse({
        ...scenario,
        uid,
        decisionId,
        schemaVersion: DOMAIN_SCHEMA_VERSION,
      });
      batch.set(
        doc(db, 'users', uid, 'decisions', decisionId, 'scenarios', payload.pathType),
        stripUndefinedDeep(payload),
      );
    }
    await batch.commit();
  }

  async listBranches(uid: string, decisionId: string): Promise<WhatIfBranch[]> {
    const db = requireDb();
    const q = query(
      collection(db, 'users', uid, 'decisions', decisionId, 'branches'),
      orderBy('createdAt', 'desc'),
    );
    const snaps = await getDocs(q);
    const items: WhatIfBranch[] = [];
    for (const item of snaps.docs) {
      const parsed = whatIfBranchSchema.safeParse(item.data());
      if (parsed.success) items.push(parsed.data);
    }
    return items;
  }

  async saveBranch(branch: WhatIfBranch): Promise<WhatIfBranch> {
    const db = requireDb();
    const payload = whatIfBranchSchema.parse({
      ...branch,
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    });
    await setDoc(
      doc(db, 'users', payload.uid, 'decisions', payload.decisionId, 'branches', payload.id),
      stripUndefinedDeep(payload),
    );
    return payload;
  }

  async listJournalEntries(uid: string, decisionId: string): Promise<JournalEntry[]> {
    const db = requireDb();
    const q = query(
      collection(db, 'users', uid, 'decisions', decisionId, 'journal'),
      orderBy('updatedAt', 'desc'),
    );
    const snaps = await getDocs(q);
    const items: JournalEntry[] = [];
    for (const item of snaps.docs) {
      const parsed = journalEntrySchema.safeParse(item.data());
      if (parsed.success) items.push(parsed.data);
    }
    return items;
  }

  async saveJournalEntry(entry: JournalEntry): Promise<JournalEntry> {
    const db = requireDb();
    const payload = journalEntrySchema.parse({
      ...entry,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    });
    await setDoc(
      doc(db, 'users', payload.uid, 'decisions', payload.decisionId, 'journal', payload.id),
      stripUndefinedDeep(payload),
    );
    return payload;
  }

  async deleteJournalEntry(uid: string, decisionId: string, entryId: string): Promise<void> {
    const db = requireDb();
    await deleteDoc(doc(db, 'users', uid, 'decisions', decisionId, 'journal', entryId));
  }

  async listConversations(uid: string, decisionId: string): Promise<AIConversation[]> {
    const db = requireDb();
    const q = query(
      collection(db, 'users', uid, 'decisions', decisionId, 'conversations'),
      orderBy('updatedAt', 'desc'),
    );
    const snaps = await getDocs(q);
    const items: AIConversation[] = [];
    for (const item of snaps.docs) {
      const parsed = aiConversationSchema.safeParse(item.data());
      if (parsed.success) items.push(parsed.data);
    }
    return items;
  }

  async saveConversation(conversation: AIConversation): Promise<AIConversation> {
    const db = requireDb();
    const payload = aiConversationSchema.parse({
      ...conversation,
      updatedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    });
    await setDoc(
      doc(
        db,
        'users',
        payload.uid,
        'decisions',
        payload.decisionId,
        'conversations',
        payload.id,
      ),
      stripUndefinedDeep(payload),
    );
    return payload;
  }

  async exportWorkspace(uid: string): Promise<UserWorkspaceExport> {
    const profile = await this.getProfile(uid);
    const decisions = await this.listDecisions(uid);

    const scenarioGroups = await Promise.all(
      decisions.map((d) => this.listScenarios(uid, d.id)),
    );
    const branchGroups = await Promise.all(decisions.map((d) => this.listBranches(uid, d.id)));
    const journalGroups = await Promise.all(
      decisions.map((d) => this.listJournalEntries(uid, d.id)),
    );
    const conversationGroups = await Promise.all(
      decisions.map((d) => this.listConversations(uid, d.id)),
    );

    return {
      exportedAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
      profile,
      decisions,
      scenarios: scenarioGroups.flat(),
      branches: branchGroups.flat(),
      journalEntries: journalGroups.flat(),
      conversations: conversationGroups.flat(),
    };
  }

  async deleteAllUserData(uid: string): Promise<void> {
    const db = requireDb();
    const decisions = await this.listDecisions(uid);
    for (const decision of decisions) {
      await this.deleteDecision(uid, decision.id);
    }
    await deleteDoc(doc(db, 'users', uid, 'profile', 'main'));
  }
}
