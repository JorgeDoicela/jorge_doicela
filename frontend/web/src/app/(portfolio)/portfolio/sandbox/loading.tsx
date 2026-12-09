import React from 'react';
import { getTranslations } from 'next-intl/server';
import { PortfolioLoadingScreen } from '../../shared';

/**
 * Boundary Suspense nativo de Next.js App Router para la vista dedicada /sandbox.
 */
export default async function SandboxLoading() {
  const t = await getTranslations('Loading');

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
