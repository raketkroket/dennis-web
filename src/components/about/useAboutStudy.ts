import { useSearchParams } from 'react-router-dom';

// Design studies for the about page, shown with ?study=a, b or c. Temporary: once one is
// chosen it becomes the page and this switch goes away.
export type AboutStudy = 'a' | 'b' | 'c' | null;

export function useAboutStudy(): AboutStudy {
  const [params] = useSearchParams();
  const study = params.get('study');
  return study === 'a' || study === 'b' || study === 'c' ? study : null;
}
