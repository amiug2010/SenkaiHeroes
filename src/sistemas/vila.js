import { $ } from '../util.js';
import { T } from '../mundo/constantes.js';
import { ITENS } from './missoes.js';
import { som } from '../audio/efeitos.js';

// Missões da vila: o Pescador, a Lavradora e a Criança pedem ajuda. Só depois de ajudar os três o Robson
// fala do Lobo Gigante (a última missão do capítulo). Até lá, a arena do lobisomem fica fechada por pedras.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// alvo: tipos de monstro que contam; qtd: quantos derrotar. busca: item a achar no mapa.
export const MISSOES_VILA = {
  lobos:     { npc: 'pescador', titulo: 'Lobos no caminho do píer', alvo: ['lobo', 'loboAlfa'], qtd: 5, moedas: 8, xp: 10,
               pedido: ['Herói, os lobos andam rondando a estrada da praia. Ninguém mais leva peixe pra vila.',
                        'Derrota cinco deles pra mim? Eu pago com o que tenho.'],
               lembrete: 'Ainda tem lobo rondando por aí. Faltam {falta}.',
               fim: ['Cinco lobos a menos! Agora eu posso voltar pro mar em paz.', 'Tome, é pouco, mas é de coração.'] },
  cobras:    { npc: 'lavradora', titulo: 'Cobras na plantação', alvo: ['cobra'], qtd: 3, moedas: 8, xp: 10, extra: 'torta',
               pedido: ['Ai, que bom que você apareceu! Tem cobra no meio da plantação, ninguém tem coragem de colher.',
                        'Elas vêm da floresta. Derrota três delas pra mim?'],
               lembrete: 'As cobras continuam lá na floresta. Faltam {falta}.',
               fim: ['Você conseguiu! A colheita está salva.', 'Leve essas moedas e uma torta de frutas, quentinha.'] },
  brinquedo: { npc: 'crianca', titulo: 'O pião perdido', busca: 'brinquedo', moedas: 6, xp: 10,
               pedido: ['Herói... eu perdi meu pião na floresta, perto das pedras grandes ao sudeste.',
                        'Minha mãe não me deixa ir lá sozinho. Você acha ele pra mim?'],
               lembrete: 'Achou meu pião? Ele é azul e vermelho. Perdi lá pro sudeste da floresta...',
               fim: ['MEU PIÃO! Você achou!', 'Toma, são todas as minhas moedas. Você é o melhor herói do mundo!'] },
};
const ORDEM_VILA = ['lobos', 'cobras', 'brinquedo'];
// onde o pião caiu (em blocos): na floresta a sudeste da vila
const LUGAR_PIAO = { x: 112, y: 38 };

export const sistemaVila = {
  iniciarVila(){
    this.missoesVila = Object.fromEntries(ORDEM_VILA.map(k => [k, { estado: 'nenhuma', n: 0 }]));
    this.piao = null;
  },

  // Saves antigos não têm missões da vila: completa o que faltar.
  ajustarMissoesVila(){
    const m = this.missoesVila || {};
    for (const k of ORDEM_VILA) if (!m[k]) m[k] = { estado: 'nenhuma', n: 0 };
    this.missoesVila = m;
  },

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
    const k = ORDEM_VILA.find(id => MISSOES_VILA[id].npc === npc.id); if (!k) return null;
    const M = MISSOES_VILA[k], s = this.missoesVila[k];
    if (s.estado === 'concluida') return null;
    if (s.estado === 'nenhuma') return { falas: M.pedido, aoFim: () => this.aceitarMissaoVila(k) };
    if (M.busca && this.temItem(M.busca)) s.estado = 'pronta';
    if (s.estado === 'pronta') return { falas: M.fim, aoFim: () => this.concluirMissaoVila(k) };
    return { falas: [M.lembrete.replace('{falta}', M.qtd - s.n)], aoFim: null };
  },

  aceitarMissaoVila(k){
    const s = this.missoesVila[k]; s.estado = 'aceita'; s.n = 0;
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
    this.faixa(msg + (this.vilaConcluida() ? '. O Robson quer falar com você.' : '.'), 5000);
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
    this.atualizarTextoVila(); this.verificarMoedas(); this.salvar();
  },

  // um monstro derrotado conta para as missões de caça aceitas
  progressoVila(tipo){
    for (const k of ORDEM_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k];
      if (s.estado !== 'aceita' || !M.alvo || !M.alvo.includes(tipo)) continue;
      s.n++;
      if (s.n >= M.qtd) { s.estado = 'pronta'; this.faixa(`${M.titulo}: pronto! Volte e fale com quem pediu.`, 3500); som('missao'); }
      else this.texto(this.p.x, this.p.y - 90, `${M.titulo}: ${s.n}/${M.qtd}`, '#ffe9a8');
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
    // procura um lugar livre perto do ponto combinado
    let x = LUGAR_PIAO.x*T + 16, y = LUGAR_PIAO.y*T + 16;
    for (let r = 0; r < 12 && this.bloqueado(x, y, 14); r++) { x = (LUGAR_PIAO.x + Math.round(Math.cos(r)*r))*T + 16; y = (LUGAR_PIAO.y + Math.round(Math.sin(r)*r))*T + 16; }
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
    for (const k of ORDEM_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k];
      if (s.estado === 'aceita') linhas.push(M.busca ? `${M.titulo}` : `${M.titulo} ${s.n}/${M.qtd}`);
      if (s.estado === 'pronta') linhas.push(`${M.titulo}: volte à vila`);
    }
    this.hud('missaoVila', 't', linhas.join(' · '));
  },

  // lista para o diário (src/sistemas/diario.js)
  listaMissoes(){
    const L = [];
    const historia = $('missao').textContent;
    if (historia) L.push({ titulo: historia, estado: 'aceita', principal: true });
    for (const k of ORDEM_VILA) {
      const M = MISSOES_VILA[k], s = this.missoesVila[k], quem = this.npcs.find(n => n.id === M.npc);
      if (s.estado === 'nenhuma') continue;
      L.push({ titulo: M.titulo, quem: quem ? quem.nome : '', estado: s.estado,
               progresso: M.qtd ? `${Math.min(s.n, M.qtd)}/${M.qtd}` : s.estado === 'aceita' ? 'Procure na floresta a sudeste' : '' });
    }
    const lobo = this.recompensaDada ? 'concluida' : this.missaoLobo === 'aceita' || this.temPata ? 'aceita' : this.vilaConcluida() ? 'disponivel' : 'bloqueada';
    L.push({ titulo: 'O Lobo Gigante (último do capítulo)', quem: 'Robson', estado: lobo,
             progresso: lobo === 'bloqueada' ? `Ajude a vila primeiro (${this.missoesVilaFeitas()}/3)` : lobo === 'disponivel' ? 'Fale com o Robson' : '' });
    if (this.festival && this.festival !== 'nenhum') {
      const res = this.festivalRes;
      L.push({ titulo: 'Festival da vila', quem: 'Vila de Robson', estado: res ? 'concluida' : this.festival === 'ativo' ? 'aceita' : 'bloqueada',
               progresso: res ? `Você ficou em ${res}º lugar` : this.festival === 'ativo' ? 'Vá até a sua atração' : !this.grupoFormado ? 'Conheça os viajantes perto da estalagem' : 'Começa amanhã: descanse na fogueira' });
    }
    return L;
  },
};
