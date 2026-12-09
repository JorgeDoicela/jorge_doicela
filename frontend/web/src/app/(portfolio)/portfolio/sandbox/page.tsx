'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { PortfolioLoadingScreen } from '../../shared';
import { SandboxTerminal } from '../../features/terminal';

function SandboxStandaloneContent() {
  const searchParams = useSearchParams();
  const rawMode = searchParams.get('mode');
  const targetMode: 'vps' | 'tunnel' = rawMode === 'tunnel' ? 'tunnel' : 'vps';

  return (
    <main className="h-screen w-screen bg-background text-foreground flex flex-col overflow-hidden select-none">
      <SandboxTerminal isFullscreen={true} targetMode={targetMode} />
    </main>
  );
}

function SandboxSuspenseFallback() {
  const t = useTranslations('Loading');

  return (
    <PortfolioLoadingScreen
      variant="route"
      progressMode="indeterminate"
      label={t('label')}
      title={t('sandboxTitle')}
      subtitle={t('sandboxSubtitle')}
      ariaLabel={t('sandboxAriaLabel')}
    />
  );
}

export default function SandboxStandalonePage() {
  return (
    <Suspense fallback={<SandboxSuspenseFallback />}>
      <SandboxStandaloneContent />
    </Suspense>
  );
}
