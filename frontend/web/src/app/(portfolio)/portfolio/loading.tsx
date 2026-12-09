import React from 'react';
import { getTranslations } from 'next-intl/server';
import { PortfolioLoadingScreen } from '../shared';

/**
 * Boundary Suspense nativo de Next.js App Router para las rutas del portafolio.
 * Reutiliza la primitiva `PortfolioLoadingScreen` (variant="route") sin imagen pesada.
 */
export default async function PortfolioLoading() {
  const t = await getTranslations('Loading');

  return (
    <PortfolioLoadingScreen
      variant="route"
      progressMode="indeterminate"
      label={t('label')}
      title={t('routeTitle')}
      ariaLabel={t('routeAriaLabel')}
    />
  );
}
