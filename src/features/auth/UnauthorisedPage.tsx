import { LogOut, ShieldAlert } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function UnauthorisedPage() {
  const { user, isAuthorised, isLoading, signOut } = useAuth();

  if (!isLoading && !user) {
    return <Navigate to="/login" replace />;
  }
  if (!isLoading && user && isAuthorised) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md border-red-500/30 bg-card">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-red-500/15 text-red-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-semibold">Unauthorised Account</CardTitle>
          <CardDescription>
            This PlacePilot instance is private and restricted at the database layer.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-center">
          {user?.email && (
            <p className="rounded-md border border-border bg-elevated px-3 py-2 text-xs font-mono text-secondary-foreground">
              Signed in as: {user.email}
            </p>
          )}
          <p className="text-sm text-secondary-foreground">
            Your Google account is not on the <code className="font-mono">authorised_users</code>{' '}
            allowlist. All database and storage queries are blocked.
          </p>
          <Button variant="outline" className="w-full gap-2" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
