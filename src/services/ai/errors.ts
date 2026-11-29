export type HybridAIErrorCode =
  | 'consent_required'
  | 'firebase_unconfigured'
  | 'app_check_required'
  | 'quota_exceeded'
  | 'network_error'
  | 'schema_validation_failed'
  | 'on_device_unavailable'
  | 'blocked_by_safety'
  | 'unknown';

export class HybridAIError extends Error {
  readonly code: HybridAIErrorCode;
  readonly causeDetail?: string;

  constructor(code: HybridAIErrorCode, message: string, causeDetail?: string) {
    super(message);
    this.name = 'HybridAIError';
    this.code = code;
    this.causeDetail = causeDetail;
  }
}

export function classifyAIError(error: unknown): HybridAIError {
  if (error instanceof HybridAIError) return error;

  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('app check') || lower.includes('403') || lower.includes('permission_denied')) {
    return new HybridAIError(
      'app_check_required',
      'Firebase AI Logic rejected the request (App Check or API provisioning required). Verify App Check and `npx firebase-tools init ailogic`.',
      rawMessage,
    );
  }

  if (lower.includes('quota') || lower.includes('429') || lower.includes('resource_exhausted')) {
    return new HybridAIError(
      'quota_exceeded',
      'AI quota limit reached. Wait a moment and retry, or check your Gemini API quota in Firebase Console.',
      rawMessage,
    );
  }

  if (lower.includes('network') || lower.includes('fetch') || lower.includes('offline')) {
    return new HybridAIError(
      'network_error',
      'Network error while reaching Firebase AI Logic. Check your connection or use local Demo templates.',
      rawMessage,
    );
  }

  if (lower.includes('blocked') || lower.includes('safety')) {
    return new HybridAIError(
      'blocked_by_safety',
      'The model response was blocked by safety filters. Rephrase sensitive phrasing and try again.',
      rawMessage,
    );
  }

  return new HybridAIError(
    'unknown',
    'AI request could not be completed. See technical details in Hybrid AI Diagnostics.',
    rawMessage,
  );
}
