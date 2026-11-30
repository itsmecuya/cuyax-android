import { useMemo, useState } from 'react';
import { Cpu, Globe, WifiOff, Wrench, X } from 'lucide-react';
import { BUILT_IN_TOOLS } from '../../data/catalog';
import { useCuyax } from '../../state/CuyaxContext';
import { MediaToolItem, ToolCategory } from '../../types/cuyax';

type CategoryFilter = 'ALL' | ToolCategory;

export function ToolsScreen() {
  const { preferences } = useCuyax();
  const isId = preferences.language === 'id';

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [selectedTool, setSelectedTool] = useState<MediaToolItem | null>(null);

  const categories: { id: CategoryFilter; labelEn: string; labelId: string }[] = [
    { id: 'ALL', labelEn: 'All Tools', labelId: 'Semua Alat' },
    { id: 'VIDEO_AUDIO', labelEn: 'Video & Audio', labelId: 'Video & Audio' },
    { id: 'IMAGE_DOCUMENT', labelEn: 'Images & Docs', labelId: 'Gambar & Dokumen' },
    { id: 'DISCOVERY_LINKS', labelEn: 'Discovery & Links', labelId: 'Penemuan & Tautan' },
  ];

  const filteredTools = useMemo(() => {
    if (selectedCategory === 'ALL') return BUILT_IN_TOOLS;
    return BUILT_IN_TOOLS.filter((tool) => tool.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
          {isId ? 'Utilitas & Alat Media' : 'Media Tools & Utilities'}
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {isId
            ? 'Katalog 10 alat konversi offline dan inspeksi tautan publik terencana.'
            : 'Catalog of 10 offline conversion utilities and public link discovery engines.'}
        </p>
      </header>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                  : 'border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]'
              }`}
            >
              {isId ? cat.labelId : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredTools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => setSelectedTool(tool)}
            className="text-left rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] hover:border-[#DB2777] dark:hover:border-[#F472B6] p-4 transition-colors space-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FCE7F3]/70 dark:bg-[#500724]/70 flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-[#09090B] dark:text-[#FAFAFA] truncate">
                    {isId ? tool.titleId : tool.titleEn}
                  </h2>
                  <p className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                    {tool.plannedPhase}
                    {' · '}
                    {tool.offlineCapable
                      ? isId
                        ? 'Offline lokal'
                        : 'Offline local'
                      : isId
                        ? 'Butuh jaringan'
                        : 'Network required'}
                  </p>
                </div>
              </div>

              {tool.offlineCapable ? (
                <WifiOff className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
              ) : (
                <Globe className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6] shrink-0 mt-1" />
              )}
            </div>

            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {isId ? tool.descriptionId : tool.descriptionEn}
            </p>
          </button>
        ))}
      </div>

      {/* Engine Specification Modal */}
      {selectedTool && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272A] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FCE7F3] dark:bg-[#500724] flex items-center justify-center shrink-0">
                  <Cpu className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA]">
                    {isId ? selectedTool.titleId : selectedTool.titleEn}
                  </h3>
                  <p className="font-mono text-xs text-[#DB2777] dark:text-[#F472B6]">
                    {selectedTool.plannedPhase}
                    {' · '}
                    {selectedTool.offlineCapable
                      ? isId
                        ? 'Offline Penuh'
                        : '100% Offline'
                      : isId
                        ? 'Endpoint Publik'
                        : 'Public Network'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                className="p-1.5 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                aria-label={isId ? 'Tutup dialog' : 'Close dialog'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
              {isId ? selectedTool.descriptionId : selectedTool.descriptionEn}
            </p>

            <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] p-3.5 space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
                {isId ? 'Spesifikasi Engine Web/Natif' : 'Web / Native Engine Specification'}
              </p>
              <p className="text-xs text-[#09090B] dark:text-[#FAFAFA] leading-relaxed">
                {isId ? selectedTool.enginePlanId : selectedTool.enginePlanEn}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                className="px-4 py-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold"
              >
                {isId ? 'Tutup' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
