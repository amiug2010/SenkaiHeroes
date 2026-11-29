import { REGRA } from '../regras.js';
import { hex } from '../util.js';

// Regras do Senkai: estado crítico, tolerância, gasto, recuperação e concentração nas mãos.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaSenkai = {
  critico(){ return this.p.reservaAtiva || this.p.vida < REGRA.vidaCritica; },

  podeUsar(custo){
    const tol = this.h.semTolerancia ? 0 : REGRA.tolerancia;
    const disp = this.p.reservaAtiva ? this.p.reserva : this.p.sk;
    return disp >= custo - tol - 1e-9;
  },

  // Cura e revestimento podem passar do Senkai que você tem: a falta sai da reserva (estado crítico),
  // desde que a reserva fique com pelo menos 0,1 sk. O Xeno não tem essa folga: precisa do custo inteiro.
  podeUsarComReserva(custo){
    const p = this.p;
    if (this.h.semTolerancia) return (p.reservaAtiva ? p.reserva : p.sk) >= custo - 1e-9;
    const sobra = p.reservaAtiva ? p.reserva - custo : p.sk + this.h.sk*REGRA.reservaPct - custo;
    return sobra >= REGRA.sobraReserva - 1e-9;
  },

  gastarSenkai(custo){
    const p = this.p; p.ultimoCombate = this.agora; p.acumulo = 0;
    if (!p.reservaAtiva) {
      const falta = Math.max(0, custo - p.sk);
      p.sk = Math.max(0, p.sk - custo);
      if (p.sk <= 1e-6) { p.sk = 0; p.reservaAtiva = true; p.reserva = this.h.sk*REGRA.reservaPct - falta; }
    } else p.reserva -= custo;
    if (p.reservaAtiva && p.reserva <= 1e-6) {
      if (this.semMorte) { p.reserva = .1; return; }   // depois que o skinwalker vira quimera, o Senkai fica em 0,1
      p.reserva = 0; this.fimDeJogo('O Senkai reserva acabou.');
    }
  },

  ganharSenkai(q){
    const p = this.p;
    if (p.reservaAtiva) { // no crítico, a recuperação só enche a reserva
      p.reserva = Math.min(this.h.sk*REGRA.reservaPct, p.reserva + q); // sai do crítico descansando, ou sozinho depois de 10 s
    } else p.sk = Math.min(this.h.sk, p.sk + q);
  },

  // Espaço: concentrar o Senkai nas mãos (50% de chance)
  concentrar(){
    const p = this.p;
    if (p.carga > 0 || p.descanso !== null || p.curaT > 0 || this.heroiPreso()) return;
    if (!this.senkai) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (p.energizado) { this.texto(p.x, p.y - 56, 'O Senkai já está nas suas mãos', '#9fb8bf'); return; }
    const item = this.itemEquipado();
    if (item && item.arma) { this.texto(p.x, p.y - 56, 'Não dá para revestir com Senkai segurando uma arma', '#9fb8bf'); return; }
    if (!this.podeUsarComReserva(REGRA.custoSoco)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.carga = REGRA.tempoConcentrar;
  },

  resolverCarga(){
    const p = this.p, cor = hex(this.corSenkai);
    if (Math.random() < REGRA.chanceConcentrar) { this.gastarSenkai(REGRA.custoSoco); if (this.estado === 'fim') return; p.energizado = true; p.tEnergia = REGRA.duracaoSenkaiMaos; this.texto(p.x, p.y - 60, 'Senkai concentrado!', cor);
      this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(10, p.x, p.y - 20);
      this.piscarTela('#4dff7c', 'duplo'); }
    else { this.texto(p.x, p.y - 60, 'O Senkai escapou (-1 sk)', '#8fa7ad'); this.gastarSenkai(REGRA.custoFalha); }
  },

  // Segundos até o Senkai voltar a recuperar: 5 s sem atacar nem levar dano
  // (o Xeno, por causa da restrição dele, precisa só de 2 s sem levar dano).
  faltaRecuperar(){
    const p = this.p, h = this.h;
    return h.esperaSoDano ? h.esperaSoDano - (this.agora - p.ultimoDano) : REGRA.esperaRecuperacao - (this.agora - p.ultimoCombate);
  },

  // Recuperação de Senkai e aviso de estado crítico.
  atualizarSenkai(dt){
    const p = this.p;
    if (this.senkai && (p.reservaAtiva || p.sk < this.h.sk) && this.faltaRecuperar() <= 0) {
      const intervalo = this.critico() ? REGRA.intervaloCritico : REGRA.intervaloRecuperacao;
      this.ganharSenkai(dt / intervalo); // sobe aos poucos, sem degraus
    }
    // estado crítico por falta de Senkai: depois de 10 s sem levar dano, volta ao normal (a reserva vira o Senkai de novo)
    // (o contador zera em tomarDano)
    if (p.reservaAtiva) {
      p.tCritSk = (p.tCritSk || 0) + dt;
      if (p.tCritSk >= REGRA.duracaoCriticoSenkai) {
        p.reservaAtiva = false; p.sk = Math.min(this.h.sk, p.reserva); p.reserva = 0; p.tCritSk = 0;
        this.texto(p.x, p.y - 56, 'O Senkai voltou ao normal', '#8ff0ff');
      }
    } else p.tCritSk = 0;
    const crit = this.critico();
    if (crit && !p.eraCritico) this.texto(p.x, p.y - 56, 'Estado crítico!', '#ff8fa3');
    p.eraCritico = crit;

  },

  // Q: cura de Senkai — gasta 3 sk aos poucos durante 3 s e devolve 20 de vida no mesmo ritmo.
  iniciarCura(){
    const p = this.p;
    if (p.curaT > 0 || p.carga > 0 || p.descanso !== null || this.heroiPreso()) return;
    if (!this.cura) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (this.critico()) { this.texto(p.x, p.y - 56, 'No estado crítico, só descansando', '#ff8fa3'); return; }
    if (p.vida >= this.h.vida) { this.texto(p.x, p.y - 56, 'Vida cheia', '#9fb8bf'); return; }
    if (!this.podeUsarComReserva(REGRA.custoCura)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.curaT = REGRA.duracaoCura; p.curado = 0; p.tFagulha = 0;
  },

  interromperCura(msg){
    const p = this.p; if (!p || p.curaT <= 0) return;
    p.curaT = 0; this.texto(p.x, p.y - 84, msg || 'Cura interrompida!', '#ff8fa3');
  },

  atualizarCura(dt){
    const p = this.p;
    if (p.curaT <= 0) return;
    const q = Math.min(dt, p.curaT), f = q/REGRA.duracaoCura, custo = REGRA.custoCura*f;
    // a cura pode continuar dentro do estado crítico, mas nunca deixa a reserva abaixo de 0,1 sk
    if (p.reservaAtiva && p.reserva - custo < REGRA.sobraReserva) { p.curaT = 0; this.texto(p.x, p.y - 70, 'O Senkai acabou', '#ff8fa3'); this.texto(p.x, p.y - 50, '+' + Math.round(p.curado) + ' de vida', '#8dff9a'); return; }
    p.curaT -= q;
    this.gastarSenkai(custo);
    if (this.estado === 'fim') return;
    const ganho = Math.min(REGRA.vidaCura*f, this.h.vida - p.vida);
    p.vida += ganho; p.curado += ganho;
    p.tFagulha -= dt;
    if (p.tFagulha <= 0) { p.tFagulha = .12; this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(3, p.x + (Math.random() - .5)*20, p.y - 10 - Math.random()*20); }
    if (p.vida >= this.h.vida && p.curaT > 0) { p.curaT = 0; this.texto(p.x, p.y - 70, 'Vida cheia', '#8dff9a'); }   // para de gastar Senkai
    if (p.curaT <= 0) this.texto(p.x, p.y - 60, '+' + Math.round(p.curado) + ' de vida', '#8dff9a');
  }
};
