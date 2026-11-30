import Phaser from 'phaser';
import { $ } from '../util.js';
import { T, MH, TOAD, MUSEU, ESTRADA, VC } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { HEROIS } from '../dados/herois.js';
import { ITENS } from './missoes.js';
import { LOJAS } from './lojas.js';
import { CASAS } from './vilaMapa.js';

// Arco do Reino Toad (o fim da primeira temporada):
//   convite do Robson -> viagem de carroça (cantoria, os trigêmeos Toad, ataque dos lobos alfa, o Xeno tomba a carroça)
//   -> portal para o Reino Toad (cidade de cogumelos) -> missões da cidade -> os trigêmeos levam ao museu
//   -> os guardas e o Yone -> exposição (espada e bola lendárias) -> invasão (4 encapuzados) -> "Aquele Cara Lá"
//   -> fuga pelo portal do Xeno -> a Vila de Robson destruída -> tela de fim de temporada.
// O mapa ganhou três áreas novas (src/mundo/constantes.js): o reino ('toad'), o interior do museu ('museu') e a estrada ('estrada').
// this.arcoToad: 0 nada | 1 chegou ao reino | 2 missões feitas (falar com os trigêmeos) | 3 museu | 4 fim da temporada.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOME = id => HEROIS[id].nome;
export const OBJ_TOAD = ['casaCogumeloV', 'casaCogumeloA', 'casaCogumeloZ', 'casaCogumeloR', 'arvoreCogumeloV', 'arvoreCogumeloA', 'posteCogumelo',
  'barracaToad1', 'barracaToad2', 'barracaToad3', 'barracaToad4', 'banco', 'fonteToad', 'carroca', 'carrocaToad', 'carrocaQuebrada',
  'portaoMuseu', 'muroMuseu', 'pedestal', 'pedestalEspada', 'pedestalBola', 'coluna', 'chamaGrande'];
export const PERSONAGENS_TOAD = ['toad1', 'toad2', 'toad3', 'toadCurandeiro', 'toadArmeiro', 'toadArmadureira', 'toadMascate', 'toadQuitandeira',
  'toadIdosa', 'toadCidadao1', 'toadCidadao2', 'guardaPuma', 'guardaLobo', 'invasorPunho', 'invasorKatana', 'invasorArqueiro'];

// Moradores do reino (todos Toads; os vendedores só mudam de roupa). loja: qual loja da vila eles repetem.
export const NPCS_TOAD = [
  { id: 'toadArmeiro', nome: 'Toad Armeiro', tx: 279, ty: 20.8, fixo: true, loja: 'vendedor' },
  { id: 'toadArmadureira', nome: 'Toad Armadureira', tx: 289.5, ty: 20.8, fixo: true, loja: 'armadureira' },
  { id: 'toadMascate', nome: 'Toad Mascate', tx: 279, ty: 31.4, fixo: true, loja: 'mascate' },
  { id: 'toadQuitandeira', nome: 'Toad Quitandeira', tx: 289.5, ty: 31.4, fixo: true, loja: 'lavradora' },
  { id: 'toadCurandeiro', nome: 'Toad Curandeiro', tx: TOAD.curandeiro.x, ty: TOAD.curandeiro.y + .6, fixo: true,
    falas: ['Sou o curandeiro do reino. Machucou? Venha aqui. Quebrou alguma coisa? Venha aqui também... mas apanha.'] },
  { id: 'toadCarteiro', sprite: 'toadCidadao1', nome: 'Toad Carteiro', tx: 270, ty: 27, falas: ['Entrego cartas no reino todo. Já me perdi três vezes hoje.'] },
  { id: 'toadMoradora', sprite: 'toadCidadao2', nome: 'Toad Moradora', tx: 300, ty: 22, falas: ['Bem-vindos ao Reino Toad! Aqui tudo é feito de cogumelo. Até o chão, se você olhar bem.'] },
  { id: 'toadVovo', sprite: 'toadIdosa', nome: 'Vovó Toad', tx: 296, ty: 31, falas: ['Na minha época, o museu era só um cogumelo grande com umas pedras dentro.'] },
  { id: 'toad1', nome: 'Toad 1', tx: 283, ty: 30.2, fixo: true, trigemeo: true },
  { id: 'toad2', nome: 'Toad 2', tx: 284.4, ty: 30.2, fixo: true, trigemeo: true },
  { id: 'toad3', nome: 'Toad 3', tx: 285.8, ty: 30.2, fixo: true, trigemeo: true },
  { id: 'guardaPuma', nome: 'Guarda Puma', tx: TOAD.muro - 1.6, ty: 23.4, fixo: true, falas: ['Museu Real do Reino Toad. Só entra quem tem ingresso.'] },
  { id: 'guardaLobo', nome: 'Guarda Lobo', tx: TOAD.muro - 1.6, ty: 26.8, fixo: true, falas: ['Circulando. Sem ingresso, sem museu.'] },
];

// Missões do reino. cogu: cor do cogumelo (só se colhe até a quantidade pedida). objetos: itens perdidos pela cidade.
export const MISSOES_TOAD = {
  cogumelosV: { npc: 'toadQuitandeira', titulo: 'Cogumelos vermelhos', cogu: 'V', qtd: 8, moedas: 12, xp: 20,
    pedido: ['Forasteiros! Preciso de cogumelos vermelhos para a sopa do festival da colheita.', 'Eles crescem nas árvores-cogumelo vermelhas, nas bordas da cidade. Bata até a árvore estourar! Traga oito.'],
    lembrete: 'Ainda faltam {falta} cogumelos vermelhos.', fim: ['Oito cogumelos! Vai dar sopa para o reino inteiro.', 'Tome, e obrigada!'] },
  cogumelosA: { npc: 'toadCurandeiro', titulo: 'Cogumelos azuis para remédio', cogu: 'A', qtd: 5, moedas: 12, xp: 20,
    pedido: ['Já que estão aqui, sejam úteis. Preciso de cogumelos azuis para os meus remédios.', 'Ficam nas árvores-cogumelo azuis. Cinco bastam.'],
    lembrete: 'Faltam {falta} cogumelos azuis. Sem eles, nada de remédio.', fim: ['Cinco cogumelos azuis, perfeitos. Pelo menos isso vocês não quebraram.', 'Tome as moedas.'] },
  achados: { npc: 'toadCarteiro', titulo: 'Achados e perdidos', objetos: ['oculosVovo', 'regadorDourado', 'flautaToad'], moedas: 15, xp: 25,
    pedido: ['Ai, ai... Perdi três encomendas pela cidade: uns óculos, um regador dourado e uma flauta.', 'A cidade é enorme! Vocês me ajudam a achar? Elas brilham um pouquinho.'],
    lembrete: 'Ainda faltam {falta} encomendas. Elas brilham, procurem pela cidade toda!', fim: ['Todas as encomendas! Vocês salvaram o meu emprego.', 'Tomem, é a minha gorjeta da semana.'] },
};
const ORDEM_TOAD = ['cogumelosV', 'cogumelosA', 'achados'];
const LUGAR_ACHADO = { oculosVovo: [254, 8], regadorDourado: [316, 43], flautaToad: [298, 5] };

// Casas de cogumelo do reino (em blocos) e postes de luz
const CASAS_TOAD = [[256, 12, 'V'], [268, 10, 'A'], [298, 11, 'Z'], [310, 13, 'R'], [254, 38, 'Z'], [266, 41, 'V'], [300, 40, 'A'], [312, 37, 'V'],
  [262, 31, 'R'], [306, 30, 'Z'], [272, 18, 'Z'], [296, 19, 'V'], [250, 21, 'A'], [316, 21, 'R']];
const POSTES_TOAD = [[252, 23], [260, 23], [268, 23], [276, 23], [292, 23], [300, 23], [308, 23], [316, 23], [252, 27.4], [268, 27.4], [300, 27.4], [316, 27.4],
  [282, 10], [282, 16], [282, 36], [282, 42]];

// Invasores do museu: kind -> dados. heroi: com quem cada um luta.
const INVASORES = {
  punho:    { sprite: 'invasorPunho', nome: 'Mestre dos Punhos', heroi: 'lucas', vida: 170, dano: 7, vel: 128 },
  katana:   { sprite: 'invasorKatana', nome: 'Espadachim da Katana', heroi: 'xeno', vida: 140, dano: 10, vel: 104, arma: 'espadaAco' },
  mago:     { sprite: 'encapuzado', nome: 'Mago Encapuzado', heroi: 'gatovei', vida: 150, dano: 8, vel: 90 },
  arqueiro: { sprite: 'invasorArqueiro', nome: 'Arqueiro Encapuzado', heroi: 'kaiser', vida: 120, dano: 9, vel: 110 },
};

