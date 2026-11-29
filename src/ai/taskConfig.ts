import { InferenceMode } from 'firebase/ai';
import type { InferenceModeLabel } from '@/types/domain';

export type AITaskName =
  | 'extract_preferences'
  | 'summarize_decision'
  | 'extract_assumptions'
  | 'generate_three_futures'
  | 'generate_what_if_branch'
  | 'companion_chat';

export interface AITaskSpec {
  taskName: AITaskName;
  label: string;
  inferenceMode: InferenceMode;
  modeLabel: InferenceModeLabel;
  modelTier: 'fast' | 'primary';
  requiresCloudPossible: boolean;
  description: string;
}

export const AI_TASK_CLASSIFICATION: Record<AITaskName, AITaskSpec> = {
  extract_preferences: {
    taskName: 'extract_preferences',
    label: 'Decision DNA Preference Extraction',
    inferenceMode: InferenceMode.PREFER_ON_DEVICE,
    modeLabel: 'prefer_on_device',
    modelTier: 'fast',
    requiresCloudPossible: true,
    description:
      'Extracts risk tolerance, priorities, constraints, and values from plain text locally via Gemini Nano when available.',
  },
  summarize_decision: {
    taskName: 'summarize_decision',
    label: 'Decision Brief Summarization',
    inferenceMode: InferenceMode.PREFER_ON_DEVICE,
    modeLabel: 'prefer_on_device',
    modelTier: 'fast',
    requiresCloudPossible: true,
    description:
      'Condenses messy user decision context into a structured summary on-device first with cloud fallback.',
  },
  extract_assumptions: {
    taskName: 'extract_assumptions',
    label: 'Hidden Assumption Extraction',
    inferenceMode: InferenceMode.PREFER_ON_DEVICE,
    modeLabel: 'prefer_on_device',
    modelTier: 'fast',
    requiresCloudPossible: true,
    description:
      'Surfaces implicit beliefs and unstated constraints from decision inputs locally when Gemini Nano is ready.',
  },
  generate_three_futures: {
    taskName: 'generate_three_futures',
    label: 'Three Futures Simulation (Safe, Balanced, Bold)',
    inferenceMode: InferenceMode.ONLY_IN_CLOUD,
    modeLabel: 'only_in_cloud',
    modelTier: 'primary',
    requiresCloudPossible: true,
    description:
      'Deep multi-horizon synthesis across 3 distinct futures with 19-point structured depth via Gemini 3+ in the cloud.',
  },
  generate_what_if_branch: {
    taskName: 'generate_what_if_branch',
    label: 'What-If Assumption Branching',
    inferenceMode: InferenceMode.ONLY_IN_CLOUD,
    modeLabel: 'only_in_cloud',
    modelTier: 'primary',
    requiresCloudPossible: true,
    description:
      'Evaluates how reversing or stressing an assumption reshapes trade-offs, risks, and mitigations.',
  },
  companion_chat: {
    taskName: 'companion_chat',
    label: 'AI Decision Companion (Multi-turn Chat)',
    inferenceMode: InferenceMode.ONLY_IN_CLOUD,
    modeLabel: 'only_in_cloud',
    modelTier: 'primary',
    requiresCloudPossible: true,
    description:
      'Multi-turn startChat grounded strictly in the active decision, scenarios, and approved Decision DNA.',
  },
};
