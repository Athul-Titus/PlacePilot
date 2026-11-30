import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { PageSkeleton } from '@/components/common/Skeletons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AuthCallbackPage() {
  const { user, isAuthorised, isLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [timedOut, setTimedOut] = useState(false);

  const oauthError =
    searchParams.get('error_description') ?? searchParams.get('error');
  const hasCode = Boolean(searchParams.get('code'));

  useEffect(() => {
    if (oauthError) return;
    if (isLoading) return;

    if (user && isAuthorised) {
      navigate('/', { replace: true });
      return;
    }
    if (user && !isAuthorised) {
      navigate('/unauthorised', { replace: true });
      return;
    }

    // If ?code= is present, give Supabase PKCE exchange a short window before giving up
    if (hasCode && !timedOut) {
      const timer = setTimeout(() => setTimedOut(true), 4000);
      return () => clearTimeout(timer);
    }

    navigate('/login', { replace: true });
  }, [user, isAuthorised, isLoading, oauthError, hasCode, timedOut, navigate]);

  if (oauthError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md border-red-500/30">
          <CardHeader>
            <CardTitle className="inline-flex items-center gap-2 text-red-400">
              <AlertCircle className="h-5 w-5" />
              Sign-In Error
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-secondary-foreground">
            <p>{oauthError}</p>
            <Button onClick={() => navigate('/login', { replace: true })} className="w-full">
              Back to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-3xl">
        <PageSkeleton />
      </div>
    </div>
  );
}
