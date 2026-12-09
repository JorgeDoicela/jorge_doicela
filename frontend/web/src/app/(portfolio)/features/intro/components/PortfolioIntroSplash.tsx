'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { PortfolioLoadingScreen } from '../../../shared';
import { usePortfolioIntro } from '../hooks/usePortfolioIntro';

/**
 * PortfolioIntroSplash
 * Orquestador de la pantalla de bienvenida inicial del portafolio.
 * Delega el renderizado visual a la primitiva reutilizable `PortfolioLoadingScreen` (shared/ui)
 * y coordina su visibilidad en 0 ms mediante el atributo pre-paint `data-portfolio-intro`.
 */
export function PortfolioIntroSplash() {
  const t = useTranslations('Intro');
  const { shouldRender, isExiting, dismiss } = usePortfolioIntro();

  if (!shouldRender) return null;

  return (
    <PortfolioLoadingScreen
      variant="splash"
      prePaintControlled={true}
      progressMode="timed"
      label={t('label')}
      title={t('name')}
      ariaLabel={t('ariaLabel')}
      portraitSrc="/portfolio/images/perfil.webp"
      portraitAlt={t('portraitAlt')}
      skipLabel={t('skipHint')}
      isExiting={isExiting}
      onDismiss={dismiss}
    />
  );
}
