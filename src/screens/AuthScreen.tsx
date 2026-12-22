import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Logo, LogoMark } from '@/components/Logo';
import { TextReveal } from '@/components/motion/TextReveal';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { UserState } from '@/types';

interface AuthScreenProps {
  onAuthComplete: (goal: UserState['onboardingGoal'], email: string) => void;
  onCancel: () => void;
}

const FRAMES = [
  { src: '/images/glass-horizon.jpg', title: 'Glass Horizon', by: 'Elena Rostova' },
  { src: '/images/neon-courier.jpg', title: 'Rain Over Sector 04', by: 'Kenji Takahashi' },
  { src: '/images/sunken-choir.jpg', title: 'Below the Thermocline', by: 'Sora Lindholm' },
  { src: '/images/obelisk-sun.jpg', title: 'Obelisks of Red Sand', by: 'Amara Osei' },
];

const GOALS: Array<{ id: UserState['onboardingGoal']; desc: string }> = [
  { id: 'Watch Films', desc: 'Discover curated AI cinema & unlock 4K releases' },
  { id: 'Launch AI Movies', desc: 'Premiere films, sell packs & keep transparent splits' },
  { id: 'Sell Scripts', desc: 'License protected screenplays & earn co-rev splits' },
];

export function AuthScreen({ onAuthComplete, onCancel }: AuthScreenProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('maya@primax.studio');
  const [password, setPassword] = useState('••••••••••');
  const [goal, setGoal] = useState<UserState['onboardingGoal']>('Launch AI Movies');
  const [slide, setSlide] = useState(0);
  const frame = FRAMES[slide];

  useEffect(() => {
    const id = window.setInterval(() => setSlide((s) => (s + 1) % FRAMES.length), 5000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <AnimatePresence initial={false}>
          <motion.img
            key={frame.src}
            src={frame.src}
            alt=""
            className="absolute inset-0 size-full object-cover"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1 }, scale: { duration: 6, ease: 'linear' } }}
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
        <div className="absolute inset-x-10 bottom-10">
          <p className="text-sm font-semibold text-primary">Now Showing on Primax</p>
          <TextReveal
            as="p"
            text="Cinema-first streaming meets script-to-screen."
            className="mt-3 max-w-lg text-5xl leading-[1.05] font-bold tracking-[-0.03em]"
          />
          <p className="mt-4 text-foreground/80">
            {frame.title} — Directed by {frame.by}
          </p>
        </div>
        <LogoMark className="absolute top-10 left-10 h-9 text-primary" />
      </div>

      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo onClick={onCancel} className="lg:hidden" />
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Skip
          </Button>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <TextReveal
            key={mode}
            as="h1"
            text={mode === 'signup' ? 'Enter Primax' : 'Welcome back'}
            className="text-4xl font-bold tracking-[-0.03em]"
          />
          <p className="mt-2 text-muted-foreground">
            {mode === 'signup'
              ? 'Stream prestige AI animation, license screenplays, or launch your studio.'
              : 'Sign in to access your unlocked films, scripts, and studio console.'}
          </p>

          <Button variant="outline" size="lg" className="mt-8 w-full" onClick={() => onAuthComplete(goal, email)}>
            Continue with Google
          </Button>
          <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            OR WITH EMAIL
          </div>

          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              onAuthComplete(goal, email);
            }}
          >
            <Field label="Email Address">
              <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12" />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                required
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
              />
            </Field>

            {mode === 'signup' && (
              <div>
                <p className="text-sm font-medium">What brings you to Primax?</p>
                <div role="radiogroup" aria-label="What brings you to Primax?" className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1">
                  {GOALS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="radio"
                      aria-checked={goal === g.id}
                      onClick={() => setGoal(g.id)}
                      className={cn(
                        'relative h-10 rounded-md text-xs sm:text-sm font-medium transition-colors',
                        goal === g.id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {goal === g.id && (
                        <motion.span
                          layoutId="goal"
                          className="absolute inset-0 rounded-md bg-primary"
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                        />
                      )}
                      <span className="relative">{g.id}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{GOALS.find((g) => g.id === goal)!.desc}</p>
              </div>
            )}

            <Button type="submit" size="lg" className="w-full">
              {mode === 'signup' ? 'Create Account & Continue' : 'Sign In to Primax'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === 'signup' ? 'Already have an account?' : 'New to Primax?'}{' '}
            <Button variant="link" className="h-auto p-0" onClick={() => setMode((m) => (m === 'signup' ? 'signin' : 'signup'))}>
              {mode === 'signup' ? 'Sign In' : 'Create one'}
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}
