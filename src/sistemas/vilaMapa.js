import Phaser from 'phaser';
import { T, VC } from '../mundo/constantes.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';

// A Vila de Robson: casas, praça calçada, barracas das lojas, lampiões, canteiros e cercas;
// os moradores (que entram em casa à noite) e os enfeites e atrações do festival.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// Casas (em blocos; x, y = meio da parede de baixo, onde fica a porta). A 6 é a estalagem.
const CASA_ROBSON = 2;   // só a porta da casa do Robson dá para bater (src/sistemas/tutorial.js)
export const CASAS = [
  { tex: 'casaA', x: 77, y: 17 },   // 0: Pescador
  { tex: 'casaB', x: 91, y: 17 },   // 1: Armadureira
  { tex: 'casaC', x: 71, y: 21 },   // 2: Robson (a casa verde, a primeira na entrada da vila)
  { tex: 'casaB', x: 72, y: 30 },   // 3
  { tex: 'casaC', x: 78, y: 34 },   // 4: Lavradora e a Criança
  { tex: 'casaA', x: 91, y: 34 },   // 5: Armeiro
  { tex: 'estalagem', x: 99, y: 20, larg: 160, alt: 64 },   // 6: estalagem (Mascate, viajantes e o pessoal do festival)
];
// Barracas das lojas (o vendedor fica atrás do balcão)
const BARRACAS = [
  { tex: 'barraca_mascate', x: 78, y: 30 }, { tex: 'barraca_quitanda', x: 81.5, y: 30 },
  { tex: 'barraca_armas', x: 89.5, y: 31 }, { tex: 'barraca_armaduras', x: 93, y: 30 },
];
const LAMPIOES = [[79, 19.6], [89.2, 19.6], [75.4, 27.4], [94.2, 25.6], [82.4, 32], [87.6, 32], [95, 21.4], [70, 25.5]];
const CAIXOTES = [[76.2, 30.4], [83.6, 30.6], [95, 30.2], [74, 17.4], [94, 34.4]];
const CERCAS = [[68, 22.6], [69, 22.6], [74, 22.6], [69, 31.6], [75, 31.6], [94, 35.4], [95, 35.4]];
// Festival: enfeites e atrações (em blocos)
export const FESTIVAL = {
  bebida: { x: 95, y: 27.4 }, tiro: { x: 98.5, y: 27.4 }, martelo: { x: 101.5, y: 27.6 },
  ringue: { x: 101, y: 32.6, meio: 3.4 },   // centro e meia-largura do ringue de boxe
};

