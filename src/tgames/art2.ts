/** Artes originais dos novos jogos: peças de madeira (jogos africanos), Xiangqi, Go, batalha naval e jogo da velha. */
const svg = (w: number, h: number, body: string, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`;

export const AF_COLORS = {
  red: { top: '#d9452c', ring: '#b8331d', side: '#97261a', out: '#5e150c', hi: '#ffb59f' },
  black: { top: '#3b2b24', ring: '#2a1d18', side: '#191210', out: '#0b0706', hi: '#9c8579' },
  gold: { top: '#f4c64e', ring: '#d9a42b', side: '#b07c12', out: '#6e4c06', hi: '#fff3c4' },
};
/** peça de madeira torneada vista de cima, com lateral e sulco */
export function afPieceSVG(c: keyof typeof AF_COLORS, size = 112) {
  const p = AF_COLORS[c];
  const star = c === 'gold' ? `<path d="M50 30 L55 42 L68 42 L58 50 L62 62 L50 55 L38 62 L42 50 L32 42 L45 42 Z" fill="${p.side}" opacity=".85"/>` : '';
  return svg(size, size, `
  <ellipse cx="53" cy="70" rx="38" ry="18" fill="#000" opacity=".3"/>
  <ellipse cx="50" cy="58" rx="38" ry="30" fill="${p.out}"/>
  <ellipse cx="50" cy="56" rx="36" ry="28" fill="${p.side}"/>
  <rect x="14" y="44" width="72" height="12" fill="${p.side}"/>
  <ellipse cx="50" cy="44" rx="38" ry="30" fill="${p.out}"/>
  <ellipse cx="50" cy="44" rx="36" ry="28" fill="${p.top}"/>
  <ellipse cx="50" cy="44" rx="24" ry="18" fill="none" stroke="${p.ring}" stroke-width="4"/>
  ${star}
  <ellipse cx="34" cy="31" rx="10" ry="5" transform="rotate(-20 34 31)" fill="${p.hi}" opacity=".7"/>`);
}

/** X e O chunky do jogo da velha */
export function tttSVG(c: 'x' | 'o', size = 128) {
  if (c === 'o') return svg(size, size, `
  <circle cx="53" cy="56" r="30" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="18"/>
  <circle cx="50" cy="54" r="30" fill="none" stroke="#e07f00" stroke-width="18"/>
  <circle cx="50" cy="49" r="30" fill="none" stroke="#ff9600" stroke-width="18"/>
  <path d="M27 38 A30 30 0 0 1 46 20" fill="none" stroke="#ffd28a" stroke-width="5" stroke-linecap="round"/>`);
  const arm = (dx: number, dy: number, col: string, w: number) => `<path d="M${24 + dx} ${24 + dy} L${76 + dx} ${76 + dy} M${76 + dx} ${24 + dy} L${24 + dx} ${76 + dy}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  return svg(size, size, `${arm(3, 7, 'rgba(0,0,0,.22)', 20)}${arm(0, 5, '#1899d6', 20)}${arm(0, 0, '#1cb0f6', 20)}<path d="M27 25 L40 38" stroke="#bfe9ff" stroke-width="5" stroke-linecap="round"/>`);
}

export const XQ_CHARS: Record<string, string> = { rK: '帥', rA: '仕', rE: '相', rH: '傌', rR: '俥', rC: '炮', rP: '兵', bK: '將', bA: '士', bE: '象', bH: '馬', bR: '車', bC: '砲', bP: '卒' };
/** peça de Xiangqi: disco de madeira com anel e ideograma */
export function xqPieceSVG(code: string, size = 112) {
  const red = code[0] === 'r';
  const ink = red ? '#c62f22' : '#23313a';
  return svg(size, size, `
  <ellipse cx="53" cy="60" rx="40" ry="38" fill="#000" opacity=".28"/>
  <circle cx="50" cy="54" r="41" fill="#a87a3d"/>
  <circle cx="50" cy="48" r="41" fill="#7d5626"/>
  <circle cx="50" cy="48" r="39" fill="#f7e3b5"/>
  <circle cx="50" cy="48" r="31" fill="none" stroke="${ink}" stroke-width="3.5"/>
  <path d="M20 40 A31 31 0 0 1 44 17" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  <text x="50" y="49" text-anchor="middle" dominant-baseline="central" font-size="38" font-weight="700" fill="${ink}" font-family="'Noto Serif CJK SC','Noto Serif SC','Songti SC','STSong','SimSun','Noto Sans CJK SC','PingFang SC','Microsoft YaHei','WenQuanYi Zen Hei',serif">&#${XQ_CHARS[code].codePointAt(0)};</text>`);
}

