// The places in the service area that have a page of their own (bathroom and toilet renovation).
// Every other place from the admin (Bedrijfsgegevens, werkgebied) is listed as plain text.
export const cityPages: Record<string, { bathroom: string; toilet: string }> = {
  Almere: { bathroom: '/badkamer-renovatie-almere', toilet: '/wc-renovatie-almere' },
  Amsterdam: { bathroom: '/badkamer-renovatie-amsterdam', toilet: '/wc-renovatie-amsterdam' },
};
