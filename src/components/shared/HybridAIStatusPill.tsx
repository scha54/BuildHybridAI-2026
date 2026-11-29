import * as React from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Cpu, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  probeOnDeviceCapabilities,
  type BrowserAICapabilities,
} from '@/services/ai/browserCapabilities';
import { subscribeAITelemetry } from '@/services/ai/telemetryStore';
import type { InferenceMetadata } from '@/types/domain';

export function HybridAIStatusPill() {
  const [capabilities, setCapabilities] = React.useState<BrowserAICapabilities | null>(null);
  const [latestEvent, setLatestEvent] = React.useState<InferenceMetadata | null>(null);

  React.useEffect(() => {
    void probeOnDeviceCapabilities().then(setCapabilities);
    return subscribeAITelemetry((events) => {
      setLatestEvent(events[0] ?? null);
    });
  }, []);

  let tone: 'emerald' | 'blue' | 'amber' | 'neutral' = 'neutral';
  let label = 'Hybrid AI: Checking';
  let icon = <HelpCircle className="h-3 w-3" />;

  if (latestEvent) {
    if (latestEvent.actualSource === 'on_device') {
      tone = 'emerald';
      label = 'Last: On-Device';
      icon = <Cpu className="h-3 w-3" />;
    } else if (latestEvent.actualSource === 'in_cloud') {
      tone = 'blue';
      label = latestEvent.fallbackUsed ? 'Last: Cloud Fallback' : 'Last: Cloud Gemini';
      icon = <Cloud className="h-3 w-3" />;
    } else {
      tone = 'amber';
      label = 'Demo Template';
      icon = <HelpCircle className="h-3 w-3" />;
    }
  } else if (capabilities) {
    if (capabilities.availability === 'available') {
      tone = 'emerald';
      label = 'Nano Ready';
      icon = <Cpu className="h-3 w-3" />;
    } else if (capabilities.availability === 'downloadable') {
      tone = 'blue';
      label = 'Nano Downloadable';
      icon = <Cpu className="h-3 w-3" />;
    } else {
      tone = 'neutral';
      label = 'Cloud + Demo Ready';
      icon = <Cloud className="h-3 w-3" />;
    }
  }

  return (
    <Link to="/diagnostics" title="View Hybrid AI Diagnostics & Telemetry">
      <Badge tone={tone} className="hover:opacity-90 transition-opacity">
        {icon}
        <span className="hidden sm:inline">{label}</span>
      </Badge>
    </Link>
  );
}
