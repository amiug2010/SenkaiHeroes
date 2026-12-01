// Medidas do mapa e formato da costa e da montanha.
export const BA = { x: 132, y: 24 }; // clareira do chefe
export const T = 32, MW = 492, MH = 50, TUN = [23, 24, 25], VC = { x: 84, y: 24 };
// O mapa tem duas áreas separadas por uma faixa de vazio (só se passa pelo portal):
// o mundo normal (colunas 0 a 149) e o mundo roxo (colunas 153 a 239).
export const MUNDO_W = 150, VAZIO = [150, 152], ROXA_X0 = 153, ROXA_X1 = 240;
// Arco do Reino Toad (colunas 243 em diante): o reino, o interior do museu e a estrada da viagem de carroça.
export const TOAD = { x0: 243, x1: 332, chegada: { x: 250, y: 25 }, praca: { x: 284, y: 25 }, muro: 322, portao: { x: 322, y: 25 }, curandeiro: { x: 262, y: 20 } };
export const MUSEU = { x0: 336, x1: 377, y0: 10, y1: 40, entrada: { x: 339, y: 25 } };   // salão do museu (bem maior por dentro)
export const ESTRADA = { x0: 381, x1: 438, y: 25 };
// Segredo do reino: o porão das raízes, a arena redonda onde se luta contra o Toad Raivoso gigante (src/sistemas/toadRaivoso.js).
export const ARENA_TOAD = { x0: 442, x1: 488, centro: { x: 465, y: 25 }, raio: 16 };
export const PORTAL_SUL = { x: 85, y: 45 };                     // portal negro na floresta ao sul da vila
export const PORTAL_NORTE = { x: 84, y: 10 };                   // portal permanente para o mundo roxo (aberto pelo Robson depois do skinwalker)
// Mundo roxo, de oeste para leste: floresta roxa -> portão do laboratório -> pátio -> salão central -> salão leste.
// Todas as medidas em blocos (tiles). As portas internas ficam nas linhas 23 a 27.
export const ROXA = {
  chegada: { x: 157, y: 25 },                                    // onde o jogador aparece no mundo roxo
  saidaNpc: { x: 172, y: 25 },                                   // onde o encapuzado abre o portal e vai embora
  lab: { x0: 178, x1: 226, y0: 6, y1: 44 },                      // muro externo do laboratório (portão no lado oeste)
  paredeA: 192,                                                  // separa o pátio do salão central
  paredeB: 209,                                                  // separa o salão central do salão leste (luta)
  salaBau: { x0: 178, x1: 192, y1: 16, porta: [183, 187] },      // sala do baú, no canto noroeste do pátio
  bau: { x: 185, y: 10 },
  moribundo: { x: 200, y: 27 },
  sw: { x0: 210, x1: 226, y0: 6, y1: 44, centro: { x: 218, y: 25 } },   // salão leste: arena do skinwalker
  porta: [23, 27],
};
export const BLOQ = new Set([0, 4, 6, 10]); // água, montanha, escombros, vazio
export const praia = y => 7 + 2.2*Math.sin(y*.23) + 1.3*Math.sin(y*.61 + 1);
export const m0 = y => 50 + 2.5*Math.sin(y*.21) + 1.2*Math.sin(y*.7);
export const m1 = y => 61 + 2*Math.sin(y*.17 + 2);
export function semente(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
