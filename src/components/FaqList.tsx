import React from 'react';
import type { FaqPage } from '../content/defaults';
import { useFaqItems, type FaqItem } from '../content/useFaqItems';
import { useLanguage } from '../i18n/useLanguage';
import { useLocalized } from '../i18n/format';

/** The studio list of questions: each folds open and shut, and its answer is in the HTML while shut. */
export function FaqDetails({ items, className = '' }: { items: FaqItem[]; className?: string }) {
  const pick = useLocalized();
  return (
    <div className={`st-faq ${className}`.trim()}>
      {items.map((faq) => (
        <details key={faq.id}>
          <summary>
            <h3 className="st-serif">{pick(faq.questionNl, faq.questionEn)}</h3>
            <span aria-hidden="true" className="st-faq-mark" />
          </summary>
          <p className="st-text">{pick(faq.answerNl, faq.answerEn)}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * Frequently asked questions as managed in the admin (Website aanpassen →
 * Veelgestelde vragen). Answers are in the HTML even while folded shut.
 */
export default function FaqList({ pages, id, studio = false }: { pages: FaqPage[]; id: string; studio?: boolean }) {
  const { t } = useLanguage();
  const pick = useLocalized();
  const items = useFaqItems(pages);
  if (!items.length) return null;

  if (studio) {
    return (
      <section className="st-sec !pt-0" aria-labelledby={`${id}-heading`}>
        <div className="st-wrap st-grid gap-y-10 border-t border-c-272521/15 pt-10 md:pt-14">
          <div className="col-span-12 md:col-span-4">
            <p className="st-label">{t('site.faqLabel')}</p>
            <h2 id={`${id}-heading`} className="st-h2 mt-6">{t('site.faqTitle')}</h2>
          </div>
          <FaqDetails items={items} className="col-span-12 md:col-start-6 md:col-span-7" />
        </div>
      </section>
    );
  }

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
