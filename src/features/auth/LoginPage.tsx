import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from './AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function LoginPage() {
  const { user, isAuthorised, isLoading, isConfigured, signInWithGoogle } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && user && isAuthorised) {
    return <Navigate to="/" replace />;
  }
  if (!isLoading && user && !isAuthorised) {
    return <Navigate to="/unauthorised" replace />;
  }

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to start Google sign-in.');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-border bg-card">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground font-bold text-lg">
            P
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Sign in to PlacePilot
          </CardTitle>
          <CardDescription>
            Private personal workspace for On-Campus placements and Off-Campus job applications.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!isConfigured && (
            <div className="flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">Supabase environment variables not configured</p>
                <p className="mt-1 text-secondary-foreground">
                  Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
                  <code className="font-mono">.env.local</code> (see{' '}
                  <code className="font-mono">docs/DEPLOYMENT.md</code>).
                </p>
              </div>
            </div>
          )}

          <Button
            className="w-full"
            size="lg"
            onClick={handleGoogleLogin}
            disabled={!isConfigured || submitting || isLoading}
          >
            {submitting ? 'Redirecting to Google...' : 'Continue with Google'}
          </Button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground pt-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Access restricted to authorised Google accounts via RLS.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
