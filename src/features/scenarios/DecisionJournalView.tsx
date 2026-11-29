import * as React from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/shared/toast-context';
import { createId } from '@/lib/utils';
import {
  DOMAIN_SCHEMA_VERSION,
  type JournalEntry,
  type JournalEntryType,
  type PathType,
} from '@/types/domain';

interface DecisionJournalViewProps {
  uid: string;
  decisionId: string;
  entries: JournalEntry[];
  preferredPath?: PathType;
  onSaveEntry: (entry: JournalEntry) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onUpdatePreferredPath: (path: PathType) => Promise<void>;
}

export function DecisionJournalView({
  uid,
  decisionId,
  entries,
  preferredPath,
  onSaveEntry,
  onDeleteEntry,
  onUpdatePreferredPath,
}: DecisionJournalViewProps) {
  const { notify } = useToast();
  const [entryType, setEntryType] = React.useState<JournalEntryType>('reflection');
  const [title, setTitle] = React.useState('');
  const [content, setContent] = React.useState('');
  const [selectedPath, setSelectedPath] = React.useState<PathType | ''>(preferredPath ?? '');
  const [confidenceLevel, setConfidenceLevel] = React.useState<number>(4);
  const [saving, setSaving] = React.useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const entry: JournalEntry = {
        id: createId('journal'),
        decisionId,
        uid,
        entryType,
        title: title.trim(),
        content: content.trim(),
        ...(selectedPath ? { selectedPath } : {}),
        confidenceLevel,
        createdAt: now,
        updatedAt: now,
        schemaVersion: DOMAIN_SCHEMA_VERSION,
      };
      await onSaveEntry(entry);
      if (selectedPath) {
        await onUpdatePreferredPath(selectedPath);
      }
      setTitle('');
      setContent('');
      notify({
        tone: 'success',
        title: 'Journal entry saved',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-accent-blue" />
              Private Decision Journal
            </CardTitle>
            {preferredPath && (
              <Badge tone="violet" className="uppercase">
                Current Preference: {preferredPath}
              </Badge>
            )}
          </div>
          <CardDescription>
            Record private reflections, preference shifts, and real-world outcomes over time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="j-type" className="text-xs font-medium text-text-secondary">
                  Entry Type
                </label>
                <Select
                  id="j-type"
                  value={entryType}
                  onChange={(e) => setEntryType(e.target.value as JournalEntryType)}
                >
                  <option value="reflection">Reflection</option>
                  <option value="preference">Preferred Path Checkpoint</option>
                  <option value="outcome">Actual Decision & Outcome Log</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="j-path" className="text-xs font-medium text-text-secondary">
                  Leaning Path (optional)
                </label>
                <Select
                  id="j-path"
                  value={selectedPath}
                  onChange={(e) => setSelectedPath(e.target.value as PathType | '')}
                >
                  <option value="">Undecided</option>
                  <option value="safe">Safe Path</option>
                  <option value="balanced">Balanced Path</option>
                  <option value="bold">Bold Path</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="j-conf" className="text-xs font-medium text-text-secondary">
                  Clarity Level ({confidenceLevel}/5)
                </label>
                <input
                  id="j-conf"
                  type="range"
                  min={1}
                  max={5}
                  value={confidenceLevel}
                  onChange={(e) => setConfidenceLevel(Number(e.target.value))}
                  className="w-full accent-accent-blue mt-2"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="j-title" className="text-xs font-medium text-text-secondary">
                Title
              </label>
              <Input
                id="j-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Week 2 reflection after speaking with 2 design partners"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="j-content" className="text-xs font-medium text-text-secondary">
                Notes
              </label>
              <Textarea
                id="j-content"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Capture what shifted your thinking, risks you mitigated, or actual outcomes..."
                required
              />
            </div>

            <Button type="submit" size="sm" disabled={saving}>
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : 'Add Journal Entry'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {entries.length === 0 ? (
        <Alert tone="info" title="No journal entries yet">
          Log your first reflection or real-world outcome above to keep a record of your decision reasoning.
        </Alert>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Card key={entry.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral" className="capitalize">
                      {entry.entryType}
                    </Badge>
                    {entry.selectedPath && (
                      <Badge tone="violet" className="uppercase">
                        {entry.selectedPath}
                      </Badge>
                    )}
                    {entry.confidenceLevel && (
                      <Badge tone="blue">Clarity {entry.confidenceLevel}/5</Badge>
                    )}
                    <span className="text-xs text-text-muted">
                      {entry.updatedAt.slice(0, 10)}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete journal entry ${entry.title}`}
                    onClick={() => void onDeleteEntry(entry.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-accent-rose" />
                  </Button>
                </div>
                <CardTitle className="text-base pt-1">{entry.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-text-secondary whitespace-pre-wrap">
                {entry.content}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
