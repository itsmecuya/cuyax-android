import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Film,
  FolderPlus,
  Image as ImageIcon,
  Music,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import { MediaFormatSupport } from '../../core/mediaFormatSupport';
import { useCuyax } from '../../state/CuyaxContext';
import { GalleryCategory, GalleryMediaItem, GallerySortOrder } from '../../types/cuyax';
import { MediaPreviewPlayer } from './MediaPreviewPlayer';

function categoryFromKind(kind: GalleryMediaItem['mediaKind']): GalleryCategory {
  switch (kind) {
    case 'VIDEO':
      return 'VIDEO';
    case 'AUDIO':
      return 'AUDIO';
    case 'IMAGE':
      return 'IMAGES';
    case 'DOCUMENT':
    default:
      return 'DOCUMENTS';
  }
}

export function GalleryScreen() {
  const {
    preferences,
    galleryItems,
    addGalleryItem,
    removeGalleryItem,
    activeGalleryItem,
    setActiveGalleryItem,
  } = useCuyax();

  const isId = preferences.language === 'id';
  const filePickerRef = useRef<HTMLInputElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>('AUDIO');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<GallerySortOrder>('NEWEST');

  const categories: { id: GalleryCategory; labelEn: string; labelId: string }[] = [
    { id: 'VIDEO', labelEn: 'Video', labelId: 'Video' },
    { id: 'IMAGES', labelEn: 'Images', labelId: 'Gambar' },
    { id: 'AUDIO', labelEn: 'Audio', labelId: 'Audio' },
    { id: 'DOCUMENTS', labelEn: 'Documents', labelId: 'Dokumen' },
  ];

  const categoryCounts = useMemo(() => {
    const map: Record<GalleryCategory, number> = {
      VIDEO: 0,
      IMAGES: 0,
      AUDIO: 0,
      DOCUMENTS: 0,
    };
    for (const item of galleryItems) {
      map[item.category] += 1;
    }
    return map;
  }, [galleryItems]);

  const visibleItems = useMemo(
    () => MediaFormatSupport.filterAndSort(galleryItems, selectedCategory, searchQuery, sortOrder),
    [galleryItems, selectedCategory, searchQuery, sortOrder]
  );

  const handleOpenFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    let firstAdded: GalleryMediaItem | null = null;
    for (const file of files) {
      const detected = MediaFormatSupport.detectKind(file.name, file.type);
      const mediaKind = detected === 'UNSUPPORTED' ? 'DOCUMENT' : detected;
      const category = categoryFromKind(mediaKind);
      const url = URL.createObjectURL(file);
      const item: GalleryMediaItem = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: file.name,
        uriString: url,
        mimeType: file.type || 'application/octet-stream',
        mediaKind,
        category,
        sourceLabel: isId ? 'Berkas lokal browser' : 'Local file picker',
        sizeBytes: file.size,
        sizeLabel: MediaFormatSupport.formatFileSize(file.size),
        addedAtMs: Date.now(),
        isSample: false,
      };
      addGalleryItem(item);
      if (!firstAdded) firstAdded = item;
    }

    if (firstAdded) {
      setSelectedCategory(firstAdded.category);
      setActiveGalleryItem(firstAdded);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Galeri Media Lokal' : 'Local Media Gallery'}
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Putar unduhan lokal, berkas perangkat, atau pratinjau nada WAV 440Hz bawaan.'
              : 'Preview completed local downloads, picked files, or the built-in offline 440Hz WAV sample.'}
          </p>
        </div>

        <div>
          <input
            ref={filePickerRef}
            type="file"
            multiple
            accept="video/*,audio/*,image/*,.pdf,.txt,.json,.csv,.md"
            onChange={handleOpenFiles}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => filePickerRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] dark:bg-[#F472B6] dark:hover:bg-[#EC4899] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            <span>{isId ? 'Buka Media Lokal' : 'Open Media'}</span>
          </button>
        </div>
      </div>

      {activeGalleryItem && (
        <MediaPreviewPlayer
          item={activeGalleryItem}
          language={preferences.language}
          onClose={() => setActiveGalleryItem(null)}
        />
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E4E7] dark:border-[#27272A] pb-2">
        {categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
              }`}
            >
              <span>{isId ? cat.labelId : cat.labelEn}</span>
              <span className="font-mono tabular-nums opacity-85">{categoryCounts[cat.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#52525B] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isId ? 'Cari berkas galeri...' : 'Search media items...'}
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-sm text-[#09090B] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#DB2777]"
          />
        </div>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as GallerySortOrder)}
          aria-label={isId ? 'Urutkan media' : 'Sort media'}
          className="h-10 px-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#DB2777]"
        >
          <option value="NEWEST">{isId ? 'Terbaru' : 'Newest'}</option>
          <option value="NAME">{isId ? 'Nama (A-Z)' : 'Name (A-Z)'}</option>
          <option value="SIZE">{isId ? 'Ukuran Terbesar' : 'Size (Largest)'}</option>
        </select>
      </div>

      {/* Media List */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Belum ada berkas di kategori ini.' : 'No files in this category yet.'}
          </p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Gunakan "Buka Media Lokal", unduh media dari Beranda, atau cek tab Audio untuk sampel WAV 440Hz bawaan.'
              : 'Use "Open Media", complete a download from Home, or check the Audio tab for the built-in 440Hz WAV sample.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114]">
          {visibleItems.map((item) => {
            const Icon =
              item.mediaKind === 'VIDEO'
                ? Film
                : item.mediaKind === 'AUDIO'
                  ? Music
                  : item.mediaKind === 'IMAGE'
                    ? ImageIcon
                    : FileText;
            const isPlayingThis = activeGalleryItem?.id === item.id;

            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                  isPlayingThis ? 'bg-[#FCE7F3]/35 dark:bg-[#500724]/35' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA] truncate">
                      {item.title}
                    </p>
                    <p className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA] truncate">
                      {item.sourceLabel} · {item.sizeLabel} · {item.mimeType}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveGalleryItem(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isId ? 'Pratinjau' : 'Preview'}</span>
                  </button>

                  {!item.isSample && (
                    <button
                      type="button"
                      onClick={() => removeGalleryItem(item.id)}
                      className="p-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400"
                      aria-label={isId ? 'Hapus dari galeri' : 'Remove from gallery'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
