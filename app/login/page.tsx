'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { getUserProfile, createUserProfile } from '@/lib/firestore';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
} from 'firebase/auth';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(0);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (timer > 0) {
      timerRef.current = setTimeout(() => setTimer(t => t - 1), 1000);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [timer]);

  const setupRecaptcha = () => {
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        {
          size: 'invisible',
          callback: () => {},
          'expired-callback': () => {
            (window as any).recaptchaVerifier = null;
          },
        }
      );
    }
  };

  const handleSendOTP = async () => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      setupRecaptcha();
      const phoneNumber = `+91${cleaned}`;
      const confirmation = await signInWithPhoneNumber(
        auth,
        phoneNumber,
        (window as any).recaptchaVerifier
      );
      confirmationRef.current = confirmation;
      setStep('otp');
      setTimer(60);
      toast.success('OTP sent successfully!');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/too-many-requests') {
        toast.error('Too many attempts. Please try again later.');
      } else {
        toast.error('Failed to send OTP. Check your number and try again.');
      }
      (window as any).recaptchaVerifier = null;
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      toast.error('Please enter the complete 6-digit OTP');
      return;
    }
    if (!confirmationRef.current) {
      toast.error('Session expired. Please request OTP again.');
      return;
    }
    setLoading(true);
    try {
      const result = await confirmationRef.current.confirm(otpString);
      const uid = result.user.uid;
      const cleaned = phone.replace(/\D/g, '');

      // Check if profile exists
      const existing = await getUserProfile(uid);
      if (!existing) {
        // Create bare user profile with phone number
        await createUserProfile(uid, {
          phone: cleaned,
          profileComplete: false,
          selectedMovies: [],
          isBlocked: false,
          isActive: true,
        });
        router.replace('/profile-setup');
      } else if (!existing.profileComplete) {
        router.replace('/profile-setup');
      } else if (!existing.selectedMovies || existing.selectedMovies.length === 0) {
        router.replace('/movies');
      } else {
        router.replace('/feed');
      }
      toast.success('Welcome to MovieMate! 🎬');
    } catch (err: any) {
      console.error(err);
      toast.error('Invalid OTP. Please try again.');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    // Auto-verify when all 6 digits entered
    if (value && index === 5 && newOtp.every(d => d !== '')) {
      const otpStr = newOtp.join('');
      if (otpStr.length === 6) {
        setTimeout(() => handleVerifyOTPWithValue(newOtp.join('')), 100);
      }
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTPWithValue = async (otpValue: string) => {
    if (!confirmationRef.current) return;
    setLoading(true);
    try {
      const result = await confirmationRef.current.confirm(otpValue);
      const uid = result.user.uid;
      const cleaned = phone.replace(/\D/g, '');
      const existing = await getUserProfile(uid);
      if (!existing) {
        await createUserProfile(uid, {
          phone: cleaned,
          profileComplete: false,
          selectedMovies: [],
          isBlocked: false,
          isActive: true,
        });
        router.replace('/profile-setup');
      } else if (!existing.profileComplete) {
        router.replace('/profile-setup');
      } else if (!existing.selectedMovies || existing.selectedMovies.length === 0) {
        router.replace('/movies');
      } else {
        router.replace('/feed');
      }
    } catch {
      toast.error('Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cinematic-bg flex flex-col">
      <div id="recaptcha-container" />

      {/* Hero section */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8">
        {/* Logo */}
        <div className="mb-10 text-center animate-fade-in">
          <div className="text-7xl mb-4 filter drop-shadow-lg">🎬</div>
          <h1 className="text-4xl font-bold text-cinematic-accent tracking-tight">
            MovieMate
          </h1>
          <p className="text-cinematic-textSecondary mt-2 text-base">
            Find your perfect movie partner
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            {['🎭', '🍿', '❤️'].map((emoji, i) => (
              <span key={i} className="text-sm bg-cinematic-card px-3 py-1 rounded-full border border-cinematic-border">
                {emoji}
              </span>
            ))}
          </div>
        </div>

        {/* Form Card */}
        <div className="w-full max-w-sm">
          <div className="bg-cinematic-card rounded-3xl p-6 border border-cinematic-border shadow-2xl animate-slide-up">
            {step === 'phone' ? (
              <>
                <h2 className="text-xl font-bold text-cinematic-text mb-1">
                  Enter your number
                </h2>
                <p className="text-cinematic-textSecondary text-sm mb-6">
                  We'll send a verification code to your mobile
                </p>

                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center gap-2 bg-cinematic-bg border border-cinematic-border rounded-xl px-3 py-3 shrink-0">
                    <span className="text-base">🇮🇳</span>
                    <span className="text-cinematic-text font-medium text-sm">+91</span>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendOTP()}
                    placeholder="98765 43210"
                    className="input-field flex-1"
                    maxLength={10}
                    autoFocus
                    inputMode="numeric"
                  />
                </div>

                <button
                  onClick={handleSendOTP}
                  disabled={loading || phone.replace(/\D/g, '').length !== 10}
                  className="btn-primary"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <LoadingSpinner size="sm" />
                      Sending OTP...
                    </span>
                  ) : (
                    'Send OTP →'
                  )}
                </button>

                <p className="text-cinematic-muted text-xs text-center mt-4">
                  By continuing, you agree to our Terms of Service and Privacy Policy
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <button
                    onClick={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); }}
                    className="text-cinematic-muted hover:text-cinematic-text transition-colors"
                  >
                    ←
                  </button>
                  <div>
                    <h2 className="text-xl font-bold text-cinematic-text">
                      Verify OTP
                    </h2>
                    <p className="text-cinematic-textSecondary text-sm">
                      Sent to +91 {phone}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 justify-between mb-6">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className="otp-input"
                      autoFocus={i === 0}
                    />
                  ))}
                </div>

                <button
                  onClick={handleVerifyOTP}
                  disabled={loading || otp.join('').length !== 6}
                  className="btn-primary"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <LoadingSpinner size="sm" />
                      Verifying...
                    </span>
                  ) : (
                    'Verify & Continue →'
                  )}
                </button>

                <div className="text-center mt-4">
                  {timer > 0 ? (
                    <p className="text-cinematic-muted text-sm">
                      Resend OTP in <span className="text-cinematic-accent">{timer}s</span>
                    </p>
                  ) : (
                    <button
                      onClick={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); setTimer(0); }}
                      className="text-cinematic-accent text-sm hover:underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Features row */}
      <div className="px-6 pb-8">
        <div className="flex gap-3 justify-center">
          {[
            { icon: '📍', text: 'By City' },
            { icon: '🎬', text: 'By Movie' },
            { icon: '💬', text: 'Real Chat' },
          ].map((f, i) => (
            <div
              key={i}
              className="flex-1 bg-cinematic-card rounded-2xl p-3 text-center border border-cinematic-border"
            >
              <div className="text-2xl mb-1">{f.icon}</div>
              <div className="text-xs text-cinematic-textSecondary">{f.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';
  return (
    <div className={`${s} border-2 border-current border-t-transparent rounded-full animate-spin`} />
  );
}
