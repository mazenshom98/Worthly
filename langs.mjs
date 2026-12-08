// Languages and currencies used by the site.
// To add a language: add a line here, copy content/i18n/en.json to content/i18n/<code>.json,
// translate it, then run `npm run cms-config` so the admin panel shows the new language.
export const LANGS = [
  { code: 'en', locale: 'en-US', dir: 'ltr', name: 'English' },
  { code: 'ar', locale: 'ar-u-nu-latn', dir: 'rtl', name: 'العربية' },
  { code: 'fr', locale: 'fr-FR', dir: 'ltr', name: 'Français' },
];

export const CURRENCIES = [
  'USD', 'EUR', 'GBP', 'EGP', 'SAR', 'AED', 'KWD', 'QAR', 'MAD', 'TND',
  'DZD', 'CAD', 'AUD', 'CHF', 'TRY', 'INR', 'NGN', 'ZAR',
];

// Profession landing pages: default billable share (%) for the calculator.
export const JOBS = { designer: 55, developer: 65, writer: 60, translator: 70, editor: 55, social: 55, uiux: 55, voice: 60, marketer: 60, photographer: 45 };

// Country pages: calculator preset with the local currency and an illustrative tax default.
// The tax value is only a starting point; users change it. Slug is used in /<lang>/rate-in/<slug>/.
export const COUNTRIES = {
  egypt: { currency: 'EGP', tax: 15 },
  'saudi-arabia': { currency: 'SAR', tax: 0 },
  uae: { currency: 'AED', tax: 0 },
};
