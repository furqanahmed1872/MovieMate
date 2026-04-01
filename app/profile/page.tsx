'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { getUserProfile, updateUserProfile } from '@/lib/firestore';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from 'firebase/auth';
import { MAJOR_INDIAN_CITIES } from '@/lib/types';
import BottomNav from '@/components/BottomNav';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [city, setCity] = useState('');
  const [preferredGender, setPreferredGender] = useState<'male' | 'female' | 'any'>('any');

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
    if (profile) {
      setName(profile.name || '');
      setAge(profile.age?.toString() || '');
      setCity(profile.city || '');
      setPreferredGender(profile.preferredGender || 'any');
    }
  }, [user, profile, authLoading, router]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        name: name.trim(),
        age: age ? parseInt(age) : undefined,
        city,
        preferredGender,
      });
      toast.success('Profile updated!');
      setEditing(false);
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.replace('/login');
      toast.success('Signed out successfully');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  if (authLoading || !profile) {
    return (
      <div className="min-h-screen bg-cinematic-bg flex items-center justify-center">
        <div className="text-5xl animate-pulse">🎬</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cinematic-bg pb-24">
      <div className="sticky top-0 z-20 bg-cinematic-bg/95 backdrop-blur-md px-4 py-4 border-b border-cinematic-border safe-top">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">👤 My Profile</h1>
          <button
            onClick={() => editing ? handleSave() : setEditing(true)}
            className="text-cinematic-accent text-sm font-semibold"
          >
            {editing ? (saving ? 'Saving...' : 'Save') : 'Edit'}
          </button>
        </div>
      </div>

      <div className="px-4 pt-6 space-y-5">
        {/* Avatar */}
        <div className="flex flex-col items-center">
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold border-4 border-cinematic-accent/40 mb-3"
            style={{ background: `hsl(${(profile.name || 'M').charCodeAt(0) * 10}, 40%, 25%)` }}
          >
            {(profile.name || '?').charAt(0).toUpperCase()}
          </div>
          {!editing && (
            <>
              <h2 className="text-xl font-bold">{profile.name}</h2>
              {profile.age && <p className="text-cinematic-textSecondary text-sm">{profile.age} years old</p>}
              <p className="text-cinematic-muted text-sm mt-1">📍 {profile.city}</p>
            </>
          )}
        </div>

        {/* Edit form */}
        {editing ? (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-cinematic-muted mb-1 block">Name</label>
              <input value={name} onChange={e => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="text-xs text-cinematic-muted mb-1 block">Age (optional)</label>
              <input value={age} onChange={e => setAge(e.target.value)} type="number" className="input-field" min="13" max="99" />
            </div>
            <div>
              <label className="text-xs text-cinematic-muted mb-1 block">City</label>
              <select value={city} onChange={e => setCity(e.target.value)} className="select-field">
                {MAJOR_INDIAN_CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-cinematic-muted mb-1 block">Looking for</label>
              <div className="grid grid-cols-3 gap-2">
                {[{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }, { v: 'any', l: 'Anyone' }].map(opt => (
                  <button
                    key={opt.v}
                    onClick={() => setPreferredGender(opt.v as any)}
                    className={`py-2 rounded-xl border text-sm transition-colors ${preferredGender === opt.v ? 'border-cinematic-accent bg-amber-500/10 text-cinematic-accent' : 'border-cinematic-border bg-cinematic-card text-cinematic-text'}`}
                  >
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
          </div>
        ) : (
          <>
            {/* Profile info cards */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Gender', value: profile.gender || '—', emoji: '🧑' },
                { label: 'Looking for', value: profile.preferredGender || '—', emoji: '🎯' },
                { label: 'City', value: profile.city || '—', emoji: '📍' },
                { label: 'Movies selected', value: `${profile.selectedMovies?.length || 0}`, emoji: '🎬' },
              ].map((item, i) => (
                <div key={i} className="bg-cinematic-card border border-cinematic-border rounded-2xl p-4">
                  <div className="text-2xl mb-1">{item.emoji}</div>
                  <p className="text-xs text-cinematic-muted">{item.label}</p>
                  <p className="font-semibold text-cinematic-text capitalize">{item.value}</p>
                </div>
              ))}
            </div>

            {/* Phone */}
            <div className="bg-cinematic-card border border-cinematic-border rounded-2xl p-4">
              <p className="text-xs text-cinematic-muted mb-1">📱 Phone</p>
              <p className="font-medium">+91 {profile.phone}</p>
            </div>

            {/* Change movies */}
            <button
              onClick={() => router.push('/movies')}
              className="w-full bg-cinematic-card border border-cinematic-border rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🎬</span>
                <div className="text-left">
                  <p className="font-medium text-cinematic-text">Update Movie List</p>
                  <p className="text-xs text-cinematic-muted">{profile.selectedMovies?.length || 0} movies selected</p>
                </div>
              </div>
              <span className="text-cinematic-muted">›</span>
            </button>
          </>
        )}

        {/* Sign out */}
        {!editing && (
          <button
            onClick={handleSignOut}
            className="w-full bg-red-500/10 border border-red-500/30 text-red-400 font-semibold py-3 rounded-xl active:scale-98 transition-all"
          >
            Sign Out
          </button>
        )}
      </div>

      <BottomNav active="profile" />
    </div>
  );
}
