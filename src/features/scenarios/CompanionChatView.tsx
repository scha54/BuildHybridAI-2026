import * as React from 'react';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/shared/toast-context';
import { getAppEnvironment } from '@/config/env';
import { createId } from '@/lib/utils';
import { generateCompanionOfflineReply } from '@/services/ai/demoTemplateGenerator';
import { hybridAIService } from '@/services/ai/hybridAIService';
import {
  DOMAIN_SCHEMA_VERSION,
  type AIChatMessage,
  type AIConversation,
  type Decision,
  type DecisionScenario,
  type InferenceMetadata,
  type UserProfile,
} from '@/types/domain';

interface CompanionChatViewProps {
  uid: string;
  decision: Decision;
  scenarios: DecisionScenario[];
  profile: UserProfile | null;
  conversations: AIConversation[];
  cloudConsentGranted: boolean;
  readOnlyDemo?: boolean;
  onSaveConversation: (conv: AIConversation) => Promise<void>;
  onGrantConsent: () => Promise<void>;
}

const STARTER_PROMPTS = [
  'What is the single biggest unverified assumption in the Bold path?',
  'Design a 30-day low-regret experiment to validate the Balanced path.',
  'How do my financial constraints change which trigger matters most?',
];

export function CompanionChatView({
  uid,
  decision,
  scenarios,
  profile,
  conversations,
  cloudConsentGranted,
  readOnlyDemo,
  onSaveConversation,
  onGrantConsent,
}: CompanionChatViewProps) {
  const { notify } = useToast();
  const env = React.useMemo(() => getAppEnvironment(), []);

  const [activeConv, setActiveConv] = React.useState<AIConversation>(() => {
    if (conversations[0]) return conversations[0];
    const now = new Date().toISOString();
    return {
      id: createId('conv'),
      decisionId: decision.id,
      uid,
      title: `Companion: ${decision.title.slice(0, 60)}`,
      messages: [],
      createdAt: now,
      updatedAt: now,
      schemaVersion: DOMAIN_SCHEMA_VERSION,
    };
  });

  React.useEffect(() => {
    if (conversations[0]) {
      setActiveConv(conversations[0]);
    }
  }, [conversations]);

  const [draftMessage, setDraftMessage] = React.useState('');
  const [sending, setSending] = React.useState(false);

  const sendMessage = async (text: string, useOffline = false) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    const now = new Date().toISOString();
    const userMsg: AIChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: trimmed,
      createdAt: now,
    };

    try {
      let replyText: string;
      let inferenceMeta: InferenceMetadata;

      if (env.isFirebaseConfigured && !useOffline && !readOnlyDemo) {
        const res = await hybridAIService.sendCompanionMessage(
          decision,
          scenarios,
          profile,
          activeConv.messages.map((m) => ({ role: m.role, content: m.content })),
          trimmed,
          { cloudConsentGranted },
        );
        replyText = res.content;
        inferenceMeta = res.inferenceMeta;
      } else {
        const res = generateCompanionOfflineReply(decision, trimmed);
        replyText = res.content;
        inferenceMeta = res.inferenceMeta;
      }

      const assistantMsg: AIChatMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: replyText,
        createdAt: new Date().toISOString(),
        inferenceMeta,
      };

      const updated: AIConversation = {
        ...activeConv,
        messages: [...activeConv.messages, userMsg, assistantMsg],
        updatedAt: new Date().toISOString(),
      };
      setActiveConv(updated);
      setDraftMessage('');
      await onSaveConversation(updated);
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Companion error',
        description:
          error instanceof Error ? error.message : 'Unable to send message to AI Companion.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-accent-blue" />
              AI Decision Companion
            </CardTitle>
            <Badge tone="blue">ONLY_IN_CLOUD / Offline Demo</Badge>
          </div>
          <CardDescription>
            Multi-turn chat grounded strictly in your active decision, 3 simulated futures, and{' '}
            {decision.input.includeDecisionDNA ? 'approved Decision DNA' : 'wizard inputs only'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {env.isFirebaseConfigured && !cloudConsentGranted && !readOnlyDemo && (
            <Alert tone="warning" title="Cloud consent required for live Gemini chat">
              <div className="flex flex-wrap items-center justify-between gap-3 mt-1">
                <span>Grant cloud consent to chat with Gemini 3+, or use Offline Demo replies.</span>
                <Button size="sm" onClick={() => void onGrantConsent()}>
                  <ShieldCheck className="h-4 w-4" />
                  Grant Cloud Consent
                </Button>
              </div>
            </Alert>
          )}

          <div className="flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <Button
                key={prompt}
                type="button"
                variant="secondary"
                size="sm"
                disabled={sending}
                onClick={() =>
                  void sendMessage(
                    prompt,
                    !env.isFirebaseConfigured || !cloudConsentGranted || Boolean(readOnlyDemo),
                  )
                }
              >
                {prompt}
              </Button>
            ))}
          </div>

          <div className="max-h-96 overflow-y-auto space-y-3 rounded-xl border border-border-subtle bg-bg-surface/40 p-4">
            {activeConv.messages.length === 0 ? (
              <p className="text-xs text-text-muted text-center py-8">
                Ask a question about trade-offs, blind spots, or a 30-day validation plan.
              </p>
            ) : (
              activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-accent-blue text-slate-950 font-medium'
                        : 'border border-border-subtle bg-bg-elevated text-text-primary'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.inferenceMeta && (
                    <span className="mt-1 text-[10px] text-text-muted">
                      {msg.inferenceMeta.actualSource} • {msg.inferenceMeta.modelId}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(
                draftMessage,
                !env.isFirebaseConfigured || !cloudConsentGranted || Boolean(readOnlyDemo),
              );
            }}
            className="flex gap-2"
          >
            <Input
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder="Ask about risks, assumptions, or next steps..."
              disabled={sending}
            />
            <Button type="submit" disabled={sending || !draftMessage.trim()}>
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
