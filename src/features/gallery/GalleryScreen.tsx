import { useMemo, useRef, useState } from "react";
import {
  Eye,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Music,
  Play,
  Search,
  Trash2,
  X
} from "lucide-react";
import { MediaFormatSupport } from "../../core/mediaFormatSupport";
import type {
  GalleryCategory,
  GalleryMediaItem,
  GallerySortOrder
} from "../../core/models";
import { useCuyax } from "../../state/CuyaxContext";
import { MediaPreviewPlayer } from "./MediaPreviewPlayer";

export function GalleryScreen() {
  const {
    preferences,
    galleryItems,
    activeGalleryItemId,
    setActiveGalleryItemId,
    addGalleryItems,
    removeGalleryItem
  } = useCuyax();

  const isId = preferences.language === "id";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<GalleryCategory>("AUDIO");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<GallerySortOrder>("NEWEST");
  const [imagePreviewItem, setImagePreviewItem] = useState<GalleryMediaItem | null>(null);

  const activePlayerItem = useMemo(
    () => galleryItems.find((item) => item.id === activeGalleryItemId) ?? null,
    [galleryItems, activeGalleryItemId]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<GalleryCategory, number> = {
      VIDEO: 0,
      IMAGES: 0,
      AUDIO: 0,
      DOCUMENTS: 0
    };
    for (const item of galleryItems) {
      counts[item.category] += 1;
    }
    return counts;
  }, [galleryItems]);

  const visibleItems = useMemo(
    () =>
      MediaFormatSupport.filterAndSort(
        galleryItems,
        category,
        searchQuery,
        sortOrder
      ),
    [galleryItems, category, searchQuery, sortOrder]
  );

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const added: GalleryMediaItem[] = [];
    let firstCategory: GalleryCategory | null = null;

    for (const file of files) {
      const kind = MediaFormatSupport.detectKind(file.name, file.type);
      const cat = MediaFormatSupport.categoryForKind(kind) ?? "DOCUMENTS";
      if (!firstCategory) firstCategory = cat;
      const objectUrl = URL.createObjectURL(file);
      added.push({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: file.name,
        uriString: objectUrl,
        mimeType: file.type || "application/octet-stream",
        mediaKind: kind === "UNSUPPORTED" ? "DOCUMENT" : kind,
        category: cat,
        sourceLabel: isId ? "Berkas Lokal" : "Local File",
        sizeBytes: file.size,
        sizeLabel: MediaFormatSupport.formatFileSize(file.size),
        addedAtMs: Date.now(),
        isSample: false
      });
    }

    addGalleryItems(added);
    if (firstCategory) setCategory(firstCategory);
    const firstPlayable = added.find(
      (i) => i.mediaKind === "VIDEO" || i.mediaKind === "AUDIO"
    );
    if (firstPlayable) {
      setActiveGalleryItemId(firstPlayable.id);
    }
  };

  const handleOpenItem = (item: GalleryMediaItem) => {
    if (item.mediaKind === "VIDEO" || item.mediaKind === "AUDIO") {
      setActiveGalleryItemId(item.id);
      return;
    }
    if (item.mediaKind === "IMAGE") {
      setImagePreviewItem(item);
      return;
    }
    const a = document.createElement("a");
    a.href = item.uriString;
    a.download = item.title;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const categories: { key: GalleryCategory; labelEn: string; labelId: string }[] = [
    { key: "VIDEO", labelEn: "Video", labelId: "Video" },
    { key: "IMAGES", labelEn: "Images", labelId: "Gambar" },
    { key: "AUDIO", labelEn: "Audio", labelId: "Audio" },
    { key: "DOCUMENTS", labelEn: "Documents", labelId: "Dokumen" }
  ];

  const categoryIcon = (cat: GalleryCategory) => {
    switch (cat) {
      case "VIDEO":
        return <Film className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
      case "IMAGES":
        return <ImageIcon className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
      case "AUDIO":
        return <Music className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
      case "DOCUMENTS":
        return <FileText className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            {isId ? "Galeri & Pemutar" : "Gallery & Player"}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {isId
              ? "Putar media yang diunduh atau buka berkas lokal langsung di peramban."
              : "Preview cached downloads or open local video, audio, image, and document files."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-4 py-2.5 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <FolderOpen className="h-4 w-4" />
          <span>{isId ? "Buka Media" : "Open Media"}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,audio/*,image/*,.pdf,.json,.txt,.csv,.md"
          className="hidden"
          onChange={handleFilesSelected}
        />
      </div>

      {/* Embedded Player */}
      {activePlayerItem && (
        <MediaPreviewPlayer
          item={activePlayerItem}
          isIndonesian={isId}
          onClose={() => setActiveGalleryItemId(null)}
        />
      )}

      {/* Category Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1 overflow-x-auto">
        {categories.map((cat) => {
          const active = category === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "border-[#DB2777] dark:border-[#F472B6] text-[#DB2777] dark:text-[#F472B6]"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              <span>{isId ? cat.labelId : cat.labelEn}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({categoryCounts[cat.key]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Sort Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isId ? "Cari nama berkas atau sumber..." : "Search file name or source..."
            }
            className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] pl-10 pr-9 py-2 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as GallerySortOrder)}
          aria-label={isId ? "Urutkan" : "Sort order"}
          className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
        >
          <option value="NEWEST">{isId ? "Terbaru" : "Newest"}</option>
          <option value="NAME">{isId ? "Nama (A–Z)" : "Name (A–Z)"}</option>
          <option value="SIZE">{isId ? "Ukuran" : "Size"}</option>
        </select>
      </div>

      {/* Media List */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B]/60 p-8 text-center space-y-2">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            {isId ? "Belum ada media di kategori ini" : "No media in this category"}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            {isId
              ? "Unduh media HTTP/HTTPS langsung dari Beranda atau pilih 'Buka Media' untuk memuat berkas dari perangkat Anda."
              : "Download direct HTTP/HTTPS media from Home or click Open Media to load local files."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const isPlayable =
              item.mediaKind === "VIDEO" || item.mediaKind === "AUDIO";
            const isPlayingThis = activeGalleryItemId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-wrap items-center gap-3 transition-colors ${
                  isPlayingThis
                    ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3]/30 dark:bg-[#500724]/30"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114]"
                }`}
              >
                {item.mediaKind === "IMAGE" ? (
                  <img
                    src={item.uriString}
                    alt={item.title}
                    className="h-12 w-12 rounded-xl object-cover border border-zinc-200 dark:border-zinc-800 shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-xl bg-[#FCE7F3] dark:bg-[#500724] flex items-center justify-center shrink-0">
                    {categoryIcon(item.category)}
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {item.title}
                    </h3>
                    {item.isSample && (
                      <span className="font-mono text-[10px] font-semibold rounded bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-zinc-600 dark:text-zinc-300 shrink-0">
                        SAMPLE
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {item.sourceLabel} · {item.sizeLabel} ·{" "}
                    <span className="font-mono text-[11px]">{item.mimeType}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    {isPlayable ? (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>{isId ? "Putar" : "Play"}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isId ? "Buka" : "Open"}</span>
                      </>
                    )}
                  </button>

                  {!item.isSample && (
                    <button
                      type="button"
                      onClick={() => removeGalleryItem(item.id)}
                      aria-label={isId ? "Hapus item" : "Remove item"}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-1.5 text-zinc-500 hover:text-[#DC2626] dark:text-zinc-400 dark:hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lightbox for Images */}
      {imagePreviewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setImagePreviewItem(null)}
        >
          <div
            className="max-w-3xl w-full rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                {imagePreviewItem.title}
              </div>
              <button
                type="button"
                onClick={() => setImagePreviewItem(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={imagePreviewItem.uriString}
              alt={imagePreviewItem.title}
              className="max-h-[75vh] w-full rounded-xl object-contain bg-zinc-100 dark:bg-zinc-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
