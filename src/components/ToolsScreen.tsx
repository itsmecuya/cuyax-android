import { useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { BUILT_IN_TOOLS } from '../core/toolsCatalog';
import type { CuyaxCopy } from '../core/i18n';
import type { AppLanguage, MediaToolItem, ToolCategory } from '../types/cuyax';

interface ToolsScreenProps {
  copy: CuyaxCopy;
  language: AppLanguage;
}

const CATEGORIES: ToolCategory[] = ['all', 'video_audio', 'image_document', 'discovery_links'];

export function ToolsScreen({ copy, language }: ToolsScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory>('all');
  const [selectedTool, setSelectedTool] = useState<MediaToolItem | null>(null);

  const visibleTools =
    selectedCategory === 'all'
      ? BUILT_IN_TOOLS
      : BUILT_IN_TOOLS.filter((tool) => tool.category === selectedCategory);

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
          {copy.tools.title}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{copy.tools.subtitle}</p>
      </header>

      <div
        role="tablist"
        aria-label={copy.tools.title}
        className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900"
      >
        {CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                isSelected
                  ? 'bg-white text-pink-600 shadow-xs dark:bg-zinc-800 dark:text-pink-400'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {copy.tools.categories[category]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visibleTools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            onClick={() => setSelectedTool(tool)}
            className="group flex min-h-[108px] flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 text-left transition-colors hover:border-pink-400 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-pink-500 focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            <div className="flex w-full items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950 group-hover:text-pink-600 dark:text-white dark:group-hover:text-pink-400">
                  {language === 'id' ? tool.titleId : tool.titleEn}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {language === 'id' ? tool.descriptionId : tool.descriptionEn}
                </p>
              </div>
              <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-pink-600 dark:group-hover:text-pink-400" />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="font-medium text-pink-600 dark:text-pink-400">
                {tool.plannedPhase}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {tool.offlineCapable ? copy.tools.offlineLabel : copy.tools.onlineLabel}
              </span>
            </div>
          </button>
        ))}
      </div>

      {selectedTool && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tool-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold text-pink-600 dark:text-pink-400">
                  {selectedTool.plannedPhase}
                </p>
                <h2
                  id="tool-detail-title"
                  className="font-display mt-1 text-xl font-bold text-zinc-950 dark:text-white"
                >
                  {language === 'id' ? selectedTool.titleId : selectedTool.titleEn}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                aria-label={copy.tools.close}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {language === 'id' ? selectedTool.descriptionId : selectedTool.descriptionEn}
            </p>

            <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                {copy.tools.plannedEngineLabel}
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {language === 'id' ? selectedTool.enginePlanId : selectedTool.enginePlanEn}
              </p>
            </div>

            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              {copy.tools.notImplementedNotice}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTool(null)}
                className="min-h-[44px] rounded-xl bg-pink-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-700 dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                {copy.tools.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
