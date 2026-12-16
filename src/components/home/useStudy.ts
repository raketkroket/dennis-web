import { useSearchParams } from 'react-router-dom';

// Design studies for the home page, shown with ?study=a, b, d or e. Temporary: once one
// is chosen it becomes the page and this switch goes away.
export type Study = 'a' | 'b' | 'd' | 'e' | null;

export function useStudy(): Study {
  const [params] = useSearchParams();
  const study = params.get('study');
  return study === 'a' || study === 'b' || study === 'd' || study === 'e' ? study : null;
}
