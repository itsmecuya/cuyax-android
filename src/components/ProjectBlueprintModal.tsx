import { X } from 'lucide-react';
import { ANDROID_PROJECT_FILES, KOTLIN_CONTRACT_SNIPPET } from '../core/androidProjectManifest';

interface ProjectBlueprintModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProjectBlueprintModal({ open, onClose }: ProjectBlueprintModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blueprint-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div>
            <p className="font-mono text-xs font-semibold text-pink-600 dark:text-pink-400">
              com.cuyax.app · Phase 0 / TASK-001
            </p>
            <h2
              id="blueprint-modal-title"
              className="font-display text-lg font-bold text-zinc-950 dark:text-white"
            >
              Android Project &amp; Scraper Architecture
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-6">
          <section className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Modular Kotlin Scraper Contract
            </h3>
            <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100 dark:border-zinc-800">
              <code>{KOTLIN_CONTRACT_SNIPPET}</code>
            </pre>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Generated Repository Artifacts ({ANDROID_PROJECT_FILES.length} key entries)
            </h3>
            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {ANDROID_PROJECT_FILES.map((item) => (
                <div key={item.path} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {item.path}
                    </span>
                    <span className="text-xs font-medium text-pink-600 dark:text-pink-400">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{item.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
