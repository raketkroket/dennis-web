export type Post = { title: string; caption: string; visual: string };
export type Plan = { monday: string; posts: Post[]; blog: string };
export type Week = Plan & { approved: boolean[]; revision: number };
export const initialMonday = '2026-12-28';

export function plusDays(iso: string, days: number) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function validMonday(value: unknown): value is string {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  return new Date(value + 'T12:00:00Z').getUTCDay() === 1 && plusDays(value, 0) === value;
}

export function currentMonday(date = new Date()) {
  const iso = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  // Sunday is our planning day for next week.
  return plusDays(iso, 1 - new Date(iso + 'T12:00:00Z').getUTCDay());
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Onbekend formaat.');
  return value as Record<string, unknown>;
}

function field(value: unknown, length: number, label: string) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\u0000') || value.length > length)
    throw Error(label + ' moet 1 tot ' + length + ' tekens bevatten.');
  return value;
}

// An imported file may supply text, never approval, URLs to fetch or server state.
export function readPlan(raw: unknown): Plan {
  const { monday, posts, blog } = record(raw);
  if (!validMonday(monday)) throw Error('Kies een maandag in het formaat JJJJ-MM-DD.');
  if (!Array.isArray(posts) || posts.length !== 7) throw Error('Er zijn precies zeven dagen nodig.');
  return { monday, posts: posts.map((item, index) => {
    const row = record(item);
    const prefix = 'Dag ' + (index + 1) + ' · ';
    return { title: field(row.title, 62, prefix + 'titel'), caption: field(row.caption, 850, prefix + 'tekst'), visual: field(row.visual, 300, prefix + 'beeldadvies') };
  }), blog: field(blog, 4200, 'Artikel') };
}
export function freshWeek(raw: unknown): Week {
  return { ...readPlan(raw), approved: Array<boolean>(8).fill(false), revision: 0 };
}
export function readWeek(raw: unknown): Week {
  const { approved, revision } = record(raw);
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 || revision > 99999998 ||
      !Array.isArray(approved) || approved.length !== 8 || approved.some(value => typeof value !== 'boolean'))
    throw Error('Ongeldige versie of goedkeuring.');
  return { ...readPlan(raw), approved: [...approved], revision };
}

export function revised(previous: Week | null, draft: Week): Week {
  if (draft.revision !== (previous?.revision ?? 0) || (previous && previous.monday !== draft.monday)) throw Error('conflict');
  return {
    ...draft, revision: draft.revision + 1,
    approved: draft.approved.map((yes, index) => {
      if (!yes || !previous) return false;
      if (index === 7) return draft.blog === previous.blog;
      const before = previous.posts[index], after = draft.posts[index];
      return before.title === after.title && before.visual === after.visual && before.caption === after.caption;
    }),
  };
}
