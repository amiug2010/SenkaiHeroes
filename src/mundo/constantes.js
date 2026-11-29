// Medidas do mapa e formato da costa e da montanha.
export const BA = { x: 132, y: 24 }; // clareira do chefe
export const T = 32, MW = 150, MH = 50, TUN = [23, 24, 25], VC = { x: 84, y: 24 };
export const BLOQ = new Set([0, 4, 6]); // água, montanha, escombros
export const praia = y => 7 + 2.2*Math.sin(y*.23) + 1.3*Math.sin(y*.61 + 1);
export const m0 = y => 50 + 2.5*Math.sin(y*.21) + 1.2*Math.sin(y*.7);
export const m1 = y => 61 + 2*Math.sin(y*.17 + 2);
export function semente(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
