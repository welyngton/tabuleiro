/**
 * Arte original das peças: 2D com volume. Gradientes simulam luz vinda do alto à esquerda,
 * com reflexo suave na peça e sombra difusa projetada no tabuleiro.
 */
export interface Palette { hi: string; mid: string; lo: string; outline: string; gloss: string; groove: string }
export const PALETTES: Record<'w' | 'b', Palette> = {
  w: { hi: '#FFFFFF', mid: '#EDF3F7', lo: '#A9BCC8', outline: '#4E6472', gloss: '#FFFFFF', groove: '#9DB1BE' },
  b: { hi: '#7A90A1', mid: '#4A5E6F', lo: '#26333E', outline: '#141C23', gloss: '#B9CCDA', groove: '#2B3946' },
};

// silhuetas (viewBox 100x100), base apoiada em y≈90
const BASE = `<path d="M23 85 C23 78 31 75 50 75 C69 75 77 78 77 85 C77 90 70 92 50 92 C30 92 23 90 23 85 Z"/>`;
const SHAPES: Record<string, string> = {
  p: `<circle cx="50" cy="27" r="13.5"/><path d="M41 43 C41 49 45 51 45 56 C45 64 37 69 34 78 L66 78 C63 69 55 64 55 56 C55 51 59 49 59 43 Z"/><ellipse cx="50" cy="44" rx="14" ry="5"/>${BASE}`,
  r: `<path d="M35 78 C37 66 38 55 37 43 L63 43 C62 55 63 66 65 78 Z"/><path d="M30 21 Q30 17 34 17 L38 17 Q41 17 41 21 L41 25 L45.5 25 L45.5 21 Q45.5 17 49 17 L51 17 Q54.5 17 54.5 21 L54.5 25 L59 25 L59 21 Q59 17 62 17 L66 17 Q70 17 70 21 L70 37 Q70 45 62 45 L38 45 Q30 45 30 37 Z"/>${BASE}`,
  n: `<path d="M34 78 C32 67 39 60 45 54 C40 57 33 58 28.5 55.5 C23 52.5 23 46 27 42 C32.5 35.5 37.5 30.5 41.5 24.5 C44 19 48 15 53 12.5 L55.5 18 C68.5 20.5 77 34 75 50 C73.5 63 67.5 70 66 78 Z"/>${BASE}`,
  b: `<path d="M36 78 C38 67 42 59 44.5 52 L55.5 52 C58 59 62 67 64 78 Z"/><path d="M50 15 C61.5 22 66.5 32 62.5 42 C60.5 47.5 55.5 50.5 50 50.5 C44.5 50.5 39.5 47.5 37.5 42 C33.5 32 38.5 22 50 15 Z"/><circle cx="50" cy="12" r="5.5"/><ellipse cx="50" cy="51" rx="14.5" ry="4.8"/>${BASE}`,
  q: `<path d="M34 78 C37 64 41 55 42 47 L58 47 C59 55 63 64 66 78 Z"/><path d="M29.5 48 C30 40 27 31 23.5 24 C31 30 35.5 32.5 38.5 32.5 C38.5 26 40 20 42 15.5 C45 23 47.5 27 50 29.5 C52.5 27 55 23 58 15.5 C60 20 61.5 26 61.5 32.5 C64.5 32.5 69 30 76.5 24 C73 31 70 40 70.5 48 Z"/><circle cx="23.5" cy="22.5" r="5"/><circle cx="42" cy="13.5" r="5"/><circle cx="58" cy="13.5" r="5"/><circle cx="76.5" cy="22.5" r="5"/><circle cx="50" cy="24" r="4.5"/><ellipse cx="50" cy="48" rx="16" ry="5"/>${BASE}`,
  k: `<path d="M34 78 C37 64 41 56 42 49 L58 49 C59 56 63 64 66 78 Z"/><path d="M30 49 C25 37 33 30 41.5 30.5 C45.5 30.8 48 32.5 50 35 C52 32.5 54.5 30.8 58.5 30.5 C67 30 75 37 70 49 Z"/><path d="M46 8 Q46 6 48 6 L52 6 Q54 6 54 8 L54 13 L58 13 Q60 13 60 15 L60 18.5 Q60 20.5 58 20.5 L54 20.5 L54 32 L46 32 L46 20.5 L42 20.5 Q40 20.5 40 18.5 L40 15 Q40 13 42 13 L46 13 Z"/><ellipse cx="50" cy="49.5" rx="16" ry="5"/>${BASE}`,
};
// linhas de acabamento (anéis, frisos) e detalhes
const DETAILS: Record<string, string> = {
  p: `<path d="M36 44 Q50 50 64 44" /><path d="M27 84 Q50 90 73 84"/>`,
  r: `<path d="M31 37 Q50 41 69 37"/><path d="M27 84 Q50 90 73 84"/>`,
  n: `<path d="M57 21 C64 30 66 42 62 56"/><path d="M27 84 Q50 90 73 84"/>`,
  b: `<path d="M54 25 L45.5 37"/><path d="M36 51 Q50 57 64 51"/><path d="M27 84 Q50 90 73 84"/>`,
  q: `<path d="M34.5 48 Q50 54 65.5 48"/><path d="M27 84 Q50 90 73 84"/>`,
  k: `<path d="M34.5 49.5 Q50 55.5 65.5 49.5"/><path d="M27 84 Q50 90 73 84"/>`,
};
const EYES: Record<string, string> = { n: `<circle cx="50.5" cy="29.5" r="3.2"/><circle cx="30" cy="48" r="1.8"/>` };
// reflexos (luz no alto à esquerda)
const GLOSS: Record<string, string> = {
  p: `<ellipse cx="44" cy="21.5" rx="4.5" ry="3" transform="rotate(-30 44 21.5)"/><path d="M41 63 C43 58 44.5 56 44 52" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  r: `<rect x="33.5" y="21" width="4" height="15" rx="2"/><path d="M40.5 50 C40.5 58 40 66 38.5 73" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  n: `<path d="M45 22 C40 29 35 34 30 40" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M42 62 C40 66 39 70 39 74" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  b: `<ellipse cx="44" cy="30" rx="3" ry="7" transform="rotate(15 44 30)"/><circle cx="48.3" cy="10.5" r="1.8"/>`,
  q: `<path d="M44.5 57 C43.5 63 42 69 40 74" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="40.5" cy="12" r="1.8"/><circle cx="56.5" cy="12" r="1.8"/>`,
  k: `<ellipse cx="38" cy="38" rx="4.5" ry="2.6" transform="rotate(-25 38 38)"/><path d="M44.5 59 C43.5 64 42 69 40 74" stroke-width="3" stroke-linecap="round" fill="none"/>`,
};

function defs(pal: Palette) {
  return `<defs>
  <linearGradient id="body" gradientUnits="userSpaceOnUse" x1="26" y1="0" x2="78" y2="0">
    <stop offset="0" stop-color="${pal.hi}"/><stop offset=".42" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.lo}"/>
  </linearGradient>
  <linearGradient id="shade" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="92">
    <stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
  </linearGradient>
  <radialGradient id="top" cx=".36" cy=".3" r=".8">
    <stop offset="0" stop-color="${pal.hi}"/><stop offset=".55" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.lo}"/>
  </radialGradient>
  <radialGradient id="dome" cx=".38" cy=".32" r=".75">
    <stop offset="0" stop-color="${pal.hi}"/><stop offset=".6" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.lo}" stop-opacity=".9"/>
  </radialGradient>
  <linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${pal.lo}"/><stop offset=".35" stop-color="${pal.mid}"/><stop offset="1" stop-color="${pal.outline}"/>
  </linearGradient>
  <filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4"/></filter>
