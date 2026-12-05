export interface TimeControl { base: number; inc: number; cap: number } // minutos, s, s por captura
export const PRESETS: { name: string; tc: TimeControl }[] = [
  { name: 'Sem relógio', tc: { base: 0, inc: 0, cap: 0 } },
  { name: 'Bala 1+0', tc: { base: 1, inc: 0, cap: 0 } },
  { name: 'Blitz 3+2', tc: { base: 3, inc: 2, cap: 0 } },
  { name: 'Blitz 5+0', tc: { base: 5, inc: 0, cap: 0 } },
  { name: 'Rápida 10+0', tc: { base: 10, inc: 0, cap: 0 } },
  { name: 'Rápida 15+10', tc: { base: 15, inc: 10, cap: 0 } },
  { name: 'Caçador 3+0 +5s/captura', tc: { base: 3, inc: 0, cap: 5 } },
  { name: 'Caçador 5+2 +3s/captura', tc: { base: 5, inc: 2, cap: 3 } },
];
export function tcLabel(tc: TimeControl) {
  if (!tc.base) return 'Sem relógio';
  let s = `${tc.base}+${tc.inc}`;
  if (tc.cap) s += ` · +${tc.cap}s por captura`;
  return s;
}
/** novo tempo de quem jogou */
export function afterMove(remaining: number, elapsed: number, tc: TimeControl, captured: number) {
  return remaining - elapsed + tc.inc * 1000 + (captured > 0 ? tc.cap * 1000 : 0);
}
