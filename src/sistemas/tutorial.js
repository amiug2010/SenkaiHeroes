import { FALAS_ERIK } from '../dados/npcs.js';

// Tutorial com o Erik: libera o Senkai e o dash.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaTutorial = {
  liberarSenkai(){
    this.senkai = true; this.tutorial = 1; this.p.sk = this.h.sk;
    this.faixa('Senkai desbloqueado! Espaço: concentrar o Senkai nas mãos (50%). Concentrar gasta 2 sk; com as mãos brilhando, ataque para dar um soco de Senkai.', 6000);
  },

  concluirTutorial(){
    this.tutorial = 2;
    this.particulas.setParticleTint(0x7fe7ff); this.particulas.explode(24, this.esp.x, this.esp.y - 30);
    const erik = this.npcs.find(n => n.id === 'erik');
    this.time.delayedCall(700, () => { if (this.estado === 'jogando') this.falar(erik, FALAS_ERIK.fim, () => this.liberarDash()); });
  },

  liberarDash(){
    this.dash = true;
    this.faixa('Dash desbloqueado! Q: dash (gasta stamina, não gasta Senkai)', 4500);
  }
};
