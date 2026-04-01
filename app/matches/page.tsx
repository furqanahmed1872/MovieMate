'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
} from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { useAuth } from '@/hooks/useAuth';
import { Match } from '@/lib/types';
import BottomNav from '@/components/BottomNav';
import toast from 'react-hot-toast';

export default function MatchesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
      return;
    }
    if (!user) return;

    const q = query(
      collection(db, 'matches'),
      where('users', 'array-contains', user.uid),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const m = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Match));
        setMatches(m);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, authLoading, router]);

  const getPartnerName = (match: Match) => {
    if (!user) return 'Unknown';
    const partnerUid = match.users.find(u => u !== user.uid);
    return partnerUid ? (match.userNames?.[partnerUid] || 'Movie Mate') : 'Movie Mate';
  };

  const formatTime = (ts: any) => {
    if (!ts) return '';
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    if (diff < 86400000) {
      return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-screen bg-cinematic-bg pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-cinematic-bg/95 backdrop-blur-md px-4 py-4 border-b border-cinematic-border safe-top">
        <h1 className="text-xl font-bold text-cinematic-text">❤️ Matches</h1>
        <p className="text-cinematic-textSecondary text-xs">
          {matches.length} movie {matches.length === 1 ? 'mate' : 'mates'} found
        </p>
      </div>

      <div className="px-4 pt-4">
        {loading ? (
          <MatchesSkeleton />
        ) : matches.length === 0 ? (
          <EmptyMatches onFindMates={() => router.push('/feed')} />
        ) : (
          <div className="space-y-3">
            {matches.map((match) => {
              const partnerName = getPartnerName(match);
              const initial = partnerName.charAt(0).toUpperCase();
              return (
                <button
                  key={match.id}
                  onClick={() => router.push(`/chat/${match.id}`)}
                  className="w-full bg-cinematic-card border border-cinematic-border rounded-2xl p-4 flex items-center gap-4 hover:border-cinematic-accent/50 transition-colors active:scale-98 text-left"
                >
                  {/* Avatar */}
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0 border-2 border-cinematic-accent/30"
                    style={{ background: `hsl(${partnerName.charCodeAt(0) * 10}, 40%, 25%)` }}
                  >
                    {initial}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-cinematic-text">{partnerName}</h3>
                      {match.lastMessageAt && (
                        <span className="text-cinematic-muted text-xs">
                          {formatTime(match.lastMessageAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-cinematic-textSecondary text-sm truncate mt-0.5">
                      {match.lastMessage || `📍 ${match.city}`}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {match.commonMovieTitles?.slice(0, 2).map((title, i) => (
                        <span
                          key={i}
                          className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full"
                        >
                          🎬 {title}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="text-cinematic-muted text-lg flex-shrink-0">›</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav active="matches" />
    </div>
  );
}

function EmptyMatches({ onFindMates }: { onFindMates: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="text-6xl mb-4">💔</div>
      <h3 className="text-xl font-bold mb-2">No matches yet</h3>
      <p className="text-cinematic-textSecondary mb-6 text-sm">
        Start liking profiles to find your movie partner. When someone likes you back, you'll match!
      </p>
      <button onClick={onFindMates} className="btn-primary">
        🎬 Find Movie Mates
      </button>
    </div>
  );
}

function MatchesSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-cinematic-card border border-cinematic-border rounded-2xl p-4 flex items-center gap-4">
          <div className="w-14 h-14 rounded-full shimmer flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 shimmer rounded w-1/2" />
            <div className="h-3 shimmer rounded w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
