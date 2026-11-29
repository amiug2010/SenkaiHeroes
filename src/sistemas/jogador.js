import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { $ } from '../util.js';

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
    if (this.dash && J(k.Q) && p.dashT <= 0 && p.dashCd <= 0 && p.descanso === null) {
      if (p.st >= REGRA.custoDash) {
        const a = anda ? Math.atan2(my, mx) : p.ang;
        p.dvx = Math.cos(a)*REGRA.velDash; p.dvy = Math.sin(a)*REGRA.velDash;
        p.dashT = REGRA.duracaoDash; p.dashCd = .35; p.st -= REGRA.custoDash; p.tSt = 0; p.invul = Math.max(p.invul, REGRA.duracaoDash);
      } else this.texto(p.x, p.y - 48, 'Sem stamina', '#9fb8bf');
    }
    if (this.mouseAtivo) this.mirar(); else if (anda) p.ang = Math.atan2(my, mx);
    this._anda = false;
    if (p.dashT > 0) {
      p.dashT -= dt;
      const nx = p.x + p.dvx*dt, ny = p.y + p.dvy*dt;
      if (this.inimigos.some(e => e.s.visible && Math.hypot(nx - e.x, ny - e.y) < p.r + e.r)) p.dashT = 0; // inimigo no caminho para o dash
      else this.mover(p, p.dvx*dt, p.dvy*dt);
      const fant = this.add.image(p.x, p.y + 2, this.heroiId, this.boneco.corpo.frame.name).setOrigin(.5, 1)
        .setFlipX(this.boneco.corpo.flipX).setAlpha(.4).setTint(this.corSenkai).setDepth(p.y - 2);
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
    if (J(k.J)) this.atacar();
    if (J(k.SPACE)) this.concentrar();
    if (J(k.F)) this.iniciarCura();
    this.atualizarCura(dt);
    if (p.carga > 0) { p.carga -= dt; if (p.carga <= 0) this.resolverCarga(); }
    if (p.energizado) { p.tEnergia -= dt; if (p.tEnergia <= 0) { p.energizado = false; this.texto(p.x, p.y - 60, 'O Senkai se dissipou (2 sk perdidos)', '#8fa7ad'); } }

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
    if (p.golpe > 0) {
      const a = 1 - p.golpe/.18;
      this.arco.fillStyle(p.revestido ? 0x7fe7ff : 0xffffff, .55*(1 - a*.6));
      this.arco.slice(p.x, p.y - 12, 54, p.ang - 1.15, p.ang - 1.15 + 2.3*Math.min(1, a*1.6 + .2), false); this.arco.fillPath();
    }
  },

  tomarDano(bruto, de){
    const p = this.p; if (p.invul > 0) return;
    const dano = Math.max(1, Math.round(bruto * (1 - this.h.R*REGRA.reducaoPorR)));
    if (p.descanso !== null) { p.descanso = null; this.texto(p.x, p.y - 70, 'Descanso interrompido!', '#ff8fa3'); }
    if (p.carga > 0) { p.carga = 0; this.texto(p.x, p.y - 70, 'Concentração interrompida', '#8fa7ad'); }
    if (p.curaT > 0) { p.curaT = 0; this.texto(p.x, p.y - 84, 'Cura interrompida!', '#ff8fa3'); }
    p.vida -= dano; p.invul = .8; p.ultimoCombate = this.agora; p.acumulo = 0;
    const dx = p.x - de.x, dy = p.y - de.y, d = Math.hypot(dx, dy) || 1; p.kx = dx/d*280; p.ky = dy/d*280;
    this.texto(p.x, p.y - 44, '-' + dano, '#ff6b6b'); this.cameras.main.shake(120, .006); this.piscarTela('#ff2a3a');
    if (p.vida <= 0) { p.vida = 0; this.fimDeJogo('Você desmaiou: a vida chegou a zero.'); }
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
