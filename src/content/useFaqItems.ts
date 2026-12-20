import { useSiteContent } from './SiteContentProvider';
import type { FaqPage } from './defaults';

/** The visible questions for the given admin pages, in the admin's order. */
export function useFaqItems(pages: FaqPage[]) {
  const { faqs } = useSiteContent();
  return faqs
    .filter((faq) => faq.isVisible && pages.includes(faq.page))
    .sort((first, second) => pages.indexOf(first.page) - pages.indexOf(second.page) || first.sortOrder - second.sortOrder);
}

export type FaqItem = ReturnType<typeof useFaqItems>[number];
