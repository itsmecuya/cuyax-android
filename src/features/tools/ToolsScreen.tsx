import { useMemo, useState } from "react";
import { Cpu, Film, Image as ImageIcon, Link2, Wifi, WifiOff, X } from "lucide-react";
import { BUILT_IN_TOOLS, type MediaToolItem, type ToolCategory } from "../../core/models";
import { useCuyax } from "../../state/CuyaxContext";

type ToolFilter = "ALL" | ToolCategory;

function ToolCategoryIcon({ category }: { category: ToolCategory }) {
  switch (category) {
    case "VIDEO_AUDIO":
      return <Film className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
    case "IMAGE_DOCUMENT":
      return <ImageIcon className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
    case "DISCOVERY_LINKS":
      return <Link2 className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />;
  }
}

export function ToolsScreen() {
  const { preferences } = useCuyax();
  const isId = preferences.language === "id";

  const [filter, setFilter] = useState<ToolFilter>("ALL");
  const [selectedTool, setSelectedTool] = useState<MediaToolItem | null>(null);

  const filteredTools = useMemo(() => {
    if (filter === "ALL") return BUILT_IN_TOOLS;
    return BUILT_IN_TOOLS.filter((tool) => tool.category === filter);
  }, [filter]);

  const filters: { key: ToolFilter; labelEn: string; labelId: string }[] = [
    { key: "ALL", labelEn: "All Tools", labelId: "Semua Alat" },
    { key: "VIDEO_AUDIO", labelEn: "Video & Audio", labelId: "Video & Audio" },
    { key: "IMAGE_DOCUMENT", labelEn: "Images & Docs", labelId: "Gambar & Dokumen" },
    { key: "DISCOVERY_LINKS", labelEn: "Discovery & Links", labelId: "Deteksi & Tautan" }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {isId ? "Alat Media" : "Media Tools"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {isId
            ? "10 utilitas pemrosesan media lokal dan penemuan tautan yang dijadwalkan untuk Fase 6 tanpa ketergantungan AI atau login paksa."
            : "10 local media utilities and discovery inspectors scheduled for Phase 6 with honest offline vs. network boundaries."}
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1 overflow-x-auto">
        {filters.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "border-[#DB2777] dark:border-[#F472B6] text-[#DB2777] dark:text-[#F472B6]"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              {isId ? item.labelId : item.labelEn}
            </button>
          );
        })}
      </div>

      {/* Tool Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredTools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => setSelectedTool(tool)}
            className="text-left rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 hover:border-[#DB2777]/50 dark:hover:border-[#F472B6]/50 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-[#FCE7F3] dark:bg-[#500724] flex items-center justify-center shrink-0">
                    <ToolCategoryIcon category={tool.category} />
                  </div>
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                    {isId ? tool.titleId : tool.titleEn}
                  </h2>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#DB2777] dark:text-[#F472B6] shrink-0">
                  {tool.plannedPhase}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {isId ? tool.descriptionId : tool.descriptionEn}
              </p>
            </div>

            <div className="pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {tool.offlineCapable ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                    <span>{isId ? "Siap Offline" : "Offline Capable"}</span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-[#0369A1] dark:text-[#38BDF8]" />
                    <span>{isId ? "Butuh Jaringan" : "Network Required"}</span>
                  </>
                )}
              </span>

              <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                {isId ? "Lihat spesifikasi →" : "Inspect spec →"}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Tool Detail Dialog */}
      {selectedTool && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tool-dialog-title"
          onClick={() => setSelectedTool(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-mono text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
                  {selectedTool.plannedPhase} ·{" "}
                  {selectedTool.offlineCapable
                    ? isId
                      ? "PEMROSESAN OFFLINE"
                      : "OFFLINE PROCESSING"
                    : isId
                      ? "INSPEKSI JARINGAN"
                      : "NETWORK INSPECTION"}
                </div>
                <h2
                  id="tool-dialog-title"
                  className="text-lg font-bold text-zinc-950 dark:text-zinc-50"
                >
                  {isId ? selectedTool.titleId : selectedTool.titleEn}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                aria-label={isId ? "Tutup" : "Close"}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {isId ? selectedTool.descriptionId : selectedTool.descriptionEn}
            </p>

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3.5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                <Cpu className="h-3.5 w-3.5 text-[#DB2777] dark:text-[#F472B6]" />
                <span>{isId ? "Rencana Mesin Lokal" : "Planned Native Engine"}</span>
              </div>
              <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isId ? selectedTool.enginePlanId : selectedTool.enginePlanEn}
              </p>
            </div>

            <div className="rounded-xl border border-[#B45309]/30 dark:border-[#FBBF24]/30 bg-[#FEF3C7]/60 dark:bg-[#451A03]/50 px-3.5 py-2.5 text-xs text-[#92400E] dark:text-[#FDE68A]">
              {isId
                ? "Spesifikasi Fase 0: Utilitas ini masih dalam tahap cetak biru dan belum mengeksekusi pemrosesan media aktif."
                : "Phase 0 specification: This utility is documented in the modular roadmap and is not active for execution yet."}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                className="rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950"
              >
                {isId ? "Tutup" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
