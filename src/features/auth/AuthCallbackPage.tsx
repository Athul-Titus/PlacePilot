import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { PageSkeleton } from '@/components/common/Skeletons';

export function AuthCallbackPage() {
  const { user, isAuthorised, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate('/login', { replace: true });
    } else if (!isAuthorised) {
      navigate('/unauthorised', { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  }, [user, isAuthorised, isLoading, navigate]);

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-3xl">
        <PageSkeleton />
      </div>
    </div>
  );
}
