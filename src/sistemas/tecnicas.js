import { som } from '../audio/efeitos.js';
import Phaser from 'phaser';
import { hex } from '../util.js';

// Técnicas especiais (tecla Z). Cada herói tem a sua, aprendida num minigame com o Robson (src/sistemas/minigames.js).
//   Xeno    - reflexão de ataques: o próximo ataque em até 2 s volta para quem atacou (até as bananas).
//   Kaiser  - barreira: parede de tijolos de Senkai em volta dele; quem encosta fica imóvel até ela sumir.
//   Gatovei - arremesso preciso: os próximos 2 lançamentos da superball fazem curva atrás do inimigo (src/sistemas/superball.js).
//   Lucas   - corte rápido: por 5 s, o alcance da arma aumenta 50% e todo golpe com ela acerta (com 40% menos dano).
//   Yone    - berserk: por 5 s, o dobro de velocidade e de dano.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const TECNICAS = {
  xeno:    { id: 'refletir',    nome: 'Reflexão de ataques', custo: 2,  dur: 3, desc: 'O próximo ataque que você receber em até 3 s volta em dobro para quem atacou, até bananas. Gasta 2 sk a cada uso, mesmo sem refletir nada.' },
  kaiser:  { id: 'barreira',    nome: 'Barreira',            custo: 7,  dur: 5, desc: 'Uma parede de tijolos de Senkai em volta de você por 5 s. Quem encosta fica imóvel até ela sumir, e você ataca por dentro. Gasta 7 sk.' },
  gatovei: { id: 'arremessoPreciso', nome: 'Arremesso preciso', custo: 12, dur: 5, desc: 'Por 5 s, toda superball ou flecha que você lançar faz curva atrás do inimigo mais perto na frente. Gasta 12 sk.' },
  lucas:   { id: 'corteRapido', nome: 'Corte rápido',        custo: 12, dur: 5, desc: 'Com uma arma na mão: por 5 s, o alcance dela aumenta 50% e todo golpe acerta, com 40% menos dano (meio segundo entre um golpe e outro). Gasta 12 sk.' },
  yone:    { id: 'berserk',     nome: 'Berserk',             custo: 15, dur: 5, desc: 'Fúria por 5 s: o dobro de velocidade e o dobro de dano. Gasta 15 sk.' },
};
export const REFLEXAO = { mult: 2 };   // Xeno: o golpe refletido volta com o dobro do dano
export const RECARGA_TECNICA = 5;   // segundos de espera depois que o efeito da técnica acaba (a Inteligência encurta)
const BARREIRA_R = 78, BOLA = { vel: 460, alcance: 460, raio: 80, mult: 3 };   // superball: 3x o dano base

