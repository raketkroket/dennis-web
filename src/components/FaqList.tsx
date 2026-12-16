import React from 'react';
import { useSiteContent } from '../content/SiteContentProvider';
import type { FaqPage } from '../content/defaults';
import { useLanguage } from '../i18n/useLanguage';
import { useLocalized } from '../i18n/format';

/**
 * Frequently asked questions as managed in the admin (Website aanpassen →
 * Veelgestelde vragen). Answers are in the HTML even while folded shut.
 */
export default function FaqList({ pages, id }: { pages: FaqPage[]; id: string }) {
  const { t } = useLanguage();
  const pick = useLocalized();
  const { faqs } = useSiteContent();
  const items = faqs
    .filter((faq) => faq.isVisible && pages.includes(faq.page))
    .sort((first, second) => pages.indexOf(first.page) - pages.indexOf(second.page) || first.sortOrder - second.sortOrder);
  if (!items.length) return null;

  return (
    <section className="dh-shade dh-sec" aria-labelledby={`${id}-heading`}>
      <div className="dh-wrap grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <span className="dh-kicker">{t('site.faqLabel')}</span>
          <h2 id={`${id}-heading`} className="dh-title lg:sticky lg:top-[calc(var(--header-height)+32px)]">{t('site.faqTitle')}</h2>
        </div>
        <div className="dh-faq border-t border-c-231a12/10">
          {items.map((faq) => (
            <details key={faq.id}>
              <summary>
                <h3 className="q">{pick(faq.questionNl, faq.questionEn)}</h3>
                <span aria-hidden="true" className="pm" />
              </summary>
              <p className="a">{pick(faq.answerNl, faq.answerEn)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
