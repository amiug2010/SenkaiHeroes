import Phaser from 'phaser';
import { som } from '../audio/efeitos.js';

// Arco do Gatovei: atira flechas em linha reta (a técnica "Arremesso preciso" também faz a flecha curvar atrás do inimigo).
// As flechas se compram no Armeiro (pacote de 30). O Gatovei do computador nunca fica sem flechas.
// Flecha e superball: o Gatovei acerta 90% das vezes; os outros heróis, 60% (chanceAcertoProjetil).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const ARCO = {
  vel: 512,             // px/s (20% mais devagar que os 640 de antes)
  alcance: 304,         // distância máxima (20% menor que os 380 de antes)
  recarga: .6,          // segundos entre uma flecha e outra
  multDano: .7,         // dano da flecha: 70% do golpe com o arco na mão (30% menos que antes)
  chanceGatovei: .9,    // o Gatovei acerta 90% (flecha e superball)
  chanceOutros: .6,     // os outros heróis, 60%
  curva: 4.3*.8,        // arremesso preciso: quanto a flecha vira por segundo (20% a menos)
  pacote: 30, precoPacote: 10,   // flechas na loja do Armeiro
};

// Chance de a flecha ou a superball acertar, conforme quem atirou.
export const chanceAcertoProjetil = heroi => heroi === 'gatovei' ? ARCO.chanceGatovei : ARCO.chanceOutros;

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
    const f = { x, y, vx: Math.cos(a)*ARCO.vel, vy: Math.sin(a)*ARCO.vel, andou: 0, jog: this.jogAtivo || 0, heroi: this.heroiId, alvo: alvoPrec,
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
          if (Math.random() >= chanceAcertoProjetil(f.heroi)) {   // errou: passa raspando e segue
            (f.passou || (f.passou = new Set())).add(e); this.texto(e.x, e.y - e.r*2 - 8, 'Errou!', '#c9d4d8'); continue;
          }
          this.comJogador(f.jog, () => { this.ferirInimigo(e, f.dano, String(f.dano), f.preciso ? '#ffd34d' : '#ff8f8f', true); this.p.ultimoCombate = this.agora; });
          fim = true; break;
        }
      }
      // macacos: a flecha acerta o macaco lá no alto da árvore (mirando no pé da árvore ou nele mesmo) e ele despenca
      if (!fim) for (const m of this.macacos || []) {
        if (!m.vivo || (f.passou && f.passou.has(m))) continue;
        const o = m.arvore, perto = Math.hypot(o.x - f.x, (o.y - 14) - f.y) < o.r + 10 || Math.hypot(m.x - f.x, (m.y - 10) - f.y) < 22;
        if (!perto) continue;
        if (Math.random() >= chanceAcertoProjetil(f.heroi)) { (f.passou || (f.passou = new Set())).add(m); this.texto(m.x, m.y - 30, 'Errou!', '#c9d4d8'); continue; }
        this.comJogador(f.jog, () => { this.derrubarMacaco(m, f.vx); this.p.ultimoCombate = this.agora; });
        fim = true; break;
      }
      if (fim) { this.particulas.setParticleTint(0xc9a46a); this.particulas.explode(3, f.x, f.y); f.spr.destroy(); L.splice(i, 1); }
    }
  },
};
