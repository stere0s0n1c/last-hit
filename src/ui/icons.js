// Значки 24x24 в одном стиле: тёмный контур, плоская заливка.
const S = 'stroke="#1b1430" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"';
const ART = {
  blade: `<path d="M21.5 2.500 22 7 11.500 17.500 6.500 12.500 17 2z" fill="#eef3ff" stroke="#8d9ac0" stroke-width="1.200" stroke-linejoin="round"/><path d="M18.500 5.500 9.500 14.500" stroke="#b5c0da" stroke-width="1.400"/><path d="m4.800 11.800 7.400 7.400-1.900 1.900-7.400-7.400z" fill="#ffd24a" ${S}/><path d="m5.500 18.500-2.600 2.600" stroke="#c98b57" stroke-width="4" stroke-linecap="round"/>`,
  glove: `<path d="M6 21v-6.5L4 11c-.6-1.4.8-2.6 2-1.6l1.6 1.4V5a1.6 1.6 0 0 1 3.2 0V4a1.6 1.6 0 0 1 3.2 0v1a1.6 1.6 0 0 1 3.2 0v2a1.6 1.6 0 0 1 3 .8V15c0 2-1 3-1.6 4v2z" fill="#c98b57" ${S}/><path d="M6 18h13" ${S}/>`,
  coin: `<circle cx="12" cy="12" r="8.6" fill="#ffd24a" ${S}/><path d="M12 7.6v8.8M9.4 9.6c0-1 1.2-1.7 2.6-1.7s2.6.7 2.6 1.8c0 2.6-5.2 1.8-5.2 4.4 0 1.200 1.200 1.900 2.600 1.900s2.600-.7 2.600-1.700" fill="none" stroke="#a86f10" stroke-width="1.7" stroke-linecap="round"/>`,
  clock: `<circle cx="12" cy="13" r="8" fill="#9fe6ff" ${S}/><path d="M12 8.500V13l3 2M9.500 2.800h5M12 3v2" fill="none" ${S}/>`,
  rune: `<path d="M12 2.500 19.500 10 12 21.500 4.500 10z" fill="#b48cff" ${S}/><path d="M12 7v8M12 10l3-2M12 12.500 9 10.500" fill="none" ${S}/>`,
  banner: `<path d="M5 2.500V21.500" stroke="#c98b57" stroke-width="2.800" stroke-linecap="round"/><path d="M6 4h13l-3.400 4.500L19 13H6z" fill="#e8455a" ${S}/>`,
  bolt: `<path d="M13.500 2 5 13.500h5.500L9 22l9.500-12.500H13z" fill="#ffd24a" ${S}/>`,
  star: `<path d="m12 2.500 2.900 6.200 6.600.8-4.900 4.600 1.300 6.700-5.900-3.300-5.900 3.300 1.300-6.700L2.500 9.500l6.600-.8z" fill="#7dff9b" ${S}/>`,
  target: `<circle cx="12" cy="12" r="9" fill="#fff" ${S}/><circle cx="12" cy="12" r="5.200" fill="#e8455a" ${S}/><circle cx="12" cy="12" r="1.700" fill="#fff"/>`,
  flame: `<path d="M12.500 2c.6 4 5.500 5.600 5.500 11.200A6.200 6.200 0 0 1 12 21.500a6.200 6.200 0 0 1-6-6.500c0-3.200 2.200-4.400 2.600-7.400 1.500.8 2.200 2 2.400 3.400C12.700 8.800 13 5 12.500 2z" fill="#ff8a3d" ${S}/><path d="M12 13c1.600 1.500 2.400 2.700 2.400 4.300A2.400 2.400 0 0 1 12 19.800a2.400 2.400 0 0 1-2.400-2.500C9.600 15.700 11 14.700 12 13z" fill="#ffe25e"/>`,
  shield: `<path d="M12 2.500 20 5.500V12c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V5.500z" fill="#6f86c9" ${S}/><path d="M12 6v11.500" ${S}/>`,
  book: `<path d="M4 4.500c3-1.300 6-1 8 .7 2-1.700 5-2 8-.7v14.500c-3-1.200-6-1-8 .8-2-1.800-5-2-8-.8z" fill="#7fc8a9" ${S}/><path d="M12 5.200v14.600" ${S}/>`,
  tag: `<path d="M3 11.500V3h8.500l9.500 9.500-8.500 8.500z" fill="#f0b93a" ${S}/><circle cx="7.600" cy="7.600" r="1.600" fill="#1b1430"/>`,
  gem: `<path d="M7 4h10l4 5.500L12 21 3 9.500z" fill="#ff7ad0" ${S}/><path d="M3 9.500h18M9 9.500 12 21l3-11.500" fill="none" ${S}/>`,
  bag: `<path d="M9 7 7 3h10l-2 4c4 2 5.500 5.500 5.500 9 0 3.500-3 5.500-8.500 5.500S3.500 19.500 3.500 16C3.500 12.500 5 9 9 7z" fill="#c9a063" ${S}/><path d="M9 7h6" ${S}/>`,
  cup: `<path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="#ffd24a" ${S}/><path d="M7 5H3.500c0 3.500 1.500 5 4 5M17 5h3.500c0 3.500-1.500 5-4 5M12 14v4M8 21h8l-1-3H9z" fill="#ffd24a" ${S}/>`,
  lock: `<rect x="5" y="10.500" width="14" height="10.500" rx="2.500" fill="#8f83b8" ${S}/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3" fill="none" ${S}/>`,
  gear: `<path d="M10.300 2.500h3.400l.5 2.700 1.900.8 2.300-1.600 2.400 2.400-1.600 2.300.8 1.900 2.700.5v3.400l-2.700.5-.8 1.900 1.600 2.300-2.400 2.400-2.300-1.600-1.900.8-.5 2.700h-3.400l-.5-2.700-1.900-.8-2.300 1.600-2.400-2.400 1.600-2.300-.8-1.900-2.700-.5v-3.400l2.700-.5.8-1.900-1.600-2.300 2.400-2.400 2.300 1.600 1.900-.8z" fill="#d9d3ec" stroke="#1b1430" stroke-width="1.500" stroke-linejoin="round" transform="translate(1.200 1.200) scale(.9)"/><circle cx="12" cy="12" r="3.200" fill="#1b1430"/>`,
  horn: `<path d="M3 9.500c5 1 9-1 13.500-6.500l4 13C14 14 9 15 6 19.500z" fill="#e6c48a" ${S}/><path d="M8 10.500l2 5.500" ${S}/>`,
};
export const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ART[name]}</svg>`;
export const HERO_ICON = { dmg: 'blade', cooldown: 'bolt', crit: 'star', aim: 'target', streak: 'flame' };
export const PERK_ICON = { strength: 'blade', wealth: 'coin', discipline: 'banner', headstart: 'bag', steady: 'shield', hunter: 'target', scholar: 'book', haggler: 'tag', secondwind: 'clock', collector: 'gem' };
