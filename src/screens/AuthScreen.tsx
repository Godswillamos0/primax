import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Logo, LogoMark } from '@/components/Logo';
import { TextReveal } from '@/components/motion/TextReveal';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { Film, UserState } from '@/types';

interface AuthScreenProps {
  films: Film[];
  onAuthComplete: (data: {
    mode: 'signup' | 'signin';
    goal: UserState['onboardingGoal'];
    email: string;
    password: string;
    username: string;
    displayName: string;
  }) => Promise<void>;
  onCancel: () => void;
}

const GOALS: Array<{ id: UserState['onboardingGoal']; desc: string }> = [
  { id: 'Watch Films', desc: 'Discover curated AI cinema & unlock 4K releases' },
  { id: 'Launch AI Movies', desc: 'Premiere films, sell packs & keep transparent splits' },
  { id: 'Sell Scripts', desc: 'License protected screenplays & earn co-rev splits' },
];

export function AuthScreen({ films, onAuthComplete, onCancel }: AuthScreenProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [goal, setGoal] = useState<UserState['onboardingGoal']>('Launch AI Movies');
  const [slide, setSlide] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const frame = films[slide % Math.max(films.length, 1)];

  useEffect(() => {
    if (films.length < 2) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % films.length), 5000);
    return () => window.clearInterval(id);
  }, [films.length]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onAuthComplete({ mode, goal, email, password, username, displayName });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-card lg:block">
        {frame && (
          <AnimatePresence initial={false}>
            <motion.img
              key={frame.id}
              src={frame.thumbnail}
              alt=""
              className="absolute inset-0 size-full object-cover"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 1 }, scale: { duration: 6, ease: 'linear' } }}
            />
          </AnimatePresence>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
        <div className="absolute inset-x-10 bottom-10">
          <p className="text-sm font-semibold text-primary">Now Showing on Primax</p>
          <TextReveal
            as="p"
            text="Cinema-first streaming meets script-to-screen."
            className="mt-3 max-w-lg text-5xl leading-[1.05] font-bold tracking-[-0.03em]"
          />
          {frame && <p className="mt-4 text-foreground/80">{frame.title} · {frame.creatorName}</p>}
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

          <form
            className="space-y-5"
            onSubmit={submit}
          >
            {mode === 'signup' && (
              <>
                <Field label="Display Name">
                  <Input required minLength={1} maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="h-12" />
                </Field>
                <Field label="Username" hint="Letters, numbers, dots, underscores, or hyphens.">
                  <Input required minLength={3} maxLength={32} pattern="[A-Za-z0-9_.\-]+" value={username} onChange={(e) => setUsername(e.target.value)} className="h-12" />
                </Field>
              </>
            )}
            <Field label="Email Address">
              <Input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12" />
            </Field>
            <Field label="Password" hint="Use 10–128 characters.">
              <Input
                type="password"
                required
                minLength={10}
                maxLength={128}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
              />
            </Field>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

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

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Please wait…' : mode === 'signup' ? 'Create Account & Continue' : 'Sign In to Primax'}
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
