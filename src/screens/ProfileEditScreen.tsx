import { FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, ExternalLink, Loader2, Trash2 } from 'lucide-react';
import { PageSkeleton } from '@/components/PageSkeleton';
import { Avatar } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Field, Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { api, type ProfileChanges } from '@/lib/api';
import { shrinkImage, uploadFile } from '@/lib/uploads';
import { cn } from '@/lib/utils';
import type { MyProfile } from '@/types';

interface ProfileEditScreenProps {
  onSaved: (profile: MyProfile) => void;
  onViewProfile: () => void;
}

const SPECIALTIES = ['Director', 'Screenwriter', 'Animator', 'Editor', 'Sound designer', 'Voice artist', 'Worldbuilder', 'Producer'];
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

interface FormValues {
  displayName: string;
  username: string;
  bio: string;
  location: string;
  website: string;
  x: string;
  instagram: string;
  specialties: string[];
  creator: boolean;
}
/** undefined: unchanged. null: removed. */
type ImageChange = { file: File; url: string } | null | undefined;

const toForm = (profile: MyProfile): FormValues => ({
  displayName: profile.name,
  username: profile.handle.replace(/^@/, ''),
  bio: profile.bio,
  location: profile.location ?? '',
  website: (profile.socials?.website ?? '').replace(/^https:\/\//, ''),
  x: profile.socials?.x ?? '',
  instagram: profile.socials?.instagram ?? '',
  specialties: profile.roles,
  creator: profile.role !== 'viewer',
});

async function uploadProfileImage(kind: 'avatar' | 'banner', file: File) {
  const { key, upload_url } = await api.createProfileImageUpload(kind, file.type);
  await uploadFile(upload_url, file, kind === 'avatar' ? 'Profile picture' : 'Banner');
  return key;
}

export function ProfileEditScreen({ onSaved, onViewProfile }: ProfileEditScreenProps) {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [form, setForm] = useState<FormValues | null>(null);
  const [avatar, setAvatar] = useState<ImageChange>();
  const [banner, setBanner] = useState<ImageChange>();
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    api.getProfile().then((loaded) => {
      if (!active) return;
      setProfile(loaded);
      setForm(toForm(loaded));
    }).catch((reason: unknown) => {
      if (active) setLoadError(reason instanceof Error ? reason.message : 'Your profile could not be loaded.');
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const changed = Boolean(
    profile && form && (avatar !== undefined || banner !== undefined || JSON.stringify(form) !== JSON.stringify(toForm(profile)))
  );

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  if (loadError) {
    return (
      <div className="container-page py-40 text-center">
        <p role="alert" className="text-lg font-semibold">Could not load your profile.</p>
        <p className="mt-2 text-muted-foreground">{loadError}</p>
        <button className="mt-5 text-primary underline" onClick={() => setAttempt((value) => value + 1)}>Retry</button>
      </div>
    );
  }
  if (!profile || !form) return <PageSkeleton />;

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setError(null);
    setForm((current) => current && { ...current, [key]: value });
  };

  const chooseImage = async (kind: 'avatar' | 'banner', file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Choose an image smaller than 20 MB.');
      return;
    }
    try {
      const small = kind === 'avatar' ? await shrinkImage(file, 512, 512) : await shrinkImage(file, 1920, 1080);
      const change = { file: small, url: URL.createObjectURL(small) };
      if (kind === 'avatar') setAvatar(change);
      else setBanner(change);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That image could not be used.');
    }
  };

  const reset = () => {
    setForm(toForm(profile));
    setAvatar(undefined);
    setBanner(undefined);
    setError(null);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!changed) return;
    setSaving(true);
    setError(null);
    try {
      const [avatarKey, bannerKey] = await Promise.all([
        avatar ? uploadProfileImage('avatar', avatar.file) : avatar === null ? '' : undefined,
        banner ? uploadProfileImage('banner', banner.file) : banner === null ? '' : undefined,
      ]);
      const before = toForm(profile);
      const changes: ProfileChanges = {
        ...(form.displayName !== before.displayName && { display_name: form.displayName }),
        ...(form.username !== before.username && { username: form.username }),
        ...(form.bio !== before.bio && { bio: form.bio }),
        ...(form.location !== before.location && { location: form.location }),
        ...(form.website !== before.website && { website: form.website }),
        ...(form.x !== before.x && { x_handle: form.x }),
        ...(form.instagram !== before.instagram && { instagram_handle: form.instagram }),
        ...(JSON.stringify(form.specialties) !== JSON.stringify(before.specialties) && { specialties: form.specialties }),
        ...(form.creator && !before.creator && { role: 'creator' as const }),
        ...(avatarKey !== undefined && { avatar_key: avatarKey }),
        ...(bannerKey !== undefined && { banner_key: bannerKey }),
      };
      const saved = await api.updateProfile(changes);
      setProfile(saved);
      setForm(toForm(saved));
      setAvatar(undefined);
      setBanner(undefined);
      onSaved(saved);
    } catch (reason) {
      // The API names the field it rejected, for example "website: Value error, Enter a web address".
      const message = reason instanceof Error ? reason.message : 'Your changes could not be saved.';
      setError(message.replace(/\w+: Value error, /g, ''));
    } finally {
      setSaving(false);
    }
  };

  const bannerUrl = banner === undefined ? profile.banner : banner?.url;
  const letters = form.displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
  const savedAvatar = /^https?:/.test(profile.avatar) ? profile.avatar : '';
  const avatarUrl = avatar === undefined ? savedAvatar : avatar?.url;
  const isViewer = profile.role === 'viewer';
  const pickerClass = 'cursor-pointer focus-within:ring-2 focus-within:ring-primary';

  return (
    <form onSubmit={save} className="container-page max-w-[1000px] pt-24 pb-44 lg:pt-32 lg:pb-36">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold text-primary">Creator Studio</p>
          <h1 className="text-3xl font-bold tracking-[-0.03em] sm:text-5xl">Edit Profile</h1>
        </div>
        {!isViewer && (
          <Button variant="outline" onClick={onViewProfile} disabled={changed} title={changed ? 'Save or discard your changes first' : undefined}>
            <ExternalLink /> View public profile
          </Button>
        )}
      </div>

      <fieldset disabled={saving} className="mt-10 min-w-0 space-y-7">
        <Card className="overflow-hidden p-0">
          <div className="relative aspect-[2.4/1] min-h-40 w-full bg-secondary sm:aspect-[4/1]">
            {bannerUrl
              ? <img src={bannerUrl} alt="Your banner" className="absolute inset-0 size-full object-cover" />
              : <p className="absolute inset-0 flex items-center justify-center px-6 pb-8 text-center text-sm text-muted-foreground">No banner yet. A wide still from your work looks best.</p>}
            <div className="absolute top-3 right-3 flex gap-2">
              <label className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), pickerClass)}>
                <Camera /> {bannerUrl ? 'Change banner' : 'Add banner'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Banner image"
                  className="sr-only"
                  onChange={(event) => {
                    void chooseImage('banner', event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </label>
              {bannerUrl && (
                <Button variant="secondary" size="icon-sm" aria-label="Remove banner" onClick={() => setBanner(profile.banner ? null : undefined)}>
                  <Trash2 />
                </Button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-x-5 gap-y-4 px-6 pb-6">
            <Avatar initials={avatarUrl || letters} className="relative -mt-12 size-24 border-4 border-card text-2xl" />
            <div className="flex flex-wrap gap-2 pt-4">
              <label className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), pickerClass)}>
                <Camera /> {avatarUrl ? 'Change picture' : 'Add picture'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Profile picture"
                  className="sr-only"
                  onChange={(event) => {
                    void chooseImage('avatar', event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </label>
              {avatarUrl && (
                <Button variant="ghost" size="sm" onClick={() => setAvatar(savedAvatar ? null : undefined)}>Remove</Button>
              )}
            </div>
          </div>
        </Card>

        {isViewer && (
          <Card>
            <label className="flex cursor-pointer items-start justify-between gap-6">
              <span>
                <span className="block font-semibold">Become a creator</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Lists you on the Creators page with your own public profile. You keep everything in your library.
                </span>
              </span>
              <Switch aria-label="Become a creator" checked={form.creator} onCheckedChange={(value) => set('creator', value)} />
            </label>
          </Card>
        )}

        <Card className="space-y-5">
          <h2 className="text-xl font-semibold">About you</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Display name">
              <Input value={form.displayName} onChange={(event) => set('displayName', event.target.value)} required maxLength={80} autoComplete="name" />
            </Field>
            <Field
              label="Username"
              hint={form.username !== toForm(profile).username
                ? 'Links to your current profile address will stop working.'
                : 'Letters, numbers, dots, underscores, or hyphens.'}
            >
              <Input
                value={form.username}
                onChange={(event) => set('username', event.target.value)}
                required
                minLength={3}
                maxLength={32}
                pattern="[A-Za-z0-9_.\-]+"
                title="Letters, numbers, dots, underscores, or hyphens"
                autoCapitalize="none"
                spellCheck={false}
              />
            </Field>
          </div>
          <Field label="Bio" hint={`${form.bio.length}/600`}>
            <Textarea value={form.bio} onChange={(event) => set('bio', event.target.value)} rows={5} maxLength={600} placeholder="What you make and the tools you work with" />
          </Field>
          <div>
            <p className="text-sm font-medium">What you do</p>
            <div role="group" aria-label="What you do" className="mt-3 flex flex-wrap gap-2">
              {[...SPECIALTIES, ...form.specialties.filter((item) => !SPECIALTIES.includes(item))].map((item) => {
                const selected = form.specialties.includes(item);
                return (
                  <Chip
                    key={item}
                    selected={selected}
                    onClick={() => set('specialties', selected ? form.specialties.filter((value) => value !== item) : [...form.specialties, item])}
                  >
                    {item}
                  </Chip>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="space-y-5">
          <h2 className="text-xl font-semibold">Links and location</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Location">
              <Input value={form.location} onChange={(event) => set('location', event.target.value)} maxLength={80} placeholder="City, country" />
            </Field>
            <Field label="Website">
              <Input value={form.website} onChange={(event) => set('website', event.target.value)} maxLength={200} placeholder="studio.com" inputMode="url" autoCapitalize="none" spellCheck={false} />
            </Field>
            <Field label="X">
              <Input value={form.x} onChange={(event) => set('x', event.target.value)} maxLength={100} placeholder="@handle" autoCapitalize="none" spellCheck={false} />
            </Field>
            <Field label="Instagram">
              <Input value={form.instagram} onChange={(event) => set('instagram', event.target.value)} maxLength={100} placeholder="@handle" autoCapitalize="none" spellCheck={false} />
            </Field>
          </div>
        </Card>
        <p className="text-sm text-muted-foreground">Signed in as {profile.email}. Your email is never shown on your profile.</p>
        {error && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{error}</p>}
      </fieldset>

      <AnimatePresence>
        {changed && (
          <motion.div
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-16 z-40 border-t bg-popover lg:bottom-0"
          >
            <div className="container-page flex max-w-[1000px] items-center justify-between gap-4 py-3">
              <p className="text-sm font-medium">Unsaved changes</p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={reset} disabled={saving}>Discard</Button>
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="animate-spin" />}
                  {saving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
