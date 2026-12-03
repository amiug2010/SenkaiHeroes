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
  // depois da premiação, os companheiros (bots e o Jogador 2) também recebem a arma do festival
  armarBotsFestival(){
    const lista = this.jogadores || [], eu = this.jogAtivo;
    lista.forEach((j, i) => {
      const id = PREMIO_FESTIVAL[j.heroiId];
      if (i === eu || !id || !ITENS[id]) return;   // quem subiu no pódio já ganhou o dele
      this.comJogador(i, () => { if (!this.temItem(id)) this.receberItem(id, true); });
    });
    if (this.desenharItensJ2) this.desenharItensJ2();
  },

  iniciarFestival(){
    this.festival = 'nenhum';   // 'nenhum' → 'preparando' (vila decorada) → 'ativo' (depois de uma noite)
    this.grupoFormado = false; this.grupoSegue = false; this.festivalRes = null; this.festivalPremio = false; this.festivalTerceiro = false;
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

  criarNpcsFestival(){
    if (this.npcsFestival.length) return;
    this.npcsFestival = NPCS_FESTIVAL.map(n => { const o = this.criarNpc(n); this.npcs.push(o); return o; });
  },

  textoMissaoFestival(){
    if (!this.drConcluida || this.lutaSW) return;
    const t = !this.armasDadas ? '' : !this.grupoFormado ? 'Fale com os viajantes perto da estalagem'
      : this.festival === 'preparando' ? 'Descanse na fogueira: o festival começa amanhã'
      : this.festival === 'ativo' && !this.festivalRes ? `Festival: vá até ${NOME_ATRACAO[ATRACAO_DE[this.heroiId]]} (${LUGAR_ATRACAO[ATRACAO_DE[this.heroiId]]})` : '';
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
    if (!silencioso) this.textoMissaoFestival();
  },

  conversarGrupo(npc){
    if (!this.grupoFormado) { this.cenaGrupo(npc); return; }
    if ((this.festivalRes === 1 || this.festivalRes === 2) && !this.grupoSegue) { this.cenaFestivalAmigos(npc); return; }   // fim do festival
    const atr = ATRACAO_DE[npc.id];
    const falas = this.festival === 'ativo'
      ? [`Eu vou tentar ${NOME_ATRACAO[atr]}! E você, já foi na sua?`]
      : [{ xeno: 'Ainda não lembro de nada... mas pelo menos não estou sozinho.', gatovei: 'Festival amanhã! Será que tem comida de graça?', kaiser: 'Um grupo precisa de um plano. Por enquanto, o plano é descansar.', lucas: 'Se tiver luta nesse festival, eu tô dentro.', yone: '...Força. É disso que eu entendo.' }[npc.id]];
    this.falar(npc, falas);
  },

  // O grupo se conhece: todos acordaram numa praia, sem memória.
  cenaGrupo(quem){
    const p = this.p, nome = this.h.nome, g = this.npcsGrupo;
    this.rodarCena(async c => {
      g.forEach(n => { n.fixo = true; this.trazerNpc(n); });
      await Promise.all(g.map((n, i) => c.andarNpc(n, p.x - 70 + i*46, p.y - 60 + (i % 2)*14, 90)));
      g.forEach(n => { n.ang = Math.atan2(p.y - n.y, p.x - n.x); });
      const [a, b, c2, d] = g.map(n => n.nome);
      const primeiro = quem.nome;
      await c.fala(primeiro, 'Ei! Você também veio pelo túnel da montanha?');
      await c.fala(nome, 'Vim. Acordei numa praia do outro lado, sem lembrar de nada. Só do meu nome.');
      await c.fala(a === primeiro ? b : a, 'Espera... comigo foi igualzinho! Acordei na areia, com a cabeça doendo.');
      await c.fala(c2, 'Eu também. E nenhum de nós lembra de como foi parar lá.');
      await c.fala(d, 'Quatro... não, cinco pessoas com a mesma história. Isso não é coincidência.');
      await c.fala(nome, 'Então alguma coisa juntou a gente. Sozinho ninguém vai descobrir o quê.');
      await c.fala(primeiro, 'Então é isso: daqui pra frente, a gente anda junto. Somos um grupo!');
      this.grupoFormado = true; som('missao'); this.conquistar('grupo');
      this.particulas.setParticleTint(0xffe066); this.particulas.explode(30, p.x, p.y - 30);
      this.faixa('Vocês agora são um grupo!', 3500);
      await c.fala(b, 'E amanhã tem festival na vila! Bora descansar na fogueira e esperar o dia chegar.');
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
    this.faixa(`O festival começou! Vá até ${NOME_ATRACAO[ATRACAO_DE[this.heroiId]]}.`, 5000);
    this.textoMissaoFestival(); this.salvar();
  },

  // Festival já disputado (1º ou 2º lugar) + uma noite de sono ou uma ida à dimensão roxa: a vila desmonta tudo.
  fecharFestival(quieto){
    if (this.festival !== 'ativo' || !(this.festivalRes === 1 || this.festivalRes === 2)) return false;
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
  conversarAtracao(npc){
    const atr = npc.atracao, minha = ATRACAO_DE[this.heroiId];
    if (this.festival !== 'ativo') { this.falar(npc, ['Ainda estamos montando tudo! O festival começa amanhã. Volte depois de uma boa noite de sono.']); return; }
    if (atr !== minha) { this.falar(npc, [`Você é ruim nisso. Tente ir para ${NOME_ATRACAO[minha]}!`]); return; }
    if (this.festivalRes === 1 || this.festivalRes === 2) {
      this.falar(npc, [this.festivalRes === 1 ? 'O campeão voltou! Ninguém aguentou você esse ano.' : 'Segundo lugar! Bonito demais. Ano que vem é o primeiro!']); return;
    }
    const intro = {
      bebida: 'Bem-vindo à competição de bebidas! Três rodadas, e cada caneca bate mais forte que a outra. Topa?',
      tiro: 'Tiro ao alvo! Os alvos aparecem e somem rapidinho. Três rodadas. Vai encarar?',
      martelo: 'Martelo de força! Acerte o meio e faça o sino tocar. Três rodadas. Bora?',
      boxe: 'Luta de boxe! Três adversários, um de cada vez, cada um mais duro que o outro. Só punhos, nada de Senkai. Sobe no ringue?',
    }[atr];
    let resultado = null;
    this.rodarCena(async c => {
      const r = await c.escolha(npc.nome, intro, ['Participar', 'Agora não']);
      if (r !== 0) return;
      let lugar = 1;
      for (let rodada = 1; rodada <= 3; rodada++) {
        if (rodada > 1) await c.fala(npc.nome, `Rodada ${rodada}! ${rodada === 3 ? 'A última, e a mais difícil!' : 'Agora fica mais difícil.'}`);
        const venceu = atr === 'boxe' ? await this.lutaBoxe(rodada) : await this.abrirMinigame(atr, { rodada });
        if (venceu === null) { await c.fala(npc.nome, 'Desistiu antes de começar? Tudo bem, volte quando quiser.'); return; }
        if (!venceu) { lugar = 5 - rodada; break; }
      }
      resultado = lugar;
      await this.entregarPremio(c, npc, lugar);
    }).then(() => { if (resultado) this.salvar(); });
  },

  async entregarPremio(c, npc, lugar){
    const moedas = PREMIO_LUGAR[lugar], p = this.p;
    const nomeLugar = { 1: 'PRIMEIRO lugar', 2: 'segundo lugar', 3: 'terceiro lugar', 4: 'quarto lugar' }[lugar];
    if (lugar >= 3) {
      const ganha = lugar === 3 && !this.festivalTerceiro ? 1 : 0;
      if (ganha) { this.festivalTerceiro = true; this.ouro += 1; $('linhaOuro').style.display = ''; this.desenharItens(); }
      await c.fala(npc.nome, `Você ficou em ${nomeLugar}.${ganha ? ' Tome 1 moeda pela participação.' : ''} Não desanime: tente de novo até ganhar!`);
      return;
    }
    this.festivalRes = lugar; som('conquista'); if (lugar <= 2) som('torcida');
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(30, p.x, p.y - 30); this.cameras.main.flash(250, 255, 240, 160);
    await c.fala(npc.nome, `Parabéns! ${nomeLugar.charAt(0).toUpperCase() + nomeLugar.slice(1)}! Aqui estão ${moedas} moedas.`);
    this.ouro += moedas; $('linhaOuro').style.display = '';
    if (lugar === 1) this.conquistar('festival');
    // prêmio especial de cada herói
    if (!this.festivalPremio) {
      this.festivalPremio = true;
      const especial = {
        xeno: async () => { await c.fala(npc.nome, 'E o seu prêmio especial: um par de adagas! Leves e afiadas: você bate mais rápido e com o dobro de força.'); if (this.temItem('adagasDuplas')) { this.ouro += 20; this.faixa('Você já tinha as adagas duplas: ganhou 20 moedas no lugar.', 4000); } else this.receberItem('adagasDuplas', true);
          await c.fala(npc.nome, 'E leve também esta pedra. Dizem que ela leva quem a usa para outro lugar... guarde bem, um dia ela vai servir.'); this.receberItem('pedraTeleporte', true); },
        lucas: async () => { await c.fala(npc.nome, 'E mais: dois ingressos para a exposição do museu do Reino Toad! Leve alguém com você.'); this.receberItem('ingressos', true); },
        yone: async () => { await c.fala(npc.nome, 'E um prêmio à altura desses braços: uma marreta! Metade da do Robson, mas bate que é uma beleza.'); this.receberItem('marretaYone', true); },
        gatovei: async () => { await c.fala(npc.nome, 'Era pra ter um prêmio especial... mas os prêmios acabaram! Leve mais 20 moedas no lugar.'); this.ouro += 20; },
        kaiser: async () => { await c.fala(npc.nome, 'E o seu prêmio especial: duas espadas, uma pra cada mão! O dobro de lâmina, o dobro de estrago.'); if (this.temItem('duasEspadas')) { this.ouro += 20; this.faixa('Você já tinha as duas espadas: ganhou 20 moedas no lugar.', 4000); } else this.receberItem('duasEspadas', true); },
      }[this.heroiId];
      await especial();
      this.armarBotsFestival();
    }
    this.desenharItens(); this.verificarMoedas(); this.textoMissaoFestival();
  },

  // ---------- luta de boxe do Lucas ----------
  // Uma rodada: o Lucas é levado ao ringue e enfrenta um lutador. Só punhos (sem Senkai, técnica, arma ou itens).
  // Ninguém morre: quem chega a 1 de vida perde a rodada. Devolve uma Promise: true (venceu) ou false (perdeu).
  lutaBoxe(rodada){
    const B = BOXE[rodada - 1], R = FESTIVAL.ringue, cam = this.cameras.main, p = this.p;
    return new Promise(ok => {
      cam.fadeOut(400, 0, 0, 0);
      this.time.delayedCall(450, () => {
        this.voltaBoxe = this.voltaBoxe || { x: p.x, y: p.y };
        p.x = (R.x - R.meio*.55)*T; p.y = R.y*T; p.vida = this.h.vida; p.kx = p.ky = 0; p.invul = 1; p.veneno = 0;
        p.energizado = false; p.carga = 0; p.descanso = null;
        this.boneco.c.setPosition(p.x, p.y); cam.centerOn(p.x, p.y); cam.fadeIn(400, 0, 0, 0);
        const e = this.adicionarInimigo('boxeador', 'boxe', (R.x + R.meio*.55)*T, R.y*T);
        e.M = { ...MONSTROS.boxeador, nome: B.nome, vida: B.vida, dano: B.dano, vel: B.vel };
        e.vida = e.max = B.vida; e.heroi = B.id; e.B = B; e.tSoco = 1.2; e.semContato = true;
        e.s.setTexture(B.id, 0).setOrigin(.5, .96); e.sb.setScale(.8);
        e.maos = this.add.sprite(e.x, e.y, B.id + '_maos', 0).setOrigin(.5, .96).setTint(0xd23c3c);   // luvas vermelhas
        $('nomeChefe').textContent = `${B.nome} (rodada ${rodada})`; $('chefe').classList.add('on'); this.chefeHud = e;   // a barra de chefe mostra a vida do lutador
        this.boxe = { e, rodada, ok, fim: false, p }; this.limparMonstrosBoxe();
        this.estado = 'jogando';   // a luta acontece no meio da cutscene do festival: o jogador controla o herói
        this.faixa(`Rodada ${rodada}: ${B.nome}! Só vale soco.`, 2500);
      });
    });
  },

  // Movimento do lutador: chega perto, prepara o soco (pisca) e soca. Devolve true (velocidade em e.vBox).
  movimentoBoxe(e, dt, dx, dy, d){
    const B = e.B;
    if (!this.boxe || this.boxe.fim) { e.vBox = [0, 0]; e.fase = null; e.s.clearTint(); return true; }   // nocaute: ninguém anda nem bate mais
    if (e.fase === 'preparandoSoco') {
      e.tFase -= dt; e.s.setTint(Math.floor(e.tFase*14) % 2 ? 0xffd34d : 0xffffff); e.vBox = [0, 0];
      if (e.tFase <= 0) {
        e.fase = null; e.s.clearTint(); e.tSoco = B.intervalo[0] + Math.random()*(B.intervalo[1] - B.intervalo[0]);
        if (d < 66) { if (this.tomarDano(e.M.dano, e)) { this.texto(this.p.x, this.p.y - 74, 'POW!', '#ff8f8f'); som('acerto'); } }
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
    this.texto(venceu ? e.x : this.p.x, (venceu ? e.y : this.p.y) - 80, 'NOCAUTE!', venceu ? '#ffd34d' : '#ff4d6d');
    this.cameras.main.shake(300, .01); som(venceu ? 'conquista' : 'morte');
    if (venceu) this.tweens.add({ targets: [e.s, e.maos], angle: 90, duration: 300 });
    this.time.delayedCall(1400, () => {
      cam.fadeOut(400, 0, 0, 0);
      this.time.delayedCall(450, () => {
        const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
        e.s.destroy(); e.sb.destroy(); e.maos.destroy();
        $('chefe').classList.remove('on'); if (this.chefeHud === e) this.chefeHud = null;
        const p = this.p; p.vida = this.h.vida;
        const v = this.voltaBoxe; p.x = v.x; p.y = v.y; this.boneco.c.setPosition(p.x, p.y);
        cam.centerOn(p.x, p.y); cam.fadeIn(400, 0, 0, 0);
        this.boxe = null; if (!venceu || bx.rodada === 3) this.voltaBoxe = null;
        this.estado = 'cena'; bx.ok(venceu);
      });
    });
  },
};
