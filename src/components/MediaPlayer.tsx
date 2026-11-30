import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { CuyaxCopy } from '../core/i18n';
import { computePlaybackProgress, formatMediaTime } from '../core/mediaPlayer';
import type { GalleryMediaItem } from '../types/cuyax';

interface MediaPlayerProps {
  item: GalleryMediaItem;
  copy: CuyaxCopy['gallery'];
  onClose: () => void;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

export function MediaPlayer({ item, copy, onClose }: MediaPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIndex, setRateIndex] = useState(0);
  const [hasError, setHasError] = useState(false);

  const isVideo = item.mediaKind === 'video';
  const playbackRate = PLAYBACK_RATES[rateIndex];
  const progress = computePlaybackProgress(currentTime, duration);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setRateIndex(0);
    setHasError(false);

    const el = mediaRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
      el.playbackRate = 1;
      el.muted = isMuted;
      el.load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, item.srcUrl]);

  const togglePlay = async () => {
    const el = mediaRef.current;
    if (!el || hasError) return;

    if (el.paused || el.ended) {
      try {
        await el.play();
      } catch {
        setHasError(true);
      }
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (mediaRef.current) {
      mediaRef.current.muted = nextMuted;
    }
  };

  const handleCycleSpeed = () => {
    const nextIndex = (rateIndex + 1) % PLAYBACK_RATES.length;
    setRateIndex(nextIndex);
    if (mediaRef.current) {
      mediaRef.current.playbackRate = PLAYBACK_RATES[nextIndex];
    }
  };

  const handleSeek = (nextTime: number) => {
    setCurrentTime(nextTime);
    if (mediaRef.current && Number.isFinite(nextTime)) {
      mediaRef.current.currentTime = nextTime;
    }
  };

  const handleFullscreen = () => {
    const el = mediaRef.current;
    if (isVideo && el && typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section
      data-testid="media-player-card"
      aria-label={copy.playerTitle}
      className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{copy.nowPlaying}</span>
            <span aria-hidden="true">·</span>
            <span>{item.sourceLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{item.sizeLabel}</span>
          </div>
          <h2 className="mt-0.5 truncate font-display text-base font-semibold text-zinc-950 dark:text-white">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          data-testid="player-close"
          onClick={onClose}
          aria-label={copy.closePlayer}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-pink-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isVideo ? (
        <div className="relative flex aspect-video max-h-[420px] w-full items-center justify-center bg-zinc-950">
          <video
            ref={(node) => {
              mediaRef.current = node;
            }}
            data-testid="native-video-element"
            src={item.srcUrl}
            playsInline
            preload="metadata"
            muted={isMuted}
            onClick={() => void togglePlay()}
            onLoadedMetadata={(e) => {
              const target = e.currentTarget;
              if (Number.isFinite(target.duration)) {
                setDuration(target.duration);
              }
            }}
            onDurationChange={(e) => {
              if (Number.isFinite(e.currentTarget.duration)) {
                setDuration(e.currentTarget.duration);
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setIsPlaying(false);
              setHasError(true);
            }}
            className="h-full w-full cursor-pointer object-contain"
          />
        </div>
      ) : (
        <div className="bg-zinc-50/70 px-5 py-6 dark:bg-zinc-950/60">
          <audio
            ref={(node) => {
              mediaRef.current = node;
            }}
            data-testid="native-audio-element"
            src={item.srcUrl}
            preload="metadata"
            muted={isMuted}
            onLoadedMetadata={(e) => {
              const target = e.currentTarget;
              if (Number.isFinite(target.duration)) {
                setDuration(target.duration);
              }
            }}
            onDurationChange={(e) => {
              if (Number.isFinite(e.currentTarget.duration)) {
                setDuration(e.currentTarget.duration);
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setIsPlaying(false);
              setHasError(true);
            }}
          />

          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600 dark:bg-pink-950/50 dark:text-pink-400">
              <Music className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full bg-pink-600 transition-[width] duration-150 dark:bg-pink-500"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
              <p className="mt-2 truncate text-xs text-zinc-500 dark:text-zinc-400">
                {item.mimeType}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3 px-5 py-4">
        {hasError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {copy.playbackError}
          </p>
        )}

        <div className="flex items-center gap-3">
          <input
            type="range"
            data-testid="player-seek"
            aria-label={copy.seekLabel}
            min={0}
            max={duration > 0 ? duration : 1}
            step={0.05}
            value={Math.min(currentTime, duration > 0 ? duration : 1)}
            disabled={hasError || duration <= 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-pink-600 disabled:cursor-not-allowed disabled:opacity-40 dark:accent-pink-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="player-toggle-play"
              disabled={hasError}
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? copy.pause : copy.play}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-pink-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? copy.pause : copy.play}</span>
            </button>

            <button
              type="button"
              data-testid="player-mute"
              onClick={toggleMute}
              aria-label={isMuted ? copy.unmute : copy.mute}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 px-3 text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-pink-600 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <span
              data-testid="player-time"
              className="pl-1 font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400"
            >
              {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="player-speed"
              onClick={handleCycleSpeed}
              aria-label={`${copy.playbackSpeed}: ${playbackRate}x`}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-zinc-200 px-3 font-mono text-xs font-medium tabular-nums text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              {playbackRate}x
            </button>

            {isVideo && (
              <button
                type="button"
                data-testid="player-fullscreen"
                onClick={handleFullscreen}
                aria-label={copy.fullscreen}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-pink-600 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
