import { h, modal, toast } from '../ui/dom';
import type { Color, GameEngine } from '../games/types';
import type { ChessEngine } from '../games/chess/engine';
import { track } from '../lib/firebase';

export interface ExportMeta { white: string; black: string; result: { winner: Color | null; reason: string } | null; event: string; timeControl?: string; date?: Date }

const resultTag = (r: ExportMeta['result']) => (!r ? '*' : r.winner === 'w' ? '1-0' : r.winner === 'b' ? '0-1' : '1/2-1/2');
const pgnDate = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

/** Xadrez → PGN; Damas → PDN (GameType 26 = damas brasileiras, notação algébrica) */
export function exportText(e: GameEngine, m: ExportMeta): { text: string; ext: string; mime: string } {
  const date = pgnDate(m.date ?? new Date());
  const res = resultTag(m.result);
  const headers: [string, string][] = [['Event', m.event], ['Site', 'xadrez-2b8b6.web.app'], ['Date', date], ['White', m.white], ['Black', m.black], ['Result', res]];
  if (m.timeControl) headers.push(['TimeControl', m.timeControl]);
  if (m.result) headers.push(['Termination', m.result.reason]);
  if (e.kind === 'chess') {
    const c = (e as ChessEngine).c;
    for (const [k, v] of headers) c.setHeader(k, v);
    let pgn = c.pgn({ maxWidth: 80 });
    if (!/(1-0|0-1|1\/2-1\/2|\*)\s*$/.test(pgn)) pgn += ' ' + res;
    return { text: pgn + '\n', ext: 'pgn', mime: 'application/x-chess-pgn' };
  }
  headers.splice(1, 0, ['GameType', '26']);
  const hist = e.history();
  const parts: string[] = [];
  for (let i = 0; i < hist.length; i += 2) parts.push(`${i / 2 + 1}. ${hist[i]}${hist[i + 1] ? ' ' + hist[i + 1] : ''}`);
  parts.push(res);
  const body = parts.join(' ').replace(/(.{1,80})(\s|$)/g, '$1\n').trim();
  return { text: headers.map(([k, v]) => `[${k} "${v.replace(/"/g, "'")}"]`).join('\n') + '\n\n' + body + '\n', ext: 'pdn', mime: 'text/plain' };
}

export function showExport(e: GameEngine, m: ExportMeta) {
  const { text, ext, mime } = exportText(e, m);
  const ta = h('textarea', { class: 'export', readonly: true }, text);
  const name = `${e.kind === 'chess' ? 'xadrez' : 'damas'}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${ext}`;
  track('export_moves', { game: e.kind });
  modal(h('div', { class: 'col' },
    h('h3', { style: { margin: 0 } }, 'Exportar lances'),
    h('div', { class: 'small muted' }, e.kind === 'chess' ? 'Formato PGN, aceito pelo Lichess, Chess.com e outros programas de xadrez.' : 'Formato PDN (damas brasileiras, notação algébrica).'),
    ta,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => { navigator.clipboard?.writeText(text).then(() => toast('Lances copiados!'), () => { ta.select(); document.execCommand('copy'); toast('Lances copiados!'); }); } }, 'Copiar'),
      h('button', { class: 'btn ok', onclick: () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: mime })), download: name });
        document.body.appendChild(a); a.click(); a.remove();
      } }, `Baixar .${ext}`))));
}
