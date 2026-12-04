import { estaEditandoBotoes } from '../ui/toque.js';

// HUD transparente: quando o herói chega na beira do mapa e passa por baixo de uma parte da HUD
// (vida, minimapa, botões do celular...), essa parte fica translúcida enquanto ele estiver ali.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// partes da HUD que podem cobrir o herói (cada botão do celular conta separado)
const PARTES = '#hud, #hud2, #estado, #minimapa, #itens, #itens2, #habilidades, #habilidades2, #atalhos, #atalhos2, #joy, #toque .bt';
const FOLGA = 10;          // px de tela: começa a clarear um pouco antes de o herói entrar embaixo
const INTERVALO = .1;      // s entre uma conferida e outra

export const sistemaHudTransparente = {
  hudTranslucido(){
    const agora = performance.now()/1000;
    if (agora - (this.tHudTransp || 0) < INTERVALO) return;
    this.tHudTransp = agora;
    const els = this.elsHudTransp || (this.elsHudTransp = [...document.querySelectorAll(PARTES)]);
    for (const el of els) el.classList.add('hudSuave');
    const ativo = (this.estado === 'jogando' || this.estado === 'dialogo') && !estaEditandoBotoes() && !this.scene.isPaused();
    const caixas = ativo ? this.caixasHerois() : [];
    for (const el of els) {
      let cobre = false;
      if (caixas.length && el.offsetParent !== null) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height) cobre = caixas.some(c => c.x1 > r.left && c.x0 < r.right && c.y1 > r.top && c.y0 < r.bottom);
      }
      el.classList.toggle('sobHeroi', cobre);
    }
  },

  // retângulos (na tela) dos heróis das pessoas que jogam aqui (os aliados do computador não contam)
  caixasHerois(){
    const canvas = this.game.canvas; if (!canvas) return [];
    const rc = canvas.getBoundingClientRect(), ex = rc.width/this.scale.width, ey = rc.height/this.scale.height;
    const L = [];
    const caixa = (cam, p) => {
      if (!cam || !p || p.morto) return;
      const v = cam.worldView, z = cam.zoom;
      const tx = wx => rc.left + (cam.x + (wx - v.x)*z)*ex, ty = wy => rc.top + (cam.y + (wy - v.y)*z)*ey;
      L.push({ x0: tx(p.x - 16) - FOLGA, x1: tx(p.x + 16) + FOLGA, y0: ty(p.y - 60) - FOLGA, y1: ty(p.y + 4) + FOLGA });
    };
    if (this.ehConvidado && this.ehConvidado()) { caixa(this.cameras.main, this.p); return L; }
    const humanos = this.humanos ? this.humanos() : [0];
    for (const i of humanos) {
      const d = this.dadosJogador(i); if (!d) continue;
      if (this.jogadores && this.jogadores[i] && this.jogadores[i].remoto) continue;   // (convidado do online: a HUD dele está na tela dele)
      const cam = this.telaDividida && i === 1 && this.cam2 ? this.cam2 : this.cameras.main;
      caixa(cam, d.p);
    }
    return L;
  },
};
