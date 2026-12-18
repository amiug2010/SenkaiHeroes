import { $ } from '../util.js';
import { T, MH, MUNDO_W, m1 } from '../mundo/constantes.js';
import { ITENS } from './missoes.js';
import { som } from '../audio/efeitos.js';

// Missões da vila: o Pescador, a Lavradora e a Criança pedem ajuda. Só depois de ajudar os três o Robson
// fala do Lobo Gigante (a última missão do capítulo). Até lá, a arena do lobisomem fica fechada por pedras.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// alvo: tipos de monstro que contam; qtd: quantos derrotar. busca: item a achar no mapa.
export const MISSOES_VILA = {
  lobos:     { npc: 'pescador', titulo: 'Lobos no caminho do lago', alvo: ['lobo', 'loboAlfa'], qtd: 5, moedas: 8, xp: 10,
               pedido: ['Herói, os lobos andam rondando o caminho do lago. Ninguém mais leva peixe pra vila.',
                        'Derrota {qtd} deles pra mim? Eu pago com o que tenho... e ainda te ensino a pescar.'],
               lembrete: 'Ainda tem lobo rondando por aí. Faltam {falta}.',
               fim: ['Menos lobos no caminho! Agora eu posso voltar pro lago em paz.', 'Tome, é pouco, mas é de coração.',
                     'E promessa é promessa: vou te ensinar a pescar.',
                     'Vá até o píer, jogue a linha e fique de olho: quando o peixe morder, puxe na hora certa. Nem antes, nem depois.',
                     'A vara fica lá no píer. Pode usar quando quiser. Peixe cru enche a barriga, mas assado na fogueira fica bem melhor!'] },
  cobras:    { npc: 'lavradora', titulo: 'Cobras na plantação', alvo: ['cobra'], qtd: 3, moedas: 8, xp: 10, extra: 'torta',
               pedido: ['Ai, que bom que você apareceu! Tem cobra no meio da plantação, ninguém tem coragem de colher.',
                        'Elas vêm da floresta. Derrota {qtd} delas pra mim?'],
               lembrete: 'As cobras continuam lá na floresta. Faltam {falta}.',
               fim: ['Você conseguiu! A colheita está salva.', 'Leve essas moedas e uma torta de frutas, quentinha.'] },
  brinquedo: { npc: 'crianca', titulo: 'O pião perdido', busca: 'brinquedo', moedas: 6, xp: 10,
               pedido: ['Herói... eu perdi meu pião na floresta. Fui brincar escondido e ele caiu em algum lugar...',
                        'Eu não lembro onde! Pode ser em qualquer canto da floresta. Você procura pra mim? Ele brilha um pouquinho.'],
               lembrete: 'Achou meu pião? Ele é azul e vermelho e brilha um pouquinho. Pode estar em qualquer lugar da floresta...',
               fim: ['MEU PIÃO! Você achou!', 'Toma, são todas as minhas moedas. Você é o melhor herói do mundo!'] },
  // ----- extras do começo (opcionais: não contam para liberar o Lobo Gigante) -----
  golensPedra: { npc: 'armadureira', titulo: 'Pedra dos golens', alvo: ['golem'], qtd: 3, moedas: 12, xp: 15, extra: 'bandagem',
               pedido: ['Você tem cara de quem aguenta pancada. Sabe os golens da floresta, aqueles de pedra?',
                        'Eles são lentos, mas batem forte. A pedra do peito deles serve pra reforçar armadura.',
                        'Derrota {qtd} deles pra mim? Fique longe dos golpes e ataque pelas costas.'],
               lembrete: 'Os golens ficam na floresta. Faltam {falta}. Não troque soco com eles, hein!',
               fim: ['Que pedra pesada! Vai dar placas ótimas.', 'Leve essas moedas e uma bandagem. Com golem por perto, você vai precisar.'] },
  macacos:   { npc: 'mascate', titulo: 'Macacos na estrada', alvo: ['macaco'], qtd: 2, moedas: 10, xp: 12, extra: 'pao',
               pedido: ['Herói, toda vez que eu levo mercadoria pela estrada, os macacos me enchem de banana na cabeça!',
                        'Não adianta bater neles, ficam lá no alto. Tem que derrubar a árvore: com um machado ou com um soco de Senkai.',
                        'Derruba {qtd} macacos pra mim?'],
               lembrete: 'Os macacos continuam nas árvores perto das estradas. Faltam {falta}. Derrube a árvore deles!',
               fim: ['Agora sim, a estrada está tranquila! Nenhuma banana na cabeça hoje.', 'Toma, umas moedas e um pão caseiro da minha banca.'] },
  // ----- depois do festival: o grupo segue o herói e a vila tem mais trabalho -----
  ratos:     { npc: 'mascate', titulo: 'Ratos roxos no estoque', alvo: ['rato'], qtd: 15, moedas: 15, xp: 25, depois: true,
               pedido: ['Herói! Uns ratos esquisitos, roxos, apareceram no meu estoque. Roeram tudo!',
                        'Eles vêm daquela dimensão roxa, do outro lado do portal. Derrota {qtd} deles pra eles pararem de vir?'],
               lembrete: 'Ainda tem rato roxo roendo meu estoque. Faltam {falta}.',
               fim: ['Nenhum rato à vista! Meu estoque agradece.', 'Toma, é o lucro de uma semana. Bem merecido.'] },
  aranhas:   { npc: 'armadureira', titulo: 'Seda de aranha', alvo: ['aranha'], qtd: 10, moedas: 15, xp: 25, depois: true,
               pedido: ['Sabe o que forra uma armadura melhor que tudo? Seda de aranha roxa.',
                        'Elas ficam na dimensão roxa e no laboratório. Derrota {qtd} delas e me traz a seda?'],
               lembrete: 'Preciso de mais seda. Faltam {falta} aranhas.',
               fim: ['Que seda bonita! Vou fazer as melhores armaduras da região.', 'Leve essas moedas.'] },
  golens:    { npc: 'vendedor', titulo: 'Pedra de golem para a forja', alvo: ['golem'], qtd: 6, moedas: 18, xp: 30, depois: true,
               pedido: ['A pedra dos golens da floresta é a melhor que existe para a forja.',
                        'Derrota {qtd} deles? Com essa pedra eu faço armas que não quebram nunca.'],
               lembrete: 'A forja está esperando. Faltam {falta} golens.',
               fim: ['Que pedra boa! É perfeita para a forja.', 'Tome, e obrigado. Minhas armas vão ficar ainda melhores.'] },
  alfas:     { npc: 'pescador', titulo: 'A matilha dos alfas', alvo: ['loboAlfa'], qtd: 6, moedas: 15, xp: 25, extra: 'torta', depois: true,
               pedido: ['Os lobos comuns sumiram, mas os alfas ficaram mais ousados. Chegam até a beira do lago!',
                        'Derrota {qtd} lobos alfa? Aí sim a pesca volta ao normal.'],
               lembrete: 'Os alfas ainda rondam o lago. Faltam {falta}.',
               fim: ['Os alfas sumiram! Agora sim, o lago em paz.', 'Moedas e uma torta da Lavradora, que ela mandou pra você.'] },
};
const ORDEM_VILA = ['lobos', 'cobras', 'brinquedo'];               // capítulo 1: liberam o Lobo Gigante
const ORDEM_DEPOIS = ['ratos', 'aranhas', 'golens', 'alfas'];       // depois do festival (com o grupo)
const EXTRAS_INICIO = ['golensPedra', 'macacos'];               // opcionais do começo
const TODAS_VILA = [...ORDEM_VILA, ...EXTRAS_INICIO, ...ORDEM_DEPOIS];
const qtdVila = (M, s) => (s && s.qtd) || M.qtd;   // a quantidade fica guardada ao aceitar (com o grupo, multiplicada)
export const LIMITE_MISSOES = 1;   // missões secundárias ao mesmo tempo