export const sistemaReinoToad = {
  // ---------- mapa ----------
  tileExtra(x, y){
    if (x < TOAD.x0) return 10;
    if (x <= TOAD.x1) {
      if (x >= TOAD.muro) return 3;                                                    // atrás do muro do museu (fechado)
      if (y <= 1 || y >= MH - 2) return 3;
      if (Math.hypot(x - TOAD.praca.x, (y - TOAD.praca.y)*1.1) < 7.5) return 7;         // praça
      if (Math.abs(y - 25) <= 1 && x >= TOAD.x0 + 3) return 7;                          // avenida até o portão do museu
      if (Math.abs(x - TOAD.praca.x) <= 1 && y >= 5 && y <= 45) return 7;
      return Math.sin(x*.5) + Math.cos(y*.37 + x*.2) > 1.05 ? 3 : 2;
    }
    if (x < MUSEU.x0) return 10;
    if (x <= MUSEU.x1) return y >= MUSEU.y0 && y <= MUSEU.y1 ? 11 : 10;
    if (x < ESTRADA.x0) return 10;
    if (Math.abs(y - ESTRADA.y) <= 1) return 7;
    return Math.sin(x*.4) + Math.cos(y*.3 + x*.15) > 1.1 ? 3 : 2;
  },

  montarArcoToad(rnd){
    const img = (tex, x, y, oy = 1) => this.add.image(x*T, y*T, tex).setOrigin(.5, oy).setDepth(y*T);
    // --- Reino Toad ---
    for (const [x, y, c] of CASAS_TOAD) { img('casaCogumelo' + c, x, y); this.obstaculos.push({ ret: true, x1: x*T - 34, x2: x*T + 34, y1: y*T - 70, y2: y*T }); }
    this.luzesToad = POSTES_TOAD.map(([x, y]) => {
      img('posteCogumelo', x, y); this.obstaculos.push({ x: x*T, y: y*T - 2, r: 5 });
      return this.add.image(x*T, y*T - 52, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe080).setDepth(y*T + 1).setScale(.6).setAlpha(0);
    });
    const P = TOAD.praca;
    img('fonteToad', P.x + .5, P.y + .6); this.obstaculos.push({ x: (P.x + .5)*T, y: (P.y + .2)*T, r: 34 });
    [['barracaToad1', 279, 20], ['barracaToad2', 289.5, 20], ['barracaToad3', 279, 30.6], ['barracaToad4', 289.5, 30.6]].forEach(([t, x, y]) => {
      img(t, x, y); this.obstaculos.push({ ret: true, x1: x*T - 34, x2: x*T + 34, y1: y*T - 26, y2: y*T });
    });
    img('banco', 284.4, 30.7);
    this.fogueira((TOAD.chegada.x + 4)*T, (TOAD.chegada.y + 3)*T);   // fogueira para descansar no reino
    // museu: muro alto perto da borda leste, com o portão no meio
    for (let y = 2; y <= MH - 2; y += 2) if (Math.abs(y - 25) > 3) img('muroMuseu', TOAD.muro + .5, y + 1);
    img('portaoMuseu', TOAD.muro + .9, 27.2);
    this.obstaculos.push({ ret: true, x1: TOAD.muro*T - 8, x2: (TOAD.x1 + 1)*T, y1: 0, y2: MH*T });
    // árvores-cogumelo (colher cogumelos) nas bordas da cidade
    this.arvoresCogu = [];
    for (let y = 2; y < MH - 2; y++) for (let x = TOAD.x0 + 1; x < TOAD.muro - 2; x++) {
      const borda = y < 8 || y > 42 || x < TOAD.x0 + 5 || x > TOAD.muro - 6;
      if (!borda || this.mapa[y][x] === 7 || rnd() > .16) continue;
      const cx = x*T + 16 + (rnd() - .5)*12, cy = y*T + 16 + (rnd() - .5)*12;
      if (this.bloqueado(cx, cy, 26)) continue;
      const cor = rnd() < .55 ? 'V' : 'A';
      const o = { x: cx, y: cy, r: 12, cogu: cor, ativo: true, golpes: 0, spr: this.add.image(cx, cy + 4, 'arvoreCogumelo' + cor).setOrigin(.5, .95).setDepth(cy) };
      this.obstaculos.push(o); this.arvoresCogu.push(o);
    }
    // --- interior do museu ---
    const M = MUSEU;
    for (let x = M.x0; x <= M.x1; x += 2) img('muroMuseu', x + 1, M.y0 + .4);
    for (const x of [M.x0 + 3, M.x0 + 9, M.x0 + 15, M.x0 + 21, M.x0 + 27]) for (const y of [M.y0 + 4, M.y1 - .5]) { img('coluna', x, y); this.obstaculos.push({ x: x*T, y: y*T - 6, r: 14 }); }
    this.exposicao = [];
    [['pedestal', M.x0 + 6, 19], ['pedestalEspada', M.x0 + 12, 19], ['pedestalBola', M.x0 + 18, 19], ['pedestal', M.x0 + 24, 19],
     ['pedestal', M.x0 + 6, 32], ['pedestal', M.x0 + 12, 32], ['pedestal', M.x0 + 18, 32], ['pedestal', M.x0 + 24, 32]].forEach(([t, x, y]) => {
      const s = img(t, x, y); this.obstaculos.push({ x: x*T, y: y*T - 8, r: 18 }); this.exposicao.push({ t, x, y, s });
    });
    this.interativos.push({ tipo: 'exposicao', x: (M.x0 + 12)*T, y: 19.6*T, raio: 54 });
    // --- estrada da viagem: árvores dos dois lados ---
    for (let y = 1; y < MH - 1; y++) for (let x = ESTRADA.x0 + 1; x < ESTRADA.x1; x++) {
      if (Math.abs(y - ESTRADA.y) < 5 || rnd() > .1) continue;
      const cx = x*T + 16 + (rnd() - .5)*14, cy = y*T + 16 + (rnd() - .5)*14;
      this.add.image(cx, cy + 4, 'arvore').setOrigin(.5, .95).setDepth(cy);
    }
  },

  acenderLuzesToad(){ const a = Math.round(this.escuridao()*10)/10; if (a === this._luzToad) return; this._luzToad = a; for (const l of this.luzesToad || []) l.setAlpha(a*.85); },

  // ---------- moradores e missões ----------
  iniciarReinoToad(){
    this.arcoToad = 0; this.missoesToad = Object.fromEntries(ORDEM_TOAD.map(k => [k, { estado: 'nenhuma', n: 0 }]));
    this.achadosToad = []; this.projToad = []; this.invasao = null; this.noiteForcada = false;
    this.figToad = null; this.lendariosDados = false; this.lutaEstrada = false; this.bonecoYone = null; this.fogoVila = null;   // (a cena do Phaser é reaproveitada ao reiniciar)
    Object.assign(LOJAS, { toadArmeiro: LOJAS.vendedor, toadArmadureira: LOJAS.armadureira, toadMascate: LOJAS.mascate, toadQuitandeira: LOJAS.lavradora });
    for (const n of NPCS_TOAD) { const o = this.criarNpc(n); o.toad = true; this.npcs.push(o); }
  },

  ajustarReinoToad(){   // depois de carregar o save
    const m = this.missoesToad || {};
    for (const k of ORDEM_TOAD) if (!m[k]) m[k] = { estado: 'nenhuma', n: 0 };
    this.missoesToad = m; this.achadosToad = this.achadosToad || [];
    if (m.achados.estado === 'aceita') this.espalharAchados();
  },

  npcToad(id){ return this.npcs.find(n => n.id === id); },

  conversarToad(npc){
    if (npc.trigemeo) { this.conversarTrigemeos(npc); return; }
    if (npc.id === 'toadCurandeiro' && this.temFeridoGrave()) { this.conversarCurandeira(npc); return; }   // também trata ferida grave
    const m = this.falasMissaoToad(npc);
    if (m) { this.falar(npc, m.falas, m.aoFim || (npc.loja ? () => this.abrirLoja(npc) : null)); return; }
    if (npc.loja) { this.abrirLoja(npc); return; }
    if (npc.id === 'guardaPuma' || npc.id === 'guardaLobo') { this.falar(npc, npc.falas); return; }
    this.falar(npc, npc.falas || ['Bem-vindos ao Reino Toad!']);
  },

  temFeridoGrave(){ return (this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p }]).some(d => d.p.ferida && !d.p.morto); },

  falasMissaoToad(npc){
    if (this.arcoToad < 1) return null;
    const k = ORDEM_TOAD.find(id => MISSOES_TOAD[id].npc === npc.id && this.missoesToad[id].estado !== 'concluida'); if (!k) return null;
    const M = MISSOES_TOAD[k], s = this.missoesToad[k];
    if (s.estado === 'nenhuma') return { falas: M.pedido, aoFim: () => this.aceitarMissaoToad(k) };
    const qtd = M.qtd || M.objetos.length;
    if (s.n >= qtd) return { falas: M.fim, aoFim: () => this.concluirMissaoToad(k) };
    return { falas: [M.lembrete.replace('{falta}', qtd - s.n)] };
  },

  aceitarMissaoToad(k){
    const s = this.missoesToad[k]; s.estado = 'aceita'; s.n = 0;
    if (k === 'achados') this.espalharAchados();
    this.faixa(`Nova missão: ${MISSOES_TOAD[k].titulo}`, 3200); som('missao');
    this.atualizarTextoVila(); this.salvar();
  },

  concluirMissaoToad(k){
    const M = MISSOES_TOAD[k], s = this.missoesToad[k];
    s.estado = 'concluida'; this.ganharOuro(M.moedas); this.ganharXp(M.xp); som('missao');
    $('linhaOuro').style.display = ''; this.desenharItens();
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
    const todas = ORDEM_TOAD.every(id => this.missoesToad[id].estado === 'concluida');
    if (todas && this.arcoToad < 2) this.arcoToad = 2;
    this.faixa(`Missão concluída: ${M.titulo}! +${M.moedas} moedas.` + (todas ? ' Os trigêmeos estão esperando no banco da praça.' : ''), 5000);
    this.atualizarTextoVila(); this.textoMissaoToad(); this.salvar();
  },

  textoMissaoToad(){
    if (!this.arcoToad || this.arcoToad < 1) return;
    $('missao').textContent = this.arcoToad === 1 ? 'Reino Toad: ajude os moradores (fale com eles)' : this.arcoToad === 2 ? 'Fale com os trigêmeos no banco da praça'
      : this.arcoToad === 3 ? (this.invasao ? 'Invasão! Derrote o seu invasor' : 'Museu Real: veja a exposição das vitrines do meio') : '';
  },

  // linhas para o texto de missões (canto de baixo) e para o diário
  linhasMissoesToad(){
    const L = [];
    for (const k of ORDEM_TOAD) {
      const M = MISSOES_TOAD[k], s = (this.missoesToad || {})[k]; if (!s) continue;
      const qtd = M.qtd || M.objetos.length;
      if (s.estado === 'aceita') L.push(s.n >= qtd ? `${M.titulo}: volte e fale com quem pediu` : `${M.titulo} ${s.n}/${qtd}`);
    }
    return L;
  },
  listaMissoesToad(){
    return ORDEM_TOAD.filter(k => this.missoesToad[k].estado !== 'nenhuma').map(k => {
      const M = MISSOES_TOAD[k], s = this.missoesToad[k], qtd = M.qtd || M.objetos.length, quem = this.npcToad(M.npc);
      return { titulo: M.titulo, quem: quem ? quem.nome : '', estado: s.estado === 'concluida' ? 'concluida' : 'aceita', progresso: `${Math.min(s.n, qtd)}/${qtd}` };
    });
  },

  // ---------- árvores-cogumelo ----------
  baterCogumelo(o){
    if (o.ativo === false) return;
    o.golpes++; this.tweens.add({ targets: o.spr, angle: { from: o.x > this.p.x ? 5 : -5, to: 0 }, duration: 260 });
    this.particulas.setParticleTint(o.cogu === 'V' ? 0xd63434 : 0x3c6ec8); this.particulas.explode(5, o.x, o.y - 40);
    if (o.golpes >= 2) this.colherCogumelo(o);
  },

  colherCogumelo(o){
    if (o.ativo === false) return;
    o.ativo = false; o.golpes = 0;
    this.tweens.add({ targets: o.spr, scaleY: .2, scaleX: 1.3, alpha: 0, duration: 300 });
    this.particulas.setParticleTint(o.cogu === 'V' ? 0xd63434 : 0x3c6ec8); this.particulas.explode(16, o.x, o.y - 30); som('arvore');
    const k = o.cogu === 'V' ? 'cogumelosV' : 'cogumelosA', M = MISSOES_TOAD[k], s = this.missoesToad[k];
    if (s.estado === 'aceita' && s.n < M.qtd) {   // só colhe até o que a missão pede
      s.n++; this.texto(o.x, o.y - 70, `+1 cogumelo ${o.cogu === 'V' ? 'vermelho' : 'azul'} (${s.n}/${M.qtd})`, o.cogu === 'V' ? '#ff8f8f' : '#8fb8ff'); som('moeda');
      if (s.n >= M.qtd) this.faixa(`${M.titulo}: pronto! Leve para ${this.npcToad(M.npc).nome}.`, 3500);
      this.atualizarTextoVila();
    } else this.texto(o.x, o.y - 70, s.estado === 'aceita' ? 'Já tem cogumelos suficientes' : 'Ninguém pediu esses cogumelos', '#c9d4d8');
    this.time.delayedCall(45000, () => { o.ativo = true; o.spr.setAlpha(0).setScale(1); this.tweens.add({ targets: o.spr, alpha: 1, duration: 600 }); });   // nasce de novo
  },

  // ---------- achados e perdidos ----------
  espalharAchados(){
    for (const id of MISSOES_TOAD.achados.objetos) {
      if (this.achadosToad.includes(id) || (this.interativos || []).some(i => i.tipo === 'achado' && i.id === id)) continue;
      const [tx, ty] = LUGAR_ACHADO[id]; let x = tx*T + 16, y = ty*T + 16;
      for (let r = 1; r < 10 && this.bloqueado(x, y, 14); r++) { x = (tx + Math.round(Math.cos(r*2)*r))*T + 16; y = (ty + Math.round(Math.sin(r*2)*r))*T + 16; }
      const spr = this.add.image(x, y, id).setOrigin(.5, .8).setDepth(y).setScale(1.5);
      const brilho = this.add.circle(x, y - 6, 16, 0xfff2a8, .35).setDepth(y - 1);
      this.tweens.add({ targets: brilho, scale: 1.6, alpha: 0, duration: 1100, repeat: -1 });
      this.interativos.push({ tipo: 'achado', id, x, y, raio: 44, spr, brilho });
    }
  },

  pegarAchado(it){
    it.spr.destroy(); it.brilho.destroy(); this.interativos = this.interativos.filter(i => i !== it);
    this.achadosToad.push(it.id); const s = this.missoesToad.achados; s.n = this.achadosToad.length;
    this.faixa(`Você achou: ${ITENS[it.id].nome}! (${s.n}/3)` + (s.n >= 3 ? ' Leve tudo para o Toad Carteiro.' : ''), 3500); som('moeda');
    this.atualizarTextoVila();
  },

  // ---------- trigêmeos ----------
  conversarTrigemeos(npc){
    if (this.arcoToad === 2) { this.cenaCaminhoMuseu(); return; }
    const falas = this.arcoToad >= 4 ? ['Vocês sobreviveram! A gente nem acredita. ...O que aconteceu com a vila de vocês?']
      : ['Primeiro ajudem o pessoal da cidade! Depois a gente vai junto até o museu.', 'O Carteiro, a Quitandeira e o Curandeiro sempre precisam de uma mão.'];
    this.falar(npc, falas);
  },

  // ---------- o convite do Robson ----------
  podeViajarToad(){ return this.grupoSegue && !(this.arcoToad > 0) && this.missoesDepoisFeitas && this.missoesDepoisFeitas() >= 4; },

  // participante (jogador ou aliado) de cada herói
  quemE(id){ if (!this.jogadores) return id === this.heroiId ? { p: this.p, h: this.h, boneco: this.boneco, idx: 0 } : null; const i = this.jogadores.findIndex(j => j.heroiId === id); return i < 0 ? null : { ...this.dadosJogador(i), idx: i }; },

  esconderGrupo(sim){
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ boneco: this.boneco, seta: this.seta }];
    for (const d of lista) { d.boneco.c.setVisible(!sim); if (d.seta) d.seta.setVisible(false); }
  },

  // põe o grupo todo em volta de (x, y)
  posicionarGrupo(x, y, raio = 46){
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, boneco: this.boneco }];
    lista.forEach((d, i) => {
      const a = i*1.25 + .4, px = x + Math.cos(a)*raio*(i ? 1 : 0), py = y + Math.sin(a)*raio*.6*(i ? 1 : 0);
      d.p.x = px; d.p.y = py; d.p.kx = d.p.ky = 0; d.p.ux = px; d.p.uy = py; d.boneco.c.setPosition(px, py).setDepth(py);
    });
  },

  irParaArea(area, x, y){
    this.area = area; this.ajustarCamera(); this.rastroLider = [];
    this.posicionarGrupo(x, y); this.cameras.main.centerOn(x, y);
  },

  figurante(id, x, y){ const s = new HeroiSprite(this, id, x, y, 0xffffff); s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); s.c.setDepth(y); return s; },

  cenaConviteToad(){
    this.rodarCena(async c => {
      await c.fala('Robson', 'Ei, garotos! Vi que o Lucas ganhou ingressos para a exposição do museu do Reino Toad. Tão querendo ir?');
      await c.fala(NOME('gatovei'), 'Museu? Lá deve ter lanchonete, né?');
      await c.fala(NOME('kaiser'), 'O Reino Toad fica longe. Como a gente chegaria lá? A pé leva dias.');
      await c.fala(NOME('xeno'), 'E com aqueles lobos alfa na estrada... a pé é arriscado.');
      await c.fala('Robson', 'Relaxem! Eu tenho uma carroça velha atrás da minha casa. Podem pegar ela.');
      await c.fala(NOME('lucas'), 'Deixa que eu piloto! Eu sou muito bom nisso.');
      await c.fala('Robson', 'Juízo, hein? E tragam a carroça inteira de volta.');
      await this.viagemCarroca(c);
    });
  },

  // ---------- a viagem de carroça ----------
  async viagemCarroca(c){
    const cam = this.cameras.main, Y = ESTRADA.y*T + 10, X0 = (ESTRADA.x0 + 3)*T;
    this.arcoToad = 0.5;
    cam.fadeOut(700, 0, 0, 0); await c.espera(800);
    this.irParaArea('estrada', X0, Y); this.esconderGrupo(true); this.hora = .55;
    const car = this.add.image(X0, Y, 'carroca').setOrigin(.5, .9).setDepth(Y);
    const piloto = this.figurante('lucas', X0 + 52, Y - 34); piloto.c.setDepth(Y + 1);
    const segue = this.time.addEvent({ delay: 16, loop: true, callback: () => { piloto.c.setPosition(car.x + 52, car.y - 34); piloto.atualizar(.016, { anda: false, ang: 0, golpe: -1 }); } });
    cam.stopFollow(); cam.startFollow(car, true, .1, .1); cam.fadeIn(700, 0, 0, 0);
    const andar = (x, ms) => new Promise(ok => this.tweens.add({ targets: car, x, duration: ms, ease: 'Linear', onComplete: ok }));
    // trecho 1: a cantoria (letra original)
    const t1 = andar(X0 + 30*T, 16000);
    await c.fala(NOME('lucas'), 'Segurem firme! Próxima parada: Reino Toad!');
    await c.fala(NOME('gatovei'), '♪ Pela estrada de terra, a carroça vai... ♪');
    await c.fala(NOME('lucas'), '♪ Com o Lucas no comando, ninguém cai! ♪');
    await c.fala(NOME('kaiser'), '♪ Cinco heróis sem memória e sem mapa... ♪');
    await c.fala(NOME('yone'), '♪ ...e um museu no fim dessa etapa. ♪');
    await c.fala(NOME('xeno'), '♪ Se um lobo aparecer, ninguém se espanta... ♪');
    await c.fala(NOME('gatovei'), '♪ ...porque o Gatovei já levou a janta! ♪');
    await t1;
    // trecho 2: anoitece; barulho no mato; os trigêmeos Toad
    cam.fadeOut(600, 0, 0, 0); await c.espera(700);
    car.x = X0; this.noiteForcada = true; this.desenharNoite(); cam.fadeIn(600, 0, 0, 0);
    await andar(X0 + 16*T, 6000);
    this.faixa('Um terço do caminho. Já é noite...', 2500);
    for (let i = 0; i < 3; i++) { this.particulas.setParticleTint(0x3a7a3a); this.particulas.explode(8, car.x + 60 + i*20, Y - 90); som('passo'); await c.espera(350); }
    await c.fala(NOME('xeno'), 'Ouviram isso? Tem alguma coisa no mato.');
    await c.fala(NOME('kaiser'), '(Todos colocam a cabeça para fora da janela da carroça...)');
    await c.espera(500);
    const toads = ['toad1', 'toad2', 'toad3'].map((id, i) => this.figurante(id, car.x + 40 + i*26, Y - 120));
    toads.forEach((s, i) => { s.c.setScale(.2).setDepth(90010); this.tweens.add({ targets: s.c, scale: 1.8, y: Y - 40, duration: 260, delay: i*40, ease: 'Back.easeOut' }); });
    cam.shake(400, .02); cam.flash(150, 255, 255, 255); som('rugido'); som('impacto');
    await c.espera(600);
    toads.forEach(s => this.tweens.add({ targets: s.c, scale: 1, duration: 300 }));
    await c.fala('Toad 1', 'BUUU!');
    await c.fala(NOME('gatovei'), 'AAAAAH! ...Nossa, vocês nos assustaram!');
    await c.fala('Toad 2', 'Hehehe, desculpa! A gente achou que eram ladrões de estrada.');
    await c.fala(NOME('lucas'), 'E quem são vocês?');
    await c.fala('Toad 1', 'Eu sou o Toad 1.');
    await c.fala('Toad 2', 'Toad 2.');
    await c.fala('Toad 3', 'E eu sou o Toad 3. Somos trigêmeos!');
    await c.fala(NOME('kaiser'), '...Toad 1, 2 e 3? Os seus pais não estavam muito criativos naquele dia.');
    await c.fala('Toad 3', 'A gente está voltando para o nosso reino. Vamos juntos? A estrada é perigosa de noite.');
    toads.forEach(s => s.c.setVisible(false));
    const car2 = this.add.image(car.x, Y + 80, 'carrocaToad').setOrigin(.5, .9).setDepth(Y + 80);
    const piloto2 = this.figurante('toad1', car2.x + 52, Y + 46); piloto2.c.setDepth(Y + 81);
    const segue2 = this.time.addEvent({ delay: 16, loop: true, callback: () => piloto2.c.setPosition(car2.x + 52, car2.y - 34) });
    await Promise.all([andar(X0 + 30*T, 5000), new Promise(ok => this.tweens.add({ targets: car2, x: X0 + 30*T, duration: 5000, onComplete: ok }))]);
    // trecho 3: dois terços do caminho, os lobos alfa atacam
    cam.fadeOut(500, 0, 0, 0); await c.espera(600);
    car.x = X0 + 6*T; car2.x = X0 + 6*T; cam.fadeIn(500, 0, 0, 0);
    await Promise.all([andar(X0 + 20*T, 4000), new Promise(ok => this.tweens.add({ targets: car2, x: X0 + 20*T, duration: 4000, onComplete: ok }))]);
    this.faixa('Dois terços do caminho...', 2000);
    som('uivo'); await c.espera(900); som('uivo');
    await c.fala(NOME('yone'), '...Lobos.');
    await c.fala(NOME('xeno'), 'Muitos. E são alfas!');
    await this.lutaLobosEstrada(c, car, piloto, segue);
    // todos para a carroça dos Toads
    await c.fala('Toad 2', 'A carroça de vocês já era... Subam na nossa! Cabe todo mundo, se ninguém respirar muito.');
    this.esconderGrupo(true); toads.forEach(s => s.c.setVisible(false));
    cam.stopFollow(); cam.startFollow(car2, true, .1, .1);
    await new Promise(ok => this.tweens.add({ targets: car2, x: car2.x + 14*T, duration: 6000, onComplete: ok }));
    // quase chegando: o Xeno assume a carroça e tomba
    await c.fala('Toad 1', '(bocejo) Alguém assume aqui? Eu tô morrendo de sono...');
    await c.fala(NOME('xeno'), 'Pode deixar. Conduzir uma carroça é só física básica: força, atrito e direção.');
    await c.fala('Toad 1', 'Valeu... (o Toad 1 deita lá atrás)');
    segue2.remove(); piloto2.destruir();
    const pilotoX = this.figurante('xeno', car2.x + 52, car2.y - 34); pilotoX.c.setDepth(car2.y + 1);
    const segueX = this.time.addEvent({ delay: 16, loop: true, callback: () => pilotoX.c.setPosition(car2.x + 52, car2.y - 34) });
    await new Promise(ok => this.tweens.add({ targets: car2, x: car2.x + 3*T, duration: 2000, onComplete: ok }));
    // tomba!
    som('impacto'); som('explosao'); cam.shake(900, .025);
    this.tweens.add({ targets: car2, angle: 80, y: car2.y + 10, duration: 400, ease: 'Quad.easeIn' });
    const roda = this.add.circle(car2.x + 40, car2.y - 6, 10, 0x6a4424).setStrokeStyle(3, 0x3a2414).setDepth(90005);
    this.tweens.add({ targets: roda, x: roda.x + 160, y: roda.y + 40, angle: 720, duration: 1100, ease: 'Quad.easeOut' });
    segueX.remove(); this.tweens.add({ targets: pilotoX.c, x: car2.x + 90, y: car2.y + 30, angle: 90, duration: 500 });
    await c.espera(1200);
    // a perna do Xeno: ferida grave
    const x = this.quemE('xeno'); if (x) { x.p.ferida = true; x.p.vida = Math.min(x.p.vida, Math.ceil(x.h.vida*.3)); }
    await c.fala(NOME('xeno'), 'AAAI! Minha perna! Acho que quebrou...');
    await c.fala(NOME('kaiser'), 'O cara mais inteligente do grupo... e não sabe dirigir uma carroça.');
    await c.fala(NOME('xeno'), 'Montarias e eu... nunca nos demos bem. Isso eu lembro.');
    this.faixa(`${NOME('xeno')} sofreu uma ferida grave! A roda da carroça também quebrou.`, 4000);
    await c.fala('Toad 1', 'A roda quebrou... Não podemos ir andando com esses lobos no caminho.');
    await c.fala('Toad 2', 'Eu não queria ter que usar isso... mas, dadas as circunstâncias...');
    await c.fala('Toad 2', '(O Toad 2 tira do bolso uma pedra de teleporte, igualzinha à do Xeno.)');
    await c.fala(NOME('xeno'), 'Ei... essa pedra é igual à minha!');
    await c.fala('Toad 3', 'Essa pedra vai abrir um portal. Todo mundo entra junto, ok?');
    const portal = this.add.image(car2.x - 60, car2.y - 10, 'portal').setOrigin(.5, .9).setScale(0).setDepth(car2.y + 2);
    this.tweens.add({ targets: portal, scale: 1.3, duration: 700, ease: 'Back.easeOut' }); som('portal');
    await c.espera(1000);
    cam.fadeOut(900, 255, 255, 255); await c.espera(1000);
    // limpa a estrada
    [car, car2, portal, roda].forEach(o => o.destroy()); pilotoX.destruir(); piloto.destruir(); toads.forEach(s => s.destruir());
    this.noiteForcada = false; this.hora = .3; this.desenharNoite();
    await this.chegadaReinoToad(c);
  },

  // Os lobos alfa atacam a carroça: luta de verdade (ninguém morre nessa luta), e a carroça do grupo é destruída.
  async lutaLobosEstrada(c, car, piloto, segue){
    segue.remove(); piloto.c.setVisible(false);
    som('impacto'); this.cameras.main.shake(500, .02);
    car.setTexture('carrocaQuebrada'); this.particulas.setParticleTint(0x8a5a2b); this.particulas.explode(30, car.x, car.y - 30);
    await c.fala(NOME('lucas'), 'Eles acertaram a carroça! TODO MUNDO PRA FORA!');
    this.esconderGrupo(false); this.posicionarGrupo(car.x - 40, car.y + 50, 60);
    this.cameras.main.stopFollow(); this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
    const lobos = [];
    for (let i = 0; i < 8; i++) {
      const a = i/8*Math.PI*2, e = this.adicionarInimigo('loboAlfa', 'estrada', car.x + Math.cos(a)*260, car.y + 40 + Math.sin(a)*180);
      e.semRespawn = true; e.hostil = this.agora; lobos.push(e);
    }
    this.semMorte = true; this.lutaEstrada = true; this.estado = 'jogando';
    this.faixa('Os lobos alfa atacaram! Derrote todos eles.', 3000);
    while (lobos.some(e => e.s.visible && e.vida > 0)) { await c.espera(300); lobos.forEach(e => { e.hostil = this.agora; }); }
    this.semMorte = false; this.lutaEstrada = false; this.estado = 'cena';
    await c.espera(600);
    await c.fala(NOME('kaiser'), 'Ufa... ganhamos. Mas a carroça do Robson...');
    await c.fala(NOME('lucas'), 'O Robson vai me matar.');
  },

  async chegadaReinoToad(c){
    const cam = this.cameras.main, A = TOAD.chegada;
    this.irParaArea('toad', A.x*T, A.y*T); this.esconderGrupo(false);
    cam.stopFollow(); cam.startFollow(this.boneco.c, true, .12, .12);
    const toads = ['toad1', 'toad2', 'toad3'].map(id => this.npcToad(id));
    toads.forEach((n, i) => { n.x = (A.x + 2 + i)*T; n.y = (A.y - 1.5)*T; n.b.c.setPosition(n.x, n.y); });
    cam.fadeIn(900, 255, 255, 255); await c.espera(900);
    await c.fala(NOME('gatovei'), 'Noooossssaaaa! Nunca vi tantos cogumelos na minha vida... que são poucos dias, mas mesmo assim!');
    await c.fala(NOME('kaiser'), 'As casas são cogumelos. Os postes são cogumelos. Até as árvores...');
    await c.fala('Toad 1', 'Bem-vindos ao Reino Toad! Primeiro, vamos levar o Xeno ao curandeiro.');
    cam.fadeOut(500, 0, 0, 0); await c.espera(600);
    const C = TOAD.curandeiro;
    this.posicionarGrupo(C.x*T, (C.y + 2.6)*T);
    toads.forEach((n, i) => { n.x = (C.x - 2 + i*2)*T; n.y = (C.y + 4.2)*T; n.b.c.setPosition(n.x, n.y); });
    cam.centerOn(C.x*T, (C.y + 2)*T); cam.fadeIn(500, 0, 0, 0); await c.espera(500);
    await c.fala('Toad Curandeiro', 'Hm. Perna quebrada. Deixa eu ver isso...');
    await c.fala('Toad Curandeiro', '(Ele imobiliza a perna do Xeno, passa um unguento de cogumelo azul e enfaixa tudo.)');
    const x = this.quemE('xeno'); if (x) { x.p.ferida = false; x.p.testouFerida = false; x.p.vida = x.h.vida; }
    this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(24, this.p.x, this.p.y - 20); som('cura');
    await c.fala('Toad Curandeiro', 'Pronto, novo em folha. Agora...');
    cam.shake(300, .02); cam.flash(120, 255, 255, 255); som('impacto');
    if (x) this.texto(x.p.x, x.p.y - 70, 'PÁ!', '#ffffff');
    await c.fala('Toad Curandeiro', '...ISSO é por ter quebrado a carroça dos meninos!');
    await c.fala(NOME('xeno'), 'Ai! Mas eu sou o paciente!');
    await c.fala('Toad 3', 'Hehe. Bom, agora que todo mundo está inteiro: se aventurem! A cidade é grande.');
    await c.fala('Toad 3', 'Quando terminarem, encontrem a gente no banco da praça. Aí vamos juntos ao museu.');
    // os trigêmeos vão para o banco
    ['toad1', 'toad2', 'toad3'].forEach((id, i) => { const n = this.npcToad(id); n.x = (283 + i*1.4)*T + 16; n.y = 30.2*T + 16; n.cx = n.x; n.cy = n.y; n.b.c.setPosition(n.x, n.y); });
    this.arcoToad = 1; this.salvar('toad'); this.textoMissaoToad();
    this.faixa('Reino Toad! Ajude os moradores: a Quitandeira, o Curandeiro e o Carteiro precisam de você.', 6000);
  },

  // ---------- trigêmeos -> museu ----------
  cenaCaminhoMuseu(){
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      await c.fala('Toad 1', 'Terminaram tudo? Então bora pro museu! A gente vai junto.');
      cam.fadeOut(500, 0, 0, 0); await c.espera(600);
      const gx = (TOAD.muro - 7)*T, gy = 25*T + 16;
      this.posicionarGrupo(gx - 40, gy); cam.centerOn(gx, gy);
      ['toad1', 'toad2', 'toad3'].forEach((id, i) => { const n = this.npcToad(id); n.x = gx - 120 + i*30; n.y = gy - 40; n.b.c.setPosition(n.x, n.y); });
      cam.fadeIn(500, 0, 0, 0); await c.espera(500);
      await c.fala('Toad 2', 'Só tem um probleminha... vocês só têm dois ingressos.');
      await c.fala('Toad 3', 'E somos oito. Alguns de nós vão ter que entrar escondido.');
      await c.fala(NOME('kaiser'), 'Entrar escondido num museu real? Que ideia brilhante.');
      await c.fala(NOME('gatovei'), 'Eu topo!');
      await this.cenaGuardas(c);
    });
  },

  async cenaGuardas(c){
    const cam = this.cameras.main, puma = this.npcToad('guardaPuma'), lobo = this.npcToad('guardaLobo');
    await c.andarHeroi(puma.x - 70, (puma.y + lobo.y)/2, 100);
    await c.fala('Guarda Lobo', 'Alto lá! Vocês têm ingressos?');
    const lucas = this.quemE('lucas');
    if (lucas && lucas.idx !== undefined && this.jogadores && !this.jogadores[lucas.idx].bot) this.comJogador(lucas.idx, () => this.tirarDeTudo('ingressos'));
    else if (!this.jogadores && this.heroiId === 'lucas') this.tirarDeTudo('ingressos');
    await c.fala(NOME('lucas'), '(O Lucas entrega os dois ingressos.)');
    await c.fala('Guarda Puma', 'Dois ingressos... e vocês são oito. Isso não vai dar.');
    // uma idosa com um machado de guerra passa na frente
    const idosa = this.figurante('toadIdosa', puma.x - 240, puma.y + 60);
    const mach = this.add.image(idosa.c.x + 12, idosa.c.y - 20, 'machadoGuerra').setDepth(90003);
    await new Promise(ok => this.tweens.add({ targets: [idosa.c, mach], x: '+=120', duration: 1500, onUpdate: () => idosa.atualizar(.016, { anda: true, vel: 60, ang: 0, golpe: -1 }), onComplete: ok }));
    const yone = this.quemE('yone');
    if (yone) {
      await new Promise(ok => this.tweens.add({ targets: yone.boneco.c, x: idosa.c.x - 22, y: idosa.c.y, duration: 500, onComplete: ok }));
      this.tweens.add({ targets: mach, x: idosa.c.x - 26, y: idosa.c.y - 30, duration: 200 });
    }
    await c.fala(NOME('yone'), '...Bonito machado.');
    await c.fala('Vovó Toad', 'SOCOOORRO! LADRÃO! ELE QUER O MEU MACHADO DE GUERRA!');
    // os guardas correm e espancam o Yone no chão
    const yx = yone ? yone.boneco.c.x : idosa.c.x - 22, yy = yone ? yone.boneco.c.y : idosa.c.y;
    this.tweens.add({ targets: puma.b.c, x: yx + 26, y: yy - 6, duration: 500 }); this.tweens.add({ targets: lobo.b.c, x: yx - 26, y: yy + 6, duration: 500 });
    await c.espera(550);
    if (yone) this.tweens.add({ targets: yone.boneco.c, angle: 90, duration: 250 });
    for (let i = 0; i < 6; i++) { cam.shake(120, .01); som('acerto'); this.texto(yx + (Math.random() - .5)*30, yy - 50, ['POW!', 'TUM!', 'PAF!'][i % 3], '#ff8f8f'); await c.espera(220); }
    await c.fala('Toad 1', 'VENHAM! RÁPIDO!');
    cam.fadeOut(600, 0, 0, 0); await c.espera(700);
    puma.b.c.setPosition(puma.x, puma.y); lobo.b.c.setPosition(lobo.x, lobo.y); idosa.destruir(); mach.destroy();
    if (yone) yone.boneco.c.setAngle(0);
    await this.entrarMuseu(c);
  },

  // ---------- o museu ----------
  async entrarMuseu(c){
    const cam = this.cameras.main, E = MUSEU.entrada;
    this.arcoToad = 3;
    this.irParaArea('museu', E.x*T, E.y*T);
    this.tirarYone(true);
    this.figToad = ['toad1', 'toad2', 'toad3'].map((id, i) => this.figurante(id, (E.x + 1 + i)*T, (E.y - 2)*T));
    cam.fadeIn(600, 0, 0, 0); await c.espera(600);
    await c.fala('Toad 2', 'Entramos! Ninguém viu. Acho.');
    await c.fala(NOME('kaiser'), 'E o Yone?');
    await c.fala('Toad 3', 'Ele... está ocupado. Bem ocupado. Vamos ver a exposição!');
    this.faixa('Museu Real do Reino Toad. Veja a exposição (aperte E nas vitrines do meio).', 4500); this.textoMissaoToad();
  },

  // O Yone fica de fora (apanhando dos guardas). Se alguém joga de Yone, controla o Toad 1 até ele voltar.
  tirarYone(sim){
    const y = this.quemE('yone'); if (!y) return;
    const j = this.jogadores ? this.jogadores[y.idx] : null;
    if (j && j.bot) { j.ausente = sim; y.boneco.c.setVisible(!sim); return; }
    // humano: troca o boneco pelo do Toad 1
    const d = this.jogadores ? j : this;
    if (sim && !d.bonecoYone) {
      d.bonecoYone = d.boneco; d.bonecoYone.c.setVisible(false);
      d.boneco = new HeroiSprite(this, 'toad1', y.p.x, y.p.y, 0xffffff); y.p.comoToad = true;
      if (!this.jogadores || y.idx === 0) { this.boneco = d.boneco; this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }
      this.faixa('Enquanto o Yone apanha lá fora, você controla o Toad 1.', 4000);
    } else if (!sim && d.bonecoYone) {
      d.boneco.destruir(); d.boneco = d.bonecoYone; d.bonecoYone = null; d.boneco.c.setVisible(true); y.p.comoToad = false;
      if (!this.jogadores || y.idx === 0) { this.boneco = d.boneco; this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }
    }
  },

  verExposicao(){
    if (this.lendariosDados) { this.faixa('A vitrine da espada lendária está vazia agora.', 2500); return; }
    this.rodarCena(async c => {
      await c.fala('Placa', '"Espada Enferrujada Lendária. Dizem que só o seu verdadeiro dono consegue levantá-la."');
      await c.fala('Placa', '"Superball Real. Pertenceu a um campeão que nunca errou um arremesso."');
      await c.fala(NOME('lucas'), 'Ei... essa espada é idêntica à minha!');
      await c.fala(NOME('gatovei'), 'E essa bola é igualzinha à minha!');
      await c.fala(NOME('kaiser'), 'Lendária, é? Deixa eu tentar levantar. (Ele puxa com toda a força...) ...Nada.');
      await c.fala(NOME('xeno'), 'Minha vez. Alavanca, ponto de apoio... (nada). A física não está do meu lado hoje.');
      await c.fala(NOME('gatovei'), 'Hnnnnngh! ...Ela pesa uma tonelada!');
      await c.fala('Toad 1', 'Nem tentem com a gente. A gente mal levanta um garfo.');
      await c.fala(NOME('lucas'), 'Deixa eu ver...');
      this.particulas.setParticleTint(0xffe066); this.particulas.explode(40, (MUSEU.x0 + 12)*T, 18*T); this.cameras.main.flash(300, 255, 240, 180); som('conquista');
      await c.fala(NOME('lucas'), '...Ela saiu! Levinha!');
      await c.fala(NOME('kaiser'), 'Ele levantou?! Então a espada é... dele?');
      this.darLendarios();
      await c.fala(NOME('gatovei'), 'Então essa bola é minha também! (troca a superball pela Superball Real)');
      await c.fala(NOME('lucas'), 'E a minha espada velha fica no lugar dessa. Troca justa!');
      this.faixa('Espada Enferrujada Lendária e Superball Real: +2 de dano a mais que as armas antigas!', 5000);
      // o alarme toca
      await c.espera(600);
      for (let i = 0; i < 4; i++) { this.piscarTela('#ff2a3a'); som('aviso'); await c.espera(400); }
      await c.fala(NOME('gatovei'), 'Ih... o alarme. Foi a gente?');
      await this.chegadaInvasores(c);
    });
  },

  darLendarios(){
    this.lendariosDados = true;
    const troca = (heroi, de, para) => {
      const q = this.quemE(heroi); if (!q) return;
      const faz = () => {
        const i = this.itens.findIndex(it => it && it.id === de);
        if (i >= 0) this.itens[i] = ITENS[para];
        else { const m = this.mochila.indexOf(de); if (m >= 0) this.mochila[m] = para; else { const v = this.itens.indexOf(null); if (v >= 0) this.itens[v] = ITENS[para]; else this.mochila.push(para); } }
        this.desenharItens();
      };
      if (this.jogadores) this.comJogador(q.idx, faz); else faz();
    };
    troca('lucas', 'espadaEnferrujada', 'espadaLendaria'); troca('gatovei', 'superball', 'superballReal');
    const pe = this.exposicao.find(e => e.t === 'pedestalEspada'), pb = this.exposicao.find(e => e.t === 'pedestalBola');
    if (pe) pe.s.setTexture('pedestal'); if (pb) pb.s.setTexture('pedestal');
  },

  async chegadaInvasores(c){
    const cam = this.cameras.main, M = MUSEU;
    const fig = Object.entries(INVASORES).map(([k, I], i) => { const s = this.figurante(I.sprite, (M.x1 - 2)*T, (16 + i*5)*T); return s; });
    fig.forEach(s => this.tweens.add({ targets: s.c, x: (M.x1 - 6)*T, duration: 700 }));
    await c.espera(800);
    await c.fala('Mestre dos Punhos', 'ISSO É UMA INVASÃO!! TODO MUNDO NO CHÃO!');
    for (const s of this.figToad || []) s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, agachado: true });
    await c.fala('Toad 3', '(Os Toads e os visitantes se jogam no chão.)');
    await c.fala('Arqueiro Encapuzado', '...Por que esses quatro continuam de pé?');
    await c.fala(NOME('lucas'), 'Porque a gente é herói. Cada um escolhe o seu!');
    fig.forEach(s => s.destruir());
    this.salvar('museu');   // morrer na invasão volta para cá
    this.iniciarInvasao(false);
  },

  // Começa (ou recomeça, depois de morrer) a luta contra os 4 invasores.
  iniciarInvasao(recomeco){
    const M = MUSEU;
    for (const e of [...this.inimigos]) if (e.tipo === 'invasor' || e.invocado) this.removerInimigo(e);
    this.projToad.forEach(b => b.g.destroy()); this.projToad = [];
    if (recomeco) {
      this.area = 'museu'; this.ajustarCamera(); this.arcoToad = 3; this.lendariosDados = true;
      this.posicionarGrupo((M.entrada.x + 3)*T, M.entrada.y*T);
      this.exposicao.filter(e => e.t !== 'pedestal').forEach(e => e.s.setTexture('pedestal'));
      if (!this.figToad) this.figToad = ['toad1', 'toad2', 'toad3'].map((id, i) => this.figurante(id, (M.entrada.x + 1 + i)*T, (M.entrada.y - 2)*T));
      for (const s of this.figToad) s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, agachado: true });
      this.tirarYone(true);
      this.faixa('A invasão recomeçou!', 2500);
    }
    this.invasao = { t: 0, yone: false, fim: false };
    Object.entries(INVASORES).forEach(([k, I], i) => {
      const alvo = this.quemE(I.heroi), x = (M.x1 - 5)*T, y = (15 + i*6)*T;
      const e = this.adicionarInimigo('invasor', 'museu', x, y);
      e.M = { ...e.M, nome: I.nome, vida: I.vida, dano: I.dano, vel: I.vel };
      e.vida = e.max = I.vida; e.kind = k; e.I = I; e.semContato = true; e.semRespawn = true; e.semXp = false;
      e.alvoIdx = alvo ? alvo.idx : 0; e.alvoBot = !!(this.jogadores && alvo && this.jogadores[alvo.idx].bot);
      if (!alvo) { e.alvoIdx = 0; e.alvoBot = false; }   // (não deveria acontecer: o grupo tem os cinco)
      e.s.setAlpha(0); e.sb.setVisible(false);
      e.boneco = new HeroiSprite(this, I.sprite, x, y, 0xffffff); e.ang = Math.PI; e.tAtk = 1 + i*.4;
      e.arma = I.arma ? ITENS[I.arma] || { id: I.arma, arma: true } : null;
    });
    this.estado = 'jogando'; this.textoMissaoToad();
    this.faixa('Derrote o seu invasor! (se você cair, a invasão recomeça)', 4000);
  },

  removerInimigo(e){
    if (e.boneco) e.boneco.destruir(); e.s.destroy(); e.sb.destroy();
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
  },

  // ---------- inteligência dos invasores ----------
  // Chamado por atualizarInimigo (src/sistemas/inimigos.js) com o pacote do alvo ativo. Devolve true (velocidade em e.vInv).
  movimentoInvasor(e, dt, dx, dy, d){
    const p = this.p, I = e.I, ang = Math.atan2(dy, dx); e.ang = ang; e.tAtk -= dt; e.golpeT = Math.max(0, (e.golpeT || 0) - dt);
    let vx = 0, vy = 0;
    const ir = (sinal = 1, v = e.M.vel) => { vx = dx/d*v*sinal; vy = dy/d*v*sinal; };
    const bate = dano => {   // golpe corpo a corpo: aliado do computador sempre se defende
      e.golpeT = .2;
      if (this.ehBot()) { this.texto(p.x, p.y - 60, 'Defendeu!', '#c9d4d8'); return; }
      this.tomarDano(dano, e);
    };
    if (e.fase === 'preparando') {
      e.tFase -= dt; e.boneco.corpo.setTint(Math.floor(e.tFase*16) % 2 ? 0xffd34d : 0xffffff);
      if (e.tFase <= 0) { e.fase = null; e.boneco.corpo.clearTint(); this.ataqueInvasor(e, dx, dy, d, bate); }
      e.vInv = [0, 0]; return true;
    }
    if (e.fase === 'investida') {   // o mestre dos punhos avança rápido
      e.tFase -= dt; vx = Math.cos(e.dirInv)*420; vy = Math.sin(e.dirInv)*420;
      if (d < 46 && !e.acertouInv) { e.acertouInv = true; bate(e.M.dano + 3); }
      if (e.tFase <= 0) e.fase = null;
      e.vInv = [vx, vy]; return true;
    }
    if (e.kind === 'punho') {
      if (d > 50) ir();
      if (e.tAtk <= 0 && d < 60) { e.fase = 'preparando'; e.tFase = .32; e.tAtk = 1.3; }
      else if (e.tAtk <= 0 && d > 140 && d < 300) { e.fase = 'investida'; e.tFase = .3; e.dirInv = ang; e.acertouInv = false; e.tAtk = 2; }
    } else if (e.kind === 'katana') {   // fica a média distância e lança cortes de vento
      if (d > 230) ir(); else if (d < 150) ir(-1, e.M.vel*.8);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .45; e.tAtk = 1.6; }
    } else if (e.kind === 'mago') {     // longe; lança bolas de Senkai e invoca ratos
      if (d > 300) ir(); else if (d < 200) ir(-1, e.M.vel*.9);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .5; e.tAtk = 1.8; }
      e.tInv = (e.tInv ?? 5) - dt;
      if (e.tInv <= 0) { e.tInv = 8; this.invocarRatos(e); }
    } else if (e.kind === 'arqueiro') { // foge e atira flechas rápidas (mostra a linha da mira antes)
      if (d > 300) ir(); else if (d < 200) ir(-1, e.M.vel);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .38; e.tAtk = 1.25; e.miraAng = ang; }
    }
    e.vInv = [vx, vy]; return true;
  },

  ataqueInvasor(e, dx, dy, d, bate){
    const ang = Math.atan2(dy, dx), cor = { katana: 0x9fd0ff, mago: 0xb46bff, arqueiro: 0xd8c08a }[e.kind];
    if (e.kind === 'punho') {   // 3 socos rápidos
      for (let i = 0; i < 3; i++) this.time.delayedCall(i*150, () => { if (e.s.visible && Math.hypot(this.dadosJogador(e.alvoIdx).p.x - e.x, this.dadosJogador(e.alvoIdx).p.y - e.y) < 62) this.comJogadorSeguro(e.alvoIdx, () => bate(e.M.dano)); som('golpe'); });
      return;
    }
    const vel = e.kind === 'arqueiro' ? 560 : e.kind === 'katana' ? 380 : 260;
    const g = this.add.graphics().setDepth(90002);
    this.projToad.push({ x: e.x + Math.cos(ang)*20, y: e.y - 18 + Math.sin(ang)*14, vx: Math.cos(ang)*vel, vy: Math.sin(ang)*vel, vida: 2.2, dano: e.M.dano, de: e, g, cor, kind: e.kind, ang });
    som(e.kind === 'mago' ? 'senkai' : 'lancar');
  },

  comJogadorSeguro(i, fn){ if (this.jogadores) this.comJogador(i, fn); else fn(); },

  invocarRatos(e){
    for (let i = 0; i < 2; i++) {
      const r = this.adicionarInimigo('rato', 'museu', e.x + (i ? 30 : -30), e.y + 20);
      r.semRespawn = true; r.invocado = true; r.semXp = true; r.hostil = this.agora;
    }
    this.particulas.setParticleTint(0xb46bff); this.particulas.explode(20, e.x, e.y - 10); som('portal');
    this.texto(e.x, e.y - 70, 'Invocação!', '#d896ff');
  },

  atualizarProjToad(dt){
    for (let i = this.projToad.length - 1; i >= 0; i--) {
      const b = this.projToad[i]; b.x += b.vx*dt; b.y += b.vy*dt; b.vida -= dt;
      const g = b.g; g.clear();
      if (b.kind === 'arqueiro') g.lineStyle(3, b.cor, 1).lineBetween(b.x - Math.cos(b.ang)*14, b.y - Math.sin(b.ang)*14, b.x, b.y);
      else if (b.kind === 'katana') g.lineStyle(4, b.cor, .9).beginPath().arc(b.x, b.y, 14, b.ang - 1, b.ang + 1).strokePath();
      else { g.fillStyle(b.cor, .35).fillCircle(b.x, b.y, 11); g.fillStyle(b.cor, 1).fillCircle(b.x, b.y, 6); }
      let fim = b.vida <= 0 || this.paredeBola(b.x, b.y - 16);
      if (!fim) for (const idx of this.heroisVivos()) {
        const d = this.dadosJogador(idx), q = d.p;
        if (Math.hypot(q.x - b.x, q.y - 16 - b.y) > 16) continue;
        fim = true;
        if (this.jogadores && this.jogadores[idx].bot) { this.texto(q.x, q.y - 60, 'Desviou!', '#c9d4d8'); break; }
        this.comJogadorSeguro(idx, () => { if (b.de && b.de.s && this.inimigos.includes(b.de)) this.tomarDano(b.dano, b.de); else this.tomarDano(b.dano, { x: b.x, y: b.y }); });
        break;
      }
      if (fim) { g.destroy(); this.projToad.splice(i, 1); }
    }
  },

  // um invasor caiu (chamado por matar, src/sistemas/inimigos.js)
  invasorCaiu(e){
    e.caido = true; e.s.setVisible(false);
    e.boneco.c.setAngle(90); e.boneco.corpo.setTint(0x8a8a9a);
    this.particulas.setParticleTint(0xffffff); this.particulas.explode(20, e.x, e.y - 10); som('inimigoMorre'); this.ganharXp(15);
    this.texto(e.x, e.y - 70, `${e.M.nome} caiu!`, '#ffd34d');
    if (!this.invasao.yone) this.entradaYone();
  },

  removerInvocados(){ for (const e of [...this.inimigos]) if (e.invocado) this.removerInimigo(e); },

  // No meio da luta, o Yone entra no museu com a marreta.
  entradaYone(){
    if (!this.invasao || this.invasao.yone) return;
    this.invasao.yone = true;
    const y = this.quemE('yone'); if (!y) return;
    const E = MUSEU.entrada, humano = !(this.jogadores && this.jogadores[y.idx].bot);
    this.tirarYone(false);
    const dy = this.quemE('yone'); dy.p.x = E.x*T; dy.p.y = E.y*T; dy.p.vida = dy.h.vida; dy.p.sk = dy.h.sk; dy.boneco.c.setPosition(dy.p.x, dy.p.y);
    this.faixa(`${NOME('yone')}: "Já acabou a diversão?"`, 3500); som('rugido'); this.cameras.main.shake(300, .01);
    this.texto(dy.p.x, dy.p.y - 80, 'Já acabou a diversão?', '#ffd34d');
    if (humano) {   // jogando de Yone: o arqueiro derruba o Kaiser e vai para cima do Yone
      const arq = this.inimigos.find(e => e.kind === 'arqueiro' && !e.caido), k = this.quemE('kaiser');
      if (arq && k) {
        if (this.jogadores && this.jogadores[k.idx].bot) { this.jogadores[k.idx].ausente = true; k.boneco.c.setAngle(90); this.texto(k.p.x, k.p.y - 70, 'Kaiser caiu!', '#ff8f8f'); }
        arq.alvoIdx = y.idx; arq.alvoBot = false; arq.vida = arq.max;
        this.faixa('O arqueiro derrubou o Kaiser e vem para cima de você!', 4000);
      }
    }
  },

  atualizarInvasao(dt){
    const v = this.invasao; if (!v || v.fim) return;
    v.t += dt;
    if (v.t > 18 && !v.yone) this.entradaYone();
    const vivos = this.inimigos.filter(e => e.tipo === 'invasor' && !e.caido);
    for (const e of vivos) {
      e.hostil = this.agora; (e.atacou || (e.atacou = {}))[e.alvoIdx] = this.agora;   // o aliado sempre enfrenta o seu invasor
      if (e.alvoBot && v.t > 35 + e.alvoIdx*4) { e.vida = 0; this.matar(e); }                        // aliados do computador sempre vencem
    }
    for (const e of this.inimigos) if (e.tipo === 'invasor') {
      e.boneco.c.setPosition(e.x, e.y).setDepth(e.y);
      if (!e.caido) {
        e.boneco.atualizar(dt, { anda: Math.hypot(...(e.vInv || [0, 0])) > 5, vel: e.M.vel, ang: e.ang ?? Math.PI, golpe: e.golpeT > 0 ? 1 - e.golpeT/.2 : -1, arma: e.arma, energizado: e.kind === 'mago' && e.fase === 'preparando' });
        if (e.flash > 0) e.boneco.corpo.setTintFill(0xffffff); else if (e.fase !== 'preparando') e.boneco.corpo.clearTint();
        if (e.kind === 'arqueiro' && e.fase === 'preparando') this.barras.lineStyle(2, 0xff4d4d, .6).lineBetween(e.x, e.y - 18, e.x + Math.cos(e.miraAng)*400, e.y - 18 + Math.sin(e.miraAng)*400);
      }
    }
    if (!vivos.length && v.yone) { v.fim = true; this.removerInvocados(); this.cenaAquele(); }
  },

  // ---------- "Aquele Cara Lá" ----------
  cenaAquele(){
    this.rodarCena(async c => {
      const cam = this.cameras.main, inv = k => this.inimigos.find(e => e.kind === k);
      const arq = inv('arqueiro'), mago = inv('mago');
      const k = this.quemE('kaiser'); if (k && this.jogadores) { this.jogadores[k.idx].ausente = false; k.boneco.c.setAngle(0); }
      this.projToad.forEach(b => b.g.destroy()); this.projToad = [];
      // todo mundo junto no meio do salão, de frente para os invasores caídos
      cam.fadeOut(300, 0, 0, 0); await c.espera(350);
      const cx = (MUSEU.x0 + 13)*T, cy = 25*T;
      this.posicionarGrupo(cx, cy, 50);
      (this.figToad || []).forEach((s, i) => s.c.setPosition(cx - 120 + i*30, cy - 60));
      if (arq) { arq.x = cx + 170; arq.y = cy + 20; arq.boneco.c.setPosition(arq.x, arq.y); }
      if (mago) { mago.x = cx + 230; mago.y = cy - 30; mago.boneco.c.setPosition(mago.x, mago.y); }
      for (const e of this.inimigos) if (e.tipo === 'invasor' && e !== arq && e !== mago) e.boneco.c.setVisible(false);
      cam.stopFollow(); cam.centerOn(cx + 100, cy - 10); cam.fadeIn(300, 0, 0, 0);
      await c.espera(600);
      if (arq) { arq.boneco.c.setAngle(0); arq.boneco.atualizar(0, { anda: false, ang: Math.PI, golpe: -1, agachado: true }); }
      await c.fala('Arqueiro Encapuzado', 'Por favor... poupem a minha vida! Eu tenho família!');
      await c.fala(NOME('kaiser'), '...Levanta. Ninguém aqui vai te matar.');
      if (arq) arq.boneco.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 });
      await c.fala(NOME('lucas'), 'Pronto, acabou. Agora a gente chama os guardas e...');
      if (mago) { mago.boneco.c.setAngle(0); mago.boneco.corpo.clearTint(); }
      await c.espera(500);
      await c.fala('Mago Encapuzado', 'Vocês acham que vai ser fácil assim? A vida de vocês acaba aqui!');
      await c.fala('Mago Encapuzado', 'ABRIR BARREIRA!');
      // a barreira: tudo fica preto, menos o mago, o arqueiro, os Toads e os heróis
      const W = MUSEU.x1*T, preto = this.add.rectangle(MUSEU.x0*T - 200, 0, (MUSEU.x1 - MUSEU.x0 + 20)*T, MH*T, 0x000000, 1).setOrigin(0).setDepth(89980).setAlpha(0);
      this.tweens.add({ targets: preto, alpha: 1, duration: 500 });
      cam.shake(800, .02); cam.flash(300, 120, 60, 200); som('explosao'); som('portal');
      const espirais = this.add.particles(mago ? mago.x : W - 200, mago ? mago.y - 30 : 25*T, 'faisca', { speed: { min: 60, max: 260 }, lifespan: 1400, frequency: 40, scale: { start: 1.2, end: 0 }, tint: [0xb46bff, 0x5a1a8a, 0xffffff] }).setDepth(89985);
      const frente = () => {   // personagens por cima da escuridão
        const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).boneco) : [this.boneco];
        for (const b of lista) b.c.setDepth(89990 + b.c.y/1000);
        for (const s of this.figToad || []) s.c.setDepth(89990);
        if (arq) arq.boneco.c.setDepth(89990); if (mago) mago.boneco.c.setDepth(89995);
      };
      // brilho atrás do mago e do arqueiro (senão os mantos pretos somem no escuro)
      const luzM = mago ? this.add.image(mago.x, mago.y - 20, 'luz').setTint(0xb46bff).setBlendMode(Phaser.BlendModes.ADD).setDepth(89992).setScale(1.6).setAlpha(.8) : null;
      const luzA = arq ? this.add.image(arq.x, arq.y - 20, 'luz').setTint(0x8a8a9a).setBlendMode(Phaser.BlendModes.ADD).setDepth(89992).setScale(1.1).setAlpha(.6) : null;
      const ev = this.time.addEvent({ delay: 16, loop: true, callback: () => { frente(); if (luzM && mago.boneco.c.active) luzM.setPosition(mago.boneco.c.x, mago.boneco.c.y - 20); } }); frente();
      await c.espera(900);
      if (mago) {   // o capuz cai: é ele
        mago.boneco.destruir(); mago.boneco = new HeroiSprite(this, 'encapuzado', mago.x, mago.y, 0xffffff); mago.boneco.c.setDepth(89995);
        mago.boneco.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 });
        this.tweens.add({ targets: mago.boneco.c, y: mago.y - 40, duration: 1400, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      }
      await c.fala('Aquele Cara Lá', 'Eu sou... Aquele Cara Lá.');
      cam.shake(1200, .015);
      await c.fala(NOME('gatovei'), 'O... o cara que o Robson disse que nunca perdeu...');
      // a marreta do Yone vira pó
      const yo = this.quemE('yone'), mx = mago ? mago.x : W - 200, my = mago ? mago.y - 50 : 25*T;
      await c.fala(NOME('yone'), '...Não me importa quem você é.');
      if (yo) {
        const m = this.add.image(yo.p.x, yo.p.y - 30, 'marreta').setDepth(89996).setScale(1.2);
        await new Promise(ok => this.tweens.add({ targets: m, x: mx, y: my, angle: 900, duration: 600, onComplete: ok }));
        m.destroy(); this.particulas.setParticleTint(0x9a9aa4); this.particulas.explode(40, mx, my); som('vento');
      }
      await c.fala(NOME('yone'), '...Minha marreta... virou pó.');
      // a bola do Gatovei: ele segura com a mão e explode
      const ga = this.quemE('gatovei');
      if (ga) {
        const b = this.add.image(ga.p.x, ga.p.y - 20, 'superballReal').setDepth(89996).setScale(1.6);
        await new Promise(ok => this.tweens.add({ targets: b, x: mx - 14, y: my, angle: 720, duration: 450, onComplete: ok }));
        await c.espera(500);
        b.destroy(); this.particulas.setParticleTint(0xff8a3c); this.particulas.explode(50, mx - 14, my); cam.shake(400, .02); som('explosao');
      }
      await c.fala('Aquele Cara Lá', 'Acabou pra vocês.');
      await c.fala(NOME('kaiser'), '(Ninguém consegue se mexer. O medo é maior que tudo.)');
      await c.fala(NOME('xeno'), 'NÃO! Esse não é o fim!');
      // o Xeno usa a pedra de teleporte
      const xe = this.quemE('xeno'), px = xe ? xe.p.x : this.p.x, py = xe ? xe.p.y : this.p.y;
      const portal = this.add.image(px + 40, py, 'portal').setOrigin(.5, .9).setScale(0).setDepth(89997);
      this.tweens.add({ targets: portal, scale: 1.4, duration: 600, ease: 'Back.easeOut' }); som('portal');
      await c.fala(NOME('xeno'), 'TODO MUNDO NO PORTAL! AGORA!');
      const todos = [...(this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).boneco) : [this.boneco]), ...(this.figToad || [])];
      todos.forEach((b, i) => this.tweens.add({ targets: b.c, x: px + 40, y: py - 10, scale: 0, duration: 500, delay: i*90 }));
      await c.espera(1200);
      cam.fadeOut(400, 255, 255, 255); await c.espera(500);
      ev.remove(); espirais.destroy(); preto.destroy(); portal.destroy(); if (luzM) luzM.destroy(); if (luzA) luzA.destroy(); cam.startFollow(this.boneco.c, true, .12, .12);
      for (const e of [...this.inimigos]) if (e.tipo === 'invasor') this.removerInimigo(e);
      (this.figToad || []).forEach(s => s.destruir()); this.figToad = null;
      todos.forEach(b => b.c && b.c.active && b.c.setScale(1));
      this.invasao = null;
      await this.vilaDestruida(c);
    });
  },

  // ---------- a Vila de Robson destruída e o fim da temporada ----------
  async vilaDestruida(c){
    const cam = this.cameras.main;
    this.tirarYone(false);
    this.irParaArea('mundo', (VC.x - 2)*T, (VC.y + 5)*T);
    cam.stopFollow(); cam.startFollow(this.boneco.c, true, .12, .12);
    this.destruirVila(true);
    cam.fadeIn(1500, 0, 0, 0); await c.espera(1500);
    await c.fala(NOME('lucas'), '...Conseguimos? Onde a gente...');
    await c.fala(NOME('gatovei'), 'Essa é... a Vila de Robson?');
    await c.fala(NOME('kaiser'), 'Está tudo pegando fogo...');
    await c.fala(NOME('yone'), '...Robson.');
    await c.fala(NOME('xeno'), 'Não... não pode ser.');
    await c.espera(800);
    this.arcoToad = 4; this.fimTemporada1 = true; this.salvar('vila'); $('missao').textContent = '';
    this.time.delayedCall(30, () => { this.estado = 'cena'; this.mostrarFimTemporada(); });   // depois que a cutscene acaba
  },

  destruirVila(sim){
    if (!sim) { (this.fogoVila || []).forEach(o => o.destroy()); this.fogoVila = null; return; }
    const lista = this.fogoVila = [];
    lista.push(this.add.rectangle((VC.x - 25)*T, (VC.y - 22)*T, 50*T, 44*T, 0x120604, .45).setOrigin(0).setDepth(-50000));                     // chão queimado
    lista.push(this.add.rectangle((VC.x - 25)*T, (VC.y - 22)*T, 50*T, 44*T, 0xff5a1f, .14).setOrigin(0).setDepth(89000).setBlendMode(Phaser.BlendModes.ADD));
    for (const cs of CASAS) for (let i = 0; i < 3; i++) {
      const x = cs.x*T + (i - 1)*30, y = cs.y*T - 20 - (i % 2)*30;
      const f = this.add.image(x, y, 'chamaGrande').setOrigin(.5, 1).setDepth(cs.y*T + 5).setScale(1 + Math.random()*.6);
      this.tweens.add({ targets: f, scaleY: f.scaleY*1.25, scaleX: f.scaleX*.85, alpha: .8, duration: 200 + Math.random()*200, yoyo: true, repeat: -1 });
      lista.push(f);
    }
    lista.push(this.add.particles(VC.x*T, (VC.y - 6)*T, 'faisca', { x: { min: -500, max: 500 }, speedY: { min: -90, max: -30 }, lifespan: 2600, frequency: 30, scale: { start: 2, end: 0 }, alpha: { start: .5, end: 0 }, tint: [0x3a3a3a, 0x5a5a5a, 0xff8a3c] }).setDepth(89500));
    for (const n of this.npcs) if (!n.toad && n.b) n.b.c.setVisible(false);
  },

  mostrarFimTemporada(){
    this.estado = 'cena';
    const el = $('fimTemporada'); el.classList.add('on');
    const sair = fn => { el.classList.remove('on'); fn(); };
    const continuar = cp => { this.checkpoint = cp; this.salvar(cp); this.scene.restart({ heroi: this.heroiId, heroi2: this.heroi2, carregar: true, partida: this.idPartida }); };
    $('ftToad').onclick = () => sair(() => continuar('toad'));
    $('ftVila').onclick = () => sair(() => continuar('vila'));
    $('ftLobby').onclick = () => sair(() => this.scene.restart({ tela: 'lobby' }));
    $('ftTrocar').onclick = () => sair(() => this.scene.restart({ tela: 'escolha' }));
  },
};
