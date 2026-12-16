// Brand settings. One switch picks which lab the site is dressed for.
//
// Set VITE_BRAND when building (for example in Vercel: Settings > Environment
// Variables, VITE_BRAND = vijaya). With no value the neutral demo brand is used,
// and the other brand is left out of the built files entirely.
//
// For the Vijaya build, put the official logo files supplied by the client in
// public/assets/brand/vijaya/ (logo-light.svg, logo-dark.svg, mark.svg,
// favicon.svg), set the paths below, and fill in the colours, for example
// colors: { green: '#00599c', ink: '#1f2a3a' } (green is the main accent).
// Until then the site shows the lab name as text and keeps the current colours.

const DEMO = {
  key: 'demo',
  name: 'Lumenra Diagnostics',
  short: 'Lumenra',
  tagline: 'Interactive Health Report',
  idPrefix: 'LMR',
  logos: { light: 'assets/logoWhite.svg', dark: 'assets/logoDark.svg', mark: 'assets/logoMark.svg', favicon: 'assets/favicon.svg' },
  colors: null,
  footer: 'Sample report · for demonstration'
};

// Compared directly so the build can drop the brand that is not chosen.
export const BRAND = (import.meta.env.VITE_BRAND === 'vijaya' || import.meta.env.VITE_BRAND === 'Vijaya')
  ? {
      key: 'vijaya',
      name: 'Vijaya Diagnostic Centre',
      short: 'Vijaya',
      tagline: 'Interactive Health Report',
      idPrefix: 'VDC',
      logos: { light: null, dark: null, mark: null, favicon: null },
      colors: null,
      footer: 'Sample report · for demonstration'
    }
  : DEMO;
