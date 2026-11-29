import type { InferenceMetadata } from '@/types/domain';

type TelemetryListener = (events: InferenceMetadata[]) => void;

const MAX_TELEMETRY_EVENTS = 25;
let telemetryEvents: InferenceMetadata[] = [];
const listeners = new Set<TelemetryListener>();

export function recordAITelemetry(meta: InferenceMetadata): void {
  telemetryEvents = [meta, ...telemetryEvents].slice(0, MAX_TELEMETRY_EVENTS);
  for (const listener of listeners) {
    listener(telemetryEvents);
  }
}

export function getAITelemetryEvents(): InferenceMetadata[] {
  return telemetryEvents;
}

export function clearAITelemetryEvents(): void {
  telemetryEvents = [];
  for (const listener of listeners) {
    listener(telemetryEvents);
  }
}

export function subscribeAITelemetry(listener: TelemetryListener): () => void {
  listeners.add(listener);
  listener(telemetryEvents);
  return () => {
    listeners.delete(listener);
  };
}
