import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X
} from "lucide-react";
import { MediaFormatSupport } from "../../core/mediaFormatSupport";
import type { GalleryMediaItem } from "../../core/models";

interface MediaPreviewPlayerProps {
  item: GalleryMediaItem;
  isIndonesian: boolean;
  onClose: () => void;
}

const SPEED_STEPS = [1, 1.25, 1.5, 2];

export function MediaPreviewPlayer({
  item,
  isIndonesian,
  onClose
}: MediaPreviewPlayerProps) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const isVideo = item.mediaKind === "VIDEO";
  const speed = SPEED_STEPS[speedIndex];

  useEffect(() => {
    setIsPlaying(false);
    setCurrentSec(0);
    setDurationSec(0);
    setPlaybackError(null);
    setSpeedIndex(0);
    setIsMuted(false);
  }, [item.id]);

  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.playbackRate = speed;
    }
  }, [speed, item.id]);

  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch((err) => {
        setPlaybackError(
          err instanceof Error
            ? err.message
            : isIndonesian
              ? "Gagal memutar media."
              : "Playback failed."
        );
      });
    } else {
      el.pause();
    }
  };

  const handleSeek = (nextSec: number) => {
    const el = mediaRef.current;
    if (!el) return;
    el.currentTime = nextSec;
    setCurrentSec(nextSec);
  };

  const cycleSpeed = () => {
    setSpeedIndex((idx) => (idx + 1) % SPEED_STEPS.length);
  };

  const playerBody = (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[11px] font-semibold text-[#DB2777] dark:text-[#F472B6]">
            {isVideo ? (isIndonesian ? "PEMUTAR VIDEO" : "VIDEO PLAYER") : isIndonesian ? "PEMUTAR AUDIO" : "AUDIO PLAYER"}
          </div>
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
            {item.title}
          </h3>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {item.sourceLabel} · {item.sizeLabel}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isVideo && (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={isIndonesian ? "Tutup pemutar" : "Close player"}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Media Surface */}
      {isVideo ? (
        <div
          className={`overflow-hidden rounded-xl bg-black border border-zinc-200 dark:border-zinc-800 flex items-center justify-center ${
            isFullscreen ? "max-h-[65vh]" : "max-h-[340px]"
          }`}
        >
          <video
            ref={(el) => {
              mediaRef.current = el;
            }}
            src={item.uriString}
            playsInline
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
            onError={() =>
              setPlaybackError(
                isIndonesian
                  ? "Format video tidak didukung oleh peramban ini."
                  : "Video format is not supported by this browser."
              )
            }
            onClick={togglePlay}
            className="w-full h-full max-h-[inherit] object-contain cursor-pointer"
          />
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-4 flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#FCE7F3] dark:bg-[#500724] flex items-center justify-center shrink-0">
            <Music className="h-5 w-5 text-[#DB2777] dark:text-[#F472B6]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
              {item.title}
            </div>
            <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {item.mimeType}
            </div>
          </div>
          <audio
            ref={(el) => {
              mediaRef.current = el;
            }}
            src={item.uriString}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
            onError={() =>
              setPlaybackError(
                isIndonesian
                  ? "Format audio tidak didukung oleh peramban ini."
                  : "Audio format is not supported by this browser."
              )
            }
          />
        </div>
      )}

      {playbackError && (
        <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
          {playbackError}
        </p>
      )}

      {/* Scrub & Controls */}
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums w-10">
            {MediaFormatSupport.formatDuration(currentSec * 1000)}
          </span>
          <input
            type="range"
            min={0}
            max={durationSec > 0 ? durationSec : 1}
            step={0.05}
            value={Math.min(currentSec, durationSec > 0 ? durationSec : 1)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label={isIndonesian ? "Posisi putar" : "Playback position"}
            className="flex-1 accent-[#DB2777] h-1.5 cursor-pointer"
          />
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums w-10 text-right">
            {MediaFormatSupport.formatDuration(durationSec * 1000)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-950"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>{isIndonesian ? "Jeda" : "Pause"}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{isIndonesian ? "Putar" : "Play"}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={cycleSpeed}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3 py-1.5 font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 tabular-nums"
          >
            {speed}x
          </button>
        </div>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-4xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-2xl">
          {playerBody}
        </div>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-[#DB2777]/40 dark:border-[#F472B6]/40 bg-white dark:bg-[#111114] p-4">
      {playerBody}
    </section>
  );
}
