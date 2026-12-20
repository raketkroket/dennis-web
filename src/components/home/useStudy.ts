import { useSearchParams } from 'react-router-dom';
import { useHasMounted } from '../../lib/hydration';

// Design studies for the home page, shown with ?study=a, b, d or e. Temporary: once one
// is chosen it becomes the page and this switch goes away.
export type Study = 'a' | 'b' | 'd' | 'e' | null;

export function useStudy(): Study {
  const [params] = useSearchParams();
  // The page is prerendered without a study. React takes that HTML over as it is and switches the
  // study in right after; reading the address while taking over would not match the HTML (#418).
  const mounted = useHasMounted();
  const study = mounted ? params.get('study') : null;
  return study === 'a' || study === 'b' || study === 'd' || study === 'e' ? study : null;
}
