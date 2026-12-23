'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CompanionLabLink } from '../../../shared/lib/companionRepo';

export interface CompanionLabSidebarCardProps {
  lab: CompanionLabLink;
  className?: string;
}

export function CompanionLabSidebarCard({
  lab,
  className = '',
}: CompanionLabSidebarCardProps) {
  const t = useTranslations('CompanionLab');
  const cardTitle = lab.title || t('title');

  return (
    <section
      aria-label={cardTitle}
      className={`p-6 rounded-3xl glass-convex-panel border border-black/5 dark:border-white/5 space-y-3.5 shadow-xl select-none ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-mono font-bold tracking-wider text-slate-800 dark:text-zinc-200">
          {cardTitle}
        </h5>
        <a
          href={lab.labUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 transition-colors shrink-0 focus:outline-none focus-visible:underline"
        >
          <span>{lab.ctaLabel || t('openLab')}</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      <p className="text-xs text-slate-600 dark:text-zinc-400 font-normal dark:font-light leading-relaxed">
        {lab.summary || t('description')}
      </p>

      {lab.vmGuideUrl && (
        <div className="pt-0.5">
          <a
            href={lab.vmGuideUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus:outline-none focus-visible:underline"
          >
            <span>{lab.vmGuideLabel || t('vmGuide')}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
