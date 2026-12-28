// Piezas de interfaz: elementos, iconos, ventanas, diálogos y avisos.
export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
export const $ = (s, r = document) => r.querySelector(s);

const G = { // trazos de 24×24
  menu: 'M4 7h16M4 12h16M4 17h16', min: 'M6 18h12', max: 'M6 6h12v12H6z', close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', up: 'M12 19V5M6 11l6-6 6 6',
  plus: 'M12 5v14M5 12h14', upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3', download: 'M12 4v12M7 11l5 5 5-5M4 17v3h16v-3', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  folder: 'M3 6h6l2 2h10v11H3z', newfolder: 'M3 6h6l2 2h10v11H3zM12 11v5M9.5 13.5h5', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', move: 'M3 6h6l2 2h10v11H3zM9 13.5h6M12.5 11l2.5 2.5-2.5 2.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',
  play: 'M7 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', next: 'M6 5l9 7-9 7zM18 5v14', prev: 'M18 5l-9 7 9 7zM6 5v14', cloud: 'M7 18a4 4 0 01-.5-8A6 6 0 0118 9.5 4.3 4.3 0 0117.500 18z', cloudok: 'M7 18a4 4 0 01-.5-8A6 6 0 0118 9.500 4.300 4.300 0 0117.500 18zM9.500 13l2 2 3.500-3.500',
  device: 'M4 5h16v11H4zM9 20h6M12 16v4', warn: 'M12 4l9 16H3zM12 10v4M12 17v.5', restore: 'M5 12a7 7 0 107-7H7M10 2L7 5l3 3', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9v.1', grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', check: 'M5 12l5 5 9-10', wall: 'M3 5h18v12H3zM8 20h8M3 14l5-4 4 3 3-2 6 4',
  search: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L20 20', tag: 'M4 4h8l8 8-8 8-8-8zM8 8v.1', album: 'M7 7h13v13H7zM4 16V4h12M10 17l3-4 2 2 1.500-1.500L18 17', marker: 'M9 14l7-9 4 3-7 9zM9 14l4 3-2 2H6zM4 21h16', line: 'M5 19L19 5', arrow: 'M5 19L19 5M10 5h9v9', circle: 'M12 5a7 7 0 100 14 7 7 0 000-14z', letter: 'M5 6h14M12 6v13M9 19h6', eraser: 'M8 19l-4-4 9-10 7 6-7 8zM9 10l7 6M8 19h12', zoomout: 'M5 12h14', filld: 'M5 4h14v5H5zM12 12v8M8.500 16.500L12 20l3.500-3.500', rowp: 'M4 5h16v5H4zM12 13v7M8.500 16.500h7', user: 'M12 4a4 4 0 100 8 4 4 0 000-8zM5 20c0-9 14-9 14 0', share: 'M8 12l8-5M8 12l8 5M6 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM18 4a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM18 15a2.500 2.500 0 100 5 2.500 2.500 0 000-5z', more: 'M5 12v.1M12 12v.1M19 12v.1', finger: 'M7 18c1-3 1-5 1-7a4 4 0 018 0c0 3 0 6-1 9M12 11c0 4 0 7-1.500 9.500M4.500 14V11a7.500 7.500 0 0115 0v4',
  shade: 'M7 14l5-5 5 5', tleft: 'M4 5h16v14H4zM12 5v14M6 8h4M6 11h4', tright: 'M4 5h16v14H4zM12 5v14M14 8h4M14 11h4', list: 'M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11', home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6', term: 'M4 5h16v14H4zM7 9l3 3-3 3M12 15h5', flag: 'M6 21V4M6 5h11l-3 4 3 4H6', sort: 'M7 5v14M4 16l3 3 3-3M13 6h7M13 11h5M13 16h3', info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8v.1', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  dots: 'M12 5v.1M12 12v.1M12 19v.1', zip: 'M5 4h14v16H5zM12 4v2M10 7h2M12 9h2M10 11h2M11 14h2v3h-2z', select: 'M4 5h5v5H4zM13 7.500h7M4 14h5v5H4zM13 16.500h7',
  copy: 'M8 8h11v12H8zM5 16V4h11', cut: 'M6 20a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM18 20a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM7.500 15.500L17 4M16.500 15.500L7 4', paste: 'M6 5h12v16H6zM9 3h6v4H9zM9 12h6M9 16h4', rotl: 'M5 5v5h5M5.500 10a7 7 0 111 4.500', rotr: 'M19 5v5h-5M18.500 10a7 7 0 10-1 4.500', flip: 'M12 4v16M9 7L4 17h5zM15 7l5 10h-5z', eye: 'M3 12c4-7 14-7 18 0-4 7-14 7-18 0zM12 9.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5', star: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.700-5 2.700 1.100-5.500L4 9.700l5.600-.7z', ext: 'M10 5H5v14h14v-5M13 4h7v7M20 4l-9 9', reload: 'M19 5v5h-5M18.500 10a7 7 0 10-1 4.500', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', tune: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', music: 'M9 18a2.500 2.500 0 11-1-2V5l11-2v12a2.500 2.500 0 11-1-2', text: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', link: 'M9 15l6-6M8 11l-2 2a3.500 3.500 0 005 5l2-2M16 13l2-2a3.500 3.500 0 00-5-5l-2 2', key: 'M8 15a4 4 0 113.500-6H21v3h-2v3h-3v-3h-4.500A4 4 0 018 15zM8 11v.1',
};
export function icon(n, size = 18) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', G[n] || G.file); s.append(p); return s;
}
const APPSVG = {
  files: '<rect width="48" height="48" rx="10" fill="#c98b2f"/><path d="M9 15h11l3 4h16v18H9z" fill="#8f5d17"/><path d="M9 22h30l-2 15H9z" fill="#ffd98a"/>',
  notes: '<rect width="48" height="48" rx="10" fill="#3f8f6b"/><path d="M13 9h22v30H13z" fill="#f4f8f3"/><path d="M17 16h14M17 22h14M17 28h9" stroke="#3f8f6b" stroke-width="2.400" stroke-linecap="round"/>',
  photos: '<rect width="48" height="48" rx="10" fill="#33566f"/><rect x="9" y="12" width="30" height="24" rx="2" fill="#eaf1f4"/><path d="M12 33l8-10 6 7 4-4 6 7z" fill="#33566f"/><circle cx="30" cy="19" r="3" fill="#e0913a"/>',
  music: '<rect width="48" height="48" rx="10" fill="#a5483f"/><circle cx="24" cy="24" r="14" fill="#2b1716"/><circle cx="24" cy="24" r="8.500" fill="none" stroke="#6d3a36" stroke-width="1.500"/><circle cx="24" cy="24" r="4.500" fill="#f0c9a5"/><circle cx="24" cy="24" r="1.200" fill="#2b1716"/>',
  settings: '<rect width="48" height="48" rx="10" fill="#5d6672"/><path d="M12 16h24M12 24h24M12 32h24" stroke="#dfe4ea" stroke-width="2.600" stroke-linecap="round"/><g fill="#8fd0e8"><circle cx="30" cy="16" r="4"/><circle cx="18" cy="24" r="4"/><circle cx="28" cy="32" r="4"/></g>',
  trash: '<rect width="48" height="48" rx="10" fill="#474e58"/><path d="M14 17h20l-2 21H16zM12 13h24M20 13v-3h8v3" fill="none" stroke="#dfe4ea" stroke-width="2.400" stroke-linejoin="round"/>',
  video: '<rect width="48" height="48" rx="10" fill="#6a4d86"/><rect x="9" y="14" width="22" height="20" rx="3" fill="#ece4f4"/><path d="M33 21l7-4v14l-7-4z" fill="#ece4f4"/>',
  editor: '<rect width="48" height="48" rx="10" fill="#2f7d86"/><path d="M12 10v26h26M10 14h26v24" fill="none" stroke="#e6f3f3" stroke-width="3"/><path d="M17 31l6-8 4 5 3-3 4 6z" fill="#f0c36b"/>',
  web: '<rect width="48" height="48" rx="10" fill="#3568a6"/><g fill="none" stroke="#e5eefa" stroke-width="2.400"><circle cx="24" cy="24" r="14"/><path d="M10 24h28M24 10c-8 8-8 20 0 28M24 10c8 8 8 20 0 28"/></g>',
  tasks: '<rect width="48" height="48" rx="10" fill="#7a8c36"/><path d="M12 9h24v30H12z" fill="#f7f8ec"/><path d="M16 17l2.500 2.500 4-4.500M16 27l2.500 2.500 4-4.500M26 18h7M26 28h7" fill="none" stroke="#5f6d28" stroke-width="2.400" stroke-linecap="round"/>',
  calc: '<rect width="48" height="48" rx="10" fill="#39424c"/><rect x="12" y="10" width="24" height="8" rx="1.500" fill="#cfe3c2"/><g fill="#dfe4ea"><rect x="12" y="22" width="6" height="6"/><rect x="21" y="22" width="6" height="6"/><rect x="12" y="32" width="6" height="6"/><rect x="21" y="32" width="6" height="6"/></g><path d="M30 22h6v16h-6z" fill="#e0913a"/>',
  apps: '<rect width="48" height="48" rx="10" fill="#8a4a6b"/><g fill="#f6e6ee"><rect x="11" y="11" width="11" height="11" rx="2"/><rect x="26" y="11" width="11" height="11" rx="2"/><rect x="11" y="26" width="11" height="11" rx="2"/></g><path d="M31.500 26v11M26 31.500h11" stroke="#f0c36b" stroke-width="3" stroke-linecap="round"/>',
  pdf: '<rect width="48" height="48" rx="10" fill="#b23a34"/><path d="M14 8h14l8 8v24H14z" fill="#fff"/><path d="M28 8v8h8z" fill="#f0c9c5"/><path d="M18 22h14M18 27h14M18 32h9" stroke="#b23a34" stroke-width="2.4"/>',
  develop: '<rect width="48" height="48" rx="10" fill="#3b3f46"/><circle cx="24" cy="24" r="14" fill="#15181c"/><path d="M24 10a14 14 0 0112 7H24zM36.500 18a14 14 0 010 12L30 19zM35.500 32A14 14 0 0124 38l6-11zM23 38a14 14 0 01-11.500-7H23zM11 30a14 14 0 010-12l6.500 11zM12.500 16A14 14 0 0123 10l-6 11z" fill="#e39a3b"/><circle cx="24" cy="24" r="5" fill="#15181c"/>',
  contact: '<rect width="48" height="48" rx="10" fill="#7a5a34"/><path d="M8 11h32v11H8zM8 26h32v11H8z" fill="#17120c"/><g fill="#f3e3c7"><path d="M10.500 13.500h8v6h-8zM20 13.500h8v6h-8zM29.500 13.500h8v6h-8zM10.500 28.500h8v6h-8zM20 28.500h8v6h-8zM29.500 28.500h8v6h-8z"/></g>',
  batch: '<rect width="48" height="48" rx="10" fill="#3f7a66"/><path d="M10 13h20v15H10z" fill="#a9d3c4"/><path d="M14 17h20v15H14z" fill="#d3ece3"/><path d="M18 21h20v15H18z" fill="#fff"/><path d="M23 32l4-6 3 4 2-2 3 4z" fill="#3f7a66"/>',
  draw: '<rect width="48" height="48" rx="10" fill="#d8dde1"/><path d="M9 36c6-9 9 3 14-4s7-3 9-1" fill="none" stroke="#c2452f" stroke-width="3" stroke-linecap="round"/><path d="M19 27l2-7L33 8l6 6-12 12z" fill="#e3a52f"/><path d="M19 27l2-7 6 6z" fill="#3a2c1c"/>',
  calendar: '<rect width="48" height="48" rx="10" fill="#fbfbfa"/><path d="M0 10Q0 0 10 0h28q10 0 10 10v5H0z" fill="#c2452f"/><g fill="#8a949c"><path d="M10 21h5v5h-5zM18 21h5v5h-5zM26 21h5v5h-5zM34 21h5v5h-5zM10 30h5v5h-5zM18 30h5v5h-5z"/></g><path d="M26 30h5v5h-5z" fill="#c2452f"/>',
  sheet: '<rect width="48" height="48" rx="10" fill="#2f7d4a"/><path d="M10 11h28v26H10z" fill="#fff"/><path d="M10 11h28v7H10z" fill="#bfe0ca"/><path d="M10 24.500h28M10 31h28M19 11v26M28.500 11v26" stroke="#2f7d4a" stroke-width="1.800"/>',
  code: '<rect width="48" height="48" rx="10" fill="#2a3550"/><path d="M17 15l-8 9 8 9M31 15l8 9-8 9M27 12l-6 24" fill="none" stroke="#9fc3ff" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>',
  film: '<rect width="48" height="48" rx="10" fill="#c79a2b"/><path d="M10 14h17v22H10z" fill="#2a2320"/><path d="M8 11h21v4H8zM8 35h21v4H8zM15 7h7v4h-7z" fill="#4a4038"/><path d="M10 20h17v9H10z" fill="#e8b93f"/><path d="M27 17h14v17H27z" fill="#3a2f28"/><path d="M29 19h2v2h-2zM33 19h2v2h-2zM37 19h2v2h-2zM29 30h2v2h-2zM33 30h2v2h-2zM37 30h2v2h-2z" fill="#f3e3c7"/>',
  rec: '<rect width="48" height="48" rx="10" fill="#8c2f3a"/><rect x="18" y="8" width="12" height="20" rx="6" fill="#fff"/><path d="M13 23a11 11 0 0022 0M24 34v6M18 40h12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  pass: '<rect width="48" height="48" rx="10" fill="#4b5a6b"/><path d="M15 22v-5a9 9 0 0118 0v5" fill="none" stroke="#dbe3ea" stroke-width="3.600"/><rect x="11" y="21" width="26" height="19" rx="3" fill="#e9b949"/><circle cx="24" cy="29" r="3" fill="#4b3a10"/><path d="M24 30v5" stroke="#4b3a10" stroke-width="2.600"/>',
  share: '<rect width="48" height="48" rx="10" fill="#2a7fa0"/><path d="M16 24l16-9M16 24l16 9" stroke="#d8f0f8" stroke-width="3"/><g fill="#fff"><circle cx="15" cy="24" r="5.500"/><circle cx="33" cy="14" r="5.500"/><circle cx="33" cy="34" r="5.500"/></g>',
  find: '<rect width="48" height="48" rx="10" fill="#5a6670"/><circle cx="21" cy="21" r="9.500" fill="#cfe9f4" stroke="#fff" stroke-width="3"/><path d="M28.500 28.500L38 38" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  terminal: '<rect width="48" height="48" rx="10" fill="#20262d"/><rect x="7" y="9" width="34" height="30" rx="3" fill="#0f1317" stroke="#59646f" stroke-width="1.500"/><path d="M12 18l6 5-6 5M21 30h9" fill="none" stroke="#7fe0a0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  mines: '<rect width="48" height="48" rx="10" fill="#8d99a6"/><path d="M24 9v30M9 24h30M13.500 13.500l21 21M34.500 13.500l-21 21" stroke="#252b31" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="10.500" fill="#252b31"/><circle cx="20.500" cy="20.500" r="3" fill="#fff"/>',
  snake: '<rect width="48" height="48" rx="10" fill="#2f5b3a"/><path d="M11 35h16a5 5 0 000-10h-7a5 5 0 010-10h14" fill="none" stroke="#a6df6e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="14" r="1.700" fill="#14281a"/><circle cx="37" cy="33" r="4" fill="#ef6b4f"/>',
  pairs: '<rect width="48" height="48" rx="10" fill="#4f5fa8"/><rect x="9" y="12" width="17" height="23" rx="2" fill="#dfe4fb" transform="rotate(-8 17 23)"/><rect x="22" y="13" width="17" height="23" rx="2" fill="#fff" transform="rotate(7 30 24)"/><path d="M25 32l5-7 3 4 2-2 2.500 5.500z" fill="#4f5fa8"/><circle cx="34.500" cy="20" r="2.200" fill="#f0a63c"/>',
  logo: '<path d="M14 36a9 9 0 01-1-18A13 13 0 0138 19a9 9 0 01-2 17z" fill="#8fd0e8"/><rect x="16" y="21" width="17" height="11" rx="1.500" fill="#1d2730"/><path d="M16 24.500h17" stroke="#8fd0e8" stroke-width="1.500"/>',
};
const GLOSS = '<defs><linearGradient id="ycg" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs><rect width="48" height="48" rx="10" fill="url(#ycg)"/><rect x=".6" y=".6" width="46.800" height="46.800" rx="9.500" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.200"/>';
// Iconos de archivos: carpeta y hojas con emblema por tipo.
const SHEET = (c, em) => `<path d="M11 4h18l9 9v31H11z" fill="#fbfcfc" stroke="#9aa5ad"/><path d="M29 4v9h9z" fill="#d5dce1" stroke="#9aa5ad" stroke-linejoin="round"/>${em(c)}`, FSVG = {
  dir: '<path d="M4 11q0-3 3-3h11l4 4h19q3 0 3 3v22H4z" fill="#2f7fb5"/><path d="M8 13h32v14H8z" fill="#f4f7f9"/><path d="M4 18h40v19q0 3-3 3H7q-3 0-3-3z" fill="#5aa9dc"/><path d="M4 18h40v2H4z" fill="#9bd0f2"/><path d="M4 34h40v3q0 3-3 3H7q-3 0-3-3z" fill="#3f8fc6"/>',
  text: SHEET('#6b7883', c => `<path d="M16 20h17M16 25h17M16 30h17M16 35h10" stroke="${c}" stroke-width="2"/>`), image: SHEET('#2f8f86', c => `<rect x="15" y="19" width="19" height="17" fill="${c}"/><path d="M15 36l7-9 5 5 3-3 4 5v2z" fill="#d9f0ea"/><circle cx="29.500" cy="24" r="2" fill="#ffd57a"/>`),
  audio: SHEET('#b5503f', c => `<path d="M20 35V22l12-2.500v12.500" fill="none" stroke="${c}" stroke-width="2.600"/><circle cx="17.800" cy="35" r="3.200" fill="${c}"/><circle cx="29.800" cy="32.500" r="3.200" fill="${c}"/>`), video: SHEET('#76539a', c => `<rect x="15" y="20" width="19" height="15" rx="1.500" fill="${c}"/><path d="M22 23.500v8l6.500-4z" fill="#fff"/>`),
  pdf: SHEET('#b23a34', c => `<path d="M14 22h20v11H14z" fill="${c}"/><path d="M18 31v-6h2.500a1.800 1.800 0 010 3.600H18M25 31v-6h1.500a3 3 0 010 6zM31 31v-6h2.500M31 28h2" fill="none" stroke="#fff" stroke-width="1.300"/>`), sheet: SHEET('#2f7d4a', c => `<path d="M15 19h19v17H15z" fill="none" stroke="${c}" stroke-width="2"/><path d="M15 24.500h19M15 30h19M22 19v17" stroke="${c}" stroke-width="1.800"/>`),
  zip: SHEET('#b98228', c => `<path d="M20 6h4v4h-4zM24 10h4v4h-4zM20 14h4v4h-4zM24 18h4v4h-4z" fill="${c}"/><rect x="19" y="25" width="10" height="13" rx="2" fill="${c}"/><rect x="22" y="28" width="4" height="5" fill="#fff"/>`), app: SHEET('#a04a72', c => `<path d="M20 23l-5 5 5 5M29 23l5 5-5 5M26.500 21l-4 14" fill="none" stroke="${c}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`), file: SHEET('#8a969f', c => `<circle cx="24.500" cy="28" r="5" fill="none" stroke="${c}" stroke-width="2.400"/>`),
}; FSVG.raw = FSVG.image;
export const fileIcon = (k, size = 56) => { const d = h('span.aic'); d.innerHTML = `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${FSVG[k] || FSVG.file}</svg>`; return d; };
export const appIcon = (n, size = 40) => { const d = h('span.aic'); d.innerHTML = `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${n === 'logo' ? APPSVG[n] : APPSVG[n].replace('/>', '/>' + GLOSS)}</svg>`; return d; };
export const btn = (ic, label, on, o = {}) => h('button.b' + (o.cls ? '.' + o.cls : ''), { type: 'button', title: o.text ? null : label, 'aria-label': label, onclick: on }, ic && icon(ic), o.text && h('span', {}, label));

