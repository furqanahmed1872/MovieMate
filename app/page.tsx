'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace('/login');
      return;
    }

    if (!profile || !profile.profileComplete) {
      router.replace('/profile-setup');
      return;
    }

    if (!profile.selectedMovies || profile.selectedMovies.length === 0) {
      router.replace('/movies');
      return;
    }

    router.replace('/feed');
  }, [user, profile, loading, router]);

  return (
    <div className="min-h-screen bg-cinematic-bg flex items-center justify-center">
      <div className="text-center animate-pulse">
        <div className="text-6xl mb-4">🎬</div>
        <p className="text-cinematic-muted text-sm">Loading MovieMate...</p>
      </div>
    </div>
  );
}
