export const BRAND_CONFIG = {
  name: 'PURAVI',
  tagline: 'UNFILTERED STREETWEAR. HEAVYWEIGHT GRAPHICS.',
  description:
    'Independent graphic T-shirt label crafting heavyweight 240 GSM oversized streetwear drops.',
  domain: 'puravi.in',
  supportEmail: 'support@puravi.in',
  currency: 'INR',
  currencySymbol: '₹',
  country: 'India',
  social: {
    instagram: 'https://instagram.com/puravi',
    twitter: 'https://x.com/puravi',
  },
} as const;

export type BrandConfig = typeof BRAND_CONFIG;
