'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { createUserProfile, updateUserProfile } from '@/lib/firestore';
import { useLocation } from '@/hooks/useLocation';
import { useAuth } from '@/hooks/useAuth';
import { MAJOR_INDIAN_CITIES } from '@/lib/types';
import toast from 'react-hot-toast';

type Step = 'location' | 'name' | 'gender' | 'preference' | 'age';

export default function ProfileSetupPage() {
  const { user, loading: authLoading } = useAuth();
  const { getLocation, loading: geoLoading } = useLocation();
  const router = useRouter();

  const [step, setStep] = useState<Step>('location');
  const [saving, setSaving] = useState(false);

  // Form data
  const [city, setCity] = useState('');
  const [latitude, setLatitude] = useState(0);
  const [longitude, setLongitude] = useState(0);
  const [cityMode, setCityMode] = useState<'geo' | 'manual'>('geo');
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other' | ''>('');
  const [preferredGender, setPreferredGender] = useState<'male' | 'female' | 'any' | ''>('');
  const [age, setAge] = useState('');

  const steps: Step[] = ['location', 'name', 'gender', 'preference', 'age'];
  const stepIndex = steps.indexOf(step);
  const progress = ((stepIndex + 1) / steps.length) * 100;

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [user, authLoading, router]);

  const handleGetLocation = async () => {
    try {
      const loc = await getLocation();
      setCity(loc.city);
      setLatitude(loc.latitude);
      setLongitude(loc.longitude);
      toast.success(`📍 Location detected: ${loc.city}`);
      setTimeout(() => setStep('name'), 800);
    } catch {
      setCityMode('manual');
    }
  };

  const handleManualCity = () => {
    if (!city) { toast.error('Please select your city'); return; }
    setStep('name');
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        name: name.trim(),
        gender: gender as 'male' | 'female' | 'other',
        preferredGender: preferredGender as 'male' | 'female' | 'any',
        age: age ? parseInt(age) : undefined,
        city,
        latitude,
        longitude,
        profileComplete: true,
        selectedMovies: [],
      });
      toast.success('Profile saved! 🎉');
      router.replace('/movies');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="min-h-screen bg-cinematic-bg flex flex-col px-5 py-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl">🎬</span>
          <span className="text-cinematic-accent font-bold text-lg">MovieMate</span>
        </div>
        <div className="text-sm text-cinematic-textSecondary mb-2">
          Step {stepIndex + 1} of {steps.length}
        </div>
        <div className="w-full h-1.5 bg-cinematic-card rounded-full overflow-hidden">
          <div
            className="h-full bg-cinematic-accent rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 animate-fade-in">

        {/* ── Step 1: Location ─────────────────────────────── */}
        {step === 'location' && (
          <div>
            <div className="text-5xl mb-4">📍</div>
            <h2 className="text-2xl font-bold mb-2">Where are you?</h2>
            <p className="text-cinematic-textSecondary mb-8">
              We'll use your location to find movie mates in your city.
            </p>

            {cityMode === 'geo' ? (
              <div className="space-y-4">
                <button
                  onClick={handleGetLocation}
                  disabled={geoLoading}
                  className="btn-primary flex items-center justify-center gap-3"
                >
                  {geoLoading ? (
                    <><LoadingSpinner />Detecting location...</>
                  ) : (
                    <><span>📍</span> Use my current location</>
                  )}
                </button>
                <button
                  onClick={() => setCityMode('manual')}
                  className="btn-secondary"
                >
                  Choose city manually
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-cinematic-textSecondary mb-2">
                    Select your city
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="select-field"
                  >
                    <option value="">-- Select City --</option>
                    {MAJOR_INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <button onClick={handleManualCity} disabled={!city} className="btn-primary">
                  Continue →
                </button>
                <button onClick={() => setCityMode('geo')} className="btn-secondary">
                  ← Use GPS instead
                </button>
              </div>
            )}

            {city && (
              <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                <p className="text-emerald-400 text-sm">
                  ✅ City: <strong>{city}</strong>
                </p>
              </div>
            )}
          </div>
        )}

        {/* ── Step 2: Name ──────────────────────────────────── */}
        {step === 'name' && (
          <div>
            <div className="text-5xl mb-4">👋</div>
            <h2 className="text-2xl font-bold mb-2">What's your name?</h2>
            <p className="text-cinematic-textSecondary mb-8">
              This is how other movie mates will see you.
            </p>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && name.trim().length >= 2 && setStep('gender')}
              placeholder="Your name"
              className="input-field text-lg mb-4"
              autoFocus
              maxLength={40}
            />
            <button
              onClick={() => setStep('gender')}
              disabled={name.trim().length < 2}
              className="btn-primary"
            >
              Continue →
            </button>
          </div>
        )}

        {/* ── Step 3: Gender ────────────────────────────────── */}
        {step === 'gender' && (
          <div>
            <div className="text-5xl mb-4">🧑</div>
            <h2 className="text-2xl font-bold mb-2">I identify as</h2>
            <p className="text-cinematic-textSecondary mb-8">
              This helps us find compatible movie partners for you.
            </p>
            <div className="grid grid-cols-3 gap-3 mb-8">
              {[
                { value: 'male', label: 'Male', emoji: '♂️' },
                { value: 'female', label: 'Female', emoji: '♀️' },
                { value: 'other', label: 'Other', emoji: '✨' },
              ].map((g) => (
                <button
                  key={g.value}
                  onClick={() => { setGender(g.value as any); setTimeout(() => setStep('preference'), 200); }}
                  className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                    gender === g.value
                      ? 'border-cinematic-accent bg-amber-500/10 text-cinematic-accent'
                      : 'border-cinematic-border bg-cinematic-card text-cinematic-text'
                  }`}
                >
                  <span className="text-2xl">{g.emoji}</span>
                  <span className="text-sm font-medium">{g.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 4: Preference ───────────────────────────── */}
        {step === 'preference' && (
          <div>
            <div className="text-5xl mb-4">🎯</div>
            <h2 className="text-2xl font-bold mb-2">Looking for</h2>
            <p className="text-cinematic-textSecondary mb-8">
              What gender of movie partner are you open to?
            </p>
            <div className="grid grid-cols-3 gap-3 mb-8">
              {[
                { value: 'male', label: 'Male', emoji: '♂️' },
                { value: 'female', label: 'Female', emoji: '♀️' },
                { value: 'any', label: 'Anyone', emoji: '🌈' },
              ].map((g) => (
                <button
                  key={g.value}
                  onClick={() => { setPreferredGender(g.value as any); setTimeout(() => setStep('age'), 200); }}
                  className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                    preferredGender === g.value
                      ? 'border-cinematic-accent bg-amber-500/10 text-cinematic-accent'
                      : 'border-cinematic-border bg-cinematic-card text-cinematic-text'
                  }`}
                >
                  <span className="text-2xl">{g.emoji}</span>
                  <span className="text-sm font-medium">{g.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Step 5: Age ───────────────────────────────────── */}
        {step === 'age' && (
          <div>
            <div className="text-5xl mb-4">🎂</div>
            <h2 className="text-2xl font-bold mb-2">How old are you?</h2>
            <p className="text-cinematic-textSecondary mb-8">
              Optional — helps others find a better match.
            </p>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Your age (optional)"
              className="input-field text-lg mb-4"
              min="13"
              max="99"
              autoFocus
              inputMode="numeric"
            />
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary mb-3"
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <LoadingSpinner />
                  Saving...
                </span>
              ) : (
                '🎬 Find My Movie Mate!'
              )}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-secondary"
            >
              Skip for now
            </button>
          </div>
        )}
      </div>

      {/* Back button */}
      {stepIndex > 0 && (
        <button
          onClick={() => setStep(steps[stepIndex - 1])}
          className="mt-4 text-cinematic-muted text-sm hover:text-cinematic-text transition-colors"
        >
          ← Back
        </button>
      )}
    </div>
  );
}

function LoadingSpinner() {
  return <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />;
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-cinematic-bg flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4 animate-pulse">🎬</div>
        <p className="text-cinematic-muted">Loading...</p>
      </div>
    </div>
  );
}
