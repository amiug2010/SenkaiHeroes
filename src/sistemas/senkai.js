import { REGRA , reservaMax } from '../regras.js';
import { hex } from '../util.js';
import { toque } from '../ui/toque.js';

// Regras do Senkai: estado crítico, tolerância, gasto, recuperação e concentração nas mãos.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
// Kaiser cura quem estiver até essa distância dele
export const CURA_KAISER = { raio: 130, sozinho: 10, grupo: 5 };   // vida por sk

export const sistemaSenkai = {
  critico(){ return this.p.reservaAtiva || this.p.vida < REGRA.vidaCritica; },
  // Envenenado não se cura (nem com Senkai, nem com comida), a não ser em estado crítico. O antídoto continua valendo.
  venenoImpedeCura(q = this.p){ return q.veneno > 0 && !(q.reservaAtiva || q.vida < REGRA.vidaCritica); },
  avisoVenenoCura(){
    const p = this.p; if (this.agora - (p.tAvisoVenenoCura ?? -9) < 1.5) return;
    p.tAvisoVenenoCura = this.agora; this.texto(p.x, p.y - 56, 'Envenenado: só dá para se curar em estado crítico', '#8dff6a');
  },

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
    const sobra = p.reservaAtiva ? p.reserva - custo : p.sk + reservaMax(this.h) - custo;
    return sobra >= REGRA.sobraReserva - 1e-9;
  },

  // O Senkai pode ficar em 0 (e até um pouco abaixo) sem estado crítico. Quando passa de -0,1 sk,
  // o herói entra no estado crítico e o que faltou sai da reserva (10% do Senkai máximo).
  gastarSenkai(custo){
    const p = this.p; p.ultimoCombate = this.agora; p.acumulo = 0;
    if (!p.reservaAtiva) {
      p.sk -= custo;
      if (p.sk <= -REGRA.limiteCritico + 1e-9) { const falta = -p.sk; p.sk = 0; p.reservaAtiva = true; p.reserva = reservaMax(this.h) - falta; }
    } else p.reserva -= custo;
    if (p.reservaAtiva && p.reserva <= 1e-6) {
      if (this.semMorte || this.devInvencivel) { p.reserva = .1; return; }   // depois que o skinwalker vira quimera, o Senkai fica em 0,1
      p.reserva = 0; this.fimDeJogo('O Senkai reserva acabou.');
    }
  },

  ganharSenkai(q){
    const p = this.p;
    if (p.reservaAtiva) { // no crítico, a recuperação só enche a reserva
      p.reserva = Math.min(reservaMax(this.h), p.reserva + q); // sai do crítico descansando, ou sozinho depois de 10 s
    } else p.sk = Math.min(this.h.sk, p.sk + q);
  },

  // Espaço: concentrar o Senkai nas mãos (50% de chance)
  concentrar(){
    const p = this.p;
    if (p.carga > 0 || p.descanso !== null || p.curaT > 0 || this.heroiPreso()) return;
    if (this.feridaImpede()) return;
    if (this.noBoxe()) { this.texto(p.x, p.y - 56, 'No boxe só vale soco!', '#9fb8bf'); return; }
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

  // Segundos até o Senkai voltar a recuperar: 3,5 s sem atacar nem levar dano (o Xeno precisa de só 2 s).
  faltaRecuperar(){
    return (this.h.esperaRecuperacao ?? REGRA.esperaRecuperacao) - (this.agora - this.p.ultimoCombate);
  },

  // Recuperação de Senkai e aviso de estado crítico.
  atualizarSenkai(dt){
    const p = this.p;
    if (this.senkai && (p.reservaAtiva || p.sk < this.h.sk) && this.faltaRecuperar() <= 0 && !(p.curaT > 0)) {   // curando, o Senkai não recupera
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

  // Q (segurando): cura de Senkai. Cada 1 sk vira 5 de vida, à razão de 1 sk por segundo.
  // Funciona até com o Senkai zerado (entra no crítico e usa a reserva) e só para quando a reserva chega a 0,2 sk.
  // O Xeno, que não tem folga de Senkai, só cura enquanto tiver Senkai acima de zero.
  podeCurar(){
    const p = this.p;
    if (this.h.semTolerancia) return !p.reservaAtiva && p.sk > 1e-6;
    return !p.reservaAtiva || p.reserva > REGRA.sobraReservaCura + 1e-6;
  },

  iniciarCura(){
    const p = this.p;
    if (p.curaT > 0 || p.carga > 0 || p.descanso !== null || this.heroiPreso()) return;
    if (this.noBoxe()) { this.texto(p.x, p.y - 56, 'No boxe só vale soco!', '#9fb8bf'); return; }
    if (this.feridaImpede()) return;
    if (!this.cura) { this.texto(p.x, p.y - 56, 'Você ainda não sabe usar isso', '#9fb8bf'); return; }
    if (p.vida >= this.h.vida && !this.aliadosFeridos().length) { this.texto(p.x, p.y - 56, 'Vida cheia', '#9fb8bf'); return; }   // o Kaiser cura os aliados mesmo de vida cheia
    if (this.venenoImpedeCura() && !this.aliadosFeridos().length) { this.avisoVenenoCura(); return; }
    if (!this.podeCurar()) { this.texto(p.x, p.y - 56, 'Senkai insuficiente', '#9fb8bf'); return; }
    p.curaT = 1; p.curado = 0; p.tFagulha = 0;
  },

  // Fim da cura (soltou o Q, levou dano, vida cheia ou acabou o Senkai): mostra quanto curou.
  pararCura(msg, cor = '#ff8fa3'){
    const p = this.p; if (!p || p.curaT <= 0) return;
    p.curaT = 0;
    if (msg) this.texto(p.x, p.y - 84, msg, cor);
    if (p.curado >= 1) this.texto(p.x, p.y - 60, '+' + Math.round(p.curado) + ' de vida', '#8dff9a');
  },

  // Kaiser: aliados vivos e machucados perto dele (a cura dele também os alcança).
  aliadosFeridos(){
    if (this.heroiId !== 'kaiser' || !this.jogadores || this.modoPvp) return [];   // no PvP, o Kaiser só cura a si mesmo
    const p = this.p, l = [];
    for (let i = 0; i < this.jogadores.length; i++) {
      if (i === this.jogAtivo) continue;
      const d = this.dadosJogador(i), q = d.p;
      if (!q.morto && q.vida < d.h.vida && !this.venenoImpedeCura(q) && Math.hypot(q.x - p.x, q.y - p.y) < CURA_KAISER.raio) l.push(d);
    }
    return l;
  },

  interromperCura(msg){ this.pararCura(msg || 'Cura interrompida!'); },

  atualizarCura(dt){
    const p = this.p;
    if (p.curaT <= 0) return;
    if (!this.teclas.Q.isDown && !(toque.cura && this.toqueDaqui())) { this.pararCura(); return; }   // soltou o Q (ou o botão de cura)
    const xeno = this.h.semTolerancia;
    let custo = REGRA.skPorSegCura*dt;
    if (xeno) custo = Math.min(custo, p.sk);                                          // o Xeno não passa do zero
    else if (p.reservaAtiva) custo = Math.min(custo, p.reserva - REGRA.sobraReservaCura);
    if (custo <= 1e-6) { this.pararCura('O Senkai acabou'); return; }
    this.gastarSenkai(custo);
    if (this.estado === 'fim') return;
    const semVeneno = !this.venenoImpedeCura(), cheio = p.vida >= this.h.vida || !semVeneno, aliados = this.aliadosFeridos();   // envenenado: só cura os aliados
    // Kaiser: cura 10 de vida por sk quando só uma pessoa recebe (ele mesmo ou um aliado);
    // com duas ou mais pessoas recebendo (ele e aliados, ou só aliados), 5 por sk para cada uma.
    const alvos = (cheio ? 0 : 1) + aliados.length;
    const taxa = this.heroiId === 'kaiser' ? (alvos <= 1 ? CURA_KAISER.sozinho : CURA_KAISER.grupo) : REGRA.vidaPorSk;
    const ganho = semVeneno ? Math.min(custo*taxa, this.h.vida - p.vida) : 0;
    p.vida += ganho; p.curado += ganho;
    for (const d of aliados) {
      const q = d.p, g = Math.min(custo*taxa, d.h.vida - q.vida);
      q.vida += g; q.curadoKaiser = (q.curadoKaiser || 0) + g;
      if (Math.random() < dt*8) { this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(2, q.x + (Math.random() - .5)*20, q.y - 10 - Math.random()*20); }
      if (q.curadoKaiser >= 5) { this.texto(q.x, q.y - 60, '+' + Math.round(q.curadoKaiser), '#8dff9a'); q.curadoKaiser = 0; }
    }
    p.tFagulha -= dt;
    if (p.tFagulha <= 0) { p.tFagulha = .12; this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(3, p.x + (Math.random() - .5)*20, p.y - 10 - Math.random()*20); }
    if ((p.vida >= this.h.vida || this.venenoImpedeCura()) && !this.aliadosFeridos().length) this.pararCura(this.venenoImpedeCura() ? 'Envenenado: a cura parou' : aliados.length ? 'Grupo curado' : 'Vida cheia', this.venenoImpedeCura() ? '#8dff6a' : '#8dff9a');
    else if (!this.podeCurar()) this.pararCura('O Senkai acabou');
  }
};
