import React, { useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin, X } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppButton from '../components/WhatsAppButton';
import ServiceLinks from '../components/ServiceLinks';
import { track } from '../lib/analytics';
import { useSiteContent } from '../content/SiteContentProvider';
import { useLocalized } from '../i18n/format';
import { useLanguage } from '../i18n/useLanguage';
import { useHasMounted, useStartedOnClient } from '../lib/hydration';

interface Project {
  id: string;
  slug: string;
  title: string;
  category: 'Badkamer' | 'WC' | 'Binnen';
  image: string;
  srcSet?: string;
  alt: string;
  desc: string;
  location?: string;
}

const categories = ['Alle', 'Badkamer', 'WC', 'Binnen'];

const gridVariant = (index: number) => {
  const variants = [
    'lg:col-span-7 aspect-[16/11]',
    'lg:col-span-5 aspect-[4/3]',
    'lg:col-span-5 aspect-[3/4] sm:aspect-[4/3]',
    'lg:col-span-4 aspect-[4/3]',
    'lg:col-span-8 aspect-[16/10]',
  ];
  return variants[index % variants.length];
};

export default function Projecten() {
  const { t } = useLanguage();
  // First page load: show the prerendered content at once; animate on later visits.
  const animateIn = useStartedOnClient();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  // Projects as Dennis manages them in the admin, in his order.
  const allProjects = useMemo<Project[]>(() => projects.filter((project) => project.cover).map((project) => ({
    id: project.id,
    slug: project.slug,
    title: pick(project.titleNl, project.titleEn),
    category: project.category === 'badkamer' ? 'Badkamer' : project.category === 'toilet' ? 'WC' : 'Binnen',
    image: project.cover?.image.src ?? '',
    srcSet: project.cover?.image.srcSet,
    alt: project.cover ? pick(project.cover.altNl, project.cover.altEn) : '',
    desc: pick(project.summaryNl, project.summaryEn),
    location: project.location ?? undefined,
  })), [projects, pick]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // The chosen category and the open project are in the address (/projecten?categorie=wc and
  // ?project=badkamer-almere-26): a link opens a project, Back closes it and returns to the same
  // list, and once a project is closed nothing reopens it, whatever loads later or whichever
  // language is chosen. Read once React has taken the page over: the prerendered page shows all
  // projects and no open one.
  const hasMounted = useHasMounted();
  const categoryParam = hasMounted ? searchParams.get('categorie') : null;
  const activeCategory = categories.find((category) => category !== 'Alle' && category.toLowerCase() === categoryParam) ?? 'Alle';
  const selectedSlug = hasMounted ? searchParams.get('project') : null;
  const openedHere = (location.state as { projectOpenedHere?: boolean } | null)?.projectOpenedHere === true;
  const filtered = useMemo(() => allProjects.filter((project) => activeCategory === 'Alle' || project.category === activeCategory), [allProjects, activeCategory]);
  const selectedProject = selectedSlug === null ? null : allProjects.find((project) => project.slug === selectedSlug) ?? null;
  // The dialog browses the chosen category. An address that opens a project outside it (typed or
  // edited by hand) shows all projects instead, so the dialog keeps to one list while the visitor
  // browses, and closing finds the card of the project last shown in the grid.
  const outsideCategory = selectedProject !== null && !filtered.some((project) => project.slug === selectedProject.slug);
  // What the next address is built on. Such a category is dropped from the address (below); until the
  // page on screen has caught up with that, every step leaves it out already.
  const addressParams = () => {
    const next = new URLSearchParams(searchParams);
    if (outsideCategory) next.delete('categorie');
    return next;
  };
  const setActiveCategory = (category: string) => {
    const next = addressParams();
    if (category === 'Alle') next.delete('categorie');
    else next.set('categorie', category.toLowerCase());
    setSearchParams(next, { replace: true, state: location.state });
  };
  // Whether the project is opened: not when its opening is already on its way.
  const showProject = (slug: string, browsing = false) => {
    const next = addressParams();
    next.set('project', slug);
    if (browsing) {
      // Browsing in the dialog replaces the step that opened it.
      setSearchParams(next, { replace: true, state: location.state });
      return true;
    }
    // The page on screen trails the address by a moment (App.tsx): a project on its way is in the
    // address but not yet shown. A second click or tap must not add a second step, or closing would
    // step back onto the same project.
    const onItsWay = new URLSearchParams(window.location.search).get('project');
    if (onItsWay === slug) return false;
    // Opening adds a step to the history, so Back closes the project again. Compared is the address
    // this page was given: selectedSlug is still empty in the moment React takes the page over, and
    // a click then would replace the visitor's only step, so that the project could not be closed.
    setSearchParams(next, { replace: onItsWay !== null && onItsWay !== searchParams.get('project'), state: { projectOpenedHere: true } });
    return true;
  };
  // A close already under way: a second one would step back twice, off the page. It ends as soon as
  // the next step is shown, also one that shows the same project.
  const closing = useRef(false);
  useEffect(() => { closing.current = false; }, [location.key]);
  const closeProject = () => {
    if (closing.current) return;
    if (openedHere) {
      closing.current = true;
      navigate(-1);
      return;
    }
    const next = addressParams();
    next.delete('project');
    setSearchParams(next, { replace: true });
  };

  const categoryLabel = (category: string) => category === 'Badkamer' ? t('portfolioPage.bathroom') : category === 'WC' ? t('portfolioPage.toilet') : t('portfolioPage.interior');
  const projectTitle = (project: Project) => project.title;
  const projectDescription = (project: Project) => project.desc;

  // Such a category leaves the address; the step is replaced, so Back still leaves the page.
  useEffect(() => {
    if (!outsideCategory) return;
    const next = new URLSearchParams(searchParams);
    next.delete('categorie');
    setSearchParams(next, { replace: true, state: location.state });
  }, [outsideCategory, searchParams, setSearchParams, location.state]);
  const browseList = outsideCategory ? allProjects : filtered;
  const selectedIndex = selectedProject ? browseList.findIndex((project) => project.slug === selectedProject.slug) : -1;
  const navigateLightbox = (direction: number) => {
    if (selectedIndex < 0) return;
    showProject(browseList[(selectedIndex + direction + browseList.length) % browseList.length].slug, true);
  };
  // The keys use the latest list, position and address without reopening the dialog.
  const navigateRef = useRef(navigateLightbox);
  navigateRef.current = navigateLightbox;
  const closeRef = useRef(closeProject);
  closeRef.current = closeProject;
  const shownSlug = useRef<string | null>(null);
  shownSlug.current = selectedProject?.slug ?? shownSlug.current;

  // While a project is open the rest of the page is out of reach: Tab and Shift+Tab go round the
  // dialog's own buttons. On closing, focus goes back to the button that opened it, or, when the
  // visitor looked further or came in through a link, to the card of the project last shown.
  const open = selectedProject !== null;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return undefined;
    const originalOverflow = document.body.style.overflow;
    const others = [...(dialog.parentElement?.children ?? [])].filter((element) => element !== dialog);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      else if (event.key === 'ArrowLeft') navigateRef.current(-1);
      else if (event.key === 'ArrowRight') navigateRef.current(1);
      else if (event.key === 'Tab') {
        const stops = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')];
        const first = stops[0];
        const last = stops[stops.length - 1];
        const inside = dialog.contains(document.activeElement);
        if (event.shiftKey && (!inside || document.activeElement === first)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.body.style.overflow = 'hidden';
    others.forEach((element) => element.setAttribute('inert', ''));
    window.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = originalOverflow;
      others.forEach((element) => element.removeAttribute('inert'));
      window.removeEventListener('keydown', onKeyDown);
      const slug = shownSlug.current;
      const trigger = triggerButtonRef.current;
      const card = slug ? document.querySelector<HTMLElement>(`[data-project="${CSS.escape(slug)}"]`) : null;
      const target = trigger?.isConnected && trigger.dataset.project === slug ? trigger : card ?? document.getElementById('main');
      triggerButtonRef.current = null;
      if (!target) return;
      // Smooth scrolling still holds the page for a moment after the dialog lets go of it, so the
      // card is scrolled into view a frame later, at once: after a linked project it can be far down.
      target.focus({ preventScroll: true });
      requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest', behavior: 'instant' as ScrollBehavior }));
    };
  }, [open]);

  const browseCategory = (category: string) => {
    setActiveCategory(category);
    document.getElementById('projecten-grid-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <section className="denra-portfolio-hero pt-36 pb-16 lg:pt-44 lg:pb-20" aria-label={t('portfolioPage.heroAria')}>
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <m.div
              initial={animateIn && { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="border-b border-c-7a6552/20 pb-12 text-center lg:pb-16"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-center gap-3 mb-7"><span className="denra-line" /><span className="denra-label">{t('portfolioPage.label')}</span><span className="denra-line" /></div>
                <p className="denra-label mb-4">{t('portfolioPage.eyebrow')}</p>
                <h1 className="mx-auto max-w-3xl font-serif text-5xl font-semibold leading-[0.9] text-c-231a12 sm:text-6xl lg:text-7xl">{t('portfolioPage.title').split('|')[0]}<br />{t('portfolioPage.title').split('|')[1]}</h1>
                <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-c-5f544a">{t('portfolioPage.description')}</p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><button type="button" onClick={() => browseCategory('Badkamer')} className="denra-button-primary">{t('portfolioPage.bathrooms')} <ArrowRight size={16} /></button><button type="button" onClick={() => browseCategory('WC')} className="denra-portfolio-hero-action">{t('portfolioPage.toilets')} <ArrowRight size={16} /></button></div>
              </div>
              <div className="mx-auto mt-10 flex max-w-lg flex-wrap justify-center gap-x-6 gap-y-2 border-t border-c-7a6552/20 pt-5 text-xs uppercase tracking-[0.14em] text-c-5f544a">
                <span><strong className="mr-1 font-medium text-c-231a12">{allProjects.length}</strong>{t('portfolioPage.projects')}</span><span>{t('portfolioPage.bathroom')}</span><span>{t('portfolioPage.toilet')}</span><span>{t('portfolioPage.interior')}</span>
              </div>
            </m.div>
          </div>
        </section>

        <section className="denra-portfolio-content py-12 lg:py-16" aria-labelledby="projecten-grid-heading">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="denra-portfolio-toolbar mb-14">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0"><p className="denra-label mb-3">{t('portfolioPage.browse')}</p><div className="flex flex-wrap gap-2" role="group" aria-label={t('portfolioPage.filterAria')}>{categories.map((category) => <button key={category} type="button" onClick={() => setActiveCategory(category)} aria-pressed={activeCategory === category} className={`denra-portfolio-filter ${activeCategory === category ? 'is-active' : ''}`}>{category === 'Alle' ? t('portfolioPage.all') : category === 'Badkamer' ? t('portfolioPage.bathroomsPlural') : categoryLabel(category)}</button>)}</div></div>
                
              </div>
              <p className="mt-6 border-t border-c-7a6552/15 pt-4 text-sm text-c-71665b">{filtered.length} {filtered.length === 1 ? t('portfolioPage.project') : t('portfolioPage.projectsPlural')} {t('portfolioPage.selected')}</p>
            </div>

            <h2 id="projecten-grid-heading" className="sr-only">{t('portfolioPage.overview')}</h2>
            {filtered.length > 0 ? <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-16">
              {filtered.map((project, index) => (
                <m.article
                  key={project.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className={`group min-w-0 sm:col-span-1 ${index % 5 === 0 ? 'denra-project-featured sm:col-span-2' : ''} ${gridVariant(index)}`}
                >
                  <button
                    type="button"
                    className={`denra-project-image relative mb-4 block w-full overflow-hidden rounded-sm border border-c-cdb99f/75 bg-c-f3ebdf ${gridVariant(index)} focus:outline-none focus:ring-2 focus:ring-c-7a6552 focus:ring-offset-2`}
                    data-project={project.slug}
                    onClick={(event) => { triggerButtonRef.current = event.currentTarget; if (showProject(project.slug)) track('project_view', { project: project.id, category: project.category }); }}
                    aria-label={`${t('portfolioPage.viewPhoto')} ${projectTitle(project)}`}
                  >
                    <img
                      src={project.image}
                      srcSet={project.srcSet}
                      sizes="(min-width: 1024px) 60vw, (min-width: 640px) 50vw, 100vw"
                      alt={project.alt || projectTitle(project)}
                      width={800}
                      height={600}
                      loading={index < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                    />
                    <span className="denra-project-overlay">{t('portfolioPage.viewProject')} <ArrowRight size={14} /></span>
                  </button>
                  <div className="denra-project-info min-w-0 px-0.5">
                    <div className="mb-2 flex items-center justify-between gap-3 text-[10px] font-medium uppercase tracking-[0.16em] text-c-7a6552"><span>{String(index + 1).padStart(2, '0')} / {String(filtered.length).padStart(2, '0')}</span><span>{categoryLabel(project.category)}</span></div>
                    <h3 className="break-words font-serif text-2xl font-semibold leading-tight text-c-231a12 transition-colors duration-200 group-hover:text-c-7a6552 md:text-[1.75rem]">{projectTitle(project)}</h3>
                    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-c-6b5d50">{project.location && <span className="flex min-w-0 items-center gap-1"><MapPin size={14} aria-hidden="true" /><span className="break-words">{project.location}</span></span>}</div>
                    <p className="mt-3 max-w-md break-words text-sm leading-relaxed text-c-71665b">{projectDescription(project)}</p>
                    <button type="button" data-project={project.slug} onClick={(event) => { triggerButtonRef.current = event.currentTarget; if (showProject(project.slug)) track('project_view', { project: project.id, category: project.category }); }} className="denra-project-link">{t('portfolioPage.viewProject')} <ArrowRight size={15} /></button>
                  </div>
                </m.article>
              ))}
            </div> : <div className="border-y border-c-7a6552/20 py-14 text-center"><h3 className="font-serif text-2xl font-semibold text-c-231a12">{t('portfolioPage.noProjects')}</h3><p className="mt-2 text-sm text-c-5f544a">{t('portfolioPage.withinSelection')}</p><button type="button" onClick={() => setActiveCategory('Alle')} className="mt-5 border-b border-c-7a6552/50 pb-1 text-sm font-medium text-c-231a12">{t('portfolioPage.clearFilters')}</button></div>}
          </div>
        </section>
        <section className="bg-c-231a12 py-20 text-c-f6f0e8 lg:py-24"><div className="max-w-7xl mx-auto px-6 lg:px-8"><div className="max-w-3xl"><p className="denra-label !text-c-d8c7b3 mb-5">{t('portfolioPage.ctaEyebrow')}</p><h2 className="font-serif text-4xl font-semibold leading-[0.95] sm:text-5xl">{t('portfolioPage.ctaTitle').split('|')[0]}<br />{t('portfolioPage.ctaTitle').split('|')[1]}</h2><p className="mt-6 max-w-xl leading-relaxed text-c-ddd3c5">{t('portfolioPage.ctaDescription')}</p><div className="mt-8 flex flex-col gap-3 sm:flex-row"><a href="/contact" className="denra-button-secondary border-c-f6f0e8/45 !bg-c-f6f0e8 !text-c-231a12 hover:!bg-c-e5dbcd">{t('portfolioPage.consultation')} <ArrowRight size={16} /></a><a href="/configurator" className="denra-button-secondary border-c-f6f0e8/45 !text-c-f6f0e8 hover:bg-c-f6f0e8/10">{t('portfolioPage.calculate')}</a></div><ServiceLinks /></div></div></section>
      </main>
      {selectedProject && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          ref={dialogRef}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-c-17110d/95 p-5 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={t('portfolioPage.dialog')}
          onClick={(event) => { if (event.target === event.currentTarget) closeProject(); }}
        >
          <button
            type="button"
            ref={closeButtonRef}
            className="absolute right-4 top-4 sm:right-6 sm:top-6 flex h-11 w-11 items-center justify-center rounded-sm bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
            onClick={(event) => { event.stopPropagation(); closeProject(); }}
            aria-label={t('portfolioPage.closeDialog')}
          >
            <X size={20} />
          </button>
          <div className="flex min-h-0 max-w-full flex-col items-center" onClick={(event) => event.stopPropagation()}><m.img initial={animateIn && { opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22 }} src={selectedProject.image} alt={selectedProject.alt || projectTitle(selectedProject)} width={1400} height={1000} className="max-h-[72vh] max-w-[90vw] object-contain shadow-[0_20px_55px_rgba(0,0,0,0.35)]" /><div className="mt-4 flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 text-c-f6f0e8"><div><p className="font-serif text-xl">{projectTitle(selectedProject)}</p><p className="mt-1 text-sm text-c-d8c7b3">{selectedProject.location && <>{selectedProject.location} · </>}{String(selectedIndex + 1).padStart(2, '0')} / {String(browseList.length).padStart(2, '0')}</p></div><div className="flex gap-2"><button type="button" onClick={() => navigateLightbox(-1)} className="flex h-10 w-10 items-center justify-center border border-white/30 text-white hover:bg-white/10" aria-label={t('portfolioPage.previous')}><ArrowLeft size={17} /></button><button type="button" onClick={() => navigateLightbox(1)} className="flex h-10 w-10 items-center justify-center border border-white/30 text-white hover:bg-white/10" aria-label={t('portfolioPage.next')}><ArrowRight size={17} /></button></div></div></div>
        </m.div>
      )}
      <Footer />
      <WhatsAppButton />
    </>
  );
}