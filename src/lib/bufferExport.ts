import type { Week } from './contentWeek';
export type Placement = { day: number; image: string; time: string };
export function bufferCsv(week: Week, items: Placement[]) {
  // One image per post, UTF-8. Never include instructions, approvals or customer records.
  if (!items.length || items.length > 5) throw Error('Kies minstens één bericht met foto.');
  const fields = ['Text,Image URL,Tags,Posting Time'];
  const quoted = (s:string) => '"' + s.replaceAll('"', '""') + '"';
  const seen = new Set<number>();
  for (const { day, image, time } of items) {
    if (![0,1,3,4,5].includes(day) || !week.approved[day] || seen.has(day)) throw Error('Controleer de goedkeuring en de gekozen dagen.');
    seen.add(day);
    const photo = new URL(image, 'https://denrabadkamers.nl');
    if (photo.origin !== 'https://denrabadkamers.nl' || !/^\/assets\/[^/]+\.jpe?g$/i.test(photo.pathname) || photo.search || photo.hash)
      throw Error('Kies een foto van de DENRA-website.');
    const text = week.posts[day].caption.trim();
    if (!text || /^[=+\-@＝＋－＠]/.test(text)) throw Error('Begin ieder bericht met een woord of emoji en keur het opnieuw goed.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error('Controleer de tijd bij elk bericht.');
    const date = new Date(week.monday + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + day);
    fields.push([text, photo.href, '', date.toISOString().slice(0,10) + ' ' + time].map(quoted).join(','));
  }
  return fields.join('\r\n') + '\r\n';
}