export const sistemaTecnicas = {
  iniciarTecnicas(){
    this.tecnica = false; this.dashCortante = false;   // aprendidos nos minigames do Robson
    this.barreiraK = null; this.bolas = []; this.recargaTecnica = 0;
    this.gTec = this.add.graphics().setDepth(90000);
    if (!this.textures.exists('tijolo')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff, 1).fillRect(0, 0, 14, 8); g.fillStyle(0xcccccc, 1).fillRect(0, 6, 14, 2).fillRect(12, 0, 2, 8);
      g.generateTexture('tijolo', 14, 8);
      g.clear();
      for (let r = 12; r > 0; r--) g.fillStyle(0xffffff, (1 - r/12)*.9 + .1).fillCircle(12, 12, r);
      g.generateTexture('bolaSenkai', 24, 24); g.destroy();
    }
  },

  infoTecnica(){ return TECNICAS[this.heroiId]; },
  // Inteligência: cada ponto deixa a recarga da técnica 4% mais curta (no mínimo 40% do tempo normal).
  recargaDaTecnica(){ return RECARGA_TECNICA*Math.max(.4, 1 - (this.h.I || 0)*.04); },

  // Tecla Z.
  usarTecnica(){
    const p = this.p, T = this.infoTecnica(), cor = hex(this.corSenkai);
    if (this.noBoxe()) { this.texto(p.x, p.y - 56, 'No boxe só vale soco!', '#9fb8bf'); return; }
    if (!this.tecnica) { this.texto(p.x, p.y - 56, 'Você ainda não aprendeu uma técnica (fale com o Robson)', '#9fb8bf'); return; }
    if (this.heroiPreso() || p.carga > 0 || p.descanso !== null || p.curaT > 0) return;
    if (this.feridaImpede()) return;
    const ativo = { barreira: !!this.barreiraK, corteRapido: p.corteRapido > 0, berserk: p.berserk > 0, arremessoPreciso: p.preciso > 0 }[T.id];
    if (ativo) { this.texto(p.x, p.y - 56, `${T.nome} já está ativo`, '#9fb8bf'); return; }
    if (this.recargaTecnica > 0) { this.texto(p.x, p.y - 56, `${T.nome} recarregando: ${Math.ceil(this.recargaTecnica)} s`, '#9fb8bf'); return; }
    const arma = this.itemEquipado();
    if (T.id === 'arremessoPreciso' && !(arma && (arma.bola || arma.arcoFlecha))) { this.texto(p.x, p.y - 56, 'Segure a superball ou o arco para usar o arremesso preciso', '#9fb8bf'); return; }
    if (T.id === 'corteRapido' && !(arma && arma.arma)) { this.texto(p.x, p.y - 56, 'Segure uma arma para usar o corte rápido', '#9fb8bf'); return; }
    if (!this.podeUsar(T.custo)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    this.gastarSenkai(T.custo); if (this.estado !== 'jogando') return;
    this.recargaTecnica = this.recargaDaTecnica(); som('tecnica');
    this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(14, p.x, p.y - 20);
    if (T.id === 'refletir') { p.refletir = T.dur; this.texto(p.x, p.y - 60, 'Reflexão!', cor); }
    else if (T.id === 'barreira') this.erguerBarreira();
    else if (T.id === 'arremessoPreciso') this.ativarArremessoPreciso(T);
    else if (T.id === 'corteRapido') { p.corteRapido = T.dur; this.texto(p.x, p.y - 60, 'Corte rápido!', cor); }
    else if (T.id === 'berserk') { p.berserk = T.dur; this.texto(p.x, p.y - 60, 'BERSERK!', cor); this.cameras.main.shake(300, .01); this.piscarTela(cor); }
  },

  atualizarTecnicas(dt){
    const p = this.p, g = this.gTec; g.clear();
    const ativa = p.refletir > 0 || p.corteRapido > 0 || p.berserk > 0 || p.preciso > 0 || !!this.barreiraK;
    if (this.recargaTecnica > 0 && !ativa) this.recargaTecnica = Math.max(0, this.recargaTecnica - dt);   // a recarga só começa quando o efeito acaba
    this.atualizarArremessoPreciso(dt);
    for (const k of ['refletir', 'corteRapido', 'berserk']) if (p[k] > 0) { p[k] -= dt; if (p[k] <= 0) { p[k] = 0; if (k !== 'refletir') this.texto(p.x, p.y - 60, k === 'berserk' ? 'O berserk passou' : 'O corte rápido acabou', '#9fb8bf'); } }
    // Xeno: a palma da mão brilha na cor do Senkai enquanto a reflexão está pronta
    if (p.refletir > 0) {
      const hx = p.x + Math.cos(p.ang)*17, hy = p.y - 16 + Math.sin(p.ang)*12, pulso = Math.sin(this.agora*16)*2;
      g.fillStyle(this.corSenkai, .25).fillCircle(hx, hy, 14 + pulso);
      g.fillStyle(this.corSenkai, .85).fillCircle(hx, hy, 6 + pulso*.5);
      g.fillStyle(0xffffff, .9).fillCircle(hx, hy, 2.5);
    }
    // faíscas na cor do Senkai durante o corte rápido (na arma) e o berserk (no corpo todo)
    if (p.corteRapido > 0 || p.berserk > 0) {
      this.tFaiscaTec = (this.tFaiscaTec || 0) - dt;
      if (this.tFaiscaTec <= 0) {
        this.tFaiscaTec = p.berserk > 0 ? .06 : .1;
        const x = p.corteRapido > 0 ? p.x + Math.cos(p.ang)*12 : p.x + (Math.random() - .5)*22, y = p.corteRapido > 0 ? p.y - 18 : p.y - 10 - Math.random()*34;
        this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(2, x, y);
      }
    }
    if (this.barreiraK) this.atualizarBarreira(dt);
  },

  // ---------- Xeno: reflexão ----------
  // Chamado por tomarDano: devolve true quando o golpe foi refletido (e o herói não leva o dano).
  refletirAtaque(de, dano){
    const p = this.p; if (!(p.refletir > 0) || !de || !this.inimigos.includes(de)) return false;
    p.refletir = 0; p.invul = Math.max(p.invul, .5);
    const a = Math.atan2(de.y - p.y, de.x - p.x);
    this.efeitoReflexao();
    const volta = Math.max(10, Math.round(dano*REFLEXAO.mult));   // devolve o golpe em dobro (no mínimo 10)
    this.ferirInimigo(de, volta, 'Refletido! ' + volta, hex(this.corSenkai), false);
    if (de.s.visible) {
      const peso = Math.max(.3, de.M.peso || 1);
      de.kx = Math.cos(a)*700*peso; de.ky = Math.sin(a)*700*peso;
      if (['investindo', 'bote', 'rolando'].includes(de.fase)) this.atordoar(de, 1);   // a investida para na hora
    }
    return true;
  },

  refletirBanana(b){
    const p = this.p; p.refletir = 0; p.invul = Math.max(p.invul, .3);
    b.refletida = true; b.vx = -b.vx; b.vy = -b.vy; b.vida = 2.5; b.spr.setTint(this.corSenkai);
    this.efeitoReflexao();
    this.texto(p.x, p.y - 60, 'Banana refletida!', hex(this.corSenkai));
  },

  efeitoReflexao(){
    const p = this.p, hx = p.x + Math.cos(p.ang)*17, hy = p.y - 16 + Math.sin(p.ang)*12;
    this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(18, hx, hy);
    const anel = this.add.circle(hx, hy, 8).setStrokeStyle(3, this.corSenkai).setDepth(90001);
    this.tweens.add({ targets: anel, scale: 4, alpha: 0, duration: 300, onComplete: () => anel.destroy() });
    this.cameras.main.shake(120, .006);
  },

  // ---------- Kaiser: barreira ----------
  // Barreiras ativas agora: a de cada Kaiser do grupo (2 jogadores, aliados) e, no PvP online, a dos outros jogadores.
  barreirasAtivas(){
    const l = [];
    if (this.jogadores) { for (let i = 0; i < this.jogadores.length; i++) { const d = this.dadosJogador(i); if (d.barreiraK) l.push(d.barreiraK); } }
    else if (this.barreiraK) l.push(this.barreiraK);
    if (this.onlineDados && this.onlineDados.remotos) for (const R of Object.values(this.onlineDados.remotos)) if (R.barreira && !R.morto) l.push({ x: R.barreira[0], y: R.barreira[1] });
    return l;
  },
  // Um projétil indo de (x0, y0) para (x1, y1) atravessaria uma barreira (de fora para dentro ou de dentro para fora)?
  // Nenhum projétil passa pela parede de tijolos. Devolve a barreira atravessada (ou null).
  cruzaBarreira(x0, y0, x1, y1){
    for (const b of this.barreirasAtivas()) {
      const den = (x, y) => Math.hypot(x - b.x, (y + 16 - b.y)/.8) < BARREIRA_R + 6;
      if (den(x0, y0) !== den(x1, y1)) return b;
    }
    return null;
  },
  bateuNaBarreira(x, y){ this.particulas.setParticleTint(0x7fffa0); this.particulas.explode(8, x, y); som('bloqueado'); },

  erguerBarreira(){
    const p = this.p, b = this.barreiraK = { x: p.x, y: p.y, t: this.infoTecnica().dur, tijolos: [], presos: new Set() };
    const n = Math.round(2*Math.PI*BARREIRA_R/13);
    for (let fila = 0; fila < 3; fila++) for (let i = 0; i < n; i++) {
      const a = (i + (fila % 2)*.5)/n*Math.PI*2, x = b.x + Math.cos(a)*BARREIRA_R, y = b.y + Math.sin(a)*BARREIRA_R*.8;
      const t = this.add.image(x, y - fila*8, 'tijolo').setTint(this.corSenkai).setDepth(y + 1).setAlpha(0).setScale(.4);
      this.tweens.add({ targets: t, alpha: .85, scale: 1, duration: 260, delay: fila*90 + i*4 });
      b.tijolos.push(t);
    }
    this.texto(p.x, p.y - 70, 'Barreira!', hex(this.corSenkai)); som('barreira');
    this.cameras.main.shake(150, .005);
  },

  atualizarBarreira(dt){
    const b = this.barreiraK; b.t -= dt;
    const pisca = b.t < 1 && Math.floor(b.t*10) % 2 === 0;
    for (const t of b.tijolos) { t.setAlpha(pisca ? .25 : .9); t.setTint(Math.sin(this.agora*6 + t.x*.05) > .6 ? 0xffffff : this.corSenkai); }   // tijolos brilhando
    // quem encosta (ou está dentro) fica imóvel até a barreira sumir
    for (const e of this.inimigos) {
      if (!e.s.visible || ['dormindo', 'transformando', 'pulando', 'acordando', 'enfurecendo'].includes(e.fase)) continue;
      if (Math.hypot(e.x - b.x, (e.y - b.y)/.8) > BARREIRA_R + e.r) continue;
      if (!b.presos.has(e)) { b.presos.add(e); this.texto(e.x, e.y - e.r*2 - 14, 'Preso!', hex(this.corSenkai)); }
      e.kx = e.ky = 0;
      if (e.tipo === 'chefe' || e.forma === 'lobisomem' || e.forma === 'quimera') { e.fase = 'atordoado'; e.tFase = Math.max(e.tFase || 0, b.t); }
      else { e.tStun = Math.max(e.tStun || 0, b.t); if (e.fase === 'bote' || e.fase === 'rolando' || e.fase === 'preparandoBote' || e.fase === 'preparandoRolar') e.fase = null; }
    }
    // PvP (presencial): o outro jogador que encostar na barreira também fica preso
    if (this.modoPvp && this.jogadores) for (let i = 0; i < this.jogadores.length; i++) {
      if (i === this.jogAtivo) continue;
      const q = this.dadosJogador(i).p; if (q.morto) continue;
      if (Math.hypot(q.x - b.x, (q.y - b.y)/.8) > BARREIRA_R + q.r) continue;
      if (!b.presos.has(q)) { b.presos.add(q); this.texto(q.x, q.y - 60, 'Preso!', hex(this.corSenkai)); som('bloqueado'); }
      q.tAtordoado = Math.max(q.tAtordoado || 0, b.t); q.dashT = 0; q.kx = q.ky = 0;
    }
    // bananas não atravessam a parede
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const bn = this.bananas[i];
      if (Math.hypot(bn.x - b.x, (bn.y + 16 - b.y)/.8) < BARREIRA_R + 8 && !(Math.hypot(bn.x - b.x, (bn.y + 16 - b.y)/.8) < BARREIRA_R - 14)) {
        this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(6, bn.x, bn.y);
        bn.spr.destroy(); this.bananas.splice(i, 1);
      }
    }
    if (b.t <= 0) {
      for (const t of b.tijolos) this.tweens.add({ targets: t, alpha: 0, y: t.y + 10, duration: 300, onComplete: () => t.destroy() });
      this.barreiraK = null;
    }
  },

  // ---------- Gatovei: superball ----------
  lancarSuperball(){
    const p = this.p, a = p.ang, x = p.x + Math.cos(a)*20, y = p.y - 14 + Math.sin(a)*14;
    const spr = this.add.image(x, y, 'bolaSenkai').setTint(this.corSenkai).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setDepth(90001);
    const rastro = this.add.particles(0, 0, 'faisca', { speed: { min: 5, max: 30 }, lifespan: 380, frequency: 18, scale: { start: .8, end: 0 }, alpha: { start: .8, end: 0 }, tint: this.corSenkai }).setDepth(90000);
    rastro.startFollow(spr);
    this.bolas.push({ x, y, vx: Math.cos(a)*BOLA.vel, vy: Math.sin(a)*BOLA.vel, t: BOLA.alcance/BOLA.vel, spr, rastro });
    this.texto(p.x, p.y - 60, 'Superball!', hex(this.corSenkai));
  },

  atualizarBolas(dt){
    for (let i = this.bolas.length - 1; i >= 0; i--) {
      const b = this.bolas[i];
      const x0 = b.x, y0 = b.y;
      b.x += b.vx*dt; b.y += b.vy*dt; b.t -= dt;
      if (this.cruzaBarreira(x0, y0, b.x, b.y)) {   // bola de Senkai bate na barreira do Kaiser e estoura ali
        b.x = x0; b.y = y0; if (b.inimiga) this.explodirBolaInimiga(b); else this.explodirBola(b); this.bolas.splice(i, 1); continue;
      }
      b.spr.setPosition(b.x, b.y).setScale(1.1 + Math.sin(this.agora*30)*.15);
      const chao = b.y + 14;   // a bola voa na altura do peito; o "pé" dela é que bate nos obstáculos
      if (b.inimiga) {   // superball da cópia do Gatovei (skinwalker): explode no herói
        b.spr.setPosition(b.x, b.y);
        const p = this.p;
        if (Math.hypot(p.x - b.x, (p.y - 14) - b.y) < p.r + 12 || b.t <= 0 || this.bloqueado(b.x, chao, 4)) { this.explodirBolaInimiga(b); this.bolas.splice(i, 1); }
        continue;
      }
      const alvo = this.inimigos.find(e => e.s.visible && e.fase !== 'pulando' && Math.hypot(e.x - b.x, (e.y - 14) - b.y) < e.r + 12);
      if (alvo || b.t <= 0 || this.bloqueado(b.x, chao, 4)) { this.explodirBola(b); this.bolas.splice(i, 1); }
    }
  },

  explodirBolaInimiga(b){
    const cx = b.x, cy = b.y + 14, p = this.p;
    b.spr.destroy(); b.rastro.stop(); this.time.delayedCall(400, () => b.rastro.destroy());
    const onda = this.add.circle(cx, cy - 8, 12, b.cor, .35).setStrokeStyle(4, b.cor).setBlendMode(Phaser.BlendModes.ADD).setDepth(90001);
    this.tweens.add({ targets: onda, radius: BOLA.raio, alpha: 0, duration: 320, onComplete: () => onda.destroy() });
    this.particulas.setParticleTint(b.cor); this.particulas.explode(30, cx, cy - 8); this.cameras.main.shake(220, .012);
    if (Math.hypot(p.x - cx, p.y - cy) < BOLA.raio + p.r) this.tomarDano(b.dano, b.dono);
  },

  explodirBola(b){
    const cx = b.x, cy = b.y + 14, cor = this.corSenkai;
    b.spr.destroy(); b.rastro.stop(); this.time.delayedCall(400, () => b.rastro.destroy());
    const onda = this.add.circle(cx, cy - 8, 12, cor, .35).setStrokeStyle(4, cor).setBlendMode(Phaser.BlendModes.ADD).setDepth(90001);
    this.tweens.add({ targets: onda, radius: BOLA.raio, alpha: 0, duration: 320, onComplete: () => onda.destroy() });
    this.particulas.setParticleTint(cor); this.particulas.explode(30, cx, cy - 8);
    this.cameras.main.shake(220, .012);
    const dano = Math.round((4 + this.h.F*2)*BOLA.mult*(this.h.multDano || 1));
    for (const e of [...this.inimigos]) if (e.s.visible && e.fase !== 'pulando' && Math.hypot(e.x - cx, e.y - cy) < BOLA.raio + e.r && this.visao(cx, cy - 4, e.x, e.y, null)) this.ferirInimigo(e, dano, String(dano), hex(cor), true);
    for (const o of this.obstaculosPerto(cx - BOLA.raio, cy - BOLA.raio, cx + BOLA.raio, cy + BOLA.raio)) {
      if (o.ativo === false || Math.hypot(o.x - cx, o.y - cy) >= BOLA.raio + (o.r || 0)) continue;
      if (o.quebravel) this.quebrarObjeto(o);
      else if (o.arvore || o.roxa) this.derrubarArvore(o, o.x - cx || 1);   // a explosão derruba árvores (e os macacos caem junto)
    }
  },
};

