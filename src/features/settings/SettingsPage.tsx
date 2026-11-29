import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, LogOut, Moon, Shield, Sun, Trash2 } from 'lucide-react';
import { useTheme } from '@/app/providers/theme-context';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/shared/toast-context';
import { serializeWorkspaceExport } from '@/domain/decisionEngine';
import { useAuth } from '@/features/auth/auth-context';

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, storage, grantCloudConsent, signOut, deleteAccountAndData } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [exporting, setExporting] = React.useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const handleExport = async () => {
    if (!user) return;
    setExporting(true);
    try {
      const bundle = await storage.exportWorkspace(user.uid);
      const json = serializeWorkspaceExport(bundle);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `doppelganger-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      notify({
        tone: 'success',
        title: 'Workspace exported',
        description: 'Downloaded your complete JSON archive.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      await deleteAccountAndData();
      setConfirmDeleteOpen(false);
      notify({
        tone: 'success',
        title: 'Workspace deleted',
        description: 'All decisions, scenarios, branches, and profile data were removed.',
      });
      navigate('/');
    } catch (error) {
      notify({
        tone: 'error',
        title: 'Deletion error',
        description:
          error instanceof Error
            ? error.message
            : 'Re-authenticate recently before deleting a Firebase account.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          Privacy & Settings
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Control cloud AI consent, appearance, portable JSON data export, and full workspace deletion.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent-emerald" />
              Cloud AI Data Sharing Consent
            </CardTitle>
            <Badge tone={profile?.cloudConsentGranted ? 'emerald' : 'amber'}>
              {profile?.cloudConsentGranted ? 'Granted' : 'Denied / Local Only'}
            </Badge>
          </div>
          <CardDescription>
            Cloud inference is required for 3-Futures synthesis, What-If branching, and Companion chat via Gemini 3+. On-device tasks attempt Gemini Nano locally first.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-text-muted">
            Last updated: {profile?.cloudConsentUpdatedAt ?? 'Not set yet'}
          </p>
          <Button
            variant={profile?.cloudConsentGranted ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => void grantCloudConsent(!profile?.cloudConsentGranted)}
          >
            {profile?.cloudConsentGranted ? 'Revoke Cloud Consent' : 'Grant Cloud Consent'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance & Session</CardTitle>
          <CardDescription>
            Signed in as{' '}
            <span className="font-medium text-text-primary">
              {user?.isDemo ? 'Demo Explorer (LocalStorage)' : user?.email ?? user?.displayName}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleExport()} disabled={exporting}>
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export Workspace JSON'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              void signOut().then(() => {
                navigate('/');
              })
            }
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>

      <Card className="border-accent-rose/30">
        <CardHeader>
          <CardTitle className="text-accent-rose">Danger Zone: Delete All Data</CardTitle>
          <CardDescription>
            Permanently remove your Decision DNA, all decisions, simulated futures, What-If branches, journal entries, and companion chats.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Alert tone="warning" title="Irreversible action">
            Export your JSON archive above before deleting if you want a personal backup.
          </Alert>
          <Button variant="danger" size="sm" onClick={() => setConfirmDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
            Delete All My Data{user?.isDemo ? '' : ' & Account'}
          </Button>
        </CardContent>
      </Card>

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Confirm Permanent Workspace Deletion"
        description="Are you sure you want to delete all stored decisions, scenarios, journal reflections, and your profile?"
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDeleteOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" disabled={deleting} onClick={() => void handleDeleteAll()}>
            {deleting ? 'Deleting...' : 'Yes, Delete Everything'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
