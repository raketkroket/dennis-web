import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { useLocalized } from '../../i18n/format';
import { useSiteContent } from '../../content/SiteContentProvider';

// One real project across the full width of the screen, with its caption centred below.
const bandSlug = 'binnenrenovatie-almere-stad-33';

export default function HomeBand() {
  const { t } = useLanguage();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  const project = projects.find((candidate) => candidate.slug === bandSlug && candidate.cover);
  if (!project?.cover) return null;
  const { image } = project.cover;
  return (
    <section className="st-band" aria-label={pick(project.titleNl, project.titleEn)}>
      <Link to={`/projecten?project=${project.slug}`} className="block">
        <div className="st-band-media">
          <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt={pick(project.cover.altNl, project.cover.altEn)} width={image.width} height={image.height} loading="lazy" decoding="async" />
        </div>
        <p className="st-band-cap">
          <span className="st-serif text-[1.35rem]">{pick(project.titleNl, project.titleEn)}</span>
          <span className="st-small">{pick(project.summaryNl, project.summaryEn)}</span>
          <span className="st-link mt-1 text-[13px]">{t('studio.viewProject')} <span aria-hidden="true">↗</span></span>
        </p>
      </Link>
    </section>
  );
}
