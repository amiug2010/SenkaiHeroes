// Medidas do mapa e formato da costa e da montanha.
export const BA = { x: 132, y: 24 }; // clareira do chefe
// MH: altura do mapa. O mundo normal usa tudo (a floresta vai até o fim); as outras áreas usam só as 50 primeiras linhas (MH_ARCO).
export const MH_ARCO = 50;
export const T = 32, MW = 744, MH = 66, TUN = [23, 24, 25], VC = { x: 84, y: 24 };
// O mapa tem duas áreas separadas por uma faixa de vazio (só se passa pelo portal):
// o mundo normal (colunas 0 a 149) e o mundo roxo (colunas 153 a 239).
export const MUNDO_W = 150, VAZIO = [150, 152], ROXA_X0 = 153, ROXA_X1 = 240;
// Arco do Reino dos Cogumelos (colunas 243 em diante): o reino, o interior do museu e a estrada da viagem de carroça.
export const REINO = { x0: 243, x1: 332, chegada: { x: 250, y: 25 }, praca: { x: 284, y: 25 }, muro: 322, portao: { x: 322, y: 25 }, curandeiro: { x: 262, y: 20 } };
export const MUSEU = { x0: 336, x1: 377, y0: 10, y1: 40, entrada: { x: 339, y: 25 } };   // salão do museu (bem maior por dentro)
export const ESTRADA = { x0: 381, x1: 438, y: 25 };
// Segredo do reino: o porão das raízes, a arena redonda onde se luta contra o Cogumelo Raivoso gigante (src/sistemas/cogumeloRaivoso.js).
export const ARENA_COGUMELO = { x0: 442, x1: 488, centro: { x: 465, y: 25 }, raio: 16 };
// 2ª temporada: o interior das casas da vila (um lugar só, montado de novo a cada casa; src/sistemas/temporada2.js)
export const CASA_INT = { x0: 494, x1: 524, y0: 12, y1: 38 };
// 2ª temporada: a estrada onde a carroça capotou e a aldeia dos canibais, no meio do mato (src/sistemas/aldeia.js)
export const ALDEIA = { x0: 530, x1: 590, y0: 3, y1: 47, estrada: 25, carroca: { x: 537, y: 25 }, entrada: { x: 556, y: 25 }, centro: { x: 572, y: 25 },
  arvoreYone: { x: 561, y: 18.6 }, caldeirao: { x: 585, y: 25 }, escada: { x: 581.6, y: 25.4 }, ritual: { x: 571, y: 28.4 },
  ocas: [[564, 13], [576, 12], [586, 16], [563, 37.6], [575, 38.6], [586, 34.4]] };
// 2ª temporada, arco do porto (src/sistemas/porto.js): o porto de Kaisen. De oeste para leste: a entrada da cidade e a terra firme,
// o cais de madeira (a arena das lutas), a prancha e o navio dos contrabandistas, ancorado na água.
export const PORTO = { x0: 596, x1: 676, terra: 609, cais: { x0: 610, x1: 641, y0: 12, y1: 38 }, prancha: { x1: 646, y: 25 }, navio: { x: 661, y: 24 },
  guarita: { x: 602.5, y: 16 }, entrada: { x: 598, y: 25 }, medico: { x: 600.5, y: 28 }, cabeco: { x: 611.4, y: 13.2 },
  cogumelos: { x: 638, y: 36.4 }, crianca: { x: 640, y: 30.4 } };
// o porão do navio (só aparece nas cutscenes): fica fora do porto, numa faixa separada
export const PORAO = { x0: 684, x1: 704, y0: 16, y1: 34 };
// a barreira do Linus: a área da tempestade, para onde ele leva todo mundo quando abre a barreira
export const BARREIRA = { x0: 712, x1: 740, y0: 14, y1: 36 };
export const LAGO = { x: 74, y: 41.5, rx: 5.6, ry: 3.6, pier: { x: 74, y0: 37, y1: 40 } };   // laguinho ao sul da vila (pescaria)
export const PORTAL_SUL = { x: 85, y: 45 };                     // portal negro na floresta ao sul da vila
export const PORTAL_NORTE = { x: 84, y: 10 };                   // portal permanente para o mundo roxo (aberto pelo Robson depois do skinwalker)
// Mundo roxo, de oeste para leste: floresta roxa -> portão do laboratório -> pátio -> salão central -> salão leste.
// Todas as medidas em blocos (tiles). As portas internas ficam nas linhas 23 a 27.
export const ROXA = {
  chegada: { x: 157, y: 25 },                                    // onde o jogador aparece no mundo roxo
  saidaNpc: { x: 162, y: 25 },                                   // onde o encapuzado abre o portal e vai embora
  lab: { x0: 166, x1: 226, y0: 4, y1: 46 },                      // muro externo do laboratório (portão no lado oeste)
  paredeA: 192,                                                  // separa o pátio do salão central
  paredeB: 209,                                                  // separa o salão central do salão leste (luta)
  salaBau: { x0: 166, x1: 192, y1: 16, porta: [183, 187] },      // sala do baú, no canto noroeste do pátio
  bau: { x: 185, y: 10 },
  moribundo: { x: 200, y: 27 },
  sw: { x0: 210, x1: 226, y0: 4, y1: 46, centro: { x: 218, y: 25 } },   // salão leste: arena do skinwalker
  // os 4 papéis com os números da porta do skinwalker (um em cada canto do laboratório) e o painel da porta
  bilhetes: [{ x: 169, y: 8 }, { x: 170, y: 43 }, { x: 196, y: 44 }, { x: 205, y: 7 }],
  painel: { x: 208, y: 21.6 },
  porta: [23, 27],
};
export const BLOQ = new Set([0, 4, 6, 10]); // água, montanha, escombros, vazio
export const praia = y => 7 + 2.2*Math.sin(y*.23) + 1.3*Math.sin(y*.61 + 1);
export const m0 = y => 50 + 2.5*Math.sin(y*.21) + 1.2*Math.sin(y*.7);
export const m1 = y => 61 + 2*Math.sin(y*.17 + 2);
export function semente(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
