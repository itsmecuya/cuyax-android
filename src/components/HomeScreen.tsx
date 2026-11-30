import React, { useState } from 'react';
import { ClipboardPaste, Search, X } from 'lucide-react';
import { TARGET_PLATFORMS } from '../core/platforms';
import { inspectUrl } from '../core/urlDetector';
import type { CuyaxCopy } from '../core/i18n';
import type { AppLanguage, UrlInspectionResult } from '../types/cuyax';

interface HomeScreenProps {
  copy: CuyaxCopy;
  language: AppLanguage;
  onLogAttempt?: (inspection: UrlInspectionResult) => void;
}

export function HomeScreen({ copy, language, onLogAttempt }: HomeScreenProps) {
  const [urlInput, setUrlInput] = useState('');
  const [inspection, setInspection] = useState<UrlInspectionResult | null>(null);
  const [clipboardMessage, setClipboardMessage] = useState<string | null>(null);
  const [loggedFeedback, setLoggedFeedback] = useState(false);

  const handleInspect = (event: React.FormEvent) => {
    event.preventDefault();
    setClipboardMessage(null);
    setLoggedFeedback(false);
    setInspection(inspectUrl(urlInput));
  };

  const handlePaste = async () => {
    setClipboardMessage(null);
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      setClipboardMessage(copy.home.clipboardUnavailable);
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrlInput(text.trim());
        setInspection(inspectUrl(text));
      } else {
        setClipboardMessage(copy.home.clipboardUnavailable);
      }
    } catch {
      setClipboardMessage(copy.home.clipboardUnavailable);
    }
  };

  const handleClear = () => {
    setUrlInput('');
    setInspection(null);
    setClipboardMessage(null);
    setLoggedFeedback(false);
  };

  const validationText =
    inspection && !inspection.isValid
      ? inspection.errorKey === 'empty'
        ? copy.home.validationEmpty
        : inspection.errorKey === 'unsupported_scheme'
          ? copy.home.validationScheme
          : copy.home.validationInvalid
      : null;

  return (
    <div className="space-y-10">
      {/* Hero Intake Section */}
      <section aria-labelledby="home-hero-heading" className="space-y-5">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold tracking-wider text-pink-600 dark:text-pink-400">
            {copy.home.tagline}
          </p>
          <h1
            id="home-hero-heading"
            className="font-display max-w-2xl text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            {copy.home.heroTitle}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
            {copy.home.heroSubtitle}
          </p>
        </div>

        <form
          onSubmit={handleInspect}
          className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-900/60"
        >
          <label
            htmlFor="cuyax-url-input"
            className="mb-2 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
          >
            {copy.home.urlLabel}
          </label>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <input
                id="cuyax-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder={copy.home.urlPlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-zinc-300 bg-white pr-11 pl-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-pink-600 focus:outline-none focus:ring-2 focus:ring-pink-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-pink-400 dark:focus:ring-pink-400/20"
              />
              {urlInput.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={copy.home.clear}
                  className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-pink-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <ClipboardPaste className="h-4 w-4 shrink-0" />
                <span>{copy.home.paste}</span>
              </button>

              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pink-700 whitespace-nowrap shrink-0 dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span>{copy.home.analyze}</span>
              </button>
            </div>
          </div>

          {clipboardMessage && (
            <p role="status" className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
              {clipboardMessage}
            </p>
          )}

          {validationText && (
            <p
              role="alert"
              data-testid="url-validation-error"
              className="mt-3 text-sm font-medium text-red-600 dark:text-red-400"
            >
              {validationText}
            </p>
          )}

          {inspection && inspection.isValid && (
            <div
              data-testid="url-inspection-result"
              className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {copy.home.inspectionTitle}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {copy.home.detectedPlatform}:{' '}
                  <strong className="font-semibold text-pink-600 dark:text-pink-400">
                    {inspection.platformName}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {copy.home.detectedHost}: {inspection.host}
                </span>
              </div>
              <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                {copy.home.contractStatusLabel}:{' '}
                {inspection.isDirectMedia
                  ? copy.home.contractPendingDirect
                  : `${copy.home.contractPendingPlatform} ${inspection.plannedPhase}.`}
              </p>
              {onLogAttempt && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onLogAttempt(inspection);
                      setLoggedFeedback(true);
                    }}
                    className="min-h-[40px] rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
                  >
                    {copy.home.logAttempt}
                  </button>
                  {loggedFeedback && (
                    <span className="text-xs font-medium text-pink-600 dark:text-pink-400">
                      {copy.home.attemptLogged}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </form>
      </section>

      {/* Recently Downloaded Empty State */}
      <section aria-labelledby="recent-downloads-heading" className="space-y-3">
        <h2
          id="recent-downloads-heading"
          className="font-display text-lg font-semibold text-zinc-950 dark:text-white"
        >
          {copy.home.recentTitle}
        </h2>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {copy.home.recentEmptyTitle}
          </p>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {copy.home.recentEmptyBody}
          </p>
        </div>
      </section>

      {/* 16 Target Platforms Roadmap */}
      <section aria-labelledby="platform-roadmap-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="platform-roadmap-heading"
            className="font-display text-lg font-semibold text-zinc-950 dark:text-white"
          >
            {copy.home.platformsTitle}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {copy.home.platformsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TARGET_PLATFORMS.map((platform) => {
            const statusText =
              platform.status === 'scraper_ready'
                ? copy.home.statusReady
                : platform.status === 'research_required'
                  ? copy.home.statusResearch
                  : copy.home.statusPlanned;

            return (
              <div
                key={platform.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-zinc-950 dark:text-white">
                      {platform.name}
                    </h3>
                    <span className="font-mono text-xs text-zinc-500 whitespace-nowrap dark:text-zinc-400">
                      {platform.plannedPhase}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {language === 'id' ? platform.notesId : platform.notesEn}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-zinc-100 pt-2.5 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                  <span
                    className={
                      platform.status === 'research_required'
                        ? 'font-medium text-amber-700 dark:text-amber-400'
                        : 'font-medium text-pink-600 dark:text-pink-400'
                    }
                  >
                    {statusText}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate font-mono">{platform.hosts[0]}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
