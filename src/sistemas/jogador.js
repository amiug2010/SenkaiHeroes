import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { $, hex } from '../util.js';

// Herói: movimento, dash, agachar, descanso, dano recebido e game over.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaJogador = {
  mirar(){
    const ptr = this.input.activePointer, w = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    this.p.ang = Math.atan2(w.y - (this.p.y - 12), w.x - this.p.x);
  },

  // Movimento, agachar, dash, descanso e os botões de ação do herói.
  atualizarJogador(dt){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    const p = this.p;
    let mx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let my = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    const anda = mx || my;
    if (anda) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    if (p.descanso !== null && (anda || k.J.isDown || k.SPACE.isDown)) { p.descanso = null; this.texto(p.x, p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
    p.agachado = k.SHIFT.isDown && p.dashT <= 0;
    p.tSt += dt; if (p.tSt >= REGRA.esperaStamina) p.st = Math.min(REGRA.staminaMax, p.st + REGRA.recStamina*dt);
    p.dashCd -= dt;
    if (this.mouseAtivo) this.mirar(); else if (anda) p.ang = Math.atan2(my, mx);
    this._anda = false;
    if (p.empurrao) {                                   // arremessado: voa até bater em algo ou o empurrão acabar
      const e = p.empurrao, ax0 = p.x, ay0 = p.y;
      this.mover(p, e.vx*dt, e.vy*dt); e.t -= dt;
      const bateu = Math.hypot(p.x - ax0, p.y - ay0) < Math.hypot(e.vx, e.vy)*dt*.3;
      if (bateu) { this.cameras.main.shake(250, .012); this.particulas.setParticleTint(0xb8a890); this.particulas.explode(14, p.x, p.y - 10); }
      if (bateu || e.t <= 0) { p.empurrao = null; this.atordoarHeroi(REGRA.atordoaHeroi, bateu); }
    } else if (p.tAtordoado > 0) {
      p.tAtordoado -= dt;
    } else if (p.dashT > 0) {
      p.dashT -= dt;
      const nx = p.x + p.dvx*dt, ny = p.y + p.dvy*dt;
      if (p.cortante) { this.mover(p, p.dvx*dt, p.dvy*dt); this.cortarNoCaminho(); }   // dash cortante atravessa os inimigos
      else if (this.inimigos.some(e => e.s.visible && Math.hypot(nx - e.x, ny - e.y) < p.r + e.r)) p.dashT = 0; // inimigo no caminho para o dash
      else this.mover(p, p.dvx*dt, p.dvy*dt);
      if (p.dashT <= 0) { if (p.cortante) this.socoFinal(); p.cortante = null; }   // (uma tentativa de dash cortante por dash)
      const fant = this.add.image(p.x, p.y + 2, this.heroiId, this.boneco.corpo.frame.name).setOrigin(.5, 1)
        .setFlipX(this.boneco.corpo.flipX).setAlpha(.4).setTint(p.cortante ? 0xfff1a8 : this.corSenkai).setDepth(p.y - 2);
      this.tweens.add({ targets: fant, alpha: 0, duration: 220, onComplete: () => fant.destroy() });
    } else if (p.descanso === null) {
      const vel = REGRA.velocidade(this.h.V) * (this.critico() ? .75 : 1) * (p.golpe > 0 ? .5 : 1) * (p.agachado ? REGRA.multAgachado : 1) * (p.carga > 0 ? .4 : 1) * (p.curaT > 0 ? .5 : 1);
      const ax0 = p.x, ay0 = p.y;
      this.mover(p, (mx*vel + p.kx)*dt, (my*vel + p.ky)*dt);
      this._anda = anda && Math.hypot(p.x - ax0, p.y - ay0) > .2; this._vel = vel;
    }
    p.kx *= .82; p.ky *= .82;
    p.recarga -= dt; p.golpe -= dt; p.invul -= dt;
    if (p.descanso !== null) {
      p.descanso += dt;
      if (p.descanso >= REGRA.descansoCampo) {
        p.descanso = null; p.sk = this.h.sk; p.reservaAtiva = false; p.reserva = 0;
        p.vida = Math.max(p.vida, this.h.vida*REGRA.vidaDescansoCampo); this.texto(p.x, p.y - 56, 'Descansou', '#ffd34d');
      }
    }
    if (!this.heroiPreso()) {
      if (J(k.J)) this.atacar();
      if (J(k.SPACE)) this.concentrar();
      if (J(k.Q)) this.iniciarCura();
    }
    this.atualizarCura(dt);
    if (p.carga > 0) { p.carga -= dt; if (p.carga <= 0) this.resolverCarga(); }
    if (p.energizado) { p.tEnergia -= dt; if (p.tEnergia <= 0) { p.energizado = false; this.texto(p.x, p.y - 60, 'O Senkai se dissipou (2 sk perdidos)', '#8fa7ad'); } }

  },

  // Preso: arremessado ou atordoado. Nesse tempo o herói não anda, não ataca, não dá dash nem usa Senkai.
  heroiPreso(){ const p = this.p; return !!p.empurrao || p.tAtordoado > 0; },

  arremessarHeroi(ang, vel, dur){
    const p = this.p;
    p.empurrao = { vx: Math.cos(ang)*vel, vy: Math.sin(ang)*vel, t: dur };
    p.dashT = 0; p.cortante = null; p.carga = 0; p.descanso = null; p.kx = p.ky = 0;
    this.interromperCura();
    p.invul = Math.max(p.invul, dur + REGRA.atordoaHeroi);   // não apanha de novo enquanto está caído
  },

  atordoarHeroi(s, naParede){
    const p = this.p; p.tAtordoado = s;
    this.texto(p.x, p.y - 60, naParede ? 'Bateu na parede! Atordoado!' : 'Atordoado!', '#ffd34d');
  },

  // Botão direito do mouse: dash na direção do cursor. Gasta só stamina (o dash cortante é que gasta 1 sk).
  iniciarDash(){
    const p = this.p;
    if (this.heroiPreso()) return;
    if (!this.dash) { this.texto(p.x, p.y - 48, 'Você ainda não sabe fazer isso', '#9fb8bf'); return; }
    if (p.dashT > 0 || p.dashCd > 0 || p.descanso !== null || p.carga > 0 || p.curaT > 0) return;
    if (p.st < REGRA.custoDash) { this.texto(p.x, p.y - 48, 'Sem stamina', '#9fb8bf'); return; }
    if (this.mouseAtivo) this.mirar();   // sem mouse, vale a direção em que o herói está virado
    const a = p.ang;
    p.dvx = Math.cos(a)*REGRA.velDash; p.dvy = Math.sin(a)*REGRA.velDash;
    p.dashT = REGRA.duracaoDash; p.dashCd = .35; p.st -= REGRA.custoDash; p.tSt = 0; p.invul = Math.max(p.invul, REGRA.duracaoDash);
    p.tentouCortante = false; p.cortante = null; p.tInicioDash = this.agora; p.dashIni = { x: p.x, y: p.y }; p.dashDir = a;
    // dash cortante: ataque até 0,3 s antes do dash (o outro jeito, ataque até 0,1 s depois, fica em atacar())
    if (this.agora - (p.tAtaqueInput ?? -9) <= REGRA.janelaDashCortante) this.tentarDashCortante();
  },

  // Dash + ataque juntos: 50% de chance (75% com o Senkai nas mãos) de cortar tudo pelo caminho e dar um soco no fim.
  // Quem é atingido não consegue revidar e fica atordoado por 1 segundo. Custa 1 sk, só quando dá certo.
  tentarDashCortante(){
    const p = this.p;
    if (p.tentouCortante) return false;
    p.tentouCortante = true;
    if (!this.senkai || !this.podeUsar(REGRA.custoDashSk)) { this.texto(p.x, p.y - 60, 'Senkai insuficiente para o dash cortante', '#8fa7ad'); return false; }
    const senkai = p.energizado, chance = senkai ? REGRA.chanceDashCortanteSenkai : REGRA.chanceDashCortante;
    if (Math.random() >= chance) { this.texto(p.x, p.y - 60, 'O golpe não encaixou no dash', '#8fa7ad'); return false; }
    this.gastarSenkai(REGRA.custoDashSk); if (this.estado !== 'jogando') return false;   // o dash cortante gasta 1 sk
    if (senkai) p.energizado = false;
    p.dashT = Math.max(p.dashT, REGRA.duracaoDash*.7);   // atacou no fim do dash: o corte ainda percorre um trecho
    p.cortante = { senkai, atingidos: new Set() };
    p.invul = Math.max(p.invul, p.dashT + .3); p.golpe = .18; p.recarga = Math.max(p.recarga, .3); p.ultimoCombate = this.agora;
    this.texto(p.x, p.y - 60, senkai ? 'Dash cortante de Senkai!' : 'Dash cortante!', senkai ? hex(this.corSenkai) : '#fff1a8');
    this.cortarNoCaminho();
    return true;
  },

  // Área do dash cortante, parte 1: o corredor entre onde o dash começou e onde o herói está agora.
  cortarNoCaminho(){
    const p = this.p, c = p.cortante; if (!c) return;
    const a = p.dashIni, bx = p.x - a.x, by = p.y - a.y, L2 = bx*bx + by*by || 1;
    for (const e of this.inimigos) {
      const t = Math.max(0, Math.min(1, ((e.x - a.x)*bx + (e.y - a.y)*by)/L2));
      if (Math.hypot(e.x - (a.x + bx*t), e.y - (a.y + by*t)) <= REGRA.larguraCorte + e.r) this.golpeDoCorte(e);
    }
  },

  // Área do dash cortante, parte 2: o soco no fim do dash, à frente do herói.
  socoFinal(){
    const p = this.p, c = p.cortante; if (!c) return;
    const cx = p.x + Math.cos(p.dashDir)*34, cy = p.y + Math.sin(p.dashDir)*34;
    for (const e of this.inimigos) if (Math.hypot(e.x - cx, e.y - cy) <= REGRA.alcanceSocoFinal + e.r) this.golpeDoCorte(e);
    // rastro do corte (corredor + soco), some em 0,3 s
    const g = this.add.graphics().setDepth(p.y + 1), cor = c.senkai ? this.corSenkai : 0xfff1a8;
    g.lineStyle(REGRA.larguraCorte*2, cor, .28).lineBetween(p.dashIni.x, p.dashIni.y - 12, p.x, p.y - 12);
    g.fillStyle(cor, .35).fillCircle(cx, cy - 12, REGRA.alcanceSocoFinal);
    this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
    this.particulas.setParticleTint(cor); this.particulas.explode(12, cx, cy - 12);
  },

  // Um acerto do dash cortante (cada inimigo só leva um por dash).
  golpeDoCorte(e){
    const p = this.p, c = p.cortante;
    if (!e.s.visible || c.atingidos.has(e) || e.fase === 'pulando') return;
    c.atingidos.add(e);
    const arma = this.itemEquipado(), bonus = arma && arma.bonusDano ? arma.bonusDano : 0;
    const base = Math.round((REGRA.danoBase(this.h.F) + bonus) * (this.h.multDano || 1) * (c.senkai ? REGRA.multRevestido : 1));
    const critico = Math.random() < REGRA.chanceCritico, dano = critico ? Math.round(base*REGRA.multCritico) : base;
    const cor = critico ? '#ffd34d' : c.senkai ? hex(this.corSenkai) : '#fff1a8';
    this.particulas.setParticleTint(c.senkai ? this.corSenkai : 0xfff1a8); this.particulas.explode(10, e.x, e.y - 16);
    this.ferirInimigo(e, dano, (critico ? 'CRÍTICO! ' : '') + dano, cor, false);
    if (e.vida > 0) this.atordoar(e, REGRA.atordoaDashCortante);
  },

  // Posição e animação do herói, seta de mira, arco do golpe e anel de descanso.
  desenharJogador(dt){
    const p = this.p;
    this.boneco.c.setPosition(p.x, p.y).setDepth(p.y).setAlpha(p.invul > 0 && p.dashT <= 0 && Math.floor(p.invul*12) % 2 ? .4 : 1);
    this.boneco.atualizar(dt, { anda: this._anda, vel: this._vel, ang: p.ang, golpe: p.golpe > 0 ? 1 - p.golpe/.18 : -1,
      agachado: p.agachado || p.descanso !== null, carregando: p.carga > 0, curando: p.curaT > 0, arma: this.itemEquipado() ? this.itemEquipado().id : null,
      energizado: p.energizado && (p.tEnergia > 1 || Math.floor(p.tEnergia*10) % 2 === 0) });
    this.seta.setPosition(p.x + Math.cos(p.ang)*26, p.y - 16 + Math.sin(p.ang)*22).setRotation(p.ang).setDepth(p.y + 1);
    this.arco.clear();
    if (p.descanso !== null) {
      const f = p.descanso / REGRA.descansoCampo;
      this.arco.lineStyle(5, 0x0b141a, .8).strokeCircle(p.x, p.y - 56, 11);
      this.arco.lineStyle(4, 0xffd34d, 1).beginPath().arc(p.x, p.y - 56, 11, -Math.PI/2, -Math.PI/2 + f*Math.PI*2).strokePath();
    }
    if (p.tAtordoado > 0) for (let i = 0; i < 3; i++) {
      const a = this.agora*6 + i*2.09;
      this.arco.fillStyle(0xffd34d, 1).fillCircle(p.x + Math.cos(a)*14, p.y - 58 + Math.sin(a)*4, 3);
    }
    if (p.golpe > 0) {
      const a = 1 - p.golpe/.18;
      this.arco.fillStyle(p.revestido ? 0x7fe7ff : 0xffffff, .55*(1 - a*.6));
      this.arco.slice(p.x, p.y - 12, 54, p.ang - 1.15, p.ang - 1.15 + 2.3*Math.min(1, a*1.6 + .2), false); this.arco.fillPath();
    }
  },

  tomarDano(bruto, de){
    const p = this.p; if (p.invul > 0) return false;
    // no estado crítico por falta de Senkai, o herói leva o dobro de dano
    const mult = p.reservaAtiva ? REGRA.multDanoCritico : 1;
    const dano = Math.max(1, Math.round(bruto * mult * (1 - this.h.R*REGRA.reducaoPorR)));
    if (p.descanso !== null) { p.descanso = null; this.texto(p.x, p.y - 70, 'Descanso interrompido!', '#ff8fa3'); }
    if (p.carga > 0) { p.carga = 0; this.texto(p.x, p.y - 70, 'Concentração interrompida', '#8fa7ad'); }
    if (p.curaT > 0) { p.curaT = 0; this.texto(p.x, p.y - 84, 'Cura interrompida!', '#ff8fa3'); }
    p.vida -= dano; p.invul = .8; p.ultimoCombate = this.agora; p.acumulo = 0;
    const dx = p.x - de.x, dy = p.y - de.y, d = Math.hypot(dx, dy) || 1; p.kx = dx/d*280; p.ky = dy/d*280;
    this.texto(p.x, p.y - 44, '-' + dano + (mult > 1 ? ' (x2)' : ''), mult > 1 ? '#ff2a3a' : '#ff6b6b'); this.cameras.main.shake(120, .006); this.piscarTela('#ff2a3a');
    if (p.vida <= 0) { p.vida = 0; this.fimDeJogo('Você desmaiou: a vida chegou a zero.'); }
    return true;
  },

  descansar(){
    this.interromperCura('Cura interrompida pelo descanso');
    this.estado = 'cena'; this.cameras.main.fadeOut(400, 10, 6, 4);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const p = this.p; p.vida = this.h.vida; p.sk = this.h.sk; p.reservaAtiva = false; p.reserva = 0; p.st = REGRA.staminaMax; p.descanso = null;
      this.cameras.main.fadeIn(500); this.estado = 'jogando'; this.texto(p.x, p.y - 50, 'Descansou', '#ffd34d');
    });
  },

  fimDeJogo(motivo){
    if (this.estado === 'fim') return;
    this.estado = 'fim'; $('fimMotivo').textContent = motivo; $('fim').classList.add('on');
    this.tweens.add({ targets: this.boneco.c, angle: 90, alpha: .5, duration: 400 });
  }
};
