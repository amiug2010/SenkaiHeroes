import { BA, T } from '../mundo/constantes.js';
import { $ } from '../util.js';

// Chefe Lobo Gigante: dormir, acordar, investida avisada e uivo que chama lobos.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaChefe = {
  criarChefe(){
    const e = this.chefe = this.adicionarInimigo('chefe', 'arena', BA.x*T + 16, BA.y*T + 16);
    e.fase = 'dormindo'; e.tFase = 0; e.tAtaque = 0; e.uivou = false; e.s.setTint(0x8890a8);
    this.zzz = this.add.text(e.x + 30, e.y - 80, 'Z z z', { fontFamily: 'Chakra Petch, sans-serif', fontSize: '18px', color: '#cfe3ea', stroke: '#0b141a', strokeThickness: 4 }).setDepth(90003);
    this.tweens.add({ targets: this.zzz, y: e.y - 92, alpha: .4, duration: 1200, yoyo: true, repeat: -1 });
  },

  acordarChefe(e){
    if (e.fase !== 'dormindo') return;
    e.fase = 'acordando'; e.tFase = 1.2; e.s.clearTint(); this.zzz.destroy();
    this.cameras.main.shake(700, .01); this.texto(e.x, e.y - 90, 'GRRRAAAU!', '#ff8fa3');
    this.faixa('O Lobo Gigante despertou!', 2500); $('chefe').classList.add('on');
  },

  movimentoChefe(e, dt, dx, dy, d){
    const p = this.p; let vx = 0, vy = 0;
    if (e.fase === 'dormindo') { if (Math.hypot(p.x/T - BA.x, p.y/T - BA.y) < 8) this.acordarChefe(e); return [0, 0]; }
    e.tFase -= dt;
    if (e.fase === 'acordando' || e.fase === 'uivando') { if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = 2; } return [0, 0]; }
    if (!e.uivou && e.vida < e.max/2) {
      e.uivou = true; e.fase = 'uivando'; e.tFase = 1.3; this.texto(e.x, e.y - 90, 'AUUUUU!', '#ffd34d'); this.cameras.main.shake(500, .008);
      for (let i = 0; i < 3; i++) { const a = i*2.1; this.adicionarInimigo('lobo', 'arena', e.x + Math.cos(a)*90, e.y + Math.sin(a)*90); }
      return [0, 0];
    }
    if (e.fase === 'cacando') {
      vx = dx/d*e.M.vel; vy = dy/d*e.M.vel; e.tAtaque -= dt;
      if (e.tAtaque <= 0 && d < 380) { e.fase = 'preparando'; e.tFase = .7; e.dir = Math.atan2(dy, dx); }
    } else if (e.fase === 'preparando') {
      e.s.setTint(Math.floor(e.tFase*10) % 2 ? 0xff6b6b : 0xffffff);
      if (e.tFase <= 0) { e.fase = 'investindo'; e.tFase = .5; e.s.clearTint(); }
    } else if (e.fase === 'investindo') {
      vx = Math.cos(e.dir)*e.M.velInvestida; vy = Math.sin(e.dir)*e.M.velInvestida;
      if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = 2.2 + Math.random()*1.5; }
    }
    return [vx, vy];
  }
};
