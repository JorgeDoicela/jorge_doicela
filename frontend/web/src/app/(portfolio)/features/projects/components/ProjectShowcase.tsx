'use client';

import React from 'react';
import { PortfolioProject } from '../types';
import { useProjects } from '../hooks/useProjects';
import { ExternalLink, BookOpen, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { PortfolioLink } from '../../../shared';
import { ProjectDetailModal } from './ProjectDetailModal';

interface ProjectShowcaseProps {
  projects: PortfolioProject[];
  viewAllHref?: string;
  showHeader?: boolean;
  showFilters?: boolean;
}

export function ProjectShowcase({
  projects,
  viewAllHref,
  showHeader = true,
  showFilters = true,
}: ProjectShowcaseProps) {
  const t = useTranslations('Projects');
  const {
    activeFilter,
    setActiveFilter,
    selectedProject,
    isModalOpen,
    filteredProjects,
    handleOpenDetail,
    handleCloseDetail,
  } = useProjects(projects);

  const visibleProjects = showFilters ? filteredProjects : projects;

  const categories = [
    { id: 'all', label: t('filterAll') },
    { id: 'fullstack', label: t('filterFullstack') },
    { id: 'cloud', label: t('filterCloud') },
    { id: 'ai', label: t('filterAi') },
  ];

  return (
    <section id="projects" className="flex flex-col gap-8 scroll-mt-24">
      {(showHeader || showFilters) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          {showHeader && (
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-2xl md:text-3xl font-light text-foreground">
                  {t('title')}
                </h2>
                {viewAllHref && !showFilters && (
                  <PortfolioLink
                    href={viewAllHref}
                    className="group inline-flex items-center gap-1.5 text-xs font-mono text-gold-400 hover:text-gold-200 transition-colors shrink-0"
                  >
                    <span>{t('viewAll')}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </PortfolioLink>
                )}
              </div>
              <p className="text-[13px] md:text-sm text-muted font-light max-w-3xl">
                {t('subtitle')}
              </p>
            </div>
          )}

          {showFilters && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-mono tracking-wider transition-all duration-200 cursor-pointer ${
                    activeFilter === cat.id
                      ? 'bg-surface border border-gold-300/80 text-foreground font-semibold shadow-sm'
                      : 'text-foreground/70 hover:text-foreground hover:bg-foreground/5 border border-border/40'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grid de Tarjetas Luxury */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {visibleProjects.map((project) => (
          <article
            key={project.id}
            onClick={() => handleOpenDetail(project)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenDetail(project);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`${t('caseStudyLabel')}: ${project.title}`}
            className="group relative flex flex-col justify-between p-6 rounded-xl border border-border/60 bg-surface/40 hover:bg-surface hover:border-gold-300/40 transition-all duration-300 cursor-pointer select-none"
          >
            <div className="flex flex-col gap-4">
              {/* Top Row: Rol */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-gold-400/90 font-medium">
                  {project.role}
                </span>
              </div>

              {/* Título y Descripción */}
              <div className="flex flex-col gap-2">
                <h3
                  className="text-lg md:text-xl font-light text-foreground group-hover:text-gold-200 transition-colors flex items-center justify-between"
                  title={t('caseStudyTitle')}
                >
                  <span>{project.title}</span>
                </h3>
                <p className="text-[13.5px] md:text-[14.5px] text-muted font-light leading-relaxed">
                  {project.description}
                </p>
              </div>

              {/* Stack de Tecnologías */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2 text-[13px] font-mono text-foreground/80">
                {project.technologies.map((tech, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-gold-400/50 select-none">•</span>}
                    <span>{tech}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Acciones & Enlaces de Alta Gama */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDetail(project);
                }}
                className="flex items-center gap-1.5 text-[13px] font-mono text-muted hover:text-gold-300 transition-colors cursor-pointer group/btn"
                title={t('caseStudyArchitecture')}
              >
                <BookOpen className="w-3.5 h-3.5 text-gold-400/80 group-hover/btn:text-gold-300 transition-colors" />
                <span>
                  {t('caseStudyLabel')}
                </span>
              </button>

              <div
                className="flex items-center gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 pb-1 border-b border-border/60 hover:border-gold-300/80 text-[13px] font-mono text-foreground/85 hover:text-foreground transition-colors duration-200 cursor-pointer"
                    title={t('viewRepo')}
                    aria-label={`${t('viewRepo')}: ${project.title}`}
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                      <path d="M9 18c-4.51 2-5-2-7-2" />
                    </svg>
                    <span>{t('codeLabel')}</span>
                  </a>
                )}
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5 pb-1 border-b border-gold-400/60 hover:border-gold-300 text-[13px] font-mono text-gold-200 transition-colors duration-200 cursor-pointer"
                    title={t('viewDemo')}
                    aria-label={`${t('viewDemo')}: ${project.title}`}
                  >
                    <span>{t('demoLabel')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Interactivo de Caso de Estudio */}
      <ProjectDetailModal
        project={selectedProject}
        isOpen={isModalOpen}
        onClose={handleCloseDetail}
      />

      {viewAllHref && showFilters && (
        <div className="flex justify-end pt-1">
          <PortfolioLink
            href={viewAllHref}
            className="group inline-flex items-center gap-1.5 text-xs font-mono text-gold-400 hover:text-gold-200 transition-colors"
          >
            <span>{t('viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </PortfolioLink>
        </div>
      )}
    </section>
  );
}
