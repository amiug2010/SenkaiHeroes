import { $ } from '../util.js';
import { T, VC } from '../mundo/constantes.js';
import { HEROIS, ORDEM } from '../dados/herois.js';
import { NPCS_FESTIVAL } from '../dados/npcs.js';
import { FESTIVAL } from './vilaMapa.js';
import { MONSTROS } from '../dados/monstros.js';
import { som } from '../audio/efeitos.js';
import { ITENS } from './missoes.js';
import { PREMIO_FESTIVAL } from './portais.js';

// Depois do skinwalker: os moradores decoram a vila, o herói conhece os outros quatro viajantes (viram um grupo)
// e, no dia seguinte, começa o festival. Cada herói tem a sua atração, com 3 rodadas cada vez mais difíceis:
//   Xeno: competição de bebidas · Gatovei: tiro ao alvo · Kaiser e Yone: martelo de força · Lucas: luta de boxe (3 lutadores)
// Perder na 1ª rodada = 4º lugar; na 2ª = 3º; na 3ª = 2º; ganhar as três = 1º.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const ATRACAO_DE = { xeno: 'bebida', gatovei: 'tiro', kaiser: 'martelo', yone: 'martelo', lucas: 'boxe' };
const NOME_ATRACAO = { bebida: 'a competição de bebidas', tiro: 'o tiro ao alvo', martelo: 'o martelo de força', boxe: 'a luta de boxe' };
const LUGAR_ATRACAO = { bebida: 'na mesa do Taverneiro', tiro: 'no alvo da Atiradora', martelo: 'no martelo do Marreteiro', boxe: 'no ringue' };
export const PREMIO_LUGAR = { 1: 10, 2: 4, 3: 1, 4: 0 };
// Lutadores de boxe do Lucas (um por rodada)
const BOXE = [
  { id: 'boxeador1', nome: 'Villager Gordão', vida: 70, dano: 9, vel: 105, preparo: .42, intervalo: [1, 1.5], esquiva: .15 },
  { id: 'boxeador2', nome: 'Tonhão', vida: 115, dano: 13, vel: 125, preparo: .34, intervalo: [.75, 1.15], esquiva: .25 },
  { id: 'boxeador3', nome: 'Villager Fortão', vida: 165, dano: 17, vel: 145, preparo: .27, intervalo: [.55, .9], esquiva: .35 },
];

