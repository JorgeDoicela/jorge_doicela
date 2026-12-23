'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Home, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DoiceladevHeaderNav } from '../../doiceladev-header/ui/DoiceladevHeaderNav';
import { DoiceladevFooter } from '../../doiceladev-footer/ui/DoiceladevFooter';
import { SmartSidebar } from './SmartSidebar';
import { AuthorSidebarCard } from './AuthorSidebarCard';
import { CompanionLabSidebarCard } from './CompanionLabSidebarCard';
import { StayInformedCard } from './StayInformedCard';
import { FeaturedPostsSidebarCard } from './FeaturedPostsSidebarCard';
import { ExploreTopicsSidebarCard } from './ExploreTopicsSidebarCard';
import { PopularTagsSidebarCard } from './PopularTagsSidebarCard';
import { ArticleTags } from './ArticleTags';
import { ArticleShareActions } from './ArticleShareActions';
import { RelatedArticlesNav } from './RelatedArticlesNav';
import { DoiceladevSection } from '../../category-nav/ui/CategoryNav';
import { ReaderHistoryTracker } from '../../../features/reader-history';
import { RecommendationCard } from '../../../entities/portal/types';
import { stripMarkdown } from '../../../shared/lib';
import type { CompanionLabLink } from '../../../shared/lib/companionRepo';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface DoiceladevArticleLayoutProps {
  slug?: string;
  category: DoiceladevSection;
  categoryLabel: string;
  categoryHref: string;
  title: string;
  subtitle?: string;
  date?: string;
  publishedAtIso?: string;
  updatedDate?: string;
  updatedAtIso?: string;
  author?: string;
  authorImage?: string;
  badge?: React.ReactNode;
  callout?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  tags?: string[] | string;
  recommendations?: RecommendationCard[];
  companionLab?: CompanionLabLink | null;
  children: React.ReactNode;
}

