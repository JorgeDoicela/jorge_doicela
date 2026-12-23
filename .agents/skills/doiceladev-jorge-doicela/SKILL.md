---
name: doiceladev-jorge-doicela
description: Activa esta skill para tareas de desarrollo, diseño o mantenimiento de DoicelaDev (doiceladev.jorgedoicela.com), incluyendo el frontend en Next.js 16 (estética Neumorphism UI + Glassmorphism, 8 áreas temáticas, páginas de listado y subrutas [slug] con FSD), backend en NestJS 11 (14 submódulos, 7 módulos editoriales homologados de solo lectura GET, foro con encuestas y respuestas anidadas, corpus/*.json, seeder atómico) y la base de datos doiceladev.sqlite (15 tablas relacionales).
---
# Directrices de Desarrollo: DoicelaDev (doiceladev.jorgedoicela.com)

Esta habilidad define los estándares técnicos, estructura, modelo de datos y buenas prácticas de desarrollo para DoicelaDev de Jorge Doicela.

---

## Documentación Técnica Oficial
* [01_frontend_y_portal_tecnologico.md](../../../docs/05-doiceladev/01-frontend/01_frontend_y_portal_tecnologico.md)
* [01_backend_y_persistencia.md](../../../docs/05-doiceladev/02-backend/01_backend_y_persistencia.md)
* [01_roadmap_doiceladev.md](../../../docs/05-doiceladev/03-roadmap/01_roadmap_doiceladev.md)
* [01_estandares_editoriales_y_publicaciones.md](../../../docs/05-doiceladev/04-editorial/01_estandares_editoriales_y_publicaciones.md)

---

## 1. Arquitectura y Aislamiento (Principio de Cajas Negras)

* **Subdominio:** `doiceladev.jorgedoicela.com` (en desarrollo: `doiceladev.localhost:3001` o subruta `/doiceladev`).
* **Frontend:** Grupo de rutas `frontend/web/src/app/(doiceladev)/`.
* **Backend:** Módulo orquestador `backend/src/doiceladev/doiceladev.module.ts` compuesto por 14 submódulos (7 módulos editoriales homologados de solo lectura `GET`, `forum`, `glossary` y 5 transversales: `portal`, `recommendations`, `categories`, `tags`, `newsletter`).
* **Persistencia:** Base de datos SQLite física independiente `doiceladev.sqlite` conectada mediante `'doiceladevConnection'` en TypeORM.
* **Aislamiento de Estilos y Tipografías Locales:** Utiliza exclusivamente su propio archivo `(doiceladev)/globals.css` (estética **Neumorphism UI + Glassmorphism**, combinando paneles táctiles cóncavos/convexos con desenfoques vítreos, reflejos esmerilados y sombras suaves superpuestas) y sus tipografías locales en `(doiceladev)/fonts/` (`PlusJakartaSans-Variable.woff2`, `PlusJakartaSans-Italic-Variable.woff2`, `GeistMono-Variable.woff2`) cargadas mediante `next/font/local` con licencia **SIL OFL 1.1**. Prohibido cualquier enlace a Google Fonts o CDNs externos.
* **Aislamiento de Assets:** Recursos estáticos ubicados en `frontend/web/public/doiceladev/`.

---

## 2. Frontend Web (Next.js 16 + FSD)

### 2.1 Estructura de Directorios (FSD Canónico en 6 Capas)
```text
frontend/web/src/app/(doiceladev)/
├── fonts/                            # Tipografías locales autocontenidas (Plus Jakarta Sans y Geist Mono)
├── messages/                         # Diccionarios locales de DoicelaDev (es.json, en.json)
├── globals.css                       # Estilos Neumorphism UI + Glassmorphism (Titanio Claro / Obsidiana Oscuro)
├── layout.tsx                        # Layout raíz del subdominio (localFont + ThemeProvider + NextIntlClientProvider + generateMetadata)
│
├── providers/                        # CAPA 1 (App): Proveedores globales aislados
│   ├── theme-provider.tsx            # Re-export de ThemeProvider nativo React 19 (shared/lib/theme-context.tsx + script anti-FOUC en <head>)
│   └── index.ts                      # Barrel export de providers
│
├── shared/                           # CAPA 6: UI Kit agnóstico, suite Markdown, SEO, Lib y Tipos
│   ├── ui/                           # DoiceladevCard, DoiceladevCardSkeleton, DoiceladevSelect, DoiceladevSearchInput, DoiceladevTextarea, BackToPortalButton, ScrollToTopButton, ArticleCover, ArticleMetaPanel, ModuleFilterToolbar, CategoryFilterBar
│   ├── markdown/                     # MarkdownRenderer + CodeBlock, MermaidBlock, TableBlock, CalloutBlock
│   ├── seo/                          # DoiceladevJsonLd (Schema.org JSON-LD bilingüe)
│   ├── lib/                          # api.ts (API_URL aislado), serverFetch, fetchJson, articlePage.ts, companionRepo.ts, theme-context.tsx, useFuzzyFilter.ts
│   └── types/                        # filter.ts, glossary.ts, recommendation.ts, spotlight.ts
│
├── entities/                         # CAPA 5: Modelos de dominio, Hooks API, Tarjetas de Entidad y Borradores Markdown (drafts/)
│   ├── news/                         # NewsCard, NewsGrid, useNews, drafts/, types.ts, index.ts
│   ├── blog/                         # BlogCard, BlogGrid, useBlog, drafts/, types.ts, index.ts
│   ├── forum/                        # TopicCard, useForum, drafts/, types.ts, index.ts
│   ├── ai/                           # AiCard, AiGrid, useAi, drafts/, types.ts, index.ts
│   ├── cybersecurity/                # SecurityCard, SecurityGrid, useCybersecurity, drafts/, types.ts, index.ts
│   ├── tutorials/                    # TutorialCard, TutorialGrid, TutorialStepWizard, useTutorials, drafts/, types.ts, index.ts
│   ├── projects/                     # ProjectCard, ProjectGrid, ProjectActions, useProjects, drafts/, types.ts, index.ts
│   ├── infrastructure/               # InfrastructureCard, InfrastructureGrid, useInfrastructure, drafts/ (es/en .md), types.ts, index.ts
│   ├── categories/                   # useCategoriesDirectory, types.ts, index.ts
│   ├── tags/                         # useTagsDirectory, types.ts, index.ts
│   └── portal/                       # DoiceladevPortalFeed, useDoiceladevPortal, types.ts, index.ts
│
├── features/                         # CAPA 4: Acciones e Interactividad del Usuario
│   ├── spotlight-search/             # SpotlightModal (Cmd + K) y búsqueda interactiva
│   ├── forum-reply/                  # ForumDiscussionSection, ForumPollCard, ForumReplyForm
│   ├── language-toggle/              # LanguageToggle (ES / EN)
│   └── theme-toggle/                 # ThemeToggle (Titanio / Obsidiana)
│
├── widgets/                          # CAPA 3: Bloques Visuales Complejos y Layouts Shell
│   ├── doiceladev-header/            # DoiceladevHeaderNav
│   ├── doiceladev-footer/            # DoiceladevFooter
│   ├── category-nav/                 # CategoryNav (Selector unificado de 8 categorías)
│   ├── featured-carousel/            # FeaturedCarousel (Autoplay + Neumorphic Controls)
│   ├── article-layout/               # DoiceladevArticleLayout + Sidebars (Author, CompanionLab, ExploreTopics, FeaturedPosts, StayInformed)
│   └── page-layout/                  # DoiceladevPageLayout
│
└── doiceladev/                       # CAPAS 2 & 1: Enrutamiento Físico Next.js App Router
    ├── page.tsx                      # Página principal: Bento Grid + feed editorial consolidado
    ├── news/                         # Catálogo (/news) y lector ([slug]/page.tsx)
    ├── blog/                         # Catálogo (/blog) y lector ([slug]/page.tsx)
    ├── forum/                        # Catálogo (/forum) e hilo de discusión ([slug]/page.tsx)
    ├── ai/                           # Directorio (/ai) y fichas técnicas ([slug]/page.tsx)
    ├── cybersecurity/                # Matriz (/cybersecurity) y avisos ([slug]/page.tsx)
    ├── tutorials/                    # Malla (/tutorials) y StepWizard ([slug]/page.tsx)
    ├── projects/                     # Showcase (/projects) y casos de estudio ([slug]/page.tsx)
    └── infrastructure/               # Catálogo (/infrastructure) y visor de specs ([slug]/page.tsx)
```

### 2.2 Las 8 Áreas Temáticas de DoicelaDev
1. **Noticias (`news`):** Novedades y tendencias del sector tecnológico con alertas breaking.
2. **Blog (`blog`):** Blog personal en primera persona sobre aprendizajes reales, errores/post-mortems, criterio de ingeniería, carrera y bitácora técnica (`lessons`, `postmortems`, `opinion`, `career`, `journal`).
3. **Foros (`forum`):** Espacio de discusión y debates técnicos comunitarios con respuestas anidadas.
4. **Inteligencia Artificial (`ai`):** Modelos de razonamiento, agentes, servidores MCP y herramientas.
5. **Ciberseguridad (`cybersecurity`):** Avisos de vulnerabilidades (LOW a CRITICAL), guías de bastionado y remediación.
6. **Tutoriales (`tutorials`):** Guías prácticas paso a paso con código reproducible y StepWizard interactivo.
7. **Proyectos (`projects`):** Galería showcase de herramientas y sistemas creados por Jorge.
8. **Infraestructura (`infrastructure`):** Servidores Linux, topologías cloud (AWS Lightsail), arquitectura en 1 GB de RAM, seguridad perimetral mTLS, rate limiting en Nginx, sandboxing en Docker y CI/CD.

### 2.3 Datos Estructurados (Schema.org) y Sincronización con IA
* **Datos Estructurados Schema.org ([`DoiceladevJsonLd.tsx`](/doiceladev/shared/seo/DoiceladevJsonLd.tsx)):** Inyección de esquema `SoftwareApplication` y `WebSite` con desglose de las 8 áreas tecnológicas (`hasPart`) para indexación en buscadores web e IA.
* **Sincronización con IA:** Cuando se agreguen nuevos tipos de contenido, tutoriales o proyectos mayores en DoicelaDev, reflejarlos en `public/doiceladev/llms.txt` y en `public/landing/llms.txt`.

### 2.4 Suite Editorial y Renderizado Técnico de Contenido (`shared/markdown/`)
* **Modelo Arquitectónico:** Almacenamiento de Markdown puro en `doiceladev.sqlite` (`contentMarkdown TEXT`) sin procesamiento pesado en NestJS (Zero-RAM en VPS 1 GB). El frontend Next.js intercepta y enriquece los elementos sintácticos mediante componentes React modulares y 100% reutilizables en todas las categorías:
  * **Diagramas Vectoriales Multidiagrama Adaptativos ([`MermaidBlock.tsx`](/doiceladev/shared/markdown/components/MermaidBlock.tsx)):** Renderizado en cliente con Mermaid 12 (`look: 'neo'`, `redux-color` / `redux-dark-color`, curvas `basis`). Detección tipificada robusta tolerante a comentarios (`%%`) y frontmatter (`---`). Cabecera técnica minimalista con solo iconos de acción (`Maximize2` y `Copy`/`Check`) con tooltips nativos. Arquitectura híbrida de primera clase: en el artículo el diagrama se ajusta de forma fluida (`max-w-full mx-auto`) sin recortes en móvil, y a escala natural 1:1 en PC (tope $1020\text{px}$). Visor modal inmersivo a pantalla completa inmune a grids montado en `document.body` vía `createPortal` con vidrio esmerilado suave (`backdrop-blur-xl bg-black/20 dark:bg-black/40`) sin barras superiores ni fondos negros densos: el SVG flota nítido a escala 1:1 en el centro y se cierra de forma natural al presionar afuera en el fondo o con `Escape`. Soporte apaisado (landscape) en móvil. Cero hacks, cero `!important` y cero impacto en RAM.
  * **Bloques de Código de Alta Precisión con Cabecera Inteligente ([`CodeBlock.tsx`](/doiceladev/shared/markdown/components/CodeBlock.tsx)):** Resaltado universal con `prismjs` para 23 lenguajes esenciales (Web, Cloud, Microservicios, IaC, Bajo Nivel y Git Diff con líneas insertadas en verde y eliminadas en rojo). Erradica semáforos de colores decorativos. Detecta automáticamente nombres de archivo y rutas en comentarios de la primera línea (ej. `pm2.config.js`, `nginx/jorgedoicela.com.conf`) para orientar didácticamente al lector; si se trata de scripts muestra `Bash` / `Shell`, y para logs de error o salida muestra `Terminal / Salida` (ES) / `Terminal / Output` (EN) vía `t('terminal')`. Incluye botón minimalista de copiado solo-icono (`Copy` / `Check`).
  * **Código en Línea Sutil y Libre de Ruido (`InlineCode`):** Erradica el efecto de etiquetas/botones mediante escala proporcional `text-[0.875em]`, `border-0` y fondo translúcido ultramínimo (`bg-slate-100/80 dark:bg-zinc-800/60`). Neutraliza dobles cajas grises en celdas de tablas cuya primera columna ya es monospace.
  * **Figuras Técnicas e Imágenes en Markdown (`img`):** Renderiza capturas y diagramas de arquitectura centrados dentro de un contenedor de cristal convexo (`glass-convex-panel rounded-2xl shadow-lg max-h-[560px]`), con carga diferida (`loading="lazy"`) y pie de figura (`figcaption`) tipográfico monospace sobrio a partir del atributo `alt`.
  * **IDs de Anclaje Automáticos en Encabezados (`h2`, `h3`, `h4`):** Genera identificadores slugificados deterministas (`slugifyHeading`), permitiendo enlazar y compartir directamente cualquier sección técnica (`#inspeccion-de-sockets`) con margen de desplazamiento (`scroll-mt-24`) y presentación tipográfica 100% limpia sin símbolos flotantes ni elementos decorativos en hover.
  * **Listas de Verificación Técnicas / Checklists (`- [x]`):** Normaliza task lists de `remarkGfm` eliminando viñetas desalineadas (`list-none -ml-5`) e inyectando checkboxes estilizados con acento azul (`accent-blue-600`) alineados al texto para auditorías y checklists de producción.
  * **Tablas Técnicas de Ingeniería ([`TableBlock.tsx`](/doiceladev/shared/markdown/components/TableBlock.tsx) — Data-Grid Pro B1):** Contenedor convexo con relieve vítreo y sombra de elevación (`glass-convex-panel shadow-lg`), cabecera `thead` con sutil desenfoque (`backdrop-blur-md`) y línea guía `border-blue-500/30`, primera columna de claves/parámetros con ancho fijo `28%`, tipografía mono seminegrita, fondo sutil contrastado y borde divisorio vertical, y filas estáticas sin resaltado reactivo en hover para lectura descansada.
  * **Paneles de Resumen y Callouts ([`CalloutBlock.tsx`](/doiceladev/shared/markdown/components/CalloutBlock.tsx) — Blueprint Glass A1):** Directivas estándar de GitHub (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) con micro-iconos semánticos de Lucide y blockquotes editoriales con riel vertical iluminado (`border-l-4 border-blue-500/80`).
* **Orquestador Universal:** Todos los lectores de artículos (`[slug]/page.tsx` de Tutoriales, Noticias, Blog, Ciberseguridad, Infraestructura, IA, Proyectos, Foros) delegan su contenido en [`MarkdownRenderer.tsx`](/doiceladev/shared/markdown/MarkdownRenderer.tsx), garantizando coherencia visual idéntica y reutilización universal en todo el sistema.
* **Vinculación Automática con el Repositorio de Laboratorios (`JorgeDoicela/doiceladev`):** `fetchArticlePageContext` resuelve en paralelo [`companionRepo.ts`](/doiceladev/shared/lib/companionRepo.ts) contra `i18n-manifest.json` de `JorgeDoicela/doiceladev` (`revalidate: 3600`, timeout `3000 ms`). Si `portal_slug` coincide con el `slug` de la publicación, `DoiceladevArticleLayout` renderiza automáticamente [`CompanionLabSidebarCard`](/doiceladev/widgets/article-layout/ui/CompanionLabSidebarCard.tsx) apuntando al idioma activo (`en/...` o `es/...`). **Prohibido hardcodear enlaces manuales al repositorio dentro de `drafts/*.md` o `corpus/*.json`.**

---

## 3. Backend y Modelo de Datos (NestJS 11)

### 3.1 Estructura de Directorios Backend
```text
backend/src/doiceladev/
├── doiceladev.module.ts               # Orquestador puro (importa 14 submódulos, registra 15 tablas)
├── cli/
│   └── seed-doiceladev.ts             # Sembrado transaccional atómico CLI (15 tablas desde corpus/*.json)
│
├── common/                            # Contratos y utilidades compartidas de DoicelaDev
│   ├── dto/doiceladev-query.dto.ts    # Query base: search, lang, tag, sortBy (smart|recent|popular), limit, page
│   ├── entities/{tag.entity.ts, content-tag.entity.ts}
│   └── utils/{category-aggregation.util.ts, strip-markdown.util.ts} # Agregación SQL GROUP BY O(1) RAM y limpieza de Markdown
│
├── corpus/                            # DATASETS JSON ESTRUCTURADOS (FUENTE DE VERDAD)
│   ├── news.json
│   ├── blog.json
│   ├── forum.json
│   ├── ai.json
│   ├── security.json
│   ├── tutorials.json
│   ├── projects.json
│   ├── infrastructure.json
│   └── glossary.json
│
├── news/                              # NewsArticle (GET /doiceladev/news)
├── blog/                              # BlogPost (GET /doiceladev/blog)
├── forum/                             # ForumTopic + ForumReply + ForumPollOption + ForumThrottleGuard (GET|POST replies/votes)
├── ai/                                # AiResource (GET /doiceladev/ai)
├── cybersecurity/                     # SecurityPost (GET /doiceladev/cybersecurity)
├── tutorials/                         # Tutorial + TutorialStep (GET /doiceladev/tutorials)
├── projects/                          # Project (GET /doiceladev/projects)
├── infrastructure/                    # InfrastructurePost (GET /doiceladev/infrastructure)
├── glossary/                          # GlossaryTerm (GET /doiceladev/glossary)
├── portal/                            # Agregador consolidado (GET /doiceladev/portal)
├── recommendations/                   # Motor de recomendaciones Jaccard + antifatiga (GET /doiceladev/recommendations)
├── categories/                        # Directorio transversal Nivel 2 (GET /doiceladev/categories)
├── tags/                              # Directorio transversal Nivel 3 (GET /doiceladev/tags)
└── newsletter/                        # Suscripciones idempotentes + Amazon SES (POST /doiceladev/newsletter/*)
```

### 3.2 15 Tablas Relacionales en `doiceladev.sqlite`

Los 7 módulos editoriales (`news_articles`, `blog_posts`, `ai_resources`, `security_posts`, `tutorials`, `projects`, `infrastructure_posts`) comparten un núcleo común idéntico (`id`, `slug`, `title`, `excerpt`, `contentMarkdown`, `category`, `tags`, `author`, `language`, `coverImage`, `views`, `likes`, `featured`, `orderPriority`, `publishedAt NOT NULL`, `createdAt`, `updatedAt`) e índices B-Tree alineados a `publishedAt`:

| Tabla | Especialización de Dominio |
|---|---|
| `news_articles` | `isBreaking`, `sourceUrl` (fuente primaria verificable) |
| `blog_posts` | `subtitle`, `series`; categorías personales (`lessons`, `postmortems`, `opinion`, `career`, `journal`) |
| `forum_topics` | Hilos comunitarios con `tags`, `pollQuestion`, `isSolved`, `isPinned`, `repliesCount`, `views` |
| `forum_replies` | Respuestas con FK `topicId`, `parentId` (anidado), `isAcceptedAnswer`, `likes` |
| `forum_poll_options` | Opciones votables de encuesta por debate con FK `topicId`, `label`, `votes`, `displayOrder` |
| `ai_resources` | `provider`, `license`, `documentationUrl`, `paperUrl`, `githubUrl` |
| `security_posts` | `cveId`, `affectedSystems`, `remediation` |
| `tutorials` | `prerequisites`, `techStack` (+ relación `1:N` con `tutorial_steps`) |
| `tutorial_steps` | Pasos con FK `tutorialId`, `stepOrder`, `codeSnippet`, `codeLanguage` |
| `projects` | `techStack`, `repoUrl`, `liveUrl`, `status`, `stars` |
| `infrastructure_posts` | `techStack`, `specs` (JSON de entorno/hardware) |
| `glossary_terms` | Catálogo bilingüe interactivo con `aliases`, `shortDefinition`, `keyDifference` |
| `tags` / `content_tags` | Vocabulario técnico controlado y tabla puente polimórfica para Nivel 3 y recomendaciones |
| `newsletter_subscribers` | Registro idempotente de suscriptores con `status`, `unsubscribeToken`, `source`, `language` |

### 3.3 Arquitectura Taxonómica Oficial y Regla de Presentación de Metadatos
Toda publicación, recurso o registro técnico dentro del ecosistema de DoicelaDev opera estrictamente bajo las siguientes fuentes de datos físicas en `doiceladev.sqlite`:

1. **Nivel 1 (Módulo / Especialidad):** Tabla física TypeORM (`tutorials`, `security_posts`, `projects`, etc.). Determina la subruta URL (`/tutorials`, `/projects`).
2. **Nivel 2 (Categoría Temática):** Columna física `category` con restricción `CHECK` e índice en SQLite. **Gobierna de forma exclusiva la barra de filtros (`CategoryFilterBar`)** en los 8 módulos (`web`, `backend`, `devops`, `hardening`, `servers`, etc.).
3. **Nivel 3 (Tags / Etiquetas):** Columna física `tags TEXT` + tablas `tags` y `content_tags`. Vocabulario universal para indexación cruzada y Spotlight `⌘K`.
> **Taxonomía Canónica:** El concepto de Nivel 4 ha sido completamente purgado y destruido de la base de datos y de todo el código de DoicelaDev.

* **Regla Inviolable de UI en Tarjetas (`DoiceladevCard.tsx`):**
  La línea de metadatos técnicos superior se renderiza siempre de forma 100% dinámica desde SQLite sin cadenas quemadas:
  $$\text{Nivel 1 (Módulo)} \bullet \text{Nivel 2 (Categoría)}$$
  Ejemplo: `TUTORIALES • WEB`, `CIBERSEGURIDAD • HARDENING`, `INFRAESTRUCTURA • CONTAINERS`.
* **Prohibición de "Subcategorías":** No existe la columna ni el concepto `subCategory`. Cualquier intento de crear o consumir `subCategory` está estrictamente prohibido.

---

## 4. Estándar Editorial y Enfoque Pedagógico Multinivel (Obligatorio en Publicaciones)

Toda publicación elaborada para cualquiera de los 8 módulos de DoicelaDev (`infrastructure`, `tutorials`, `blog`, `news`, `security`, `ai`, `projects`, `forum`) debe cumplir de forma estricta los siguientes principios editoriales:

### 4.1 Prohibición Absoluta de Lenguaje Publicitario ("Hype", Marketing o Adjetivos Auto-Calificativos)
* **Prohibido:** Usar expresiones sensacionalistas, publicitarias, adjetivos auto-calificativos en títulos o superlativos vacíos como *"el mejor"*, *"la solución definitiva"*, *"guía definitiva"*, *"guía maestra"*, *"configuración profesional de..."*, *"guía profesional"*, *"avanzado"* (en títulos), *"increíble"*, *"revolucionario"*, *"mágico"* o cualquier tono comercial.
* **Obligatorio:** Emplear tono de **ingeniería rigurosa y sobria**. Los títulos y subtítulos deben ser estrictamente descriptivos y técnicos (ej. *"De X a Y"*, *"Arquitectura de..."*), describiendo soluciones por su nombre arquitectónico, fundamentos de diseño, métricas empíricas, ventajas y desventajas objetivas (trade-offs).

### 4.2 Arquitectura Pedagógica Multinivel
Cada publicación debe estructurarse para que tres niveles de audiencia aprendan y obtengan valor inmediato:
1. **Principiantes y Estudiantes:**
   * Analogías visuales e intuitivas del mundo real antes de entrar en código.
   * Glosario de términos clave (sin asumir conocimientos previos ocultos).
   * Explicación del "por qué" de cada comando antes de su ejecución.
2. **Reclutadores Técnicos y Tech Leads:**
   * Resumen ejecutivo en los primeros párrafos con el problema técnico resuelto.
   * Métricas e indicadores medibles (ej. latencia, consumo de RAM, reducción de superficie de ataque).
   * Checklist final de validación y competencias técnicas demostradas.
3. **Desarrolladores Profesionales y Expertos:**
   * Diagnóstico de bajo nivel (kernel, sockets, trazas de red, flags de comandos).
   * Resolución de conflictos y casos de borde reales (edge cases, ej. bypass de reglas entre herramientas).
   * Configuraciones de producción completas, auditables y reproducibles.

### 4.3 Cero Meta-Etiquetas de Audiencia (Prohibido Etiquetar al Lector)
* **Principio de Alta Gama Editorial:** El diseño multinivel es una disciplina **interna** de estructura de contenido, **jamás una etiqueta visible para el lector**. Un medio o publicación de ingeniería de clase mundial (estilo Stripe Engineering, Cloudflare Blog o ACM) no le dice a su audiencia a qué estrato pertenece.
* **Prohibido:** Usar frases o encabezados como *"Para reclutadores"*, *"Para tech leads"*, *"Para novatos/principiantes"* o *"Para expertos"*.
* **Obligatorio:** Utilizar encabezados de ingeniería sobrios, naturales y universales: *"Resumen Ejecutivo"*, *"Modelo Conceptual"*, *"Diagnóstico de Sockets"*, *"Arquitectura de Filtrado"*, etc. El valor para cada perfil debe ser entregado de forma orgánica y fluida a través de la calidad del contenido, sin meta-mensajes obvios.

### 4.4 Estructura Bilingüe Simétrica y Formatos por Naturaleza de Módulo
* Cada publicación debe mantenerse sincronizada tanto en español (`es`) como en inglés (`en`), manteniendo idéntico rigor conceptual, diagramas y terminología profesional.
* **Diferenciación por Naturaleza Editorial:**
  * **Guías, Análisis y Blog Técnico (`infrastructure`, `tutorials`, `cybersecurity`, `ai`, `news`, `projects`, `blog`):** Publicaciones de referencia profunda (~22–41 KB por idioma) con casos reales, comandos auditables, diagramas Mermaid y validación operativa. En `blog`, se escribe en primera persona con voz propia y libertad narrativa sin plantillas rígidas.
  * **Foros Comunitarios (`forum`):** El planteamiento inicial (`content`) debe mantenerse calibrado (~7–10 KB por idioma) para sustentar el debate (analogía, diagrama, caso concreto breve, tabla de posturas y 4–5 preguntas abiertas) sin enterrar la encuesta (`ForumPollCard`) ni las respuestas (`ForumDiscussionSection`), que se renderizan **debajo** del cuerpo Markdown. La encuesta admite óptimamente **4 a 5 opciones** en `forum_poll_options` y queda prohibido fabricar respuestas con usuarios ficticios en `forum_replies`.

### 4.5 Prohibición Terminológica Estricta: Cero Uso de 'Hub'
* **Prohibido:** Utilizar la palabra *"hub"* en cualquier superficie visual, textos de interfaz, diccionarios de internacionalización (`messages/{es,en}.json`), endpoints de API, nombres de componentes, hooks, variables o documentación técnica.
* **Obligatorio:** Utilizar vocabulario técnico formal y contextual:
  - Para la plataforma en su conjunto: **Portal** o **Plataforma** (ej. *"Portal tecnológico de divulgación técnica"*).
  - Para agregaciones o flujos de publicaciones: **Feed** o **Feed Principal** (ej. `DoiceladevPortalFeed`).
  - Para directorios e índices de enlaces: **Directorio** (ej. *"Directorio de Enlaces"*).

### 4.6 Manual de Estilo Tipográfico y Editorial Nativo de DoicelaDev
DoicelaDev cuenta con un motor de interfaz enriquecida propio (`MarkdownRenderer.tsx`, `GlossaryTermPopover.tsx`, `glossary-matcher.tsx` y `TableBlock`) que ya aplica estilos automáticos de alto nivel. Para evitar colisiones visuales entre el formato Markdown manual y los componentes interactivos de la plataforma, toda publicación en los 8 módulos debe seguir de forma estricta estas 4 reglas nativas:

1. **Términos del Glosario y Nombres Propios de Tecnologías en Texto Plano:**
   * Los términos registrados en `backend/src/doiceladev/corpus/glossary.json` (`Netfilter`, `UFW`, `DROP`, `REJECT`, `Conntrack`, `Firewall con Estado` / `Stateful Firewall`, `CIDR`, `mTLS`, `eBPF`, `WAL`, `Zero Trust`, `CVE`, `cgroups`, `systemd`, `RAG`, `MCP`, `Idempotencia` / `Idempotence`, `SAPI`, `PHP-FPM`, `Best-Fit Mapping`) y los nombres propios de software en prosa (Linux, Docker, Nginx, PostgreSQL, Debian, Ubuntu) deben escribirse **siempre en texto plano**, sin encerrarlos en backticks ni en negritas.
   * **Por qué:** Al dejarlos en texto plano, `glossary-matcher.tsx` detecta automáticamente su primera aparición y la transforma en un `GlossaryTermPopover` con **subrayado punteado azul uniforme** (`border-b-2 border-dotted border-blue-500/70`), mientras que las apariciones siguientes fluyen limpiamente sin sobrecargar el párrafo.
2. **Código en Línea (`` `...` ``) Exclusivo para Sintaxis de Consola, Rutas y Direcciones:**
   * Reservado estrictamente para comandos ejecutables (`sudo ufw enable`), flags (`-tlnp`), rutas de archivos (`/etc/default/ufw`), variables de configuración (`IPV6=yes`), funciones (`useSpotlight()`) y direcciones IP/puertos (`127.0.0.1:5432`, `0.0.0.0`).
   * **Por qué:** `glossary-matcher.tsx` ignora los nodos `inlineCode` para que la caja gris (`InlineCode`) represente inequívocamente sintaxis técnica de consola y jamás compita con el Glosario Interactivo.
3. **Negrita (`**...**`) Solo Estructural y Métricas Cuantitativas:**
   * Empleada únicamente para el arranque de viñetas (`* **Puertos:** ...`), títulos de Callouts (`**Resumen Ejecutivo:**`) y métricas cuantitativas puntuales (**0 ms de CPU**, **99.9%**, **PHP 8.3.12+**).
   * **Cero negrita ni backticks en la primera columna de tablas (`TableBlock`):** El componente `td` de `MarkdownRenderer.tsx` ya aplica por diseño `first:font-mono first:font-semibold` con fondo diferenciado a toda la primera columna. Escribir `| **Clave** |` o ``| `Clave` |`` es redundante y está prohibido; debe escribirse limpio: `| Clave |`.
   * **Cero negritas dentro de párrafos de prosa:** Dentro de los párrafos normales no se aplican negritas a frases ni conceptos porque el Glosario Interactivo y los Callouts ya cumplen la función de anclaje visual.
4. **Cursiva (`*...*`) Mínima y Puntual:**
   * Reservada solo para anglicismos crudos puntuales en medio de la prosa (*loopback*, *bypass*, *spoofing*, *handshake*) cuando sea estrictamente necesario.

#### Tabla de Referencia Rápida: Patrones de Redacción Nativa

| Caso de Uso | Patrón Incorrecto | Estándar Correcto (Nativo DoicelaDev) | Justificación Arquitectónica |
|---|---|---|---|
| **Términos del Glosario (`glossary.json`)** | `` `DROP` ``, `` `Netfilter` ``, `**UFW**`, `**PHP-FPM**` | DROP, Netfilter, UFW, PHP-FPM (texto plano) | Permite que `glossary-matcher.tsx` inyecte el subrayado punteado azul uniforme (`GlossaryTermPopover`) sin chocar con cajas `InlineCode`. |
| **Tecnologías y marcas en prosa** | `` `Docker` ``, `` `Linux` ``, `` `Nginx` `` | Docker, Linux, Nginx (texto plano) | Los nombres propios no son comandos. Solo llevan backticks al invocar el binario (`` `docker run` ``, `` `nginx -t` ``). |
| **Primera columna de tablas (`TableBlock`)** | `\| **Política** \|` o ``\| `Política` \|`` | `\| Política \|` (texto plano) | `MarkdownRenderer.tsx` ya estiliza automáticamente `td:first-child` con `font-mono font-semibold`. |
| **Párrafos de prosa técnica** | Párrafos llenos de `**conceptos en negrita**` y `` `cajas` `` | Prosa limpia + Glosario Interactivo + Callouts | Evita que el párrafo compita visualmente con los 6 componentes ricos de la página (Callouts, Glosario, Mermaid, CodeBlock, TableBlock, Checklists). |
| **Encabezados de listas didácticas** | `* **Los Puertos (Ports):** Son...` | `* **Puertos:** Puertas numeradas...` | Síntesis directa en el arranque de viñeta sin artículos gramaticales innecesarios. |


---

## 5. Comandos de Operación

```bash
# 1. Sembrado atómico y recreación de doiceladev.sqlite (15 tablas desde corpus/*.json)
pnpm --filter backend seed:doiceladev

# 2. Agregar librerías con aislamiento
pnpm --filter backend add <paquete>
pnpm --filter web add <paquete>

# 3. Comprobación estricta de tipos en todo el monorepo
pnpm -r typecheck

# 4. Formato y linting
pnpm run lint
```

---

## 6. Anti-Patrones Prohibidos

| Anti-Patrón | Por qué está prohibido | Solución Correcta |
|---|---|---|
| Usar lenguaje publicitario o auto-calificativos en títulos (*"el mejor"*, *"la definitiva"*, *"profesional"*, *"guía maestra"*) | Resta seriedad, rigor técnico y credibilidad editorial. | Usar títulos puramente técnicos (*"De X a Y"*, *"Arquitectura de..."*) y demostrar el nivel en el contenido, trade-offs y métricas objetivas. |
| Incluir meta-etiquetas de audiencia (*"para reclutadores"*, *"para principiantes"*) | Se percibe artificial, amateur y rompe la elegancia editorial. | Usar encabezados universales (*"Resumen Ejecutivo"*, *"Modelo Conceptual"*). |
| Redactar exclusivamente para expertos o solo para novatos | Aleja a estudiantes o aburre a ingenieros experimentados. | Aplicar el enfoque multinivel: analogía didáctica + resumen ejecutivo + bajo nivel. |
| Crear una tabla genérica con discriminador de categoría | Crea columnas vacías y rompe el modelo relacional a medida que el dominio crece. | Mantener entidades especializadas por submódulo. |
| Inyectar repositorios sin `'doiceladevConnection'` | Conecta a la base de datos equivocada. | Usar `@InjectRepository(Entity, 'doiceladevConnection')`. |
| Mezclar tipos de artículos con entidades de `kartex` o `portfolio` | Rompe el principio de cajas negras. | Mantener las entidades dentro de `backend/src/doiceladev/<modulo>/entities/`. |
| Hardcodear datos o autores en el frontend Next.js | Aumenta el bundle size, genera inconsistencias y acopla datos con la UI. | Los autores y datos de las 8 categorías provienen 100% de `doiceladev.sqlite` a través de NestJS. |
| Poner datos semilla dentro del archivo `seed-doiceladev.ts` mezclados con código | A medida que crece el contenido, el seeder se convierte en un archivo monstruoso de miles de líneas. | Mantener los datos en `corpus/*.json` y el seeder solo como mecanismo de inserción. |
| Usar emojis decorativos en la UI | Inconsistencia con la estética profesional de DoicelaDev. | Usar tipografía, badges de texto y SVGs para indicadores visuales. |
| Tratar un 404 de contenido editorial como bug de Next.js/middleware | Enmascara la causa raíz: el post o término no está sembrado en `doiceladev.sqlite` local tras un `git pull`. | Correr `pnpm seed:doiceladev` o validar el slug en SQLite antes de tocar cualquier archivo de frontend. |
| Usar o inventar el campo `subCategory` | Introduce conceptos fantasma que no existen en el esquema físico relacional de SQLite. | La taxonomía solo tiene Nivel 1 (Módulo) y Nivel 2 (Categoría `category`). |
| Intentar revivir o consultar atributos de "Nivel 4" (dificultad/severidad/entorno) | El Nivel 4 fue completamente erradicado de la base de datos y del código. | La plataforma opera con una taxonomía canónica de 3 niveles: Nivel 1 (Módulo), Nivel 2 (Categoría) y Nivel 3 (Tags). |
| Cargar fuentes desde Google Fonts o CDNs externos | Genera llamadas de red innecesarias, bloquea la renderización neumórfica y viola la autonomía de caja negra. | Mantener las tipografías variables locales en `(doiceladev)/fonts/` (SIL OFL 1.1) e importar vía `next/font/local`. |
| Usar la palabra "hub" en interfaces, código o docs | Término impreciso, informal y vetado en los estándares del proyecto. | Emplear términos formales y canónicos: **Portal**, **Plataforma**, **Directorio** o **Feed**. |
| Saturar párrafos con código en línea sobre términos del glosario, marcas o negritas en prosa y primera columna de tablas | Choca visualmente con `GlossaryTermPopover` (subrayado punteado azul) y duplica el estilo automático `first:font-mono first:font-semibold` de `TableBlock`. | Dejar términos del glosario, marcas y primera columna de tablas en texto plano; reservar backticks para comandos/rutas/IPs y negritas solo para arranque de listas y métricas. |
| Inflar hilos de `forum` a 30+ KB o fabricar respuestas de usuarios ficticios | Entierra la encuesta (`ForumPollCard`) y el formulario de participación debajo de un ensayo cerrado y destruye la autenticidad del foro. | Mantener el planteamiento en ~7–10 KB con 4–5 preguntas concretas, 4–5 opciones en la encuesta (referenciada como encuesta inferior) y únicamente respuestas reales o postura inicial del autor. |

---

## 7. Sincronización y Mantenimiento Continuo de la Documentación (`docs/`)

* **Actualización Mandatoria ante Cambios:** Cada vez que se agreguen, modifiquen, refactoricen o eliminen submódulos, controladores, servicios, endpoints REST, entidades TypeORM, esquemas en `doiceladev.sqlite`, datasets en `corpus/*.json` o componentes/rutas de Next.js, es **obligatorio actualizar la documentación técnica correspondiente en `docs/05-doiceladev/`**.
* **Gestión Documental Proactiva:** Se autoriza crear nuevos archivos `.md`, estructurar nuevas subcarpetas en `docs/05-doiceladev/` o podar contenido obsoleto, asegurando siempre que la documentación represente con exactitud y profesionalismo el estado real de la plataforma.

---

## 8. Combinar con
* **Infraestructura Global:** `infraestructura-global-jorge-doicela` (para monorepo, pnpm --filter, FSD, proxy Nginx y despliegues).

