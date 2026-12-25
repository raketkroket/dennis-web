import React from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../content/SiteContentProvider';
import type { ProjectCategory } from '../../content/defaults';
import { useLanguage } from '../../i18n/useLanguage';
import { fill, useLocalized } from '../../i18n/format';

interface WorkGridProps {
  category: ProjectCategory;
  title: string;
  id: string;
  /** How many jobs to show. */
  limit?: number;
}

/** What the overview calls each kind in its address (see Projecten.tsx). */
const filters: Record<ProjectCategory, string> = { badkamer: 'badkamer', toilet: 'wc', interieur: 'binnen' };

// Finished jobs of one kind, in the grid of the home page: first those picked in the admin (Uitgelicht),
// then those with a client review, the latest in front, then the order of the admin.
export default function WorkGrid({ category, title, id, limit = 6 }: WorkGridProps) {
  const { t } = useLanguage();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  const matching = projects.filter((project) => project.category === category && project.cover);
  // A review is known by its name and its year ("natalie-2019").
  const year = (ref: string | null) => Number(ref?.match(/\d{4}$/)?.[0] ?? 0);
  const shown = [...matching].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || year(b.reviewRef) - year(a.reviewRef)).slice(0, limit);
  if (!shown.length) return null;

  return (
    <section className="st-sec wg" aria-labelledby={`${id}-heading`}>
      <div className="st-wrap">
        <div className="wg-head">
          <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
          <Link to={`/projecten?categorie=${filters[category]}`} className="st-link">{fill(t('site.relatedAll'), { count: matching.length })} <span aria-hidden="true">↗</span></Link>
        </div>
        <ul className="st-works wg-row">
          {shown.map((project, index) => {
            const { image } = project.cover!, ratio = image.width / image.height, name = pick(project.titleNl, project.titleEn);
            // Where it is, when the title does not say so already.
            const place = project.location && !name.includes(project.location) ? `${project.location}. ` : '';
            // Two to a row on a phone: one left over takes the whole width.
            const alone = shown.length % 2 === 1 && index === shown.length - 1;
            return (
              <li key={project.id} className="st-work" data-shape={ratio > 1.1 ? 'landscape' : ratio < 0.9 ? 'portrait' : 'square'}>
                <Link to={`/projecten?project=${project.slug}`}>
                  <span className="st-work-media block">
                    <img src={image.src} srcSet={image.srcSet} sizes={`(min-width: 1440px) 440px, (min-width: 768px) 30vw, ${alone ? 100 : 50}vw`} alt={pick(project.cover!.altNl, project.cover!.altEn)} width={image.width} height={image.height} loading="lazy" decoding="async" />
                  </span>
                  <span className="st-work-cap">
                    <span>
                      <span className="st-work-title block">{name}</span>
                      <span className="st-work-meta">{place}{pick(project.summaryNl, project.summaryEn)}</span>
                    </span>
                    <span className="st-arrow" aria-hidden="true">↗</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
