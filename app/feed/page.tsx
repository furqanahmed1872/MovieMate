'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import {
  getFeedUsers,
  getUserProfile,
  likeUser,
  ignoreUser,
  createMatch,
} from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { FeedUser, UserProfile } from '@/lib/types';
import { getMoviePosterUrl } from '@/lib/tmdb';
import BottomNav from '@/components/BottomNav';
import toast from 'react-hot-toast';

export default function FeedPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [feedUsers, setFeedUsers] = useState<FeedUser[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [matchAnimation, setMatchAnimation] = useState(false);
  const [matchData, setMatchData] = useState<{ name: string; movie: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
      return;
    }
    if (!authLoading && profile && !profile.profileComplete) {
      router.replace('/profile-setup');
      return;
    }
  }, [user, profile, authLoading, router]);

  useEffect(() => {
    if (profile) loadFeed();
  }, [profile]);

  const loadFeed = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const users = await getFeedUsers(profile);
      const feedWithCommon: FeedUser[] = users.map(u => ({
        ...u,
        commonMovies: profile.selectedMovies.filter(m => u.selectedMovies?.includes(m)),
        commonMovieTitles: profile.selectedMovies
          .filter(m => u.selectedMovies?.includes(m))
          .map(id => profile.selectedMovieTitles?.[id] || u.selectedMovieTitles?.[id] || `Movie ${id}`),
      }));
      setFeedUsers(feedWithCommon);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load feed');
    } finally {
      setLoading(false);
    }
  };

  const currentUser = feedUsers[currentIndex];

  const handleLike = async () => {
    if (!user || !profile || !currentUser || actionLoading) return;
    setActionLoading(true);
    try {
      const isMatch = await likeUser(user.uid, currentUser.uid);

      if (isMatch) {
        // Create match record
        const matchId = await createMatch(profile, currentUser);

        // Trigger WhatsApp notification
        const firstCommonMovie = currentUser.commonMovieTitles[0] || 'a movie';
        try {
          await fetch('/api/whatsapp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user1Phone: profile.phone,
              user2Phone: currentUser.phone,
              movieName: firstCommonMovie,
              city: profile.city,
              matchId,
            }),
          });
        } catch {
          // WhatsApp notification failure shouldn't block the match
        }

        // Show match animation
        setMatchData({ name: currentUser.name, movie: firstCommonMovie });
        setMatchAnimation(true);
        toast.success(`🎉 It's a match with ${currentUser.name}!`, { duration: 3000 });
      } else {
        toast.success(`❤️ You liked ${currentUser.name}!`);
      }

      setCurrentIndex(i => i + 1);
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong');
    } finally {
      setActionLoading(false);
    }
  };

  const handleIgnore = async () => {
    if (!user || !currentUser || actionLoading) return;
    setActionLoading(true);
    try {
      await ignoreUser(user.uid, currentUser.uid);
      setCurrentIndex(i => i + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const genderEmoji = (g?: string) => {
    if (g === 'male') return '♂';
    if (g === 'female') return '♀';
    return '✨';
  };

  return (
    <div className="min-h-screen bg-cinematic-bg pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-cinematic-bg/95 backdrop-blur-md px-4 py-4 border-b border-cinematic-border safe-top">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-cinematic-text">🎬 MovieMate</h1>
            {profile && (
              <p className="text-cinematic-textSecondary text-xs">
                📍 {profile.city} • {feedUsers.length - currentIndex} profiles
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push('/movies')}
              className="text-xs bg-cinematic-card border border-cinematic-border px-3 py-2 rounded-xl text-cinematic-textSecondary hover:text-cinematic-accent transition-colors"
            >
              🎬 Movies
            </button>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="px-4 pt-4">
        {loading ? (
          <FeedSkeleton />
        ) : feedUsers.length === 0 || currentIndex >= feedUsers.length ? (
          <EmptyFeed onRefresh={loadFeed} />
        ) : (
          <div className="animate-fade-in">
            <ProfileCard
              user={currentUser}
              onLike={handleLike}
              onIgnore={handleIgnore}
              actionLoading={actionLoading}
            />

            {/* Upcoming cards peek */}
            {currentIndex + 1 < feedUsers.length && (
              <p className="text-center text-cinematic-muted text-sm mt-4">
                {feedUsers.length - currentIndex - 1} more profile{feedUsers.length - currentIndex - 1 !== 1 ? 's' : ''} nearby
              </p>
            )}
          </div>
        )}
      </div>

      {/* Match Animation Overlay */}
      {matchAnimation && matchData && (
        <MatchOverlay
          name={matchData.name}
          movie={matchData.movie}
          onClose={() => {
            setMatchAnimation(false);
            setMatchData(null);
          }}
          onChat={() => {
            setMatchAnimation(false);
            router.push('/matches');
          }}
        />
      )}

      <BottomNav active="feed" />
    </div>
  );
}

// ─── Profile Card ─────────────────────────────────────────────────────────────

function ProfileCard({
  user,
  onLike,
  onIgnore,
  actionLoading,
}: {
  user: FeedUser;
  onLike: () => void;
  onIgnore: () => void;
  actionLoading: boolean;
}) {
  return (
    <div className="feed-card w-full">
      {/* Avatar */}
      <div className="relative h-96 bg-gradient-to-br from-cinematic-card to-cinematic-cardHover flex items-center justify-center">
        <div className="text-center">
          <div
            className="w-32 h-32 rounded-full mx-auto mb-4 flex items-center justify-center text-5xl font-bold border-4 border-cinematic-accent/50"
            style={{
              background: `hsl(${user.name.charCodeAt(0) * 10}, 40%, 25%)`,
            }}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
        </div>

        {/* Gradient overlay */}
        <div className="absolute inset-0 gradient-bottom pointer-events-none" />

        {/* User info overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {user.name}
                {user.age && <span className="text-xl font-normal text-gray-300 ml-2">, {user.age}</span>}
              </h2>
              <p className="text-gray-400 text-sm flex items-center gap-1">
                <span>📍</span> {user.city}
                <span className="ml-2">
                  {user.gender === 'male' ? '♂' : user.gender === 'female' ? '♀' : '✨'}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Common movies */}
      <div className="p-5">
        <p className="text-cinematic-textSecondary text-sm mb-3 font-medium">
          🎬 Common movies you both want to watch:
        </p>
        <div className="flex flex-wrap gap-2">
          {user.commonMovieTitles.slice(0, 5).map((title, i) => (
            <span
              key={i}
              className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs px-3 py-1.5 rounded-full font-medium"
            >
              {title}
            </span>
          ))}
          {user.commonMovieTitles.length > 5 && (
            <span className="text-cinematic-muted text-xs py-1.5">
              +{user.commonMovieTitles.length - 5} more
            </span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="px-5 pb-6 flex items-center justify-center gap-8">
        <div className="text-center">
          <button
            onClick={onIgnore}
            disabled={actionLoading}
            className="btn-ignore"
            aria-label="Ignore"
          >
            ✕
          </button>
          <p className="text-cinematic-muted text-xs mt-2">Skip</p>
        </div>

        <div className="text-center">
          <button
            onClick={onLike}
            disabled={actionLoading}
            className="btn-like w-20 h-20 text-3xl"
            aria-label="Like"
          >
            ❤️
          </button>
          <p className="text-cinematic-accent text-xs mt-2 font-medium">Like</p>
        </div>
      </div>
    </div>
  );
}

// ─── Match Overlay ────────────────────────────────────────────────────────────

function MatchOverlay({
  name,
  movie,
  onClose,
  onChat,
}: {
  name: string;
  movie: string;
  onClose: () => void;
  onChat: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-cinematic-card border border-cinematic-border rounded-3xl p-8 mx-6 text-center shadow-2xl animate-bounce-in">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-cinematic-accent mb-2">It's a Match!</h2>
        <p className="text-cinematic-textSecondary mb-1">
          You and <strong className="text-cinematic-text">{name}</strong>
        </p>
        <p className="text-cinematic-textSecondary mb-6">
          both want to watch <strong className="text-cinematic-accent">"{movie}"</strong>
        </p>
        <div className="space-y-3">
          <button onClick={onChat} className="btn-primary">
            💬 Start Chatting
          </button>
          <button onClick={onClose} className="btn-secondary">
            Keep Exploring
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Empty Feed ───────────────────────────────────────────────────────────────

function EmptyFeed({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-4">
      <div className="text-6xl mb-4">🎬</div>
      <h3 className="text-xl font-bold mb-2">No more profiles nearby</h3>
      <p className="text-cinematic-textSecondary mb-6 text-sm">
        We've shown you everyone available in your city who matches your preferences.
        Check back later for new movie mates!
      </p>
      <button onClick={onRefresh} className="btn-primary">
        🔄 Refresh Feed
      </button>
    </div>
  );
}

// ─── Feed Skeleton ────────────────────────────────────────────────────────────

function FeedSkeleton() {
  return (
    <div className="feed-card">
      <div className="h-96 shimmer" />
      <div className="p-5 space-y-3">
        <div className="h-4 shimmer rounded w-2/3" />
        <div className="h-4 shimmer rounded w-1/3" />
        <div className="flex gap-2">
          <div className="h-7 w-24 shimmer rounded-full" />
          <div className="h-7 w-20 shimmer rounded-full" />
        </div>
      </div>
    </div>
  );
}
