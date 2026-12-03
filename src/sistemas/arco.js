import Phaser from 'phaser';
import { som } from '../audio/efeitos.js';

// Arco do Gatovei: atira flechas em linha reta (a técnica "Arremesso preciso" também faz a flecha curvar atrás do inimigo).
// As flechas se compram no Armeiro (pacote de 30). O Gatovei do computador nunca fica sem flechas.
// Flecha e superball acertam 80% das vezes (ARCO.chanceAcerto).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const ARCO = {
  vel: 640,             // px/s
  alcance: 380,         // distância máxima
  recarga: .6,          // segundos entre uma flecha e outra
  multDano: 1,          // dano da flecha: igual ao golpe com o arco na mão
  chanceAcerto: .8,     // 80% acerta; 20% passa raspando
  curva: 4.3,           // arremesso preciso: quanto a flecha vira por segundo
  pacote: 30, precoPacote: 10,   // flechas na loja do Armeiro
};

export const sistemaArco = {
  alcanceArco(){ return ARCO.alcance; },

  // Atira (chamado no golpe com o arco na mão). Devolve false se não tinha flecha.
  dispararFlecha(){
    const p = this.p, bot = this.ehBot && this.ehBot();
    if (!bot && !(this.flechas > 0)) {
      if (!(this.agora - (p.tAvisoFlecha ?? -9) < 1.5)) { p.tAvisoFlecha = this.agora; this.texto(p.x, p.y - 60, 'Sem flechas! Compre no Armeiro', '#ff8f8f'); som('falhou'); }
      return false;
    }
    if (!bot) { this.flechas--; this.desenharItens && this.desenharItens(); }
    const alvoPrec = p.preciso > 0 && this.alvoPreciso ? this.alvoPreciso(p.ang) : null;
    const a = p.ang, x = p.x + Math.cos(a)*16, y = p.y - 16 + Math.sin(a)*10;
    const f = { x, y, vx: Math.cos(a)*ARCO.vel, vy: Math.sin(a)*ARCO.vel, andou: 0, jog: this.jogAtivo || 0, alvo: alvoPrec,
      dano: Math.round(this.danoGolpe(false)*ARCO.multDano), preciso: p.preciso > 0,
      spr: this.add.image(x, y, 'flechaHeroi').setDepth(90001).setRotation(a) };
    (this.flechasNoAr || (this.flechasNoAr = [])).push(f);
    som('flecha');
    return true;
  },

  atualizarFlechas(dt){
    const L = this.flechasNoAr; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i];
      if (f.preciso && f.alvo && f.alvo.s && f.alvo.s.visible) {   // arremesso preciso: curva atrás do alvo
        const alvo = Math.atan2(f.alvo.y - 14 - f.y, f.alvo.x - f.x), atual = Math.atan2(f.vy, f.vx);
        const giro = Math.max(-ARCO.curva*dt, Math.min(ARCO.curva*dt, Phaser.Math.Angle.Wrap(alvo - atual)));
        f.vx = Math.cos(atual + giro)*ARCO.vel; f.vy = Math.sin(atual + giro)*ARCO.vel;
      }
      const x0 = f.x, y0 = f.y;
      f.x += f.vx*dt; f.y += f.vy*dt; f.andou += ARCO.vel*dt;
      f.spr.setPosition(f.x, f.y).setRotation(Math.atan2(f.vy, f.vx)).setDepth(f.y + 30);
      let fim = f.andou >= ARCO.alcance*(f.preciso ? 1.5 : 1) || (this.paredeBola && this.paredeBola(f.x, f.y)) || (this.cruzaBarreira && this.cruzaBarreira(x0, y0, f.x, f.y));
      if (!fim) {
        for (const e of this.inimigos) {
          if (!e.s.visible || e.fase === 'dormindo' || e.fase === 'transformando' || (f.passou && f.passou.has(e))) continue;
          if (Math.hypot(e.x - f.x, (e.y - 14) - f.y) > e.r + 8) continue;
          if (Math.random() >= ARCO.chanceAcerto) {   // 20%: passa raspando e segue
            (f.passou || (f.passou = new Set())).add(e); this.texto(e.x, e.y - e.r*2 - 8, 'Errou!', '#c9d4d8'); continue;
          }
          this.comJogador(f.jog, () => { this.ferirInimigo(e, f.dano, String(f.dano), f.preciso ? '#ffd34d' : '#ff8f8f', true); this.p.ultimoCombate = this.agora; });
          fim = true; break;
        }
      }
      if (fim) { this.particulas.setParticleTint(0xc9a46a); this.particulas.explode(3, f.x, f.y); f.spr.destroy(); L.splice(i, 1); }
    }
  },
};
