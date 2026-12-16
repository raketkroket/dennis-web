import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { useLocalized } from '../../i18n/format';
import { useSiteContent } from '../../content/SiteContentProvider';

// Real projects, chosen in the admin (Uitgelicht), laid out like a magazine spread.
// Each photo keeps its own orientation; the large portrait slots are trimmed to 4:5 at most.
const largeSlots = new Set([0, 3]);
const sizes = [
  '(min-width: 1024px) 34vw, (min-width: 768px) 48vw, 100vw',
  '(min-width: 1024px) 27vw, (min-width: 768px) 40vw, 74vw',
  '(min-width: 1024px) 20vw, (min-width: 768px) 32vw, 64vw',
  '(min-width: 1024px) 34vw, (min-width: 768px) 48vw, 100vw',
  '(min-width: 1024px) 27vw, (min-width: 768px) 40vw, 74vw',
  '(min-width: 1024px) 27vw, (min-width: 768px) 40vw, 100vw',
];

export default function HomeProjects() {
  const { t } = useLanguage();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  const works = projects.filter((project) => project.isFeatured && project.cover).slice(0, 6);
  if (works.length === 0) return null;
  const category = (value: string) => value === 'toilet' ? t('studio.catToilet') : value === 'interieur' ? t('studio.catInterior') : t('studio.catBathroom');

  return (
    <section className="st-sec pt-0" aria-labelledby="st-works-title">
      <div className="st-wrap">
        <div className="st-grid items-end gap-y-6 border-t border-c-272521/15 pt-8">
          <p className="st-label col-span-12 md:col-span-3">{t('studio.projectsLabel')}</p>
          <h2 id="st-works-title" className="st-h2 col-span-12 md:col-span-6">{t('studio.projectsTitle')}</h2>
          <Link to="/projecten" className="st-link col-span-12 justify-self-start text-[14px] md:col-span-3 md:justify-self-end">{t('studio.projectsAll')} <span aria-hidden="true">↗</span></Link>
        </div>

        <div className="st-works mt-14 md:mt-20">
          {works.map((project, index) => {
            const cover = project.cover!;
            const { width, height } = cover.image;
            const ratio = width / height;
            const shape = ratio > 1.1 ? 'landscape' : ratio < 0.9 ? 'portrait' : 'square';
            const shown = largeSlots.has(index) && shape === 'portrait' ? Math.max(ratio, 0.8) : ratio;
            const title = pick(project.titleNl, project.titleEn);
            return (
              <article key={project.id} className="st-work" data-shape={shape}>
                <Link to={`/projecten?project=${project.slug}`} aria-label={`${title}, ${t('studio.viewProject').toLowerCase()}`}>
                  <div className="st-work-media" style={{ aspectRatio: String(shown) }}>
                    <img src={cover.image.src} srcSet={cover.image.srcSet} sizes={sizes[index]} alt={pick(cover.altNl, cover.altEn)} width={width} height={height} loading="lazy" decoding="async" />
                  </div>
                  <div className="st-work-cap">
                    <div>
                      <h3 className="st-work-title">{title}</h3>
                      <p className="st-work-meta">
                        <span data-k={t('studio.capKind')}>{category(project.category)}</span>
                        {project.location && <span data-k={t('studio.capPlace')}>{project.location}</span>}
                      </p>
                    </div>
                    <span className="st-arrow" aria-hidden="true">↗</span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
