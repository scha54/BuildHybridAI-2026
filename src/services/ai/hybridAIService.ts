import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type ChatSession,
  type EnhancedGenerateContentResponse,
  type GenerativeModel,
  type HybridParams,
} from 'firebase/ai';
import type { z } from 'zod';
import { AI_TASK_CLASSIFICATION, type AITaskName } from '@/ai/taskConfig';
import {
  buildCompanionSystemInstruction,
  buildDecisionSummaryPrompt,
  buildPreferenceExtractionPrompt,
  buildThreeFuturesPrompt,
  buildWhatIfBranchPrompt,
} from '@/ai/prompts';
import {
  decisionSummaryResultSchema,
  generatedThreeFuturesResponseSchema,
  generatedWhatIfResponseSchema,
  preferenceExtractionResultSchema,
} from '@/domain/schemas';
import {
  DOMAIN_SCHEMA_VERSION,
  type Decision,
  type DecisionInput,
  type DecisionScenario,
  type DecisionSummaryResult,
  type InferenceMetadata,
  type InferenceSourceLabel,
  type PathType,
  type PreferenceExtractionResult,
  type UserProfile,
  type WhatIfBranch,
} from '@/types/domain';
import { getFirebaseApp } from '@/services/firebase/app';
import { getActiveRemoteConfig } from '@/services/firebase/remoteConfig';
import {
  probeOnDeviceCapabilities,
  type BrowserAICapabilities,
} from '@/services/ai/browserCapabilities';
import { classifyAIError, HybridAIError } from '@/services/ai/errors';
import { recordAITelemetry } from '@/services/ai/telemetryStore';
import { createId } from '@/lib/utils';

export interface AIExecutionOptions {
  cloudConsentGranted: boolean;
}

export interface AIResultWithMeta<T> {
  data: T;
  inferenceMeta: InferenceMetadata;
}

export interface CompanionReply {
  content: string;
  inferenceMeta: InferenceMetadata;
}

export interface HybridAIModelFactory {
  createModel(params: HybridParams): Pick<
    GenerativeModel,
    'generateContent' | 'initializeDeviceModel' | 'startChat'
  >;
}