export const sistemaFestival = {
  // depois da primeira premiação, os aliados do computador também recebem a arma do festival
  armarBotsFestival(){
    const lista = this.jogadores || [];
    lista.forEach((j, i) => {
      const id = PREMIO_FESTIVAL[this.dadosJogador(i).heroiId];
      if (!j.bot || !id || !ITENS[id]) return;   // (quem joga ganha o dele subindo no pódio da própria atração)
      this.comJogador(i, () => { if (!this.temItem(id)) this.receberItem(id, true); });
    });
    if (this.desenharItensJ2) this.desenharItensJ2();
  },

  iniciarFestival(){
    this.festival = 'nenhum';   // 'nenhum' → 'preparando' (vila decorada) → 'ativo' (depois de uma noite)
    this.grupoFormado = false; this.grupoSegue = false; this.festivalRes = null; this.festivalPremio = false; this.festivalTerceiro = false;
    this.festRes = {}; this.festPremio = {}; this.festTerceiro = {};   // por herói (cada jogador tem a sua atração e o seu prêmio)
    this.npcsFestival = []; this.npcsGrupo = []; this.boxe = null;
  },

  // Depois de carregar o save (ou do modo desenvolvedor): monta o que já existe nesse ponto da história.
  montarEstadoFestival(){
    if (this.drConcluida && this.armasDadas && this.festival === 'nenhum') this.festival = 'preparando';   // saves de antes do festival
    if (this.festival === 'preparando' || this.festival === 'ativo') { this.montarFestival(); this.criarNpcsFestival(); }   // 'fim': já foi desmontado
    if (this.grupoSegue) this.criarBotsDoGrupo();   // depois do festival, o grupo segue o jogador (src/sistemas/bots.js)
    else if (this.armasDadas && this.drConcluida) this.surgirGrupo(true);
    this.textoMissaoFestival();
  },

  // ---------- resultados por herói ----------
  // (festivalRes guarda o resultado do Jogador 1 / anfitrião, como nos saves antigos)
  heroiPrincipal(){ return this.jogadores ? this.dadosJogador(0).heroiId : this.heroiId; },
  resFestival(id){ const r = (this.festRes || {})[id]; return r != null ? r : id === this.heroiPrincipal() ? this.festivalRes : null; },
  noPodio(id){ const r = this.resFestival(id); return r === 1 || r === 2; },
  // todo mundo que está jogando (não os aliados do computador) já subiu no pódio
  todosNoPodio(){ return (this.jogadores ? this.humanos().map(i => this.dadosJogador(i).heroiId) : [this.heroiId]).every(id => this.noPodio(id)); },

  criarNpcsFestival(){
    if (this.npcsFestival.length) return;
    this.npcsFestival = NPCS_FESTIVAL.map(n => { const o = this.criarNpc(n); this.npcs.push(o); return o; });
  },

  textoMissaoFestival(){
    if (!this.drConcluida || this.lutaSW) return;
    const eu = this.heroiPrincipal();
    const t = !this.armasDadas ? '' : !this.grupoFormado ? 'Fale com os viajantes perto da estalagem'
      : this.festival === 'preparando' ? 'Descanse na fogueira: o festival começa amanhã'
      : this.festival === 'ativo' && !this.noPodio(eu) ? `Festival: vá até ${NOME_ATRACAO[ATRACAO_DE[eu]]} (${LUGAR_ATRACAO[ATRACAO_DE[eu]]})` : '';
    $('missao').textContent = t;
  },

  // Depois do skinwalker, de volta à vila: a decoração (se ainda não teve) e o presente do Robson.
  depoisDoSW(){ if (this.festival === 'nenhum') this.cenaDecoracao(); else this.cenaPresenteRobson(); },

  // ---------- os moradores decoram a vila (logo depois da luta contra o skinwalker) ----------
  cenaDecoracao(){
    this.rodarCena(async c => {
      const cam = this.cameras.main, p = this.p, rb = this.npcs.find(n => n.id === 'robson');
      this.trazerNpc(rb);
      this.festival = 'preparando';
      this.criarNpcsFestival(); this.montarFestival();
      for (const s of this.decorFestival) { const a = s.alpha; s.setAlpha(0); this.tweens.add({ targets: s, alpha: a, duration: 600, delay: 200 + Math.random()*1600 }); }
      cam.stopFollow(); cam.pan((VC.x + 8)*T, (VC.y + 3)*T, 1400, 'Sine.easeInOut');
      // os moradores correm de um lado para o outro carregando enfeites
      for (const n of this.npcs) if (!n.fixo && n !== rb) { n.alvo = { x: (88 + Math.random()*12)*T, y: (24 + Math.random()*6)*T }; n.tAlvo = 3; }
      await c.espera(1600);
      for (let i = 0; i < 6; i++) this.time.delayedCall(i*250, () => { this.particulas.setParticleTint([0xe64646, 0xfac83c, 0x50aae6][i % 3]); this.particulas.explode(10, (88 + i*2)*T, (21 + (i % 2)*4)*T); });
      await c.espera(900);
      await c.fala('Robson', 'Olha só o pessoal! Já estão decorando a vila pro festival.');
      await c.fala('Robson', 'Todo ano, quando o tempo esquenta, a vila inteira para pra festejar. Começa amanhã!');
      await c.fala(this.h.nome, 'Festival? Depois de um dia desses, até que cai bem.');
      cam.pan(p.x, p.y, 900, 'Sine.easeInOut'); await c.espera(950);
      cam.startFollow(this.boneco.c, true, .12, .12);
    }).then(() => { this.salvar(); this.cenaPresenteRobson(); });
  },

  // ---------- os outros viajantes ----------
  surgirGrupo(silencioso){
    if (this.npcsGrupo.length) return;
    const humanos = new Set(this.humanos ? this.humanos().map(i => this.dadosJogador(i).heroiId) : [this.heroiId]);
    const outros = ORDEM.filter(h => !humanos.has(h) && h !== this.heroiId && h !== this.heroi2);
    this.npcsGrupo = outros.map((id, i) => {
      const n = this.criarNpc({ id, nome: HEROIS[id].nome, tx: 96 + i*1.6, ty: 22.4 + (i % 2)*.8, casa: 6, falas: [], heroiGrupo: true });
      this.npcs.push(n); return n;
    });
    if (!outros.length && !this.grupoFormado) this.grupoFormado = true;   // os cinco heróis são jogadores: o grupo já está junto
    if (!silencioso) this.textoMissaoFestival();
  },

  conversarGrupo(npc){
    if (!this.grupoFormado) { this.cenaGrupo(npc); return; }
    if (this.noPodio(this.heroiId) && !this.grupoSegue) { this.cenaFestivalAmigos(npc); return; }   // fim do festival
    const atr = ATRACAO_DE[npc.id];
    const falas = this.festival === 'ativo'
      ? [`Eu vou tentar ${NOME_ATRACAO[atr]}! E você, já foi na sua?`]
      : [{ xeno: 'Ainda não lembro de nada... mas pelo menos não estou sozinho.', gatovei: 'Festival amanhã! Será que tem comida de graça?', kaiser: 'Um grupo precisa de um plano. Por enquanto, o plano é descansar.', lucas: 'Se tiver luta nesse festival, eu tô dentro.', yone: '...Força. É disso que eu entendo.' }[npc.id]];
    this.falar(npc, falas);
  },

  // O grupo se conhece: todos acordaram numa praia, sem memória.
  // As falas mudam com quantos jogadores há (1 a 4 humanos; com 5, o grupo já nasce formado).
  cenaGrupo(quem){
    const p = this.p, nome = this.h.nome, g = this.npcsGrupo;
    const humanos = this.jogadores ? this.humanos().map(i => this.dadosJogador(i).h.nome) : [nome];
    const hum = [nome, ...humanos.filter(n => n !== nome)], plural = hum.length > 1;
    this.rodarCena(async c => {
      g.forEach(n => { n.fixo = true; this.trazerNpc(n); });
      await Promise.all(g.map((n, i) => c.andarNpc(n, p.x - 70 + i*46, p.y - 60 + (i % 2)*14, 90)));
      g.forEach(n => { n.ang = Math.atan2(p.y - n.y, p.x - n.x); });
      const primeiro = quem.nome, outros = g.map(n => n.nome).filter(n => n !== primeiro);   // os viajantes, sem quem puxou conversa
      const juntos = ['Dois', 'Três', 'Quatro'][hum.length - 2];
      await c.fala(primeiro, plural ? `Ei! ${juntos === 'Dois' ? 'Vocês dois' : `Vocês ${juntos.toLowerCase()}`} também vieram pelo túnel da montanha?` : 'Ei! Você também veio pelo túnel da montanha?');
      await c.fala(nome, plural ? 'Viemos. Cada um acordou numa praia do outro lado, sem lembrar de nada. Só do próprio nome.' : 'Vim. Acordei numa praia do outro lado, sem lembrar de nada. Só do meu nome.');
      if (plural) await c.fala(hum[1], hum.length > 2 ? 'A gente nem se conhecia. Fomos nos achando pelo caminho, um por um.' : 'A gente nem se conhecia. Nos achamos no caminho até aqui.');
      const vez = [...outros];   // cada viajante fala uma vez (com menos viajantes, sobra fala para os jogadores)
      const prox = () => vez.shift() || hum[(hum.length > 2 ? 2 : 1) % hum.length];
      await c.fala(outros.length ? prox() : primeiro, 'Espera... comigo foi igualzinho! Acordei na areia, com a cabeça doendo.');
      if (outros.length > 1) await c.fala(prox(), 'Eu também. E ninguém lembra de como foi parar lá.');
      await c.fala(outros.length > 2 ? prox() : outros.length ? primeiro : hum[hum.length - 1], 'Cinco pessoas com a mesma história. Isso não é coincidência.');
      await c.fala(nome, 'Então alguma coisa juntou a gente. Sozinho ninguém vai descobrir o quê.');
      await c.fala(primeiro, 'Então é isso: daqui pra frente, a gente anda junto. Somos um grupo!');
      this.grupoFormado = true; som('missao'); this.conquistar('grupo');
      this.particulas.setParticleTint(0xffe066); this.particulas.explode(30, p.x, p.y - 30);
      this.faixa('Vocês agora são um grupo!', 3500);
      await c.fala(outros[0] || primeiro, 'E amanhã tem festival na vila! Bora descansar na fogueira e esperar o dia chegar.');
      g.forEach(n => { n.fixo = false; n.cx = n.x; n.cy = n.y; });
      this.textoMissaoFestival(); this.salvar();
    });
  },

  // Chamado depois de descansar na fogueira: a noite passou, o festival começa.
  verificarDiaFestival(){
    if (this.fecharFestival()) return;
    if (this.festival !== 'preparando') return;
    if (!this.grupoFormado) { this.faixa('O festival começa depois que você conhecer os viajantes perto da estalagem.', 4000); return; }
    this.festival = 'ativo'; som('missao'); som('sino');
    this.faixa(this.jogadores && this.humanos().length > 1 ? 'O festival começou! Cada um vai até a sua atração.' : `O festival começou! Vá até ${NOME_ATRACAO[ATRACAO_DE[this.heroiPrincipal()]]}.`, 5000);
    this.textoMissaoFestival(); this.salvar();
  },

  // Festival já disputado (1º ou 2º lugar) + uma noite de sono ou uma ida à dimensão roxa: a vila desmonta tudo.
  fecharFestival(quieto){
    if (this.festival !== 'ativo' || !this.todosNoPodio()) return false;   // (só depois que todos os jogadores subiram no pódio)
    this.festival = 'fim'; this.desmontarFestival();
    if (!quieto) this.faixa('O festival acabou: a vila desmontou as barracas e os enfeites.', 4000);
    this.textoMissaoFestival(); this.salvar(); return true;
  },

  desmontarFestival(){
    (this.decorFestival || []).forEach(s => s.destroy()); this.decorFestival = null;
    this.obstaculos = this.obstaculos.filter(o => !o.festival);
    (this.npcsFestival || []).forEach(n => this.removerNpc(n)); this.npcsFestival = [];
  },

  // ---------- atrações ----------
  // Cada jogador disputa a atração do SEU herói (no online, o Xeno não entra no boxe do Lucas, e o prêmio vai para quem jogou).
  conversarAtracao(npc){
    const atr = npc.atracao, idx = this.jogAtivo || 0, eu = this.heroiId, minha = ATRACAO_DE[eu];
    if (this.festival !== 'ativo') { this.falar(npc, ['Ainda estamos montando tudo! O festival começa amanhã. Volte depois de uma boa noite de sono.']); return; }
    if (atr !== minha) { this.falar(npc, [`Você é ruim nisso. Tente ir para ${NOME_ATRACAO[minha]}!`]); return; }
    if (this.noPodio(eu)) {
      this.falar(npc, [this.resFestival(eu) === 1 ? 'O campeão voltou! Ninguém aguentou você esse ano.' : 'Segundo lugar! Bonito demais. Ano que vem é o primeiro!']); return;
    }
    if ((this.atracaoEmUso || {})[atr]) { this.falar(npc, ['Calma! Já tem alguém disputando aqui. Espere a sua vez.']); return; }   // (o Kaiser e o Yone dividem o martelo)
    const intro = {
      bebida: 'Bem-vindo à competição de bebidas! Três rodadas, e cada caneca bate mais forte que a outra. Topa?',
      tiro: 'Tiro ao alvo! Os alvos aparecem e somem rapidinho. Três rodadas. Vai encarar?',
      martelo: 'Martelo de força! Acerte o meio e faça o sino tocar. Três rodadas. Bora?',
      boxe: 'Luta de boxe! Três adversários, um de cada vez, cada um mais duro que o outro. Só punhos, nada de Senkai. Sobe no ringue?',
    }[atr];
    if (this.conversaParticular()) {
      // Normal online: só quem falou participa, numa conversa só dele; o jogo continua para os outros
      this.falar(npc, [intro.replace(/ (Topa|Vai encarar|Bora|Sobe no ringue)\?$/, ' Vamos começar!')], () => this.disputarAtracao(idx, npc, atr, null));
      return;
    }
    this.rodarCena(async c => {
      const r = await c.escolha(npc.nome, intro, ['Participar', 'Agora não']);
      if (r !== 0) return;
      await this.disputarAtracao(idx, npc, atr, c);
    });
  },

  // uma conversa só com o jogador idx; a Promise termina quando ele passa a última fala
  falarPara(idx, npc, falas){ return new Promise(ok => this.comJogador(idx, () => this.falar(npc, falas, ok))); },

  // As três rodadas de uma atração, sempre do jogador idx (o "this" troca de jogador a cada quadro,
  // então nada aqui usa this.p ou this.heroiId depois de esperar). c: a cena (jogo local) ou null (online).
  async disputarAtracao(idx, npc, atr, c){
    const heroi = this.dadosJogador(idx).heroiId;
    const aqui = () => !this.jogadores || (this.jogadores[idx] && this.dadosJogador(idx).heroiId === heroi);   // (no online, ele pode sair da sala no meio)
    const fala = t => c ? c.fala(npc.nome, t) : this.falarPara(idx, npc, [t]);
    this.atracaoEmUso = this.atracaoEmUso || {}; this.atracaoEmUso[atr] = true;
    try {
      let lugar = 1;
      for (let rodada = 1; rodada <= 3; rodada++) {
        if (rodada > 1) await fala(`Rodada ${rodada}! ${rodada === 3 ? 'A última, e a mais difícil!' : 'Agora fica mais difícil.'}`);
        if (!aqui()) return;
        const venceu = await this.comJogador(idx, () => atr === 'boxe' ? this.lutaBoxe(rodada, idx) : this.abrirMinigame(atr, { rodada }));
        if (!aqui()) return;
        if (venceu === null) { await fala('Desistiu antes de começar? Tudo bem, volte quando quiser.'); return; }
        if (!venceu) { lugar = 5 - rodada; break; }
      }
      await this.entregarPremio(idx, npc, lugar, fala);
      this.salvar();
    } finally { this.atracaoEmUso[atr] = false; }
  },

  async entregarPremio(idx, npc, lugar, fala){
    const d = this.dadosJogador(idx), id = d.heroiId, moedas = PREMIO_LUGAR[lugar], principal = id === this.heroiPrincipal();
    const com = fn => this.comJogador(idx, fn);
    this.festRes = this.festRes || {}; this.festPremio = this.festPremio || {}; this.festTerceiro = this.festTerceiro || {};
    const nomeLugar = { 1: 'PRIMEIRO lugar', 2: 'segundo lugar', 3: 'terceiro lugar', 4: 'quarto lugar' }[lugar];
    if (lugar >= 3) {
      const ganha = lugar === 3 && !this.festTerceiro[id] && !(principal && this.festivalTerceiro) ? 1 : 0;
      if (ganha) { this.festTerceiro[id] = true; if (principal) this.festivalTerceiro = true; com(() => { this.ouro += 1; this.desenharItens(); }); $('linhaOuro').style.display = ''; }
      await fala(`Você ficou em ${nomeLugar}.${ganha ? ' Tome 1 moeda pela participação.' : ''} Não desanime: tente de novo até ganhar!`);
      return;
    }
    this.festRes[id] = lugar; if (principal) this.festivalRes = lugar;
    som('conquista'); som('torcida');
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(30, d.p.x, d.p.y - 30); if (idx === 0) this.cameras.main.flash(250, 255, 240, 160);
    await fala(`Parabéns! ${nomeLugar.charAt(0).toUpperCase() + nomeLugar.slice(1)}! Aqui estão ${moedas} moedas.`);
    com(() => { this.ouro += moedas; if (lugar === 1) this.conquistar('festival'); }); $('linhaOuro').style.display = '';
    // prêmio especial de cada herói (uma vez por herói)
    if (!this.festPremio[id] && !(principal && this.festivalPremio && !Object.keys(this.festPremio).length)) {
      this.festPremio[id] = true; this.festivalPremio = true;
      const dar = (item, troca) => com(() => {
        if (troca && this.temItem(item)) { this.ouro += 20; this.faixa(troca, 4000); } else this.receberItem(item, true);
      });
      const especial = {
        xeno: async () => { await fala('E o seu prêmio especial: um par de adagas! Leves e afiadas: você bate mais rápido e com o dobro de força.'); dar('adagasDuplas', 'Você já tinha as adagas duplas: ganhou 20 moedas no lugar.');
          await fala('E leve também esta pedra. Dizem que ela leva quem a usa para outro lugar... guarde bem, um dia ela vai servir.'); dar('pedraTeleporte'); },
        lucas: async () => { await fala('E mais: dois ingressos para a exposição do museu do Reino dos Cogumelos! Leve alguém com você.'); dar('ingressos'); },
        yone: async () => { await fala('E um prêmio à altura desses braços: uma marreta! Metade da do Robson, mas bate que é uma beleza.'); dar('marretaYone'); },
        gatovei: async () => { await fala('Era pra ter um prêmio especial... mas os prêmios acabaram! Leve mais 20 moedas no lugar.'); com(() => { this.ouro += 20; }); },
        kaiser: async () => { await fala('E o seu prêmio especial: duas espadas, uma pra cada mão! O dobro de lâmina, o dobro de estrago.'); dar('duasEspadas', 'Você já tinha as duas espadas: ganhou 20 moedas no lugar.'); },
      }[id];
      if (especial) await especial();
      this.armarBotsFestival();
    }
    com(() => { this.desenharItens(); this.verificarMoedas(); }); this.textoMissaoFestival();
  },

  // ---------- luta de boxe do Lucas ----------
  // Uma rodada: o Lucas é levado ao ringue e enfrenta um lutador. Só punhos (sem Senkai, técnica, arma ou itens).
  // Ninguém morre: quem chega a 1 de vida perde a rodada. Devolve uma Promise: true (venceu) ou false (perdeu).
  lutaBoxe(rodada, idx = this.jogAtivo || 0){
    const B = BOXE[rodada - 1], R = FESTIVAL.ringue, cam = this.cameras.main, d = this.dadosJogador(idx), p = d.p;
    const minhaTela = idx === 0 || !this.jogadores;   // (a câmera daqui só acompanha se é o herói daqui; o convidado vê na tela dele)
    const naCena = this.estado === 'cena';
    return new Promise(ok => {
      if (minhaTela) cam.fadeOut(400, 0, 0, 0);
      this.time.delayedCall(450, () => {
        this.voltaBoxe = this.voltaBoxe || { x: p.x, y: p.y };
        p.x = (R.x - R.meio*.55)*T; p.y = R.y*T; p.vida = d.h.vida; p.kx = p.ky = 0; p.invul = 1; p.veneno = 0;
        p.energizado = false; p.carga = 0; p.descanso = null;
        d.boneco.c.setPosition(p.x, p.y); if (minhaTela) { cam.centerOn(p.x, p.y); cam.fadeIn(400, 0, 0, 0); }
        // ninguém mais fica dentro das cordas (o ringue é só dos dois lutadores)
        if (this.jogadores) this.jogadores.forEach((_, i) => { const q = this.dadosJogador(i).p; if (q !== p && this.dentroRingue(q.x, q.y, q.r + 20)) { q.y = (R.y + R.meio + 1.4)*T; this.dadosJogador(i).boneco.c.setPosition(q.x, q.y); } });
        const e = this.adicionarInimigo('boxeador', 'boxe', (R.x + R.meio*.55)*T, R.y*T);
        e.M = { ...MONSTROS.boxeador, nome: B.nome, vida: B.vida, dano: B.dano, vel: B.vel };
        e.vida = e.max = B.vida; e.heroi = B.id; e.B = B; e.tSoco = 1.2; e.semContato = true;
        e.s.setTexture(B.id, 0).setOrigin(.5, .96); e.sb.setScale(.8);
        e.maos = this.add.sprite(e.x, e.y, B.id + '_maos', 0).setOrigin(.5, .96).setTint(0xd23c3c);   // luvas vermelhas
        $('nomeChefe').textContent = `${B.nome} (rodada ${rodada})`; $('chefe').classList.add('on'); this.chefeHud = e;   // a barra de chefe mostra a vida do lutador
        this.boxe = { e, rodada, ok, fim: false, p, idx, naCena }; this.limparMonstrosBoxe();
        if (naCena) this.estado = 'jogando';   // a luta acontece no meio da cutscene do festival: o jogador controla o herói
        this.comJogador(idx, () => this.faixa(`Rodada ${rodada}: ${B.nome}! Só vale soco.`, 2500));
      });
    });
  },

  // o herói (de quem está jogando agora) está lutando boxe: sem arma, Senkai nem técnica
  noBoxe(){ return !!(this.boxe && this.boxe.p === this.p); },

  // Movimento do lutador: chega perto, prepara o soco (pisca) e soca. Devolve true (velocidade em e.vBox).
  movimentoBoxe(e, dt, dx, dy, d){
    const B = e.B;
    if (!this.boxe || this.boxe.fim) { e.vBox = [0, 0]; e.fase = null; e.s.clearTint(); return true; }   // nocaute: ninguém anda nem bate mais
    if (e.fase === 'preparandoSoco') {
      e.tFase -= dt; e.s.setTint(Math.floor(e.tFase*14) % 2 ? 0xffd34d : 0xffffff); e.vBox = [0, 0];
      if (e.tFase <= 0) {
        e.fase = null; e.s.clearTint(); e.tSoco = B.intervalo[0] + Math.random()*(B.intervalo[1] - B.intervalo[0]);
        const bx = this.boxe, q = bx.p;
        if (d < 66) { if (this.comJogador(bx.idx, () => this.tomarDano(e.M.dano, e))) { this.texto(q.x, q.y - 74, 'POW!', '#ff8f8f'); som('acerto'); } }
        else this.texto(e.x, e.y - 60, 'Errou!', '#c9d4d8');
      }
      return true;
    }
    e.tSoco -= dt;
    if (d < 58 && e.tSoco <= 0) { e.fase = 'preparandoSoco'; e.tFase = B.preparo; e.vBox = [0, 0]; return true; }
    const v = d > 46 ? e.M.vel : 0; e.vBox = [dx/d*v, dy/d*v];
    return true;
  },

  // Dentro do ringue, ninguém sai das cordas.
  // Durante o boxe, nenhum monstro comum fica no mapa (eles poderiam nascer dentro do ringue).
  // Os que somem voltam a nascer depois da luta (criarInimigo espera o boxe acabar).
  limparMonstrosBoxe(){
    for (const e of [...this.inimigos]) {
      if (['boxeador', 'chefe', 'skinwalker'].includes(e.tipo) || !e.zona) continue;
      e.s.destroy(); e.sb.destroy(); { const _i = this.inimigos.indexOf(e); if (_i >= 0) this.inimigos.splice(_i, 1); }
      this.criarInimigo(e.tipo, e.zona);
    }
  },

  dentroRingue(x, y, r){
    const R = FESTIVAL.ringue, m = R.meio*T - 10 - r;
    return Math.abs(x - R.x*T) < m && Math.abs(y - R.y*T) < m;
  },

  fimRodadaBoxe(venceu){
    const bx = this.boxe; if (!bx || bx.fim) return;
    bx.fim = true; const e = bx.e, cam = this.cameras.main;
    const q = bx.p, d = this.dadosJogador(bx.idx), minhaTela = bx.idx === 0 || !this.jogadores;
    this.texto(venceu ? e.x : q.x, (venceu ? e.y : q.y) - 80, 'NOCAUTE!', venceu ? '#ffd34d' : '#ff4d6d');
    this.cameras.main.shake(300, .01); som(venceu ? 'conquista' : 'morte');
    if (venceu) this.tweens.add({ targets: [e.s, e.maos], angle: 90, duration: 300 });
    this.time.delayedCall(1400, () => {
      if (minhaTela) cam.fadeOut(400, 0, 0, 0);
      this.time.delayedCall(450, () => {
        const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
        e.s.destroy(); e.sb.destroy(); e.maos.destroy();
        $('chefe').classList.remove('on'); if (this.chefeHud === e) this.chefeHud = null;
        q.vida = d.h.vida;
        const v = this.voltaBoxe; q.x = v.x; q.y = v.y; d.boneco.c.setPosition(q.x, q.y);
        if (minhaTela) { cam.centerOn(q.x, q.y); cam.fadeIn(400, 0, 0, 0); }
        this.boxe = null; if (!venceu || bx.rodada === 3) this.voltaBoxe = null;
        if (bx.naCena) this.estado = 'cena';
        bx.ok(venceu);
      });
    });
  },
};
