import { useEffect, useMemo, useRef, useState } from 'react';
import { Film, FolderOpen, Music, Play, Search, Trash2 } from 'lucide-react';
import type { CuyaxCopy } from '../core/i18n';
import {
  PLAYABLE_FILE_ACCEPT,
  createOfflineWavBytes,
  detectPlayableMediaKind,
  filterGalleryMediaItems,
  formatFileSize,
} from '../core/mediaPlayer';
import type {
  GalleryCategory,
  GalleryMediaItem,
  GallerySortOrder,
} from '../types/cuyax';
import { MediaPlayer } from './MediaPlayer';

interface GalleryScreenProps {
  copy: CuyaxCopy;
}

const CATEGORIES: GalleryCategory[] = ['video', 'images', 'audio', 'documents'];

export function GalleryScreen({ copy }: GalleryScreenProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('video');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<GallerySortOrder>('newest');
  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const [items, setItems] = useState<GalleryMediaItem[]>(() => {
    const wavBytes = createOfflineWavBytes(2.0, 440);
    const wavBlob = new Blob([wavBytes], { type: 'audio/wav' });
    const wavUrl = URL.createObjectURL(wavBlob);
    objectUrlsRef.current.add(wavUrl);

    return [
      {
        id: 'cuyax-offline-wav-preview',
        title: 'cuyax_preview_tone.wav',
        category: 'audio',
        mediaKind: 'audio',
        sourceLabel: copy.gallery.sampleSource,
        mimeType: 'audio/wav',
        srcUrl: wavUrl,
        sizeBytes: wavBytes.byteLength,
        sizeLabel: formatFileSize(wavBytes.byteLength),
        addedAtMs: 1700000000000,
        isSample: true,
      },
    ];
  });

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const visibleItems = useMemo(
    () => filterGalleryMediaItems(items, activeCategory, searchQuery, sortOrder),
    [items, activeCategory, searchQuery, sortOrder]
  );

  const activeMediaItem = useMemo(
    () => items.find((item) => item.id === activeMediaId) ?? null,
    [items, activeMediaId]
  );

  const handleOpenLocalPicker = () => {
    setFileError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const kind = detectPlayableMediaKind(file.name, file.type);
    if (kind === 'unsupported') {
      setFileError(copy.gallery.unsupportedFile);
      return;
    }

    setFileError(null);
    const objectUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(objectUrl);

    const newItem: GalleryMediaItem = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: file.name,
      category: kind === 'video' ? 'video' : 'audio',
      mediaKind: kind,
      sourceLabel: copy.gallery.localSource,
      mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'audio/mpeg'),
      srcUrl: objectUrl,
      sizeBytes: file.size,
      sizeLabel: formatFileSize(file.size),
      addedAtMs: Date.now(),
    };

    setItems((prev) => [newItem, ...prev]);
    setActiveCategory(newItem.category);
    setActiveMediaId(newItem.id);
  };

  const handleRemoveItem = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (target && objectUrlsRef.current.has(target.srcUrl)) {
      URL.revokeObjectURL(target.srcUrl);
      objectUrlsRef.current.delete(target.srcUrl);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (activeMediaId === id) {
      setActiveMediaId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
            {copy.gallery.title}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{copy.gallery.subtitle}</p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            data-testid="gallery-file-input"
            type="file"
            accept={PLAYABLE_FILE_ACCEPT}
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            data-testid="gallery-open-local"
            onClick={handleOpenLocalPicker}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-pink-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400"
          >
            <FolderOpen className="h-4 w-4" />
            <span>{copy.gallery.openLocalMedia}</span>
          </button>
        </div>
      </header>

      {fileError && (
        <div
          role="alert"
          data-testid="gallery-file-error"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {fileError}
        </div>
      )}

      {activeMediaItem && (
        <MediaPlayer
          item={activeMediaItem}
          copy={copy.gallery}
          onClose={() => setActiveMediaId(null)}
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label={copy.gallery.title}
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {CATEGORIES.map((category) => {
            const isSelected = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(category)}
                className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                  isSelected
                    ? 'bg-white text-pink-600 shadow-xs dark:bg-zinc-800 dark:text-pink-400'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {copy.gallery.tabs[category]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              aria-label={copy.gallery.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.gallery.searchPlaceholder}
              className="min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white pr-3 pl-9 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-pink-400"
            />
          </div>

          <select
            aria-label={copy.gallery.sortLabel}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as GallerySortOrder)}
            className="min-h-[42px] rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-pink-400"
          >
            <option value="newest">{copy.gallery.sortNewest}</option>
            <option value="name">{copy.gallery.sortName}</option>
            <option value="size">{copy.gallery.sortSize}</option>
          </select>
        </div>
      </div>

      <div role="tabpanel" data-testid={`gallery-panel-${activeCategory}`}>
        {visibleItems.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{copy.gallery.previewHint}</p>
            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
              {visibleItems.map((item) => {
                const isActive = activeMediaId === item.id;
                return (
                  <li
                    key={item.id}
                    data-testid={`gallery-item-${item.id}`}
                    className={`flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                      isActive ? 'bg-pink-50/60 dark:bg-pink-950/20' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-pink-600 dark:bg-zinc-800 dark:text-pink-400">
                        {item.mediaKind === 'video' ? (
                          <Film className="h-5 w-5" />
                        ) : (
                          <Music className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-semibold text-zinc-950 dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>
                            {item.isSample ? copy.gallery.sampleSource : item.sourceLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.sizeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.mimeType}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-testid={`gallery-preview-${item.id}`}
                        onClick={() => setActiveMediaId(item.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{copy.gallery.previewBtn}</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`gallery-remove-${item.id}`}
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`${copy.gallery.removeItem} ${item.title}`}
                        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-pink-600 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-8 dark:border-zinc-800 dark:bg-zinc-900/50">
            <p className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {copy.gallery.emptyTitle}
            </p>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {copy.gallery.emptyBody}
            </p>
            {searchQuery.trim() && (
              <p className="mt-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                Filter: {searchQuery.trim()} · {sortOrder}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