export interface AIProvider {
  initializeOnDeviceModel(
    onDownloadProgress?: (progress: number) => void,
  ): Promise<BrowserAICapabilities>;
  extractPreferences(
    rawNotes: string,
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<PreferenceExtractionResult>>;
  summarizeDecision(
    input: DecisionInput,
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<DecisionSummaryResult>>;
  generateThreeFutures(
    uid: string,
    decisionId: string,
    input: DecisionInput,
    profile: UserProfile | null,
    options: AIExecutionOptions,
  ): Promise<
    AIResultWithMeta<{
      scenarios: DecisionScenario[];
      comparisonSummary: string;
      tradeOffHighlights: string[];
      decisionTriggers: Array<{ condition: string; favorsPath: PathType }>;
    }>
  >;
  generateWhatIfBranch(
    uid: string,
    decision: Decision,
    scenarios: DecisionScenario[],
    assumptionChanged: string,
    promptDetail: string,
    affectedPathType: PathType | 'all',
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<WhatIfBranch>>;
  sendCompanionMessage(
    decision: Decision,
    scenarios: DecisionScenario[],
    profile: UserProfile | null,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    message: string,
    options: AIExecutionOptions,
  ): Promise<CompanionReply>;
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function mapInferenceSource(source: InferenceSource | undefined): InferenceSourceLabel {
  if (source === InferenceSource.ON_DEVICE) return 'on_device';
  if (source === InferenceSource.IN_CLOUD) return 'in_cloud';
  return 'unknown';
}

function createDefaultModelFactory(): HybridAIModelFactory | null {
  const app = getFirebaseApp();
  if (!app) return null;

  const ai = getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });

  return {
    createModel: (params: HybridParams) => getGenerativeModel(ai, params),
  };
}

export class FirebaseHybridAIService implements AIProvider {
  private readonly factoryOverride?: HybridAIModelFactory;
  private readonly probeCapabilities: () => Promise<BrowserAICapabilities>;

  constructor(options?: {
    modelFactory?: HybridAIModelFactory;
    probeCapabilities?: () => Promise<BrowserAICapabilities>;
  }) {
    this.factoryOverride = options?.modelFactory;
    this.probeCapabilities = options?.probeCapabilities ?? probeOnDeviceCapabilities;
  }

  private requireFactory(): HybridAIModelFactory {
    const factory = this.factoryOverride ?? createDefaultModelFactory();
    if (!factory) {
      throw new HybridAIError(
        'firebase_unconfigured',
        'Firebase AI Logic requires configured Firebase web credentials in .env.local.',
      );
    }
    return factory;
  }

  private getModelIdForTask(taskName: AITaskName): string {
    const rc = getActiveRemoteConfig();
    const spec = AI_TASK_CLASSIFICATION[taskName];
    return spec.modelTier === 'fast' ? rc.cloudModelFast : rc.cloudModelPrimary;
  }

  private buildHybridParams(
    taskName: AITaskName,
    jsonOutput: boolean,
    systemInstruction?: string,
  ): HybridParams {
    const rc = getActiveRemoteConfig();
    const spec = AI_TASK_CLASSIFICATION[taskName];
    const mode =
      spec.inferenceMode === InferenceMode.PREFER_ON_DEVICE && !rc.enableHybridOnDevice
        ? InferenceMode.ONLY_IN_CLOUD
        : spec.inferenceMode;

    const modelId = this.getModelIdForTask(taskName);

    return {
      mode,
      inCloudParams: {
        model: modelId,
        ...(systemInstruction ? { systemInstruction } : {}),
        generationConfig: {
          ...(jsonOutput ? { responseMimeType: 'application/json' } : {}),
          maxOutputTokens: spec.modelTier === 'primary' ? 8192 : 2048,
        },
      },
    };
  }

  private async assertConsentForTask(
    taskName: AITaskName,
    options: AIExecutionOptions,
  ): Promise<void> {
    const spec = AI_TASK_CLASSIFICATION[taskName];
    if (spec.inferenceMode === InferenceMode.ONLY_IN_CLOUD) {
      if (!options.cloudConsentGranted) {
        throw new HybridAIError(
          'consent_required',
          'Explicit cloud AI sharing consent is required before sending decision context to Gemini in the cloud.',
        );
      }
      return;
    }

    if (spec.inferenceMode === InferenceMode.PREFER_ON_DEVICE) {
      const capabilities = await this.probeCapabilities();
      if (capabilities.availability !== 'available' && !options.cloudConsentGranted) {
        throw new HybridAIError(
          'consent_required',
          'On-device Gemini Nano is not currently available, and cloud fallback requires explicit cloud sharing consent.',
        );
      }
    }
  }

  private buildInferenceMetadata(
    taskName: AITaskName,
    response: EnhancedGenerateContentResponse,
    startedAt: number,
  ): InferenceMetadata {
    const spec = AI_TASK_CLASSIFICATION[taskName];
    const actualSource = mapInferenceSource(response.inferenceSource);
    const fallbackUsed =
      spec.modeLabel === 'prefer_on_device' && actualSource === 'in_cloud';

    return {
      taskName,
      modeUsed: spec.modeLabel,
      actualSource,
      modelId:
        actualSource === 'on_device'
          ? 'gemini-nano (on-device)'
          : this.getModelIdForTask(taskName),
      latencyMs: Math.max(0, Math.round(performance.now() - startedAt)),
      fallbackUsed,
      fallbackReason: fallbackUsed
        ? 'On-device model unavailable or unsupported for prompt; executed via cloud fallback.'
        : undefined,
      timestamp: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
  }

  private async runStructuredTask<T>(
    taskName: AITaskName,
    prompt: string,
    schema: z.ZodType<T>,
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<T>> {
    await this.assertConsentForTask(taskName, options);
    const factory = this.requireFactory();
    const params = this.buildHybridParams(taskName, true);
    const model = factory.createModel(params);

    const startedAt = performance.now();
    let lastValidationMessage = 'Invalid JSON';

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const activePrompt =
        attempt === 0
          ? prompt
          : `${prompt}\n\nYour previous output failed JSON/schema validation (${lastValidationMessage}). Return ONLY valid JSON matching the exact schema.`;

      try {
        const result = await model.generateContent(activePrompt);
        const text = result.response.text();
        const cleaned = stripJsonCodeFences(text);
        const parsedJson = JSON.parse(cleaned) as unknown;
        const validated = schema.safeParse(parsedJson);

        if (validated.success) {
          const inferenceMeta = this.buildInferenceMetadata(taskName, result.response, startedAt);
          recordAITelemetry(inferenceMeta);
          return {
            data: validated.data,
            inferenceMeta,
          };
        }

        lastValidationMessage = validated.error.issues
          .slice(0, 4)
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; ');
      } catch (err) {
        if (err instanceof SyntaxError) {
          lastValidationMessage = err.message;
          continue;
        }
        throw classifyAIError(err);
      }
    }

    throw new HybridAIError(
      'schema_validation_failed',
      `Model output did not match the required structured schema after 1 correction retry (${lastValidationMessage}).`,
    );
  }

  async initializeOnDeviceModel(
    onDownloadProgress?: (progress: number) => void,
  ): Promise<BrowserAICapabilities> {
    const factory = this.requireFactory();
    const model = factory.createModel({
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: { model: this.getModelIdForTask('extract_preferences') },
    });

    try {
      await model.initializeDeviceModel(onDownloadProgress);
    } catch (error) {
      throw classifyAIError(error);
    }

    return this.probeCapabilities();
  }

  async extractPreferences(
    rawNotes: string,
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<PreferenceExtractionResult>> {
    return this.runStructuredTask(
      'extract_preferences',
      buildPreferenceExtractionPrompt(rawNotes),
      preferenceExtractionResultSchema,
      options,
    );
  }

  async summarizeDecision(
    input: DecisionInput,
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<DecisionSummaryResult>> {
    return this.runStructuredTask(
      'summarize_decision',
      buildDecisionSummaryPrompt(input),
      decisionSummaryResultSchema,
      options,
    );
  }

  async generateThreeFutures(
    uid: string,
    decisionId: string,
    input: DecisionInput,
    profile: UserProfile | null,
    options: AIExecutionOptions,
  ): Promise<
    AIResultWithMeta<{
      scenarios: DecisionScenario[];
      comparisonSummary: string;
      tradeOffHighlights: string[];
      decisionTriggers: Array<{ condition: string; favorsPath: PathType }>;
    }>
  > {
    const response = await this.runStructuredTask(
      'generate_three_futures',
      buildThreeFuturesPrompt(input, profile),
      generatedThreeFuturesResponseSchema,
      options,
    );

    const now = new Date().toISOString();
    const scenarios: DecisionScenario[] = response.data.scenarios.map((item) => ({
      ...item,
      id: item.pathType,
      decisionId,
      uid,
      inferenceMeta: response.inferenceMeta,
      createdAt: now,
      updatedAt: now,
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    }));

    return {
      data: {
        scenarios,
        comparisonSummary: response.data.comparisonSummary,
        tradeOffHighlights: response.data.tradeOffHighlights,
        decisionTriggers: response.data.decisionTriggers,
      },
      inferenceMeta: response.inferenceMeta,
    };
  }

  async generateWhatIfBranch(
    uid: string,
    decision: Decision,
    scenarios: DecisionScenario[],
    assumptionChanged: string,
    promptDetail: string,
    affectedPathType: PathType | 'all',
    options: AIExecutionOptions,
  ): Promise<AIResultWithMeta<WhatIfBranch>> {
    const response = await this.runStructuredTask(
      'generate_what_if_branch',
      buildWhatIfBranchPrompt(decision, scenarios, assumptionChanged, promptDetail, affectedPathType),
      generatedWhatIfResponseSchema,
      options,
    );

    const branch: WhatIfBranch = {
      id: createId('branch'),
      decisionId: decision.id,
      uid,
      title: response.data.title,
      assumptionChanged,
      promptDetail,
      affectedPathType,
      impactSummary: response.data.impactSummary,
      revisedTradeOffs: response.data.revisedTradeOffs,
      revisedRisks: response.data.revisedRisks,
      revisedMitigations: response.data.revisedMitigations,
      heuristicDeltas: response.data.heuristicDeltas,
      inferenceMeta: response.inferenceMeta,
      createdAt: new Date().toISOString(),
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };

    return {
      data: branch,
      inferenceMeta: response.inferenceMeta,
    };
  }

  async sendCompanionMessage(
    decision: Decision,
    scenarios: DecisionScenario[],
    profile: UserProfile | null,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    message: string,
    options: AIExecutionOptions,
  ): Promise<CompanionReply> {
    await this.assertConsentForTask('companion_chat', options);
    const factory = this.requireFactory();
    const systemInstruction = buildCompanionSystemInstruction(decision, scenarios, profile);
    const params = this.buildHybridParams('companion_chat', false, systemInstruction);
    const model = factory.createModel(params);

    const startedAt = performance.now();
    try {
      const chat: ChatSession = model.startChat({
        history: history.map((item) => ({
          role: item.role === 'assistant' ? 'model' : 'user',
          parts: [{ type: 'text', text: item.content }],
        })),
      });
      const result = await chat.sendMessage(message);
      const inferenceMeta = this.buildInferenceMetadata(
        'companion_chat',
        result.response,
        startedAt,
      );
      recordAITelemetry(inferenceMeta);

      return {
        content: result.response.text(),
        inferenceMeta,
      };
    } catch (error) {
      throw classifyAIError(error);
    }
  }
}

export const hybridAIService = new FirebaseHybridAIService();