</defs>`;
}

function chessSVG(type: string, pal: Palette, size: number) {
  const s = SHAPES[type];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${defs(pal)}
  <ellipse cx="54" cy="90" rx="30" ry="6.5" fill="#000" opacity=".38" filter="url(#blur)"/>
  <g fill="${pal.outline}" stroke="${pal.outline}" stroke-width="5" stroke-linejoin="round">${s}</g>
  <g fill="url(#body)">${s}</g>
  <g fill="url(#shade)">${s}</g>
  <g fill="none" stroke="${pal.groove}" stroke-width="1.6" stroke-linecap="round" opacity=".85">${DETAILS[type] ?? ''}</g>
  <g fill="${pal.outline}">${EYES[type] ?? ''}</g>
  <g fill="${pal.gloss}" stroke="${pal.gloss}" opacity=".75" filter="url(#soft)">${GLOSS[type] ?? ''}</g>
</svg>`;
}

/** pedra de damas deitada no tabuleiro, vista de cima com leve perspectiva */
function checkerSVG(king: boolean, pal: Palette, size: number) {
  const crown = king ? `<g transform="translate(0 -1)"><path d="M36 55 L33 38 L42.5 46 L50 34 L57.5 46 L67 38 L64 55 Z" fill="${pal.outline}" opacity=".35" transform="translate(1.5 2)" filter="url(#soft)"/><path d="M36 55 L33 38 L42.5 46 L50 34 L57.5 46 L67 38 L64 55 Z" fill="#FFC93C" stroke="#B9850A" stroke-width="1.8" stroke-linejoin="round"/><circle cx="33" cy="37" r="2.6" fill="#FFC93C" stroke="#B9850A" stroke-width="1.2"/><circle cx="50" cy="33" r="2.6" fill="#FFC93C" stroke="#B9850A" stroke-width="1.2"/><circle cx="67" cy="37" r="2.6" fill="#FFC93C" stroke="#B9850A" stroke-width="1.2"/><path d="M38 51 H62" stroke="#FFE6A0" stroke-width="2" stroke-linecap="round"/></g>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${defs(pal)}
  <ellipse cx="53.5" cy="56" rx="40" ry="33" fill="#000" opacity=".4" filter="url(#blur)"/>
  <ellipse cx="50" cy="53" rx="39" ry="32" fill="${pal.outline}"/>
  <ellipse cx="50" cy="52.5" rx="37.5" ry="30.5" fill="url(#side)"/>
  <ellipse cx="50" cy="46" rx="39" ry="32" fill="${pal.outline}"/>
  <ellipse cx="50" cy="46" rx="37.5" ry="30.5" fill="url(#top)"/>
  <ellipse cx="50" cy="46" rx="29" ry="23.5" fill="none" stroke="${pal.groove}" stroke-width="2.4"/>
  <ellipse cx="50" cy="46" rx="29" ry="23.5" fill="none" stroke="${pal.hi}" stroke-width="1" opacity=".6" transform="translate(.8 1.2)"/>
  <ellipse cx="52" cy="49" rx="23" ry="18.5" fill="#000" opacity=".28" filter="url(#soft)"/>
  <ellipse cx="50" cy="46" rx="23" ry="18.5" fill="url(#dome)"/>
  <ellipse cx="41" cy="38" rx="8" ry="4.5" transform="rotate(-25 41 38)" fill="${pal.gloss}" opacity=".8" filter="url(#soft)"/>
  <path d="M22 36 C26 27 34 21 44 19" stroke="${pal.gloss}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7" filter="url(#soft)"/>
  ${crown}
</svg>`;
}

