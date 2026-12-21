import React, { useEffect, useState } from 'react';
import { ArrowRight, Clapperboard, Film as FilmIcon, FileText, Check } from 'lucide-react';
import { KinetikWordmark } from '../components/Navbar';
import { UserState } from '../types';

interface AuthScreenProps {
  onAuthComplete: (goal: UserState['onboardingGoal'], email: string) => void;
  onCancel: () => void;
}

const MONTAGE_FRAMES = [
  { src: '/images/glass-horizon.jpg', title: 'Glass Horizon', by: 'Elena Rostova' },
  { src: '/images/neon-courier.jpg', title: 'Rain Over Sector 04', by: 'Kenji Takahashi' },
  { src: '/images/sunken-choir.jpg', title: 'Below the Thermocline', by: 'Sora Lindholm' },
  { src: '/images/obelisk-sun.jpg', title: 'Obelisks of Red Sand', by: 'Amara Osei' },
];

const GOALS: Array<{
  id: UserState['onboardingGoal'];
  title: string;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}> = [
  {
    id: 'Watch Films',
    title: 'Watch Films',
    desc: 'Discover curated AI cinema & unlock 4K releases',
    icon: <FilmIcon className="h-4 w-4" />,
    accent: '#FF4D00',
  },
  {
    id: 'Launch AI Movies',
    title: 'Launch AI Movies',
    desc: 'Premiere films, sell packs & keep transparent splits',
    icon: <Clapperboard className="h-4 w-4" />,
    accent: '#FF4D00',
  },
  {
    id: 'Sell Scripts',
    title: 'Sell Scripts',
    desc: 'License protected screenplays & earn co-rev splits',
    icon: <FileText className="h-4 w-4" />,
    accent: '#3B82F6',
  },
];

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthComplete, onCancel }) => {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('maya@primax.studio');
  const [password, setPassword] = useState('••••••••••');
  const [goal, setGoal] = useState<UserState['onboardingGoal']>('Launch AI Movies');
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % MONTAGE_FRAMES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAuthComplete(goal, email);
  };

  return (
    <div className="fixed inset-0 z-[120] flex min-h-screen w-full bg-[#0A0A0C]">
      {/* Desktop Left 50%: Atmospheric Animated Montage Loop */}
      <div className="relative hidden lg:flex w-1/2 overflow-hidden bg-black film-grain">
        {MONTAGE_FRAMES.map((frame, i) => (
          <img
            key={frame.src}
            src={frame.src}
            alt={frame.title}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1800ms] ease-in-out ${
              i === activeSlide ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/25 to-[#0A0A0C]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0A0A0C]/80" />

        <div className="relative z-10 flex w-full flex-col justify-between p-10">
          <KinetikWordmark onClick={onCancel} />
          <div className="max-w-md space-y-3">
            <span className="inline-flex rounded-full border border-white/20 bg-black/50 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#F4F4F6] backdrop-blur-md">
              Now Showing on Primax
            </span>
            <h2 className="font-display text-4xl font-bold leading-tight text-[#F4F4F6]">
              Cinema-first streaming meets script-to-screen.
            </h2>
            <p className="font-mono text-[12px] text-[#D4D4DC]">
              {MONTAGE_FRAMES[activeSlide].title} — Directed by {MONTAGE_FRAMES[activeSlide].by}
            </p>
            <div className="flex gap-1.5 pt-2">
              {MONTAGE_FRAMES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1 rounded-full transition-all ${
                    idx === activeSlide ? 'w-8 bg-[#FF4D00]' : 'w-2 bg-white/30'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 50% (Full-screen on Mobile): Clean #0A0A0C Form */}
      <div className="flex w-full lg:w-1/2 flex-col justify-center overflow-y-auto px-5 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-[420px] space-y-6">
          {/* Mobile logo */}
          <div className="flex items-center justify-between lg:hidden">
            <KinetikWordmark onClick={onCancel} />
            <button
              type="button"
              onClick={onCancel}
              className="text-[12px] text-[#9A9AA6] hover:text-[#F4F4F6]"
            >
              Skip →
            </button>
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
              {mode === 'signup' ? 'Enter Primax' : 'Welcome back'}
            </h1>
            <p className="mt-1.5 text-[14px] text-[#9A9AA6]">
              {mode === 'signup'
                ? 'Stream prestige AI animation, license screenplays, or launch your studio.'
                : 'Sign in to access your unlocked films, scripts, and studio console.'}
            </p>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={() => onAuthComplete(goal, email)}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-[6px] border border-[#27272F] bg-[#141418] text-[14px] font-medium text-[#F4F4F6] transition-colors hover:bg-[#1E1E24]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4">
              <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
              <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.6 7.4C.6 9.3 0 11.1 0 13s.6 3.7 1.6 5.4l3.7-3.6z" />
              <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z" />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[11px] font-mono text-[#9A9AA6]">
            <span className="h-[1px] flex-1 bg-[#27272F]" />
            OR WITH EMAIL
            <span className="h-[1px] flex-1 bg-[#27272F]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#9A9AA6]">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 w-full rounded-[8px] border border-[#27272F] bg-[#141418] px-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#9A9AA6]">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 w-full rounded-[8px] border border-[#27272F] bg-[#141418] px-3.5 text-[14px] text-[#F4F4F6] focus:border-[#FF4D00] focus:outline-none"
              />
            </label>

            {/* Quick Onboarding Question */}
            <div className="space-y-2.5 pt-2">
              <p className="text-[13px] font-medium text-[#F4F4F6]">
                What brings you to Primax?
              </p>
              <div className="space-y-2">
                {GOALS.map((g) => {
                  const selected = goal === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGoal(g.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[8px] border px-3.5 py-3 text-left transition-all ${
                        selected
                          ? 'bg-[#1E1E24]'
                          : 'border-[#27272F] bg-[#141418] hover:border-[#3A3A46]'
                      }`}
                      style={selected ? { borderColor: g.accent } : undefined}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#0A0A0C]"
                          style={{ color: g.accent }}
                        >
                          {g.icon}
                        </span>
                        <div>
                          <p className="text-[13px] font-semibold text-[#F4F4F6]">{g.title}</p>
                          <p className="text-[11px] text-[#9A9AA6]">{g.desc}</p>
                        </div>
                      </div>
                      {selected && (
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: g.accent }}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] font-display text-[14px] font-semibold text-white shadow-[0_8px_24px_rgba(255,77,0,0.3)] transition-all hover:brightness-110"
            >
              {mode === 'signup' ? 'Create Account & Continue' : 'Sign In to Primax'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="text-center text-[13px] text-[#9A9AA6]">
            {mode === 'signup' ? 'Already have an account?' : 'New to Primax?'}{' '}
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'signup' ? 'signin' : 'signup'))}
              className="font-semibold text-[#F4F4F6] hover:text-[#FF4D00]"
            >
              {mode === 'signup' ? 'Sign In' : 'Create one'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
