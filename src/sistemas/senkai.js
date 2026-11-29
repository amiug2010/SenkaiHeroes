import { REGRA } from '../regras.js';

// Regras do Senkai: estado crítico, tolerância, gasto, recuperação e concentração nas mãos.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaSenkai = {
  critico(){ return this.p.reservaAtiva || this.p.vida < REGRA.vidaCritica; },

  podeUsar(custo){
    const tol = this.h.semTolerancia ? 0 : REGRA.tolerancia;
    const disp = this.p.reservaAtiva ? this.p.reserva : this.p.sk;
    return disp >= custo - tol - 1e-9;
  },

  gastarSenkai(custo){
    const p = this.p; p.ultimoCombate = this.agora; p.acumulo = 0;
    if (!p.reservaAtiva) {
      const falta = Math.max(0, custo - p.sk);
      p.sk = Math.max(0, p.sk - custo);
      if (p.sk <= 1e-6) { p.sk = 0; p.reservaAtiva = true; p.reserva = this.h.sk*REGRA.reservaPct - falta; }
    } else p.reserva -= custo;
    if (p.reservaAtiva && p.reserva <= 1e-6) { p.reserva = 0; this.fimDeJogo('O Senkai reserva acabou.'); }
  },

  ganharSenkai(q){
    const p = this.p;
    if (p.reservaAtiva) { // no crítico, a recuperação só enche a reserva
      p.reserva = Math.min(this.h.sk*REGRA.reservaPct, p.reserva + q); // só o descanso tira do estado crítico
    } else p.sk = Math.min(this.h.sk, p.sk + q);
  },

  // Espaço: concentrar o Senkai nas mãos (50% de chance)
  concentrar(){
    const p = this.p;
    if (p.carga > 0 || p.descanso !== null) return;
    if (!this.senkai) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (p.energizado) { this.texto(p.x, p.y - 56, 'O Senkai já está nas suas mãos', '#9fb8bf'); return; }
    if (!this.podeUsar(REGRA.custoSoco)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.carga = REGRA.tempoConcentrar;
  },

  resolverCarga(){
    const p = this.p, cor = '#' + this.corSenkai.toString(16).padStart(6, '0');
    if (Math.random() < REGRA.chanceConcentrar) { this.gastarSenkai(REGRA.custoSoco); if (this.estado === 'fim') return; p.energizado = true; p.tEnergia = REGRA.duracaoSenkaiMaos; this.texto(p.x, p.y - 60, 'Senkai concentrado!', cor);
      this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(10, p.x, p.y - 20); }
    else { this.texto(p.x, p.y - 60, 'O Senkai escapou (-1 sk)', '#8fa7ad'); this.gastarSenkai(REGRA.custoFalha); }
  },

  // Recuperação de Senkai e aviso de estado crítico.
  atualizarSenkai(dt){
    const p = this.p;
    if (this.senkai && (p.reservaAtiva || p.sk < this.h.sk) && this.agora - p.ultimoCombate >= REGRA.esperaRecuperacao) {
      const intervalo = this.critico() ? REGRA.intervaloCritico : REGRA.intervaloRecuperacao;
      this.ganharSenkai(dt / intervalo); // sobe aos poucos, sem degraus
    }
    const crit = this.critico();
    if (crit && !p.eraCritico) this.texto(p.x, p.y - 56, 'Estado crítico!', '#ff8fa3');
    p.eraCritico = crit;

  }
};
