import { ARCO } from './arco.js';
import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { hex } from '../util.js';
import { T, VC } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { COPIA_SW } from './skinwalker.js';

// Ataque do herói: chance de acerto, crítico, soco de Senkai, espantalho e árvores.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaCombate = {
  // Aplica dano a um inimigo: número flutuante, empurrão, e morte (o chefe entra no modo descontrolado antes de morrer).
  // Área segura: a vila (onde os monstros não entram). De dentro dela, ninguém fere monstro.
  // (o ringue de boxe do festival também é área segura, mesmo onde ele passa da borda da vila)
  naAreaSegura(x, y){ return this.area === 'mundo' && (Math.hypot(x/T - VC.x, y/T - VC.y) < 20 || (this.festival && this.festival !== 'nenhum' && this.dentroRingue(x, y, -40))); },

  ferirInimigo(e, dano, txt, cor, empurra, semImpacto){   // semImpacto: dano contínuo (veneno), sem congelar nem tremer
    if (e.tipo === 'pvpAlvo') { this.golpePvp(e, dano, txt, cor); return; }   // PvP: o golpe vai para o outro herói (src/sistemas/pvp.js)
    const p = this.p, dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (e.tipo !== 'boxeador' && this.naAreaSegura(p.x, p.y)) {
      if (!(this.agora - (this._avisoSeguro || -9) < 1.5)) { this._avisoSeguro = this.agora; this.texto(p.x, p.y - 60, 'Área segura: daqui não dá para atacar', '#9fb8bf'); }
      return;
    }
    if (e.imune) {   // não leva dano agora (a carapaça do Golem Ancião no porto: src/sistemas/porto.js)
      if (!(this.agora - (e.tAvisoImune || -9) < .8)) { e.tAvisoImune = this.agora; this.texto(e.x, e.y - e.r*2 - 8, e.imune, '#c9d4d8'); som('block'); }
      return;
    }
    if (e.tipo === 'chefe') this.acordarChefe(e);
    if (e.refletir > 0) {   // cópia do Xeno com a reflexão pronta: o golpe volta para o herói
      e.refletir = 0; this.texto(e.x, e.y - e.r*2 - 8, 'Refletido!', '#8fd0ff');
      this.particulas.setParticleTint(0x4da3ff); this.particulas.explode(14, e.x, e.y - 20);
      this.tomarDano(Math.max(1, Math.round(dano*COPIA_SW.refletirPct)), e); return;   // devolve o golpe inteiro
    }
    if (e.tipo === 'boxeador' && e.B && Math.random() < e.B.esquiva) {   // lutador de boxe: às vezes esquiva e pula para o lado
      this.texto(e.x, e.y - e.r*2 - 8, 'Esquivou!', '#c9d4d8'); const a = Math.atan2(dy, dx) + (Math.random() < .5 ? 1.4 : -1.4); e.kx = Math.cos(a)*300; e.ky = Math.sin(a)*300; return;
    }
    if (e.tipo === 'invasor' && e.alvoBot) dano = Math.max(1, Math.round(dano*.6));   // a luta dos aliados dura um pouco (eles vencem no fim)   // os aliados sempre vencem os seus invasores
    if (e.tipo === 'cogumeloGigante' && this.ehBot()) dano = Math.max(1, Math.round(dano*.5));   // Cogumelo Raivoso: os aliados ajudam, mas quem decide a luta é o jogador
    if (!semImpacto) dano = this.bonusGolpe(e, dano);   // combo de grupo e crítico no monstro tonto (src/sistemas/interacoes.js)
    dano = Math.max(1, Math.round(dano*this.bonusTrofeu(e)));   // troféu do bestiário: +10% contra esse monstro
    e.ultimoSenkai = !!this._golpeSenkai;
    e.vida -= dano; e.flash = .12; som('acerto');
    if (empurra) { e.kx = dx/d*260*e.M.peso; e.ky = dy/d*260*e.M.peso; }
    this.texto(e.x, e.y - e.r*2 - 8, txt, cor);
    if (!semImpacto && (!this.ehBot || !this.ehBot())) this.impactoGolpe(e, dano, e.vida <= 0);   // congela um instante, treme e amassa (src/sistemas/impacto.js)
    if (e.aoFerir && e.aoFerir(e, dano)) return;   // o monstro decide o que acontece com a vida baixa (src/sistemas/porto.js)
    if (e.tipo === 'skinwalker') { this.feridaSW(e); return; }   // o skinwalker não morre (veja skinwalker.js)
    if (e.tipo === 'chefe' && !e.furia && e.vida <= e.max*.1) this.enfurecer(e);   // não morre antes do modo descontrolado
    else if (e.vida <= 0) this.matar(e);
  },

  // Deixa um inimigo atordoado (parado e sem atacar) por alguns segundos.
  atordoar(e, s){
    if (e.fase === 'transformando' || e.fase === 'dormindo') return;   // o skinwalker não é interrompido no meio da transformação
    if (e.tipo === 'chefe' || e.forma === 'lobisomem' || e.forma === 'quimera') {   // corpo de lobisomem: fica atordoado do jeito do chefe
      if (['dormindo', 'acordando', 'enfurecendo', 'pulando'].includes(e.fase)) return;
      e.tFase = Math.max(e.fase === 'atordoado' ? e.tFase : 0, s); e.fase = 'atordoado'; e.kx = e.ky = 0; return;
    }
    e.tStun = s; e.fase = null;
  },

  // Vira o herói para o inimigo vivo mais próximo (até ~7 tiles, com linha de visão). Sem inimigo por perto, mantém a direção.
  mirarInimigoProximo(){
    const p = this.p; let melhor = null, dm = 230;
    for (const e of this.inimigos) {
      if (!e.s || !e.s.visible || e.caido || e.morto || e.vida <= 0 || e.amigo) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y) - (e.r || 0);
      if (d < dm && this.visao(p.x, p.y, e.x, e.y, null)) { dm = d; melhor = e; }
    }
    // o túmulo das moedas, quando não há monstro mais perto (src/sistemas/tumulo.js)
    const t = this.tumulo;
    if (t && Math.hypot(t.x - p.x, t.y - 12 - p.y) < Math.min(dm, 90)) melhor = { x: t.x, y: t.y - 4 };
    if (melhor) p.ang = Math.atan2(melhor.y - 8 - (p.y - 12), melhor.x - p.x);
  },

  // Quem está jogando agora usa os botões da tela do celular? (no Normal online, vale o aparelho do convidado)
  jogandoNoCelular(){ return this.jogadorRemoto && this.jogadorRemoto() ? !!this.entradaRemota('cel') : !!this.modoCelular; },

  atacar(){
    if (this.p.comoCogumelo) { this.texto(this.p.x, this.p.y - 56, 'O Cogumelo 1 não sabe lutar!', '#9fb8bf'); return; }
    const p = this.p;
    if (p.carga > 0 || p.curaT > 0 || this.heroiPreso()) return;
    const item = this.itemEquipado();
    if (item && item.consumivel) { if (p.recarga <= 0 && this.usarItem(this.slot)) p.recarga = .4; return; }   // cookie na mão: atacar = comer
    // dash cortante pelo outro lado: dash primeiro e ataque até 0,1 s depois
    const toque = this.jogandoNoCelular();   // celular: os botões são tocados um de cada vez, então as janelas são maiores
    if (this.agora - (p.tInicioDash ?? -9) <= (toque ? REGRA.janelaDashToque : REGRA.janelaDashPrimeiro) && this.tentarDashCortante()) return;
    p.tAtaqueInput = this.agora;   // se o dash vier até 0,3 s depois deste ataque, vira uma tentativa de dash cortante
    if (p.recarga > 0 || (p.atkPendente !== null && p.atkPendente !== undefined)) return;
    // Gatovei (depois da luta do Linus): Espaço e logo depois o ataque lança uma superball de energia, com ou sem a bola na mão (src/sistemas/porto.js)
    if (this.podeBolaEnergia() && this.agora - (p.tEspaco ?? -9) <= (toque ? REGRA.janelaSocoSenkaiToque : REGRA.janelaSocoSenkai)) { p.tEspaco = -9; this.lancarBolaEnergia(); return; }
    // soco de Senkai (aprendido no treino com o Robson): Espaço + ataque com até 0,1 s de diferença, de mãos vazias
    if (this.senkai && !(item && (item.arma || item.bola)) && !this.noBoxe() && !p.ferida) {
      if (this.agora - (p.tEspaco ?? -9) <= (toque ? REGRA.janelaSocoSenkaiToque : REGRA.janelaSocoSenkai)) { p.tEspaco = -9; this.golpear('senkai'); return; }
      if (toque) { this.golpear('normal'); return; }   // no celular, o Senkai vem antes (toque em Senkai e depois em Atacar)
      p.atkPendente = this.agora; return;   // espera até 0,1 s: se o Espaço vier, vira soco de Senkai (jogador.js)
    }
    this.golpear('normal');
  },

  // O golpe em si: 'normal' ou 'senkai' (tentativa de soco de Senkai).
  golpear(modo){
    const p = this.p, item = this.itemEquipado();
    if (p.recarga > 0 || this.estado !== 'jogando' || p.morto) return;
    if (modo === 'senkai' && this.podeBolaEnergia()) { this.lancarBolaEnergia(); return; }   // (o ataque veio antes do Espaço)
    const bolaPvp = this.modoPvp && item && item.bola;   // no PvP, a superball vai para onde o herói está virado (sem mira automática)
    const remoto = this.jogadorRemoto && this.jogadorRemoto();
    const mirou = this.agora - (p.miraFixa ?? -9) < .3 || (remoto && this.entradaRemota('mf'));   // celular: o jogador mirou com o joystick de ataque
    // celular: o golpe vai para onde o herói está andando (ou virado); só o teclado sem mouse usa a mira automática
    const celular = !(this.ehBot && this.ehBot()) && (remoto ? !!this.entradaRemota('cel') : !!this.modoCelular);
    const autoMira = !mirou && !celular && (remoto ? !this.entradaRemota('mo') : !this.usaMouse());
    if (autoMira && !bolaPvp) this.mirarInimigoProximo();   // sem mouse (teclado ou celular): o golpe vai na direção do inimigo mais perto
    if (item && item.bola) { if (!this.bolaFora) { p.recarga = .35; p.golpe = .18; this.lancarBola(); } return; }
    if (item && item.arcoFlecha) { if (this.dispararFlecha()) { p.recarga = ARCO.recarga; p.golpe = .18; } return; }   // arco do Gatovei (src/sistemas/arco.js)   // superball do Gatovei (src/sistemas/superball.js)
    if (this.heroiId === 'yone' && !p.golpeYoneSaindo) {   // o Yone prepara o golpe antes de bater, e demora mais para repetir (em todo o jogo)
      p.recarga = REGRA.yonePvpDelay + REGRA.yonePvpRecarga;
      const idx = this.jogAtivo, aviso = this.add.circle(p.x + Math.cos(p.ang)*34, p.y - 10 + Math.sin(p.ang)*26, 30, 0xffd34d, .18).setStrokeStyle(2, 0xffd34d, .7).setDepth(p.y + 5);
      this.tweens.add({ targets: aviso, scale: { from: .4, to: 1 }, duration: REGRA.yonePvpDelay*1000, onComplete: () => aviso.destroy() });
      this.time.delayedCall(REGRA.yonePvpDelay*1000, () => this.comJogadorSeguro(idx, () => {
        const q = this.p; if (q.morto || this.estado !== 'jogando') return;
        q.recarga = 0; q.golpeYoneSaindo = true;
        try { this.golpear(modo); } finally { q.golpeYoneSaindo = false; q.recarga = REGRA.yonePvpRecarga; }
      }));
      return;
    }
    p.recarga = Math.max(.25, .5 - this.h.V*.03); p.golpe = .18;
    if (item && item.velAtaque) p.recarga /= item.velAtaque;   // adagas duplas do Xeno: golpes 1,2x mais rápidos
    if (p.corteRapido > 0) p.recarga = Math.max(p.recarga, .5);   // corte rápido do Lucas: meio segundo entre um golpe e outro
    const alcance = this.alcanceGolpe();   // 52 px; mais longe com a lança, a marreta e o corte rápido do Lucas
    const noArco = (x, y, r) => { const dx = x - p.x, dy = y - p.y; return Math.hypot(dx, dy) < alcance + r && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - p.ang)) < 1.15; };
    const inimigos = this.inimigos.filter(e => e.s.visible && noArco(e.x, e.y, e.r) && this.visao(p.x, p.y, e.x, e.y, null));
    const esp = noArco(this.esp.x, this.esp.y, 12) && this.visao(p.x, p.y, this.esp.x, this.esp.y, this.espObs);
    const arma = this.itemEquipado(), machado = !!(arma && arma.machado), armado = !!(arma && arma.arma);
    // árvores comuns (e as roxas, só com o machado) e objetos quebráveis do laboratório
    const cogus = (this.arvoresCogu || []).filter(o => o.ativo !== false && noArco(o.x, o.y, o.r));   // Reino dos Cogumelos: árvores-cogumelo
    const arvores = this.obstaculos.filter(o => (o.arvore || (o.roxa && machado)) && o.ativo !== false && noArco(o.x, o.y, o.r) && this.visao(p.x, p.y, o.x, o.y, o));
    const objetos = this.obstaculos.filter(o => o.quebravel && o.ativo !== false && noArco(o.x, o.y, o.r) && this.visao(p.x, p.y, o.x, o.y, o));
    const tumulo = this.tumuloNoGolpe(noArco);   // o túmulo das moedas (src/sistemas/tumulo.js)
    const cristal = this.cristalNoGolpe(noArco);   // cristais de Senkai escondidos (src/sistemas/segredos.js)
    const temAlvo = inimigos.length || esp || arvores.length || objetos.length || cogus.length || tumulo || cristal;
    for (const o of cogus) this.baterCogumelo(o);   // qualquer golpe conta (2 golpes e a árvore estoura)
    p.ultimoCombate = this.agora;
    let res;
    if (modo === 'senkai') {   // soco de Senkai: 1/3 erra, 1/3 acerta normal (1 sk), 1/3 acerta com Senkai (2 sk)
      const r = Math.random();
      if (r < REGRA.chanceSocoErro) res = 'erro';
      else if (r < REGRA.chanceSocoErro + REGRA.chanceSocoNormal || !this.podeUsarComReserva(REGRA.custoSocoSenkai)) { res = 'normal'; this.gastarSenkai(REGRA.custoSocoNormal); }
      else { res = 'senkai'; this.gastarSenkai(REGRA.custoSocoSenkai); }
      if (this.estado !== 'jogando') return;
      this.texto(p.x, p.y - 60, res === 'erro' ? 'O soco de Senkai errou!' : res === 'senkai' ? 'Soco de Senkai!' : 'Soco (sem Senkai)', res === 'senkai' ? hex(this.corSenkai) : '#c9d4d8');
      if (res === 'erro') { som('falhou'); return; }
    } else res = (armado && p.corteRapido > 0) || Math.random() < (armado ? REGRA.chanceAcertoArma : REGRA.chanceAcerto)*(p.mascara ? 1.3 : 1) ? 'normal' : 'erro';   // com arma: 80%; corte rápido: nunca erra; máscara do cacique (Yone, 2ª temporada): 1,3x
    p.revestido = res === 'senkai';
    som(res === 'senkai' ? 'senkai' : 'golpe');
    if (!temAlvo) return;
    // objetos do laboratório não desviam: qualquer golpe quebra
    for (const o of objetos) this.quebrarObjeto(o);
    if (tumulo) this.quebrarTumulo();   // quebra com qualquer golpe, mesmo o que "erra"
    // o machadinho derruba qualquer árvore que ele acertar, mesmo quando o golpe "erra"
    if (machado && arvores.length) { for (const o of arvores) this.derrubarArvore(o, o.x - p.x); arvores.length = 0; }
    if (cristal && res !== 'erro') this.golpeNosCristais(noArco, res === 'senkai');
    if (res === 'erro') { if (inimigos.length || esp) this.texto(p.x, p.y - 56, 'Errou!', '#c9d4d8'); return; }
    const base = Math.round(this.danoGolpe(res === 'senkai')*(p.mascara ? 1.3 : 1));   // máscara do cacique: 1,3x de dano
    const critico = Math.random() < REGRA.chanceCritico + (p.mascara ? .1 : 0), dano = critico ? Math.round(base*REGRA.multCritico) : base;
    const cor = critico ? '#ffd34d' : res === 'senkai' ? hex(this.corSenkai) : '#ffffff', txt = (critico ? 'CRÍTICO! ' : '') + dano;
    if (critico && !this.ehBot()) this.cameras.main.shake(150, .008);
    if (res === 'senkai') { this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(14, p.x + Math.cos(p.ang)*40, p.y - 18 + Math.sin(p.ang)*30); }
    this._golpeSenkai = res === 'senkai';   // (desafio Punho de Senkai)
    for (const e of inimigos) { this.ferirInimigo(e, dano, txt, cor, true); if (armado && arma.veneno && e.vida > 0 && e.s.visible) this.envenenarInimigo(e, arma.veneno.s, arma.veneno.dps); }
    this._golpeSenkai = false;
    if (esp) {
      const ex = this.esp.x - p.x;
      this.tweens.add({ targets: this.espSpr, angle: { from: ex > 0 ? 14 : -14, to: 0 }, duration: 420, ease: 'Back.easeOut' });
      this.texto(this.esp.x, this.esp.y - 60, txt, cor);
      if (this.tutorial === 1 && res === 'senkai') this.concluirTutorial();
      else if (this.tutorial === 1) this.texto(this.esp.x, this.esp.y - 84, armado ? 'Guarde a arma (aperte o número dela): Senkai é de mãos vazias!' : 'Aperte Espaço junto com o ataque!', '#ffd34d');
    }
    for (const o of arvores) {
      if (res === 'senkai') this.derrubarArvore(o, o.x - p.x);
      else {
        this.tweens.add({ targets: o.spr, angle: { from: o.x > p.x ? 3 : -3, to: 0 }, duration: 300 });
        if (o.macaco && o.macaco.vivo) this.texto(o.x, o.y - 80, 'Alto demais! Derrube a árvore.', '#ffd34d');
      }
    }
  }
};
