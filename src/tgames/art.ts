/** Artes originais dos jogos de turno: estilo 2D chapado, com contorno, lateral "extrudada", brilho e sombra deitada. */
import { pieceSVG } from '../art/pieces';

export const LUDO_HEX = [
  { top: '#ff6b6b', side: '#d93a3a', out: '#a32424', light: '#ffd0d0', board: '#ff8a8a', soft: '#ffe3e3' },
  { top: '#6fd12a', side: '#47a30f', out: '#2f7a05', light: '#ddffc0', board: '#8be04f', soft: '#e7f9d8' },
  { top: '#ffd23f', side: '#e0a800', out: '#a87a00', light: '#fff4c4', board: '#ffd95e', soft: '#fff5cf' },
  { top: '#3db8f5', side: '#1287c8', out: '#0b5f8f', light: '#cdeeff', board: '#62c6f7', soft: '#dcf2fd' },
];

const svg = (w: number, h: number, body: string, vb = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;

/** peão de Ludo: cabeça esférica + corpo em sino */
export function ludoPawnSVG(c: number, size = 128) {
  const p = LUDO_HEX[c];
  const body = 'M30 84 C30 70 38 62 44 52 C40 49 38 45 38 41 C38 33 44 27 50 27 C56 27 62 33 62 41 C62 45 60 49 56 52 C62 62 70 70 70 84 Z';
  return svg(size, size, `
  <ellipse cx="55" cy="88" rx="27" ry="8" fill="#000" opacity=".28"/>
  <path d="${body}" transform="translate(0 4)" fill="${p.out}" stroke="${p.out}" stroke-width="6" stroke-linejoin="round"/>
  <path d="${body}" fill="${p.out}" stroke="${p.out}" stroke-width="6" stroke-linejoin="round"/>
  <path d="${body}" transform="translate(0 4)" fill="${p.side}"/>
  <path d="${body}" fill="${p.top}"/>
  <path d="M30 84 C30 70 38 62 44 52 L50 52 C46 62 42 72 42 84 Z" fill="#fff" opacity=".18"/>
  <path d="M58 54 C64 63 70 70 70 84 L62 84 C62 72 60 62 54 54 Z" fill="#000" opacity=".12"/>
  <ellipse cx="50" cy="84" rx="20" ry="5" fill="${p.side}"/>
  <circle cx="50" cy="40" r="13" fill="${p.top}"/>
  <path d="M50 27 A13 13 0 0 1 63 40 A13 13 0 0 1 50 53 A16 16 0 0 0 58 40 A16 16 0 0 0 50 27Z" fill="#000" opacity=".13"/>
  <ellipse cx="45" cy="34" rx="5" ry="3.2" transform="rotate(-30 45 34)" fill="#fff" opacity=".85"/>
  <ellipse cx="38" cy="66" rx="2.6" ry="7" transform="rotate(25 38 66)" fill="#fff" opacity=".55"/>`, '0 0 100 100');
}

/** dado com pontos */
export function dieSVG(v: number, size = 96, tint = '#ffffff') {
  const P: Record<number, [number, number][]> = { 1: [[50, 46]], 2: [[33, 29], [67, 63]], 3: [[33, 29], [50, 46], [67, 63]], 4: [[33, 29], [67, 29], [33, 63], [67, 63]], 5: [[33, 29], [67, 29], [50, 46], [33, 63], [67, 63]], 6: [[33, 27], [67, 27], [33, 46], [67, 46], [33, 65], [67, 65]] };
  const dots = (P[v] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#2b3a45"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff" opacity=".35"/>`).join('');
  return svg(size, size, `
  <rect x="14" y="20" width="80" height="76" rx="18" fill="#000" opacity=".25"/>
  <rect x="10" y="8" width="80" height="84" rx="18" fill="#8fa5b3"/>
  <rect x="10" y="8" width="80" height="78" rx="18" fill="${tint}" stroke="#8fa5b3" stroke-width="3"/>
  <rect x="18" y="13" width="40" height="8" rx="4" fill="#fff" opacity=".9"/>
  ${dots}`, '0 0 100 100');
}

/** pedra de dominó em pé (64x124); a peça é girada pelo motor gráfico quando deitada */
export function dominoSVG(a: number, b: number, back = false) {
  const W = 64, H = 124;
  const P: Record<number, [number, number][]> = { 0: [], 1: [[32, 30]], 2: [[20, 18], [44, 42]], 3: [[20, 18], [32, 30], [44, 42]], 4: [[20, 18], [44, 18], [20, 42], [44, 42]], 5: [[20, 18], [44, 18], [32, 30], [20, 42], [44, 42]], 6: [[20, 16], [44, 16], [20, 30], [44, 30], [20, 44], [44, 44]] };
  const pips = (n: number, dy: number) => P[n].map(([x, y]) => `<circle cx="${x}" cy="${y + dy}" r="5.4" fill="#22303a"/>`).join('');
  const face = back
    ? `<rect x="4" y="2" width="56" height="112" rx="10" fill="#2fa38f"/><rect x="11" y="9" width="42" height="98" rx="7" fill="none" stroke="#7fe0cd" stroke-width="3"/><circle cx="32" cy="58" r="9" fill="#7fe0cd"/><circle cx="32" cy="58" r="4" fill="#2fa38f"/>`
    : `<rect x="4" y="2" width="56" height="112" rx="10" fill="#fffaf0"/><rect x="12" y="58" width="40" height="3" rx="1.5" fill="#c9b99a"/><circle cx="32" cy="59.5" r="3.4" fill="#b8a27a"/>${pips(a, 0)}${pips(b, 58)}<rect x="9" y="6" width="22" height="6" rx="3" fill="#fff"/>`;
  return svg(W, H, `
  <rect x="7" y="10" width="56" height="113" rx="10" fill="#000" opacity=".22"/>
  <rect x="4" y="2" width="56" height="118" rx="10" fill="${back ? '#1d6f61' : '#c9b99a'}" stroke="${back ? '#134a41' : '#8f7f62'}" stroke-width="2"/>
  ${face}`);
}

/** pino de Resta Um: bolinha brilhante */
export function pegSVG(size = 96, color = '#ff9f1c', dark = '#c96f00') {
  return svg(size, size, `
  <ellipse cx="54" cy="80" rx="27" ry="9" fill="#000" opacity=".3"/>
  <circle cx="50" cy="52" r="30" fill="${dark}"/>
  <circle cx="50" cy="48" r="29" fill="${color}"/>
  <path d="M21 48 A29 29 0 0 0 79 48 A29 24 0 0 1 21 48" fill="${dark}" opacity=".35"/>
  <ellipse cx="39" cy="35" rx="10" ry="6" transform="rotate(-30 39 35)" fill="#fff" opacity=".85"/>
  <circle cx="61" cy="30" r="3" fill="#fff" opacity=".6"/>`, '0 0 100 100');
}
/** marcador de alvo (anel) */
export function ringSVG(color: string, size = 96) {
  return svg(size, size, `<circle cx="50" cy="50" r="34" fill="${color}" opacity=".22"/><circle cx="50" cy="50" r="34" fill="none" stroke="${color}" stroke-width="7"/>`, '0 0 100 100');
}
export function dotSVG(color: string, size = 64) {
  return svg(size, size, `<circle cx="50" cy="54" r="20" fill="#000" opacity=".18"/><circle cx="50" cy="50" r="20" fill="${color}"/><circle cx="44" cy="44" r="6" fill="#fff" opacity=".6"/>`, '0 0 100 100');
}
export const discSVG = (c: 'w' | 'b', size = 128) => pieceSVG('m', c, size);
