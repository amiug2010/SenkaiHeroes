import { MONSTROS } from '../dados/monstros.js';
import { REGRA } from '../regras.js';
import { BA, T, MW, MH, VC, praia, m0, m1 } from '../mundo/constantes.js';
import { $ } from '../util.js';

// Monstros comuns: onde nascem, como andam, dano por contato, animação e morte.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaInimigos = {
  naZona(x, y, zona){
    if (zona === 'praia') return x < (m0(y/T) - 3)*T && x > (praia(y/T) + 1)*T;
    if (zona === 'arena') return Math.hypot(x/T - BA.x, y/T - BA.y) < 8.3; // dentro da parede da arena
    return x > (m1(y/T) + 3)*T && Math.hypot(x/T - VC.x, y/T - VC.y) > 20 && Math.hypot(x/T - BA.x, y/T - BA.y) > 12;
  },

  criarInimigo(tipo, zona){
    const M = MONSTROS[tipo]; let x, y, n = 0;
    const xi = zona === 'praia' ? (praia(24) + 5)*T : (m1(24) + 4)*T, xf = zona === 'praia' ? 42*T : (MW - 3)*T;
    do { x = xi + Math.random()*(xf - xi); y = 60 + Math.random()*(MH*T - 120); n++; }
    while (n < 400 && (this.tile(x, y) < 2 || this.tile(x, y) > 3 || this.bloqueado(x, y, M.raio) || !this.naZona(x, y, zona) || Math.hypot(x - this.p.x, y - this.p.y) < 380));
    return this.adicionarInimigo(tipo, zona, x, y);
  },

  adicionarInimigo(tipo, zona, x, y){
    const M = MONSTROS[tipo];
    const s = this.add.sprite(x, y, M.tex).setOrigin(.5, .88);
    const sb = this.add.image(x, y, 'sombra').setScale(M.raio/14);
    if (tipo !== 'chefe') this.tweens.add({ targets: s, scaleY: tipo === 'golem' ? .97 : .95, scaleX: 1.02, duration: 380 + Math.random()*120, yoyo: true, repeat: -1 });
    const e = { tipo, zona, M, x, y, r: M.raio, vida: M.vida, max: M.vida, s, sb, kx: 0, ky: 0, alvo: null, tAlvo: 0, flash: 0 };
    this.inimigos.push(e); return e;
  },

  matar(e){
    if (e.tipo === 'chefe') {
      for (let i = 0; i < 4; i++) this.time.delayedCall(i*150, () => { this.particulas.setParticleTint([0x9aa0b0, 0xff3b3b, 0xffd34d][i % 3]); this.particulas.explode(30, e.x + (Math.random() - .5)*60, e.y - 20); });
      e.s.setVisible(false); e.sb.setVisible(false); this.chefe = null; $('chefe').classList.remove('on');
      this.marcaPulo.clear(); this.estrelas.clear(); this.abrirArena(); this.aoDerrotarChefe();
      this.cameras.main.shake(600, .01); this.faixa('Você derrotou o Lobo Gigante!', 5000); return;
    }
    if (e.zona === 'arena') { e.s.setVisible(false); e.sb.setVisible(false); this.particulas.setParticleTint(0x9aa0b0); this.particulas.explode(16, e.x, e.y - 8); return; }
    this.particulas.setParticleTint({ lobo: 0xd0d4da, loboAlfa: 0x6a7080, golem: 0xa8b0bc, cobra: 0x5c963e }[e.tipo]); this.particulas.explode(16, e.x, e.y - 8);
    e.s.setVisible(false); e.sb.setVisible(false);
    this.time.delayedCall(8000, () => { const i = this.inimigos.indexOf(e); if (i >= 0) { e.s.destroy(); e.sb.destroy(); this.inimigos.splice(i, 1); this.criarInimigo(e.tipo, e.zona); } });
  },

  atualizarInimigos(dt){
    this.barras.clear();
    for (const e of this.inimigos) {
      if (!e.s.visible) continue;
      this.atualizarInimigo(e, dt);
      if (this.estado !== 'jogando') return;
    }
  },

  // Persegue ou passeia, respeita a própria região, causa dano por contato e desenha a barra de vida.
  atualizarInimigo(e, dt){
    const p = this.p;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    let vx = 0, vy = 0;
    if (e.tipo === 'chefe') [vx, vy] = this.movimentoChefe(e, dt, dx, dy, d);
    else if (e.tipo === 'cobra' && this.boteCobra(e, dt, dx, dy, d)) [vx, vy] = e.vBote;
    else if (d < e.M.alcance * (p.agachado ? REGRA.alcanceAgachado : 1)) { vx = dx/d*e.M.vel; vy = dy/d*e.M.vel; }
    else { e.tAlvo -= dt; if (e.tAlvo <= 0 || !e.alvo) { e.alvo = { x: e.x + (Math.random() - .5)*160, y: e.y + (Math.random() - .5)*160 }; e.tAlvo = 2 + Math.random()*2; }
      const ax = e.alvo.x - e.x, ay = e.alvo.y - e.y, ad = Math.hypot(ax, ay); if (ad > 4) { vx = ax/ad*30; vy = ay/ad*30; } }
    if (e.tStun > 0) { e.tStun -= dt; vx = vy = 0; }   // atordoado: não anda nem ataca
    const ax0 = e.x, ay0 = e.y;
    this.mover(e, (vx + e.kx)*dt, (vy + e.ky)*dt); e.kx *= .85; e.ky *= .85;
    if (!this.naZona(e.x, e.y, e.zona)) { e.x = ax0; e.y = ay0; e.alvo = null; } // monstros não saem da sua região
    // investida que não avança = bateu na parede da arena (ou num obstáculo): fica atordoado
    // (no quadro em que a investida começa ele ainda está parado, então só vale quando ele tenta andar)
    const tentou = Math.hypot(vx, vy)*dt;
    if (e.fase === 'investindo' && tentou > 1 && Math.hypot(e.x - ax0, e.y - ay0) < tentou*.3) this.baterNaParede(e);
    if (vx) e.s.setFlipX((e.tipo === 'lobo' || e.tipo === 'loboAlfa' || e.tipo === 'cobra' || e.tipo === 'chefe') ? vx < 0 : false);
    if (d < p.r + e.r + 4 && e.fase !== 'dormindo' && e.fase !== 'pulando' && e.fase !== 'atordoado' && !(e.tStun > 0)) {
      const acertou = this.tomarDano(e.fase === 'investindo' ? e.M.danoInvestida : e.fase === 'bote' ? e.M.danoBote : e.M.dano, e);
      if (acertou && e.tipo === 'chefe' && e.fase === 'investindo') this.investidaAcertou(e);
    }
    e.flash -= dt; if (e.flash > 0) e.s.setTintFill(0xffffff); else if (e.tipo !== 'chefe') { if (e.fase !== 'preparandoBote') e.s.clearTint(); } else if (!['preparando', 'preparandoGarra', 'dormindo', 'atordoado'].includes(e.fase)) e.s.clearTint();
    if (e.tStun > 0 && e.flash <= 0) {
      e.s.setTint(0xa8b4d0);
      for (let i = 0; i < 2; i++) { const a = this.agora*6 + i*Math.PI; this.barras.fillStyle(0xffd34d, 1).fillCircle(e.x + Math.cos(a)*12, e.y - e.r*2 - 14 + Math.sin(a)*4, 2.5); }
    }
    e.s.setPosition(e.x, e.y).setDepth(e.y); e.sb.setPosition(e.x, e.y).setDepth(e.y - 1);
    this.animarInimigo(e, vx, vy);
    if (e.vida < e.max && e.tipo !== 'chefe') { const by = e.y - e.r*2 - 10; this.barras.fillStyle(0x0b141a, .85).fillRect(e.x - 15, by, 30, 5); this.barras.fillStyle(0xff6b6b, 1).fillRect(e.x - 14, by + 1, 28*e.vida/e.max, 3); }
  },

  // Cobra: anda devagar como os lobos, mas quando chega perto se enrola (pisca) e dá um bote rápido.
  // Devolve true enquanto o bote está controlando o movimento (a velocidade fica em e.vBote).
  boteCobra(e, dt, dx, dy, d){
    const p = this.p; e.tBote = (e.tBote ?? 1) - dt;
    if (e.fase === 'preparandoBote') {
      e.tFase -= dt; e.vBote = [0, 0]; e.s.setFlipX(dx < 0);
      e.s.setTint(Math.floor(e.tFase*12) % 2 ? 0xffe066 : 0xffffff);
      if (e.tFase <= 0) { e.fase = 'bote'; e.tFase = .3; e.dir = Math.atan2(dy, dx); e.s.clearTint(); }
      return true;
    }
    if (e.fase === 'bote') {
      e.tFase -= dt; e.vBote = [Math.cos(e.dir)*e.M.velBote, Math.sin(e.dir)*e.M.velBote];
      if (e.tFase <= 0) { e.fase = null; e.tBote = 1.8 + Math.random()*1.2; }
      return true;
    }
    if (d < e.M.alcanceBote && e.tBote <= 0 && this.visao(e.x, e.y, p.x, p.y, null)) { e.fase = 'preparandoBote'; e.tFase = .45; e.vBote = [0, 0]; return true; }
    return false;
  },

  // Trote dos lobos, balanço do golem e respiração do chefe.
  animarInimigo(e, vx, vy){
    const mov = Math.hypot(vx, vy) > 1, ph = this.agora*(e.tipo === 'golem' ? 5 : 13) + e.sb.x*.01;
    if (e.tipo === 'chefe') { this.animarChefe(e, mov); return; }
    if (e.tipo === 'lobo' || e.tipo === 'loboAlfa') { e.s.y -= mov ? Math.abs(Math.sin(ph))*3 : 0; e.s.setAngle(mov ? Math.sin(ph)*4 : Math.sin(this.agora*2)*1); }
    if (e.tipo === 'golem') e.s.setAngle(mov ? Math.sin(ph)*5 : 0);
    if (e.tipo === 'cobra') {
      if (e.fase === 'bote' || e.fase === 'preparandoBote') { e.s.anims.stop(); e.s.setFrame(e.fase === 'bote' ? 2 : 0); }
      else if (mov) e.s.play('cobra_rasteja', true); else { e.s.anims.stop(); e.s.setFrame(0); }
    }
  }
};
