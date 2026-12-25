import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../content/SiteContentProvider';
import { useLanguage } from '../../i18n/useLanguage';
import { fill, useLocalized } from '../../i18n/format';
import { formatEuro, formatNumber, optionGroups, optionsForRoom, type CalculatorOption, type RoomType } from '../../lib/calculator';
import ServicePhoto from './ServicePhoto';

interface PriceGroupProps {
  id: string;
  title: string;
  alt: string;
  options: CalculatorOption[];
  /** On a phone the prices fold away under their picture; this group starts open. */
  first: boolean;
}

/** One kind of work: a picture of it being done and what each option costs. */
function PriceGroup({ id, title, alt, options, first }: PriceGroupProps) {
  const { t, language } = useLanguage();
  const pick = useLocalized();
  const [open, setOpen] = useState(first);
  const euro = (value: number) => formatEuro(value, language);

  return (
    <div className="pl-group" data-open={open || undefined}>
      <div className="pl-front">
        <div className="pl-view"><ServicePhoto name={`prijs-${id}`} ratio={4 / 3} sizes="(min-width: 768px) 46vw, 100vw" alt={alt} /></div>
        <div className="pl-name">
          <h4 id={`prijs-${id}`}>{title}</h4>
          <span className="pl-from">{t('site.calcFrom')} {euro(Math.min(...options.map((option) => option.price)))}</span>
        </div>
        <button type="button" className="pl-toggle" aria-expanded={open} aria-controls={`prijzen-${id}`} aria-labelledby={`prijs-${id}`} onClick={() => setOpen(!open)} />
      </div>
      <div id={`prijzen-${id}`} className="pl-fold">
        <table className="pl-table" aria-labelledby={`prijs-${id}`}>
          <tbody>
            {options.map((option) => {
              const note = pick(option.noteNl, option.noteEn);
              return (
                <tr key={option.id}>
                  <th scope="row">
                    {pick(option.labelNl, option.labelEn)}
                    <span>{pick(option.includedNl, option.includedEn)}{note && ` ${note}`}</span>
                  </th>
                  <td>+ {euro(option.price)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * The calculator's prices as a readable list: the base price, the price of extra square metres and every
 * option with what it includes. Read from the same settings as the calculator, so it changes with them.
 */
export default function PriceList({ roomType, id, title }: { roomType: RoomType; id: string; title: string }) {
  const { t, language } = useLanguage();
  const pick = useLocalized();
  const { calculator } = useSiteContent();
  const room = calculator.rooms.find((each) => each.isActive && each.roomType === roomType);
  if (!room) return null;
  const options = optionsForRoom(calculator, roomType);
  const euro = (value: number) => formatEuro(value, language);
  const area = (value: number) => formatNumber(value, language);
  const tiers = [...room.tiers].sort((first, second) => first.fromArea - second.fromArea);
  const alts = t('costPage.priceAlts').split('|');
  const groups = optionGroups
    .map((group, index) => ({ ...group, alt: alts[index] ?? '', members: options.filter((option) => option.group === group.id) }))
    .filter((group) => group.members.length);

  return (
    <section id={id} className="st-sec pl" aria-labelledby={`${id}-heading`}>
      <div className="st-wrap pl-top">
        <div>
          <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
          <p className="st-text">{t('site.priceIntro')}</p>
        </div>
        <div className="pl-base">
          <h3>{pick(room.descriptionNl, room.descriptionEn)}</h3>
          <p className="sv-figure">
            <span>{t('site.calcFrom')}</span>
            <strong>{euro(room.basePrice)}</strong>
            <span>{fill(t('site.calcUpTo'), { area: area(room.includedArea) })}, {t('configurator.includingVat')}</span>
          </p>
          <ul>
            {tiers.map((tier, index) => (
              <li key={tier.fromArea}>
                {tiers[index + 1]
                  ? fill(t('site.priceTierBetween'), { from: area(tier.fromArea), to: area(tiers[index + 1].fromArea), rate: euro(tier.ratePerM2) })
                  : fill(t('site.priceTierFrom'), { from: area(tier.fromArea), rate: euro(tier.ratePerM2) })}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <h3 className="st-wrap pl-more">{t('site.priceOptionsTitle')}</h3>
      <div className="st-wrap">
        {groups.map((group, index) => (
          <PriceGroup key={group.id} id={group.id} title={pick(group.labelNl, group.labelEn)} alt={group.alt} options={group.members} first={!index} />
        ))}
      </div>
      <div className="st-wrap pl-end">
        <p className="pl-note">{t('costPage.photoNote')}</p>
        <div>
          <p className="pl-foot">{t('site.priceFootnote')}</p>
          <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
