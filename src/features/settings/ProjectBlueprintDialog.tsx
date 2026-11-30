import { Layers, Shield, X } from "lucide-react";

interface ProjectBlueprintDialogProps {
  isIndonesian: boolean;
  onClose: () => void;
}

export function ProjectBlueprintDialog({
  isIndonesian,
  onClose
}: ProjectBlueprintDialogProps) {
  const modules = [
    {
      name: "core/models & core/storage",
      roleEn: "App models, preferences persistence, JSON history codec, and IndexedDB blob cache.",
      roleId: "Model aplikasi, persistensi preferensi, codec riwayat JSON, dan cache blob IndexedDB."
    },
    {
      name: "core/urlDetector & core/tiktokUrlParser",
      roleEn: "Strict HTTP/HTTPS URL validation, 16-platform detection, and direct media path classification.",
      roleId: "Validasi URL HTTP/HTTPS ketat, deteksi 16 platform, dan klasifikasi jalur media langsung."
    },
    {
      name: "core/downloadPowerPolicy",
      roleEn: "Battery Saver restriction rules, High-Priority queue ordering, and Content-Disposition metadata parser.",
      roleId: "Aturan pembatasan Hemat Baterai, urutan antrean Prioritas Tinggi, dan parser metadata berkas."
    },
    {
      name: "server.ts (/api/probe, /api/extract/tiktok, /api/proxy-download)",
      roleEn: "SSRF-guarded Express endpoints for metadata probing, public TikTok HTML/oEmbed parsing, and streaming proxy.",
      roleId: "Endpoint Express berpelindung SSRF untuk probe metadata, ekstraksi TikTok publik, dan proxy streaming."
    }
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blueprint-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4 shadow-xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="font-mono text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
              CUYAX · ARCHITECTURE & GOVERNANCE
            </div>
            <h2
              id="blueprint-dialog-title"
              className="text-lg font-bold text-zinc-950 dark:text-zinc-50"
            >
              {isIndonesian
                ? "Cetak Biru Proyek & Kontrak Scraper"
                : "Project Blueprint & Scraper Contract"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isIndonesian ? "Tutup" : "Close"}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {modules.map((mod) => (
            <div
              key={mod.name}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3.5 space-y-1"
            >
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
                <Layers className="h-3.5 w-3.5" />
                <span>{mod.name}</span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isIndonesian ? mod.roleId : mod.roleEn}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] p-3.5 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Shield className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
            <span>
              {isIndonesian ? "Kebijakan Kepatuhan & Kejujuran" : "Compliance & Honesty Policy"}
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {isIndonesian
              ? "CUYAX tidak melewati DRM, tidak mencuri cookie sesi pengguna, dan selalu melaporkan kegagalan ekstraksi atau platform yang belum diimplementasikan secara transparan."
              : "CUYAX never bypasses DRM or private login walls, enforces SSRF protections on all server-side HTTP probes, and reports experimental or unimplemented extractors transparently."}
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950"
          >
            {isIndonesian ? "Tutup" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