/** pedras de Go: chapadas, com lateral e brilho */
export function goStoneSVG(c: 'b' | 'w', size = 96) {
  const [top, side, hi] = c === 'b' ? ['#2b3238', '#11161a', '#8a979f'] : ['#fbfdfe', '#b8c6cf', '#ffffff'];
  return svg(size, size, `
  <ellipse cx="53" cy="58" rx="44" ry="42" fill="#000" opacity=".3"/>
  <circle cx="50" cy="52" r="45" fill="${side}"/>
  <circle cx="50" cy="48" r="45" fill="${top}"/>
  <path d="M8 52 A45 45 0 0 0 92 52 A45 38 0 0 1 8 52" fill="#000" opacity="${c === 'b' ? '.25' : '.08'}"/>
  <ellipse cx="34" cy="30" rx="13" ry="7" transform="rotate(-35 34 30)" fill="${hi}" opacity="${c === 'b' ? '.55' : '.9'}"/>`);
}
export const goMarkSVG = (col: string) => svg(64, 64, `<circle cx="50" cy="48" r="16" fill="none" stroke="${col}" stroke-width="9"/>`);
export const goTerrSVG = (col: string) => svg(40, 40, `<rect x="30" y="30" width="40" height="40" rx="8" fill="${col}" opacity=".85"/>`);

/** navio visto de cima, `len` casas na horizontal (cada casa = 100 unidades) */
export function shipSVG(len: number, cell = 46, sunk = false) {
  const W = len * 100;
  const [hull, deck, dark] = sunk ? ['#6d5a52', '#8e7a70', '#3f322d'] : ['#7f97a6', '#b9cad4', '#4b6170'];
  let parts = '';
  for (let i = 0; i < len; i++) {
    const cx = i * 100 + 50;
    if (i === 0 || i === len - 1) continue;
    parts += `<rect x="${cx - 22}" y="34" width="44" height="32" rx="8" fill="${dark}"/><rect x="${cx - 18}" y="30" width="36" height="28" rx="7" fill="${deck}"/>`;
  }
  if (len === 2) parts = `<circle cx="100" cy="47" r="15" fill="${dark}"/><circle cx="100" cy="44" r="11" fill="${deck}"/>`;
  return svg(len * cell, cell, `
  <path d="M14 58 Q14 82 40 84 L${W - 60} 84 Q${W - 8} 80 ${W - 6} 54 Q${W - 8} 28 ${W - 60} 24 L40 24 Q14 26 14 58 Z" fill="#000" opacity=".25"/>
  <path d="M10 50 Q10 78 36 80 L${W - 64} 80 Q${W - 12} 76 ${W - 8} 50 Q${W - 12} 24 ${W - 64} 20 L36 20 Q10 22 10 50 Z" fill="${dark}"/>
  <path d="M10 47 Q10 74 36 76 L${W - 64} 76 Q${W - 12} 72 ${W - 8} 47 Q${W - 12} 20 ${W - 64} 16 L36 16 Q10 18 10 47 Z" fill="${hull}"/>
  <path d="M40 24 L${W - 64} 24" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>
  ${parts}
  ${sunk ? `<path d="M30 30 L${W - 40} 70 M30 70 L${W - 40} 30" stroke="#2a1c17" stroke-width="7" opacity=".55"/>` : ''}`, `0 0 ${W} 100`);
}
export const fireSVG = () => svg(64, 64, `
  <circle cx="50" cy="54" r="30" fill="#000" opacity=".2"/>
  <path d="M50 12 C60 30 78 36 74 60 C72 78 60 86 50 86 C38 86 26 78 26 60 C26 46 36 42 38 28 C44 38 46 40 50 12 Z" fill="#ff4b4b"/>
  <path d="M50 38 C56 48 64 52 62 66 C60 76 55 80 50 80 C44 80 38 76 38 66 C38 58 44 54 50 38 Z" fill="#ffc800"/>
  <circle cx="44" cy="64" r="4" fill="#fff" opacity=".8"/>`);
export const splashSVG = () => svg(64, 64, `
  <circle cx="50" cy="50" r="24" fill="none" stroke="#fff" stroke-width="7" opacity=".9"/>
  <circle cx="50" cy="50" r="9" fill="#fff" opacity=".9"/>`);

/** ícone de batalha naval para cartões */
export const battleIconSVG = (size = 96) => svg(size, size, `
  <rect x="8" y="14" width="84" height="80" rx="18" fill="#1287c8"/>
  <rect x="8" y="8" width="84" height="80" rx="18" fill="#3db8f5"/>
  <path d="M18 34 q8 -6 16 0 t16 0 t16 0 t16 0" stroke="#bfe9ff" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M20 58 Q20 70 32 70 L66 70 Q82 68 82 56 Z" fill="#4b6170"/>
  <path d="M20 54 Q20 66 32 66 L66 66 Q82 64 82 52 Z" fill="#b9cad4"/>
  <rect x="38" y="40" width="20" height="14" rx="4" fill="#7f97a6"/>
  <path d="M68 22 C72 30 80 32 78 42 C76 48 66 48 64 42 C62 36 68 32 68 22 Z" fill="#ff4b4b"/>`);
