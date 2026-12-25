import React from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../content/SiteContentProvider';
import { useLanguage } from '../../i18n/useLanguage';
import { fill, useLocalized } from '../../i18n/format';
import { formatEuro, formatNumber, optionGroups, optionsForRoom, type RoomType } from '../../lib/calculator';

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

  return (
    <section id={id} className="st-sec pl" aria-labelledby={`${id}-heading`}>
      <div className="st-wrap pl-grid">
        <div className="pl-side">
          <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
          <p className="st-text">{t('site.priceIntro')}</p>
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
        <div>
          <table className="pl-table">
            <caption>{t('site.priceOptionsTitle')}</caption>
            <thead><tr><th scope="col">{t('site.priceColumnOption')}</th><th scope="col">{t('site.priceColumnPrice')}</th></tr></thead>
            {optionGroups.map((group) => {
              const members = options.filter((option) => option.group === group.id);
              if (!members.length) return null;
              return (
                <tbody key={group.id}>
                  <tr><th scope="rowgroup" colSpan={2}>{pick(group.labelNl, group.labelEn)}</th></tr>
                  {members.map((option) => {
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
              );
            })}
          </table>
          <p className="pl-foot">{t('site.priceFootnote')}</p>
          <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
