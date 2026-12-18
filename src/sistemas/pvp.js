import { $ , tela } from '../util.js';
import { T, ARENA_COGUMELO as A } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HEROIS } from '../dados/herois.js';
import { ITENS } from './missoes.js';
import { ARMADURAS } from './equipamentos.js';
import { ARMA_DO_HEROI } from './portais.js';
import { enviarDano as enviarVenenoBruto } from '../nuvem/online.js';
const enviarVenenoOnline = (cod, alvo, s, dps) => enviarVenenoBruto(cod, alvo, 0, { veneno: s, dps });

// Modo PvP presencial (multijogador no mesmo teclado): os dois jogadores escolhem os heróis (pode ser o mesmo)
// e lutam na arena redonda do porão das raízes até um cair. Não salva nada.
// Como o combate do jogo só sabe acertar "inimigos", cada herói ganha um alvo invisível (tipo 'pvpAlvo') que
// acompanha a posição dele: golpes, dash cortante, superball e técnicas acertam esse alvo, e o dano vai para o herói
// (ferirInimigo em src/sistemas/combate.js). Cada jogador não enxerga o próprio alvo (usar, em src/sistemas/coop.js).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOME = id => HEROIS[id].nome;

export const sistemaPvp = {
  iniciarPvp(){
    const P = this.pvpDados; P.fim = false;
    this.modoPvp = true; $('palco').classList.add('pvp'); this.tutorial = 3; this.senkai = this.dash = this.cura = true;
    this.desabar(true);   // (sem o aviso do túnel desabando)
    // nada de monstros, chefes ou macacos na luta
    for (const e of [...this.inimigos]) { if (e.boneco) e.boneco.destruir(); e.s.destroy(); e.sb.destroy(); }
    this.inimigos = [];
    $('missao').textContent = ''; this.hud('missaoVila', 't', '');
    // cada jogador com a arma do herói (ARMA_DO_HEROI, src/sistemas/portais.js) e um cookie; o Gatovei com a superball
    for (const i of [0, 1]) this.comJogador(i, () => {
      this.tecnica = true; this.dashCortante = true;
      const id = ARMA_DO_HEROI[this.heroiId];
      if (ARMADURAS[id]) { this.ganharArmadura(id); this.vestido[ARMADURAS[id].parte] = id; }
      else if (id && ITENS[id]) this.receberItem(id, true);
      if (this.heroiId === 'gatovei' && !this.temItem('superball')) this.receberItem('superball', true);
      this.receberItem('cookie', true);
      this.p.vida = this.h.vida; this.p.sk = this.h.sk;
    });
    this.desenharItens(); if (this.desenharItensJ2) this.desenharItensJ2();
    // a arena
    const C = A.centro;
    this.irParaArea('arenaCogumelo', C.x*T, C.y*T); this.montarArenaCogumelo();
    const lugares = [[C.x - 7, C.y], [C.x + 7, C.y]];
    [0, 1].forEach(i => { const d = this.dadosJogador(i), [tx, ty] = lugares[i]; d.p.x = tx*T + 16; d.p.y = ty*T + 16; d.p.ang = i ? Math.PI : 0; d.boneco.c.setPosition(d.p.x, d.p.y); });
    // os alvos invisíveis
    this.pvpAlvos = [0, 1].map(i => {
      const d = this.dadosJogador(i), e = this.adicionarInimigo('pvpAlvo', 'arenaCogumelo', d.p.x, d.p.y);
      e.s.setAlpha(0); e.sb.setVisible(false); e.semContato = true; e.semRespawn = true; e.semXp = true; e.pvpIdx = i;
      return e;
    });
    this.verAlvosPvp();
    // contagem (parados) e luta. Sem rodarCena: a cutscene juntaria os dois jogadores num lugar só.
    this.estado = 'cena';
    this.faixa(`PvP: ${NOME(this.dadosJogador(0).heroiId)} (J1) contra ${NOME(this.dadosJogador(1).heroiId)} (J2). Placar ${P.placar[0]} x ${P.placar[1]}`, 3500);
    ['3', '2', '1'].forEach((n, i) => this.time.delayedCall(300 + i*750, () => { this.textoGrande(n); som('aviso'); }));
    this.time.delayedCall(300 + 3*750, () => { this.textoGrande('LUTEM!'); som('rugido'); if (this.estado === 'cena') this.estado = 'jogando'; });
  },

  // número grande no meio da tela (contagem)
  textoGrande(t){
    const cam = this.cameras.main, v = cam.worldView;
    const txt = this.add.text(v.centerX, v.centerY - 40, t, { fontFamily: '"Chakra Petch", sans-serif', fontSize: '72px', fontStyle: 'bold', color: '#ffd34d', stroke: '#0b141a', strokeThickness: 8 })
      .setOrigin(.5).setDepth(99000).setScale(tela.escala/cam.zoom);
    this.tweens.add({ targets: txt, scale: 1.4*tela.escala/cam.zoom, alpha: 0, duration: 700, onComplete: () => txt.destroy() });
  },

  // cada jogador só enxerga (para mirar e acertar) o alvo do outro
  verAlvosPvp(){ if (this.pvpAlvos) for (const a of this.pvpAlvos) a.s.setVisible(a.pvpIdx !== (this.jogAtivo || 0) && !(this.pvpDados && this.pvpDados.fim)); },

  // a cada quadro: os alvos acompanham os heróis
  atualizarPvp(){
    if (!this.pvpAlvos) return;
    for (const a of this.pvpAlvos) {
      const d = this.dadosJogador(a.pvpIdx);
      a.x = d.p.x; a.y = d.p.y; a.vida = a.max = 9999; a.kx = a.ky = 0; a.tStun = 0; a.veneno = 0;
    }
  },

  // um golpe acertou o alvo de um herói: o dano vai para o herói (com resistência, reflexão do Xeno etc.)
  golpePvp(e, dano, txt, cor){
    if (e.onlineId) { this.golpeOnline(e, dano, txt, cor); return; }   // PvP online (src/sistemas/online.js)
    if (e.pvpIdx === (this.jogAtivo || 0) || !this.pvpDados || this.pvpDados.fim) return;
    const meu = this.pvpAlvos[this.jogAtivo || 0];
    this.texto(e.x, e.y - 48, txt, cor); som('acerto');
    this.comJogador(e.pvpIdx, () => this.tomarDano(dano, meu));
  },

  // adaga venenosa (e outros venenos) no PvP: quem fica envenenado é o herói de verdade, não o alvo invisível
  envenenarPvp(e, s, dps){
    if (e.onlineId) { const O = this.onlineDados; if (O && !O.fim) enviarVenenoOnline(O.cod, e.onlineId, s, dps); return; }
    if (e.pvpIdx === (this.jogAtivo || 0) || !this.pvpDados || this.pvpDados.fim) return;
    this.comJogador(e.pvpIdx, () => this.envenenar(s, dps));
  },

  // alguém caiu: fim da luta
  fimPvp(){
    const P = this.pvpDados; if (P.fim) return;
    P.fim = true; this.verAlvosPvp();
    const perdedor = this.jogAtivo || 0, vencedor = perdedor ? 0 : 1;
    P.placar[vencedor]++;
    const dv = this.dadosJogador(vencedor), dp = this.dadosJogador(perdedor);
    dp.p.morto = true; dp.p.vida = 0;
    this.tweens.add({ targets: dp.boneco.c, angle: 90, alpha: .6, duration: 400 });
    som('vitoria'); this.cameras.main.shake(400, .01);
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(30, dv.p.x, dv.p.y - 30);
    this.texto(dv.p.x, dv.p.y - 80, 'VENCEU!', '#ffd34d');
    if (this.jogadores) this.usar(0);
    this.time.delayedCall(1500, () => {
      this.estado = 'fim';
      $('fimTitulo').textContent = `${NOME(dv.heroiId)} (J${vencedor + 1}) venceu!`;
      $('fimDica').textContent = ''; $('fimMotivo').textContent = `Placar: J1 ${P.placar[0]} x ${P.placar[1]} J2`;
      $('bDeNovo').textContent = 'Revanche (R)'; $('bTrocar').textContent = 'Voltar ao lobby (Enter)';
      $('fim').classList.add('on');
    });
  },

  revanchePvp(){ const d0 = this.dadosJogador(0), d1 = this.dadosJogador(1); this.scene.restart({ heroi: d0.heroiId, heroi2: d1.heroiId, pvp: true, placar: this.pvpDados.placar }); },
};
