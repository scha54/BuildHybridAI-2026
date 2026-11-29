import { LocalDemoStorageService } from '@/services/storage/localDemoStorage';
import { FirestoreStorageService } from '@/services/firebase/firestoreStorage';
import type { WorkspaceStorageService } from '@/services/storage/types';

export type { WorkspaceStorageService } from '@/services/storage/types';

const localDemoStorage = new LocalDemoStorageService();
const firestoreStorage = new FirestoreStorageService();

export function getWorkspaceStorage(isDemo: boolean): WorkspaceStorageService {
  return isDemo ? localDemoStorage : firestoreStorage;
}
