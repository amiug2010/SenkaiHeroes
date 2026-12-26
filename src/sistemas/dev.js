import { T, BA, ROXA, VC, REINO, ARENA_COGUMELO } from '../mundo/constantes.js';
import { ARMA_DO_HEROI } from './portais.js';
import { ARMADURAS } from './equipamentos.js';

// Opções de desenvolvedor (painel "Desenvolvedor" no lobby): começar direto numa luta de chefe ou num minigame,
// com tudo liberado e, se quiser, invencível. Nesse modo o jogo NÃO salva, para não estragar o save de verdade.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
// dev = { acao: 'lobo' | 'sw' | 'revancheLobo' | 'revancheSW' | 'minigame' | 'livre', mg: tipo do minigame, liberar, invencivel, bots }

export const sistemaDev = {
  iniciarDev(dev){
    this.modoDev = true; this.devInvencivel = !!dev.invencivel;
    const p = this.p, h = this.h;
    this.desabar(true);
    if (dev.liberar) {
      this.senkai = this.dash = this.cura = this.dashCortante = this.tecnica = true; this.tutorial = 3; this.machadoPedra = this.robsonConhecido = true;
      h.sk += 5; p.sk = h.sk;
      const id = ARMA_DO_HEROI[this.heroiId];
      if (ARMADURAS[id]) { this.ganharArmadura(id); this.vestido[ARMADURAS[id].parte] = id; } else if (id) this.receberItem(id, true);
      this.receberItem('machadinho', true); this.receberItem('cookie', true); this.armasDadas = true;
    }
    const ir = (tx, ty) => { p.x = tx*T + 16; p.y = ty*T + 16; this.boneco.c.setPosition(p.x, p.y); this.cameras.main.centerOn(p.x, p.y); };
    const roxa = () => { this.area = 'roxa'; this.ajustarCamera(); this.biomas = 2; };
    const acao = dev.acao; this.devAcao = acao; this.devFeito = false;   // (o teste termina sozinho quando a parte escolhida acaba: devConcluido)
    if (acao === 'lobo') ir(BA.x, BA.y + 6);   // perto o bastante para o Lobo Gigante acordar
    else if (acao === 'sw') {
      roxa(); this.temGrimorio = true; this.moribundoVisto = true; this.bauAberto = true; this.receberItem('grimorio', true); this.abrirPortaLab(true);
      ir(ROXA.paredeB + 2, ROXA.sw.centro.y);   // já dentro do salão: a cena do skinwalker começa
    } else if (acao === 'revancheLobo' || acao === 'revancheSW') {
      this.chefeDerrotado = true; this.drConcluida = true; this.armasDadas = true; this.removerChefeDormindo();
      this.erguerPilar('lobo'); this.erguerPilar('sw'); this.abrirPortaisFixos(false); this.abrirPortaLab(true);
      if (acao === 'revancheLobo') ir(BA.x, BA.y + 2); else { roxa(); ir(ROXA.sw.centro.x, ROXA.sw.centro.y + 1); }
      this.faixa('Modo desenvolvedor: aperte E no pilar para começar a revanche.', 4000);
    } else if (acao === 'festival') {   // festival já começado, com o grupo formado
      this.chefeDerrotado = true; this.recompensaDada = true; this.drConcluida = true; this.armasDadas = true; this.grupoFormado = true; this.festival = 'ativo';
      this.missaoLobo = 'concluida'; this.removerChefeDormindo(); this.desabou = true;
      ir(93, 25);
    } else if (acao === 'boxe') {   // luta de boxe do Lucas no festival: as 3 rodadas seguidas, sem prêmio (o teste acaba no fim)
      this.chefeDerrotado = true; this.recompensaDada = true; this.drConcluida = true; this.armasDadas = true; this.grupoFormado = true; this.festival = 'ativo';
      this.missaoLobo = 'concluida'; this.removerChefeDormindo(); this.desabou = true;
      ir(93, 25);
      this.time.delayedCall(400, () => this.rodarCena(async c => {
        let r = 1;
        for (; r <= 3; r++) {
          if (r > 1) await c.fala('Juiz', `Rodada ${r}! ${r === 3 ? 'A última, e a mais difícil!' : 'Agora fica mais difícil.'}`);
          if (!await this.lutaBoxe(r)) break;
        }
        await c.fala('Juiz', r > 3 ? 'Os três no chão! Campeão do boxe!' : `Nocaute na rodada ${r}. Tente de novo!`);
        this.fimTesteDev();
      }));
      this.faixa('Modo desenvolvedor: o jogo não salva.', 3000);
      return;
    } else if (['viagemCogumelo', 'reinoCogumelos', 'museu', 'invasao', 'batalhaMuseu', 'bosqueDourado', 'conversaRaivoso', 'lutaRaivoso'].includes(acao)) {   // arco do Reino dos Cogumelos (src/sistemas/reinoCogumelos.js)
      this.chefeDerrotado = true; this.recompensaDada = true; this.drConcluida = true; this.armasDadas = true; this.grupoFormado = true; this.festival = 'fim'; this.festivalRes = 1;
      this.missaoLobo = 'concluida'; this.removerChefeDormindo(); this.desabou = true; this.grupoSegue = true;
      for (const k of ['ratos', 'aranhas', 'golens', 'alfas']) this.missoesVila[k] = { estado: 'concluida', n: 0 };
      if (this.heroiId === 'lucas') this.receberItem('ingressos', true);
      ir(VC.x, VC.y + 4);
      this.time.delayedCall(400, () => {
        if (acao === 'viagemCogumelo') { this.devAtePortal = true; this.rodarCena(c => this.viagemCarroca(c)); return; }   // direto na carroça; termina no portal
        this.arcoCogumelo = acao === 'reinoCogumelos' ? 1 : 2;
        this.irParaArea('reino', (REINO.chegada.x + 2)*T, REINO.chegada.y*T); this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
        this.textoMissaoCogumelo();
        if (acao === 'museu') { this.devAteExposicao = true; this.cenaCaminhoMuseu(); }   // termina ao ver a exposição
        if (acao === 'invasao') this.rodarCena(async c => { await this.entrarMuseu(c); this.darLendarios(); await this.chegadaInvasores(c); });
        if (acao === 'batalhaMuseu') { this.arcoCogumelo = 3; this.darLendarios(); this.iniciarInvasao(true); this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }   // direto na luta, sem cutscenes
        // segredo do reino (src/sistemas/cogumeloRaivoso.js)
        const perto = (tx, ty) => { this.irParaArea('reino', tx*T, ty*T); this.posicionarGrupo(tx*T, ty*T, 46); this.cameras.main.startFollow(this.boneco.c, true, .12, .12); };
        if (acao === 'bosqueDourado') { this.arcoCogumelo = 1; perto(254, 12.5); this.faixa('Modo desenvolvedor: o cogumelo dourado está escondido no bosque amarelo, logo acima. Quebre com 3 dashes cortantes.', 6000); }
        if (acao === 'conversaRaivoso') {
          this.arcoCogumelo = 1; if (this.dourado && this.dourado.ativo !== false) this.sumirDourado(); this.douradoPego = true;
          this.receberItem('cogumeloDourado', true); this.desenharItens(); perto(264, 7.5);
          this.faixa('Modo desenvolvedor: você já tem o cogumelo dourado. Fale com o Cogumelo Raivoso (logo acima).', 5000);
        }
        if (acao === 'lutaRaivoso') {   // direto na luta: termina quando o Cogumelo Raivoso cai (ou o grupo todo)
          this.arcoCogumelo = 1; this.devArenaDireto = true; this.receberItem('cogumeloDourado', true);
          const C = ARENA_COGUMELO.centro; this.irParaArea('arenaCogumelo', C.x*T, (C.y + 9)*T); this.montarArenaCogumelo();
          this.posicionarGrupo(C.x*T, (C.y + 9)*T, 60); this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
          this.npcCogumelo('cogumeloRaivoso').b.c.setVisible(false); this.iniciarLutaRaivoso();
        }
      });
      return;
    } else if (['t2Inicio', 't2Viagem', 't2Aldeia', 't2Porto', 't2Cais', 't2Guarda', 't2Golem', 't2Linus', 't2Medico'].includes(acao)) {   // 2ª temporada (src/sistemas/temporada2.js e aldeia.js)
      this.chefeDerrotado = true; this.recompensaDada = true; this.drConcluida = true; this.armasDadas = true; this.grupoFormado = true; this.festival = 'fim'; this.festivalRes = 1;
      this.missaoLobo = 'concluida'; this.removerChefeDormindo(); this.desabou = true; this.grupoSegue = true; this.arcoCogumelo = 4; this.fimTemporada1 = true;
      for (const k of ['ratos', 'aranhas', 'golens', 'alfas']) this.missoesVila[k] = { estado: 'concluida', n: 0 };
      ir(VC.x, VC.y + 4); this.botsDev();
      this.perderArmasMuseu();   // a superball e a marreta ficaram no museu
      const darArco = () => { if (this.heroiId === 'gatovei' && !this.temItem('arco')) { this.receberItem('arco', true); this.flechas = Math.max(this.flechas || 0, 40); } };
      if (this.jogadores) this.humanos().forEach(i => this.comJogador(i, darArco)); else darArco();
      this.desenharItens();
      this.time.delayedCall(400, () => {
        if (acao === 't2Inicio') { this.comecarTemporada2(); return; }
        const fasePorto = { t2Porto: 'inicio', t2Cais: 'cais', t2Guarda: 'guarda', t2Golem: 'golem', t2Linus: 'linus', t2Medico: 'medico' }[acao];
        if (fasePorto) {   // arco do porto (src/sistemas/porto.js)
          this.devFasePorto = fasePorto;
          this.t2 = { rev: 2, etapa: 'porto', resgatados: [], casas: {}, extras: 0, aguas: 3, baldes: true, carta: true, foto: true, chifre: true, porto: { fase: fasePorto, feridos: fasePorto === 'medico' ? ['lucas'] : [] } };
          const qy = this.quemE('yone'); if (qy) qy.boneco.porChifre(true);
          this.retomarPorto(); return;
        }
        this.t2 = { rev: 2, etapa: acao === 't2Aldeia' ? 'aldeia' : 'robson', resgatados: [], casas: {}, extras: 0, aguas: 3, baldes: true, carta: true, foto: true };
        this.vilaQueimada && this.destruirVila && this.destruirVila(true);
        if (acao === 't2Aldeia') { this.iniciarAldeia(true); this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }
        else this.rodarCena(async c => this.viagemT2(c));
      });
      this.faixa('Modo desenvolvedor: o jogo não salva.', 3000);
      return;
    } else if (acao === 'minigame') {
      this.abrirMinigame(dev.mg, ['bebida', 'tiro', 'martelo'].includes(dev.mg) ? { rodada: 1 } : {}).then(() => this.scene.restart({ tela: 'lobby' }));
      return;
    }
    if (dev.bots && ['lobo', 'sw', 'revancheLobo', 'revancheSW'].includes(acao)) this.botsDev();
    if (acao !== 'revancheLobo' && acao !== 'revancheSW') this.faixa('Modo desenvolvedor: o jogo não salva.', 3000);
  },

  // Os outros 4 heróis entram como aliados do computador (src/sistemas/bots.js), em volta do jogador.
  botsDev(){
    const p = this.p, outros = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'].filter(id => id !== this.heroiId);
    outros.forEach((id, i) => { const a = i*Math.PI/2 + Math.PI/4; this.adicionarBot(id, p.x + Math.cos(a)*50, p.y + Math.sin(a)*40); });
    this.grupoFormado = true;
  },

  // Fim de uma luta de teste (o chefe foi derrotado): volta ao lobby depois de alguns segundos.
  fimTesteDev(){
    if (!this.modoDev || this.voltandoLobby) return;
    this.voltandoLobby = true;
    this.time.delayedCall(1200, () => this.faixa('Teste concluído! Voltando ao lobby...', 3000));
    this.time.delayedCall(4000, () => this.scene.restart({ tela: 'lobby' }));
  },
};
