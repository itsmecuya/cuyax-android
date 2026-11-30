import { Code2, X } from 'lucide-react';
import { ARCHITECTURE_MODULES } from '../../data/catalog';
import { AppLanguage } from '../../types/cuyax';

interface ProjectBlueprintDialogProps {
  language: AppLanguage;
  onClose: () => void;
}

const CONTRACT_SNIPPET = `export interface PlatformScraper {
  descriptor: ScraperDescriptor;
  canHandle(url: string): boolean;
  extract(url: string): Promise<ExtractionResult>;
}`;

export function ProjectBlueprintDialog({ language, onClose }: ProjectBlueprintDialogProps) {
  const isId = language === 'id';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272A]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-5 h-5 text-[#DB2777] dark:text-[#F472B6]" />
            <h2 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Arsitektur & Tata Kelola CUYAX' : 'CUYAX Project Blueprint & Governance'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
            aria-label={isId ? 'Tutup' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#DB2777] dark:text-[#F472B6]">
              {isId ? 'Kontrak PlatformScraper' : 'PlatformScraper Contract'}
            </p>
            <pre className="p-3.5 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] font-mono text-xs text-[#09090B] dark:text-[#FAFAFA] overflow-x-auto">
              {CONTRACT_SNIPPET}
            </pre>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
              {isId ? 'Modul Inti Proyek' : 'Core Architecture Modules'}
            </p>
            <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] rounded-xl border border-[#E4E4E7] dark:border-[#27272A]">
              {ARCHITECTURE_MODULES.map((mod) => (
                <div key={mod.path} className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                      {mod.path}
                    </span>
                    <span className="font-mono text-[11px] text-[#DB2777] dark:text-[#F472B6]">
                      {mod.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
                    {isId ? mod.summaryId : mod.summaryEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#E4E4E7] dark:border-[#27272A] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold"
          >
            {isId ? 'Tutup' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