export function toast(msg, bad, act) { const t = h('div.toast' + (bad ? '.bad' : ''), { role: 'status' }, msg, act && h('button', { type: 'button', onclick: () => { t.remove(); act.on(); } }, act.label)); const q = $('#toasts'); q.append(t); while (q.children.length > (bad ? 2 : 1)) q.firstChild.remove(); setTimeout(() => t.remove(), bad || act ? 6000 : 3200); }
export const guard = f => async (...a) => { try { return await f(...a); } catch (e) { console.warn(e); toast(e.message || String(e), true); } };

export function modal(title, body, actions) {
  return new Promise(res => {
    const prev = document.activeElement, end = v => { bg.remove(); document.removeEventListener('keydown', esc, true); prev?.focus?.(); res(v); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); end(null); } };
    const form = h('form.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, onsubmit: e => { e.preventDefault(); const a = actions.at(-1); end(a.value ? a.value() : true); } }, h('h2', {}, title), h('div.mb', {}, body),
      h('div.ma', {}, actions.map((a, i) => h('button.t' + (i === actions.length - 1 ? '.pri' : '') + (a.danger ? '.danger' : ''), i === actions.length - 1 ? { type: 'submit' } : { type: 'button', onclick: () => end(a.value ? a.value() : null) }, a.label))));
    const bg = h('div.mbg', { onpointerdown: e => { if (e.target === bg) end(null); } }, form); bg._end = () => end(null);
    document.body.append(bg); document.addEventListener('keydown', esc, true); (form.querySelector('input,select,textarea') || form.querySelector('.pri')).focus();
  });
}
// Menú de acciones: hoja inferior en el teléfono, menú contextual junto al puntero en pantallas grandes.
export function sheet(title, items, ev) {
  const prev = document.activeElement, end = () => { bg.remove(); document.removeEventListener('keydown', key, true); prev?.focus?.(); };
  const key = e => { const b = [...bg.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (e.key === 'Escape') { e.stopPropagation(); end(); } if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); b[(i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length]?.focus(); } };
  const box = h('div.sheet', { role: 'menu', 'aria-label': title || 'Menú' }, title && h('h2', {}, title), items.filter(Boolean).map(i => i === '-' ? h('hr') : h('button.nrow' + (i.danger ? '.danger' : ''), { type: 'button', role: 'menuitem', disabled: i.off, onclick: () => { end(); i.on(); } }, i.ic ? icon(i.ic) : h('i.gap'), h('span', {}, i.label))));
  const bg = h('div.mbg.shb', { onclick: e => { if (e.target === bg) end(); }, oncontextmenu: e => { e.preventDefault(); if (e.target === bg) end(); } }, box);
  bg._end = end; document.body.append(bg); document.addEventListener('keydown', key, true);
  if (!small()) { const p = ev || last; bg.classList.add('ctx'); box.style.left = Math.max(4, Math.min(p.clientX, innerWidth - box.offsetWidth - 6)) + 'px'; box.style.top = Math.max(4, Math.min(p.clientY, innerHeight - box.offsetHeight - 6)) + 'px'; }
  bg.querySelector('button')?.focus();
}
let last = { clientX: 200, clientY: 200 }; addEventListener('pointerdown', e => { last = { clientX: e.clientX, clientY: e.clientY }; }, true);
export const ask = (title, val = '', label = 'Nombre', type = 'text') => { const i = h('input.in', { value: val, type, required: true, autocomplete: type === 'password' ? 'current-password' : 'off' }); setTimeout(() => { const d = val.lastIndexOf('.'); i.setSelectionRange?.(0, d > 0 ? d : val.length); }); return modal(title, [h('label', {}, label, i)], [{ label: 'Cancelar' }, { label: 'Aceptar', value: () => i.value.trim() }]); };
export const confirmBox = (title, text, yes, danger) => modal(title, [h('p', {}, text)], [{ label: 'Cancelar' }, { label: yes, danger, value: () => true }]);

