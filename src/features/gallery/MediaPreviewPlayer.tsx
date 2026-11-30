import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MediaFormatSupport } from '../../core/mediaFormatSupport';
import { AppLanguage, GalleryMediaItem } from '../../types/cuyax';

interface MediaPreviewPlayerProps {
  item: GalleryMediaItem;
  language: AppLanguage;
  onClose: () => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5, 2];

export function MediaPreviewPlayer({ item, language, onClose }: MediaPreviewPlayerProps) {
  const isId = language === 'id';
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setDurationSec(0);
    setPlaybackRate(1);
    setIsFullscreen(false);
  }, [item.id]);

  const togglePlay = async () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = mediaRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const cycleRate = () => {
    const next = SPEED_OPTIONS[(SPEED_OPTIONS.indexOf(playbackRate) + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
    if (mediaRef.current) {
      mediaRef.current.playbackRate = next;
    }
  };

  const handleSeek = (nextSec: number) => {
    setCurrentTimeSec(nextSec);
    if (mediaRef.current) {
      mediaRef.current.currentTime = nextSec;
    }
  };

  const isPlayableAV = item.mediaKind === 'VIDEO' || item.mediaKind === 'AUDIO';

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-black/95 text-white flex flex-col justify-between p-4 sm:p-6'
          : 'rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-4 space-y-3'
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`font-display text-sm font-bold truncate ${
              isFullscreen ? 'text-white' : 'text-[#09090B] dark:text-[#FAFAFA]'
            }`}
          >
            {item.title}
          </p>
          <p
            className={`font-mono text-xs truncate ${
              isFullscreen ? 'text-zinc-300' : 'text-[#52525B] dark:text-[#A1A1AA]'
            }`}
          >
            {item.sourceLabel} · {item.sizeLabel} · {item.mimeType}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {item.mediaKind === 'VIDEO' && (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="p-2 rounded-lg border border-[#E4E4E7]/40 text-[#DB2777] dark:text-[#F472B6] hover:bg-white/10"
              aria-label={isId ? 'Layar penuh' : 'Toggle fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-[#E4E4E7]/40 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#DB2777]"
            aria-label={isId ? 'Tutup pemutar' : 'Close preview'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {item.mediaKind === 'VIDEO' && (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={item.uriString}
          onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 0)}
          onEnded={() => setIsPlaying(false)}
          onClick={() => void togglePlay()}
          className={`w-full rounded-xl bg-black object-contain ${
            isFullscreen ? 'flex-1 max-h-[75vh]' : 'max-h-72'
          }`}
        />
      )}

      {item.mediaKind === 'AUDIO' && (
        <audio
          ref={mediaRef as React.RefObject<HTMLAudioElement>}
          src={item.uriString}
          onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 0)}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      {item.mediaKind === 'IMAGE' && (
        <div className="flex justify-center rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] p-2">
          <img
            src={item.uriString}
            alt={item.title}
            className="max-h-80 rounded-lg object-contain"
          />
        </div>
      )}

      {item.mediaKind === 'DOCUMENT' && (
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <FileText className="w-5 h-5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>
              {isId
                ? 'Dokumen lokal siap dibuka atau diunduh.'
                : 'Local document ready to open in browser.'}
            </span>
          </div>
          <a
            href={item.uriString}
            download={item.title}
            className="px-3 py-1.5 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {isId ? 'Simpan' : 'Save'}
          </a>
        </div>
      )}

      {isPlayableAV && (
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={durationSec > 0 ? durationSec : 1}
            step={0.05}
            value={Math.min(currentTimeSec, durationSec || 1)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label={isId ? 'Posisi pemutaran' : 'Seek position'}
            className="w-full accent-[#DB2777] dark:accent-[#F472B6] cursor-pointer"
          />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void togglePlay()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? (isId ? 'Jeda' : 'Pause') : isId ? 'Putar' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="p-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#DB2777]"
                aria-label={isId ? 'Bisukan suara' : 'Toggle mute'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={cycleRate}
                className="px-2.5 py-1.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] font-mono text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]"
              >
                {playbackRate}x
              </button>
            </div>

            <span className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {MediaFormatSupport.formatDuration(currentTimeSec * 1000)} /{' '}
              {MediaFormatSupport.formatDuration(durationSec * 1000)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
