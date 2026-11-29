import { describe, expect, it, vi } from 'vitest';
import { InferenceMode, InferenceSource, type EnhancedGenerateContentResponse, type HybridParams } from 'firebase/ai';
import { createEmptyDecisionInput } from '@/domain/decisionEngine';
import { SAMPLE_DECISION, SAMPLE_SCENARIOS, SAMPLE_USER_PROFILE } from '@/domain/sampleDecision';
import { HybridAIError } from '@/services/ai/errors';
import { FirebaseHybridAIService, type HybridAIModelFactory } from '@/services/ai/hybridAIService';
import { clearAITelemetryEvents, getAITelemetryEvents } from '@/services/ai/telemetryStore';

function mockResponse(
  textValue: string,
  inferenceSource?: InferenceSource,
): EnhancedGenerateContentResponse {
  return {
    text: () => textValue,
    inlineDataParts: () => undefined,
    functionCalls: () => undefined,
    thoughtSummary: () => undefined,
    inferenceSource,
  };
}

describe('FirebaseHybridAIService', () => {
  it('routes extractPreferences with PREFER_ON_DEVICE and records honest on_device telemetry', async () => {
    clearAITelemetryEvents();
    const capturedParams: HybridParams[] = [];

    const factory: HybridAIModelFactory = {
      createModel: (params) => {
        capturedParams.push(params);
        return {
          initializeDeviceModel: vi.fn(async () => {}),
          generateContent: vi.fn(async () => ({
            response: mockResponse(
              JSON.stringify({
                riskTolerance: 'moderate',
                priorities: ['Stability', 'Growth'],
                constraints: ['6 months savings'],
                coreValues: ['Agency'],
                summary: 'Balanced focus.',
              }),
              InferenceSource.ON_DEVICE,
            ),
          })),
          startChat: vi.fn(),
        };
      },
    };

    const service = new FirebaseHybridAIService({
      modelFactory: factory,
      probeCapabilities: async () => ({
        hasPromptApi: true,
        availability: 'available',
        userAgent: 'test',
        checkedAt: new Date().toISOString(),
        notes: 'ready',
      }),
    });

    // Should succeed EVEN when cloudConsentGranted=false because on-device is available!
    const result = await service.extractPreferences('I value stability and growth.', {
      cloudConsentGranted: false,
    });

    expect(capturedParams[0]?.mode).toBe(InferenceMode.PREFER_ON_DEVICE);
    expect(result.inferenceMeta.actualSource).toBe('on_device');
    expect(result.inferenceMeta.fallbackUsed).toBe(false);
    expect(result.data.priorities).toEqual(['Stability', 'Growth']);
    expect(getAITelemetryEvents()[0]?.actualSource).toBe('on_device');
  });

  it('blocks cloud fallback or ONLY_IN_CLOUD calls when cloudConsentGranted is false', async () => {
    const factory: HybridAIModelFactory = {
      createModel: vi.fn(),
    };

    const service = new FirebaseHybridAIService({
      modelFactory: factory,
      probeCapabilities: async () => ({
        hasPromptApi: false,
        availability: 'unsupported',
        userAgent: 'test',
        checkedAt: new Date().toISOString(),
        notes: 'unsupported',
      }),
    });

    await expect(
      service.extractPreferences('notes', { cloudConsentGranted: false }),
    ).rejects.toMatchObject({ code: 'consent_required' });

    await expect(
      service.generateThreeFutures('u1', 'd1', createEmptyDecisionInput(), null, {
        cloudConsentGranted: false,
      }),
    ).rejects.toBeInstanceOf(HybridAIError);
  });

  it('marks fallbackUsed=true honestly when PREFER_ON_DEVICE runs in_cloud', async () => {
    const factory: HybridAIModelFactory = {
      createModel: () => ({
        initializeDeviceModel: vi.fn(async () => {}),
        generateContent: vi.fn(async () => ({
          response: mockResponse(
            JSON.stringify({
              conciseSummary: 'Summary of the decision draft.',
              extractedAssumptions: ['Runway stays stable'],
              clarifyingQuestions: ['What is your 90d check?'],
            }),
            InferenceSource.IN_CLOUD,
          ),
        })),
        startChat: vi.fn(),
      }),
    };

    const service = new FirebaseHybridAIService({
      modelFactory: factory,
      probeCapabilities: async () => ({
        hasPromptApi: false,
        availability: 'unsupported',
        userAgent: 'test',
        checkedAt: new Date().toISOString(),
        notes: 'unsupported',
      }),
    });

    const input = {
      ...createEmptyDecisionInput(),
      title: 'Test decision',
      decisionQuestion: 'Should I switch teams?',
      currentSituation: 'Currently senior engineer with 2 offers.',
    };

    const result = await service.summarizeDecision(input, { cloudConsentGranted: true });
    expect(result.inferenceMeta.actualSource).toBe('in_cloud');
    expect(result.inferenceMeta.fallbackUsed).toBe(true);
  });

  it('retries once on malformed JSON and succeeds if second response is valid', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        response: mockResponse('not valid json {', InferenceSource.IN_CLOUD),
      })
      .mockResolvedValueOnce({
        response: mockResponse(
          JSON.stringify({
            title: 'Branch test',
            impactSummary: 'Impact summary that is valid and thorough.',
            revisedTradeOffs: ['More caution needed'],
            revisedRisks: ['Runway shortens'],
            revisedMitigations: ['Keep reserve'],
            heuristicDeltas: { financialStability: -1 },
          }),
          InferenceSource.IN_CLOUD,
        ),
      });

    const service = new FirebaseHybridAIService({
      modelFactory: {
        createModel: () => ({
          initializeDeviceModel: vi.fn(async () => {}),
          generateContent,
          startChat: vi.fn(),
        }),
      },
    });

    const branchResult = await service.generateWhatIfBranch(
      'u1',
      SAMPLE_DECISION,
      SAMPLE_SCENARIOS,
      'Sales cycle doubles',
      'What if sales take 6 months?',
      'bold',
      { cloudConsentGranted: true },
    );

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(branchResult.data.title).toBe('Branch test');
  });

  it('classifies quota errors and supports multi-turn companion chat', async () => {
    const startChat = vi.fn(() => ({
      model: 'gemini-3.8-flash',
      sendMessage: vi.fn(async () => ({
        response: mockResponse('Grounded companion reply.', InferenceSource.IN_CLOUD),
      })),
      sendMessageStream: vi.fn(),
      getHistory: vi.fn(async () => []),
    }));

    const service = new FirebaseHybridAIService({
      modelFactory: {
        createModel: () => ({
          initializeDeviceModel: vi.fn(async () => {}),
          generateContent: vi.fn(async () => {
            throw new Error('429 RESOURCE_EXHAUSTED quota exceeded');
          }),
          startChat,
        }),
      },
    });

    const chatReply = await service.sendCompanionMessage(
      SAMPLE_DECISION,
      SAMPLE_SCENARIOS,
      SAMPLE_USER_PROFILE,
      [{ role: 'user', content: 'Hi' }],
      'Compare Safe vs Balanced',
      { cloudConsentGranted: true },
    );

    expect(chatReply.content).toBe('Grounded companion reply.');
    expect(chatReply.inferenceMeta.actualSource).toBe('in_cloud');

    await expect(
      service.generateWhatIfBranch(
        'u1',
        SAMPLE_DECISION,
        SAMPLE_SCENARIOS,
        'Test',
        'Test',
        'all',
        { cloudConsentGranted: true },
      ),
    ).rejects.toMatchObject({ code: 'quota_exceeded' });
  });
});
