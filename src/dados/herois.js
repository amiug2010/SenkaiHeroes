// Heróis: atributos da ficha, cor do Senkai e aparência.
// Para balancear o jogo, mude os números aqui.
// Extras opcionais por herói: reservaSk (Senkai reserva fixo, em vez de 10% do máximo), semTolerancia (sem folga de Senkai), multDano, multVel (velocidade)
// e esperaRecuperacao (segundos sem atacar nem levar dano para o Senkai voltar a recuperar; o padrão é 3,5).
export const HEROIS = {
  xeno:    { nome:'Xeno',    papel:'Estrategista resistente',    cor:0x5b8def, F:7, I:8, V:4, C:3,  R:18, sk:4,   vida:100, reservaSk:1.1, semTolerancia:true, multDano:1.5, esperaRecuperacao:2 },
  gatovei: { nome:'Gatovei', papel:'Atirador ágil',              cor:0xf2a541, F:3, I:8, V:7, C:5,  R:12, sk:14,  vida:100 },
  kaiser:  { nome:'Kaiser',  papel:'Suporte autossuficiente',    cor:0xb57edc, F:4, I:7, V:7, C:10, R:8,  sk:12,  vida:100 },
  lucas:   { nome:'Lucas',   papel:'Lutador de curta distância', cor:0xe85d5d, F:7, I:3, V:8, C:4,  R:10, sk:20,  vida:100 },
  yone:    { nome:'Yone',    papel:'Tanque',                     cor:0x4fbf8f, F:8, I:5, V:4, C:3,  R:20, sk:30,  vida:120, multDano:1.2, multVel:.75 }
};
export const ORDEM = ['xeno','gatovei','kaiser','lucas','yone'];
export const COR_SENKAI = { azul: 0x4da3ff, laranja: 0xff9a3c, violeta: 0xb36bff, verde: 0x4dff7c };
export const SENKAI_DE = { xeno: 'azul', gatovei: 'azul', lucas: 'laranja', yone: 'violeta', kaiser: 'verde' };
// aparência dos bonecos (designs originais, simples, estilo chibi)
export const VISUAL = {
  xeno:      { pele:0xf1c9a0, cabelo:0xd9dde6, roupa:0x2f4b8f, roupa2:0x8fb0ff, calca:0x3a3f4f, sapato:0x1f2230, cab:'curto', oculos:true },
  gatovei:   { pele:0xecbe96, cabelo:0x6b4423, roupa:0xf2a541, roupa2:0xffe0a8, calca:0x3b3550, sapato:0x22202a, cab:'capuzGato' },
  kaiser:    { pele:0xf3d2b0, cabelo:0xf1d27a, roupa:0x7b4fb5, roupa2:0xe8c547, calca:0x2e2a44, sapato:0x5a3a1e, cab:'nobre' },
  lucas:     { pele:0x966240, cabelo:0x1f1a1a, roupa:0xc94040, roupa2:0xf0e0d0, calca:0x34405a, sapato:0x2a1d17, cab:'espetado' },
  yone:      { pele:0xc9966e, cabelo:0x2a1d17, roupa:0x3f8f6a, roupa2:0xa8d8c0, calca:0x2f3a33, sapato:0x1f2420, cab:'rabo', largo:true, esc:1.12 },
  robson:    { pele:0xc98c60, mao:0xb4bac6, cabelo:0x3a2a1e, roupa:0x969eac, roupa2:0xaa2828, calca:0x5c6270, sapato:0x3c3e48, cab:'careca', largo:true, armadura:true, esc:1.35, escala:1.2, maoGrande:true },   // alto e forte: desenhado 15% maior
  cientista: { pele:0xd6b496, cabelo:0x96969c, roupa:0xe2e4e0, roupa2:0x962828, calca:0x3c404c, sapato:0x221e1e, cab:'curto' },
  encapuzado:{ pele:0x16121a, cabelo:0x141218, roupa:0x221f28, roupa2:0x3a3246, calca:0x1a181e, sapato:0x100e12, cab:'capuz' },
  pescador:  { pele:0xe0b088, cabelo:0x9a9a9a, roupa:0x3f7fa0, roupa2:0xe8e0c8, calca:0x6b5a40, sapato:0x3a2a1e, cab:'chapeuPalha', barba:true },
  lavradora: { pele:0xf1c9a0, cabelo:0x6b3b1f, roupa:0xc0603a, roupa2:0xf6e7c8, calca:0xa94f30, sapato:0x5a3a1e, cab:'coque' },
  crianca:   { pele:0xf1c9a0, cabelo:0x4a2e17, roupa:0xe8c547, roupa2:0xffffff, calca:0x3f6fb0, sapato:0x2a1d17, cab:'curto', esc:.75, escala:.78 },   // (escala: a arte nova é do tamanho dos adultos)
  vendedor:  { pele:0xe8b98f, cabelo:0x2a1d17, roupa:0x6a8f3c, roupa2:0xe8e0c8, calca:0x3a3f4f, sapato:0x2a1d17, cab:'bone' },
  armadureira: { pele:0xc9966e, cabelo:0xa03c28, roupa:0x5a5a68, roupa2:0x785032, calca:0x463c38, sapato:0x2a1d17, cab:'coque' },
  taverneiro: { pele:0xe0b088, cabelo:0x5a3c28, roupa:0xf0ece0, roupa2:0x966034, calca:0x503c2c, sapato:0x2a1d17, cab:'curto', barba:true, largo:true },
  atiradora: { pele:0xf1c9a0, cabelo:0xdcaa46, roupa:0x3c7850, roupa2:0xe8c547, calca:0x46403a, sapato:0x2a1d17, cab:'coque' },
  marreteiro: { pele:0xc98c60, cabelo:0x281e18, roupa:0xc8503c, roupa2:0xf0ece0, calca:0x3c404c, sapato:0x2a1d17, cab:'faixa', largo:true },
  juiz:      { pele:0x966240, cabelo:0x1e1816, roupa:0xf0f0f0, roupa2:0x1e1e1e, calca:0x1e1e24, sapato:0x141418, cab:'bone' },
  boxeador1: { pele:0xe0b088, cabelo:0x6e4428, roupa:0x3c6ec8, roupa2:0xf0f0f0, calca:0x3c6ec8, sapato:0xf0f0f0, cab:'curto', escala:1.15 },
  boxeador2: { pele:0xc9966e, cabelo:0x181416, roupa:0xdc3c3c, roupa2:0xfadc5a, calca:0xdc3c3c, sapato:0x1e1e1e, cab:'espetado', largo:true, escala:1.05 },
  boxeador3: { pele:0x966240, cabelo:0x141212, roupa:0x1e1e24, roupa2:0xe8c547, calca:0x1e1e24, sapato:0xe8c547, cab:'faixa', largo:true, esc:1.2, escala:1.1 },
  mascate:   { pele:0xe0b088, cabelo:0x3c2c1e, roupa:0x963c5a, roupa2:0xe8c547, calca:0x463a3a, sapato:0x3a2a1e, cab:'chapeuPalha', barba:true },
  cogumelo1:     { pele:0xfae2c4, cabelo:0xd63434, roupa:0x3c6ec8, roupa2:0xe8c547, calca:0xf0ece0, sapato:0x784828, cab:'cogumelo', escala:0.9 },
  cogumelo2:     { pele:0xfae2c4, cabelo:0xd63434, roupa:0x3ca05a, roupa2:0xe8c547, calca:0xf0ece0, sapato:0x784828, cab:'cogumelo', escala:0.9 },
  cogumelo3:     { pele:0xfae2c4, cabelo:0xd63434, roupa:0xe8aa32, roupa2:0x3c6ec8, calca:0xf0ece0, sapato:0x784828, cab:'cogumelo', escala:0.9 },
  cogumeloCurandeiro:{ pele:0xfae2c4, cabelo:0x46aa6e, roupa:0xf0f0e8, roupa2:0xd63434, calca:0xc8c8c8, sapato:0x5a463c, cab:'cogumelo', escala:0.9 },
  cogumeloArmeiro:{ pele:0xfae2c4, cabelo:0x5a5a68, roupa:0x785032, roupa2:0xe8c547, calca:0x463c38, sapato:0x2a1d17, cab:'cogumelo', escala:0.9 },
  cogumeloArmadureira:{ pele:0xfae2c4, cabelo:0xa03c28, roupa:0x5a5a68, roupa2:0xe8c547, calca:0x463c38, sapato:0x2a1d17, cab:'cogumelo', escala:0.9 },
  cogumeloMascate:{ pele:0xfae2c4, cabelo:0x963c96, roupa:0x963c5a, roupa2:0xe8c547, calca:0x46403a, sapato:0x3a2a1e, cab:'cogumelo', escala:0.9 },
  cogumeloQuitandeira:{ pele:0xfae2c4, cabelo:0xf0aa28, roupa:0xc0603a, roupa2:0xf6e7c8, calca:0x96482c, sapato:0x5a3a1e, cab:'cogumelo', escala:0.9 },
  cogumeloIdosa: { pele:0xf0d6ba, cabelo:0x825aaa, roupa:0x6e5078, roupa2:0xdcd2be, calca:0x503c5a, sapato:0x3c322c, cab:'cogumelo', escala:0.84 },
  cogumeloCidadao1:{ pele:0xfae2c4, cabelo:0x3c6ec8, roupa:0xd6783c, roupa2:0xfaf0dc, calca:0xf0ece0, sapato:0x784828, cab:'cogumelo', escala:0.9 },
  cogumeloCidadao2:{ pele:0xfae2c4, cabelo:0xf0c83c, roupa:0xc85a8c, roupa2:0xfaf0dc, calca:0xf0ece0, sapato:0x784828, cab:'cogumelo', escala:0.9 },
  cogumeloRaivoso: { pele:0xfae2c4, cabelo:0x783c28, roupa:0x96603c, roupa2:0xd63434, calca:0x5a3c2c, sapato:0x34241c, cab:'cogumelo', escala:0.95 },   // segredo do reino
  miniCogumelo:  { pele:0xfae2c4, cabelo:0x82522c, roupa:0x6e462c, roupa2:0xe8c547, calca:0x5a3c2c, sapato:0x34241c, cab:'cogumelo', escala:0.7 },
  guardaPuma:{ pele:0x28242c, cabelo:0x28242c, roupa:0x3c466e, roupa2:0xe8c547, calca:0x282c40, sapato:0x1e1e28, cab:'puma' },
  guardaLobo:{ pele:0xb0b4be, cabelo:0x16121a, roupa:0x1e1a24, roupa2:0xa01e28, calca:0x1a181e, sapato:0x100e12, cab:'lobo', largo:true },
  invasorPunho:{ pele:0x1e1a22, cabelo:0x141218, roupa:0x1e1a22, roupa2:0xaa2828, calca:0x1a181e, sapato:0x100e12, cab:'capuz', largo:true },
  invasorKatana:{ pele:0x1e1a22, cabelo:0x141218, roupa:0x1e1a22, roupa2:0x4664be, calca:0x1a181e, sapato:0x100e12, cab:'capuz' },
  invasorArqueiro:{ pele:0x1e1a22, cabelo:0x141218, roupa:0x1e1a22, roupa2:0x3c8c46, calca:0x1a181e, sapato:0x100e12, cab:'capuz', arco:true },
  // 2ª temporada: o Erik sem capuz, os canibais da aldeia, o cacique e o Litch
  erikSemCapuz:{ pele:0xe8be96, cabelo:0x563822, roupa:0x28242c, roupa2:0x3c8c46, calca:0x22281e, sapato:0x181412, cab:'curto', arco:true },
  canibal:   { pele:0xa86c46, cabelo:0x161212, roupa:0xa86c46, roupa2:0xc42828, calca:0x603e1e, sapato:0x96603e, cab:'tigela', regata:true },
  cacique:   { pele:0xa06642, cabelo:0x161212, roupa:0xa06642, roupa2:0xc42828, calca:0x782828, sapato:0x8c5a3a, cab:'cocar', regata:true, largo:true, escala:1.05 },
  // 2ª temporada, o porto de Kaisen (arte nova: só as cores servem de reserva)
  contrabandista1: { pele:0xa8724a, cabelo:0x1e1612, roupa:0x3a4a7a, roupa2:0xe8e4dc, calca:0x4a3020, sapato:0x1e1612, cab:'careca', largo:true },
  contrabandista2: { pele:0xe8be96, cabelo:0x6a2a1a, roupa:0x1e1a1e, roupa2:0xe8dcc8, calca:0x4a4448, sapato:0x4a2e1a, cab:'curto' },
  guardaPorto:     { pele:0xe8be96, cabelo:0x9a9aa0, roupa:0x26305a, roupa2:0xd8b040, calca:0x5a5a62, sapato:0x1e1a1e, cab:'curto' },
  criancaChifre:   { pele:0xf0c8a8, cabelo:0x1e1418, roupa:0x9a8a78, roupa2:0x6a2a20, calca:0x3a2a20, sapato:0xf0c8a8, cab:'curto' },
  medico:          { pele:0xe0b48c, cabelo:0x4a3020, roupa:0xf0f0ec, roupa2:0x2a4a2a, calca:0x3a2a20, sapato:0x1e1612, cab:'curto' },
  litch:     { pele:0x78181f, cabelo:0x220c10, roupa:0x1a1016, roupa2:0xd22828, calca:0x160c10, sapato:0x0e080a, cab:'litch', largo:true, escala:1.3 },
  curandeira:{ pele:0xe0b088, cabelo:0xc8c8ce, roupa:0xf0f0e8, roupa2:0x46a06e, calca:0x5a966e, sapato:0x3c322c, cab:'coque' },
};