export const sistemaVilaMapa = {
  montarVila(){
    const img = (tex, x, y, oy = 1) => this.add.image(x*T, y*T, tex).setOrigin(.5, oy).setDepth(y*T);
    // praça calçada em volta do poço (embaixo de tudo)
    this.add.image(VC.x*T, VC.y*T + 16, 'praca').setDepth(-99990).setAlpha(.95);
    this.casas = CASAS.map(c => {
      const larg = c.larg || 112, alt = c.alt || 46;
      img(c.tex, c.x, c.y);
      this.obstaculos.push({ ret: true, x1: c.x*T - larg/2 + 6, x2: c.x*T + larg/2 - 6, y1: c.y*T - alt, y2: c.y*T });
      // canteiros de flores dos dois lados da porta
      for (const lado of [-1, 1]) img('canteiro', c.x + lado*(larg/2 - 30)/T, c.y + .5);
      if (CASAS.indexOf(c) === CASA_ROBSON) this.interativos.push({ tipo: 'porta', casa: CASAS.indexOf(c), x: c.x*T, y: c.y*T + 26, raio: 40 });   // bater na porta (src/sistemas/tutorial.js)
      return { x: c.x*T, y: c.y*T, porta: { x: c.x*T, y: c.y*T + 8 } };
    });
    for (const b of BARRACAS) { img(b.tex, b.x, b.y); this.obstaculos.push({ ret: true, x1: b.x*T - 34, x2: b.x*T + 34, y1: b.y*T - 26, y2: b.y*T }); }
    this.luzesVila = LAMPIOES.map(([x, y]) => {
      img('lampiao', x, y); this.obstaculos.push({ x: x*T, y: y*T - 2, r: 5 });
      return this.add.image(x*T, y*T - 42, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc870).setDepth(89950).setScale(.7).setAlpha(0);   // (por cima da camada da noite: src/sistemas/ambiente.js)
    });
    for (const [x, y] of CAIXOTES) { img('caixote', x, y); this.obstaculos.push({ x: x*T, y: y*T - 4, r: 10 }); }
    for (const [x, y] of CERCAS) { img('cerca', x, y); this.obstaculos.push({ ret: true, x1: x*T - 17, x2: x*T + 17, y1: y*T - 6, y2: y*T }); }
  },

  // Lampiões acendem quando escurece.
  acenderLampioes(){
    const a = Math.round(this.escuridao()*10)/10;
    if (a === this._luzVila) return; this._luzVila = a;
    for (const l of this.luzesVila || []) l.setAlpha(a*.85);
  },

  // ---------- moradores ----------
  criarNpc(n){
    const x = n.tx*T + 16, y = n.ty*T + 16;
    const o = { ...n, x, y, cx: x, cy: y, r: 12, alvo: null, tAlvo: Math.random()*2, b: new HeroiSprite(this, n.sprite || n.id, x, y, 0xffffff), ang: Math.PI/2 };
    this.interativos.push({ tipo: 'npc', npc: o, raio: n.fixo ? 70 : 58 });
    return o;
  },

  // Traz um morador para fora de casa na hora (para as cutscenes).
  trazerNpc(n){ if (!n) return; n.dentro = false; n.voltando = false; n.b.c.setVisible(true); },

  // À noite, cada morador anda até a porta da casa dele e entra; de manhã, sai e volta para o lugar dele.
  // Devolve true quando o morador está cuidando disso (e não deve passear nem conversar).
  cuidarCasa(n, dt){
    if (n.id === 'robson' && this.robsonEscondido()) { if (!n.dentro) { n.dentro = true; n.b.c.setVisible(false); } return true; }   // até o herói bater numa porta
    const casa = n.casa !== undefined && this.casas[n.casa];
    // em cutscene, ninguém começa a ir para casa (mas quem já estava voltando para o seu lugar termina o caminho)
    if (!casa || n.semCasa || (this.estado === 'cena' && !n.dentro && !n.voltando) || (this.guia && this.guia.npc === n)) return false;
    const noite = this.escuridao() > .5;
    const andar = (ax, ay, fim) => {
      const dx = ax - n.x, dy = ay - n.y, d = Math.hypot(dx, dy);
      if (d < 5) { fim(); return; }
      const v = Math.min(d, 55*dt); n.x += dx/d*v; n.y += dy/d*v; n.ang = Math.atan2(dy, dx);
      n.b.c.setPosition(n.x, n.y).setDepth(n.y); n.b.atualizar(dt, { anda: true, vel: 55, ang: n.ang, golpe: -1 });
    };
    if (noite) {
      if (n.dentro) return true;
      if (this.conversa && this.conversa.npc === n) return false;   // termina a conversa antes de ir
      n.voltando = false;
      andar(casa.porta.x, casa.porta.y, () => { n.dentro = true; n.b.c.setVisible(false); });
      return true;
    }
    if (n.dentro) { n.dentro = false; n.voltando = true; n.x = casa.porta.x; n.y = casa.porta.y; n.b.c.setVisible(true); }
    // de dia, quem ficou longe do seu lugar (ex.: parou no meio do caminho para casa durante uma cutscene) volta para ele
    else if (!n.voltando && this.estado === 'jogando' && !(this.conversa && this.conversa.npc === n) && Math.hypot(n.x - n.cx, n.y - n.cy) > (n.fixo ? 10 : 110)) n.voltando = true;
    if (n.voltando) { andar(n.cx, n.cy, () => { n.voltando = false; n.x = n.cx; n.y = n.cy; n.alvo = null; n.ang = Math.PI/2; }); return true; }
    return false;
  },

  // ---------- enfeites do festival ----------
  montarFestival(){
    if (this.decorFestival) return;
    const nObst = this.obstaculos.length;   // os obstáculos do festival são marcados para sair quando ele acabar
    const d = this.decorFestival = [], img = (tex, x, y, prof) => { const s = this.add.image(x*T, y*T, tex).setOrigin(.5, 1).setDepth(prof ?? y*T); d.push(s); return s; };
    // bandeirolas por cima da praça e do campo do festival
    for (const [x, y] of [[80, 20.6], [88, 20.6], [80, 27.6], [88, 27.6], [96, 24.6], [101, 24.6]]) img('bandeirolas', x, y, 80000).setAlpha(.95);
    img('placaFestival', 93.4, 25.9);
    const F = FESTIVAL;
    img('mesaBebidas', F.bebida.x, F.bebida.y); this.obstaculos.push({ ret: true, x1: F.bebida.x*T - 34, x2: F.bebida.x*T + 34, y1: F.bebida.y*T - 20, y2: F.bebida.y*T });
    img('alvoTiro', F.tiro.x, F.tiro.y); this.obstaculos.push({ x: F.tiro.x*T, y: F.tiro.y*T - 4, r: 12 });
    img('marteloForca', F.martelo.x, F.martelo.y); this.obstaculos.push({ x: F.martelo.x*T, y: F.martelo.y*T - 6, r: 14 });
    // ringue de boxe: lona, cordas e postes
    const R = F.ringue, cx = R.x*T, cy = R.y*T, m = R.meio*T, g = this.add.graphics().setDepth(-99980); d.push(g);
    g.fillStyle(0xe8e0d0, 1).fillRect(cx - m, cy - m, m*2, m*2);
    g.lineStyle(3, 0xb8ae9c, 1).strokeRect(cx - m + 8, cy - m + 8, m*2 - 16, m*2 - 16);
    g.fillStyle(0xc0392b, .9).fillCircle(cx, cy, 18);
    // cordas de trás e dos lados ficam atrás dos lutadores; a da frente, na frente
    const tras = this.add.graphics().setDepth(cy - m), frente = this.add.graphics().setDepth(cy + m + 2); d.push(tras, frente);
    for (const k of [0, 1]) {
      const o = -14 - k*10, cor = k ? 0xffffff : 0xe03c3c;
      tras.lineStyle(2, cor, 1).lineBetween(cx - m, cy - m + o, cx + m, cy - m + o).lineBetween(cx - m, cy - m + o, cx - m, cy + m + o).lineBetween(cx + m, cy - m + o, cx + m, cy + m + o);
      frente.lineStyle(2, cor, 1).lineBetween(cx - m, cy + m + o, cx + m, cy + m + o);
    }
    for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + px*m, y = cy + py*m;
      (py > 0 ? frente : tras).fillStyle(0x4a4a58, 1).fillRect(x - 3, y - 34, 6, 34);
      this.obstaculos.push({ x, y, r: 6 });
    }
    this.obstaculos.slice(nObst).forEach(o => { o.festival = true; });
  },
};
