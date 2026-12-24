import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin, Star, X } from 'lucide-react';
import { reviewPhotoAlt, type Review } from '../data/reviews';
import { useLanguage } from '../i18n/useLanguage';
import { useHasMounted } from '../lib/hydration';
import { altForSrc } from '../content/photoAlt';

interface ReviewCardProps {
  review: Review;
  featured?: boolean;
  compact?: boolean;
}

export default function ReviewCard({ review, featured = false, compact = false }: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);
  // Whether the text is cut off: first guessed from its length (the same on the server and in the
  // browser), then measured before the card is drawn, and again whenever the card changes width.
  // "Lees meer" sits over the faded end of a cut-off text, so the card is equally tall whatever the
  // guess was: nothing moves when React takes the prerendered page over.
  const [clipped, setClipped] = useState(() => review.text.length > (featured ? 140 : compact ? 175 : 250));
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const hasImages = Boolean(review.images?.length);
  const selectedImage = selectedImageIndex === null ? null : review.images?.[selectedImageIndex];
  const imageCount = review.images?.length ?? 0;
  const { t, language } = useLanguage();
  const hasMounted = useHasMounted();
  // What is in the photo, and whose review it belongs to.
  const photoAlt = (src: string) => {
    const description = altForSrc(src, language) ?? reviewPhotoAlt[src]?.[language];
    return description ? `${description} (${t('shared.projectPhotoFor').toLowerCase()} ${review.name})` : `${t('shared.projectPhotoFor')} ${review.name}`;
  };

  useEffect(() => {
    if (!selectedImage) return undefined;
    const originalOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedImageIndex(null);
      if (event.key === 'ArrowLeft') setSelectedImageIndex((current) => current === null ? null : (current - 1 + imageCount) % imageCount);
      if (event.key === 'ArrowRight') setSelectedImageIndex((current) => current === null ? null : (current + 1) % imageCount);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
      triggerButtonRef.current?.focus();
    };
  }, [imageCount, selectedImage]);

  const navigateLightbox = (direction: number) => {
    setSelectedImageIndex((current) => current === null ? null : (current + direction + imageCount) % imageCount);
  };

  useLayoutEffect(() => {
    const element = textRef.current;
    if (!element || expanded) return undefined;
    const measure = () => setClipped(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [expanded, review.text]);

  return (
    <article className={`dh-review group relative flex h-full flex-col overflow-hidden p-6 sm:p-7 ${featured ? 'md:p-10' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex shrink-0 items-center gap-1 text-c-8b6b45" role="img" aria-label={`${review.rating} ${t('shared.outOfFiveStars')}`}>
          {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={15} className="shrink-0" fill={star <= review.rating ? 'currentColor' : 'none'} strokeWidth={1.6} />)}
        </div>
        <time className="shrink-0 text-[13px] text-c-7d7369">{review.date.replace(/^\d{1,2}\s+/, '')}</time>
      </div>
      <p className="mt-5 text-[13px] font-medium leading-relaxed text-c-7d7369">{review.project}</p>
      <div className={`relative mt-3 ${featured ? 'md:mt-5' : ''}`}>
        {/* Cut off after whole lines (four, or five on the full reviews page) plus a strip for "Lees
            meer"; the last whole line fades out above it. */}
        <p ref={textRef} className={`overflow-hidden text-c-4a4037 print:max-h-none ${expanded ? '' : compact ? 'max-h-[calc(6.5em+1.5rem)]' : featured ? 'max-h-[calc(5.8em+1.5rem)]' : 'max-h-[calc(8.125em+1.5rem)]'} ${featured ? 'font-serif text-[22px] leading-[1.45] text-c-231a12 md:text-[27px]' : 'text-[15px] leading-relaxed'}`}>
          {review.text}
        </p>
        {/* Beside the text rather than in it, so it stays put if find-in-page scrolls the hidden part
            into view; its type size matches the text's, so 1em is one line. Contrast themes drop the
            gradient, so there a plain strip covers the cut line under "Lees meer". On paper the whole
            text is printed. */}
        {!expanded && clipped && <div className={`pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgb(var(--c-fffdf9))_1.5rem,rgb(var(--c-fffdf9)/0))] forced-colors:h-6 forced-colors:[background-color:Canvas] print:hidden ${featured ? 'h-[calc(1.5rem+1.45em)] text-[22px] md:text-[27px]' : 'h-[calc(1.5rem+1.625em)] text-[15px]'}`} aria-hidden="true" />}
        {clipped && (
          // Over the text the button is as tall as its words, so the focus ring stays tight; the
          // area that takes a tap reaches 44px.
          <button type="button" className={`print:hidden ${expanded ? 'relative mt-3 min-h-11 items-center' : "absolute bottom-0 left-0 h-5 items-end before:absolute before:-inset-x-2 before:-top-6 before:bottom-0 before:content-['']"} inline-flex text-[14px] font-medium leading-5 text-c-231a12 underline decoration-c-231a12/30 underline-offset-4 transition-colors hover:decoration-c-231a12`} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            {expanded ? t('shared.readLess') : t('shared.readMore')}
          </button>
        )}
      </div>
      {hasImages && (
        <div className={`mt-7 grid gap-2 ${review.images?.length === 1 ? 'grid-cols-1' : 'grid-cols-[1.45fr_0.8fr] grid-rows-2'}`}>
          {review.images?.map((image, index) => (
            <button key={image} type="button" onClick={(event) => { triggerButtonRef.current = event.currentTarget; setSelectedImageIndex(index); }} className={`overflow-hidden rounded-[3px] bg-c-e9e1d5 focus:outline-none focus:ring-2 focus:ring-c-7a6552 focus:ring-offset-2 ${review.images?.length === 1 ? 'aspect-[16/9]' : index === 0 ? 'row-span-2 aspect-[4/3]' : 'aspect-[4/3]'}`} aria-label={`${t('shared.viewProjectPhoto')} ${index + 1} ${review.name}`}>
              <img loading="lazy" decoding="async" src={image} alt={photoAlt(image)} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]" />
            </button>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-end justify-between gap-4 pt-7">
        <h3 className="font-sans text-[15px] font-semibold leading-tight text-c-231a12">{review.name}</h3>
        {review.city && <p className="flex shrink-0 items-center gap-1.5 text-[13px] text-c-7d7369"><MapPin size={13} aria-hidden="true" />{review.city}</p>}
      </div>
      {hasMounted && createPortal(<AnimatePresence>
        {selectedImage && (
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-c-17110d/95 p-5 sm:p-8" role="dialog" aria-modal="true" aria-label={`${t('shared.enlargedProjectPhoto')} ${review.name}`} onClick={() => setSelectedImageIndex(null)}>
            <button ref={closeButtonRef} type="button" onClick={() => setSelectedImageIndex(null)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-sm bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white sm:right-6 sm:top-6" aria-label={t('shared.closeEnlargedPhoto')}><X size={20} /></button>
            <div className="flex min-h-0 max-w-full flex-col items-center" onClick={(event) => event.stopPropagation()}>
              <m.img initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22 }} src={selectedImage} alt={`${t('shared.enlargedProjectPhoto')} ${review.name}`} width={1400} height={1000} className="max-h-[72vh] max-w-[90vw] object-contain shadow-[0_20px_55px_rgba(0,0,0,0.35)]" />
              <div className="mt-4 flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 text-c-f6f0e8"><div><p className="font-serif text-xl">{t('shared.projectPhotoOf')} {review.name}</p><p className="mt-1 text-sm text-c-d8c7b3">{review.city ?? 'Denra Badkamers'} · {String((selectedImageIndex ?? 0) + 1).padStart(2, '0')} / {String(imageCount).padStart(2, '0')}</p></div>{imageCount > 1 && <div className="flex gap-2"><button type="button" onClick={() => navigateLightbox(-1)} className="flex h-10 w-10 items-center justify-center border border-white/30 text-white hover:bg-white/10" aria-label={t('shared.previousPhoto')}><ArrowLeft size={17} /></button><button type="button" onClick={() => navigateLightbox(1)} className="flex h-10 w-10 items-center justify-center border border-white/30 text-white hover:bg-white/10" aria-label={t('shared.nextPhoto')}><ArrowRight size={17} /></button></div>}</div>
            </div>
          </m.div>
        )}
      </AnimatePresence>, document.body)}
    </article>
  );
}