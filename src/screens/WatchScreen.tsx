import { FormEvent, useEffect, useRef, useState } from 'react';
import type Hls from 'hls.js';
import { Bookmark, Check, FileText, Gift, UserPlus } from 'lucide-react';
import { api } from '@/lib/api';
import { FadeUp } from '@/components/motion/FadeUp';
import { TextReveal } from '@/components/motion/TextReveal';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { money } from '@/lib/utils';
import type { CheckoutItem, Film, ScriptItem } from '@/types';

type InfoTab = 'about' | 'tools' | 'notes';

interface WatchScreenProps {
  film: Film;
  scripts: ScriptItem[];
  unlocked: boolean;
  ownedPack: boolean;
  saved: boolean;
  followedCreator: boolean;
  signedIn: boolean;
  onToggleSave: (filmId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenCheckout: (item: CheckoutItem) => void;
  onOpenGiftModal: (film: Film) => void;
  onClickTool: (tool: string) => void;
  onOpenCreator: (creatorId: string) => void;
  onOpenScript: (scriptId: string) => void;
  onAddComment: (filmId: string, text: string) => Promise<void>;
}

export function WatchScreen({
  film,
  scripts,
  unlocked,
  ownedPack,
  saved,
  followedCreator,
  signedIn,
  onToggleSave,
  onToggleFollow,
  onOpenCheckout,
  onOpenGiftModal,
  onClickTool,
  onOpenCreator,
  onOpenScript,
  onAddComment,
}: WatchScreenProps) {
  const isUnlocked = unlocked || film.price === 0;
  const linkedScript = scripts.find((script) => script.id === film.scriptId);
  const playerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [tab, setTab] = useState<InfoTab>('about');
  const [commentInput, setCommentInput] = useState('');
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [streamType, setStreamType] = useState<'hls' | 'mp4'>('hls');
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [loadingPlayback, setLoadingPlayback] = useState(false);

  useEffect(() => {
    if (!isUnlocked) {
      setPlaybackUrl(null);
      setStreamType('hls');
      setPlaybackError(null);
      return;
    }
    let active = true;
    setLoadingPlayback(true);
    setPlaybackError(null);
    api.getPlayback(film.id).then((response) => {
      if (active) {
        setStreamType(response.stream_type ?? (response.hls_url.includes('.m3u8') ? 'hls' : 'mp4'));
        setPlaybackUrl(response.hls_url);
      }
    }).catch((reason: unknown) => {
      if (active) setPlaybackError(reason instanceof Error ? reason.message : 'Playback is unavailable.');
    }).finally(() => {
      if (active) setLoadingPlayback(false);
    });
    return () => {
      active = false;
    };
  }, [film.id, isUnlocked]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playbackUrl) return;

    if (streamType === 'mp4' || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = playbackUrl;
      return () => video.removeAttribute('src');
    }

    let active = true;
    let hls: Hls | null = null;
    import('hls.js').then(({ default: HlsPlayer }) => {
      if (!active) return;
      if (!HlsPlayer.isSupported()) {
        setPlaybackError('This browser does not support HLS playback.');
        setPlaybackUrl(null);
        return;
      }
      hls = new HlsPlayer();
      hls.loadSource(playbackUrl);
      hls.attachMedia(video);
      hls.on(HlsPlayer.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setPlaybackError('The Cloudflare Stream video could not be played.');
          setPlaybackUrl(null);
        }
      });
    }).catch(() => {
      if (active) {
        setPlaybackError('The HLS playback module could not be loaded.');
        setPlaybackUrl(null);
      }
    });

    return () => {
      active = false;
      hls?.destroy();
    };
  }, [playbackUrl, streamType]);

  const openCheckout = (type: 'film-rent' | 'film-pack') => {
    const isPack = type === 'film-pack';
    const price = isPack ? film.packPrice : film.price;
    onOpenCheckout({
      type,
      id: film.id,
      title: isPack ? `${film.title} — Production Pack` : `${film.title} — Film Unlock`,
      subtitle: isPack ? 'Production assets and project files' : `Full film · ${film.runtime}`,
      thumbnail: film.thumbnail,
      price,
    });
  };

  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    const text = commentInput.trim();
    if (!text) return;
    await onAddComment(film.id, text);
    setCommentInput('');
  };

  return (
    <div className="pt-16 lg:pt-20">
      <div ref={playerRef} className="w-full border-b bg-black">
        <div className="relative mx-auto flex aspect-video max-h-[76vh] w-full max-w-[1600px] items-center justify-center">
          {playbackUrl ? (
            <video
              ref={videoRef}
              key={playbackUrl}
              className="size-full object-contain"
              poster={film.thumbnail}
              controls
              playsInline
              onError={() => {
                setPlaybackError('The video could not be played.');
                setPlaybackUrl(null);
              }}
            />
          ) : (
            <div className="relative size-full">
              <img src={film.thumbnail} alt="" className="size-full object-cover opacity-60" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/55 px-6 text-center">
                <p className="text-sm font-semibold text-primary">
                  {loadingPlayback ? 'Loading playback…' : isUnlocked ? 'Playback unavailable' : 'Film locked'}
                </p>
                <p className="max-w-lg text-sm text-white/80">
                  {playbackError || (isUnlocked
                    ? 'A streaming provider must be configured for this film.'
                    : `Unlock this film to request playback access. ${money(film.price)}`)}
                </p>
                {!isUnlocked && (
                  <Button onClick={() => openCheckout('film-rent')}>Unlock Film · {money(film.price)}</Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="container-page grid gap-10 pt-8 pb-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>{film.genre}</span>
            <span>{film.runtime}</span>
          </p>
          <TextReveal
            as="h1"
            text={film.title}
            className="mt-3 text-4xl leading-[1.05] font-bold tracking-[-0.03em] sm:text-6xl"
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button type="button" onClick={() => onOpenCreator(film.creatorId)} className="flex items-center gap-3 text-left">
              <Avatar initials={film.creatorName.slice(0, 2).toUpperCase()} />
              <span>
                <span className="block font-semibold">{film.creatorName}</span>
                <span className="block text-sm text-muted-foreground">Creator</span>
              </span>
            </button>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => onToggleFollow(film.creatorId)}>
                {followedCreator ? <Check /> : <UserPlus />}
                {followedCreator ? 'Following' : 'Follow'}
              </Button>
              <Button variant="outline" onClick={() => onToggleSave(film.id)}>
                <Bookmark className={saved ? 'fill-current' : undefined} />
                {saved ? 'Saved' : 'Save'}
              </Button>
              <Button variant="outline" onClick={() => onOpenGiftModal(film)}>
                <Gift /> Gift
              </Button>
            </div>
          </div>

          <Tabs
            className="mt-10"
            value={tab}
            onValueChange={setTab}
            items={[
              { value: 'about', label: 'Overview' },
              { value: 'tools', label: 'Production' },
              { value: 'notes', label: 'Screening Notes', count: film.comments.length },
            ]}
          />

          <FadeUp key={tab} className="min-h-72 pt-7">
            {tab === 'about' && (
              <div className="max-w-2xl">
                <h2 className="font-semibold">Synopsis</h2>
                <p className="mt-2 text-lg leading-relaxed text-foreground/85">{film.synopsis}</p>
                {linkedScript && (
                  <button
                    type="button"
                    onClick={() => onOpenScript(linkedScript.id)}
                    className="mt-6 flex items-center gap-2 font-semibold hover:text-primary"
                  >
                    <FileText /> Source script: {linkedScript.title} · {linkedScript.writerName}
                  </button>
                )}
              </div>
            )}

            {tab === 'tools' && (
              <div className="max-w-2xl">
                <h2 className="font-semibold">Production tools</h2>
                {film.tools.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {film.tools.map((tool) => (
                      <Button key={tool} variant="secondary" size="sm" onClick={() => onClickTool(tool)}>
                        {tool}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-muted-foreground">No production tool details have been published.</p>
                )}
              </div>
            )}

            {tab === 'notes' && (
              <div className="max-w-2xl">
                {signedIn ? (
                  <form onSubmit={submitComment} className="flex gap-2">
                    <Input
                      aria-label="Screening note"
                      maxLength={2000}
                      placeholder="Share a note about this film…"
                      value={commentInput}
                      onChange={(event) => setCommentInput(event.target.value)}
                    />
                    <Button type="submit" variant="secondary" disabled={!commentInput.trim()}>Post</Button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">Sign in to leave a screening note.</p>
                )}
                {!film.comments.length && <p className="mt-6 text-muted-foreground">No screening notes yet.</p>}
                <ul className="mt-4">
                  {film.comments.map((comment) => (
                    <li key={comment.id} className="border-b py-5 last:border-0">
                      <p className="text-sm font-semibold">{comment.author}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {new Date(comment.createdAt).toLocaleString()}
                      </p>
                      <p className="mt-2 leading-relaxed text-foreground/85">{comment.text}</p>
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
              <CardTitle>Film access</CardTitle>
              <span className="text-2xl font-bold">{film.price === 0 ? 'FREE' : money(film.price)}</span>
            </div>
            <Button
              size="lg"
              className="mt-5 w-full"
              disabled={isUnlocked}
              onClick={() => openCheckout('film-rent')}
            >
              {isUnlocked ? 'Access granted' : `Unlock · ${money(film.price)}`}
            </Button>
            {film.packPrice > 0 && (
              <div className="mt-5 flex items-center justify-between border-t pt-4">
                <span>
                  <span className="block text-sm font-semibold">Production Pack</span>
                  <span className="block text-sm text-muted-foreground">
                    {ownedPack ? 'Included in your library' : 'Separate purchase'}
                  </span>
                </span>
                {!ownedPack && (
                  <Button variant="secondary" size="sm" onClick={() => openCheckout('film-pack')}>
                    {money(film.packPrice)}
                  </Button>
                )}
              </div>
            )}
            {playbackUrl && (
              <Button
                variant="outline"
                className="mt-4 w-full"
                onClick={() => playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              >
                Continue watching
              </Button>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