export function pieceSVG(type: string, color: 'w' | 'b', size = 128): string {
  const pal = PALETTES[color];
  if (type === 'm' || type === 'K') return checkerSVG(type === 'K', pal, size);
  return chessSVG(type, pal, size);
}
export const svgDataUri = (svg: string) => 'data:image/svg+xml;base64,' + btoa(svg);
export const pieceKey = (type: string, color: string) => `piece-${color}-${type}`;

/** Mascote original: um peãozinho sorridente ("Tito") */
export function mascotSVG(mood: 'happy' | 'wow' | 'think' = 'happy') {
  const mouth = mood === 'wow' ? '<ellipse cx="50" cy="35" rx="3.5" ry="4.5" fill="#22303A"/>' : mood === 'think' ? '<path d="M45 35 h10" stroke="#22303A" stroke-width="3" stroke-linecap="round"/>' : '<path d="M44 32 Q50 39.5 56 32" stroke="#22303A" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
  const base = pieceSVG('p', 'w', 128).replace('</svg>', '');
  return `${base}<circle cx="45" cy="25" r="2.8" fill="#22303A"/><circle cx="55" cy="25" r="2.8" fill="#22303A"/><circle cx="45.9" cy="24.1" r=".9" fill="#fff"/><circle cx="55.9" cy="24.1" r=".9" fill="#fff"/><ellipse cx="40" cy="31" rx="3" ry="1.8" fill="#ff9aa2" opacity=".7"/><ellipse cx="60" cy="31" rx="3" ry="1.8" fill="#ff9aa2" opacity=".7"/>${mouth}</svg>`;
}
