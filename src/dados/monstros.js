// Monstros e quantos aparecem em cada região.
// xp: experiência ao derrotar; moeda: chance de deixar cair moedas (chance de 0 a 1, quantidade).
// O macaco (1 XP) fica em src/sistemas/macacos.js e o skinwalker (40 XP) em src/sistemas/skinwalker.js.
export const MONSTROS = {
  lobo:     { xp:2, nome:'Lobo',      tex:'lobo',     vida:16, dano:6,  vel:105, raio:12, alcance:260, peso:1 },
  loboAlfa: { xp:4, moeda:{ chance:.05, qtd:1 }, nome:'Lobo alfa', tex:'loboAlfa', vida:24, dano:9,  vel:115, raio:12, alcance:300, peso:.9 },
  cobra:    { xp:3, nome:'Cobra',     tex:'cobra',    vida:14, dano:5,  vel:52,  raio:11, alcance:220, peso:1, danoBote:8, velBote:360, alcanceBote:240 },
  rato:     { xp:3, nome:'Rato radioativo', tex:'rato', vida:10, dano:3, vel:125, raio:9,  alcance:230, peso:1, veneno:4 },
  aranha:   { xp:3, moeda:{ chance:.1, qtd:1 }, nome:'Aranha', tex:'aranha', vida:18, dano:4, vel:70, raio:12, alcance:240, peso:.8, veneno:5, danoBote:6, velBote:340, alcanceBote:260 },
  boxeador: { xp:0, nome:'Lutador', tex:'boxeador1', vida:45, dano:6, vel:92, raio:12, alcance:9999, peso:.7 },   // festival (src/sistemas/festival.js)
  invasor: { xp:0, nome:'Invasor', tex:'lobo', vida:150, dano:8, vel:110, raio:12, alcance:9999, peso:.6 },   // museu do Reino dos Cogumelos (src/sistemas/reinoCogumelos.js)
  cogumeloGigante: { xp:60, moeda:{ chance:1, qtd:3 }, nome:'Cogumelo Raivoso', tex:'cogumeloRaivoso', vida:900, dano:10, vel:70, raio:34, alcance:9999, peso:.05 },   // segredo do Reino dos Cogumelos (src/sistemas/cogumeloRaivoso.js)
  miniCogumelo: { xp:3, moeda:{ chance:.3, qtd:1 }, nome:'Mini Cogumelo', tex:'miniCogumelo', vida:26, dano:0, vel:0, raio:10, alcance:0, peso:.6 },
  // 2ª temporada: a aldeia dos canibais (src/sistemas/aldeia.js). O canibal é desenhado com o boneco de herói (lança na mão);
  // a oca é uma "construção" que apanha e cai, e de onde saem mais canibais
  canibal: { xp:6, moeda:{ chance:.2, qtd:1 }, nome:'Canibal', tex:'lobo', vida:60, dano:9, vel:112, raio:12, alcance:9999, peso:.7 },
  oca: { xp:8, nome:'Oca', tex:'ocaT2', vida:260, dano:0, vel:0, raio:34, alcance:0, peso:.02 },
  // 2ª temporada, o porto de Kaisen (src/sistemas/porto.js): os contrabandistas (bonecos de herói) e o Linus no corpo da criança
  contrabandista: { xp:7, moeda:{ chance:.4, qtd:2 }, nome:'Contrabandista', tex:'lobo', vida:70, dano:9, vel:108, raio:12, alcance:9999, peso:.7 },
  linus: { xp:80, moeda:{ chance:1, qtd:30 }, nome:'Linus', tex:'lobo', vida:900, dano:0, vel:120, raio:13, alcance:9999, peso:.3 },
  pvpAlvo: { xp:0, nome:'Jogador', tex:'lobo', vida:9999, dano:0, vel:0, raio:11, alcance:0, peso:.5 },   // alvo invisível de cada herói no PvP (src/sistemas/pvp.js)
  // eventos do mundo (src/sistemas/eventos.js). tint: cor por cima da arte; foge: não ataca, corre do herói
  loboSombrio: { xp:7, moeda:{ chance:.5, qtd:2 }, nome:'Lobo sombrio', tex:'lobo', tint:0x6670ff, vida:34, dano:11, vel:122, raio:12, alcance:330, peso:.9 },
  loboDourado: { xp:12, moeda:{ chance:1, qtd:10 }, nome:'Lobo dourado', tex:'lobo', tint:0xffd34d, vida:40, dano:0, vel:150, raio:12, alcance:280, peso:.9, foge:true },
  golemAnciao: { xp:40, moeda:{ chance:1, qtd:25 }, nome:'Golem Ancião', tex:'golemAnciao', vida:700, dano:26, vel:36, raio:30, alcance:300, peso:.12, pisao: { raio: 190, aviso: 1, dano: 34, espera: 2.6 }, linha: { alcance: 480, largura: 66, aviso: .9, dano: 30, espera: 3.4 } },   // chefe escondido (src/sistemas/desafios.js)
  // linha: de média/longa distância, ele bate no chão e abre uma linha de destruição reta para a frente (o aviso é um retângulo vermelho)
  // pisao: perto (raio, em pixels do mundo; ~2 golens) ele pisca em vermelho e, depois de `aviso` s, bate no chão: cratera e dano em volta
  golem:  { xp:5, nome:'Golem',   tex:'golem', vida:80, dano:18, vel:38,  raio:18, alcance:200, peso:.35, pisao: { raio: 110, aviso: 1, dano: 22, espera: 3.5 } },
  chefe:  { xp:20, moeda:{ chance:1, qtd:2 }, nome:'Lobo Gigante', tex:'loboGigante', vida:350, dano:14, vel:76, raio:30, alcance:9999, peso:.08, danoInvestida:22, velInvestida:416 }   // velocidades já 20% menores
};
// As geleias (só de teste) saíram: a cada 3 removidas entrou 1 lobo comum. Os lobos alfa ficaram em menor número.
// O laboratório fica no mundo roxo (só se chega pelo portal); ratos e aranhas envenenam ao morder.
// quantos de cada monstro em cada zona (os mortos renascem). Mundo normal = praia + floresta; o lobo alfa fica com a quantidade de antes.
export const ZONAS = { praia: { lobo: 4, loboAlfa: 1, cobra: 4 }, floresta: { lobo: 3, loboAlfa: 4, golem: 9, cobra: 6 }, roxa: {}, laboratorio: { rato: 6, aranha: 4 } };
