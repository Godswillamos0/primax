import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Subtitles,
  Settings,
  Check,
  Bookmark,
  FileText,
  Package,
  Download,
  Lock,
  ThumbsUp,
  Send,
  UserPlus,
  UserCheck,
  Cpu,
  ChevronRight,
  SkipForward,
  Gift,
} from 'lucide-react';
import { getCreatorById, getScriptById } from '../data/mockData';
import { SeasonTheme } from '../config/season';
import { CheckoutItem, Film } from '../types';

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

export const WatchScreen: React.FC<WatchScreenProps> = ({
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
}) => {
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
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showSubMenu, setShowSubMenu] = useState(false);
  const [trailerEnded, setTrailerEnded] = useState(false);
  const [hoverChapter, setHoverChapter] = useState<{ label: string; time: number; pct: number } | null>(null);
  const [mobileTab, setMobileTab] = useState<'overview' | 'tools' | 'comments'>('overview');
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

  const progressPct = Math.min(100, (currentTime / maxSeconds) * 100);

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

  return (
    <div className="min-h-screen bg-[#0A0A0C] pb-24 pt-16 lg:pb-16">
      {/* Edge-to-Edge Dark Theater Player (Sticky on Mobile, strictly distraction-free — NO snow/holiday borders) */}
      <div
        ref={playerRef}
        className="theater-frame sticky top-16 z-30 lg:relative lg:top-0 w-full bg-black border-b border-[#27272F]"
      >
        <div className="relative mx-auto aspect-video max-h-[72vh] w-full max-w-[1600px] overflow-hidden bg-[#050507] film-grain select-none">
          {/* Simulated video frames */}
          <img
            src={film.thumbnail}
            alt={film.title}
            style={{
              filter: film.thumbnailFilter,
              transform: `scale(${1.02 + (currentTime % 20) * 0.005}) translate3d(${
                Math.sin(currentTime * 0.2) * 1.2
              }%, ${Math.cos(currentTime * 0.15) * 0.6}%, 0)`,
            }}
            className="h-full w-full object-cover transition-transform duration-1000 ease-linear"
          />

          {/* Top overlay status */}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent px-4 py-3 lg:px-6">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  isFreeOrUnlocked
                    ? 'bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/40'
                    : 'bg-[#FF4D00]/90 text-white'
                }`}
              >
                {isFreeOrUnlocked ? 'FULL RUNTIME · UNLOCKED' : 'FREE TRAILER PREVIEW'}
              </span>
              <span className="hidden sm:inline rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-[#F4F4F6]">
                {quality}
              </span>
            </div>
            {!isFreeOrUnlocked && !trailerEnded && (
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(maxSeconds);
                  setIsPlaying(false);
                  setTrailerEnded(true);
                }}
                className="pointer-events-auto flex items-center gap-1 rounded-[6px] border border-white/20 bg-black/65 px-2.5 py-1 font-mono text-[10px] text-[#F4F4F6] backdrop-blur-md hover:border-[#FF4D00] hover:text-[#FF4D00]"
              >
                <SkipForward className="h-3 w-3" />
                End Trailer
              </button>
            )}
          </div>

          {/* Subtitle preview */}
          {activeCaption && !trailerEnded && (
            <div className="pointer-events-none absolute bottom-16 lg:bottom-20 left-1/2 -translate-x-1/2 max-w-[85%] rounded bg-black/75 px-3 py-1 text-center text-[12px] sm:text-[14px] text-[#F4F4F6] backdrop-blur-sm">
              {activeCaption}
            </div>
          )}

          {/* Unpaid Trailer Ended Overlay CTA */}
          {trailerEnded && !isFreeOrUnlocked && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0A0A0C]/88 px-6 text-center backdrop-blur-md animate-fade">
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#FF4D00]/40 bg-[#FF4D00]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF4D00]">
                <Lock className="h-3 w-3" />
                Trailer Ended
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F4F6]">
                Unlock {film.title}
              </h3>
              <p className="mt-2 max-w-md text-[13px] sm:text-[14px] text-[#9A9AA6]">
                Stream the full <span className="font-mono text-[#F4F4F6]">{film.runtime}</span>{' '}
                runtime in {film.resolution} HDR with instant access and creator support.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openCheckoutFor('film-rent')}
                  className="flex h-11 items-center gap-2 rounded-[6px] bg-[#FF4D00] px-6 font-display text-[14px] font-semibold text-white shadow-[0_8px_24px_rgba(255,77,0,0.4)] hover:brightness-110"
                >
                  Unlock Full Film — ${film.price.toFixed(2)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentTime(0);
                    setTrailerEnded(false);
                    setIsPlaying(true);
                  }}
                  className="flex h-11 items-center gap-2 rounded-[6px] border border-[#27272F] bg-[#141418] px-4 text-[13px] font-medium text-[#F4F4F6] hover:bg-[#1E1E24]"
                >
                  Replay Trailer
                </button>
              </div>
            </div>
          )}

          {/* Custom Theater Controls */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pb-2.5 pt-8 lg:px-6 lg:pb-4">
            {/* Scrubber with chapter markers */}
            <div className="relative mb-2 flex h-5 items-center">
              <div className="relative h-1.5 w-full rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-[#FF4D00]"
                  style={{ width: `${progressPct}%` }}
                />
                {/* Chapter marker dots */}
                {film.chapters.map((ch) => {
                  const pct = Math.min(98, (ch.time / maxSeconds) * 100);
                  return (
                    <button
                      key={ch.label}
                      type="button"
                      style={{ left: `${pct}%` }}
                      onClick={() => {
                        setCurrentTime(Math.min(ch.time, maxSeconds - 1));
                        setTrailerEnded(false);
                      }}
                      onMouseEnter={() => setHoverChapter({ label: ch.label, time: ch.time, pct })}
                      onMouseLeave={() => setHoverChapter(null)}
                      className="absolute top-1/2 h-3 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow transition-transform hover:scale-y-150 hover:bg-[#FF4D00]"
                      title={ch.label}
                    />
                  );
                })}
              </div>

              {hoverChapter && (
                <div
                  style={{ left: `${Math.min(82, Math.max(8, hoverChapter.pct))}%` }}
                  className="pointer-events-none absolute -top-9 -translate-x-1/2 whitespace-nowrap rounded bg-[#141418] border border-[#27272F] px-2.5 py-1 font-mono text-[10px] text-[#F4F4F6] shadow-xl"
                >
                  {hoverChapter.label} · {formatTime(hoverChapter.time)}
                </div>
              )}

              <input
                type="range"
                min={0}
                max={maxSeconds}
                value={currentTime}
                onChange={(e) => {
                  setCurrentTime(Number(e.target.value));
                  setTrailerEnded(false);
                }}
                aria-label="Seek timeline"
                className="kinetik-scrubber absolute inset-0 w-full opacity-0 hover:opacity-100"
              />
            </div>

            {/* Bottom Control Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    if (trailerEnded) {
                      setCurrentTime(0);
                      setTrailerEnded(false);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#F4F4F6] hover:bg-white/10"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-white" />
                  ) : (
                    <Play className="h-4 w-4 fill-white" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#F4F4F6] hover:bg-white/10"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <span className="font-mono text-[11px] sm:text-[12px] text-[#F4F4F6]">
                  {formatTime(currentTime)}{' '}
                  <span className="text-[#9A9AA6]">/ {formatTime(maxSeconds)}</span>
                </span>
              </div>

              <div className="relative flex items-center gap-1.5 sm:gap-2">
                {/* Subtitles / Audio Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubMenu((v) => !v);
                      setShowQualityMenu(false);
                    }}
                    className={`flex h-8 items-center gap-1 rounded-[6px] px-2 text-[11px] font-mono transition-colors hover:bg-white/10 ${
                      subtitle !== 'Off' ? 'text-[#FF4D00]' : 'text-[#F4F4F6]'
                    }`}
                  >
                    <Subtitles className="h-4 w-4" />
                    <span className="hidden sm:inline">{subtitle === 'Off' ? 'CC' : 'EN'}</span>
                  </button>
                  {showSubMenu && (
                    <div className="absolute bottom-10 right-0 z-40 w-44 rounded-[8px] border border-[#27272F] bg-[#141418] p-1 shadow-2xl">
                      <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#9A9AA6]">
                        Audio / Subtitles
                      </p>
                      {SUBTITLES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setSubtitle(s);
                            setShowSubMenu(false);
                          }}
                          className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[12px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <span>{s}</span>
                          {subtitle === s && <Check className="h-3.5 w-3.5 text-[#FF4D00]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quality Selector up to 4K */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQualityMenu((v) => !v);
                      setShowSubMenu(false);
                    }}
                    className="flex h-8 items-center gap-1 rounded-[6px] px-2 font-mono text-[11px] text-[#F4F4F6] hover:bg-white/10"
                  >
                    <Settings className="h-4 w-4" />
                    <span className="hidden sm:inline">{quality}</span>
                  </button>
                  {showQualityMenu && (
                    <div className="absolute bottom-10 right-0 z-40 w-36 rounded-[8px] border border-[#27272F] bg-[#141418] p-1 shadow-2xl">
                      <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase text-[#9A9AA6]">
                        Quality
                      </p>
                      {QUALITIES.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setQuality(q);
                            setShowQualityMenu(false);
                          }}
                          className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 font-mono text-[12px] text-[#F4F4F6] hover:bg-[#1E1E24]"
                        >
                          <span>{q}</span>
                          {quality === q && <Check className="h-3.5 w-3.5 text-[#FF4D00]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[#F4F4F6] hover:bg-white/10"
                  aria-label="Fullscreen"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area: Desktop 70% / 30% split; Mobile stacked with tabs */}
      <div className="mx-auto max-w-[1440px] px-4 pt-6 lg:px-8 lg:pt-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* LEFT COLUMN (70%) */}
          <div className="min-w-0 flex-1 lg:w-[70%] space-y-6">
            {/* Title + Meta + Save */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#9A9AA6]">
                    <span className="text-[#FF4D00]">{film.genre.toUpperCase()}</span>
                    <span>·</span>
                    <span>{film.year}</span>
                    <span>·</span>
                    <span>{film.runtime}</span>
                    <span>·</span>
                    <span>{film.resolution}</span>
                    <span>·</span>
                    <span>★ {film.rating}</span>
                  </div>
                  <h1 className="mt-1.5 font-display text-3xl lg:text-4xl font-bold tracking-[-0.02em] text-[#F4F4F6]">
                    {film.title}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSave(film.id)}
                  className={`flex h-10 items-center gap-2 rounded-[6px] border px-4 text-[13px] font-medium transition-colors ${
                    saved
                      ? 'border-[#FF4D00] bg-[#FF4D00]/15 text-[#FF4D00]'
                      : 'border-[#27272F] bg-[#141418] text-[#F4F4F6] hover:bg-[#1E1E24]'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#FF4D00]' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>
              </div>

              {/* Creator row + Follow */}
              <div className="flex items-center justify-between gap-3 rounded-[8px] border border-[#27272F] bg-[#141418] p-3.5">
                <button
                  type="button"
                  onClick={() => onOpenCreator(creator.id)}
                  className="flex items-center gap-3 text-left"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF4D00] to-[#3B82F6] font-mono text-[13px] font-bold text-white">
                    {creator.avatar}
                  </span>
                  <div>
                    <p className="flex items-center gap-1.5 font-display text-[15px] font-semibold text-[#F4F4F6]">
                      {creator.name}
                      {creator.verified && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981]/20 text-[#10B981]">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-[#9A9AA6]">
                      {creator.handle} · {creator.followers.toLocaleString()} followers
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFollow(creator.id)}
                  className={`flex h-9 items-center gap-1.5 rounded-[6px] px-3.5 text-[12px] font-semibold transition-all ${
                    followedCreator
                      ? 'border border-[#27272F] bg-[#1E1E24] text-[#F4F4F6]'
                      : 'bg-[#F4F4F6] text-[#0A0A0C] hover:bg-white'
                  }`}
                >
                  {followedCreator ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5 text-[#10B981]" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Follow
                    </>
                  )}
                </button>
              </div>

              {/* Mobile single full-width primary CTA + compact Gift icon button */}
              <div className="flex gap-2.5 lg:hidden">
                <button
                  type="button"
                  onClick={() =>
                    isFreeOrUnlocked ? setIsPlaying(true) : openCheckoutFor('film-rent')
                  }
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[6px] bg-[#FF4D00] font-display text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(255,77,0,0.3)]"
                >
                  {isFreeOrUnlocked
                    ? 'Watch Full Film Now'
                    : `Unlock Full Film — $${film.price.toFixed(2)}`}
                </button>
                {isChristmas && (
                  <button
                    type="button"
                    onClick={() => onOpenGiftModal(film)}
                    aria-label="Gift to a friend"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border border-[#D4AF37]/70 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#090B0E]"
                  >
                    <Gift className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Tabs: Overview | Tools & Pack | Comments */}
            <div className="flex border-b border-[#27272F] lg:hidden">
              {(['overview', 'tools', 'comments'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMobileTab(tab)}
                  className={`relative flex-1 py-3 text-[13px] font-medium capitalize transition-colors ${
                    mobileTab === tab ? 'text-[#F4F4F6]' : 'text-[#9A9AA6]'
                  }`}
                >
                  {tab === 'tools' ? 'Tools & Pack' : tab}
                  {mobileTab === tab && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF4D00]" />
                  )}
                </button>
              ))}
            </div>

            {/* OVERVIEW SECTION */}
            <div className={`space-y-6 ${mobileTab === 'overview' ? 'block' : 'hidden lg:block'}`}>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">Synopsis</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#C4C4CE]">{film.synopsis}</p>
              </div>

              {/* Chapter Quick Jump */}
              <div>
                <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-[#9A9AA6]">
                  Chapters
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {film.chapters.map((ch) => (
                    <button
                      key={ch.label}
                      type="button"
                      onClick={() => {
                        setCurrentTime(Math.min(ch.time, maxSeconds - 1));
                        setTrailerEnded(false);
                        setIsPlaying(true);
                      }}
                      className="flex items-center justify-between rounded-[6px] border border-[#27272F] bg-[#141418] px-3.5 py-2.5 text-left transition-colors hover:border-[#FF4D00]/60 hover:bg-[#1E1E24]"
                    >
                      <span className="text-[13px] text-[#F4F4F6]">{ch.label}</span>
                      <span className="font-mono text-[11px] text-[#FF4D00]">
                        {formatTime(ch.time)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* PRODUCTION CREDITS / TOOLS & PACK */}
            <div className={`space-y-5 ${mobileTab === 'tools' ? 'block' : 'hidden lg:block'}`}>
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[#FF4D00]" />
                  <h2 className="font-display text-base font-semibold text-[#F4F4F6]">
                    Production Credits (Interactive AI Stack)
                  </h2>
                </div>
                <p className="mt-1 text-[12px] text-[#9A9AA6]">
                  Click any model tag to filter the Primax storefront to films crafted with that tool.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {film.tools.map((tool) => (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => onClickTool(tool)}
                      className="group flex items-center gap-1.5 rounded-full border border-[#27272F] bg-[#0A0A0C] px-3.5 py-1.5 font-mono text-[12px] text-[#F4F4F6] transition-all hover:border-[#FF4D00] hover:bg-[#FF4D00]/10 hover:text-[#FF4D00]"
                    >
                      {tool}
                      <ChevronRight className="h-3 w-3 opacity-50 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>

                {/* Production Pack contents */}
                <div className="mt-6 border-t border-[#27272F] pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#FF4D00]" />
                      <h3 className="font-display text-sm font-semibold text-[#F4F4F6]">
                        Included in Production Pack
                      </h3>
                    </div>
                    <span className="font-mono text-[12px] text-[#FF4D00]">
                      ${film.packPrice.toFixed(2)}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {film.packContents.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2.5 text-[13px] text-[#C4C4CE]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* COMMENTS */}
            <div className={`space-y-4 ${mobileTab === 'comments' ? 'block' : 'hidden lg:block'}`}>
              <h2 className="font-display text-lg font-semibold text-[#F4F4F6]">
                Screening Notes{' '}
                <span className="font-mono text-sm font-normal text-[#9A9AA6]">
                  ({film.comments.length})
                </span>
              </h2>
              <form onSubmit={handleCommentSubmit} className="flex gap-2.5">
                <input
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share a note on direction, pacing, or AI craft…"
                  className="h-11 flex-1 rounded-[8px] border border-[#27272F] bg-[#141418] px-3.5 text-[13px] text-[#F4F4F6] placeholder:text-[#9A9AA6] focus:border-[#FF4D00] focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-11 items-center gap-1.5 rounded-[6px] bg-[#1E1E24] border border-[#27272F] px-4 text-[13px] font-medium text-[#F4F4F6] hover:border-[#FF4D00] hover:text-[#FF4D00]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Post
                </button>
              </form>
              <div className="space-y-3">
                {film.comments.length === 0 ? (
                  <p className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5 text-[13px] text-[#9A9AA6]">
                    Be the first viewer to leave a screening note.
                  </p>
                ) : (
                  film.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-[8px] border border-[#27272F] bg-[#141418] p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1E1E24] font-mono text-[10px] font-semibold text-[#F4F4F6]">
                            {c.avatar}
                          </span>
                          <div>
                            <span className="text-[13px] font-medium text-[#F4F4F6]">
                              {c.author}
                            </span>{' '}
                            <span className="font-mono text-[11px] text-[#9A9AA6]">{c.handle}</span>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[#9A9AA6]">{c.timeAgo}</span>
                      </div>
                      <p className="mt-2.5 text-[13px] leading-relaxed text-[#D4D4DC]">{c.text}</p>
                      <button
                        type="button"
                        className="mt-2.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#9A9AA6] hover:text-[#FF4D00]"
                      >
                        <ThumbsUp className="h-3 w-3" />
                        {c.likes}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (30% Sticky Unlock / Own Box) */}
          <aside className="lg:w-[30%] lg:min-w-[330px]">
            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="rounded-[8px] border border-[#27272F] bg-[#141418] p-5 shadow-xl space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold text-[#F4F4F6]">
                    Unlock / Own
                  </span>
                  <span className="font-mono text-2xl font-semibold text-[#F4F4F6]">
                    {film.price === 0 ? 'FREE' : `$${film.price.toFixed(2)}`}
                  </span>
                </div>

                {/* Option 1: Rent / Stream */}
                <button
                  type="button"
                  onClick={() =>
                    isFreeOrUnlocked ? setIsPlaying(true) : openCheckoutFor('film-rent')
                  }
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-[6px] font-display text-[14px] font-semibold transition-all ${
                    isFreeOrUnlocked
                      ? 'bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981]'
                      : 'bg-[#FF4D00] text-white shadow-[0_6px_20px_rgba(255,77,0,0.3)] hover:brightness-110'
                  }`}
                >
                  {isFreeOrUnlocked ? (
                    <>
                      <Check className="h-4 w-4" />
                      {film.price === 0 ? 'Free Screening Unlocked' : 'Stream Unlocked'}
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-white" />
                      Rent / Stream — ${film.price.toFixed(2)}
                    </>
                  )}
                </button>

                {/* Christmas Special Gift Mode: Outlined Marquee Gold Button directly beneath Unlock */}
                {isChristmas && (
                  <button
                    type="button"
                    onClick={() => onOpenGiftModal(film)}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] border border-[#D4AF37] bg-[#D4AF37]/[0.07] font-display text-[13px] font-semibold text-[#D4AF37] transition-all hover:bg-[#D4AF37] hover:text-[#090B0E]"
                  >
                    <Gift className="h-4 w-4" />
                    Gift to a Friend
                  </button>
                )}

                {/* Option 2: Buy 4K Download */}
                <button
                  type="button"
                  onClick={() => !owned4k && openCheckoutFor('film-4k')}
                  className="flex w-full items-center justify-between rounded-[6px] border border-[#27272F] bg-[#0A0A0C] px-4 py-3 text-left transition-colors hover:border-[#FF4D00]/60 hover:bg-[#1E1E24]"
                >
                  <div className="flex items-center gap-2.5">
                    <Download className="h-4 w-4 text-[#FF4D00]" />
                    <div>
                      <p className="text-[13px] font-medium text-[#F4F4F6]">
                        {owned4k ? '4K Master Owned' : 'Buy 4K Download'}
                      </p>
                      <p className="text-[11px] text-[#9A9AA6]">DRM-free MP4 + ProRes stems</p>
                    </div>
                  </div>
                  <span className="font-mono text-[13px] font-semibold text-[#F4F4F6]">
                    {owned4k ? <Check className="h-4 w-4 text-[#10B981]" /> : `$${film.downloadPrice.toFixed(2)}`}
                  </span>
                </button>

                {/* Option 3: Buy Production Pack */}
                <button
                  type="button"
                  onClick={() => !ownedPack && openCheckoutFor('film-pack')}
                  className="flex w-full items-center justify-between rounded-[6px] border border-[#27272F] bg-[#0A0A0C] px-4 py-3 text-left transition-colors hover:border-[#FF4D00]/60 hover:bg-[#1E1E24]"
                >
                  <div className="flex items-center gap-2.5">
                    <Package className="h-4 w-4 text-[#FF4D00]" />
                    <div>
                      <p className="text-[13px] font-medium text-[#F4F4F6]">
                        {ownedPack ? 'Production Pack Owned' : 'Buy Production Pack'}
                      </p>
                      <p className="text-[11px] text-[#9A9AA6]">Prompts, character sheets & LUTs</p>
                    </div>
                  </div>
                  <span className="font-mono text-[13px] font-semibold text-[#F4F4F6]">
                    {ownedPack ? <Check className="h-4 w-4 text-[#10B981]" /> : `$${film.packPrice.toFixed(2)}`}
                  </span>
                </button>

                {/* Original Script Link if licensed on Primax */}
                {linkedScript && (
                  <div className="border-t border-[#27272F] pt-4">
                    <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#3B82F6]">
                      Original Primax Script
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenScript(linkedScript.id)}
                      className="flex w-full items-center justify-between rounded-[6px] border border-[#3B82F6]/35 bg-[#3B82F6]/10 p-3 text-left transition-colors hover:border-[#3B82F6] hover:bg-[#3B82F6]/15"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                        <div className="min-w-0">
                          <p className="truncate font-display text-[13px] font-semibold text-[#F4F4F6]">
                            {linkedScript.title}
                          </p>
                          <p className="font-mono text-[10px] text-[#9A9AA6]">
                            {getCreatorById(linkedScript.writerId).name} · {linkedScript.pageCount} pp
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#3B82F6]" />
                    </button>
                  </div>
                )}

                <p className="text-center font-mono text-[10px] text-[#9A9AA6]">
                  Transparent split · Direct creator payouts
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