// ---- Ventanas ----
export const small = () => matchMedia('(max-width: 760px)').matches;
export const wins = []; let z = 10, off = 0, onwins = () => {}; export let space = 0; export const SPACES = 4;
export const onWins = f => { onwins = f; };
const shown = w => !w.min && !w.closing && (small() || w.ws === space);
export const top = () => wins.filter(shown).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
const sync = () => { wins.forEach(w => { w.el.classList.toggle('hid', !shown(w) && !w.closing); }); const t = top(); wins.forEach(w => w.el.classList.toggle('act', w === t)); onwins(); };
export function focusWin(w) { if (w.ws !== space && !small()) space = w.ws; w.min = false; w.el.style.zIndex = ++z; sync(); w.onshow?.(); }
export function minimize(w) { w.min = true; sync(); }
export function goSpace(n) { space = (n + SPACES) % SPACES; sync(); }
export function moveToSpace(w, n) { w.ws = n; sync(); }
export const resetWins = () => { wins.length = 0; space = 0; };
// Acomodar: izquierda, derecha o pantalla completa.
function tile(w, how) { const s = w.el; s.classList.remove('max', 'tl', 'tr', 'shade'); if (how) s.classList.add(how); onwins(); }
export function winMenu(w, ev) {
  const has = c => w.el.classList.contains(c);
  sheet(w.title, [{ ic: 'min', label: 'Minimizar', on: () => minimize(w) }, { ic: 'max', label: has('max') ? 'Restaurar tamaño' : 'Maximizar', on: () => tile(w, has('max') ? '' : 'max') }, { ic: 'shade', label: has('shade') ? 'Desenrollar' : 'Enrollar', on: () => { w.el.classList.toggle('shade'); onwins(); } }, { ic: 'tleft', label: 'Mitad izquierda', on: () => tile(w, 'tl') }, { ic: 'tright', label: 'Mitad derecha', on: () => tile(w, 'tr') },
    ...[...Array(SPACES).keys()].filter(i => i !== w.ws).map(i => ({ ic: 'move', label: `Llevar al área ${i + 1}`, on: () => moveToSpace(w, i) })), { ic: 'close', label: 'Cerrar', danger: true, on: () => closeWin(w) }], ev);
}
export function openWin({ key, title, ic, w = 760, h: hh = 500, body, onclose, onback }) {
  const old = key && wins.find(x => x.key === key); if (old) { focusWin(old); return old; }
  const room = () => $('#area').getBoundingClientRect(), area = room(), W = Math.min(w, area.width - 24), H = Math.min(hh, area.height - 84); off = (off + 28) % 140;
  const tt = h('span.tt', {}, title), win = { key, ic, title, onback, ws: space }, max = () => tile(win, win.el.classList.contains('max') ? '' : 'max');
  const bar = h('header.bar', { ondblclick: e => { if (!e.target.closest('button')) max(); }, oncontextmenu: e => { e.preventDefault(); if (!small()) winMenu(win, e); }, onwheel: e => { if (!small()) { win.el.classList.toggle('shade', e.deltaY < 0); onwins(); } } }, h('button.wb.mback', { type: 'button', 'aria-label': 'Atrás', onclick: () => goBack(win) }, icon('back')), h('button.wi', { type: 'button', 'aria-label': 'Menú de la ventana', onclick: e => winMenu(win, e) }, appIcon(ic, 18)), tt,
    h('button.wb.wsh', { type: 'button', 'aria-label': 'Enrollar', onclick: () => { win.el.classList.toggle('shade'); onwins(); } }, icon('shade', 15)), h('button.wb', { type: 'button', 'aria-label': 'Minimizar', onclick: () => minimize(win) }, icon('min', 15)), h('button.wb.wmax', { type: 'button', 'aria-label': 'Maximizar', onclick: max }, icon('max', 13)), h('button.wb.wx', { type: 'button', 'aria-label': 'Cerrar', onclick: () => closeWin(win) }, icon('close', 15)));
  win.el = h('section.win', { 'aria-label': title, style: `width:${W}px;height:${H}px;left:${Math.max(8, (area.width - W) / 2 - 60 + off)}px;top:${Math.max(6, (area.height - 70 - H) / 2 - 50 + off)}px`, onpointerdown: () => { if (top() !== win) focusWin(win); } }, bar, h('div.wbody', {}, body), h('div.rs'));
  win.setTitle = t => { win.title = t; tt.textContent = t; win.el.setAttribute('aria-label', t); onwins(); }; win.onclose = onclose;
  drag(bar, e => {
    if (e.target.closest('button') || small()) return null; const s = win.el, a = room(); let x = s.offsetLeft, y = s.offsetTop, snap = '', ghost;
    const mv = (dx, dy, v) => {
      if (/\b(max|tl|tr)\b/.test(s.className)) { if (Math.hypot(dx, dy) < 8) return; const k = (v.clientX - a.left - s.offsetLeft) / s.offsetWidth; tile(win, ''); x = v.clientX - a.left - k * s.offsetWidth - dx; y = v.clientY - a.top - 14 - dy; }
      s.style.left = Math.max(80 - s.offsetWidth, Math.min(a.width - 80, x + dx)) + 'px'; s.style.top = Math.max(0, Math.min(a.height - 34, y + dy)) + 'px';
      snap = v.clientY < a.top + 3 ? 'max' : v.clientX < a.left + 4 ? 'tl' : v.clientX > a.right - 4 ? 'tr' : ''; if (snap && !ghost) { ghost = h('div.ghost'); $('#area').append(ghost); } if (ghost) { ghost.className = 'ghost ' + snap; ghost.hidden = !snap; }
    }; mv.end = () => { ghost?.remove(); if (snap) tile(win, snap); else onwins(); }; return mv;
  });
  drag($('.rs', win.el), () => { const s = win.el, a = s.offsetWidth, b = s.offsetHeight, mv = (dx, dy) => { s.style.width = Math.max(320, a + dx) + 'px'; s.style.height = Math.max(220, b + dy) + 'px'; }; mv.end = () => onwins(); return mv; });
  $('#area').append(win.el); wins.push(win); focusWin(win); return win;
}
export async function closeWin(w) { if (w.closing) return; w.closing = true; let ok = true; try { ok = await w.onclose?.() !== false; } finally { w.closing = false; } if (!ok) return sync(); w.el.remove(); const i = wins.indexOf(w); if (i >= 0) wins.splice(i, 1); sync(); }
export function goBack(w) { if (!w.onback?.()) closeWin(w); }
function drag(el, start) {
  el.addEventListener('pointerdown', e => { if (e.button) return; const mv = start(e); if (!mv) return; const x = e.clientX, y = e.clientY; el.setPointerCapture(e.pointerId);
    const m = v => mv(v.clientX - x, v.clientY - y, v), u = () => { el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); mv.end?.(); }; el.addEventListener('pointermove', m); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); });
}
// Barra de menús de una ventana (solo en pantallas grandes).
export const menubar = ms => h('div.menubar', { role: 'menubar' }, ms.map(([t, f]) => h('button', { type: 'button', role: 'menuitem', 'aria-haspopup': 'menu', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); sheet('', f(), { clientX: r.left, clientY: r.bottom }); } }, t)));
// Botón Atrás del teléfono: retrocede dentro de la app en vez de salir de la página.
export function backButton() {
  history.pushState({ ycd: 1 }, '');
  addEventListener('popstate', () => { if (/vincular=|recibir=/.test(location.hash)) return; const m = $('.mbg'), v = top(); if (m?._end) m._end(); else if (v) goBack(v); else if (!$('#desk')?.classList.contains('menuopen')) { return history.back(); } $('#desk')?.classList.remove('menuopen'); history.pushState({ ycd: 1 }, ''); });
}
export const size = n => n < 1e3 ? n + ' B' : n < 1e6 ? (n / 1e3).toFixed(0) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(1) + ' MB' : (n / 1e9).toFixed(2) + ' GB';
export function save(blob, name) { if (document.documentElement.dataset.demo) return toast('Las descargas no funcionan en la demo, sí en la versión publicada', true); const u = URL.createObjectURL(blob); h('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
