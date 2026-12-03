import { chanceAcertoProjetil } from './arco.js';
import Phaser from 'phaser';
import { som } from '../audio/efeitos.js';

// Superball do Gatovei: uma bola vermelha (arma) que é lançada ao atacar e volta como bumerangue.
// Ela derruba árvores e quebra objetos. A técnica "Arremesso preciso" faz os próximos 2 lançamentos
// fazerem curva atrás do inimigo, como as bananas dos macacos.
// A cópia do Gatovei (skinwalker) também lança a bola, contra o herói.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const BOLA = {
  vel: 416, volta: 480, alcance: 270,   // px/s na ida e na volta (20% mais devagar que 520/600); distância máxima antes de voltar
  curva: 2.4*1.8,                       // arremesso preciso: quanto a bola vira por segundo (como a banana forte do macaco)
  alcanceMira: 420,                     // distância para escolher o alvo do arremesso preciso
  multDano: 1.2*.6,                     // dano: 0,72x o golpe com a bola na mão (40% menos que os 1,2x de antes)
  inimiga: { vel: 330, volta: 380, alcance: 300, intervalo: [2.2, 3.2], dano: .8 },
};

export const sistemaSuperball = {
  iniciarSuperball(){ this.bumerangues = []; this.bolaFora = null; },

  // Herói: atacar com a bola na mão lança a bola.
  lancarBola(){
    const p = this.p;
    if (this.bolaFora) return;
    if (this.usaMouse()) this.mirar();
    // arremesso preciso (técnica do Gatovei): a bola sai na direção do inimigo mais perto, para qualquer lado
    const alvoPrec = p.preciso > 0 ? this.alvoPreciso(p.ang, true) : null;
    if (alvoPrec) p.ang = Math.atan2(alvoPrec.y - 14 - (p.y - 16), alvoPrec.x - p.x);
    const a = p.ang, x = p.x + Math.cos(a)*14, y = p.y - 16 + Math.sin(a)*10;
    const b = { x, y, vx: Math.cos(a)*BOLA.vel, vy: Math.sin(a)*BOLA.vel, vel: BOLA.vel, volta: BOLA.volta, alcance: BOLA.alcance, andou: 0, t: 0,
                fase: 'ida', atingidos: new Set(), heroi: true, quem: this.heroiId, jog: this.jogAtivo || 0, dano: Math.round(this.danoGolpe(false)*BOLA.multDano),
                spr: this.add.image(x, y, (this.itemEquipado() || {}).id === 'superballReal' ? 'superballReal' : 'superball').setScale(1.3).setDepth(90001) };
    if (p.preciso > 0) {   // arremesso preciso: escolhe o inimigo mais perto na frente do herói
      b.preciso = true; b.alvo = alvoPrec || this.alvoPreciso(a);
      b.rastro = this.add.particles(0, 0, 'faisca', { speed: { min: 5, max: 25 }, lifespan: 300, frequency: 20, scale: { start: .7, end: 0 }, alpha: { start: .8, end: 0 }, tint: this.corSenkai }).setDepth(90000);
      b.rastro.startFollow(b.spr);
    }
    this.bolaFora = b; this.bumerangues.push(b); som('lancar');
    p.ultimoCombate = this.agora;   // lançar a bola conta como lutar: o Senkai só volta 3,5 s depois (como em qualquer ataque)
  },

  alvoPreciso(a, maisPerto){   // maisPerto: o inimigo mais perto, em qualquer direção
    const p = this.p; let melhor = null, nota = Infinity;
    for (const e of this.inimigos) {
      if (!e.s.visible || e.fase === 'dormindo') continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d > BOLA.alcanceMira) continue;
      const desvio = maisPerto ? 0 : Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - a));
      if (desvio > 1.6) continue;
      const n = d*(1 + desvio);
      if (n < nota) { nota = n; melhor = e; }
    }
    return melhor;
  },

  // Cópia do Gatovei: lança a bola na direção do herói (sem curva).
  lancarBolaSW(e, preciso){
    const p = this.p, I = BOLA.inimiga, a = Math.atan2(p.y - e.y, p.x - e.x), x = e.x + Math.cos(a)*14, y = e.y - 16;
    this.bumerangues.push({ x, y, vx: Math.cos(a)*I.vel, vy: Math.sin(a)*I.vel, vel: I.vel, volta: I.volta, alcance: I.alcance, andou: 0, t: 0,
      fase: 'ida', dono: e, preciso: !!preciso, dano: Math.max(1, Math.round(e.M.dano*I.dano)), spr: this.add.image(x, y, 'superball').setScale(1.3).setDepth(90001) });
    e.bolaFora = true; som('golpe');
  },

  atualizarSuperball(dt){
    const p = this.p;
    for (let i = this.bumerangues.length - 1; i >= 0; i--) {
      const b = this.bumerangues[i]; b.t += dt;
      const pj = b.heroi ? this.dadosJogador(b.jog || 0).p : null;
      const dono = b.heroi ? { x: pj.x, y: pj.y - 16 } : b.dono && b.dono.s.visible && !b.dono.morto ? { x: b.dono.x, y: b.dono.y - 16 } : null;
      if (b.fase === 'ida') {
        const mira = !b.preciso ? null : b.heroi ? (b.alvo && b.alvo.s.visible ? { x: b.alvo.x, y: b.alvo.y - 14 } : null) : { x: p.x, y: p.y - 16 };
        if (mira) {   // arremesso preciso: curva atrás do alvo (a cópia do Gatovei curva menos, para dar para desviar)
          const alvo = Math.atan2(mira.y - b.y, mira.x - b.x), atual = Math.atan2(b.vy, b.vx), curva = BOLA.curva*(b.heroi ? 1 : .45);
          const giro = Math.max(-curva*dt, Math.min(curva*dt, Phaser.Math.Angle.Wrap(alvo - atual)));
          b.vx = Math.cos(atual + giro)*b.vel; b.vy = Math.sin(atual + giro)*b.vel;
        }
        const passo = b.vel*dt, x0 = b.x, y0 = b.y; b.x += b.vx*dt; b.y += b.vy*dt; b.andou += passo;
        if (this.cruzaBarreira(x0, y0, b.x, b.y)) { b.x = x0; b.y = y0; this.bateuNaBarreira(b.x, b.y); this.voltarBola(b); b.barrou = true; }   // a barreira do Kaiser rebate a bola
        if (b.andou >= b.alcance*(b.preciso ? 1.6 : 1) || this.paredeBola(b.x, b.y)) this.voltarBola(b);
      } else {
        if (!dono) { this.sumirBola(b, i); continue; }
        const dx = dono.x - b.x, dy = dono.y - b.y, d = Math.hypot(dx, dy) || 1, passo = b.volta*dt;
        if (d <= passo + 14) { this.pegarBola(b, i); continue; }
        const nx = b.x + dx/d*passo, ny = b.y + dy/d*passo;
        if (this.paredeBola(nx, ny) || this.cruzaBarreira(b.x, b.y, nx, ny)) {   // na volta, a bola não atravessa parede (nem barreira): quica, cai e volta para a mão logo depois
          this.particulas.setParticleTint(0xff4d4d); this.particulas.explode(6, b.x, b.y);
          b.spr.destroy(); if (b.rastro) b.rastro.destroy(); this.bumerangues.splice(i, 1);
          const quem = b.heroi ? this.dadosJogador(b.jog || 0) : null;
          if (quem) this.time.delayedCall(700, () => { if (quem.bolaFora === b) { quem.bolaFora = null; som('pegarBola'); } });
          else if (b.dono) b.dono.bolaFora = false;
          continue;
        }
        b.x = nx; b.y = ny;
      }
      b.spr.setPosition(b.x, b.y).setDepth(b.y + 30); b.spr.rotation += dt*16;
      if (b.t > 5) { if (b.heroi) this.pegarBola(b, i); else this.sumirBola(b, i); continue; }
      if (b.heroi) this.comJogador(b.jog || 0, () => this.bolaAcertaMundo(b)); else this.bolaAcertaHeroi(b);
    }
  },

  // Na volta, ninguém que já levou a bolada leva de novo (sem dano em dobro).
  voltarBola(b){ if (b.fase !== 'volta') b.fase = 'volta'; },

  // Paredes para a bola: montanha, água funda, paredes do laboratório e construções (casas, barracas, muros).
  paredeBola(x, y){
    const chao = y + 16, t = this.tile(x, chao);
    if (t === 4 || t === 6 || t === 10) return true;
    for (const o of this.obstaculosPerto(x - 4, chao - 4, x + 4, chao + 4)) if (o.ret && o.ativo !== false && x > o.x1 && x < o.x2 && chao > o.y1 && chao < o.y2) return true;
    return false;
  },

  bolaAcertaMundo(b){
    const chao = b.y + 16;
    for (const e of this.inimigos) {
      if (!e.s.visible || b.atingidos.has(e) || e.fase === 'dormindo' || e.fase === 'transformando') continue;
      if (Math.hypot(e.x - b.x, (e.y - 14) - b.y) > e.r + 12) continue;
      b.atingidos.add(e);
      if (b.fase === 'volta') continue;   // voltando: não acerta ninguém
      if (Math.random() >= chanceAcertoProjetil(b.quem)) { this.texto(e.x, e.y - e.r*2 - 8, 'Errou!', '#c9d4d8'); continue; }   // Gatovei 90%, os outros 60% (como o arco); errando, a bola segue
      this.ferirInimigo(e, b.dano, String(b.dano), b.preciso ? '#ffd34d' : '#ff8f8f', true); this.p.ultimoCombate = this.agora;
      this.voltarBola(b);   // acertou alguém: volta direto
    }
    for (const o of this.obstaculosPerto(b.x - 20, chao - 20, b.x + 20, chao + 20)) {
      if (o.ativo === false || o.ret) continue;
      if (Math.hypot(o.x - b.x, o.y - chao) > o.r + 8) continue;
      if (o.cogu) { if (b.fase === 'ida') { this.tweens.add({ targets: o.spr, angle: { from: b.vx > 0 ? 4 : -4, to: 0 }, duration: 260 }); this.voltarBola(b); } }   // árvore-cogumelo: a bola só bate e volta (não destrói)
      else if (o.arvore) { this.derrubarArvore(o, b.vx); this.voltarBola(b); }
      else if (o.quebravel) { this.quebrarObjeto(o); this.voltarBola(b); }
      else if (b.fase === 'ida') this.voltarBola(b);   // pedra, poço...: bate e volta
    }
  },

  bolaAcertaHeroi(b){
    const p = this.p;
    if (b.acertou || Math.hypot(p.x - b.x, (p.y - 16) - b.y) > p.r + 10) return;
    b.acertou = true;
    if (this.tomarDano(b.dano, b.dono || b)) this.texto(p.x, p.y - 74, 'Bolada!', '#ff8f8f');
    this.voltarBola(b);
  },

  pegarBola(b, i){
    b.spr.destroy(); if (b.rastro) b.rastro.destroy(); som('pegarBola');
    this.bumerangues.splice(i, 1);
    if (b.heroi) this.dadosJogador(b.jog || 0).bolaFora = null; else if (b.dono) b.dono.bolaFora = false;
  },
  sumirBola(b, i){ this.particulas.setParticleTint(0xd22e2e); this.particulas.explode(6, b.x, b.y); this.pegarBola(b, i); },

  // ---------- técnica: arremesso preciso ----------
  ativarArremessoPreciso(T){
    const p = this.p;
    p.preciso = 1; p.tPreciso = T.dur;   // todas as bolas lançadas nos próximos 5 s fazem curva
    this.texto(p.x, p.y - 60, 'Arremesso preciso!', '#ffd34d');
  },

  atualizarArremessoPreciso(dt){
    const p = this.p;
    if (!(p.preciso > 0)) return;
    p.tPreciso -= dt;
    if (p.tPreciso <= 0) { p.preciso = 0; this.texto(p.x, p.y - 60, 'O arremesso preciso acabou', '#9fb8bf'); }
  },
};
