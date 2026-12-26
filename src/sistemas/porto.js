import Phaser from 'phaser';
import { $ } from '../util.js';
import { som } from '../audio/efeitos.js';
import { T, ESTRADA, PORTO, PORAO, BARREIRA, MH_ARCO } from '../mundo/constantes.js';
import { HEROIS } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';

// 2ª temporada, parte 3: o porto de Kaisen.
//   a carroça quebra de novo -> o Kaiser amansa os bois -> a muralha de pedra alaranjada, de noite -> todos desmaiam
//   -> acordam amarrados no porão de um navio -> os contrabandistas carregam o grupo para fora -> o Yone se solta: briga no cais
//      (se perder, volta para a parte em que eles são carregados para fora)
//   -> o grupo se separa: Lucas, Yone e Kaiser exploram o navio (porta emperrada, o baú com a corda e a criança de chifre,
//      as grades com ouro, a armadilha e o mini golem que cresce) / Xeno, Gatovei e o Gordão acham o guarda do porto
//   -> o Golem Ancião destrói o navio: a luta (com 10% de vida ele ganha uma carapaça: só cai com a corda, dando a volta nele)
//   -> uma luz amarela sai dele e entra na criança: o Linus (teleporte, xadrez de raios, raio em ampulheta)
//   -> com 5% de vida ele abre a barreira (volta a 40%): o raio mestre no Yone, a reflexão do Xeno e a superball de energia do Gatovei
//   -> o fim do Linus, 5 níveis para todos, os feridos graves e o médico na entrada de Kaisen -> "por enquanto é só isso".
// this.t2.porto (vai no save): { fase: 'inicio' | 'cais' | 'guarda' | 'golem' | 'linus' | 'medico', feridos: [heróis] }
//   (cada fase é um ponto de volta: morrer ou fechar o jogo recomeça dela)
// this.tp: o que está montado agora (não vai no save).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const C = PORTO.cais;
const NOME = id => HEROIS[id].nome;
const px = (x, y) => [x*T, y*T];
const TRIO = ['lucas', 'yone', 'kaiser'];   // quem volta para explorar o navio
const CONTRA = { vida: 320, dano: 9, vel: 108, alcance: 52, preparo: .42, intervalo: [1, 1.6] };
const ONDAS = [6, 3];                       // contrabandistas no cais: a primeira leva e os que descem do navio depois
const GOLEM = { vida: 4000, carapaca: .1, lentidao: .7, puxoes: 8 };   // com 10% de vida, a carapaça; puxões na corda para derrubar
const LINUS = {
  vida: 3000, barreira: .05, voltaBarreira: .4, reflexao: .1, superball: .05,
  dist: [130, 230], vel: 120, espera: [1.3, 2.1], esperaBarreira: [.8, 1.4],
  raio: { vel: 380, dano: 10 }, xadrez: { lado: 2*T, dano: 18, golpes: 3 }, ampulheta: { comp: 260, larg: 130, dano: 20, aviso: .75 },
};
const BOLA_ENERGIA = { custo: 2, vel: 470, alcance: 430, mult: 1.6 };
const BOI_ESCALA = .8, SELA = 44;   // bois da viagem: tamanho e altura das costas (onde o herói senta)
const GORDAO = { dano: 10, intervalo: 1.05, alcance: 48, vel: 150, vida: 280 };
// os aliados (Gordão e Erik) também levam golpe dos chefes: com a vida zerada, caem um tempo e levantam com metade
const ALIADO_CAIDO = 9, VIDA_ERIK = 170;
const ERIK = { dano: 8, intervalo: 1.6, alcance: 320 };   // o Erik luta junto, com o arco
const TELEPORTE = .5;   // o Linus some e aparece em meio segundo (com o aviso no lugar para onde vai)
const PRECO_MEDICO = { base: 10, porFerido: 15 };

