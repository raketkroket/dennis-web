import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

const noSubscription = () => () => {};

// Which about-page study to show (?study=a or b). Temporary, while the owner chooses.
// The prerendered page always holds the default story, so a study only takes over once the
// page has hydrated; switching earlier would not match the server HTML.
export function useAboutStudy(): 'a' | 'b' | null {
  const study = new URLSearchParams(useLocation().search).get('study');
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  if (!hydrated) return null;
  return study === 'a' || study === 'b' ? study : null;
}
