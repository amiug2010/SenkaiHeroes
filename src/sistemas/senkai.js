import { $ } from '../util.js';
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
    if (p.carga > 0 || p.descanso !== null || p.curaT > 0) return;
    if (!this.senkai) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (p.energizado) { this.texto(p.x, p.y - 56, 'O Senkai já está nas suas mãos', '#9fb8bf'); return; }
    const item = this.itemEquipado();
    if (item && item.arma) { this.texto(p.x, p.y - 56, 'Não dá para revestir com Senkai segurando uma arma', '#9fb8bf'); return; }
    if (!this.podeUsar(REGRA.custoSoco)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.carga = REGRA.tempoConcentrar;
  },

  resolverCarga(){
    const p = this.p, cor = '#' + this.corSenkai.toString(16).padStart(6, '0');
    if (Math.random() < REGRA.chanceConcentrar) { this.gastarSenkai(REGRA.custoSoco); if (this.estado === 'fim') return; p.energizado = true; p.tEnergia = REGRA.duracaoSenkaiMaos; this.texto(p.x, p.y - 60, 'Senkai concentrado!', cor);
      this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(10, p.x, p.y - 20);
      // os cantos da tela piscam na cor do Senkai, para ficar claro que deu certo
      const fl = $('flashSenkai'); fl.style.setProperty('--cor', cor); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); }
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

  },

  // F: cura de Senkai — gasta 3 sk aos poucos durante 3 s e devolve 20 de vida no mesmo ritmo.
  iniciarCura(){
    const p = this.p;
    if (p.curaT > 0 || p.carga > 0 || p.descanso !== null) return;
    if (!this.cura) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (this.critico()) { this.texto(p.x, p.y - 56, 'No estado crítico, só descansando', '#ff8fa3'); return; }
    if (p.vida >= this.h.vida) { this.texto(p.x, p.y - 56, 'Vida cheia', '#9fb8bf'); return; }
    if (!this.podeUsar(REGRA.custoCura)) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.curaT = REGRA.duracaoCura; p.curado = 0; p.tFagulha = 0;
  },

  interromperCura(msg){
    const p = this.p; if (!p || p.curaT <= 0) return;
    p.curaT = 0; this.texto(p.x, p.y - 84, msg || 'Cura interrompida!', '#ff8fa3');
  },

  atualizarCura(dt){
    const p = this.p;
    if (p.curaT <= 0) return;
    const q = Math.min(dt, p.curaT), f = q/REGRA.duracaoCura;
    p.curaT -= q;
    this.gastarSenkai(REGRA.custoCura*f);
    if (this.estado === 'fim') return;
    const ganho = Math.min(REGRA.vidaCura*f, this.h.vida - p.vida);
    p.vida += ganho; p.curado += ganho;
    p.tFagulha -= dt;
    if (p.tFagulha <= 0) { p.tFagulha = .12; this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(3, p.x + (Math.random() - .5)*20, p.y - 10 - Math.random()*20); }
    if (p.reservaAtiva) { p.curaT = 0; this.texto(p.x, p.y - 70, 'O Senkai acabou', '#ff8fa3'); }
    else if (p.vida >= this.h.vida && p.curaT > 0) { p.curaT = 0; this.texto(p.x, p.y - 70, 'Vida cheia', '#8dff9a'); }   // para de gastar Senkai
    if (p.curaT <= 0) this.texto(p.x, p.y - 60, '+' + Math.round(p.curado) + ' de vida', '#8dff9a');
  }
};
