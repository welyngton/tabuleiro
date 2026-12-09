/** Marca do Tabuleiro: ícone, favicon, banner da home e ícone do Ludo, todos no estilo "mesa de madeira". */
import { pieceSVG, mascotSVG, svgDataUri } from './pieces';
import { ludoPawnSVG, dieSVG, dominoSVG, LUDO_HEX } from '../tgames/art';

const WAL = '#5a3418', WAL_D = '#2e190a', WAL_L = '#7a4a24', MAP = '#eccb93', MAP_D = '#b07a43', IVORY = '#fbf3e0';

/** tabuleirinho 3x3 de madeira dentro de um ladrilho de nogueira */
function tile(withFace: boolean) {
  const sq: string[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) sq.push(`<rect x="${17 + c * 22}" y="${15 + r * 22}" width="22" height="22" fill="${(r + c) % 2 ? MAP_D : MAP}"/>`);
  // Pino, o peãozinho de marfim
  const pawn = `
    <ellipse cx="52" cy="86" rx="22" ry="5.5" fill="#000" opacity=".3"/>
    <path d="M30 84 C30 72 36 66 42 60 L40 56 C37 54 37 50 40 48 L44 47 C40 44 38 40 38 36 C38 28 44 22 50 22 C56 22 62 28 62 36 C62 40 60 44 56 47 L60 48 C63 50 63 54 60 56 L58 60 C64 66 70 72 70 84 Z" fill="${WAL_D}" stroke="${WAL_D}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M30 82 C30 72 36 66 42 60 L40 56 C37 54 37 50 40 48 L44 47 C40 44 38 40 38 36 C38 28 44 22 50 22 C56 22 62 28 62 36 C62 40 60 44 56 47 L60 48 C63 50 63 54 60 56 L58 60 C64 66 70 72 70 82 Z" fill="${IVORY}"/>
    <path d="M58 60 C64 66 70 72 70 82 L62 82 C62 72 58 66 53 60 Z M56 47 L60 48 C63 50 63 54 60 56 L55 56 Z M56 26 C60 29 62 33 62 36 C62 40 60 44 56 47 L52 47 C57 42 58 33 56 26Z" fill="#d9c49a"/>
    <rect x="30" y="80" width="40" height="5" rx="2.5" fill="#d9c49a"/>
    <ellipse cx="44" cy="30" rx="4.5" ry="3" transform="rotate(-30 44 30)" fill="#fff"/>
    ${withFace ? `<circle cx="45.5" cy="36" r="2.4" fill="${WAL_D}"/><circle cx="54.5" cy="36" r="2.4" fill="${WAL_D}"/><path d="M45.5 41 Q50 45.5 54.5 41" stroke="${WAL_D}" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="41.5" cy="41" rx="2.4" ry="1.5" fill="#ff9aa2" opacity=".75"/><ellipse cx="58.5" cy="41" rx="2.4" ry="1.5" fill="#ff9aa2" opacity=".75"/>` : ''}`;
  return `
  <defs><linearGradient id="bw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${WAL_L}"/><stop offset="1" stop-color="${WAL}"/></linearGradient></defs>
  <rect x="2" y="5" width="96" height="94" rx="22" fill="${WAL_D}"/>
  <rect x="2" y="2" width="96" height="92" rx="22" fill="url(#bw)"/>
  <path d="M10 22 Q50 18 90 24 M8 50 Q50 46 92 52 M10 76 Q50 72 90 78" stroke="#000" stroke-opacity=".12" stroke-width="2" fill="none"/>
  <rect x="14" y="12" width="72" height="72" rx="9" fill="${WAL_D}"/>
  <clipPath id="bc"><rect x="17" y="15" width="66" height="66" rx="7"/></clipPath><g clip-path="url(#bc)">${sq.join('')}</g>
  <g transform="translate(50 50) scale(.8) translate(-50 -52)">${pawn}</g>`;
}

