import { createContext, useContext } from 'react';

// Only the publication flag is available at build time. The calculator
// retrieves the current published version directly when a visitor opens it.
export const SeniorVisibility = createContext(false);
export const useSeniorVisibility = () => useContext(SeniorVisibility);
export const seniorPath = (slug = '') => '/seniorenbadkamers' + (slug ? '/' + slug : '');
