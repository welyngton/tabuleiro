/**
 * Arte original das peças: estilo 2D "flat" com volume (extrusão inferior),
 * sombra projetada e brilho, para dar contraste e profundidade.
 */
export interface Palette { top: string; side: string; detail: string; gloss: string; outline: string }
export const PALETTES: Record<'w' | 'b', Palette> = {
  w: { top: '#F7FBFD', side: '#AFC3CF', detail: '#7F96A4', gloss: '#FFFFFF', outline: '#5E7482' },
  b: { top: '#55697A', side: '#2E3C48', detail: '#22303A', gloss: '#8CA3B4', outline: '#1A242C' },
};

const BASE = `<rect x="24" y="78" width="52" height="12" rx="6"/>`;
const SHAPES: Record<string, string> = {
  p: `<circle cx="50" cy="31" r="14"/><path d="M33 82 Q34 62 44 50 L56 50 Q66 62 67 82 Z"/><rect x="36" y="45" width="28" height="9" rx="4.5"/>${BASE}`,
  r: `<path d="M33 80 L36 44 L64 44 L67 80 Z"/><path d="M29 18 h11 v8 h5 v-8 h10 v8 h5 v-8 h11 v26 a4 4 0 0 1 -4 4 h-34 a4 4 0 0 1 -4 -4 Z"/>${BASE}`,
  n: `<path d="M34 80 C34 68 42 62 46 55 C40 58 33 60 28 57 C22 53 23 46 28 41 L42 27 C44 21 48 16 53 13 L56 19 C69 21 76 36 74 52 C72 66 67 73 67 80 Z"/>${BASE}`,
  b: `<path d="M34 82 Q36 62 44 50 L56 50 Q64 62 66 82 Z"/><ellipse cx="50" cy="35" rx="14" ry="17"/><circle cx="50" cy="14" r="5.5"/><rect x="36" y="46" width="28" height="8" rx="4"/>${BASE}`,
  q: `<path d="M32 82 Q36 62 42 48 L58 48 Q64 62 68 82 Z"/><path d="M29 50 L23 23 L37 36 L40 15 L50 31 L60 15 L63 36 L77 23 L71 50 Z"/><circle cx="23" cy="22" r="5"/><circle cx="40" cy="14" r="5"/><circle cx="60" cy="14" r="5"/><circle cx="77" cy="22" r="5"/><circle cx="50" cy="26" r="5"/>${BASE}`,
  k: `<path d="M32 82 Q36 62 42 50 L58 50 Q64 62 68 82 Z"/><path d="M28 52 Q24 34 40 32 Q50 30 60 32 Q76 34 72 52 Z"/><rect x="45.5" y="8" width="9" height="26" rx="3"/><rect x="38" y="15" width="24" height="9" rx="3"/>${BASE}`,
  // damas: disco visto levemente de cima
  m: `<ellipse cx="50" cy="48" rx="38" ry="34"/>`,
  K: `<ellipse cx="50" cy="48" rx="38" ry="34"/>`,
};
// detalhes desenhados por cima da face superior
const DETAILS: Record<string, string> = {
  b: `<path d="M53 26 L45 38" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  n: `<circle cx="51" cy="30" r="3.5"/><path d="M57 22 Q63 34 61 50" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
  r: `<rect x="38" y="58" width="24" height="4" rx="2"/>`,
  m: `<ellipse cx="50" cy="48" rx="26" ry="22" fill="none" stroke-width="4"/>`,
  K: `<ellipse cx="50" cy="48" rx="26" ry="22" fill="none" stroke-width="4"/><path d="M34 56 L31 36 L41 45 L50 31 L59 45 L69 36 L66 56 Z" stroke="none"/>`,
};
const GLOSS: Record<string, string> = {
  p: `<ellipse cx="44" cy="26" rx="4.5" ry="3"/>`,
  r: `<rect x="33" y="22" width="5" height="16" rx="2.5"/>`,
  n: `<ellipse cx="40" cy="36" rx="5" ry="2.5" transform="rotate(-40 40 36)"/>`,
  b: `<ellipse cx="43" cy="30" rx="3.5" ry="6"/>`,
  q: `<ellipse cx="40" cy="58" rx="3" ry="8"/>`,
  k: `<ellipse cx="38" cy="40" rx="5" ry="3"/>`,
  m: `<ellipse cx="34" cy="34" rx="7" ry="4" transform="rotate(-30 34 34)"/>`,
  K: `<ellipse cx="30" cy="38" rx="5" ry="3" transform="rotate(-40 30 38)"/>`,
};

export function pieceSVG(type: string, color: 'w' | 'b', size = 128): string {
  const pal = PALETTES[color];
  const shape = SHAPES[type];
  const depth = type === 'm' || type === 'K' ? 9 : 6;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <ellipse cx="50" cy="${type === 'm' || type === 'K' ? 88 : 92}" rx="34" ry="6" fill="#000" opacity="0.28"/>
  <g transform="translate(0 ${depth})" fill="${pal.outline}" stroke="${pal.outline}" stroke-width="5" stroke-linejoin="round">${shape}</g>
  <g fill="${pal.outline}" stroke="${pal.outline}" stroke-width="5" stroke-linejoin="round">${shape}</g>
  <g transform="translate(0 ${depth})" fill="${pal.side}">${shape}</g>
  <g fill="${pal.side}" transform="translate(0 ${depth / 2})">${shape}</g>
  <g fill="${pal.top}">${shape}</g>
  <g fill="${pal.detail}" stroke="${pal.detail}">${DETAILS[type] ?? ''}</g>
  <g fill="${pal.gloss}" opacity="0.85">${GLOSS[type] ?? ''}</g>
</svg>`;
}
export const svgDataUri = (svg: string) => 'data:image/svg+xml;base64,' + btoa(svg);
export const pieceKey = (type: string, color: string) => `piece-${color}-${type}`;

/** Mascote original: um peãozinho sorridente ("Tito") */
export function mascotSVG(mood: 'happy' | 'wow' | 'think' = 'happy') {
  const mouth = mood === 'wow' ? '<ellipse cx="50" cy="41" rx="4" ry="5" fill="#22303A"/>' : mood === 'think' ? '<path d="M44 42 h12" stroke="#22303A" stroke-width="3" stroke-linecap="round"/>' : '<path d="M43 39 Q50 47 57 39" stroke="#22303A" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const base = pieceSVG('p', 'w', 128).replace('</svg>', '');
  return `${base}<circle cx="44.5" cy="30" r="3.2" fill="#22303A"/><circle cx="55.5" cy="30" r="3.2" fill="#22303A"/><circle cx="45.5" cy="29" r="1" fill="#fff"/><circle cx="56.5" cy="29" r="1" fill="#fff"/><ellipse cx="39" cy="37" rx="3.5" ry="2" fill="#ff9aa2" opacity=".7"/><ellipse cx="61" cy="37" rx="3.5" ry="2" fill="#ff9aa2" opacity=".7"/>${mouth}</svg>`;
}
