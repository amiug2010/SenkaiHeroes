import { FALAS_TREINO } from '../dados/npcs.js';

// Tutorial com o Robson: libera o Senkai, o dash e a cura de Senkai.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaTutorial = {
  liberarSenkai(){
    this.senkai = true; this.tutorial = 1; this.p.sk = this.h.sk; this.conquistar('senkai');
    this.faixa('Senkai desbloqueado! Soco de Senkai: aperte Espaço e o ataque juntos (até 0,1 s de diferença). Segurar Espaço defende (block).', 6500);
  },

  concluirTutorial(){
    this.tutorial = 2;
    this.particulas.setParticleTint(0x7fe7ff); this.particulas.explode(24, this.esp.x, this.esp.y - 30);
    const robson = this.npcs.find(n => n.id === 'robson');
    this.time.delayedCall(700, () => { if (this.estado === 'jogando') this.falar(robson, FALAS_TREINO.fim, () => this.liberarDash()); });
  },

  liberarDash(){
    this.dash = true; this.conquistar('dash');
    this.faixa('Dash desbloqueado! Botão direito: dash na direção do cursor (gasta stamina). O dash cortante se aprende num treino com o Robson.', 5000);
  },

  liberarCura(){
    this.cura = true; this.tutorial = 3; this.conquistar('cura');
    this.faixa('Cura de Senkai desbloqueada! Segure Q: cada 1 sk vira 5 de vida (1 sk por segundo). Funciona até com o Senkai zerado.', 5000);
  }
};
