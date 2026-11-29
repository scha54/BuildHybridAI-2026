import {
  fetchAndActivate,
  getBoolean,
  getNumber,
  getRemoteConfig,
  getString,
  type RemoteConfig,
} from 'firebase/remote-config';
import { getFirebaseApp } from '@/services/firebase/app';

export interface DoppelgangerRemoteConfig {
  cloudModelPrimary: string;
  cloudModelFast: string;
  enableHybridOnDevice: boolean;
  maxWhatIfBranches: number;
  companionMaxTurns: number;
  source: 'defaults' | 'remote_config';
}

export const REMOTE_CONFIG_DEFAULTS = {
  cloud_model_primary: 'gemini-3.8-flash',
  cloud_model_fast: 'gemini-3.5-flash-lite',
  enable_hybrid_on_device: true,
  max_what_if_branches: 10,
  companion_max_turns: 30,
} as const;

let cachedConfig: DoppelgangerRemoteConfig = {
  cloudModelPrimary: REMOTE_CONFIG_DEFAULTS.cloud_model_primary,
  cloudModelFast: REMOTE_CONFIG_DEFAULTS.cloud_model_fast,
  enableHybridOnDevice: REMOTE_CONFIG_DEFAULTS.enable_hybrid_on_device,
  maxWhatIfBranches: REMOTE_CONFIG_DEFAULTS.max_what_if_branches,
  companionMaxTurns: REMOTE_CONFIG_DEFAULTS.companion_max_turns,
  source: 'defaults',
};

let rcInstance: RemoteConfig | null = null;

export async function refreshRemoteConfig(): Promise<DoppelgangerRemoteConfig> {
  const app = getFirebaseApp();
  if (!app) return cachedConfig;

  try {
    if (!rcInstance) {
      rcInstance = getRemoteConfig(app);
      rcInstance.defaultConfig = { ...REMOTE_CONFIG_DEFAULTS };
      rcInstance.settings.minimumFetchIntervalMillis = import.meta.env.DEV ? 60_000 : 3_600_000;
    }

    await fetchAndActivate(rcInstance);

    cachedConfig = {
      cloudModelPrimary:
        getString(rcInstance, 'cloud_model_primary') || REMOTE_CONFIG_DEFAULTS.cloud_model_primary,
      cloudModelFast:
        getString(rcInstance, 'cloud_model_fast') || REMOTE_CONFIG_DEFAULTS.cloud_model_fast,
      enableHybridOnDevice: getBoolean(rcInstance, 'enable_hybrid_on_device'),
      maxWhatIfBranches:
        getNumber(rcInstance, 'max_what_if_branches') || REMOTE_CONFIG_DEFAULTS.max_what_if_branches,
      companionMaxTurns:
        getNumber(rcInstance, 'companion_max_turns') || REMOTE_CONFIG_DEFAULTS.companion_max_turns,
      source: 'remote_config',
    };
  } catch {
    // Keep safe in-app defaults if offline or Remote Config is unprovisioned
  }

  return cachedConfig;
}

export function getActiveRemoteConfig(): DoppelgangerRemoteConfig {
  return cachedConfig;
}
