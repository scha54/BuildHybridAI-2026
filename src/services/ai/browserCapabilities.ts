export type OnDeviceModelAvailability =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported';

export interface BrowserAICapabilities {
  hasPromptApi: boolean;
  availability: OnDeviceModelAvailability;
  userAgent: string;
  checkedAt: string;
  notes: string;
}

interface GlobalLanguageModel {
  availability?: () => Promise<string>;
}

export async function probeOnDeviceCapabilities(): Promise<BrowserAICapabilities> {
  const checkedAt = new Date().toISOString();
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  const languageModel =
    typeof window !== 'undefined'
      ? (window as unknown as { LanguageModel?: GlobalLanguageModel }).LanguageModel
      : undefined;

  if (!languageModel || typeof languageModel.availability !== 'function') {
    return {
      hasPromptApi: false,
      availability: 'unsupported',
      userAgent,
      checkedAt,
      notes:
        'window.LanguageModel is not exposed in this browser. Chrome 139+ desktop with Gemini Nano enabled is required for on-device execution; PREFER_ON_DEVICE tasks will route to cloud fallback if consent is granted.',
    };
  }

  try {
    const rawStatus = await languageModel.availability();
    const normalized: OnDeviceModelAvailability =
      rawStatus === 'available' ||
      rawStatus === 'downloadable' ||
      rawStatus === 'downloading' ||
      rawStatus === 'unavailable'
        ? rawStatus
        : 'unavailable';

    const notesMap: Record<OnDeviceModelAvailability, string> = {
      available: 'Gemini Nano is downloaded and ready for local on-device inference.',
      downloadable:
        'Gemini Nano is supported and downloadable. Click "Prepare On-Device Model" (user gesture required) to download.',
      downloading: 'Gemini Nano is currently downloading in Chrome.',
      unavailable:
        'Prompt API is present, but Gemini Nano is unavailable on this device hardware or browser flags.',
      unsupported: 'On-device Prompt API is unsupported.',
    };

    return {
      hasPromptApi: true,
      availability: normalized,
      userAgent,
      checkedAt,
      notes: notesMap[normalized],
    };
  } catch (error) {
    return {
      hasPromptApi: true,
      availability: 'unavailable',
      userAgent,
      checkedAt,
      notes:
        error instanceof Error
          ? `Failed to probe window.LanguageModel: ${error.message}`
          : 'Failed to probe window.LanguageModel.',
    };
  }
}
