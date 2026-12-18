// Segredos escondidos pelo mapa (src/sistemas/segredos.js). x, y em blocos (tiles).
// Os lugares foram escolhidos no próprio mapa: chão livre, alcançável a pé e cercado de árvores, pedras ou paredes.
// tipo:
//   bau      baú escondido: abre com o botão de interagir
//   cristal  cristal de Senkai: só quebra com um soco de Senkai (dá Senkai máximo)
//   pedra    pedra rachada: só a força do Yone quebra
//   toca     toca estreita entre as raízes: só o Lucas, ágil e leve, entra
//   ninho    ninho no alto de um toco: só a mira do Gatovei derruba
//   cadeado  baú com um cadeado delicado: só as mãos rápidas do Xeno abrem
//   selo     pedra com um selo de Senkai: só o Kaiser rompe
//   seloRoxo selo roxo: só abre depois que o skinwalker for derrotado
// premio: moedas, xp, skPct (Senkai máximo, para sempre: % do Senkai do herói), itens (ids de ITENS)
export const AREAS_SEGREDO = { vila: 'Vila', floresta: 'Floresta', roxa: 'Floresta roxa', lab: 'Laboratório', reino: 'Reino dos Cogumelos' };

export const SEGREDOS = [
  { id: 'v1', area: 'vila', tipo: 'bau', x: 77, y: 14, premio: { moedas: 20, itens: ['pao'] } },   // atrás da casa
  { id: 'f1', area: 'floresta', tipo: 'bau', x: 63, y: 41, premio: { moedas: 25, itens: ['bandagem'] } },
  { id: 'f2', area: 'floresta', tipo: 'cristal', x: 145, y: 4, premio: { skPct: 10 } },
  { id: 'f3', area: 'floresta', tipo: 'pedra', x: 123, y: 60, premio: { moedas: 60, itens: ['torta'] } },
  { id: 'f4', area: 'floresta', tipo: 'ninho', x: 101, y: 6, premio: { moedas: 40, itens: ['tonico', 'flechas'] } },
  { id: 'f5', area: 'floresta', tipo: 'seloRoxo', x: 64, y: 4, premio: { moedas: 80, xp: 60, itens: ['peixeDourado'] } },
  { id: 'f6', area: 'floresta', tipo: 'toca', x: 94, y: 46, premio: { moedas: 50, itens: ['tonico'] } },
  { id: 'f7', area: 'floresta', tipo: 'bau', x: 122, y: 29, premio: { moedas: 30, xp: 40 } },
  { id: 'r1', area: 'roxa', tipo: 'cristal', x: 162, y: 37, premio: { skPct: 10 } },
  { id: 'r2', area: 'roxa', tipo: 'cadeado', x: 161, y: 5, premio: { moedas: 60, itens: ['torta'] } },
  { id: 'l1', area: 'lab', tipo: 'bau', x: 193, y: 5, premio: { moedas: 40, itens: ['tonico'] } },
  { id: 'l2', area: 'lab', tipo: 'selo', x: 189, y: 39, premio: { moedas: 70, itens: ['douradoAssado'] } },
  { id: 'k1', area: 'reino', tipo: 'bau', x: 279, y: 5, premio: { moedas: 50, itens: ['torta'] } },
  { id: 'k2', area: 'reino', tipo: 'cristal', x: 318, y: 45, premio: { skPct: 10 } },
  { id: 'k3', area: 'reino', tipo: 'bau', x: 246, y: 45, premio: { moedas: 60, xp: 60 } },
];

// quem consegue abrir cada tipo (e o que aparece para os outros)
export const TRAVAS = {
  pedra:   { heroi: 'yone',    rotulo: 'examinar a pedra rachada', nao: 'Uma pedra rachada... só alguém muito forte, como o Yone, consegue quebrar.', abre: 'O Yone esmaga a pedra com um golpe só!' },
  toca:    { heroi: 'lucas',   rotulo: 'olhar a toca entre as raízes', nao: 'A toca é estreita demais. Só alguém ágil e leve, como o Lucas, passa por aí.', abre: 'O Lucas se espreme pela toca e volta com alguma coisa!' },
  ninho:   { heroi: 'gatovei', rotulo: 'olhar o ninho lá no alto', nao: 'Tem algo brilhando no ninho, alto demais. Só uma mira como a do Gatovei derruba.', abre: 'O Gatovei derruba o ninho com um tiro certeiro!' },
  cadeado: { heroi: 'xeno',    rotulo: 'examinar o cadeado', nao: 'Um cadeado pequeno e delicado. Só mãos rápidas, como as do Xeno, abrem sem quebrar o que tem dentro.', abre: 'O Xeno abre o cadeado em dois segundos!' },
  selo:    { heroi: 'kaiser',  rotulo: 'examinar o selo de Senkai', nao: 'Um selo de Senkai muito antigo. Só alguém como o Kaiser, que entende o Senkai, consegue romper.', abre: 'O Kaiser toca o selo e ele se desfaz em luz!' },
};
