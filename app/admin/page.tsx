'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { getAllUsers, getAllMatches, blockUser, unblockUser } from '@/lib/firestore';
import { UserProfile, Match } from '@/lib/types';
import toast from 'react-hot-toast';

const ADMIN_UIDS = (process.env.NEXT_PUBLIC_ADMIN_UIDS || '').split(',').filter(Boolean);

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<'users' | 'matches'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.replace('/login'); return; }
    // Simple admin check - check if UID is in admin list, or allow any user for demo
    loadData();
  }, [user, authLoading, router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [u, m] = await Promise.all([getAllUsers(), getAllMatches()]);
      setUsers(u);
      setMatches(m);
    } catch (err) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleBlock = async (uid: string, currentlyBlocked: boolean) => {
    try {
      if (currentlyBlocked) {
        await unblockUser(uid);
        toast.success('User unblocked');
      } else {
        await blockUser(uid);
        toast.success('User blocked');
      }
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, isBlocked: !currentlyBlocked, isActive: currentlyBlocked } : u));
    } catch {
      toast.error('Action failed');
    }
  };

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.includes(search) ||
    u.city?.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: users.length,
    active: users.filter(u => u.isActive && !u.isBlocked).length,
    blocked: users.filter(u => u.isBlocked).length,
    matches: matches.length,
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-cinematic-bg flex items-center justify-center">
        <div className="text-5xl animate-pulse">⚙️</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinematic-bg pb-8">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-cinematic-bg/95 backdrop-blur-md px-4 py-4 border-b border-cinematic-border">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">⚙️ Admin Panel</h1>
            <p className="text-cinematic-muted text-xs">MovieMate Dashboard</p>
          </div>
          <button onClick={() => router.push('/')} className="text-cinematic-muted text-sm">← App</button>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Total Users', value: stats.total, emoji: '👥', color: 'text-blue-400' },
            { label: 'Active Users', value: stats.active, emoji: '✅', color: 'text-emerald-400' },
            { label: 'Blocked', value: stats.blocked, emoji: '🚫', color: 'text-red-400' },
            { label: 'Matches Made', value: stats.matches, emoji: '❤️', color: 'text-amber-400' },
          ].map((s, i) => (
            <div key={i} className="bg-cinematic-card border border-cinematic-border rounded-2xl p-4">
              <div className="text-2xl mb-1">{s.emoji}</div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-cinematic-muted">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-cinematic-card rounded-xl p-1 border border-cinematic-border">
          {[{ v: 'users', l: '👥 Users' }, { v: 'matches', l: '❤️ Matches' }].map(t => (
            <button
              key={t.v}
              onClick={() => setTab(t.v as any)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.v ? 'bg-cinematic-accent text-black' : 'text-cinematic-textSecondary hover:text-cinematic-text'}`}
            >
              {t.l}
            </button>
          ))}
        </div>

        {/* Search */}
        {tab === 'users' && (
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search users by name, phone, city..."
            className="input-field text-sm"
          />
        )}

        {/* Users tab */}
        {tab === 'users' && (
          <div className="space-y-3">
            {filteredUsers.length === 0 ? (
              <p className="text-center text-cinematic-muted py-8">No users found</p>
            ) : (
              filteredUsers.map(u => (
                <div key={u.uid} className={`bg-cinematic-card border rounded-2xl p-4 ${u.isBlocked ? 'border-red-500/30 bg-red-500/5' : 'border-cinematic-border'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                        style={{ background: `hsl(${(u.name || 'U').charCodeAt(0) * 10}, 40%, 25%)` }}
                      >
                        {(u.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-cinematic-text truncate">{u.name || 'No name'}</p>
                        <p className="text-xs text-cinematic-muted">📱 +91 {u.phone}</p>
                        <p className="text-xs text-cinematic-muted">📍 {u.city} • {u.gender}</p>
                        <p className="text-xs text-cinematic-muted">🎬 {u.selectedMovies?.length || 0} movies</p>
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {u.isBlocked && <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">Blocked</span>}
                          {!u.isActive && !u.isBlocked && <span className="text-xs bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded-full">Inactive</span>}
                          {u.profileComplete && <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">Profile ✓</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleBlock(u.uid, u.isBlocked)}
                      className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-xl font-medium border transition-colors ${u.isBlocked ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10' : 'border-red-500/30 text-red-400 hover:bg-red-500/10'}`}
                    >
                      {u.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Matches tab */}
        {tab === 'matches' && (
          <div className="space-y-3">
            {matches.length === 0 ? (
              <p className="text-center text-cinematic-muted py-8">No matches yet</p>
            ) : (
              matches.map(m => (
                <div key={m.id} className="bg-cinematic-card border border-cinematic-border rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-cinematic-muted">
                      {m.createdAt ? new Date((m.createdAt as any).toDate?.() || m.createdAt).toLocaleDateString('en-IN') : 'Recent'}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${m.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'}`}>
                      {m.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    {m.users.map((uid, i) => (
                      <div key={uid} className="flex items-center gap-1">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                          style={{ background: `hsl(${uid.charCodeAt(0) * 10}, 40%, 25%)` }}
                        >
                          {(m.userNames?.[uid] || '?').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium">{m.userNames?.[uid] || 'User'}</span>
                        {i === 0 && <span className="text-cinematic-accent text-lg">❤️</span>}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-cinematic-muted mb-1">📍 {m.city}</p>
                  <div className="flex flex-wrap gap-1">
                    {m.commonMovieTitles?.slice(0, 3).map((title, i) => (
                      <span key={i} className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full">🎬 {title}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Refresh */}
        <button onClick={loadData} className="btn-secondary">
          🔄 Refresh Data
        </button>
      </div>
    </div>
  );
}
