import { beforeEach, describe, expect, it } from 'vitest';
import { LocalDemoStorageService } from '@/services/storage/localDemoStorage';
import { SAMPLE_DECISION_ID, SAMPLE_UID } from '@/domain/sampleDecision';
import { DOMAIN_SCHEMA_VERSION, type JournalEntry } from '@/types/domain';

describe('LocalDemoStorageService', () => {
  const storage = new LocalDemoStorageService();

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds sample profile, decision, and 3 scenarios for demo user', async () => {
    const profile = await storage.getProfile(SAMPLE_UID);
    const decisions = await storage.listDecisions(SAMPLE_UID);
    const scenarios = await storage.listScenarios(SAMPLE_UID, SAMPLE_DECISION_ID);

    expect(profile?.uid).toBe(SAMPLE_UID);
    expect(decisions).toHaveLength(1);
    expect(decisions[0]?.isSample).toBe(true);
    expect(scenarios.map((s) => s.pathType)).toEqual(['safe', 'balanced', 'bold']);
  });

  it('persists and deletes journal entries and cleans up user workspace', async () => {
    const entry: JournalEntry = {
      id: 'journal-test-1',
      decisionId: SAMPLE_DECISION_ID,
      uid: SAMPLE_UID,
      entryType: 'reflection',
      title: 'Test note',
      content: 'Testing local demo storage round-trip.',
      createdAt: '2026-11-29T00:00:00.000Z',
      updatedAt: '2026-11-29T00:00:00.000Z',
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };

    await storage.saveJournalEntry(entry);
    const listAfterAdd = await storage.listJournalEntries(SAMPLE_UID, SAMPLE_DECISION_ID);
    expect(listAfterAdd.some((item) => item.id === 'journal-test-1')).toBe(true);

    const exported = await storage.exportWorkspace(SAMPLE_UID);
    expect(exported.journalEntries.some((item) => item.id === 'journal-test-1')).toBe(true);

    await storage.deleteJournalEntry(SAMPLE_UID, SAMPLE_DECISION_ID, 'journal-test-1');
    const listAfterDelete = await storage.listJournalEntries(SAMPLE_UID, SAMPLE_DECISION_ID);
    expect(listAfterDelete.some((item) => item.id === 'journal-test-1')).toBe(false);

    await storage.deleteAllUserData(SAMPLE_UID);
    expect(window.localStorage.length).toBe(0);
  });
});