export const sistemaVila = {
  iniciarVila(){
    this.missoesVila = Object.fromEntries(TODAS_VILA.map(k => [k, { estado: 'nenhuma', n: 0 }]));
    this.piao = null;
  },

  // Saves antigos não têm missões da vila: completa o que faltar.
  ajustarMissoesVila(){
    const m = this.missoesVila || {};
    for (const k of TODAS_VILA) if (!m[k]) m[k] = { estado: 'nenhuma', n: 0 };
    this.missoesVila = m;
  },

  // Missões secundárias em andamento (vila + Reino dos Cogumelos). Só dá para ter LIMITE_MISSOES ao mesmo tempo (1).
  missoesAtivas(){
    let n = TODAS_VILA.filter(k => ['aceita', 'pronta'].includes(this.missoesVila[k].estado)).length;
    if (this.missoesCogumelo) n += Object.values(this.missoesCogumelo).filter(s => s.estado === 'aceita').length;
    return n;
  },
  falaLimiteMissoes(){ return LIMITE_MISSOES === 1 ? 'Vejo que você já está ocupado com outra missão. Termine ela e volte aqui, que eu tenho um pedido pra você!' : `Vejo que você já está ocupado com ${LIMITE_MISSOES} missões. Termine uma delas e volte aqui, que eu tenho um pedido pra você!`; },
  // Com mais de um jogador (humano), as missões de derrotar ou colher pedem mais: a quantidade é multiplicada
  // pelo número de jogadores. Os aliados do computador não contam.
  multMissao(){ return this.jogadores ? Math.max(1, this.jogadores.filter(j => !j.bot).length) : 1; },

  missoesDepoisLiberadas(){ return !!this.grupoSegue; },
  missoesDepoisFeitas(){ return ORDEM_DEPOIS.filter(k => this.missoesVila[k].estado === 'concluida').length; },

  missoesVilaFeitas(){ return ORDEM_VILA.filter(k => this.missoesVila[k].estado === 'concluida').length; },
  vilaConcluida(){ return this.missoesVilaFeitas() === ORDEM_VILA.length; },

  // A arena do lobisomem fica trancada até o Robson pedir a missão (ou para quem já lutou com ele).
  arenaTrancadaAgora(){ return !!(this.chefe && this.chefe.fase === 'dormindo' && this.missaoLobo === 'nenhuma' && !this.chefeDerrotado && !this.modoDev); },

  atualizarTrancaArena(){
    const trancar = this.arenaTrancadaAgora();
    this.arenaTrancada = trancar;
    if (trancar && !this.pedrasTranca) {
      const { x: cx, y: cy } = this.arenaC, R = this.arenaR, n = Math.ceil(2*Math.PI*R/24);
      this.pedrasTranca = [];
      for (let i = 0; i < n; i++) {
        const a = i/n*Math.PI*2, x = cx + Math.cos(a)*(R + 14), y = cy + Math.sin(a)*(R + 14);
        this.pedrasTranca.push(this.add.image(x, y, 'barreira').setOrigin(.5, 1).setDepth(y).setFlipX(i % 2 === 0));
      }
    } else if (!trancar && this.pedrasTranca) {
      this.pedrasTranca.forEach((b, i) => this.tweens.add({ targets: b, y: b.y + 40, alpha: 0, duration: 400, delay: i*8, onComplete: () => b.destroy() }));
      this.pedrasTranca = null;
    }
  },

  // Com a arena trancada, ninguém (nem o herói) atravessa o círculo de pedras.
  bloqueioTranca(e, x, y){
    if (!this.arenaTrancada || !e.ehJogador) return false;
    return Math.hypot(x - this.arenaC.x, y - this.arenaC.y) < this.arenaR + 30;
  },

  // ---------- conversa com os moradores ----------
  // Devolve { falas, aoFim } quando o morador tem algo a dizer sobre a missão dele; senão, null.
  falasMissaoVila(npc){
    // a primeira missão desse morador que ainda não foi concluída (as de depois do festival só aparecem com o grupo)
    const k = TODAS_VILA.find(id => MISSOES_VILA[id].npc === npc.id && this.missoesVila[id].estado !== 'concluida' && (!MISSOES_VILA[id].depois || this.missoesDepoisLiberadas()));
    if (!k) return null;
    const M = MISSOES_VILA[k], s = this.missoesVila[k];
    if (s.estado === 'nenhuma') {
      if (this.missoesAtivas() >= LIMITE_MISSOES) return { falas: [this.falaLimiteMissoes()], aoFim: null };
      const q = M.qtd ? M.qtd*this.multMissao() : 0;
      return { falas: M.pedido.map(f => f.replace('{qtd}', q)), aoFim: () => this.aceitarMissaoVila(k) };
    }
    if (M.busca && this.temItem(M.busca)) s.estado = 'pronta';
    if (s.estado === 'pronta') return { falas: M.fim, aoFim: () => this.concluirMissaoVila(k) };
    return { falas: [M.lembrete.replace('{falta}', qtdVila(M, s) - s.n)], aoFim: null };
  },

  aceitarMissaoVila(k){
    const s = this.missoesVila[k]; s.estado = 'aceita'; s.n = 0;
    if (MISSOES_VILA[k].qtd) s.qtd = MISSOES_VILA[k].qtd*this.multMissao();   // buscar um item não muda com o grupo
    if (k === 'brinquedo') this.colocarPiao();
    this.faixa(`Nova missão: ${MISSOES_VILA[k].titulo}`, 3200); som('missao');
    this.atualizarTextoVila(); this.salvar();
  },

  concluirMissaoVila(k){
    const M = MISSOES_VILA[k], s = this.missoesVila[k];
    s.estado = 'concluida';
    if (M.busca) this.tirarDeTudo(M.busca);
    this.ganharOuro(M.moedas); $('linhaOuro').style.display = '';   // com 2 jogadores, para os dois
    let msg = `Missão concluída: ${M.titulo}! +${M.moedas} moedas`;
    if (M.extra) { const onde = this.receberItem(M.extra, true); msg += ` e ${ITENS[M.extra].nome}` + (onde === 'mochila' ? ' (na mochila)' : ''); }
    this.desenharItens(); this.ganharXp(M.xp); som('missao');
    this.conquistar('missaoVila'); if (this.vilaConcluida()) this.conquistar('vilaToda');
    const fimDepois = M.depois && this.missoesDepoisFeitas() === ORDEM_DEPOIS.length;
    this.faixa(msg + (fimDepois ? '. A vila inteira agradece! O Robson quer falar com você.' : M.depois ? '.' : this.vilaConcluida() ? '. O Robson quer falar com você.' : '.'), 5000);
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
    this.atualizarTextoVila(); this.verificarMoedas(); this.salvar();
    if (k === 'lobos') this.time.delayedCall(5200, () => this.faixa('Você aprendeu a pescar! Vá até o píer do lago, ao sul da vila.', 4500));
  },
  sabePescar(){ return !!(this.missoesVila && this.missoesVila.lobos && this.missoesVila.lobos.estado === 'concluida'); },

  // um monstro derrotado conta para as missões de caça aceitas
  progressoVila(tipo){
    for (const k of TODAS_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k];
      if (s.estado !== 'aceita' || !M.alvo || !M.alvo.includes(tipo)) continue;
      s.n++;
      if (s.n >= qtdVila(M, s)) { s.estado = 'pronta'; this.faixa(`${M.titulo}: pronto! Volte e fale com quem pediu.`, 3500); som('missao'); }
      else this.texto(this.p.x, this.p.y - 90, `${M.titulo}: ${s.n}/${qtdVila(M, s)}`, '#ffe9a8');
      this.atualizarTextoVila();
    }
  },

  temItem(id){ return this.itens.some(it => it && it.id === id) || this.mochila.includes(id); },
  tirarDeTudo(id){
    const i = this.itens.findIndex(it => it && it.id === id);
    if (i >= 0) { this.itens[i] = null; if (this.slot === i) this.slot = null; this.desenharItens(); return; }
    const j = this.mochila.indexOf(id); if (j >= 0) this.mochila.splice(j, 1);
  },

  // ---------- o pião perdido ----------
  colocarPiao(){
    if (this.piao || this.temItem('brinquedo')) return;
    // um lugar livre qualquer da floresta (onde os monstros andam), sorteado de novo a cada vez
    let x = 0, y = 0;
    for (let n = 0; n < 600; n++) {
      x = (m1(25) + 4 + Math.random()*(MUNDO_W - m1(25) - 8))*T; y = (3 + Math.random()*(MH - 6))*T;
      if ([2, 3].includes(this.tile(x, y)) && !this.bloqueado(x, y, 16) && this.naZona(x, y, 'floresta')) break;
    }
    const spr = this.add.image(x, y, 'brinquedo').setOrigin(.5, .8).setDepth(y).setScale(1.5);
    const brilho = this.add.circle(x, y - 6, 16, 0xfff2a8, .35).setDepth(y - 1);
    this.tweens.add({ targets: brilho, scale: 1.6, alpha: 0, duration: 1100, repeat: -1 });
    this.piao = { x, y, spr, brilho };
    this.interativos.push({ tipo: 'piao', x, y, raio: 44 });
  },

  pegarPiao(){
    if (!this.piao) return;
    if (this.receberItem('brinquedo') === 'cheia') { this.faixa('A barra e a mochila estão cheias. Libere um espaço para pegar o pião.', 3000); return; }
    this.piao.spr.destroy(); this.piao.brilho.destroy();
    this.interativos = this.interativos.filter(i => i.tipo !== 'piao'); this.piao = null;
    this.missoesVila.brinquedo.estado = 'pronta';
    this.faixa('Você achou o pião! Leve para a Criança, na vila.', 3500); som('moeda');
    this.atualizarTextoVila();
  },

  // ---------- texto das missões no canto da tela ----------
  atualizarTextoVila(){
    const linhas = [];
    for (const k of TODAS_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k];
      if (s.estado === 'aceita') linhas.push(M.busca ? `${M.titulo}` : `${M.titulo} ${s.n}/${qtdVila(M, s)}`);
      if (s.estado === 'pronta') linhas.push(`${M.titulo}: volte à vila`);
    }
    if (this.linhasMissoesCogumelo) linhas.push(...this.linhasMissoesCogumelo());
    this.hud('missaoVila', 't', linhas.join(' · '));
  },

  // ---------- seta verde: aponta para onde a missão continua ----------
  // Missão pronta (falta só entregar), passo da história (bater na porta do Robson, os trigêmeos...) ou a 2ª temporada.
  // Alvo fora da tela: seta verde na borda, apontando para o mais perto. Alvo na tela: a seta flutua em cima da cabeça dele.
  npcsMissaoPronta(){
    const ids = [];
    for (const k of TODAS_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k];
      if (s.estado === 'pronta' || (s.estado === 'aceita' && M.busca && this.temItem(M.busca))) ids.push(M.npc);
    }
    if (this.idsMissaoProntaCogumelo) ids.push(...this.idsMissaoProntaCogumelo());
    if (this.temPata && !this.recompensaDada) ids.push('robson');
    return ids;
  },
  // todos os lugares para onde as missões apontam agora (só no mapa onde o herói está). alt: altura da cabeça/porta
  alvosMissao(){
    const pontos = this.alvosSetaT2 && this.alvosSetaT2();   // 2ª temporada: casas, poço, casa do Robson (src/sistemas/temporada2.js)
    if (pontos) return pontos.map(q => ({ x: q.x, y: q.y, alt: 62 }));
    const L = [], lim = this.cameras.main.getBounds(), ids = this.npcsMissaoPronta();
    if (this.arcoCogumelo === 2) ids.push('cogumelo2');   // história: falar com os trigêmeos no banco da praça
    if (!this.recompensaDada && !this.temPata && this.missaoLobo === 'nenhuma' && this.vilaConcluida && this.vilaConcluida()) ids.push('robson');   // história: o Robson pede o Lobo Gigante
    for (const n of this.npcs) {
      if (!ids.includes(n.id) || !lim.contains(n.x, n.y) || (n.b && n.b.c && n.b.c.visible === false)) continue;
      L.push({ x: n.x, y: n.y, alt: 64 });
    }
    if (this.podeBaterNaPorta && this.podeBaterNaPorta()) {   // história: bater na porta da casa verde (o Robson)
      const porta = (this.interativos || []).find(i => i.tipo === 'porta');
      if (porta && lim.contains(porta.x, porta.y)) L.push({ x: porta.x, y: porta.y, alt: 62 });
    }
    return L;
  },
  atualizarSetaMissao(){
    if (!this.setaMissao || !this.setaMissao.scene) { this.setaMissao = this.add.image(0, 0, 'setaJogador').setDepth(95001).setVisible(false); this.setaMissao.espelhoNao = true; }
    const seta = this.setaMissao, cam = this.cameras.main, cabeca = this.setasCabeca || (this.setasCabeca = []);
    const esconder = () => { seta.setVisible(false); for (const s of cabeca) s.setVisible(false); };
    if (!(this.estado === 'jogando' || this.estado === 'dialogo') || this.telaDividida || !this.npcs || !this.missoesVila || (this.ehConvidado && this.ehConvidado())) { esconder(); return; }
    const p = this.p, alvos = this.alvosMissao(), v = cam.worldView, m = 6;
    // na tela: o meio do corpo dele (ou da porta) aparece
    const naTela = a => a.x > v.x + m && a.x < v.right - m && a.y - a.alt*.5 > v.y + m && a.y - a.alt*.5 < v.bottom - m;
    let fora = null, dm = Infinity, n = 0, algumNaTela = false;
    for (const a of alvos) {
      if (naTela(a)) {
        algumNaTela = true;
        if (this.estado !== 'jogando') continue;   // (durante as conversas, a seta de cima da cabeça some)
        let s = cabeca[n];
        if (!s || !s.scene) { s = cabeca[n] = this.add.image(0, 0, 'setaJogador').setDepth(95001).setTint(0x3ddc6a); s.espelhoNao = true; }
        const y = Math.max(v.y + 14, a.y - a.alt - 12 + Math.sin(this.agora*5)*5);   // flutua (e não sai pelo topo da tela)
        s.setVisible(true).setPosition(a.x, y).setRotation(Math.PI).setScale(1.5);
        n++;
      } else { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < dm) { dm = d; fora = a; } }
    }
    for (let i = n; i < cabeca.length; i++) cabeca[i].setVisible(false);
    // a da borda só aparece quando nenhum alvo está na tela
    if (fora && !algumNaTela) this.posicionarSeta(seta, cam, fora, 0x3ddc6a); else seta.setVisible(false);
  },

  // lista para o diário (src/sistemas/diario.js)
  listaMissoes(){
    const L = [];
    const historia = $('missao').textContent;
    if (historia) L.push({ titulo: historia, estado: 'aceita', principal: true });
    for (const k of TODAS_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k], quem = this.npcs.find(n => n.id === M.npc);
      if (s.estado === 'nenhuma') continue;
      L.push({ titulo: M.titulo, quem: quem ? quem.nome : '', estado: s.estado,
               progresso: M.qtd ? `${Math.min(s.n, qtdVila(M, s))}/${qtdVila(M, s)}` : s.estado === 'aceita' ? 'Procure pela floresta (ele brilha)' : '' });
    }
    const lobo = this.recompensaDada ? 'concluida' : this.missaoLobo === 'aceita' || this.temPata ? 'aceita' : this.vilaConcluida() ? 'disponivel' : 'bloqueada';
    L.push({ titulo: 'O Lobo Gigante (último do capítulo)', quem: 'Robson', estado: lobo,
             progresso: lobo === 'bloqueada' ? `Ajude a vila primeiro (${this.missoesVilaFeitas()}/3)` : lobo === 'disponivel' ? 'Fale com o Robson' : '' });
    if (this.listaMissoesCogumelo && this.arcoCogumelo >= 1) L.push(...this.listaMissoesCogumelo());
    if (this.festival && this.festival !== 'nenhum') {
      const res = this.festivalRes;
      L.push({ titulo: 'Festival da vila', quem: 'Vila de Robson', estado: res ? 'concluida' : this.festival === 'ativo' ? 'aceita' : 'bloqueada',
               progresso: res ? `Você ficou em ${res}º lugar` : this.festival === 'ativo' ? 'Vá até a sua atração' : !this.grupoFormado ? 'Conheça os viajantes perto da estalagem' : 'Começa amanhã: descanse na fogueira' });
    }
    return L;
  },
};
