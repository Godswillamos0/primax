import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Captions,
  Check,
  Download,
  Gift,
  Maximize2,
  Package,
  Pause,
  Play,
  Settings,
  SkipForward,
  Star,
  ThumbsUp,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { PriceInTokens } from '@/components/PaymentMethod';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Tabs } from '@/components/ui/tabs';
import type { SeasonTheme } from '@/config/season';
import { getCreatorById, getScriptById } from '@/data/mockData';
import { money } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { CheckoutItem, Film } from '@/types';

type InfoTab = 'about' | 'chapters' | 'pack' | 'reviews';

interface WatchScreenProps {
  seasonTheme: SeasonTheme;
  film: Film;
  unlocked: boolean;
  owned4k: boolean;
  ownedPack: boolean;
  saved: boolean;
  followedCreator: boolean;
  onToggleSave: (filmId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenCheckout: (item: CheckoutItem) => void;
  onOpenGiftModal: (film: Film) => void;
  onClickTool: (tool: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenScript: (scriptId: string) => void;
  onAddComment: (filmId: string, text: string) => void;
}

const QUALITIES = ['4K UHD', '1440p', '1080p', '720p'] as const;
const SUBTITLES = ['Off', 'English (CC)', 'Japanese', 'Spanish', 'French'] as const;

function formatTime(secs: number) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function WatchScreen({
  seasonTheme,
  film,
  unlocked,
  owned4k,
  ownedPack,
  saved,
  followedCreator,
  onToggleSave,
  onToggleFollow,
  onOpenCheckout,
  onOpenGiftModal,
  onClickTool,
  onOpenCreator,
  onOpenScript,
  onAddComment,
}: WatchScreenProps) {
  const isChristmas = seasonTheme === 'christmas';
  const creator = getCreatorById(film.creatorId);
  const linkedScript = getScriptById(film.scriptId);
  const isFreeOrUnlocked = film.price === 0 || unlocked;
  const maxSeconds = isFreeOrUnlocked ? film.runtimeSeconds : film.trailerSeconds;

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState<string>('4K UHD');
  const [subtitle, setSubtitle] = useState<string>('English (CC)');
  const [trailerEnded, setTrailerEnded] = useState(false);
  const [tab, setTab] = useState<InfoTab>('about');
  const [commentInput, setCommentInput] = useState('');
  const playerRef = useRef<HTMLDivElement>(null);

  // Reset playback state when switching film
  useEffect(() => {
    setCurrentTime(0);
    setTrailerEnded(false);
    setIsPlaying(true);
  }, [film.id, unlocked]);

  // Simulated playback clock
  useEffect(() => {
    if (!isPlaying || trailerEnded) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= maxSeconds) {
          if (!isFreeOrUnlocked) {
            setIsPlaying(false);
            setTrailerEnded(true);
          } else {
            return 0;
          }
          return maxSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, trailerEnded, maxSeconds, isFreeOrUnlocked]);

  const openCheckoutFor = (mode: 'film-rent' | 'film-4k' | 'film-pack') => {
    const price =
      mode === 'film-rent'
        ? film.price
        : mode === 'film-4k'
          ? film.downloadPrice
          : film.packPrice;
    const platformFee = +(price * 0.15).toFixed(2);
    const writerSplit = linkedScript ? +(price * 0.2).toFixed(2) : 0;
    const creatorNet = +(price - platformFee - writerSplit).toFixed(2);

    onOpenCheckout({
      type: mode,
      id: film.id,
      title:
        mode === 'film-rent'
          ? `${film.title} — Full Stream`
          : mode === 'film-4k'
            ? `${film.title} — 4K Master Download`
            : `${film.title} — Production Pack`,
      subtitle:
        mode === 'film-rent'
          ? `Unlimited HD/4K streaming · ${film.runtime}`
          : mode === 'film-4k'
            ? 'DRM-free ProRes & 4K MP4 download + Streaming'
            : `${film.packContents.length} prompt packs, LUTs & character sheets`,
      thumbnail: film.thumbnail,
      price,
      platformFee,
      writerSplit,
      writerName: linkedScript ? getCreatorById(linkedScript.writerId).name : undefined,
      creatorNet,
    });
  };

  const handleFullscreen = () => {
    if (!playerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      playerRef.current.requestFullscreen?.();
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    onAddComment(film.id, commentInput.trim());
    setCommentInput('');
  };

  const activeCaption = (() => {
    if (subtitle === 'Off') return null;
    if (currentTime < 8) return `[soft wind over basalt ridge]`;
    if (currentTime < 18) return `“The structure isn’t broadcasting anymore. It’s listening.”`;
    if (currentTime < 28) return `[deep harmonic resonance swells]`;
    return `“Count to ten before you open the door.”`;
  })();

  const seek = (t: number) => {
    setCurrentTime(Math.min(t, maxSeconds - 1));
    setTrailerEnded(false);
  };

  const replay = () => {
    setCurrentTime(0);
    setTrailerEnded(false);
    setIsPlaying(true);
  };

  const startWatching = () => {
    if (!isFreeOrUnlocked) return openCheckoutFor('film-rent');
    setIsPlaying(true);
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const extras = [
    {
      mode: 'film-4k' as const,
      icon: Download,
      title: owned4k ? '4K Master Owned' : 'Buy 4K Download',
      note: 'DRM-free MP4 + ProRes stems',
      price: film.downloadPrice,
      owned: owned4k,
    },
    {
      mode: 'film-pack' as const,
      icon: Package,
      title: ownedPack ? 'Production Pack Owned' : 'Buy Production Pack',
      note: 'Prompts, character sheets & LUTs',
      price: film.packPrice,
      owned: ownedPack,
    },
  ];

  const playerButton = 'size-9 text-foreground hover:bg-foreground/15';

  return (
    <div className="pt-16 lg:pt-20">
      <div ref={playerRef} className="sticky top-16 z-30 w-full border-b bg-black lg:static">
        <div className="relative mx-auto aspect-video max-h-[76vh] w-full max-w-[1600px] overflow-hidden select-none">
          <img
            src={film.thumbnail}
            alt=""
            style={{
              filter: film.thumbnailFilter,
              transform: `scale(${1.02 + (currentTime % 20) * 0.005}) translate3d(${Math.sin(currentTime * 0.2) * 1.2}%, ${
                Math.cos(currentTime * 0.15) * 0.6
              }%, 0)`,
            }}
            className="size-full object-cover transition-transform duration-1000 ease-linear"
          />

          <div className="absolute inset-x-0 top-0 flex h-16 items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-4 lg:px-6">
            <span className="text-xs font-semibold sm:text-sm">
              {isFreeOrUnlocked ? 'FULL RUNTIME · UNLOCKED' : 'FREE TRAILER PREVIEW'}
              <span className="ml-3 hidden font-normal text-foreground/75 sm:inline">{quality}</span>
            </span>
            {!isFreeOrUnlocked && !trailerEnded && (
              <Button
                variant="ghost"
                size="sm"
                className="hover:bg-foreground/15"
                onClick={() => {
                  setCurrentTime(maxSeconds);
                  setIsPlaying(false);
                  setTrailerEnded(true);
                }}
              >
                End Trailer <SkipForward />
              </Button>
            )}
          </div>

          {activeCaption && !trailerEnded && (
            <p className="pointer-events-none absolute bottom-20 left-1/2 max-w-[85%] -translate-x-1/2 rounded-sm bg-black/80 px-3 py-1 text-center text-xs sm:bottom-24 sm:text-base">
              {activeCaption}
            </p>
          )}

          {trailerEnded && !isFreeOrUnlocked && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85 px-6 text-center">
              <p className="mb-3 text-sm font-semibold text-primary">Trailer Ended</p>
              <TextReveal as="h2" text={`Unlock ${film.title}`} className="text-2xl font-bold tracking-tight sm:text-5xl" />
              <FadeUp delay={0.25}>
                <p className="mx-auto mt-3 hidden max-w-md text-sm text-muted-foreground sm:block sm:text-base">
                  Stream the full {film.runtime} runtime in {film.resolution} HDR with instant access and creator support.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Button onClick={() => openCheckoutFor('film-rent')}>Unlock Full Film — {money(film.price)}</Button>
                  <Button variant="secondary" onClick={replay}>
                    Replay Trailer
                  </Button>
                </div>
              </FadeUp>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 to-transparent px-3 pt-12 pb-2 lg:px-6 lg:pb-4">
            <div className="relative">
              <Slider
                aria-label="Seek"
                min={0}
                max={maxSeconds}
                step={1}
                value={[currentTime]}
                onValueChange={([v]) => {
                  setCurrentTime(v);
                  setTrailerEnded(false);
                }}
              />
              {film.chapters.slice(1).map((ch) => (
                <span
                  key={ch.label}
                  aria-hidden="true"
                  style={{ left: `${Math.min(99, (ch.time / maxSeconds) * 100)}%` }}
                  className="pointer-events-none absolute top-1/2 h-2 w-0.5 -translate-y-1/2 bg-foreground"
                />
              ))}
            </div>

            <div className="mt-1 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={playerButton}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  onClick={() => (trailerEnded ? replay() : setIsPlaying((p) => !p))}
                >
                  {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={playerButton}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  onClick={() => setMuted((m) => !m)}
                >
                  {muted ? <VolumeX /> : <Volume2 />}
                </Button>
                <span className="ml-2 text-xs tabular-nums sm:text-sm">
                  {formatTime(currentTime)} / {formatTime(maxSeconds)}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className={cn(playerButton, subtitle !== 'Off' && 'text-primary')}
                      aria-label="Subtitles"
                    >
                      <Captions />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="top">
                    <DropdownMenuLabel>Audio / Subtitles</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={subtitle} onValueChange={setSubtitle}>
                      {SUBTITLES.map((s) => (
                        <DropdownMenuRadioItem key={s} value={s}>
                          {s}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" className={playerButton} aria-label="Quality">
                      <Settings />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent side="top">
                    <DropdownMenuLabel>Quality</DropdownMenuLabel>
                    <DropdownMenuRadioGroup value={quality} onValueChange={setQuality}>
                      {QUALITIES.map((q) => (
                        <DropdownMenuRadioItem key={q} value={q}>
                          {q}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="ghost" size="icon-sm" className={playerButton} aria-label="Full screen" onClick={handleFullscreen}>
                  <Maximize2 />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page grid gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:pt-12">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5 text-base font-semibold text-foreground">
              <Star className="size-4 fill-primary text-primary" />
              {film.rating}
            </span>
            <span>{film.genre}</span>
            <span>{film.runtime}</span>
            <span>{film.year}</span>
            <span>{film.resolution}</span>
          </p>
          <TextReveal
            as="h1"
            text={film.title}
            className="mt-3 text-4xl leading-[1.05] font-bold tracking-[-0.03em] sm:text-6xl"
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onOpenCreator(creator.id)}
              className="group flex items-center gap-3 rounded-md text-left"
            >
              <Avatar initials={creator.avatar} />
              <span>
                <span className="block font-semibold group-hover:text-primary">{creator.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {creator.followers.toLocaleString('en-US')} followers
                </span>
              </span>
            </button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onToggleFollow(creator.id)}>
                {followedCreator ? <Check /> : <UserPlus />}
                {followedCreator ? 'Following' : 'Follow'}
              </Button>
              <Button variant="outline" onClick={() => onToggleSave(film.id)}>
                <Bookmark className={cn(saved && 'fill-current')} />
                {saved ? 'Saved' : 'Save'}
              </Button>
            </div>
          </div>

          <div className="mt-6 flex gap-2 lg:hidden">
            <Button size="lg" className="flex-1" onClick={startWatching}>
              <Play className="fill-current" />
              {isFreeOrUnlocked ? 'Watch Full Film Now' : `Unlock Full Film — ${money(film.price)}`}
            </Button>
            {isChristmas && (
              <Button size="lg" variant="outline" className="px-4" aria-label="Gift to a friend" onClick={() => onOpenGiftModal(film)}>
                <Gift />
              </Button>
            )}
          </div>

          <Tabs
            className="mt-10"
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'about', label: 'Overview' },
              { value: 'chapters', label: 'Chapters' },
              { value: 'pack', label: 'Tools & Pack' },
              { value: 'reviews', label: 'Screening Notes', count: film.comments.length },
            ]}
          />

          <FadeUp key={tab} className="min-h-72 pt-7">
            {tab === 'about' && (
              <div className="max-w-2xl">
                <h2 className="font-semibold">Synopsis</h2>
                <p className="mt-2 text-lg leading-relaxed text-foreground/85">{film.synopsis}</p>
              </div>
            )}

            {tab === 'chapters' && (
              <ol className="max-w-2xl border-t">
                {film.chapters.map((ch) => (
                  <li key={ch.label} className="border-b">
                    <button
                      type="button"
                      onClick={() => {
                        seek(ch.time);
                        setIsPlaying(true);
                      }}
                      className="flex w-full items-center justify-between py-4 text-left transition-colors hover:text-primary"
                    >
                      <span className="font-medium">{ch.label}</span>
                      <span className="text-sm text-muted-foreground">{formatTime(ch.time)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}

            {tab === 'pack' && (
              <div className="max-w-2xl">
                <h2 className="font-semibold">Production Credits (Interactive AI Stack)</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Click any model tag to filter the Primax storefront to films crafted with that tool.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {film.tools.map((tool) => (
                    <Button
                      key={tool}
                      variant="secondary"
                      size="sm"
                      title={`Filter cinema by ${tool}`}
                      onClick={() => onClickTool(tool)}
                    >
                      {tool}
                    </Button>
                  ))}
                </div>
                <h2 className="mt-9 mb-3 font-semibold">Included in Production Pack</h2>
                <ul className="space-y-3">
                  {film.packContents.map((line) => (
                    <li key={line} className="flex gap-3">
                      <Check className="mt-1 size-4 shrink-0 text-primary" />
                      {line}
                    </li>
                  ))}
                </ul>
                {!ownedPack && (
                  <Button className="mt-7" variant="secondary" onClick={() => openCheckoutFor('film-pack')}>
                    Buy Production Pack — {money(film.packPrice)}
                  </Button>
                )}
              </div>
            )}

            {tab === 'reviews' && (
              <div className="max-w-2xl">
                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <Input
                    aria-label="Screening note"
                    placeholder="Share a note on direction, pacing, or AI craft…"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                  />
                  <Button type="submit" variant="secondary" disabled={!commentInput.trim()}>
                    Post
                  </Button>
                </form>
                {film.comments.length === 0 && (
                  <p className="mt-6 text-muted-foreground">Be the first viewer to leave a screening note.</p>
                )}
                <ul className="mt-4">
                  {film.comments.map((c) => (
                    <li key={c.id} className="flex gap-3 border-b py-5 last:border-0">
                      <Avatar initials={c.avatar} className="size-9 text-xs" />
                      <div>
                        <p className="text-sm">
                          <span className="font-semibold">{c.author}</span>
                          <span className="ml-2 text-muted-foreground">{c.timeAgo}</span>
                        </p>
                        <p className="mt-1 leading-relaxed text-foreground/85">{c.text}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                          <ThumbsUp className="size-3.5" />
                          {c.likes}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </FadeUp>
        </div>

        <aside>
          <Card className="p-5 lg:sticky lg:top-28 lg:p-6">
            <div className="flex items-baseline justify-between">
              <CardTitle>Unlock / Own</CardTitle>
              <span className="text-2xl font-bold">
                {film.price === 0 ? 'FREE' : money(film.price)}
              </span>
            </div>
            {!isFreeOrUnlocked && <PriceInTokens usd={film.price} className="mt-4" />}
            <Button size="lg" className="mt-5 w-full" onClick={startWatching}>
              <Play className="fill-current" />
              {film.price === 0
                ? 'Free Screening Unlocked'
                : unlocked
                  ? 'Stream Unlocked'
                  : `Rent / Stream — ${money(film.price)}`}
            </Button>
            {isChristmas && (
              <Button size="lg" variant="outline" className="mt-2 w-full" onClick={() => onOpenGiftModal(film)}>
                <Gift /> Gift to a Friend
              </Button>
            )}

            <ul className="mt-5 border-t">
              {extras.map(({ mode, icon: Icon, title, note, price, owned }) => (
                <li key={mode} className="flex items-center gap-3 border-b py-4">
                  <Icon className="size-5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-sm text-muted-foreground">{note}</span>
                  </span>
                  {owned ? (
                    <Check className="size-4 text-primary" />
                  ) : (
                    <Button variant="secondary" size="sm" onClick={() => openCheckoutFor(mode)}>
                      {money(price)}
                    </Button>
                  )}
                </li>
              ))}
            </ul>

            {linkedScript && (
              <button
                type="button"
                onClick={() => onOpenScript(linkedScript.id)}
                className="group mt-5 block w-full rounded-md text-left"
              >
                <span className="block text-sm text-muted-foreground">Original Primax Script</span>
                <span className="mt-0.5 block font-semibold group-hover:text-primary">{linkedScript.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {getCreatorById(linkedScript.writerId).name} · {linkedScript.pageCount} pp
                </span>
              </button>
            )}
            <p className="mt-5 border-t pt-4 text-center text-xs text-muted-foreground">
              Transparent split · Direct creator payouts
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