export function DoiceladevArticleLayout({
  slug,
  category,
  categoryLabel,
  categoryHref,
  title,
  subtitle,
  date,
  publishedAtIso,
  updatedDate,
  updatedAtIso,
  author,
  authorImage = '/doiceladev/logo/perfil.webp',
  badge,
  callout,
  breadcrumbs,
  tags,
  recommendations = [],
  companionLab = null,
  children,
}: DoiceladevArticleLayoutProps) {
  const tNav = useTranslations('Nav');
  const tArticle = useTranslations('ArticleLayout');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex flex-col items-center transition-colors duration-400 pt-6 md:pt-10 pb-0">
      {/* Telemetría anónima de historial de lectura en cookie HTTP (0 overhead de servidor) */}
      {slug && <ReaderHistoryTracker slug={slug} />}

      <div className="w-full max-w-[1490px] 2xl:max-w-[1620px] px-2.5 sm:px-6 lg:px-8 flex-1 pb-16 md:pb-24 space-y-6 sm:space-y-8">
        
        {/* Cabecera Editorial Reutilizable */}
        <DoiceladevHeaderNav
          activeCategory={category}
          compact={false}
          backHref={categoryHref}
          backLabel={categoryLabel}
        />

        {/* Cuadrícula Principal: Proporción balanceada 1fr 430px con anclaje al fondo */}
        <div
          className={`grid grid-cols-1 gap-8 items-start ${
            isSidebarCollapsed ? 'article-layout-grid-collapsed' : 'article-layout-grid'
          }`}
        >
          
          {/* Columna Izquierda: Contenido Principal */}
          <div
            className={`space-y-8 transition-all duration-300 min-w-0 ${
              isSidebarCollapsed ? 'lg:col-span-1' : ''
            }`}
          >
            {/* Contenedor Editorial del Artículo */}
            <article className="relative p-6 sm:p-10 md:p-12 rounded-3xl glass-convex-panel border border-black/5 dark:border-white/5 space-y-8 shadow-xl">
              {/* Borde interactivo derecho sutil (cursor col-resize para alternar barra lateral) */}
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                className="hidden lg:block absolute top-0 -right-2 w-4 h-full cursor-col-resize z-20 focus:outline-none select-none"
                title={isSidebarCollapsed ? tArticle('restoreSidebar') : tArticle('expandReading')}
                aria-label={isSidebarCollapsed ? tArticle('restoreSidebar') : tArticle('expandReading')}
              />
              
              {/* Cabecera Editorial del Artículo (Hero Centrado) */}
              <header className="space-y-6 text-center pb-2">
                
                {/* Barra Jerárquica de Navegación Centrada */}
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 text-xs select-none">
                  {/* Migas de Pan (Breadcrumbs) Embebidas */}
                  <nav aria-label={tArticle('breadcrumb')} className="inline-flex items-center gap-1.5 font-sans font-medium text-slate-500 dark:text-zinc-400">
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1 text-slate-500 dark:text-zinc-400 hover:text-[var(--foreground)] transition-colors py-0.5 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                      title={tNav('home')}
                    >
                      <Home className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
                      <span>{tNav('home')}</span>
                    </Link>

                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-600 shrink-0" aria-hidden="true" />

                    <Link
                      href={categoryHref}
                      className="text-slate-500 dark:text-zinc-400 hover:text-[var(--foreground)] font-medium transition-colors py-0.5 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                    >
                      {categoryLabel}
                    </Link>

                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-600 shrink-0" aria-hidden="true" />

                    {breadcrumbs?.map((bc, idx) => (
                      <React.Fragment key={idx}>
                        {bc.href ? (
                          <Link
                            href={bc.href}
                            className="text-slate-500 dark:text-zinc-400 hover:text-[var(--foreground)] font-medium transition-colors py-0.5"
                          >
                            {bc.label}
                          </Link>
                        ) : (
                          <span className="text-slate-600 dark:text-zinc-400 font-medium">{bc.label}</span>
                        )}
                        {idx < breadcrumbs.length - 1 && (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-600 shrink-0" aria-hidden="true" />
                        )}
                      </React.Fragment>
                    ))}
                  </nav>

                  {/* Badge contextual opcional */}
                  {badge && (
                    <div className="inline-flex items-center ml-1">
                      {badge}
                    </div>
                  )}
                </div>

                {/* Título Principal H1 Centrado */}
                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-[var(--header-title)] leading-[1.15] tracking-tight max-w-4xl mx-auto">
                  {title}
                </h1>

                {/* Subtítulo / Extracto Destacado Centrado */}
                {subtitle && (
                  <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 font-normal dark:font-light leading-relaxed max-w-2xl mx-auto">
                    {stripMarkdown(subtitle)}
                  </p>
                )}

                {/* Byline Editorial Centrado: Autor, Avatar, Fecha de Publicación y Actualización */}
                {(author || date || updatedDate) && (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 pt-2 text-xs select-none">
                    {author && (
                      <div className="inline-flex items-center gap-2 shrink-0">
                        <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full overflow-hidden relative shrink-0 ring-1 ring-black/10 dark:ring-white/10 shadow-sm bg-black/5 dark:bg-white/10">
                          <Image
                            src={authorImage}
                            alt={author}
                            width={24}
                            height={24}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-200 whitespace-nowrap">
                          {author}
                        </span>
                      </div>
                    )}

                    {author && (date || updatedDate) && (
                      <span className="hidden sm:inline text-slate-300 dark:text-zinc-700 shrink-0" aria-hidden="true">•</span>
                    )}

                    {updatedDate && updatedDate !== date ? (
                      <span className="group relative inline-flex items-center shrink-0">
                        <time
                          dateTime={updatedAtIso || updatedDate}
                          className="font-mono text-slate-500 dark:text-zinc-400 cursor-default whitespace-nowrap"
                        >
                          {tArticle('updatedOn')} {updatedDate}
                        </time>
                        {date && (
                          <span
                            role="tooltip"
                            className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#12161f]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-lg font-mono text-[11px] text-slate-700 dark:text-zinc-300 whitespace-nowrap opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 z-30"
                          >
                            {tArticle('originallyPublished', { date })}
                          </span>
                        )}
                      </span>
                    ) : date ? (
                      <time
                        dateTime={publishedAtIso || date}
                        className="font-mono text-slate-500 dark:text-zinc-400 whitespace-nowrap shrink-0"
                      >
                        {date}
                      </time>
                    ) : null}
                  </div>
                )}

                {/* Callout opcional (Avisos de seguridad, notas, CVE) */}
                {callout && (
                  <div className="pt-2 text-left">
                    {callout}
                  </div>
                )}
              </header>

              {/* Cuerpo del Artículo (Renderizado Fluido) */}
              <div className="leading-relaxed">
                {children}
              </div>

              {/* 1. Bloque de Tags y Temas Técnicos */}
              {tags && <ArticleTags tags={tags} />}

              {/* 2. Barra de Acciones y Compartir */}
              <ArticleShareActions title={title} />
            </article>
          </div>

          {/* Columna Derecha: Barra Lateral Completa con Anclaje al Fondo (En móvil siempre visible aunque se colapse en escritorio) */}
          <SmartSidebar
            className={`w-full lg:sticky lg:bottom-8 lg:self-end ${
              isSidebarCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <AuthorSidebarCard />
            {companionLab && <CompanionLabSidebarCard lab={companionLab} />}
            <FeaturedPostsSidebarCard />
            <ExploreTopicsSidebarCard />
            <PopularTagsSidebarCard />
            <StayInformedCard />
          </SmartSidebar>
        </div>

        {/* Bloque de Lecturas Recomendadas (100% Ancho Completo, Fuera de la Cuadrícula del Artículo) */}
        <div className="w-full p-4 sm:p-8 lg:p-10 rounded-3xl glass-convex-panel border border-black/5 dark:border-white/5 shadow-xl">
          <RelatedArticlesNav
            currentCategory={category}
            currentTitle={title}
            recommendations={recommendations}
            limit={3}
          />
        </div>

      </div>

      {/* Pie de Página de Ancho Completo */}
      <DoiceladevFooter />
    </div>
  );
}