export const sistemaPorto = {
  // ---------- mapa (fixo: feito junto com o resto do mapa) ----------
  tilePorto(x, y){
    const P = PORTO;
    if (x >= BARREIRA.x0 - 2) return x >= BARREIRA.x0 && x <= BARREIRA.x1 && y >= BARREIRA.y0 && y <= BARREIRA.y1 ? 11 : 10;   // a barreira do Linus (a tempestade)
    if (x >= PORAO.x0 - 2) return x >= PORAO.x0 && x <= PORAO.x1 && y >= PORAO.y0 && y <= PORAO.y1 ? 11 : 10;   // o porão (só nas cutscenes)
    if (x < P.x0 || x > P.x1 || y < 1 || y > MH_ARCO - 2) return 10;
    if (x <= P.terra) {   // terra firme: a estrada até a entrada da cidade e o calçamento da beira do cais
      if (x <= P.x0 + 1) return 4;                                   // a muralha da cidade (com o portão na estrada)
      if (Math.abs(y - P.entrada.y) <= 1) return 7;
      if (x >= P.terra - 3) return 11;
      return Math.sin(x*.6) + Math.cos(y*.41 + x*.2) > 1.1 ? 3 : 2;
    }
    if (x >= C.x0 && x <= C.x1 && y >= C.y0 && y <= C.y1) return 7;   // o cais (tábuas por cima)
    if (x > C.x1 && x <= P.prancha.x1 && Math.abs(y - P.prancha.y) <= 1) return 7;   // a prancha até o navio
    return 0;   // mar
  },

  montarMapaPorto(){
    this.tp = null; this.bolasEnergia = []; this.projPorto = [];
    this.criarTexturasPorto();
    const P = PORTO, dec = this.decorPorto = {};
    // tábuas do cais e da prancha, com as estacas na água
    const [cx0, cy0] = px(C.x0, C.y0), [cx1, cy1] = px(C.x1 + 1, C.y1 + 1);
    this.add.tileSprite(cx0, cy0, cx1 - cx0, cy1 - cy0, 'tabuaCaisT2').setOrigin(0).setDepth(-99980);
    const [pr0] = px(C.x1 + 1, 0), [pr1] = px(P.prancha.x1 + 1, 0), py0 = (P.prancha.y - 1)*T;
    this.add.tileSprite(pr0, py0, pr1 - pr0, 3*T, 'tabuaCaisT2').setOrigin(0).setDepth(-99980).setTint(0xd8c0a0);
    const borda = this.add.graphics().setDepth(-99979);
    borda.lineStyle(4, 0x3a2410, 1).strokeRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    borda.fillStyle(0x4a2e16, 1);
    for (let x = cx0 + 8; x < cx1; x += 56) { borda.fillCircle(x, cy1 + 3, 7); borda.fillCircle(x, cy0 - 2, 6); }
    for (let y = cy0 + 30; y < cy1; y += 56) borda.fillCircle(cx1 + 3, y, 7);
    // o navio dos contrabandistas (ancorado do lado da prancha)
    const [nx, ny] = px(P.navio.x, P.navio.y);
    dec.navio = this.add.image(nx, ny, 'navioT2').setDepth(-89990);
    dec.sombraNavio = this.add.ellipse(nx + 10, ny + 18, 900, 250, 0x0a2a44, .35).setDepth(-89995);
    // cabeços (onde se amarra o navio); o primeiro, no canto do cais, segura a corda do Golem Ancião
    dec.cabecos = [[P.cabeco.x, P.cabeco.y], [C.x0 + 14, C.y0 + .2], [C.x1 - 1, C.y0 + .2], [C.x1 - .4, C.y1 - 1]].map(([x, y]) => {
      const [bx, by] = px(x, y); this.obstaculos.push({ x: bx, y: by - 4, r: 9 });
      return this.add.image(bx, by, 'cabecoT2').setOrigin(.5, .85).setDepth(by);
    });
    const [kx, ky] = px(P.cabeco.x, P.cabeco.y);
    dec.rolo = this.add.image(kx + 16, ky + 6, 'roloCordaT2').setDepth(ky + 5).setVisible(false);
    // caixotes e barris pelos cantos do cais
    for (const [x, y, k] of [[C.x0 + 1.4, C.y1 - .6, 'caixote'], [C.x0 + 2.6, C.y1 - .3, 'caixote'], [C.x0 + 22, C.y0 + .8, 'caixote'], [C.x0 + 23.2, C.y0 + .9, 'caixote'], [C.x1 - 2, C.y1 - .4, 'caixote']]) {
      const [ox, oy] = px(x, y); this.add.image(ox, oy, k).setOrigin(.5, .9).setDepth(oy); this.obstaculos.push({ x: ox, y: oy - 6, r: 12 });
    }
    // terra firme: a guarita do guarda, lampiões e a entrada de Kaisen (portão na muralha alaranjada)
    const [gx, gy] = px(P.guarita.x, P.guarita.y);
    this.add.image(gx, gy, 'guaritaT2').setOrigin(.5, 1).setDepth(gy);
    this.obstaculos.push({ ret: true, x1: gx - 50, x2: gx + 50, y1: gy - 44, y2: gy - 4 });
    for (const [x, y] of [[P.terra - 1.5, 21], [P.terra - 1.5, 29.4], [P.x0 + 6, 22], [P.x0 + 6, 28.6]]) {
      const [lx, ly] = px(x, y); this.add.image(lx, ly, 'lampiao').setOrigin(.5, 1).setDepth(ly); this.obstaculos.push({ x: lx, y: ly - 2, r: 5 });
    }
    const [mx] = px(P.x0, 0);
    this.add.tileSprite(mx, 0, 2*T + 6, MH_ARCO*T, 'muroKaisenT2').setOrigin(0).setDepth(-89980);
    const [ex, ey] = px(P.x0 + 1, P.entrada.y + .5);
    this.add.image(ex, ey + 44, 'portaoKaisenT2').setOrigin(.5, 1).setDepth(ey + 44);
    this.add.text(ex + 46, ey - 68, 'KAISEN', { fontFamily: 'Georgia, serif', fontSize: '15px', fontStyle: 'bold', color: '#3a2410', backgroundColor: '#d8b27a', padding: { x: 6, y: 3 } }).setOrigin(0, .5).setDepth(ey + 45);
    // o porão do navio (só aparece nas cutscenes)
    const [hx0, hy0] = px(PORAO.x0, PORAO.y0), [hx1, hy1] = px(PORAO.x1 + 1, PORAO.y1 + 1);
    this.add.tileSprite(hx0, hy0, hx1 - hx0, hy1 - hy0, 'tabuaPoraoT2').setOrigin(0).setDepth(-99970);
    const H = (x, y) => px(PORAO.x0 + x, PORAO.y0 + y);
    // salas pequenas: em cima, a sala da porta emperrada (o baú) e a sala das grades (o ouro); no meio, o corredor; embaixo, a carga
    const parede = (x0, y0, x1, y1) => {   // parede de madeira vista de frente (face + topo), com a profundidade do pé dela
      const [a, b] = H(x0, y0), [c2, d] = H(x1, y1), g = this.add.graphics().setDepth(d);
      if (y1 === y0) { g.fillStyle(0x2a1a0e, 1).fillRect(a, b - 34, c2 - a, 34); g.fillStyle(0x4a2e16, 1).fillRect(a, b - 34, c2 - a, 6); g.fillStyle(0x3a2412, 1); for (let x = a + 14; x < c2; x += 40) g.fillRect(x, b - 28, 3, 28); }
      else { g.fillStyle(0x2a1a0e, 1).fillRect(a - 6, b - 34, 12, d - b + 34); g.fillStyle(0x4a2e16, 1).fillRect(a - 6, b - 34, 12, 5); }
      return g;
    };
    parede(0, 0, 21, 0);                                     // fundo
    parede(10.5, 0, 10.5, 8);                                // entre as duas salas
    parede(0, 8, 3.6, 8); parede(5.4, 8, 14.6, 8); parede(16.4, 8, 21, 8);   // salas / corredor (as portas ficam nos vãos)
    parede(0, 11.5, 9, 11.5); parede(12, 11.5, 21, 11.5);   // corredor / carga
    { const [x, y] = H(4.5, 8); dec.portaPorao = this.add.image(x, y, 'portaPoraoT2').setOrigin(.5, 1).setDepth(y + 1); dec.portaPoraoXY = [x, y]; }
    { const [x, y] = H(4.5, 4.2); dec.bauPorao = this.add.sprite(x, y, 'bau', 0).setScale(1.5).setDepth(y); }
    { const [x, y] = H(15.5, 3.6); dec.ouroPorao = this.add.image(x, y, 'ouroT2').setDepth(y); const [, gy] = H(0, 5.8); dec.gradePorao = this.add.image(x, gy, 'gradeT2').setOrigin(.5, 1).setDepth(gy); }
    for (const [x, y] of [[1, 14], [2.2, 15.4], [19, 13.4], [19.6, 15], [18.4, 17.6], [1, 2], [20, 2.2]]) { const [bx, by] = H(x, y); this.add.image(bx, by, 'caixote').setOrigin(.5, .9).setDepth(by); }
    { const [x, y] = H(10.5, 9.5); dec.lanternaPorao = this.add.image(x, y, 'luz').setTint(0xffb050).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(.35).setDepth(-99960); }
    for (const [x, y] of [[4.5, 3], [15.5, 3], [10.5, 15]]) { const [lx, ly] = H(x, y); this.add.image(lx, ly, 'luz').setTint(0xffb050).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6).setAlpha(.25).setDepth(-99960); }
    { const [bx0, by0] = px(BARREIRA.x0, BARREIRA.y0), [bx1, by1] = px(BARREIRA.x1 + 1, BARREIRA.y1 + 1);
      this.add.tileSprite(bx0, by0, bx1 - bx0, by1 - by0, 'chaoTempestadeT2').setOrigin(0).setDepth(-99970); }
    dec.escuroPorao = this.add.rectangle((hx0 + hx1)/2, (hy0 + hy1)/2, hx1 - hx0 + 200, hy1 - hy0 + 300, 0x05030a, .5).setDepth(89000);
  },

  criarTexturasPorto(){
    if (this.textures.exists('navioT2')) return;
    const g = this.add.graphics();
    const tex = (k, w, h, f) => { g.clear(); f(g); g.generateTexture(k, w, h); };
    tex('tabuaCaisT2', 64, 32, g2 => {   // tábuas do cais: madeira clara, com as emendas e os pregos
      const cores = [0xa8784a, 0x9c6e42, 0xb08050, 0x966a40];
      for (let i = 0; i < 4; i++) { g2.fillStyle(cores[i], 1).fillRect(0, i*8, 64, 7); g2.fillStyle(0x5a3a1e, 1).fillRect(0, i*8 + 7, 64, 1); g2.fillRect((i*23 + 9) % 64, i*8, 1, 7);
        g2.fillStyle(0x3a2a1a, 1).fillRect((i*23 + 12) % 64, i*8 + 3, 1.4, 1.4); g2.fillStyle(0xc89a68, .6).fillRect((i*31) % 64, i*8 + 1, 10, 1); }
    });
    tex('tabuaPoraoT2', 64, 32, g2 => {   // assoalho do porão: madeira escura e úmida
      for (let i = 0; i < 4; i++) { g2.fillStyle(i % 2 ? 0x4a3020 : 0x40291a, 1).fillRect(0, i*8, 64, 7); g2.fillStyle(0x24160c, 1).fillRect(0, i*8 + 7, 64, 1); g2.fillRect((i*19 + 5) % 64, i*8, 1, 7); }
      g2.fillStyle(0x2a3a3a, .35).fillEllipse(40, 18, 18, 6);
    });
    const navio = quebrado => g2 => {   // o navio visto de cima (proa para a direita)
      const W = 900, H = 300;
      g2.fillStyle(0x24160c, 1).fillPoints([{ x: 10, y: 66 }, { x: 760, y: 44 }, { x: 890, y: 150 }, { x: 760, y: 256 }, { x: 10, y: 234 }], true);
      g2.fillStyle(0x5a381c, 1).fillPoints([{ x: 18, y: 72 }, { x: 756, y: 52 }, { x: 878, y: 150 }, { x: 756, y: 248 }, { x: 18, y: 228 }], true);
      g2.fillStyle(0x9a6a3a, 1).fillPoints([{ x: 34, y: 86 }, { x: 748, y: 68 }, { x: 852, y: 150 }, { x: 748, y: 232 }, { x: 34, y: 214 }], true);
      g2.fillStyle(0x7a5230, 1); for (let y = 92; y < 212; y += 12) g2.fillRect(36, y, 760 - Math.abs(y - 150)*.9, 1.5);
      g2.fillStyle(0x6a4424, 1).fillRect(46, 96, 150, 108); g2.fillStyle(0x4a2c14, 1).fillRect(46, 96, 150, 16); g2.fillStyle(0x2a1a0e, 1).fillRect(186, 136, 10, 28);   // cabine na popa
      g2.fillStyle(0xe8d8a8, 1).fillRect(80, 120, 18, 14).fillRect(130, 120, 18, 14);
      g2.fillStyle(0x2a1a0e, 1).fillRect(410, 126, 70, 48); g2.fillStyle(0x4a2e16, 1); for (let x = 414; x < 480; x += 12) g2.fillRect(x, 128, 3, 44);   // escotilha (o porão)
      for (const mx of [320, 590]) {   // mastros com as velas enroladas
        g2.fillStyle(0xe8dcc0, 1).fillRoundedRect(mx - 9, 40, 18, 220, 8); g2.fillStyle(0xc8b898, 1).fillRect(mx - 9, 60, 18, 3).fillRect(mx - 9, 120, 18, 3).fillRect(mx - 9, 180, 18, 3).fillRect(mx - 9, 236, 18, 3);
        g2.fillStyle(0x3a2410, 1).fillCircle(mx, 150, 13); g2.fillStyle(0x5a3a1e, 1).fillCircle(mx - 3, 147, 7);
      }
      g2.lineStyle(1.5, 0x3a2a1a, .8).lineBetween(320, 150, 30, 80).lineBetween(320, 150, 30, 220).lineBetween(590, 150, 860, 150).lineBetween(590, 150, 320, 150);
      g2.fillStyle(0x8a1a1a, 1).fillTriangle(600, 18, 600, 40, 640, 29); g2.fillStyle(0x3a2410, 1).fillRect(597, 16, 4, 30);   // bandeira
      if (quebrado) {   // o golem saiu de dentro: rombo no meio, mastro quebrado, água entrando
        g2.fillStyle(0x0a1418, 1).fillPoints([{ x: 330, y: 90 }, { x: 420, y: 70 }, { x: 520, y: 96 }, { x: 560, y: 160 }, { x: 500, y: 226 }, { x: 390, y: 236 }, { x: 320, y: 196 }, { x: 300, y: 140 }], true);
        g2.fillStyle(0x1e5a7a, 1).fillEllipse(430, 160, 170, 90); g2.fillStyle(0x4aa8d8, .7).fillEllipse(410, 150, 80, 30);
        g2.fillStyle(0xe8dcc0, 1).fillRoundedRect(560, 120, 160, 18, 8);
        g2.fillStyle(0x4a2e16, 1); for (const [x, y, a] of [[300, 80, 30], [560, 230, 12], [520, 60, 22], [280, 230, 18]]) g2.fillRect(x, y, a, 6);
      }
    };
    tex('navioT2', 900, 300, navio(false)); tex('navioQuebradoT2', 900, 300, navio(true));
    tex('cabecoT2', 22, 28, g2 => { g2.fillStyle(0x1e1e24, 1).fillRoundedRect(4, 6, 14, 22, 3); g2.fillStyle(0x3e3e48, 1).fillRoundedRect(6, 8, 10, 18, 2); g2.fillStyle(0x1e1e24, 1).fillEllipse(11, 6, 20, 8); g2.fillStyle(0x5a5a66, 1).fillEllipse(11, 5, 14, 4); });
    tex('roloCordaT2', 26, 16, g2 => { g2.fillStyle(0x6a4a24, 1).fillEllipse(13, 9, 26, 14); g2.lineStyle(2, 0xc8a060, 1).strokeEllipse(13, 9, 22, 11).strokeEllipse(13, 9, 14, 6); });
    tex('guaritaT2', 104, 96, g2 => {   // guarita do guarda do porto
      g2.fillStyle(0x2a1a0e, 1).fillRect(10, 34, 84, 62); g2.fillStyle(0x9a6a3a, 1).fillRect(13, 36, 78, 58);
      g2.fillStyle(0x7a5230, 1); for (let y = 42; y < 94; y += 8) g2.fillRect(13, y, 78, 1.5);
      g2.fillStyle(0x24160c, 1).fillRect(44, 60, 18, 34); g2.fillStyle(0xe8c050, 1).fillRect(57, 76, 2, 2);
      g2.fillStyle(0x24160c, 1).fillRect(20, 50, 16, 14).fillRect(70, 50, 16, 14); g2.fillStyle(0x9fd3e6, 1).fillRect(22, 52, 12, 10).fillRect(72, 52, 12, 10);
      g2.fillStyle(0x24343e, 1).fillPoints([{ x: 0, y: 38 }, { x: 18, y: 6 }, { x: 86, y: 6 }, { x: 104, y: 38 }], true); g2.fillStyle(0x3a5a6e, 1).fillPoints([{ x: 6, y: 34 }, { x: 21, y: 10 }, { x: 83, y: 10 }, { x: 98, y: 34 }], true);
      g2.fillStyle(0xd8b27a, 1).fillRect(32, 22, 40, 10); g2.fillStyle(0x3a2410, 1).fillRect(36, 26, 32, 2);
    });
    tex('muroKaisenT2', 70, 64, g2 => {   // a muralha de Kaisen: pedra cinza (a muralha alaranjada da estrada é de outra cidade)
      g2.fillStyle(0x3a3e44, 1).fillRect(0, 0, 70, 64);
      for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k*32 + (r % 2)*16; g2.fillStyle([0x8a9098, 0x7a8088, 0x969ca4][(r + k + 3) % 3], 1).fillRoundedRect(x + 1, r*16 + 1, 30, 14, 3); g2.fillStyle(0xb8bec6, .5).fillRect(x + 4, r*16 + 3, 12, 2); }
      g2.fillStyle(0x1e2024, .5).fillRect(62, 0, 8, 64);
    });
    tex('muroLaranjaT2', 70, 64, g2 => {   // pedra alaranjada (da muralha da estrada)
      g2.fillStyle(0x8a4a1a, 1).fillRect(0, 0, 70, 64);
      for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k*32 + (r % 2)*16; g2.fillStyle([0xd8823a, 0xc87430, 0xe0904a][(r + k + 3) % 3], 1).fillRoundedRect(x + 1, r*16 + 1, 30, 14, 3); g2.fillStyle(0xf0a860, .6).fillRect(x + 4, r*16 + 3, 12, 2); }
      g2.fillStyle(0x5a2a0a, .5).fillRect(62, 0, 8, 64);
    });
    tex('portaoKaisenT2', 130, 150, g2 => {   // o portão de Kaisen (pedra cinza)
      g2.fillStyle(0x2e3238, 1).fillRect(0, 10, 130, 140); g2.fillStyle(0x8a9098, 1).fillRect(4, 14, 122, 132);
      g2.fillStyle(0x6a7078, 1); for (let y = 14; y < 146; y += 16) g2.fillRect(4, y, 122, 2);
      g2.fillStyle(0x0e1014, 1).fillRoundedRect(30, 50, 70, 100, { tl: 35, tr: 35, bl: 0, br: 0 });
      g2.fillStyle(0x4a4e56, 1).fillRect(0, 0, 130, 14); for (let x = 0; x < 130; x += 26) g2.fillRect(x, -6, 14, 10);
    });
    tex('portaPoraoT2', 44, 70, g2 => { g2.fillStyle(0x1a0e06, 1).fillRect(0, 0, 44, 70); g2.fillStyle(0x5a3a1e, 1).fillRect(3, 3, 38, 67); g2.fillStyle(0x3a2410, 1).fillRect(3, 20, 38, 3).fillRect(3, 48, 38, 3); g2.fillStyle(0xb8b8c0, 1).fillCircle(34, 38, 2.5); });
    tex('gradeT2', 150, 96, g2 => { g2.fillStyle(0x2a2a30, 1).fillRect(0, 0, 150, 8).fillRect(0, 88, 150, 8); for (let x = 4; x < 150; x += 16) { g2.fillStyle(0x3a3a44, 1).fillRect(x, 0, 6, 96); g2.fillStyle(0x7a7a86, 1).fillRect(x + 1, 0, 2, 96); } });
    tex('ouroT2', 130, 60, g2 => { g2.fillStyle(0x8a6a10, 1).fillEllipse(65, 40, 130, 40); g2.fillStyle(0xe8b830, 1).fillEllipse(65, 34, 116, 34); g2.fillStyle(0xffe070, 1); for (let i = 0; i < 26; i++) g2.fillCircle(16 + (i*37) % 100, 22 + (i*13) % 24, 3.4); g2.fillStyle(0xfff8c0, 1).fillRect(50, 20, 4, 2).fillRect(80, 28, 3, 2); });
    tex('chifreCriancaT2', 9, 12, g2 => { g2.fillStyle(0x2a0808, 1).fillTriangle(1, 12, 8, 12, 6, 0); g2.fillStyle(0x8a1a1a, 1).fillTriangle(2.4, 11, 7, 11, 5.6, 2); g2.fillStyle(0xd84a3a, 1).fillRect(4.6, 4, 1, 4); });
    const boi = (corpo, mancha) => g2 => {   // boi visto de lado (para a direita)
      g2.fillStyle(0x1a120c, 1).fillRect(20, 44, 9, 20).fillRect(36, 46, 9, 18).fillRect(62, 46, 9, 18).fillRect(76, 44, 9, 20);
      g2.fillStyle(corpo, 1).fillEllipse(52, 36, 78, 40); g2.fillStyle(mancha, 1).fillEllipse(40, 30, 26, 18).fillEllipse(66, 44, 22, 10);
      g2.fillStyle(corpo, 1).fillEllipse(90, 26, 26, 22); g2.fillStyle(0xd8a890, 1).fillEllipse(99, 30, 12, 10); g2.fillStyle(0x1a120c, 1).fillCircle(90, 22, 2);
      g2.fillStyle(0xf0e6c8, 1).fillTriangle(80, 16, 86, 14, 72, 2); g2.fillTriangle(92, 14, 98, 16, 104, 2);
      g2.lineStyle(3, corpo, 1).lineBetween(14, 30, 6, 48); g2.fillStyle(0x1a120c, 1).fillCircle(6, 49, 3);
    };
    tex('boiT2', 110, 66, boi(0x7a4a2a, 0xf0e6d8)); tex('boiPretoT2', 110, 66, boi(0x2a2226, 0xf0f0f0)); tex('boiClaroT2', 110, 66, boi(0xb88a5a, 0xf4ead8));
    tex('muralhaT2', 160, 760, g2 => {   // a muralha imensa que cruza a estrada (vista do lado)
      g2.fillStyle(0x6a3410, 1).fillRect(0, 0, 160, 760);
      for (let r = 0; r < 760/20; r++) for (let k = -1; k < 5; k++) { const x = k*40 + (r % 2)*20; g2.fillStyle([0xd8823a, 0xc87430, 0xe0904a, 0xb8682a][(r*3 + k + 8) % 4], 1).fillRoundedRect(x + 2, r*20 + 2, 36, 16, 3); }
      g2.fillStyle(0x3a1a06, .45).fillRect(0, 0, 18, 760);
    });
    tex('chaoTempestadeT2', 64, 64, g2 => {   // o chão da barreira: nuvem escura e pesada, com rachaduras de luz
      g2.fillStyle(0x16101e, 1).fillRect(0, 0, 64, 64);
      for (const [x, y, r, c] of [[12, 14, 16, 0x221a2e], [44, 10, 14, 0x1e1628], [30, 40, 20, 0x241c30], [56, 52, 12, 0x1c1426], [6, 54, 12, 0x201828]]) g2.fillStyle(c, 1).fillCircle(x, y, r);
      g2.lineStyle(1, 0x6a5a20, .5).lineBetween(8, 30, 20, 34).lineBetween(20, 34, 26, 46).lineBetween(40, 20, 52, 28);
    });
    tex('nuvemNegraT2', 96, 64, g2 => { for (let r = 30; r > 0; r -= 3) { g2.fillStyle(0x140a1e, (1 - r/30)*.25 + .05); g2.fillEllipse(48, 32, r*3, r*2); } });
    g.destroy();
  },

  // ---------- estado ----------
  ehPorto(){ return (this.area === 'porto' || this.area === 'barreira') && this.t2 && this.t2.etapa === 'porto' && this.tp; },
  // onde a luta acontece agora: o cais ou, depois que o Linus abre a barreira, a área da tempestade
  arenaPorto(){ return this.tp && this.tp.naBarreira ? BARREIRA : C; },

  // Modo dev: a parte escolhida acabou. O teste termina e volta para o lobby.
  devConcluido(){
    if (this.devFeito) return; this.devFeito = true;
    this.estado = 'cena'; $('missao').textContent = '';
    this.faixa('Teste concluído! Voltando para o lobby...', 2500);
    this.time.delayedCall(2600, () => this.scene.restart({ tela: 'lobby' }));
  },
  // (modo dev) true quando a fase do porto vai passar da que foi escolhida para testar
  devAcabou(fase){ return !!(this.modoDev && this.devFasePorto && fase !== this.devFasePorto && (this.devConcluido(), true)); },

  // Começa (ou recomeça) o arco do ponto guardado no save.
  retomarPorto(){
    const t2 = this.t2;
    if (t2.etapa === 'fim' || !t2.porto) t2.porto = { fase: 'inicio', feridos: [] };   // (save do fim da aldeia: a viagem continua)
    t2.etapa = 'porto'; t2.porto.feridos = t2.porto.feridos || [];
    this.biomas = Math.max(this.biomas || 1, 3);   // novo lugar: libera mais 5 níveis
    const f = t2.porto.fase;
    if (f === 'inicio') this.comecarArcoPorto();
    else if (f === 'cais' && this.modoDev && this.devFasePorto === 'cais') this.rodarCena(async c => { await this.cenaAcordarNavio(c); }).then(() => this.iniciarCais(false));   // (o teste do cais começa acordando no navio)
    else if (f === 'cais') this.iniciarCais(true);
    else if (f === 'guarda') this.iniciarGuarda(true);
    else if (f === 'golem') this.iniciarGolem(true);
    else if (f === 'linus') this.iniciarLinus(true);
    else this.iniciarMedico(true);
  },

  salvarPorto(fase){ if (this.devAcabou(fase)) return true; this.t2.porto.fase = fase; this.salvar('vila'); return false; },

  // Monta o porto do zero (cada fase chama isto e depois põe o que é dela).
  montarPorto(fase){
    this.limparPorto();
    this.musicaForcada = null; this.noiteForcada = false; this.hora = .32;
    const tp = this.tp = { fase, objs: [], figs: [], ocultos: [], gordao: null, crianca: null, cogus: [], corda: null, linus: null, golem: null };
    this.area = 'porto'; this.ajustarCamera(); this.rastroLider = []; this.desenharNoite();
    const dec = this.decorPorto;
    dec.navio.setTexture(['golem', 'linus', 'medico'].includes(fase) ? 'navioQuebradoT2' : 'navioT2').setAngle(0).setAlpha(1).setPosition(...px(PORTO.navio.x, PORTO.navio.y)).setCrop();
    if (['golem', 'linus', 'medico'].includes(fase)) { dec.navio.setAngle(-4).y += 30; dec.navio.setCrop(0, 0, 900, 220); }   // afundou pela metade
    dec.rolo.setVisible(false);
    // os homens cogumelo, ainda amarrados e amordaçados na beira do cais (o Xeno disse que ia soltar... e todo mundo esqueceu)
    const [gx, gy] = px(PORTO.cogumelos.x, PORTO.cogumelos.y);
    tp.cogus = [this.figurante('cogumelo1', gx - 16, gy), this.figurante('cogumelo2', gx + 16, gy + 4)];
    const cordas = this.add.graphics().setDepth(gy + 10); tp.objs.push(cordas);
    cordas.lineStyle(3, 0xc8a060, 1); for (const s of tp.cogus) { cordas.lineBetween(s.c.x - 10, s.c.y - 10, s.c.x + 10, s.c.y - 8); cordas.lineBetween(s.c.x - 10, s.c.y - 5, s.c.x + 10, s.c.y - 4); cordas.lineBetween(s.c.x - 5, s.c.y - 16, s.c.x + 5, s.c.y - 16); }   // (a última é a mordaça: eles não conseguem gritar)
    tp.tCogus = 12;
    $('missao').textContent = '';
    return tp;
  },

  limparPorto(){
    const tp = this.tp; if (!tp) return;
    for (const e of [...this.inimigos]) if (e.zona === 'porto') { if (e.boneco) e.boneco.destruir(); this.removerInimigo(e); }
    tp.figs.forEach(f => f && f.destruir && f.destruir()); tp.cogus.forEach(f => f.destruir());
    tp.objs.forEach(o => o && o.destroy && o.destroy());
    for (const A of this.aliadosPorto()) A.b.destruir();
    if (tp.crianca) tp.crianca.destruir();
    if (tp.medico) tp.medico.destruir();
    if (tp.dominio) tp.dominio.forEach(o => o.destroy());
    if (tp.gCorda) tp.gCorda.destroy();
    if (tp.gXadrez) tp.gXadrez.destroy();
    this.interativos = this.interativos.filter(o => !o.doPorto);
    this.mostrarTrio();
    for (const b of this.projPorto || []) b.spr.destroy(); this.projPorto = [];
    $('chefe').classList.remove('on'); if (this.chefeHud && this.chefeHud.zona === 'porto') this.chefeHud = null;
    this.tp = null;
  },

  // Esconde os heróis que estão longe (no navio), se forem aliados do computador. Quem joga continua na tela.
  esconderTrio(){
    const tp = this.tp; if (!this.jogadores) return;
    tp.ocultos = TRIO.map(id => this.quemE(id)).filter(q => q && this.ehBot(q.idx)).map(q => q.idx);
    for (const i of tp.ocultos) { const d = this.dadosJogador(i); this.jogadores[i].ausente = true; d.p.preso = 'porto'; d.boneco.c.setVisible(false); }
  },
  mostrarTrio(){
    const tp = this.tp; if (!tp || !tp.ocultos || !this.jogadores) return;
    for (const i of tp.ocultos) { const d = this.dadosJogador(i); if (!d) continue; this.jogadores[i].ausente = false; if (d.p.preso === 'porto') d.p.preso = null; d.boneco.c.setVisible(!d.p.morto); }
    tp.ocultos = [];
  },

  // Quem fala nas cutscenes: o herói, se ele está no grupo (o jogador, um aliado ou um figurante provisório)
  falaDePorto(ids){ for (const id of ids) if (this.quemE(id)) return NOME(id); return NOME(ids[0]); },

  // Um herói para uma cutscene: o boneco de verdade (se está no grupo) ou um figurante perto (some no fim da cena).
  ator(id, x, y){
    const q = this.quemE(id);
    if (q && !q.p.morto) return { s: q.boneco, o: q.p, real: true, idx: q.idx };
    const s = this.figurante(id, x, y); return { s, o: { x, y }, real: false };
  },
  soltarAtor(a){ if (a && !a.real) a.s.destruir(); },

  // Põe o grupo num ponto, e o Gordão perto.
  grupoEm(x, y, raio = 50){
    this.posicionarGrupo(x, y, raio);
    for (const i of this.tp ? this.tp.ocultos : []) this.dadosJogador(i).boneco.c.setVisible(false);
  },
  // O Gordão (soco) e o Erik (arco) lutam junto com o grupo.
  chamarGordao(x, y){
    const tp = this.tp;
    if (tp.gordao) { tp.gordao.x = x; tp.gordao.y = y; tp.erik.x = x + 40; tp.erik.y = y; return; }
    tp.gordao = { nome: 'Gordão', x, y, r: 12, tSoco: 1, ang: 0, vida: GORDAO.vida, max: GORDAO.vida, b: new HeroiSprite(this, 'boxeador1', x, y, 0xffffff) };
    tp.erik = { nome: 'Erik', x: x + 40, y, r: 12, tSoco: 1.5, ang: 0, arco: true, vida: VIDA_ERIK, max: VIDA_ERIK, b: new HeroiSprite(this, 'erikSemCapuz', x + 40, y, 0xffffff) };
    if (!tp.gVidaAliados) { tp.gVidaAliados = this.add.graphics().setDepth(90010); tp.objs.push(tp.gVidaAliados); }
    for (const A of this.aliadosPorto()) A.b.atualizar(0, { anda: false, ang: 0, golpe: -1 });
  },
  aliadosPorto(){ const tp = this.tp; return tp ? [tp.gordao, tp.erik].filter(Boolean) : []; },
  // aliados de pé (os chefes podem mirar neles)
  aliadosDePe(){ return this.aliadosPorto().filter(A => !A.caido && A.b.c.visible); },
  // Golpe de chefe nos aliados: quem estiver em `dentro({x, y})` leva `dano`.
  danoAliadosPorto(dentro, dano, de){
    if (!this.ehPorto() || !this.lutaNoPorto()) return;
    for (const A of this.aliadosDePe()) {
      if (!dentro(A)) continue;
      const d = Math.round(dano*((de && de.multGrupo) || 1)*.8);
      A.vida -= d; A.flash = .15; this.texto(A.x, A.y - 60, '-' + d, '#ff8a8a');
      if (A.vida <= 0) {   // caiu: fica um tempo no chão e levanta com metade da vida
        A.vida = 0; A.caido = ALIADO_CAIDO; A.b.c.setAngle(90); som('queda');
        this.texto(A.x, A.y - 74, `${A.nome} caiu!`, '#ffb0a0');
      }
    }
  },
  // o aliado mais perto de (x, y), entre os de pé: { A, d }
  aliadoMaisPerto(x, y){
    let melhor = null;
    for (const A of this.aliadosDePe()) { const d = Math.hypot(A.x - x, A.y - y); if (!melhor || d < melhor.d) melhor = { A, d }; }
    return melhor;
  },
  mostrarAliadosPorto(sim){ for (const A of this.aliadosPorto()) A.b.c.setVisible(sim); },
  deitarCrianca(){
    const tp = this.tp; if (tp.crianca) return;
    const [x, y] = px(PORTO.crianca.x, PORTO.crianca.y);
    tp.crianca = this.criancaDeitada(x, y);
  },
  // A criança desacordada (deitada, de lado). Mesmo jeito de usar dos bonecos (c, destruir).
  criancaDeitada(x, y){
    const spr = this.add.image(x, y, 'criancaChifreDeitada').setOrigin(.5, .85).setDepth(y);
    return { c: spr, corpo: spr, pose: null, destruir: () => spr.destroy(), posar: () => {}, atualizar: () => {} };
  },
  // A criança de chifre (a folha do Linus: src/dados/arteMonstros.json), com o mesmo jeito de usar dos bonecos de herói.
  // posar(k): fica numa pose da folha (carrega, ergue, aponta, dor, cansado, ri, some, aparece) até posar(null).
  bonecoLinus(x, y){
    const spr = this.add.sprite(x, y, 'linus', 0).setOrigin(.5, .9).setDepth(y);
    const b = { c: spr, corpo: spr, pose: null,
      destruir: () => spr.destroy(),
      posar: k => { b.pose = k; if (k && spr.active) spr.play('linus_' + k, true); },
      atualizar: (dt, o) => {
        if (b.pose || !spr.active) return;
        const anda = o && o.anda, anim = anda ? 'linus_voa' : 'linus_parado';
        if (!spr.anims.currentAnim || spr.anims.currentAnim.key !== anim) spr.play(anim);
        spr.setFlipX(!!anda && Math.cos(o.ang || 0) > 0);   // (na folha, o voo é para a esquerda)
      } };
    spr.play('linus_parado');
    return b;
  },

  // ---------- a viagem: a carroça, os bois e a muralha ----------
  comecarArcoPorto(){
    this.rodarCena(async c => {
      await this.cenaCarrocaQuebra(c);
      if (this.salvarPorto('cais')) return;   // daqui em diante, perder a briga do cais volta para a parte em que eles são carregados para fora
      await this.cenaAcordarNavio(c);
    }).then(() => this.iniciarCais(false));
  },

  async cenaCarrocaQuebra(c){
    const cam = this.cameras.main;
    cam.fadeOut(10, 0, 0, 0); await c.espera(30);
    if (this.limparAldeia) this.limparAldeia();
    this.limparPorto();
    const CX = (ESTRADA.x0 + 28)*T, CY = ESTRADA.y*T + 16;
    this.irParaArea('estrada', CX, CY + 160); this.esconderGrupo(true); this.hora = .45; this.noiteForcada = false; this.desenharNoite();
    const P = this.montarPaisagem(CX, CY), objs = [], figs = [];
    const car = this.add.image(CX, CY + 20, 'carroca').setOrigin(.5, .9).setDepth(CY + 20); objs.push(car);
    const cavalo = this.add.sprite(CX + 112, CY + 16, 'cavalo').setOrigin(.5, .9).setScale(1.3).setDepth(CY + 21).play('cavalo_anda'); objs.push(cavalo);
    const piloto = this.figurante('lucas', CX + 50, CY - 12); piloto.c.setDepth(CY + 21); figs.push(piloto);
    let sacode = this.tweens.add({ targets: [car], y: CY + 18, duration: 180, yoyo: true, repeat: -1 });
    const galope = this.time.addEvent({ delay: 380, loop: true, callback: () => { if (P.vel > 60) som('galope'); } });
    const segue = this.time.addEvent({ delay: 16, loop: true, callback: () => { if (piloto.c.active) piloto.c.setPosition(car.x + 50, car.y - 32); if (cavalo.active) { cavalo.anims.timeScale = Math.max(.3, P.vel/260); if (P.vel < 8) cavalo.anims.pause(); else cavalo.anims.resume(); } } });
    cam.stopFollow(); cam.centerOn(CX, CY); this.musicaForcada = 'cavalgada';
    const acelera = (vv, ms = 800) => new Promise(ok => this.tweens.add({ targets: P, vel: vv, duration: ms, onComplete: ok }));
    cam.fadeIn(800, 0, 0, 0); await acelera(230);
    await c.espera(1200);
    await c.fala('Gordão', 'Astrya, hein? A carta do Robson disse que fica longe pra caramba.');
    await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'Tranquilo! Com essa carroça a gente chega rapidinho!');
    // crack: a roda sai
    som('explosao'); cam.shake(500, .02); sacode.stop();
    this.tweens.add({ targets: car, angle: -9, y: CY + 30, duration: 260, ease: 'Quad.easeOut' });
    const roda = this.add.circle(car.x - 40, CY + 30, 14, 0x3a2410).setStrokeStyle(4, 0x1e140a).setDepth(CY + 40); objs.push(roda);
    this.tweens.add({ targets: roda, x: car.x - 420, angle: -720, duration: 1600, ease: 'Quad.easeOut' });
    await acelera(0, 500);
    await c.fala(this.falaDePorto(['lucas', 'xeno']), '...A carroça quebrou. DE NOVO.');
    await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Ela já tava fraca desde a queda de antes. Era questão de tempo.');
    await c.fala('Erik', 'Daqui a carroça não passa. Vamos ter que achar outro jeito.');
    // todo mundo desce
    piloto.destruir(); figs.length = 0; segue.remove(); cavalo.anims.pause();
    const quem = ['kaiser', 'erikSemCapuz', 'xeno', 'gatovei', 'yone', 'lucas', 'boxeador1', 'cogumelo1', 'cogumelo2'];
    const desceu = {};
    quem.forEach((id, k) => { const s = this.figurante(id, CX - 230 + k*34, CY + 74 + (k % 2)*14); s.atualizar(0, { anda: false, ang: 0, golpe: -1 }); desceu[id] = s; figs.push(s); });
    if (desceu.yone && this.t2.chifre) desceu.yone.porChifre(true);
    await c.fala(this.falaDePorto(['lucas', 'gatovei']), 'E agora? A pé até Astrya vai levar semanas.');
    // os bois na estrada
    // (a folha dos bois: 3 cores, 6 quadros andando cada; src/dados/arteMonstros.json)
    const CORES = ['marrom', 'malhado', 'cinza', 'malhado', 'cinza'], BASE = { cinza: 0, marrom: 6, malhado: 12 };
    const bois = CORES.map((cor, i) => { const b = this.add.sprite(CX + 1100 + i*90, CY - 10 + (i % 3)*30, 'boi', BASE[cor]).setOrigin(.5, .9).setScale(BOI_ESCALA).setFlipX(true).setDepth(CY + (i % 3)*30); b.cor = cor; objs.push(b); return b; });
    const andarBoi = (b, sim) => { if (sim) b.play('boi_' + b.cor, true); else { b.stop(); b.setFrame(BASE[b.cor]); } };
    // (eles vêm andando de fora da tela, pela direita)
    cam.pan(CX + 80, CY + 20, 1500, 'Sine.easeInOut');
    bois.forEach((b, i) => { andarBoi(b, true); this.tweens.add({ targets: b, x: CX + 170 + i*74, duration: 4200 + i*250, ease: 'Sine.easeOut', onComplete: () => andarBoi(b, false) }); });
    await c.espera(2600);
    await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'OLHA! BOIS! Ei, boizinho! Vem cá, vem!');
    await c.espera(Math.max(0, 1500));
    // o Gatovei chega perto do primeiro boi... e o boi dá uma chifrada no ar, bem na frente dele
    const gv = desceu.gatovei, b0 = bois[0];
    if (gv) await this.andarAte(gv, { x: gv.c.x, y: gv.c.y }, b0.x - 56, b0.y + 40, 170);   // (na frente do boi, fora da carroça)
    som('rugido'); this.tweens.add({ targets: b0, x: b0.x - 30, y: b0.y + 14, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
    if (gv) { await c.espera(120); gv.c.setDepth(b0.depth + 40); this.tweens.add({ targets: gv.c, x: gv.c.x - 70, y: gv.c.y + 18, duration: 240, ease: 'Quad.easeOut' }); }
    await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'AI! Ele quase me deu uma chifrada!');
    await c.fala(this.falaDePorto(['lucas', 'xeno']), 'São selvagens. Ninguém vai conseguir chegar perto deles.');
    // o Kaiser vai devagar e faz carinho
    const kaiser = desceu.kaiser, alvo = bois[1];
    if (kaiser) await this.andarAte(kaiser, { x: kaiser.c.x, y: kaiser.c.y }, alvo.x - 60, alvo.y + 4, 110);
    await c.fala(NOME('kaiser'), '(devagar) Calma... ninguém aqui vai te machucar.');
    this.tweens.add({ targets: alvo, y: alvo.y + 3, duration: 400, yoyo: true, repeat: 1 });
    this.particulas.setParticleTint(0xff8fb8); this.particulas.explode(10, alvo.x, alvo.y - 50); som('cura');
    await c.espera(600);
    await c.fala(this.falaDePorto(['xeno', 'lucas']), '...Ele deixou o Kaiser fazer carinho?!');
    if (kaiser) { kaiser.c.setPosition(alvo.x + 4, alvo.y - SELA).setDepth(alvo.depth + 1); }
    await c.fala(NOME('kaiser'), 'Vamos, pessoal. Dois em cada boi... menos o Gordão, que ocupa um inteiro.');
    // todo mundo monta
    cam.fadeOut(500, 0, 0, 0); await c.espera(550);
    car.setVisible(false); cavalo.setVisible(false); roda.setVisible(false);
    // cinco bois: Yone e Xeno, Kaiser e Erik (no boi que ele amansou), o Gordão, os dois homens cogumelo, Lucas e Gatovei
    const montaria = [['yone', 'xeno'], ['kaiser', 'erikSemCapuz'], ['boxeador1'], ['cogumelo1', 'cogumelo2'], ['lucas', 'gatovei']];
    const filas = [];
    montaria.forEach((ids, i) => {
      const b = bois[i], x = CX - 260 + (i % 3)*190, y = CY - 40 + Math.floor(i/3)*80;
      b.setFlipX(false).setPosition(x, y).setDepth(y);
      ids.forEach((id, k) => { const s = desceu[id]; if (s) s.c.setPosition(x + 10 - k*22, y - SELA + k*2).setDepth(y + 2 - k); filas.push({ b, s, y, dy: k*2 }); });
    });
    const balanco = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      const t = this.time.now/90;
      const anda = P.vel > 20;
      bois.forEach((b, i) => { const dy = anda ? Math.sin(t + i)*2 : 0; b.y = (b.y0 ?? (b.y0 = b.y)) + dy; if (anda !== b.andando) { b.andando = anda; andarBoi(b, anda); } if (b.anims) b.anims.timeScale = .7 + P.vel/400; });
      filas.forEach(f => { if (f.s) f.s.c.y = f.b.y - SELA + f.dy; });
    } });
    cam.centerOn(CX, CY); cam.fadeIn(600, 0, 0, 0);
    await acelera(250, 900);
    await c.espera(1500);
    await c.fala(this.falaDePorto(['gatovei']), 'IIIIHAAAA! Bem melhor que aquela carroça velha!');
    await c.fala('Gordão', 'Esse boi aguenta até eu! Bicho forte, hein?');
    await c.fala('Cogumelo 2', 'Segura firme, Cogumelo 1! Esse boi não para quieto!');
    await c.espera(1200);
    // a noite chega e aparece a muralha
    this.noiteForcada = true; this._noiteChave = null; this.desenharNoite();
    await c.espera(900);
    const muro = this.add.image(CX + 1060, CY - 60, 'muralhaT2').setOrigin(.5, .5).setDepth(CY + 200); objs.push(muro);
    const evMuro = this.time.addEvent({ delay: 16, loop: true, callback: () => { muro.x -= P.vel*.016; } });
    await c.espera(1800);
    await acelera(0, 2200);
    evMuro.remove();
    await c.fala(this.falaDePorto(['lucas', 'xeno']), 'Para, para, PARA! Olha o tamanho disso!');
    await c.fala(this.falaDePorto(['xeno', 'kaiser']), 'Uma muralha... de pedra alaranjada. Nunca vi nada assim.');
    await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'E como a gente vai passar por isso? Voando?');
    // barulho no mato
    const arv = P.arvores.reduce((a, b) => Math.abs(b.x - CX) < Math.abs(a.x - CX) && b.y > CY ? b : a, P.arvores[0]);
    som('arvore'); this.tweens.add({ targets: arv, angle: { from: -4, to: 4 }, duration: 90, yoyo: true, repeat: 3 });
    await c.fala(this.falaDePorto(['yone', 'kaiser']), '...Ouviram isso?');
    som('vento'); cam.flash(300, 255, 255, 255); await c.espera(200);
    filas.forEach((f, i) => { if (f.s) this.time.delayedCall(i*120, () => { f.s.c.setAngle(90); som('passo'); }); });
    await c.espera(900);
    cam.fadeOut(900, 0, 0, 0); await c.espera(1000);
    balanco.remove(); galope.remove();
    this.tirarPaisagem(P); objs.forEach(o => o.destroy()); figs.forEach(f => f.destruir());
    this.noiteForcada = false; this.musicaForcada = null;
  },

  // Acordam amarrados num lugar escuro (o porão do navio): fingem de mortos.
  async cenaAcordarNavio(c){
    const cam = this.cameras.main;
    const H = (x, y) => px(PORAO.x0 + x, PORAO.y0 + y);
    this.area = 'porao'; this.ajustarCamera(); this.desenharNoite();
    const dec = this.decorPorto; dec.escuroPorao.setAlpha(.82); this.fecharPortaPorao();
    const ids = ['kaiser', 'xeno', 'gatovei', 'yone', 'lucas', 'erikSemCapuz', 'boxeador1', 'cogumelo1', 'cogumelo2'];
    const figs = ids.map((id, k) => { const [x, y] = H(5 + (k % 5)*2.8, 13.6 + Math.floor(k/5)*2.6); const s = this.figurante(id, x, y); s.c.setAngle(90); if (id === 'yone' && this.t2.chifre) s.porChifre(true); return s; });
    const cordas = this.add.graphics().setDepth(89001); cordas.lineStyle(3, 0xc8a060, 1);
    for (const s of figs) { cordas.lineBetween(s.c.x - 16, s.c.y - 8, s.c.x - 16, s.c.y + 8); cordas.lineBetween(s.c.x + 4, s.c.y - 8, s.c.x + 4, s.c.y + 8); }
    const [cx, cy] = H(10.5, 14.5); cam.stopFollow(); cam.centerOn(cx, cy);
    this.esconderGrupo(true);
    cam.fadeIn(1400, 0, 0, 0); await c.espera(1400);
    await c.fala(this.falaDePorto(['gatovei', 'lucas']), '...Onde a gente tá, gente?');
    await c.fala(this.falaDePorto(['xeno', 'kaiser']), 'Não sei... mas isso aqui parece madeira. E tá tudo balançando. A gente tá num BARCO.');
    await c.fala('Erik', 'Quem pegou a gente na muralha trouxe a gente pelo mar. Sabe-se lá pra onde.');
    await c.fala('Gordão', 'Que cheiro de peixe...');
    await c.fala(this.falaDePorto(['lucas', 'xeno']), 'Tão todos amarrados? A gente precisa se desamarrar.');
    som('passo'); await c.espera(400); som('passo');
    await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Tem alguém vindo! Rápido, finjam-se de mortos!');
    figs.forEach(s => s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }));
    cam.fadeOut(900, 0, 0, 0); await c.espera(1000);
    figs.forEach(s => s.destruir()); cordas.destroy(); dec.escuroPorao.setAlpha(.5);
  },

  // ---------- a briga no cais ----------
  iniciarCais(recomeco){
    if (this.devFeito) return;
    const tp = this.montarPorto('cais');
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.fadeOut(10, 0, 0, 0); await c.espera(20);
      // os contrabandistas carregam todo mundo para fora do navio, pela prancha
      const [qx, qy] = px(C.x1 - 6, PORTO.prancha.y);
      const [sx, sy] = px(PORTO.prancha.x1 + 2, PORTO.prancha.y);
      this.esconderGrupo(true); cam.stopFollow(); cam.centerOn(qx + 120, qy);
      const ids = ['yone', 'kaiser', 'xeno', 'gatovei', 'lucas', 'erikSemCapuz', 'boxeador1'];
      const filas = ids.map((id, k) => {
        const leva = this.figurante(k % 2 ? 'contrabandista2' : 'contrabandista1', sx + k*70, sy + (k % 2 ? 22 : -14));
        const corpo = this.figurante(id, leva.c.x, leva.c.y - 26); corpo.c.setAngle(90).setScale(.9); if (id === 'yone' && this.t2.chifre) corpo.porChifre(true);
        tp.figs.push(leva, corpo); return { id, leva, corpo };
      });
      cam.fadeIn(700, 0, 0, 0);
      await Promise.all(filas.map((f, k) => new Promise(ok => {
        const alvoX = qx - 40 - k*50, alvoY = qy + (k % 3 - 1)*40, o = { x: f.leva.c.x, y: f.leva.c.y }, ang = Math.PI;
        this.tweens.add({ targets: o, x: alvoX, y: alvoY, duration: 2600 + k*120, onUpdate: () => { f.leva.c.setPosition(o.x, o.y).setDepth(o.y); f.leva.atualizar(1/60, { anda: true, vel: 70, ang, golpe: -1 }); f.corpo.c.setPosition(o.x, o.y - 26).setDepth(o.y + 1); }, onComplete: () => { f.leva.atualizar(0, { anda: false, ang, golpe: -1 }); ok(); } });
      })));
      await c.fala('Contrabandista', 'Pronto, chegamos em Kaisen. Esses aí vão render um bom dinheiro. Larga eles ali no cais.');
      // o Yone estoura as cordas
      const fy = filas[0];
      cam.shake(300, .012); som('soco'); this.particulas.setParticleTint(0xc8a060); this.particulas.explode(14, fy.corpo.c.x, fy.corpo.c.y);
      fy.corpo.c.setAngle(0).setScale(1).setPosition(fy.leva.c.x - 24, fy.leva.c.y);
      this.tweens.add({ targets: fy.leva.c, x: fy.leva.c.x + 70, angle: 90, duration: 300 });
      await c.fala(NOME('yone'), '...Ninguém me carrega.');
      await c.fala('Contrabandista', 'O de chifre se soltou! PEGUEM ELE!');
      // todos largam quem estavam carregando e partem para cima do Yone
      filas.slice(1).forEach(f => { f.corpo.c.setPosition(f.leva.c.x - 10, f.leva.c.y + 10).setScale(1); som('passo'); });
      const yx = fy.corpo.c.x, yy = fy.corpo.c.y;
      cam.pan(yx, yy, 500);
      tp.posOnda1 = [];
      await Promise.all(filas.slice(1).map((f, k) => new Promise(ok => {
        const a = Math.PI*.25 + k*(Math.PI*1.5/5), ax = yx + Math.cos(a)*78, ay = yy + Math.sin(a)*58, o = { x: f.leva.c.x, y: f.leva.c.y }, ang = Math.atan2(ay - o.y, ax - o.x);
        tp.posOnda1.push([ax, ay]);
        this.tweens.add({ targets: o, x: ax, y: ay, duration: 700 + k*60, onUpdate: () => { f.leva.c.setPosition(o.x, o.y).setDepth(o.y); f.leva.atualizar(1/60, { anda: true, vel: 160, ang, golpe: -1 }); },
          onComplete: () => { f.leva.atualizar(0, { anda: false, ang: Math.atan2(yy - ay, yx - ax), golpe: -1 }); ok(); } });
      })));
      await c.fala(NOME('yone'), 'Podem vir. Todos de uma vez.');
      cam.pan(qx - 120, qy, 600); await c.espera(650);
      await c.fala(this.falaDePorto(['lucas']), 'Pera, eu me solto sozinho! Urrgh... AI! AI! ACHO QUE QUEBREI O PULSO!');
      await c.fala(this.falaDePorto(['xeno']), 'Deixa comigo. (O Xeno se desamarra e solta os outros.)');
      await c.fala(this.falaDePorto(['xeno', 'kaiser']), 'Depois eu volto pra soltar os cogumelos. Primeiro esses caras!');
      // os figurantes viram o grupo de verdade
      const pos = filas.map(f => ({ id: f.id, x: f.corpo.c.x, y: f.corpo.c.y }));
      tp.figs.forEach(f => f.destruir()); tp.figs = [];
      this.esconderGrupo(false); this.grupoEm(qx - 120, qy, 60);
      for (const o of pos) { const q = this.quemE(o.id); if (q) { q.p.x = o.x; q.p.y = o.y; q.boneco.c.setPosition(o.x, o.y); } }
      const g = pos.find(o => o.id === 'boxeador1'); this.chamarGordao(g.x, g.y);
      const er = pos.find(o => o.id === 'erikSemCapuz'); if (er) { this.tp.erik.x = er.x; this.tp.erik.y = er.y; }
      cam.startFollow(this.boneco.c, true, .12, .12);
    }).then(() => this.comecarLutaCais(recomeco));
  },

  comecarLutaCais(recomeco){
    const tp = this.tp; if (!tp || tp.fase !== 'cais') return;
    tp.onda = 0; tp.ondaFeita = false;
    this.ondaContrabandistas(); this.prenderNaArena(true);
    this.musicaForcada = 'contrabandistas';
    $('missao').textContent = 'Derrote os contrabandistas no cais';
    this.faixa(recomeco ? 'A briga no cais recomeçou!' : 'Derrote os contrabandistas! Não deixe eles levarem vocês de volta para o navio.', 4500);
  },

  ondaContrabandistas(){
    const tp = this.tp, n = ONDAS[tp.onda] || 0; tp.onda++;
    for (let i = 0; i < n; i++) {
      const [x, y] = tp.onda === 1 ? (tp.posOnda1 && tp.posOnda1[i]) || px(C.x0 + 12 + (i % 3)*5, C.y0 + 6 + Math.floor(i/3)*12) : px(C.x1 - .5, PORTO.prancha.y - 1 + i);   // (a 1ª onda começa em volta do Yone)
      const e = this.novoContrabandista(x, y, i % 2);
      if (tp.onda > 1) { this.particulas.setParticleTint(0x8a6a3a); this.particulas.explode(8, x, y); }
      e.tAtk = 1 + i*.3;
    }
    if (tp.onda > 1) this.faixa('Mais contrabandistas descendo do navio!', 3000);
  },

  novoContrabandista(x, y, tipo){
    const e = this.adicionarInimigo('contrabandista', 'porto', x, y);
    e.vida = e.max = Math.round(CONTRA.vida*(e.multGrupo || 1)); e.semContato = true; e.semRespawn = true; e.tAtk = 1 + Math.random();
    e.s.setAlpha(0); e.sb.setVisible(false); this.tweens.killTweensOf(e.s);
    e.boneco = new HeroiSprite(this, tipo ? 'contrabandista2' : 'contrabandista1', x, y, 0xffffff);
    e.arma = tipo ? ITENS.espadaEnferrujada : null; e.ang = Math.PI; e.dano = tipo ? CONTRA.dano + 3 : CONTRA.dano;
    e.mover = (q, dt, dx, dy, d) => this.moverContrabandista(q, dt, dx, dy, d);
    e.aoMorrer = q => this.caiuContrabandista(q);
    return e;
  },

  moverContrabandista(e, dt, dx, dy, d){
    e.vMov = [0, 0]; e.hostil = this.agora;
    if (this.estado !== 'jogando') return true;
    const p = this.p, ang = Math.atan2(dy, dx);
    e.ang = ang; e.tAtk -= dt; e.golpeT = Math.max(0, (e.golpeT || 0) - dt);
    if (e.fase === 'preparando') {
      e.tFase -= dt; if (Math.floor(e.tFase*16) % 2) e.boneco.corpo.setTint(0xffd34d); else e.boneco.corpo.clearTint();
      if (e.tFase <= 0) {
        e.fase = null; e.boneco.corpo.clearTint(); e.golpeT = .2;
        if (d < CONTRA.alcance + 8) { if (this.tomarDano(e.dano, e)) som('acerto'); } else this.texto(e.x, e.y - 60, 'Errou!', '#c9d4d8');
      }
      return true;
    }
    if (d > 42) { const [ux, uy] = this.rumo(e, p.x, p.y, dt); e.vMov = [ux*CONTRA.vel, uy*CONTRA.vel]; }
    if (e.tAtk <= 0 && d < CONTRA.alcance) { e.fase = 'preparando'; e.tFase = CONTRA.preparo; e.tAtk = CONTRA.intervalo[0] + Math.random()*(CONTRA.intervalo[1] - CONTRA.intervalo[0]); }
    return true;
  },

  caiuContrabandista(e){
    e.morto = true; e.caido = true;
    this.particulas.setParticleTint(0xb08a5a); this.particulas.explode(14, e.x, e.y - 14); som('inimigoMorre');
    this.ganharXp(e.M.xp); this.soltarMoedas(e); this.registrarAbate('contrabandista');
    e.boneco.c.setAngle(90); e.boneco.corpo.setTint(0x8a8a9a);
    const b = e.boneco; this.tweens.add({ targets: b.c, alpha: 0, duration: 900, delay: 1400, onComplete: () => b.destruir() }); e.boneco = null;
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    e.s.destroy(); e.sb.destroy();
  },

  // Fim da briga: o grupo se separa.
  cenaFimCais(){
    const tp = this.tp; tp.fase = 'depoisCais'; this.musicaForcada = null; $('missao').textContent = '';
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      await c.espera(600);
      await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Fiquem quietos, pra não chamar mais deles.');
      await c.fala(this.falaDePorto(['xeno', 'gatovei']), 'Onde é que a gente tá? Isso é um porto... Eles trouxeram a gente de navio enquanto a gente tava desmaiado.');
      await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'Aquela muralha alaranjada ficou lá pra trás, então.');
      await c.fala(this.falaDePorto(['lucas', 'kaiser']), 'Eu quero ver o que tem naquele navio. Yone, Kaiser, vocês vêm comigo.');
      await c.fala(this.falaDePorto(['xeno', 'gatovei']), 'Então eu, o Gatovei e o Gordão vamos descobrir onde a gente tá. Cuidado lá dentro.');
      await this.cenaNavio(c);
    }).then(() => this.iniciarGuarda(false));
  },

  // Lucas, Yone e Kaiser exploram o navio: a porta emperrada, o baú (a corda e a criança), as grades com ouro e a armadilha.
  async cenaNavio(c){
    const cam = this.cameras.main, dec = this.decorPorto;
    const H = (x, y) => px(PORAO.x0 + x, PORAO.y0 + y);
    cam.fadeOut(600, 0, 0, 0); await c.espera(650);
    this.esconderGrupo(true); this.mostrarAliadosPorto(false);
    this.area = 'porao'; this.ajustarCamera(); this.desenharNoite();
    dec.escuroPorao.setAlpha(.38); dec.bauPorao.setFrame(0); this.fecharPortaPorao(); dec.gradePorao.clearTint();
    // entram pela carga e sobem para o corredor
    const [ex, ey] = H(10.5, 12.6);
    const L = this.figurante('lucas', ex - 30, ey), Y = this.figurante('yone', ex, ey + 14), K = this.figurante('kaiser', ex + 30, ey);
    if (this.t2.chifre) Y.porChifre(true);
    const figs = [L, Y, K], andar = (s, x, y, vel = 90) => this.andarAte(s, { x: s.c.x, y: s.c.y }, x, y, vel);
    cam.stopFollow(); cam.centerOn(...H(10.5, 7.5)); cam.fadeIn(600, 0, 0, 0); await c.espera(600);
    await Promise.all([andar(L, ...H(8, 9.6)), andar(Y, ...H(9.5, 10)), andar(K, ...H(11.5, 9.8))]);
    await c.fala(NOME('kaiser'), 'Um corredor... e duas salas. Cada um olha uma?');
    // a sala da esquerda: a porta emperrada
    const [dx, dy] = H(4.5, 9.1);
    await andar(L, dx, dy);
    await c.fala(NOME('lucas'), 'Essa porta tá emperrada... não abre de jeito nenhum.');
    await andar(L, dx - 34, dy + 6); await andar(Y, dx, dy + 4, 110);
    await c.fala(NOME('yone'), 'Sai da frente.');
    som('soco'); cam.shake(350, .02);
    this.tweens.add({ targets: dec.portaPorao, angle: -70, y: dec.portaPorao.y - 46, alpha: .7, duration: 300 });
    await c.espera(400);
    await c.fala(NOME('lucas'), '...Ou isso.');
    // dentro da sala arrombada: o baú, a corda e a criança
    const [bx, by] = H(4.5, 4.2);
    await andar(Y, ...H(4.5, 7)); await andar(Y, bx + 30, by + 22);
    await andar(L, ...H(4.5, 7)); await andar(L, bx - 6, by + 30);
    som('bau'); dec.bauPorao.setFrame(1);
    await c.fala(NOME('lucas'), 'Uma corda... e... GENTE! TEM UMA CRIANÇA AQUI DENTRO!');
    const cri = this.criancaDeitada(bx, by - 2); cri.c.setDepth(by + 2); figs.push(cri);
    await c.fala(NOME('yone'), 'Tá respirando. Desacordada.');
    await c.fala(NOME('lucas'), 'Ela tem... um chifre na cabeça.');
    await c.fala(NOME('yone'), '...Descendente de demônio.');
    // a outra sala: as grades com o ouro (o Kaiser foi sozinho)
    const [gx, gy] = H(15.5, 5.8);
    cam.pan(...H(13, 6), 600);
    await andar(K, ...H(15.5, 9.2)); await andar(K, gx, gy + 26);
    await c.fala(NOME('kaiser'), 'Ei... olhem isso. Atrás das grades. É OURO. Muito ouro.');
    await c.fala(NOME('kaiser'), 'Se eu esticar o braço... quase... quase...');
    som('alarme'); dec.gradePorao.setTint(0xff6a6a); cam.shake(600, .015);
    await c.fala(NOME('lucas'), 'KAISER, O QUE VOCÊ FEZ?!');
    // o chão se parte e sai um mini golem
    const [rx, ry] = H(13.2, 7);
    const rach = this.add.graphics().setDepth(ry - 20); rach.lineStyle(3, 0x0a0604, 1);
    for (let k = 0; k < 7; k++) { const a = k*.9; rach.lineBetween(rx, ry, rx + Math.cos(a)*44, ry + Math.sin(a)*18); }
    som('explosao'); await c.espera(500);
    await andar(K, gx + 44, gy + 40, 140);
    const mini = this.add.sprite(rx, ry + 4, 'golemAnciao', 0).setOrigin(.5, .9).setScale(.16).setDepth(ry + 4);
    if (this.anims.exists('golemAnciao_parado')) mini.play('golemAnciao_parado');
    await c.fala(NOME('kaiser'), '...Ah. Que fofinho.');
    this.tweens.add({ targets: mini, scale: .42, duration: 1600, ease: 'Quad.easeIn' }); som('rugido'); cam.shake(1600, .01);
    await c.espera(1100);
    await c.fala(NOME('kaiser'), 'Ele tá... crescendo... CORRE!');
    await c.fala(NOME('lucas'), 'Pega a criança e a corda! VAI, VAI, VAI!');
    cam.fadeOut(500, 0, 0, 0); await c.espera(550);
    mini.destroy(); rach.destroy(); figs.forEach(f => f.destruir());
    // lá fora: eles saem correndo pela prancha e deitam a criança do lado do navio; o navio começa a afundar
    this.area = 'porto'; this.ajustarCamera(); this.desenharNoite();
    const [nx, ny] = px(PORTO.prancha.x1, PORTO.prancha.y);
    cam.centerOn(nx - 100, ny); cam.fadeIn(500, 0, 0, 0);
    const corre = [['lucas', 0], ['yone', 30], ['kaiser', -30]].map(([id, o]) => { const s = this.figurante(id, nx + 60, ny + o); if (id === 'yone' && this.t2.chifre) s.porChifre(true); return s; });
    this.deitarCrianca(); this.tp.crianca.c.setVisible(false);
    await Promise.all(corre.map((s, k) => this.andarAte(s, { x: s.c.x, y: s.c.y }, nx - 160 - k*20, ny + (k - 1)*30, 170)));
    this.tp.crianca.c.setVisible(true);
    som('explosao'); cam.shake(900, .012);
    this.tweens.add({ targets: dec.navio, angle: -3, y: dec.navio.y + 10, duration: 900 });
    await c.fala(NOME('kaiser'), 'O navio tá afundando... por causa do peso daquela coisa lá dentro!');
    await c.fala(NOME('lucas'), 'Ainda não acabou. Fiquem longe da prancha!');
    corre.forEach(s => s.destruir());
    cam.fadeOut(500, 0, 0, 0); await c.espera(550);
  },

  fecharPortaPorao(){ const d = this.decorPorto; d.portaPorao.setAngle(0).setAlpha(1).setPosition(...d.portaPoraoXY); },

  // ---------- o guarda do porto ----------
  iniciarGuarda(recomeco){
    if (this.devFeito) return;
    if (this.salvarPorto('guarda')) return;
    const tp = this.montarPorto('guarda');
    tp.fase = 'guarda';
    this.esconderTrio();
    const [x, y] = px(C.x0 + 4, PORTO.prancha.y);
    this.grupoEm(x, y, 50); this.esconderGrupo(false); this.esconderTrio(); this.chamarGordao(x - 40, y + 40);
    this.mostrarAliadosPorto(true);
    this.deitarCrianca(); tp.crianca.c.setVisible(false);   // (ainda com o trio, perto do navio)
    const [gx, gy] = px(PORTO.guarita.x, PORTO.guarita.y + .9);
    tp.guarda = this.figurante('guardaPorto', gx + 30, gy + 4); tp.figs.push(tp.guarda);
    this.interativos.push({ doPorto: true, tipo: 'guardaPorto', x: gx, y: gy + 10, raio: 70,
      ativo: () => this.ehPorto() && this.tp.fase === 'guarda', rotulo: 'falar com o guarda do porto', acao: () => this.cenaGuarda() });
    const cam = this.cameras.main; cam.startFollow(this.boneco.c, true, .12, .12); cam.fadeIn(500, 0, 0, 0);
    $('missao').textContent = 'Descubra onde vocês estão: procure alguém no porto';
    this.faixa(recomeco ? 'Procure alguém no porto.' : 'Lucas, Yone e Kaiser foram para o navio. Procure alguém no porto para descobrir onde vocês estão.', 5000);
    this.estado = 'jogando';
  },

  cenaGuarda(){
    const tp = this.tp; if (tp.fase !== 'guarda') return; tp.fase = 'conversaGuarda';
    this.rodarCena(async c => {
      await c.fala('Guarda do porto', 'Ei, ei! Quem são vocês? Esse porto tá fechado pra visitantes a essa hora!');
      await c.fala(this.falaDePorto(['xeno', 'gatovei']), 'A gente foi sequestrado! Uns contrabandistas pegaram a gente na estrada e trouxeram pra cá num navio!');
      await c.fala(this.falaDePorto(['gatovei', 'xeno']), 'A gente acabou de dar uma surra neles lá no cais!');
      await c.fala('Guarda do porto', 'CONTRABANDISTAS?! No MEU porto?! Debaixo do meu nariz?!');
      await c.fala('Guarda do porto', 'Eu... eu preciso avisar a cidade. Vocês estão em Kaisen, a cidade do porto.');
      await c.fala('Erik', 'Kaisen? Então eles trouxeram a gente pelo mar, pra longe daquela muralha alaranjada.');
      await c.fala('Guarda do porto', 'Muralha alaranjada? Isso fica a dias de viagem daqui, do outro lado da baía. Esses contrabandistas vão pagar caro.');
      await c.fala('Guarda do porto', 'Esperem os seus colegas no porto. Eu vou chamar reforço!');
    }).then(() => {
      tp.fase = 'esperar'; tp.tEspera = 8;
      $('missao').textContent = 'Espere seus colegas no porto';
      this.faixa('Espere seus colegas no porto.', 4000);
    });
  },

  // ---------- o Golem Ancião ----------
  cenaGolemSurge(){
    const tp = this.tp; tp.fase = 'surgindo';
    this.rodarCena(async c => {
      const cam = this.cameras.main, dec = this.decorPorto, nv = dec.navio;
      cam.stopFollow(); cam.pan(nv.x - 160, nv.y, 900, 'Sine.easeInOut'); await c.espera(950);
      cam.shake(1200, .015); som('rugido');
      await c.fala(this.falaDePorto(['gatovei', 'xeno']), 'O que é ISSO?! O navio tá... rachando!');
      const g = this.add.sprite(nv.x - 10, nv.y + 30, 'golemAnciao', 0).setOrigin(.5, .9).setScale(.5).setDepth(nv.depth + 1); tp.objs.push(g);
      if (this.anims.exists('golemAnciao_parado')) g.play('golemAnciao_parado');
      som('explosao'); cam.flash(250, 255, 240, 200);
      nv.setTexture('navioQuebradoT2');
      this.particulas.setParticleTint(0x8a5a30); this.particulas.explode(40, nv.x - 40, nv.y);
      this.tweens.add({ targets: g, scale: 1.05, y: nv.y - 10, duration: 1400, ease: 'Back.easeOut' });
      await c.espera(1400);
      // o navio afunda pela metade
      this.tweens.add({ targets: nv, angle: -4, y: nv.y + 30, duration: 1600 });
      this.time.delayedCall(800, () => nv.setCrop(0, 0, 900, 220));
      // o golem pula para o cais
      const [ax, ay] = px(C.x1 - 7, PORTO.prancha.y);
      await new Promise(ok => this.tweens.add({ targets: g, x: ax, y: ay, duration: 900, ease: 'Quad.easeIn', onComplete: ok }));
      g.setDepth(ay); cam.shake(500, .03); som('impacto');
      this.particulas.setParticleTint(0xd9c29a); this.particulas.explode(30, ax, ay);
      // o trio volta correndo para o cais
      this.mostrarTrio();
      this.deitarCrianca(); tp.crianca.c.setVisible(true);
      const [qx, qy] = px(C.x0 + 10, PORTO.prancha.y);
      this.grupoEm(qx, qy, 70);
      cam.pan(qx + 160, qy, 700); await c.espera(750);
      await c.fala(this.falaDePorto(['lucas', 'kaiser']), 'Vocês viram?! Ele era do tamanho de um gato! Agora olha isso!');
      await c.fala(this.falaDePorto(['kaiser', 'yone']), 'É um Golem Ancião... e bem maior do que um golem normal.');
      await c.fala('Gordão', 'Bora! Tô com vocês!');
      g.destroy();
    }).then(() => { this.salvarPorto('golem'); this.iniciarGolem(false, true); });
  },

  iniciarGolem(recomeco, semMontar){
    if (this.devFeito) return;
    const tp = semMontar ? this.tp : this.montarPorto('golem');
    tp.fase = 'golem';
    if (!semMontar) {
      const [qx, qy] = px(C.x0 + 10, PORTO.prancha.y);
      this.grupoEm(qx, qy, 70); this.esconderGrupo(false); this.deitarCrianca();
    }
    const [gx0, gy0] = [this.p.x - 60, this.p.y + 40]; this.chamarGordao(gx0, gy0);
    const [ax, ay] = px(C.x1 - 7, PORTO.prancha.y);
    const e = this.adicionarInimigo('golemAnciao', 'porto', ax, ay);
    e.vida = e.max = Math.round(GOLEM.vida*(e.multGrupo || 1));
    e.semRespawn = true; e.M = { ...e.M, alcance: 9999, pisao: { ...e.M.pisao } };
    e.aoFerir = q => this.feridaGolem(q);
    e.aoMorrer = () => {};   // (só cai com a corda)
    tp.golem = e;
    $('nomeChefe').textContent = 'Golem Ancião'; $('chefe').classList.remove('furia'); $('chefe').classList.add('on'); this.chefeHud = e;
    this.musicaForcada = 'golem';
    this.interativos.push({ doPorto: true, tipo: 'cabeco', x: PORTO.cabeco.x*T, y: PORTO.cabeco.y*T + 8, raio: 52,
      ativo: () => this.ehPorto() && tp.golem && tp.golem.carapaca && !tp.golemCaiu && (!tp.corda || tp.corda.volta),
      rotulo: () => !tp.corda ? 'pegar a corda do cabeço' : 'puxar a corda (aperte várias vezes!)', acao: () => this.usarCabeco() });
    const cam = this.cameras.main; cam.startFollow(this.boneco.c, true, .12, .12); cam.fadeIn(400, 0, 0, 0);
    $('missao').textContent = 'Derrote o Golem Ancião';
    this.prenderNaArena(true);
    this.faixa(recomeco ? 'A luta contra o Golem Ancião recomeçou!' : 'Derrote o Golem Ancião! Cuidado com o pisão.', 4000);
    this.estado = 'jogando';
  },

  // Com 10% de vida, o golem ganha a carapaça: fica um pouco mais lento e não leva mais dano.
  feridaGolem(e){
    if (e.carapaca) return true;
    if (e.vida > e.max*GOLEM.carapaca) return false;
    e.vida = Math.ceil(e.max*GOLEM.carapaca); e.carapaca = true; e.imune = 'Carapaça!';
    e.M = { ...e.M, vel: e.M.vel*GOLEM.lentidao }; e.tint = 0x9aa6b8; e.s.setTint(e.tint);
    this.particulas.setParticleTint(0x9aa6b8); this.particulas.explode(30, e.x, e.y - 40); this.cameras.main.shake(400, .012); som('barreira');
    this.decorPorto.rolo.setVisible(true);
    this.texto(e.x, e.y - 120, 'CARAPAÇA!', '#c9d4d8');
    this.faixa('Use a corda para derrubar o golem! Pegue a corda no cabeço, dê uma volta inteira em volta dele e volte ao cabeço para puxar.', 8000);
    $('missao').textContent = 'Use a corda para derrubar o golem';
    return true;
  },

  usarCabeco(){
    const tp = this.tp; if (!tp.golem || !tp.golem.carapaca || tp.golemCaiu) return;
    if (!tp.corda) {
      const [bx, by] = px(PORTO.cabeco.x, PORTO.cabeco.y);
      tp.corda = { idx: this.jogAtivo || 0, pts: [{ x: bx, y: by - 10 }], acc: 0, ultimo: null, volta: false, puxar: 0 };
      this.decorPorto.rolo.setVisible(false); som('equipar');
      this.texto(this.p.x, this.p.y - 70, 'Peguei a corda!', '#ffd34d');
      this.faixa('Dê uma volta inteira em volta do golem segurando a corda!', 4000);
      return;
    }
    if (!tp.corda.volta) return;
    tp.corda.puxar = Math.min(1, tp.corda.puxar + 1/GOLEM.puxoes); som('golpe');
    this.cameras.main.shake(80, .004);
    if (tp.corda.puxar >= 1) this.cenaGolemCai();
  },

  // (a cada quadro) a corda acompanha quem segura e conta a volta em volta do golem
  atualizarCorda(dt){
    const tp = this.tp, k = tp.corda, g = tp.golem; if (!k || !g || tp.golemCaiu) return;
    const d = this.dadosJogador(k.idx), p = d && d.p;
    if (!p || p.morto) { tp.corda = null; this.decorPorto.rolo.setVisible(true); this.faixa('A corda caiu! Pegue de novo no cabeço.', 3000); return; }
    if (!k.volta) {
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      if (k.ultimo !== null) k.acc += Phaser.Math.Angle.Wrap(a - k.ultimo);
      k.ultimo = a;
      const u = k.pts[k.pts.length - 1]; if (Math.hypot(u.x - p.x, u.y - p.y) > 24) { k.pts.push({ x: p.x, y: p.y - 10 }); if (k.pts.length > 120) k.pts.splice(1, 1); }
      if (Math.abs(k.acc) >= Math.PI*2*.95) {
        k.volta = true; som('missao');
        this.texto(p.x, p.y - 70, 'Volta completa!', '#ffd34d');
        this.faixa('Agora volte ao cabeço e puxe a corda: aperte o botão de interagir várias vezes!', 5000);
      }
    } else k.puxar = Math.max(0, k.puxar - .15*dt);
    // barra do puxão
    if (k.volta && k.puxar > 0) {
      const [bx, by] = px(PORTO.cabeco.x, PORTO.cabeco.y - 2.2);
      this.barras.fillStyle(0x0b141a, .9).fillRect(bx - 32, by, 64, 9); this.barras.fillStyle(0xc8a060, 1).fillRect(bx - 31, by + 1, 62*k.puxar, 7);
    }
  },

  cenaGolemCai(){
    const tp = this.tp, e = tp.golem; if (tp.golemCaiu) return; tp.golemCaiu = true;
    $('chefe').classList.remove('on'); this.chefeHud = null;
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
      if (e.avisoPisao) { e.avisoPisao.destroy(); e.avisoPisao = null; }
      // a corda aperta as pernas e ele cai
      const laco = this.add.graphics().setDepth(e.y + 5); tp.objs.push(laco);
      laco.lineStyle(4, 0xc8a060, 1).strokeEllipse(e.x, e.y - 8, 70, 22);
      tp.corda = null;
      cam.stopFollow(); cam.pan(e.x, e.y - 40, 500); await c.espera(550);
      await c.fala(this.falaDePorto(['lucas', 'kaiser']), 'AGORA! PUXA!');
      this.tweens.add({ targets: e.s, angle: 90, y: e.y + 10, duration: 700, ease: 'Quad.easeIn' });
      await c.espera(720);
      cam.shake(900, .04); som('explosao'); laco.clear();
      for (let k = 0; k < 4; k++) this.time.delayedCall(k*140, () => { this.particulas.setParticleTint([0x8a8a96, 0x6a6a74, 0xd9c29a][k % 3]); this.particulas.explode(30, e.x + (Math.random() - .5)*90, e.y - 20); });
      this.tweens.add({ targets: [e.s, e.sb], alpha: 0, duration: 500 });
      await c.espera(900);
      this.ganharXp(e.M.xp); this.soltarMoedas(e); this.registrarAbate('golemAnciao');
      e.s.destroy(); e.sb.destroy(); tp.golem = null;
      await c.fala(this.falaDePorto(['gatovei', 'xeno']), 'ELE SE DESPEDAÇOU! A gente conseguiu!');
      // a luz amarela sai dos pedaços e entra na criança
      const luz = this.add.sprite(e.x, e.y - 20, 'linusEspirito', 0).setBlendMode(Phaser.BlendModes.ADD).setScale(.3).setDepth(90010).play('linusEspirito_voa'); tp.objs.push(luz);
      const fais = this.add.particles(0, 0, 'faisca', { speed: { min: 20, max: 80 }, lifespan: 400, frequency: 30, scale: { start: 1, end: 0 }, tint: [0xfff04a, 0xffffff] }).setDepth(90009); fais.startFollow(luz); tp.objs.push(fais);
      som('magia'); this.tweens.add({ targets: luz, scale: 1, y: e.y - 90, duration: 900 });
      await c.espera(950);
      await c.fala(this.falaDePorto(['xeno', 'kaiser']), 'Uma luz... amarela? Tá soltando faíscas!');
      const cri = tp.crianca;
      cam.pan(cri.c.x, cri.c.y - 20, 900);
      luz.setFlipX(cri.c.x < luz.x);
      await new Promise(ok => this.tweens.add({ targets: luz, x: cri.c.x, y: cri.c.y - 10, scale: .5, duration: 1000, ease: 'Sine.easeIn', onComplete: ok }));
      cam.flash(300, 255, 250, 150); som('barreira'); luz.setVisible(false); fais.stop();
      // possuída: a criança se levanta, com os olhos amarelos (a folha do Linus)
      const lx = cri.c.x, ly = cri.c.y; cri.destruir();
      const pos = tp.crianca = this.bonecoLinus(lx, ly); pos.c.setAngle(90);
      this.tweens.add({ targets: pos.c, angle: 0, duration: 600 });
      await c.espera(650);
      pos.posar(null); pos.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 });
      // vida e Senkai cheios para todos
      this.curarGrupoPorto();
      this.faixa('Todos estão com a vida e o Senkai cheios.', 3000);
      await c.fala('Criança', '(A voz não é de criança.) Ainda não acabou.');
      await c.fala(this.falaDePorto(['lucas', 'gatovei']), 'A criança acordou?! Pera... essa voz...');
      await c.fala('Linus', 'Meu nome é Linus. Obrigado pelo corpo novo... e pelo golem quebrado. Ele já estava ficando apertado.');
      await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Sai do corpo dessa criança AGORA!');
      await c.fala('Linus', 'Hmm... não. Vamos brincar um pouco.');
    }).then(() => { this.salvarPorto('linus'); this.iniciarLinus(false, true); });
  },

  curarGrupoPorto(){
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, h: this.h }];
    for (const d of lista) { if (d.p.morto) continue; d.p.vida = d.h.vida; d.p.sk = d.h.sk; d.p.reservaAtiva = false; d.p.reserva = 0; }
  },

  // ---------- o Linus ----------
  iniciarLinus(recomeco, semMontar){
    if (this.devFeito) return;
    const tp = semMontar ? this.tp : this.montarPorto('linus');
    tp.fase = 'linus';
    if (!semMontar) {
      const [qx, qy] = px(C.x0 + 10, PORTO.prancha.y);
      this.grupoEm(qx, qy, 70); this.esconderGrupo(false); this.deitarCrianca(); this.curarGrupoPorto();
    }
    this.chamarGordao(this.p.x - 60, this.p.y + 40);
    const cri = tp.crianca, x = cri.c.x, y = cri.c.y;
    cri.destruir(); tp.crianca = null;
    const e = this.adicionarInimigo('linus', 'porto', x - 20, y);
    e.vida = e.max = Math.round(LINUS.vida*(e.multGrupo || 1)); e.semContato = true; e.semRespawn = true;
    e.s.setAlpha(0); e.sb.setVisible(false); this.tweens.killTweensOf(e.s);
    e.boneco = this.bonecoLinus(e.x, e.y); e.ang = Math.PI;
    e.aura = this.add.particles(0, 0, 'faisca', { speed: { min: 10, max: 50 }, lifespan: 380, frequency: 40, scale: { start: .9, end: 0 }, tint: [0xfff04a, 0xffffff, 0xffd02a] }).setDepth(90000);
    e.brilho = this.add.image(e.x, e.y - 20, 'luz').setTint(0xfff04a).setBlendMode(Phaser.BlendModes.ADD).setScale(.9).setAlpha(.45).setDepth(e.y - 2);
    e.L = { acao: null, t: 2, hits: [], fase2: false };
    e.mover = (q, dt, dx, dy, d) => this.moverLinus(q, dt, dx, dy, d);
    e.aoFerir = q => this.feridaLinus(q);
    e.aoMorrer = q => { q.vida = 1; this.feridaLinus(q); };
    tp.linus = e;
    $('nomeChefe').textContent = 'Linus'; $('chefe').classList.remove('furia'); $('chefe').classList.add('on'); this.chefeHud = e;
    this.musicaForcada = 'linus';
    tp.gXadrez = this.add.graphics().setDepth(-89000);
    const cam = this.cameras.main; cam.startFollow(this.boneco.c, true, .12, .12); cam.fadeIn(400, 0, 0, 0);
    $('missao').textContent = 'Derrote o Linus (sem machucar a criança... se der)';
    this.prenderNaArena(true);
    this.faixa(recomeco ? 'A luta contra o Linus recomeçou!' : 'O Linus se teleporta pelo cais! Fuja do chão vermelho e do raio em ampulheta.', 5000);
    this.estado = 'jogando';
  },

  feridaLinus(e){
    const L = e.L, tp = this.tp;
    L.hits.push(this.agora); L.hits = L.hits.filter(t => this.agora - t < 1.6);
    if (L.hits.length >= 3 && !L.acao) { L.hits = []; L.acao = 'teleporte'; L.n = 1; L.t = .05; }   // apanhou demais: some dali
    if (tp.fimLinus) { e.vida = Math.max(e.vida, 1); return true; }
    if (!L.fase2 && e.vida <= e.max*LINUS.barreira) { e.vida = Math.ceil(e.max*LINUS.barreira); this.cenaBarreira(e); return true; }
    if (L.fase2 && !L.parado && e.vida <= e.max*LINUS.barreira) { e.vida = Math.ceil(e.max*LINUS.barreira); this.fimLinus(false); return true; }
    if (e.vida <= 0) { e.vida = 1; return true; }
    return true;   // (o Linus nunca morre pelo caminho normal)
  },

  // Movimento e ataques do Linus. Devolve true (velocidade em e.vMov).
  moverLinus(e, dt, dx, dy, d){
    e.vMov = [0, 0]; e.hostil = this.agora;
    const L = e.L; if (this.estado !== 'jogando' || L.parado) return true;
    e.ang = Math.atan2(dy, dx); L.t -= dt;
    const esp = L.fase2 ? LINUS.esperaBarreira : LINUS.espera;
    if (!L.acao) {
      // anda mantendo distância, de lado
      const [d0, d1] = LINUS.dist, lado = Math.sin(this.agora*.9 + e.x*.01) > 0 ? 1 : -1;
      let vx = 0, vy = 0;
      if (d > d1) { vx = dx/d; vy = dy/d; } else if (d < d0) { vx = -dx/d; vy = -dy/d; }
      vx += -dy/d*.6*lado; vy += dx/d*.6*lado;
      const n = Math.hypot(vx, vy) || 1; e.vMov = [vx/n*LINUS.vel, vy/n*LINUS.vel];
      if (L.t <= 0) this.escolherAtaqueLinus(e, d);
      return true;
    }
    if (L.acao === 'teleporte') {
      if (L.tele) {   // sumindo: o aviso brilha onde ele vai aparecer
        L.tele.t -= dt; const k = 1 - L.tele.t/TELEPORTE;
        L.tele.aviso.setScale(.4 + k*.8).setAlpha(.4 + .5*Math.sin(k*20));
        if (e.boneco) e.boneco.c.setAlpha(1 - k);
        if (L.tele.t > 0) return true;
        this.chegarTeleporte(e); L.n--; L.t = .3;
      } else if (L.t > 0) return true;
      else { this.teleportarLinus(e); return true; }
      if (L.n <= 0) { L.acao = Math.random() < .5 ? 'raios' : null; L.nRaios = 2; L.t = L.acao ? .3 : esp[0] + Math.random()*(esp[1] - esp[0]); }
      return true;
    }
    if (L.acao === 'raios') {
      if (L.t > 0) return true;
      this.raioLinus(e); L.nRaios--; L.t = .28;
      if (L.nRaios <= 0) { L.acao = null; L.t = esp[0] + Math.random()*(esp[1] - esp[0]); }
      return true;
    }
    return true;   // (xadrez e ampulheta correm por conta própria: o Linus fica parado)
  },

  escolherAtaqueLinus(e, d){
    const L = e.L, r = Math.random();
    if (r < .3) { L.acao = 'teleporte'; L.n = 1 + Math.floor(Math.random()*3); L.t = 0; }   // até 3 seguidos
    else if (r < .5) { L.acao = 'raios'; L.nRaios = L.fase2 ? 4 : 3; L.t = .1; }
    else if (r < .75 || d > 300) this.xadrezLinus(e);
    else this.ampulhetaLinus(e);
  },

  // O teleporte dura meio segundo: o Linus se desfaz onde está e um círculo de raios brilha onde ele vai aparecer.
  teleportarLinus(e){
    const A = this.arenaPorto(), [x0, y0] = [e.x, e.y];
    let x = e.x, y = e.y;
    for (let k = 0; k < 30; k++) {
      x = (A.x0 + 1.5 + Math.random()*(A.x1 - A.x0 - 2))*T; y = (A.y0 + 1.5 + Math.random()*(A.y1 - A.y0 - 2))*T;
      if (Math.hypot(x - x0, y - y0) > 160 && !this.bloqueado(x, y, 14) && this.heroisVivos().every(i => { const q = this.dadosJogador(i).p; return Math.hypot(q.x - x, q.y - y) > 90; })) break;
    }
    this.particulas.setParticleTint(0xfff04a); this.particulas.explode(14, x0, y0 - 20);
    if (e.boneco) e.boneco.posar('some');
    const aviso = this.add.image(x, y - 4, 'luz').setTint(0xfff04a).setBlendMode(Phaser.BlendModes.ADD).setScale(.4).setDepth(-89000);
    const anel = this.add.circle(x, y, 26, 0xfff04a, .12).setStrokeStyle(3, 0xfff04a, .9).setDepth(-88990);
    this.tweens.add({ targets: anel, radius: 10, duration: TELEPORTE*1000 });
    e.L.tele = { x, y, t: TELEPORTE, aviso, anel };
    som('portal');
  },
  chegarTeleporte(e){
    const L = e.L, t = L.tele; if (!t) return;
    this.raioNoChao(e.x, e.y, .25);
    e.x = t.x; e.y = t.y; e.kx = e.ky = 0;
    this.tweens.killTweensOf(t.anel); t.aviso.destroy(); t.anel.destroy(); L.tele = null;   // (o tween do anel não pode continuar num círculo destruído: isso travava o jogo)
    this.particulas.setParticleTint(0xfff04a); this.particulas.explode(18, e.x, e.y - 20); this.raioNoChao(e.x, e.y, .25); som('magia');
    if (e.boneco) { e.boneco.c.setAlpha(1); e.boneco.posar('aparece'); this.time.delayedCall(300, () => { if (e.boneco && e.boneco.pose === 'aparece') e.boneco.posar(null); }); }
  },

  // raio pequeno, de longe, na direção do herói mais perto
  raioLinus(e){
    const alvos = this.heroisVivos().map(i => this.dadosJogador(i).p).concat(this.aliadosDePe());   // (o Gordão e o Erik também são alvo)
    const alvo = alvos.sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (!alvo) return;
    const a = Math.atan2(alvo.y - e.y, alvo.x - e.x), R = LINUS.raio;
    const spr = this.add.image(e.x, e.y - 22, 'bolaSenkai').setTint(0xfff04a).setBlendMode(Phaser.BlendModes.ADD).setScale(.8).setDepth(90005);
    this.projPorto.push({ x: e.x, y: e.y - 22, vx: Math.cos(a)*R.vel, vy: Math.sin(a)*R.vel, vida: 1.6, dano: R.dano, de: e, spr });
    som('magia');
  },

  // xadrez vermelho no cais inteiro: depois de 1 s, raios caem nos quadrados vermelhos; o chão inverte e cai de novo
  xadrezLinus(e){
    const L = e.L, X = LINUS.xadrez, tp = this.tp;
    L.acao = 'xadrez'; L.parado = true;
    let par = Math.random() < .5 ? 0 : 1, golpes = L.fase2 ? X.golpes + 1 : X.golpes;
    const A = this.arenaPorto(), [x0, y0] = px(A.x0, A.y0), [x1, y1] = px(A.x1 + 1, A.y1 + 1), lado = L.fase2 ? X.lado*.75 : X.lado;
    const desenhar = (alpha) => {
      const g = tp.gXadrez; g.clear();
      for (let y = y0, r = 0; y < y1; y += lado, r++) for (let x = x0, k = 0; x < x1; x += lado, k++) if ((r + k) % 2 === par) g.fillStyle(0xff2020, alpha).fillRect(x, y, Math.min(lado, x1 - x), Math.min(lado, y1 - y));
    };
    const vermelho = (x, y) => { const r = Math.floor((y - y0)/lado), k = Math.floor((x - x0)/lado); return (r + k) % 2 === par; };
    som('aviso'); desenhar(.3);
    const golpe = () => {
      if (!this.tp || !this.tp.linus || this.tp.fimLinus) { tp.gXadrez && tp.gXadrez.clear(); return; }
      // os raios caem
      tp.gXadrez.clear(); desenhar(.75);
      for (let y = y0, r = 0; y < y1; y += lado, r++) for (let x = x0, k = 0; x < x1; x += lado, k++) if ((r + k) % 2 === par && Math.random() < .35) this.raioNoChao(x + lado/2, y + lado/2, .18);
      this.cameras.main.shake(180, .008); som('explosao');
      this.atingirHerois(q => vermelho(q.x, q.y), X.dano, e);
      golpes--;
      if (golpes <= 0) { this.time.delayedCall(250, () => { if (tp.gXadrez) tp.gXadrez.clear(); L.parado = false; L.acao = null; L.t = 1.2; }); return; }
      par = 1 - par;
      this.time.delayedCall(180, () => { if (tp.gXadrez) desenhar(.3); som('aviso'); });
      this.time.delayedCall(1000, golpe);
    };
    this.time.delayedCall(1000, golpe);
  },

  // raio das mãos para a frente e para trás, em forma de ampulheta (dois triângulos com a ponta no Linus)
  ampulhetaLinus(e){
    const L = e.L, A = LINUS.ampulheta, tp = this.tp;
    L.acao = 'ampulheta'; L.parado = true;
    const al = this.aliadosDePe(), alvo = al.length && Math.random() < .3 ? al[Math.floor(Math.random()*al.length)] : this.p;   // às vezes mira no Gordão ou no Erik
    const a = Math.atan2(alvo.y - e.y, alvo.x - e.x), ox = e.x, oy = e.y - 16;
    const tri = s => { const ca = Math.cos(a)*s, sa = Math.sin(a)*s, px2 = -Math.sin(a), py2 = Math.cos(a);
      return [{ x: ox, y: oy }, { x: ox + ca*A.comp + px2*A.larg/2, y: oy + sa*A.comp + py2*A.larg/2 }, { x: ox + ca*A.comp - px2*A.larg/2, y: oy + sa*A.comp - py2*A.larg/2 }]; };
    const t1 = tri(1), t2 = tri(-1);
    const g = this.add.graphics().setDepth(90003); tp.objs.push(g);
    g.fillStyle(0xfff04a, .22).fillTriangle(t1[0].x, t1[0].y, t1[1].x, t1[1].y, t1[2].x, t1[2].y).fillTriangle(t2[0].x, t2[0].y, t2[1].x, t2[1].y, t2[2].x, t2[2].y);
    som('concentrar');
    const dentro = (q, t) => Phaser.Geom.Triangle.Contains(new Phaser.Geom.Triangle(t[0].x, t[0].y, t[1].x, t[1].y, t[2].x, t[2].y), q.x, q.y - 10);
    this.time.delayedCall((L.fase2 ? .6 : A.aviso)*1000, () => {
      if (!this.tp || this.tp.fimLinus) { g.destroy(); return; }
      g.clear().fillStyle(0xfffbd0, .85).fillTriangle(t1[0].x, t1[0].y, t1[1].x, t1[1].y, t1[2].x, t1[2].y).fillTriangle(t2[0].x, t2[0].y, t2[1].x, t2[1].y, t2[2].x, t2[2].y);
      g.setBlendMode(Phaser.BlendModes.ADD); som('explosao'); this.cameras.main.shake(200, .01);
      this.atingirHerois(q => dentro(q, t1) || dentro(q, t2), A.dano, e);
      this.tweens.add({ targets: g, alpha: 0, duration: 350, onComplete: () => g.destroy() });
      L.parado = false; L.acao = null; L.t = 1;
    });
  },

  // raio caindo do céu num ponto (só visual)
  raioNoChao(x, y, dur){
    const g = this.add.graphics().setDepth(90004).setBlendMode(Phaser.BlendModes.ADD);
    const pts = [{ x: x + (Math.random() - .5)*20, y: y - 260 }]; for (let k = 1; k <= 6; k++) pts.push({ x: x + (Math.random() - .5)*26, y: y - 260 + k*260/6 });
    g.lineStyle(5, 0xfff04a, .9); g.strokePoints(pts); g.lineStyle(2, 0xffffff, 1); g.strokePoints(pts);
    g.fillStyle(0xfffbd0, .6).fillEllipse(x, y, 34, 12);
    this.tweens.add({ targets: g, alpha: 0, duration: dur*1000 + 150, onComplete: () => g.destroy() });
  },

  // Dano em área: cada herói vivo para quem `dentro(p)` é verdade leva o golpe.
  atingirHerois(dentro, dano, de){
    const lista = this.jogadores ? this.heroisVivos() : (this.p.morto ? [] : [0]);
    for (const i of lista) this.comJogadorSeguro(i, () => { const q = this.p; if (!q.morto && dentro(q)) this.tomarDano(Math.round(dano*((de && de.multGrupo) || 1)), de); });
    this.danoAliadosPorto(dentro, dano, de);   // o Gordão e o Erik também
  },

  // Com 5% de vida: "ABRIR BARREIRA". A vida volta a 40%, o raio mestre no Yone, a reflexão do Xeno e a superball do Gatovei.
  cenaBarreira(e){
    const tp = this.tp, L = e.L; if (L.fase2 || tp.barreira) return; tp.barreira = true;
    L.parado = true; L.acao = null; if (tp.gXadrez) tp.gXadrez.clear();
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.stopFollow(); cam.pan(e.x, e.y - 20, 600); await c.espera(650);
      e.boneco.posar('ri');
      await c.fala('Linus', 'Hahaha... vocês são mais fortes do que eu esperava. Vou ter que apelar.');
      e.boneco.posar('ergue');
      await c.fala('Linus', 'ABRIR BARREIRA!');
      cam.flash(500, 20, 0, 40); cam.shake(800, .02); som('barreira');
      cam.fadeOut(500, 10, 0, 20); await c.espera(550);
      this.irParaBarreira(e);
      e.vida = Math.round(e.max*LINUS.voltaBarreira); L.fase2 = true;
      $('chefe').classList.add('furia');
      cam.centerOn(e.x, e.y); cam.fadeIn(700, 10, 0, 20);
      await c.espera(800);
      await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'Que lugar é esse?! O cais sumiu... é tudo nuvem preta e tempestade!');
      await c.fala('Linus', 'Se vocês não sabem, toda barreira tem um acerto garantido. Ou seja: vocês não podem desviar do meu ataque mais forte.');
      // o raio mestre mira no Yone
      const [mx, my] = [e.x - 200, e.y + 20];
      const Y = this.ator('yone', mx, my), X = this.ator('xeno', mx - 120, my - 40), G = this.ator('gatovei', mx - 110, my + 70);
      if (!Y.real) Y.s.porChifre(!!this.t2.chifre);
      const yx = Y.s.c.x, yy = Y.s.c.y;
      const bola = this.add.image(yx, yy - 130, 'luz').setTint(0xfff04a).setBlendMode(Phaser.BlendModes.ADD).setScale(.2).setDepth(90020);
      const nucleo = this.add.image(yx, yy - 130, 'bolaSenkai').setTint(0xffffff).setBlendMode(Phaser.BlendModes.ADD).setScale(.6).setDepth(90021);
      this.tweens.add({ targets: bola, scale: 1.6, duration: 1200 }); this.tweens.add({ targets: nucleo, scale: 1.4, duration: 1200 });
      cam.pan(yx, yy - 60, 600);
      e.boneco.posar('aponta');
      await c.fala('Linus', 'RAIO MESTRE!');
      // o Xeno empurra o Yone e fica no lugar dele
      await c.fala(NOME('xeno'), 'YONEEE!');
      await this.andarAte(X.s, X.o, yx - 10, yy, 420);
      Y.o.x = yx + 46; Y.o.y = yy + 20; Y.s.c.setPosition(Y.o.x, Y.o.y); Y.s.c.setAngle(70); som('soco');
      this.tweens.add({ targets: Y.s.c, angle: 0, duration: 500, delay: 300 });
      await c.espera(250);
      // o raio cai... e para na mão dele
      this.raioNoChao(yx - 10, yy, .6); cam.flash(300, 255, 255, 200); som('explosao'); cam.shake(500, .03);
      bola.setPosition(yx + 4, yy - 34).setScale(.7); nucleo.setPosition(yx + 4, yy - 34).setScale(.6);
      await c.espera(600);
      await c.fala(this.falaDePorto(['lucas', 'kaiser']), '...O raio parou na MÃO dele?!');
      // ele aponta o braço e devolve
      X.s.atualizar(0, { anda: false, ang: Math.atan2(e.y - yy, e.x - yx), golpe: -1, energizado: true });
      await c.espera(400);
      const raio = this.add.graphics().setDepth(90022).setBlendMode(Phaser.BlendModes.ADD);
      raio.lineStyle(10, 0xfff04a, .9).lineBetween(yx + 4, yy - 34, e.x, e.y - 20); raio.lineStyle(4, 0xffffff, 1).lineBetween(yx + 4, yy - 34, e.x, e.y - 20);
      bola.destroy(); nucleo.destroy(); som('explosao'); cam.shake(500, .03); cam.flash(200, 255, 255, 200);
      this.particulas.setParticleTint(0xfff04a); this.particulas.explode(40, e.x, e.y - 20);
      e.vida -= Math.round(e.max*LINUS.reflexao); e.flash = .3; e.boneco.posar('dor'); this.texto(e.x, e.y - 60, 'REFLETIDO!', '#8fd0ff');
      this.tweens.add({ targets: raio, alpha: 0, duration: 500, onComplete: () => raio.destroy() });
      cam.pan(e.x - 80, e.y, 400); await c.espera(600);
      await c.fala(NOME('xeno'), '...O que foi que eu acabei de fazer?');
      await c.fala(NOME('xeno'), '(O Xeno olha para a própria mão. Ele aprendeu uma técnica nova: a reflexão.)');
      this.aprenderReflexao();
      // o Gatovei: a superball nunca foi um item
      await c.fala(NOME('gatovei'), '(O Gatovei fecha os olhos e levanta o braço, como se segurasse a superball...)');
      const gx = G.s.c.x, gy = G.s.c.y;
      const bE = this.add.image(gx + 10, gy - 30, 'bolaSenkai').setTint(0xff5a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setDepth(90022);
      som('concentrar'); await c.espera(500);
      await c.fala(NOME('gatovei'), '...Ela sempre veio de dentro de mim.');
      som('lancar');
      await new Promise(ok => this.tweens.add({ targets: bE, x: e.x + 8, y: e.y - 24, duration: 420, onComplete: ok }));
      bE.destroy(); som('acerto'); this.particulas.setParticleTint(0xff5a3a); this.particulas.explode(24, e.x, e.y - 24);
      e.vida -= Math.round(e.max*LINUS.superball); e.flash = .3; this.texto(e.x, e.y - 60, 'No braço!', '#ff8f6a');
      await c.fala('Linus', 'Argh! Meu braço... quer dizer, o braço DELA!');
      this.aprenderBolaEnergia();
      e.boneco.posar(null);
      this.soltarAtor(Y); this.soltarAtor(X); this.soltarAtor(G);
      cam.pan(this.p.x, this.p.y, 400); await c.espera(420);
      cam.startFollow(this.boneco.c, true, .12, .12);
    }).then(() => { L.parado = false; L.t = 1.2; if (this.tp) this.faixa('A luta continua! Dentro da barreira, o Linus ataca mais rápido.', 4000); });
  },

  aprenderReflexao(){
    const q = this.quemE('xeno');
    const dar = () => { if (!this.tecnica) { this.tecnica = true; this.conquistar('tecnica'); } };
    if (q && this.jogadores) this.comJogador(q.idx, dar); else if (q) dar();
    this.t2.reflexao = true;
    this.faixa(`${NOME('xeno')} desbloqueou a técnica Reflexão (tecla de técnica): o próximo ataque que ele receber volta em dobro.`, 6000);
  },
  aprenderBolaEnergia(){
    this.t2.bolaEnergia = true;
    this.faixa(`${NOME('gatovei')} aprendeu a superball de energia: Senkai e logo depois o ataque lançam uma bola de energia (${BOLA_ENERGIA.custo} sk), com ou sem a bola na mão.`, 7000);
  },

  // A barreira: todo mundo vai para a área da tempestade (fora do porto), um lugar feito de nuvens negras.
  irParaBarreira(e){
    const tp = this.tp; tp.naBarreira = true;
    const B = BARREIRA, [cx, cy] = px((B.x0 + B.x1)/2, (B.y0 + B.y1)/2);
    this.area = 'barreira'; this.ajustarCamera(); this.desenharNoite();
    for (const b of this.projPorto) b.spr.destroy(); this.projPorto = [];
    if (e.L.tele) { this.tweens.killTweensOf(e.L.tele.anel); e.L.tele.aviso.destroy(); e.L.tele.anel.destroy(); e.L.tele = null; if (e.boneco) e.boneco.c.setAlpha(1); }
    e.x = cx + 180; e.y = cy; e.kx = e.ky = 0;
    this.grupoEm(cx - 180, cy, 60);
    this.chamarGordao(cx - 230, cy + 60);
    this.abrirDominio();
  },
  // e volta para o cais no fim da luta
  voltarDaBarreira(){
    const tp = this.tp; tp.naBarreira = false;
    if (tp.dominio) { tp.dominio.forEach(o => o.destroy ? o.destroy() : o.remove && o.remove()); tp.dominio = null; }
    this.area = 'porto'; this.ajustarCamera(); this.desenharNoite();
  },

  abrirDominio(){
    const tp = this.tp; if (tp.dominio) return;
    const A = this.arenaPorto(), [x0, y0] = px(A.x0, A.y0), [x1, y1] = px(A.x1 + 1, A.y1 + 1), W = x1 - x0, H = y1 - y0;
    const L = tp.dominio = [];
    L.push(this.add.rectangle(x0 + W/2, y0 + H/2, W + 1400, H + 1000, 0x0c0616, .3).setDepth(-89500));
    // chuva caindo em toda a área
    L.push(this.add.particles(0, 0, 'faisca', { x: { min: x0 - 200, max: x1 + 200 }, y: y0 - 300, lifespan: 900, speedY: { min: 700, max: 900 }, speedX: -120, scaleX: .25, scaleY: 1.6, alpha: { start: .5, end: .2 }, tint: 0x8aa0c8, frequency: 8, quantity: 3 }).setDepth(89400));
    for (let k = 0; k < 46; k++) {
      const borda = k < 30, a = k/30*Math.PI*2;
      const x = borda ? x0 + W/2 + Math.cos(a)*(W/2 + 40) : x0 + Math.random()*W, y = borda ? y0 + H/2 + Math.sin(a)*(H/2 + 40) : y0 + Math.random()*H;
      const n = this.add.image(x, y, 'nuvemNegraT2').setScale(borda ? 3 + Math.random()*2 : 1.5 + Math.random()).setAlpha(borda ? .95 : .5).setDepth(borda ? 89500 : -89490);
      this.tweens.add({ targets: n, x: x + (Math.random() - .5)*60, y: y + (Math.random() - .5)*30, duration: 3000 + Math.random()*3000, yoyo: true, repeat: -1 });
      L.push(n);
    }
    L.push(this.time.addEvent({ delay: 1600, loop: true, callback: () => { if (Math.random() < .7) { this.raioNoChao(x0 + Math.random()*W, y0 + Math.random()*H, .2); if (Math.random() < .4) this.cameras.main.flash(80, 60, 50, 90); som('explosao'); } } }));
    this.musicaForcada = 'tempestade';
  },

  // Depois da barreira: o último herói de pé não cai (o Linus para). Chamado por fimDeJogo (src/sistemas/jogador.js).
  ultimoDePePorto(){
    const tp = this.tp; if (!tp || !tp.linus || !tp.linus.L.fase2 || tp.fimLinus) return false;
    const p = this.p; p.vida = 1; p.morto = false; p.invul = 3;
    this.fimLinus(true);
    return true;
  },

  // O fim do Linus: ele entende, sai do corpo da criança e se desfaz.
  fimLinus(porQueda){
    const tp = this.tp, e = tp.linus; if (tp.fimLinus) return; tp.fimLinus = true;
    if (e.L.tele) { this.tweens.killTweensOf(e.L.tele.anel); e.L.tele.aviso.destroy(); e.L.tele.anel.destroy(); e.L.tele = null; if (e.boneco) e.boneco.c.setAlpha(1); }
    e.L.parado = true; if (tp.gXadrez) tp.gXadrez.clear();
    $('chefe').classList.remove('on', 'furia'); this.chefeHud = null;
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.stopFollow(); cam.pan(e.x, e.y - 20, 700); await c.espera(750);
      if (porQueda) await c.fala(this.h.nome, '(Com a última força, ainda de pé... entre o Linus e os amigos caídos.)');
      await c.fala('Linus', '...Agora eu entendo.');
      await c.fala('Linus', 'Vocês têm uma alma boa. A ponto de tentar se sacrificar pelos companheiros.');
      // o espírito sai do corpo da criança e se desfaz no ar
      const luz = this.add.sprite(e.x, e.y - 24, 'linusEspirito', 0).setBlendMode(Phaser.BlendModes.ADD).setScale(.5).setDepth(90010).play('linusEspirito_voa');
      e.aura.stop(); e.brilho.setVisible(false);
      som('magia'); this.tweens.add({ targets: luz, y: e.y - 140, scale: 1.1, duration: 1200 });
      e.boneco.posar('cansado'); e.boneco.c.setAngle(90); await c.espera(1200);
      this.particulas.setParticleTint(0xfff04a); for (let k = 0; k < 3; k++) this.time.delayedCall(k*200, () => { if (luz.active) this.particulas.explode(24, luz.x + (Math.random() - .5)*40, luz.y); });
      this.tweens.add({ targets: luz, alpha: 0, scale: 2.4, duration: 900, onComplete: () => luz.destroy() });
      await c.espera(1000);
      // a criança fica (desacordada) e o Linus sai da luta
      const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
      e.aura.destroy(); e.brilho.destroy(); e.s.destroy(); e.sb.destroy();
      { const x = e.boneco.c.x, y = e.boneco.c.y; e.boneco.destruir(); tp.crianca = this.criancaDeitada(x, y); }   // (volta a ser só uma criança, desacordada)
      e.boneco = null; tp.linus = null;
      // a barreira se desfaz: todos voltam para o cais (a criança fica deitada perto do grupo)
      cam.flash(400, 255, 255, 255); cam.fadeOut(400, 255, 255, 255); await c.espera(420);
      tp.crianca.destruir();
      this.voltarDaBarreira();
      const [qx, qy] = px(C.x0 + 10, PORTO.prancha.y);
      this.grupoEm(qx, qy, 70); this.chamarGordao(qx - 60, qy + 50);
      tp.crianca = this.criancaDeitada(qx + 70, qy + 10);
      cam.centerOn(qx + 30, qy); cam.fadeIn(600, 255, 255, 255);
      this.musicaForcada = null;
      await c.espera(500);
      // quem caiu volta, mas com ferimentos graves; todos sobem 5 níveis (até o máximo da área)
      const feridos = this.levantarCaidosPorto();
      this.t2.porto.feridos = feridos;
      this.subirNiveisPorto(5);
      await c.fala(this.falaDePorto(['gatovei', 'lucas']), 'Ele... se foi?');
      await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Se foi. E a criança tá respirando.');
      if (feridos.length) await c.fala(this.falaDePorto(['xeno', 'kaiser']), `${feridos.map(NOME).join(', ')} ${feridos.length > 1 ? 'estão' : 'está'} muito machucado${feridos.length > 1 ? 's' : ''}. A gente precisa de um médico, agora.`);
      else await c.fala(this.falaDePorto(['xeno', 'kaiser']), 'Todo mundo tá um caco. A gente precisa de um médico.');
      await c.fala('Gordão', 'A cidade é logo ali, depois daquele portão de pedra. Eu levo a criança.');
      cam.fadeOut(700, 0, 0, 0); await c.espera(750);
    }).then(() => { this.salvarPorto('medico'); this.iniciarMedico(false); });
  },

  levantarCaidosPorto(){
    const feridos = [];
    for (const t of [...(this.tumulos || [])]) { if (t.spr) t.spr.destroy(); }
    if (this.tumulos) this.tumulos.length = 0;
    const lista = this.jogadores ? this.jogadores.map((_, i) => ({ i, d: this.dadosJogador(i) })) : [{ i: 0, d: this }];
    for (const { d } of lista) {
      const p = d.p;
      if (p.morto) { p.morto = false; p.vida = Math.max(1, Math.round(d.h.vida*.3)); p.ferida = true; p.energizado = false; d.boneco.c.setVisible(true).setAngle(0).setAlpha(1); feridos.push(d.heroiId); }
    }
    return feridos;
  },

  subirNiveisPorto(n){
    const subir = () => { for (let k = 0; k < n && this.nivel < this.nivelMax(); k++) { this.xp = 0; this.subirNivel(); } };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, subir)); else subir();
    this.faixa(`Todos subiram de nível! (até o nível ${this.nivelMax()}, o máximo daqui)`, 5000);
  },

  // ---------- o médico na entrada de Kaisen ----------
  iniciarMedico(recomeco){
    if (this.devFeito) return;
    const tp = this.montarPorto('medico');
    tp.fase = 'medico';
    // quem estava ferido continua ferido (só o médico trata)
    const feridos = this.t2.porto.feridos || [];
    for (const id of feridos) { const q = this.quemE(id); if (q) q.p.ferida = true; }
    const [x, y] = px(PORTO.terra - 1, PORTO.entrada.y);
    this.grupoEm(x, y, 50); this.esconderGrupo(false); this.chamarGordao(x + 30, y + 46);
    const [mx, my] = px(PORTO.medico.x, PORTO.medico.y);
    tp.medico = this.figurante('medico', mx, my); tp.medico.atualizar(0, { anda: false, ang: 0, golpe: -1 });
    this.interativos.push({ doPorto: true, tipo: 'medicoPorto', x: mx, y: my, raio: 64,
      ativo: () => this.ehPorto() && this.tp.fase === 'medico', rotulo: 'falar com o médico', acao: () => this.cenaMedico() });
    const cam = this.cameras.main; cam.startFollow(this.boneco.c, true, .12, .12); cam.fadeIn(600, 0, 0, 0);
    $('missao').textContent = 'Procure um médico na entrada da cidade';
    this.faixa(recomeco ? 'Procure o médico na entrada de Kaisen.' : 'Procurem um médico. Dizem que tem um logo na entrada de Kaisen.', 5000);
    this.estado = 'jogando';
  },

  cenaMedico(){
    const tp = this.tp; if (tp.fase !== 'medico') return; tp.fase = 'tratando';
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, h: this.h, heroiId: this.heroiId }];
    const feridos = lista.filter(d => d.p.ferida && !d.p.morto);
    const preco = PRECO_MEDICO.base + PRECO_MEDICO.porFerido*feridos.length, paga = this.ouro >= preco;
    this.rodarCena(async c => {
      await c.fala('Médico', 'Pelos céus, o que aconteceu com vocês? Parece que foram atropelados por uma montanha!');
      await c.fala(this.falaDePorto(['lucas', 'gatovei']), 'Quase isso. Um golem, um navio, um espírito elétrico...');
      await c.fala('Médico', `Bom, eu cobro pelo tratamento. Pra todo mundo, fica ${preco} moedas.`);
      if (paga) {
        this.ouro -= preco; this.desenharItens(); som('compra');
        await c.fala(this.h.nome, `(Você paga ${preco} moedas.)`);
        await c.fala('Médico', 'Obrigado. Agora sentem aí que eu cuido de vocês.');
      } else {
        await c.fala(this.h.nome, '(Você procura nos bolsos... não tem moedas suficientes.)');
        await c.fala('Médico', '...Não têm? Ah, deixa. Ninguém sai da minha porta machucado desse jeito. Vou cuidar de vocês de graça.');
      }
      await c.fala('Médico', '(O médico limpa as feridas, coloca os ossos no lugar e enfaixa todo mundo.)');
      for (const d of lista) { d.p.ferida = false; d.p.testouFerida = false; if (!d.p.morto) d.p.vida = d.h.vida; }
      this.t2.porto.feridos = [];
      som('cura');
      await c.fala('Médico', 'E esse pulso aí, garoto? Tava quebrado. Agora tá novo. E a menininha só precisa descansar.');
      await c.fala(this.falaDePorto(['kaiser', 'xeno']), 'Obrigado, doutor.');
      await c.fala('Médico', 'Bem-vindos a Kaisen. Descansem. Vocês merecem.');
    }).then(() => {
      this.t2.etapa = 'fimPorto'; $('missao').textContent = '';
      if (this.modoDev && this.devFasePorto) { this.devConcluido(); return; }
      this.salvar('vila');
      this.time.delayedCall(600, () => this.mostrarFimT2());
    });
  },

  // ---------- setas verdes ----------
  alvosPorto(){
    const tp = this.tp; if (!tp || this.area !== 'porto') return [];
    if (tp.fase === 'guarda') { const [x, y] = px(PORTO.guarita.x, PORTO.guarita.y + 1); return [{ x, y }]; }
    if (tp.fase === 'esperar') { const [x, y] = px(C.x0 + 8, PORTO.prancha.y); return [{ x, y }]; }
    if (tp.fase === 'golem' && tp.golem && tp.golem.carapaca) {
      if (!tp.corda || tp.corda.volta) { const [x, y] = px(PORTO.cabeco.x, PORTO.cabeco.y); return [{ x, y }]; }
      return [{ x: tp.golem.x, y: tp.golem.y }];
    }
    if (tp.fase === 'medico') { const [x, y] = px(PORTO.medico.x, PORTO.medico.y); return [{ x, y }]; }
    return [];
  },

  // ---------- a cada quadro ----------
  // (sempre, também nas cenas: os bonecos acompanham os monstros, o Gordão, a corda e os heróis escondidos)
  visualPorto(dt){
    const tp = this.tp; if (!tp) return;
    for (const e of this.inimigos) if (e.zona === 'porto' && e.boneco) {
      e.boneco.c.setPosition(e.x, e.y).setDepth(e.y);
      e.boneco.atualizar(dt, { anda: Math.hypot(...(e.vMov || [0, 0])) > 5, vel: e.M.vel, ang: e.ang ?? Math.PI, golpe: e.golpeT > 0 ? 1 - e.golpeT/.2 : -1, arma: e.arma });
      if (e.flash > 0) e.boneco.corpo.setTintFill(0xffffff); else if (e.fase !== 'preparando') e.boneco.corpo.clearTint();
      if (e.tipo === 'linus' && e.L && !e.L.poseCena && this.estado === 'jogando') { const k = { xadrez: 'ergue', ampulheta: 'carrega', raios: 'aponta' }[e.L.acao] || null; if (e.boneco.pose !== 'aparece' && e.boneco.pose !== 'some' && e.boneco.pose !== k) e.boneco.posar(k); }
      if (e.aura) { e.aura.setPosition(e.x, e.y - 22); e.brilho.setPosition(e.x, e.y - 20).setDepth(e.y - 2); }
    }
    for (const i of tp.ocultos) { const d = this.dadosJogador(i); if (d) d.boneco.c.setVisible(false); }
    for (const A of this.aliadosPorto()) A.b.c.setPosition(A.x, A.y).setDepth(A.y);
    // a corda: do cabeço, pelo caminho de quem segura, até a mão dele
    const k = tp.corda;
    if (k) {
      const g = tp.gCorda || (tp.gCorda = this.add.graphics().setDepth(90001)); g.clear();
      const d = this.dadosJogador(k.idx), p = d && d.p;
      const pts = [...k.pts]; if (p && !k.volta) pts.push({ x: p.x, y: p.y - 10 }); else if (k.volta) pts.push(pts[0]);
      g.lineStyle(4, 0x6a4a24, 1).strokePoints(pts); g.lineStyle(2, 0xd8b070, 1).strokePoints(pts);
    } else if (tp.gCorda) tp.gCorda.clear();
  },

  // Nas lutas do porto (cais, golem, Linus) ninguém sai da arena: quem estiver fora quando a luta começa vai para dentro.
  lutaNoPorto(){
    const tp = this.tp; if (!tp) return false;
    return (tp.fase === 'cais' && tp.onda > 0) || tp.fase === 'golem' || (tp.fase === 'linus' && !!tp.linus && !tp.fimLinus);
  },
  prenderNaArena(teleporta){
    const A = this.arenaPorto(), x0 = (A.x0 + .7)*T, x1 = (A.x1 + .3)*T, y0 = (A.y0 + 1)*T, y1 = (A.y1 + .4)*T;
    const [cx, cy] = [(x0 + x1)/2, (y0 + y1)/2];
    const dentro = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const levar = (o, x, y) => {   // fora demais (ou a luta começou): vai para dentro, perto do meio
      this.particulas.setParticleTint(0xffffff); this.particulas.explode(10, x, y - 20);
      o.x = cx - 120 + Math.random()*120; o.y = cy - 80 + Math.random()*160;
      this.particulas.explode(10, o.x, o.y - 20);
    };
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, boneco: this.boneco }];
    let bateu = false;
    for (const d of lista) {
      const p = d.p; if (!p || dentro(p.x, p.y)) continue;
      const longe = Math.max(x0 - p.x, p.x - x1, y0 - p.y, p.y - y1) > 2*T;
      if (teleporta || longe) levar(p, p.x, p.y);
      else { p.x = Math.min(x1, Math.max(x0, p.x)); p.y = Math.min(y1, Math.max(y0, p.y)); if (!d.bot && !(this.ehBot && this.jogadores && this.jogadores.indexOf(d) > -1 && d.bot)) bateu = true; }
      if (d.boneco) d.boneco.c.setPosition(p.x, p.y);
    }
    for (const G of this.aliadosPorto()) if (!dentro(G.x, G.y)) { if (teleporta) levar(G, G.x, G.y); else { G.x = Math.min(x1, Math.max(x0, G.x)); G.y = Math.min(y1, Math.max(y0, G.y)); } }
    if (bateu && !(this.agora - (this.tAvisoArena ?? -9) < 4)) { this.tAvisoArena = this.agora; this.texto(this.p.x, this.p.y - 70, 'Não dá pra fugir no meio da briga!', '#ffd0a0'); }
  },

  // (só jogando)
  atualizarPorto(dt){
    this.atualizarBolasEnergia(dt);   // (a superball de energia do Gatovei vale no jogo todo)
    if (!this.ehPorto()) return;
    const tp = this.tp;
    if (this.lutaNoPorto()) this.prenderNaArena(false);
    this.atualizarGordao(dt);
    this.atualizarProjPorto(dt);
    if (tp.fase === 'cais') {
      const vivos = this.inimigos.filter(e => e.tipo === 'contrabandista' && !e.caido).length;
      if (tp.onda < ONDAS.length && vivos <= 2) this.ondaContrabandistas();
      else if (tp.onda >= ONDAS.length && vivos === 0) this.cenaFimCais();
    } else if (tp.fase === 'esperar') {
      tp.tEspera -= dt;
      const noCais = this.humanos().some(i => this.dadosJogador(i).p.x > (C.x0 + 1)*T);
      if (noCais || tp.tEspera <= 0) this.cenaGolemSurge();
    } else if (tp.fase === 'golem') this.atualizarCorda(dt);
  },

  // O Gordão luta junto: segue o grupo e soca o inimigo mais perto.
  atualizarGordao(dt){
    for (const A of this.aliadosPorto()) this.atualizarAliado(A, dt);
    // a barrinha de vida dos aliados (só nas lutas, quando já levaram golpe)
    const g = this.tp.gVidaAliados; if (!g) return; g.clear();
    if (!this.lutaNoPorto()) return;
    for (const A of this.aliadosPorto()) {
      if (!A.b.c.visible || A.vida >= A.max) continue;
      const x = A.x - 20, y = A.y - 68;
      g.fillStyle(0x000000, .6).fillRect(x - 1, y - 1, 42, 6);
      g.fillStyle(A.caido ? 0x777777 : 0x6be36b, 1).fillRect(x, y, 40*(A.vida/A.max), 4);
    }
  },

  // O golpe de um aliado (soco do Gordão ou flecha do Erik): respeita a carapaça e quem cuida da própria vida baixa.
  golpeAliado(alvo, dano){
    if (!this.inimigos.includes(alvo) || alvo.caido || alvo.morto) return;
    if (alvo.imune) { this.texto(alvo.x, alvo.y - alvo.r*2 - 8, alvo.imune, '#c9d4d8'); return; }
    alvo.vida -= dano; alvo.flash = .12; this.texto(alvo.x, alvo.y - alvo.r*2 - 8, String(dano), '#ffd0a0'); som('acerto');
    if (alvo.aoFerir && alvo.aoFerir(alvo, dano)) return;
    if (alvo.vida <= 0) this.matar(alvo);
  },

  atualizarAliado(G, dt){
    if (G.flash > 0) { G.flash -= dt; G.b.corpo.setTint(0xff6060); if (G.flash <= 0) G.b.corpo.clearTint(); }
    if (G.caido > 0) {   // no chão
      G.caido -= dt; G.b.c.setPosition(G.x, G.y).setDepth(G.y);
      if (G.caido <= 0) { G.caido = 0; G.vida = Math.round(G.max*.5); G.b.c.setAngle(0); this.texto(G.x, G.y - 70, `${G.nome} levantou!`, '#a8ffb0'); }
      return;
    }
    const lider = this.humanos().map(i => this.dadosJogador(i).p).find(q => !q.morto) || this.dadosJogador(0).p;
    const alvo = this.inimigos.filter(e => e.zona === 'porto' && !e.caido && !e.morto && e.s.visible && Math.hypot(e.x - G.x, e.y - G.y) < 300).sort((a, b) => Math.hypot(a.x - G.x, a.y - G.y) - Math.hypot(b.x - G.x, b.y - G.y))[0];
    let anda = false, ang = G.ang;
    const ir = (x, y) => { const [ux, uy] = this.rumo(G, x, y, dt); G.x += ux*GORDAO.vel*dt; G.y += uy*GORDAO.vel*dt; anda = true; ang = Math.atan2(uy, ux); };
    G.tSoco -= dt; G.golpeT = Math.max(0, (G.golpeT || 0) - dt);
    if (alvo) {
      const d = Math.hypot(alvo.x - G.x, alvo.y - G.y);
      ang = Math.atan2(alvo.y - G.y, alvo.x - G.x);
      if (G.arco) {   // o Erik atira de longe (e chega mais perto se o alvo estiver longe demais)
        if (d > ERIK.alcance*.8) ir(alvo.x, alvo.y);
        else if (G.tSoco <= 0) {
          G.tSoco = ERIK.intervalo; const a = Math.atan2(alvo.y - G.y, alvo.x - G.x);
          const fl = this.add.image(G.x, G.y - 20, 'flechaHeroi').setRotation(a).setDepth(90001); som('flecha'); this.tp.objs.push(fl);
          this.tweens.add({ targets: fl, x: alvo.x, y: alvo.y - 20, duration: d/.6, onComplete: () => { fl.destroy(); this.golpeAliado(alvo, ERIK.dano); } });
        }
      } else if (d > GORDAO.alcance + alvo.r - 8) ir(alvo.x, alvo.y);
      else if (G.tSoco <= 0) { G.tSoco = GORDAO.intervalo; G.golpeT = .2; som('soco'); this.golpeAliado(alvo, GORDAO.dano); }
    } else if (Math.hypot(lider.x - G.x, lider.y - G.y) > (G.arco ? 90 : 110)) ir(lider.x + (G.arco ? 30 : 0), lider.y);
    if (Math.hypot(lider.x - G.x, lider.y - G.y) > 900) { G.x = lider.x - 60; G.y = lider.y + 30; }
    G.ang = ang; G.b.atualizar(dt, { anda, vel: GORDAO.vel, ang, golpe: G.golpeT > 0 ? 1 - G.golpeT/.2 : -1 });
  },

  // raios pequenos do Linus voando
  atualizarProjPorto(dt){
    const L = this.projPorto;
    for (let k = L.length - 1; k >= 0; k--) {
      const b = L[k]; b.x += b.vx*dt; b.y += b.vy*dt; b.vida -= dt; b.spr.setPosition(b.x, b.y).setDepth(b.y + 30);
      let acabou = b.vida <= 0 || this.bloqueado(b.x, b.y + 22, 2) && this.tile(b.x, b.y + 22) !== 0;
      if (!acabou) for (const i of (this.jogadores ? this.heroisVivos() : [0])) {
        const q = this.dadosJogador(i).p; if (q.morto || Math.hypot(q.x - b.x, q.y - 14 - b.y) > 18) continue;
        this.comJogadorSeguro(i, () => this.tomarDano(Math.round(b.dano*((b.de && b.de.multGrupo) || 1)), b.de)); acabou = true; break;
      }
      if (!acabou) for (const A of this.aliadosDePe()) if (Math.hypot(A.x - b.x, A.y - 14 - b.y) < 20) { this.danoAliadosPorto(q => q === A, b.dano, b.de); acabou = true; break; }
      if (acabou) { this.particulas.setParticleTint(0xfff04a); this.particulas.explode(8, b.x, b.y); b.spr.destroy(); L.splice(k, 1); }
    }
  },

  // ---------- a superball de energia do Gatovei ----------
  podeBolaEnergia(){ return this.heroiId === 'gatovei' && !!(this.t2 && this.t2.bolaEnergia) && !this.noBoxe() && !this.p.ferida; },

  lancarBolaEnergia(){
    const p = this.p;
    if (!this.podeUsarComReserva(BOLA_ENERGIA.custo)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return false; }
    if (this.usaMouse()) this.mirar(); else if (!(this.ehBot && this.ehBot()) && !this.modoCelular) this.mirarInimigoProximo();
    this.gastarSenkai(BOLA_ENERGIA.custo); if (this.estado !== 'jogando') return true;
    const a = p.ang, x = p.x + Math.cos(a)*16, y = p.y - 18 + Math.sin(a)*10, cor = this.corSenkai ?? 0xff5a3a;
    const spr = this.add.image(x, y, 'bolaSenkai').setTint(cor).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1).setDepth(90002);
    const rastro = this.add.particles(0, 0, 'faisca', { speed: { min: 5, max: 30 }, lifespan: 300, frequency: 18, scale: { start: .8, end: 0 }, tint: cor }).setDepth(90001); rastro.startFollow(spr);
    this.bolasEnergia.push({ x, y, vx: Math.cos(a)*BOLA_ENERGIA.vel, vy: Math.sin(a)*BOLA_ENERGIA.vel, andou: 0, jog: this.jogAtivo || 0, dano: Math.round(this.danoGolpe(false)*BOLA_ENERGIA.mult) + 2, cor, spr, rastro });
    p.recarga = .4; p.golpe = .18; p.ultimoCombate = this.agora; som('lancar');
    return true;
  },

  atualizarBolasEnergia(dt){
    const L = this.bolasEnergia; if (!L || !L.length) return;
    for (let k = L.length - 1; k >= 0; k--) {
      const b = L[k], passo = BOLA_ENERGIA.vel*dt;
      b.x += b.vx*dt; b.y += b.vy*dt; b.andou += passo; b.spr.setPosition(b.x, b.y);
      let alvo = null;
      for (const e of this.inimigos) { if (!e.s.visible || e.morto || e.caido || e.amigo) continue; if (Math.hypot(e.x - b.x, e.y - 16 - b.y) < e.r + 12) { alvo = e; break; } }
      const parede = this.bloqueado(b.x, b.y + 16, 3) && this.tile(b.x, b.y + 16) !== 0;
      if (alvo) this.comJogadorSeguro(b.jog, () => this.ferirInimigo(alvo, b.dano, String(b.dano), '#ff8f6a', true));
      if (alvo || parede || b.andou > BOLA_ENERGIA.alcance) {
        this.particulas.setParticleTint(b.cor); this.particulas.explode(12, b.x, b.y);
        b.spr.destroy(); b.rastro.destroy(); L.splice(k, 1);
      }
    }
  },
};

