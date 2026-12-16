import { useSearchParams } from 'react-router-dom';

// Design studies for the home page, shown with ?study=a, b or c. Temporary: once one
// is chosen it becomes the page and this switch goes away.
export type Study = 'a' | 'b' | 'c' | null;

export function useStudy(): Study {
  const [params] = useSearchParams();
  const study = params.get('study');
  return study === 'a' || study === 'b' || study === 'c' ? study : null;
}
