import * as React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, KeyRound, Mail, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/shared/toast-context';
import { useAuth } from '@/features/auth/auth-context';

export default function AuthPage() {
  const {
    user,
    isFirebaseConfigured,
    enterDemoMode,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
  } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [mode, setMode] = React.useState<'signin' | 'register'>('signin');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user && !user.isDemo) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(email, password, displayName);
      }
      notify({
        tone: 'success',
        title: mode === 'signin' ? 'Signed in' : 'Account created',
        description: 'Your personal decision workspace is ready.',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      notify({ tone: 'success', title: 'Signed in with Google' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    notify({
      tone: 'info',
      title: 'Demo Mode active',
      description: 'Changes persist in browser localStorage only.',
    });
    navigate('/dashboard');
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 space-y-6">
      <div className="text-center space-y-2">
        <Badge tone="violet">
          <ShieldCheck className="h-3.5 w-3.5" />
          Owner-Isolated Privacy Architecture
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          Access your Doppelgänger workspace
        </h1>
        <p className="text-sm text-text-secondary">
          Sign in with Firebase Authentication for encrypted cloud sync, or explore immediately in local Demo Mode.
        </p>
      </div>

      {!isFirebaseConfigured && (
        <Alert tone="warning" title="Firebase web credentials not configured">
          Running in local Demo Mode. Add <code className="font-mono">VITE_FIREBASE_*</code> variables in{' '}
          <code className="font-mono">.env.local</code> to enable Google Sign-In, Email Auth, and Cloud Firestore sync.
        </Alert>
      )}

      {error && (
        <Alert tone="error" title="Authentication error">
          {error}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{mode === 'signin' ? 'Sign in' : 'Create account'}</CardTitle>
          <CardDescription>
            Your Decision DNA, simulations, and journal are strictly isolated to your UID.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={!isFirebaseConfigured || submitting}
            onClick={() => void handleGoogle()}
          >
            <Sparkles className="h-4 w-4 text-accent-blue" />
            Continue with Google
          </Button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border-subtle" />
            <span className="mx-3 text-xs uppercase tracking-wider text-text-muted">or email</span>
            <div className="flex-grow border-t border-border-subtle" />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="text-xs font-medium text-text-secondary">
                  Display name
                </label>
                <Input
                  id="auth-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                  disabled={!isFirebaseConfigured || submitting}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-medium text-text-secondary">
                Email address
              </label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                disabled={!isFirebaseConfigured || submitting}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-xs font-medium text-text-secondary">
                Password
              </label>
              <Input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
                disabled={!isFirebaseConfigured || submitting}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={!isFirebaseConfigured || submitting}
            >
              {mode === 'signin' ? (
                <>
                  <KeyRound className="h-4 w-4" />
                  Sign in with Email
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  Create Account
                </>
              )}
            </Button>
          </form>

          <div className="flex items-center justify-between pt-2 text-xs text-text-muted">
            <button
              type="button"
              onClick={() => setMode(mode === 'signin' ? 'register' : 'signin')}
              className="text-accent-blue hover:underline cursor-pointer"
            >
              {mode === 'signin' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
            </button>

            <button
              type="button"
              onClick={handleDemo}
              className="inline-flex items-center gap-1 text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5" />
              Continue in Demo Mode
            </button>
          </div>
        </CardContent>
      </Card>

      {user?.isDemo && (
        <div className="flex items-center justify-center gap-2 text-xs text-text-muted">
          <UserCheck className="h-3.5 w-3.5 text-accent-emerald" />
          <span>Demo Mode is currently active — you can jump straight to the Dashboard or Sample Decision.</span>
        </div>
      )}
    </div>
  );
}