/** ícone do app (com o rosto do Pino) */
export const brandIconSVG = (size = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${tile(true)}</svg>`;
/** favicon: mesmo desenho, sem detalhes miúdos */
export const faviconSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${tile(false)}</svg>`;

/** ícone do Ludo: tabuleiro em cruz com as 4 casas coloridas e um peão */
export function ludoIconSVG(size = 96) {
  const [R, G, Y, B] = LUDO_HEX;
  const home = (x: number, y: number, c: typeof R) => `<rect x="${x}" y="${y}" width="34" height="34" rx="6" fill="${c.top}"/><rect x="${x + 7}" y="${y + 7}" width="20" height="20" rx="4" fill="#fff"/><circle cx="${x + 13}" cy="${y + 13}" r="3" fill="${c.side}"/><circle cx="${x + 21}" cy="${y + 21}" r="3" fill="${c.side}"/>`;
  const pawn = svgDataUri(ludoPawnSVG(0, 100));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect x="6" y="9" width="88" height="88" rx="14" fill="#000" opacity=".25"/>
  <rect x="4" y="4" width="88" height="88" rx="14" fill="#fff" stroke="#c9d6de" stroke-width="2"/>
  ${home(8, 8, R)}${home(54, 8, G)}${home(54, 54, Y)}${home(8, 54, B)}
  <path d="M42 42 L54 42 L48 48Z" fill="${G.top}"/><path d="M54 42 L54 54 L48 48Z" fill="${Y.top}"/><path d="M54 54 L42 54 L48 48Z" fill="${B.top}"/><path d="M42 54 L42 42 L48 48Z" fill="${R.top}"/>
  <rect x="42" y="12" width="12" height="26" rx="2" fill="${G.board}" opacity=".8"/><rect x="58" y="42" width="26" height="12" rx="2" fill="${Y.board}" opacity=".8"/>
  <rect x="42" y="58" width="12" height="26" rx="2" fill="${B.board}" opacity=".8"/><rect x="12" y="42" width="26" height="12" rx="2" fill="${R.board}" opacity=".8"/>
  <image href="${pawn}" x="40" y="26" width="46" height="46"/>
</svg>`;
}

/** arte da home: feltro verde com moldura de madeira e as peças dos jogos ao redor do Pino */
export function heroArtSVG() {
  const im = (src: string, x: number, y: number, w: number, rot = 0) => `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${w}" transform="rotate(${rot} ${x + w / 2} ${y + w / 2})"/>`;
  const P = (t: string, c: 'w' | 'b') => svgDataUri(pieceSVG(t, c, 128));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420">
  <defs>
    <radialGradient id="fe" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2f8a4d"/><stop offset=".6" stop-color="#1f6b3a"/><stop offset="1" stop-color="#134a27"/></radialGradient>
    <linearGradient id="wo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${WAL_L}"/><stop offset="1" stop-color="${WAL}"/></linearGradient>
    <filter id="nz"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 .05 0 0 0 0 0 0 0 0 .18 0"/></filter>
  </defs>
  <rect x="4" y="12" width="592" height="404" rx="34" fill="${WAL_D}"/>
  <rect x="4" y="4" width="592" height="404" rx="34" fill="url(#wo)"/>
  <path d="M20 30 Q300 22 580 34 M16 380 Q300 372 584 386" stroke="#000" stroke-opacity=".14" stroke-width="3" fill="none"/>
  <rect x="26" y="26" width="548" height="360" rx="20" fill="${WAL_D}"/>
  <rect x="30" y="30" width="540" height="352" rx="18" fill="url(#fe)"/>
  <rect x="30" y="30" width="540" height="352" rx="18" filter="url(#nz)"/>
  <ellipse cx="300" cy="330" rx="230" ry="26" fill="#000" opacity=".18"/>
  ${im(svgDataUri(dominoSVG(6, 3)), 70, 70, 110, -18)}
  ${im(P('n', 'b'), 60, 210, 130, -6)}
  ${im(svgDataUri(dieSVG(5, 96)), 170, 250, 96, 12)}
  ${im(svgDataUri(ludoPawnSVG(0, 100)), 405, 70, 100, 8)}
  ${im(P('K', 'w'), 430, 200, 120, 0)}
  ${im(P('q', 'w'), 340, 236, 108, 6)}
  ${im(svgDataUri(mascotSVG('happy')), 205, 70, 200, 0)}
  ${im(svgDataUri(ludoPawnSVG(3, 100)), 175, 60, 64, -10)}
</svg>`;
}
