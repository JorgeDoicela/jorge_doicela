'use client';

import React from 'react';
import { ExternalLink, Terminal, Server } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CompanionLabLink } from '../../../shared/lib/companionRepo';

export interface CompanionLabSidebarCardProps {
  lab: CompanionLabLink;
}

export function CompanionLabSidebarCard({ lab }: CompanionLabSidebarCardProps) {
  const t = useTranslations('CompanionLab');

  return (
    <section
      aria-label={t('title')}
      className="p-6 rounded-3xl glass-convex-panel border border-slate-200/80 dark:border-white/5 space-y-4 shadow-xl"
    >
      <div className="flex items-center gap-2.5">
        <Terminal
          className="w-4 h-4 text-slate-700 dark:text-zinc-200 shrink-0"
          aria-hidden="true"
        />
        <h4 className="text-base sm:text-lg font-bold text-[var(--header-title)] tracking-tight">
          {t('title')}
        </h4>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 font-light leading-relaxed">
        {t('description')}
      </p>

      <a
        href={lab.labUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-xs font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
        <span>{t('openLab')}</span>
        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      </a>

      {lab.vmGuideUrl && (
        <div className="pt-0.5 text-[11px] text-slate-600 dark:text-zinc-400">
          <a
            href={lab.vmGuideUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-slate-950 dark:hover:text-white transition-colors duration-200 focus:outline-none focus-visible:underline"
          >
            <Server className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('vmGuide')}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
