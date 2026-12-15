// Brand settings for the demo. Change these to rebrand for a client.
// All artwork below is original, drawn for this project.

export const BRAND = {
  name: 'Lumenra',
  descriptor: 'Diagnostics',
  fullName: 'Lumenra Diagnostics',
  reportPrefix: 'Lumenra Diagnostics',
  heroLines: ['Your Results,', 'Made Clear'],
  features: ['Every result explained', 'Male and female ranges', 'Tap any organ', 'Doctor-ready summary'],
  cta: 'View My Report',
  footnote: 'Sample report · for demonstration'
};

// Logo mark: a soft drop with a pulse line through it.
export function markSVG(id = 'lm') {
  return `<svg class="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <defs><linearGradient id="${id}g" x1="6" y1="4" x2="34" y2="38" gradientUnits="userSpaceOnUse"><stop stop-color="#5fb4ff"/><stop offset=".55" stop-color="#3a6ff0"/><stop offset="1" stop-color="#b46cf0"/></linearGradient></defs>
  <path d="M20 3C20 3 7 17.2 7 25.5C7 32.4 12.8 37.5 20 37.5C27.2 37.5 33 32.4 33 25.5C33 17.2 20 3 20 3Z" fill="url(#${id}g)"/>
  <path d="M10.5 26h5.2l2.3-5.2 3.6 9.4 2.6-5.6h5.3" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

export function logoHTML(tone = 'dark', id = 'lg') {
  return `${markSVG(id)}<span class="wordmark ${tone}"><b>${BRAND.name}</b><i>${BRAND.descriptor}</i></span>`;
}

const S = 'stroke="#1b2540" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  blood: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="M16 3.5S7.5 13 7.5 19a8.5 8.5 0 0 0 17 0C24.5 13 16 3.5 16 3.5Z" ${S}/><path d="M12 20.5a4 4 0 0 0 4 4" ${S}/><circle cx="19.5" cy="17" r="1.4" fill="#1b2540"/></svg>`,
  heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="M16 27S4 19.6 4 11.7A6.2 6.2 0 0 1 16 9a6.2 6.2 0 0 1 12 2.7C28 19.6 16 27 16 27Z" ${S}/><path d="M7.5 16h5l2-3.5 3 6.5 2-3h5" ${S}/></svg>`,
  liver: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="M4.5 12.5C5 8.5 9 7 13.5 7.5c5 .5 9.5-.5 12.5 1.5 2.6 1.7 2 5-1 7.5-3 2.4-6.6 5-10.4 7.4-2 1.3-3.6.6-4.4-1.2C9 19 4 17 4.5 12.5Z" ${S}/><path d="M16 8v8.5M16 16.5l-4 3.5" ${S}/></svg>`,
  kidney: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="M12.5 6.5c-4 0-7 3.8-7 9s3 9.5 6.5 9.5c2.5 0 3-2.5 1.8-4.6-1-1.7-1-4 0-5.8C15 12 16.3 6.5 12.5 6.5Z" ${S}/><path d="M19.5 6.5c4 0 7 3.8 7 9s-3 9.5-6.5 9.5c-2.5 0-3-2.5-1.8-4.6 1-1.7 1-4 0-5.8-1.2-2.6-2.5-8.1 1.3-8.1Z" ${S}/><path d="M13.8 18.5 15 27M18.2 18.5 17 27" ${S}/></svg>`,
  thyroid: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><path d="M14 15.5c-1.5-4-4.5-8-7.3-7.4C4 8.7 3.6 14 4.8 18.5 6 23 9.5 25 12 23.4c1.6-1 2.6-4.3 2-7.9ZM18 15.5c1.5-4 4.5-8 7.3-7.4 2.7.6 3.1 5.9 1.9 10.4-1.2 4.5-4.7 6.5-7.2 4.9-1.6-1-2.6-4.3-2-7.9Z" ${S}/><path d="M14 18h4M16 4v4" ${S}/></svg>`,
  sugar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none"><rect x="6" y="9" width="20" height="16" rx="3" ${S}/><path d="M10 9V6.5M22 9V6.5M10.5 19.5l3-3.5 3 2.5 4.5-5" ${S}/></svg>`,
  female: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="9" r="6" stroke="#000" stroke-width="1.4"/><path d="M12 15v7M8.5 19h7" stroke="#000" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  male: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><circle cx="10" cy="14" r="6" stroke="#000" stroke-width="1.4"/><path d="M14.3 9.7 20 4M15 4h5v5" stroke="#000" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  dots: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#A7BDF8"/><path d="M4.4 8.2 7 10.7l4.6-5.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};

export function iconURL(name) {
  return 'data:image/svg+xml,' + encodeURIComponent(ICONS[name] || ICONS.blood);
}

export function faviconURL() {
  return 'data:image/svg+xml,' + encodeURIComponent(markSVG('fv').replace('class="mark" ', 'xmlns="http://www.w3.org/2000/svg" '));
}
