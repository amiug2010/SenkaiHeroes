import Phaser from 'phaser';
import { $ , tela } from '../util.js';
import { T, MH_ARCO, REINO, MUSEU, ESTRADA, VC, ARENA_COGUMELO, CASA_INT, ALDEIA } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { HEROIS } from '../dados/herois.js';
import { ITENS } from './missoes.js';
import { LOJAS } from './lojas.js';
import { CASAS } from './vilaMapa.js';
import { LIMITE_MISSOES } from './vila.js';

// Arco do Reino dos Cogumelos (o fim da primeira temporada):
//   convite do Robson -> viagem de carroça (cantoria, os trigêmeos Cogumelo, ataque dos lobos alfa, o Xeno tomba a carroça)
//   -> portal para o Reino dos Cogumelos (cidade de cogumelos) -> missões da cidade -> os trigêmeos levam ao museu
//   -> os guardas e o Yone -> exposição (espada e bola lendárias) -> invasão (4 encapuzados) -> "Aquele Cara Lá"
//   -> fuga pelo portal do Xeno -> a Vila de Robson destruída -> tela de fim de temporada.
// O mapa ganhou três áreas novas (src/mundo/constantes.js): o reino ('reino'), o interior do museu ('museu') e a estrada ('estrada').
// this.arcoCogumelo: 0 nada | 1 chegou ao reino | 2 missões feitas (falar com os trigêmeos) | 3 museu | 4 fim da temporada.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOME = id => HEROIS[id].nome;
// as armas que se perderam no museu (perderArmasMuseu)
export const ARMAS_DO_MUSEU = { gatovei: ['superball', 'superballReal'], yone: ['marretaYone'] };
export const OBJ_COGUMELO = ['casaCogumeloV', 'casaCogumeloA', 'casaCogumeloZ', 'casaCogumeloR', 'arvoreCogumeloV', 'arvoreCogumeloA', 'posteCogumelo',
  'barracaCogumelo1', 'barracaCogumelo2', 'barracaCogumelo3', 'barracaCogumelo4', 'banco', 'fonteCogumelo', 'carroca', 'carrocaCogumelo', 'carrocaQuebrada',
  'portaoMuseu', 'muroMuseu', 'pedestal', 'pedestalEspada', 'pedestalBola', 'coluna', 'chamaGrande',
  'paredeMuseu', 'portaoLado', 'fachadaMuseu', 'estatuaCogumelo', 'vasoPlanta', 'quadro1', 'quadro2', 'quadro3', 'fossil', 'armaduraExposta', 'corda', 'bancoMuseu', 'pisoMuseu',
  'arvoreCogumeloY', 'arvoreCogumeloD', 'cogumeloMarrom', 'pisoArenaCogumelo', 'cogumeloGiganteV', 'cogumeloGiganteM', 'cogumeloGiganteY'];
export const PERSONAGENS_COGUMELO = ['cogumelo1', 'cogumelo2', 'cogumelo3', 'cogumeloCurandeiro', 'cogumeloArmeiro', 'cogumeloArmadureira', 'cogumeloMascate', 'cogumeloQuitandeira',
  'cogumeloIdosa', 'cogumeloCidadao1', 'cogumeloCidadao2', 'guardaPuma', 'guardaLobo', 'invasorPunho', 'invasorKatana', 'invasorArqueiro', 'cogumeloRaivoso', 'miniCogumelo'];

// Moradores do reino (todos Cogumelos; os vendedores só mudam de roupa). loja: qual loja da vila eles repetem.
export const NPCS_COGUMELO = [
  { id: 'cogumeloArmeiro', nome: 'Cogumelo Armeiro', tx: 279, ty: 20.8, fixo: true, loja: 'vendedor' },
  { id: 'cogumeloArmadureira', nome: 'Cogumelo Armadureira', tx: 289.5, ty: 20.8, fixo: true, loja: 'armadureira' },
  { id: 'cogumeloMascate', nome: 'Cogumelo Mascate', tx: 279, ty: 31.4, fixo: true, loja: 'mascate' },
  { id: 'cogumeloQuitandeira', nome: 'Cogumelo Quitandeira', tx: 289.5, ty: 31.4, fixo: true, loja: 'lavradora' },
  { id: 'cogumeloCurandeiro', nome: 'Cogumelo Curandeiro', tx: REINO.curandeiro.x, ty: REINO.curandeiro.y + .6, fixo: true,
    falas: ['Sou o curandeiro do reino. Machucou? Venha aqui. Quebrou alguma coisa? Venha aqui também... mas apanha.',
            'Desde que o rei sumiu, só aparece gente com dor de cabeça de tanto chorar. Pra tristeza eu não tenho remédio.'] },
  { id: 'cogumeloCarteiro', sprite: 'cogumeloCidadao1', nome: 'Cogumelo Carteiro', tx: 270, ty: 27, falas: ['Entrego cartas no reino todo. Ultimamente, só cartas perguntando do rei...', 'Ninguém responde. Nem ele.'] },
  { id: 'cogumeloMoradora', sprite: 'cogumeloCidadao2', nome: 'Mulher Cogumelo', tx: 300, ty: 22, falas: ['Bem-vindos ao Reino dos Cogumelos... queria que fosse num dia mais feliz.', 'O nosso rei desapareceu faz poucos dias. Ninguém sabe se ele foi embora ou se levaram ele.'] },
  { id: 'cogumeloVovo', sprite: 'cogumeloIdosa', nome: 'Vovó Cogumelo', tx: 296, ty: 31, falas: ['Já vi três reis nesse trono, meu filho. Mas um rei sumir assim, sem deixar nem um bilhete... nunca.', 'Na minha época, o museu era só um cogumelo grande com umas pedras dentro.'] },
  { id: 'cogumeloRaivoso', nome: 'Cogumelo Raivoso', tx: 264, ty: 4.8, fixo: true },   // segredo do reino (src/sistemas/cogumeloRaivoso.js)
  // os trigêmeos ficam sentados no banco da praça (BANCO: centro do banco; cada um num lugar)
  { id: 'cogumelo1', nome: 'Cogumelo 1', tx: 284.4 - 30/32 - .5, ty: 30.7 - .5 + 2/32, fixo: true, trigemeo: true, sentado: true },
  { id: 'cogumelo2', nome: 'Cogumelo 2', tx: 284.4 - .5, ty: 30.7 - .5 + 2/32, fixo: true, trigemeo: true, sentado: true },
  { id: 'cogumelo3', nome: 'Cogumelo 3', tx: 284.4 + 30/32 - .5, ty: 30.7 - .5 + 2/32, fixo: true, trigemeo: true, sentado: true },
  { id: 'guardaPuma', nome: 'Guarda Puma', tx: REINO.muro - 3.4, ty: 23.6, fixo: true, falas: ['Museu Real do Reino dos Cogumelos. Só entra quem tem ingresso.', 'Rei sumido ou não, as regras continuam as mesmas.'] },
  { id: 'guardaLobo', nome: 'Guarda Lobo', tx: REINO.muro - 3.4, ty: 27, fixo: true, falas: ['Circulando. Sem ingresso, sem museu.', '...E se souberem alguma coisa do rei, avisem a guarda.'] },
];

// Missões do reino. cogu: cor do cogumelo (só se colhe até a quantidade pedida). objetos: itens perdidos pela cidade.
export const MISSOES_COGUMELO = {
  cogumelosV: { npc: 'cogumeloQuitandeira', titulo: 'Cogumelos vermelhos', cogu: 'V', qtd: 8, moedas: 12, xp: 20,
    pedido: ['Forasteiros! Os guardas procuram o rei dia e noite, e ninguém está comendo direito.', 'Preciso de cogumelos vermelhos para uma sopa bem forte. Crescem nas árvores-cogumelo vermelhas, nas bordas da cidade. Bata até estourar! Traga {qtd}.'],
    lembrete: 'Ainda faltam {falta} cogumelos vermelhos.', fim: ['Todos os cogumelos! Vai dar sopa para a guarda inteira.', 'Tome, e obrigada. Pelo menos alguém por aqui ainda sorri.'] },
  cogumelosA: { npc: 'cogumeloCurandeiro', titulo: 'Cogumelos azuis para remédio', cogu: 'A', qtd: 5, moedas: 12, xp: 20,
    pedido: ['Já que estão aqui, sejam úteis. Preciso de cogumelos azuis para os meus remédios.', 'Com o rei sumido, metade do reino não dorme. Chá de cogumelo azul acalma. Ficam nas árvores-cogumelo azuis. Traga {qtd}.'],
    lembrete: 'Faltam {falta} cogumelos azuis. Sem eles, nada de remédio.', fim: ['Cogumelos azuis, perfeitos. Pelo menos isso vocês não quebraram.', 'Tome as moedas.'] },
  cogumelosY: { npc: 'cogumeloMoradora', titulo: 'Cogumelos amarelos para o rei', cogu: 'Y', qtd: 6, moedas: 14, xp: 20,
    pedido: ['Cogumelos amarelos eram os preferidos do rei. Ele colhia no bosque do noroeste todo domingo.', 'Quero fazer uma coroa de cogumelos amarelos e deixar no trono, pra quando ele voltar. Vocês me trazem {qtd}?'],
    lembrete: 'Ainda faltam {falta} cogumelos amarelos. Eles crescem no bosque do noroeste.', fim: ['Que lindos... a coroa vai ficar do jeitinho que ele gosta.', 'Tomem. E... obrigada por acreditarem que ele volta.'] },
  achados: { npc: 'cogumeloCarteiro', titulo: 'Achados e perdidos', objetos: ['oculosVovo', 'regadorDourado', 'flautaCogumelo'], moedas: 15, xp: 25,
    pedido: ['Ai, ai... Perdi três encomendas pela cidade: uns óculos, um regador dourado e uma flauta.', 'A cidade é enorme! Vocês me ajudam a achar? Elas brilham um pouquinho.'],
    lembrete: 'Ainda faltam {falta} encomendas. Elas brilham, procurem pela cidade toda!', fim: ['Todas as encomendas! Vocês salvaram o meu emprego.', 'Tomem, é a minha gorjeta da semana.'] },
};
const ORDEM_COGUMELO = ['cogumelosV', 'cogumelosA', 'achados', 'cogumelosY'];
const OBRIGATORIAS_COGUMELO = ['cogumelosV', 'cogumelosA', 'achados', 'cogumelosY'];   // as 4 liberam a conversa com os trigêmeos (e o museu)
const COR_COGU = { V: [0xd63434, 'vermelho', '#ff8f8f'], A: [0x3c6ec8, 'azul', '#8fb8ff'], Y: [0xf0c83c, 'amarelo', '#ffe27a'] };
const qtdMissao = (M, s) => (s && s.qtd) || M.qtd || M.objetos.length;   // a quantidade fica guardada ao aceitar (com o grupo, multiplicada)
const LUGAR_ACHADO = { oculosVovo: [254, 8], regadorDourado: [316, 43], flautaCogumelo: [298, 5] };

// Casas de cogumelo do reino (em blocos) e postes de luz
const CASAS_COGUMELO = [[256, 12, 'V'], [268, 10, 'A'], [298, 11, 'Z'], [310, 13, 'R'], [254, 38, 'Z'], [266, 41, 'V'], [300, 40, 'A'], [312, 37, 'V'],
  [262, 31, 'R'], [306, 30, 'Z'], [272, 18, 'Z'], [296, 19, 'V'], [250, 21, 'A'], [316, 21, 'R']];
const POSTES_COGUMELO = [[252, 23], [260, 23], [268, 23], [276, 23], [292, 23], [300, 23], [308, 23], [316, 23], [252, 27.4], [268, 27.4], [300, 27.4], [316, 27.4],
  [282, 10], [282, 16], [282, 36], [282, 42]];

// Invasores do museu: kind -> dados. heroi: com quem cada um luta.
const INVASORES = {
  punho:    { sprite: 'invasorPunho', nome: 'Mestre dos Punhos', heroi: 'lucas', vida: 170, dano: 7, vel: 128 },
  katana:   { sprite: 'invasorKatana', nome: 'Espadachim da Katana', heroi: 'xeno', vida: 140, dano: 10, vel: 104, arma: 'espadaAco' },
  mago:     { sprite: 'encapuzado', nome: 'Mago Encapuzado', heroi: 'gatovei', vida: 150, dano: 8, vel: 90 },
  arqueiro: { sprite: 'invasorArqueiro', nome: 'Arqueiro Encapuzado', heroi: 'kaiser', vida: 120, dano: 9, vel: 110 },
};

export const sistemaReinoCogumelos = {
  // ---------- mapa ----------
  tileExtra(x, y){
    if (x < REINO.x0) return 10;
    if (x <= REINO.x1 + 2) {
      if (x >= REINO.muro) return Math.abs(y - 25) <= 1 ? 7 : 3;                         // atrás do muro: o caminho até a porta do museu
      if (y <= 1 || y >= MH_ARCO - 2) return 3;
      if (Math.hypot(x - REINO.praca.x, (y - REINO.praca.y)*1.1) < 7.5) return 7;         // praça
      if (Math.abs(y - 25) <= 1 && x >= REINO.x0 + 3) return 7;                          // avenida até o portão do museu
      if (Math.abs(x - REINO.praca.x) <= 1 && y >= 5 && y <= 45) return 7;
      return Math.sin(x*.5) + Math.cos(y*.37 + x*.2) > 1.05 ? 3 : 2;
    }
    if (x < MUSEU.x0) return 10;
    if (x <= MUSEU.x1) return y >= MUSEU.y0 && y <= MUSEU.y1 ? 11 : 10;
    if (x < ESTRADA.x0) return 10;
    if (x <= ESTRADA.x1) {
      if (Math.abs(y - ESTRADA.y) <= 1) return 7;
      return Math.sin(x*.4) + Math.cos(y*.3 + x*.15) > 1.1 ? 3 : 2;
    }
    if (x > ALDEIA.x1) return this.tilePorto(x, y);   // o porto de Kaisen e o porão do navio (src/sistemas/porto.js)
    if (x >= ALDEIA.x0) return this.tileAldeia(x, y);   // estrada e aldeia dos canibais (2ª temporada, src/sistemas/aldeia.js)
    if (x >= CASA_INT.x0 - 1) return x <= CASA_INT.x1 && y >= CASA_INT.y0 && y <= CASA_INT.y1 ? 11 : 10;   // interior das casas (2ª temporada)
    const A = ARENA_COGUMELO;   // arena redonda do Cogumelo Raivoso; fora do círculo, vazio
    return Math.hypot(x + .5 - A.centro.x, y + .5 - A.centro.y) <= A.raio ? 3 : 10;
  },

  montarArcoCogumelo(rnd){
    const img = (tex, x, y, oy = 1) => this.add.image(x*T, y*T, tex).setOrigin(.5, oy).setDepth(y*T);
    // --- Reino dos Cogumelos ---
    for (const [x, y, c] of CASAS_COGUMELO) { img('casaCogumelo' + c, x, y); this.obstaculos.push({ ret: true, x1: x*T - 34, x2: x*T + 34, y1: y*T - 70, y2: y*T }); }
    this.luzesCogumelo = POSTES_COGUMELO.map(([x, y]) => {
      img('posteCogumelo', x, y); this.obstaculos.push({ x: x*T, y: y*T - 2, r: 5 });
      return this.add.image(x*T, y*T - 52, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe080).setDepth(89950).setScale(.6).setAlpha(0);
    });
    const P = REINO.praca;
    img('fonteCogumelo', P.x + .5, P.y + .6); this.obstaculos.push({ x: (P.x + .5)*T, y: (P.y + .2)*T, r: 34 });
    [['barracaCogumelo1', 279, 20], ['barracaCogumelo2', 289.5, 20], ['barracaCogumelo3', 279, 30.6], ['barracaCogumelo4', 289.5, 30.6]].forEach(([t, x, y]) => {
      img(t, x, y); this.obstaculos.push({ ret: true, x1: x*T - 34, x2: x*T + 34, y1: y*T - 26, y2: y*T });
    });
    img('banco', 284.4, 30.7);
    this.fogueira((REINO.chegada.x + 4)*T, (REINO.chegada.y + 3)*T);   // fogueira para descansar no reino
    // museu: muro alto perto da borda leste, com o portão no meio
    img('fachadaMuseu', REINO.muro + 6.6, 23.9).setScale(1.35).setDepth(15*T);   // o prédio do museu, lá dentro (maior e mais para cima)
    for (let y = 2; y <= MH_ARCO - 2; y += 2) if (y < 20 || y > 30) img('muroMuseu', REINO.muro + .5, y + 1);
    img('muroMuseu', REINO.muro + .5, 22.2).setDepth(19*T);   // fecha o buraco entre o muro e a torre de cima do portão
    this.add.image(REINO.muro*T - 27, 25.5*T, 'portaoLado').setDepth(20*T);   // portão visto de lado, com as folhas de ferro abertas
    this.obstaculos.push({ ret: true, x1: REINO.muro*T - 8, x2: (REINO.x1 + 3)*T, y1: 0, y2: MH_ARCO*T });
    // enfeites: canteiros na frente das casas e cogumelinhos espalhados pela grama (só decoração)
    for (const [x, y] of CASAS_COGUMELO) for (const lado of [-1, 1]) img('canteiro', x + lado*1.6, y + .5);
    for (let n = 0; n < 140; n++) {
      const x = REINO.x0 + 6 + rnd()*(REINO.muro - REINO.x0 - 12), y = 9 + rnd()*32;
      if (this.mapa[Math.floor(y)][Math.floor(x)] === 7 || this.bloqueado(x*T, y*T, 18)) continue;
      this.add.image(x*T, y*T, rnd() < .5 ? 'arvoreCogumeloV' : 'arvoreCogumeloA').setOrigin(.5, .95).setScale(.32 + rnd()*.12).setDepth(y*T);
    }
    // árvores-cogumelo (colher cogumelos) nas bordas da cidade
    this.arvoresCogu = [];
    this.montarBosqueAmarelo(rnd);
    for (let y = 2; y < MH_ARCO - 2; y++) for (let x = REINO.x0 + 1; x < REINO.muro - 2; x++) {
      const borda = y < 8 || y > 42 || x < REINO.x0 + 5 || x > REINO.muro - 6;
      if (!borda || this.mapa[y][x] === 7 || rnd() > .16) continue;
      if (x >= 244 && x <= 263 && y <= 10) continue;   // o bosque amarelo do noroeste é só de amarelos (src/sistemas/cogumeloRaivoso.js)
      const cx = x*T + 16 + (rnd() - .5)*12, cy = y*T + 16 + (rnd() - .5)*12;
      if (this.bloqueado(cx, cy, 26)) continue;
      const cor = rnd() < .55 ? 'V' : 'A';
      const o = { x: cx, y: cy, r: 12, cogu: cor, ativo: true, golpes: 0, spr: this.add.image(cx, cy + 4, 'arvoreCogumelo' + cor).setOrigin(.5, .95).setDepth(cy) };
      this.obstaculos.push(o); this.arvoresCogu.push(o);
    }
    // --- interior do museu: salão grande, com parede, tapete, colunas, vitrines e várias peças ---
    this.montarMuseu();
  },

  montarMuseu(){
    const M = MUSEU, img = (tex, x, y, oy = 1, prof) => this.add.image(x*T, y*T, tex).setOrigin(.5, oy).setDepth(prof ?? y*T);
    const obst = (x, y, r) => this.obstaculos.push({ x: x*T, y: y*T - 6, r });
    // parede do fundo (com quadros) e as bordas escuras dos lados e de baixo
    for (let x = M.x0; x <= M.x1 + 1; x += 2) img('paredeMuseu', x, M.y0 + .3, 1, M.y0*T - 40);
    [['quadro1', 6], ['quadro2', 14], ['quadro3', 22], ['quadro1', 30], ['quadro2', 38]].forEach(([t, dx]) => img(t, M.x0 + dx, M.y0 - 1.2, 1, M.y0*T - 30));
    // piso de mármore por cima do chão do mapa
    this.add.tileSprite(M.x0*T, M.y0*T, (M.x1 - M.x0 + 1)*T, (M.y1 - M.y0 + 1)*T, 'pisoMuseu').setOrigin(0).setDepth(-95500);
    const g = this.add.graphics().setDepth(-95000);
    g.fillStyle(0x15111a, 1).fillRect((M.x0 - 1)*T, (M.y0 - 4)*T, T, (M.y1 - M.y0 + 6)*T).fillRect((M.x1 + 1)*T, (M.y0 - 4)*T, T, (M.y1 - M.y0 + 6)*T)
      .fillRect((M.x0 - 1)*T, (M.y1 + 1)*T, (M.x1 - M.x0 + 3)*T, T);
    // tapete vermelho da entrada até o fundo do salão
    g.fillStyle(0x8a1e28, 1).fillRect(M.x0*T, 24*T, (M.x1 - M.x0 + 1)*T, 3*T);
    g.fillStyle(0xd4a63a, 1).fillRect(M.x0*T, 24*T + 3, (M.x1 - M.x0 + 1)*T, 3).fillRect(M.x0*T, 27*T - 6, (M.x1 - M.x0 + 1)*T, 3);
    // colunas
    for (const dx of [3, 11, 19, 27, 35]) for (const y of [M.y0 + 3.6, M.y1 + .2]) { img('coluna', M.x0 + dx, y); obst(M.x0 + dx, y, 14); }
    // vitrines (a espada e a bola lendárias no meio, com cordão na frente)
    this.exposicao = [];
    [['pedestal', 9, 17], ['pedestalEspada', 17, 17.5], ['pedestalBola', 23, 17.5], ['pedestal', 31, 17], ['pedestal', 9, 33.5], ['pedestal', 31, 33.5]].forEach(([t, dx, y]) => {
      const s = img(t, M.x0 + dx, y); obst(M.x0 + dx, y, 18); this.exposicao.push({ t, x: M.x0 + dx, y, s });
    });
    img('corda', M.x0 + 17, 19.6); img('corda', M.x0 + 23, 19.6);
    this.interativos.push({ tipo: 'exposicao', x: (M.x0 + 17)*T, y: 18.6*T, raio: 60 });
    // outras peças: estátua, fóssil, armaduras, vasos e bancos
    img('estatuaCogumelo', M.x0 + 38, 18); obst(M.x0 + 38, 18, 22);
    img('fossil', M.x0 + 20, 34.6); this.obstaculos.push({ ret: true, x1: (M.x0 + 18.2)*T, x2: (M.x0 + 21.8)*T, y1: 33.2*T, y2: 34.6*T });
    img('corda', M.x0 + 18.6, 36); img('corda', M.x0 + 21.4, 36);
    for (const dx of [26.5, 28]) { img('armaduraExposta', M.x0 + dx, 33.6); obst(M.x0 + dx, 33.6, 10); }
    for (const [dx, y] of [[1.2, M.y0 + 1.6], [M.x1 - M.x0 - .2, M.y0 + 1.6], [1.2, M.y1 - .2], [M.x1 - M.x0 - .2, M.y1 - .2], [14, 21.5], [26, 21.5], [14, 29.5], [26, 29.5]]) { img('vasoPlanta', M.x0 + dx, y); obst(M.x0 + dx, y, 9); }
    for (const dx of [6, 34]) { img('bancoMuseu', M.x0 + dx, 30); this.obstaculos.push({ ret: true, x1: (M.x0 + dx - 1)*T, x2: (M.x0 + dx + 1)*T, y1: 29.5*T, y2: 30*T }); }
  },

  acenderLuzesCogumelo(){ const a = Math.round(this.escuridao()*10)/10; if (a === this._luzCogumelo) return; this._luzCogumelo = a; for (const l of this.luzesCogumelo || []) l.setAlpha(a*.85); },

  // ---------- moradores e missões ----------
  iniciarReinoCogumelos(){
    this.arcoCogumelo = 0; this.missoesCogumelo = Object.fromEntries(ORDEM_COGUMELO.map(k => [k, { estado: 'nenhuma', n: 0 }]));
    this.achadosCogumelo = []; this.projCogumelo = []; this.invasao = null; this.noiteForcada = false;
    this.figCogumelo = null; this.setasInv = null; this.lendariosDados = false; this.musicaForcada = null; this.devAtePortal = false; this.devAteExposicao = false; this.lutaEstrada = false; this.bonecoYone = null; this.fogoVila = null;   // (a cena do Phaser é reaproveitada ao reiniciar)
    Object.assign(LOJAS, { cogumeloArmeiro: LOJAS.vendedor, cogumeloArmadureira: LOJAS.armadureira, cogumeloMascate: LOJAS.mascate, cogumeloQuitandeira: LOJAS.lavradora });
    for (const n of NPCS_COGUMELO) { const o = this.criarNpc(n); o.doReino = true; this.npcs.push(o); }
  },

  ajustarReinoCogumelos(){   // depois de carregar o save
    const m = this.missoesCogumelo || {};
    for (const k of ORDEM_COGUMELO) if (!m[k]) m[k] = { estado: 'nenhuma', n: 0 };
    this.missoesCogumelo = m; this.achadosCogumelo = this.achadosCogumelo || [];
    if (m.achados.estado === 'aceita') this.espalharAchados();
    this.ajustarDourado();
  },

  npcCogumelo(id){ return this.npcs.find(n => n.id === id); },

  conversarCogumelo(npc){
    if (npc.trigemeo) { this.conversarTrigemeos(npc); return; }
    if (npc.id === 'cogumeloRaivoso') { this.conversarRaivoso(npc); return; }   // src/sistemas/cogumeloRaivoso.js
    if (npc.id === 'cogumeloCurandeiro' && this.temFeridoGrave()) { this.conversarCurandeira(npc); return; }   // também trata ferida grave
    const m = this.falasMissaoCogumelo(npc);
    if (m) { this.falar(npc, m.falas, m.aoFim || (npc.loja ? () => this.abrirLoja(npc) : null)); return; }
    if (npc.loja) { this.abrirLoja(npc); return; }
    if (npc.id === 'guardaPuma' || npc.id === 'guardaLobo') { this.falar(npc, npc.falas); return; }
    this.falar(npc, npc.falas || ['Bem-vindos ao Reino dos Cogumelos!']);
  },

  temFeridoGrave(){ return (this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p }]).some(d => d.p.ferida && !d.p.morto); },

  falasMissaoCogumelo(npc){
    if (this.arcoCogumelo < 1) return null;
    const k = ORDEM_COGUMELO.find(id => MISSOES_COGUMELO[id].npc === npc.id && this.missoesCogumelo[id].estado !== 'concluida'); if (!k) return null;
    const M = MISSOES_COGUMELO[k], s = this.missoesCogumelo[k];
    if (s.estado === 'nenhuma') {
      if (this.missoesAtivas() >= LIMITE_MISSOES) return { falas: [this.falaLimiteMissoes()] };   // no máximo 1 missão por vez
      const q = M.objetos ? M.objetos.length : M.qtd*this.multMissao();
      return { falas: M.pedido.map(f => f.replace('{qtd}', q)), aoFim: () => this.aceitarMissaoCogumelo(k) };
    }
    const qtd = qtdMissao(M, s);
    if (s.n >= qtd) return { falas: M.fim, aoFim: () => this.concluirMissaoCogumelo(k) };
    return { falas: [M.lembrete.replace('{falta}', qtd - s.n)] };
  },

  aceitarMissaoCogumelo(k){
    const s = this.missoesCogumelo[k]; s.estado = 'aceita'; s.n = 0;
    if (MISSOES_COGUMELO[k].qtd) s.qtd = MISSOES_COGUMELO[k].qtd*this.multMissao();   // com o grupo, mais cogumelos (encontrar objetos não muda)
    if (k === 'achados') this.espalharAchados();
    this.faixa(`Nova missão: ${MISSOES_COGUMELO[k].titulo}`, 3200); som('missao');
    this.atualizarTextoVila(); this.salvar();
  },

  concluirMissaoCogumelo(k){
    const M = MISSOES_COGUMELO[k], s = this.missoesCogumelo[k];
    s.estado = 'concluida'; this.ganharOuro(M.moedas); this.ganharXp(M.xp); som('missao');
    $('linhaOuro').style.display = ''; this.desenharItens();
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
    const todas = OBRIGATORIAS_COGUMELO.every(id => this.missoesCogumelo[id].estado === 'concluida');
    if (todas && this.arcoCogumelo < 2) this.arcoCogumelo = 2;
    this.faixa(`Missão concluída: ${M.titulo}! +${M.moedas} moedas.` + (todas ? ' Os trigêmeos estão esperando no banco da praça.' : ''), 5000);
    this.atualizarTextoVila(); this.textoMissaoCogumelo(); this.salvar();
  },

  // moradores do reino com missão pronta para entregar (para a seta verde, src/sistemas/vila.js)
  idsMissaoProntaCogumelo(){
    if (!this.missoesCogumelo) return [];
    return ORDEM_COGUMELO.filter(k => { const s = this.missoesCogumelo[k]; return s && s.estado === 'aceita' && s.n >= qtdMissao(MISSOES_COGUMELO[k], s); }).map(k => MISSOES_COGUMELO[k].npc);
  },

  textoMissaoCogumelo(){
    if (!this.arcoCogumelo || this.arcoCogumelo < 1) return;
    $('missao').textContent = this.arcoCogumelo === 1 ? 'Reino dos Cogumelos: ajude os moradores (fale com eles)' : this.arcoCogumelo === 2 ? 'Fale com os trigêmeos no banco da praça'
      : this.arcoCogumelo === 3 ? (this.invasao ? 'Invasão! Derrote o seu invasor' : 'Museu Real: veja a exposição das vitrines do meio') : '';
  },

  // linhas para o texto de missões (canto de baixo) e para o diário
  linhasMissoesCogumelo(){
    const L = [];
    for (const k of ORDEM_COGUMELO) {
      const M = MISSOES_COGUMELO[k], s = (this.missoesCogumelo || {})[k]; if (!s) continue;
      const qtd = qtdMissao(M, s);
      if (s.estado === 'aceita') L.push(s.n >= qtd ? `${M.titulo}: volte e fale com quem pediu` : `${M.titulo} ${s.n}/${qtd}`);
    }
    return L;
  },
  listaMissoesCogumelo(){
    return ORDEM_COGUMELO.filter(k => this.missoesCogumelo[k].estado !== 'nenhuma').map(k => {
      const M = MISSOES_COGUMELO[k], s = this.missoesCogumelo[k], qtd = qtdMissao(M, s), quem = this.npcCogumelo(M.npc);
      return { titulo: M.titulo, quem: quem ? quem.nome : '', estado: s.estado === 'concluida' ? 'concluida' : 'aceita', progresso: `${Math.min(s.n, qtd)}/${qtd}` };
    });
  },

  // ---------- árvores-cogumelo ----------
  baterCogumelo(o){
    if (o.ativo === false) return;
    if (o.dourado) { this.baterDourado(o); return; }   // o cogumelo dourado só quebra com dash cortante (src/sistemas/cogumeloRaivoso.js)
    o.golpes++; this.tweens.add({ targets: o.spr, angle: { from: o.x > this.p.x ? 5 : -5, to: 0 }, duration: 260 });
    this.particulas.setParticleTint(COR_COGU[o.cogu][0]); this.particulas.explode(5, o.x, o.y - 40);
    if (o.golpes >= 2) this.colherCogumelo(o);
  },

  colherCogumelo(o){
    if (o.ativo === false) return;
    o.ativo = false; o.golpes = 0;
    this.tweens.add({ targets: o.spr, scaleY: .2, scaleX: 1.3, alpha: 0, duration: 300 });
    const [tint, nomeCor, corTxt] = COR_COGU[o.cogu];
    this.particulas.setParticleTint(tint); this.particulas.explode(16, o.x, o.y - 30); som('plop');
    const k = 'cogumelos' + o.cogu, M = MISSOES_COGUMELO[k], s = this.missoesCogumelo[k], qtd = qtdMissao(M, s);
    if (s.estado === 'aceita' && s.n < qtd) {   // só colhe até o que a missão pede
      s.n++; this.texto(o.x, o.y - 70, `+1 cogumelo ${nomeCor} (${s.n}/${qtd})`, corTxt); som('moeda');
      if (s.n >= qtd) this.faixa(`${M.titulo}: pronto! Leve para ${this.npcCogumelo(M.npc).nome}.`, 3500);
      this.atualizarTextoVila();
    } else this.texto(o.x, o.y - 70, s.estado === 'aceita' ? 'Já tem cogumelos suficientes' : 'Ninguém pediu esses cogumelos', '#c9d4d8');
    o.tVolta = this.time.delayedCall(o.cogu === 'Y' ? 20000 : 30000, () => this.renascerCogumelo(o));   // nasce de novo (os amarelos mais rápido)
  },

  renascerCogumelo(o){
    if (o.ativo !== false || o.dourado) return;
    o.ativo = true; o.golpes = 0; if (o.tVolta) { o.tVolta.remove(false); o.tVolta = null; }
    o.spr.setVisible(true).setAlpha(0).setScale(1).setAngle(0); this.tweens.add({ targets: o.spr, alpha: 1, duration: 600 });
  },
  // depois de dormir: todas as árvores-cogumelo colhidas voltam (e o dourado, se ninguém estiver com ele)
  repovoarCogumelos(){
    for (const o of this.arvoresCogu || []) if (o.ativo === false && !o.dourado) this.renascerCogumelo(o);
    if (this.ajustarDourado) this.ajustarDourado();
  },

  // ---------- achados e perdidos ----------
  espalharAchados(){
    for (const id of MISSOES_COGUMELO.achados.objetos) {
      if (this.achadosCogumelo.includes(id) || (this.interativos || []).some(i => i.tipo === 'achado' && i.id === id)) continue;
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
    this.achadosCogumelo.push(it.id); const s = this.missoesCogumelo.achados; s.n = this.achadosCogumelo.length;
    this.faixa(`Você achou: ${ITENS[it.id].nome}! (${s.n}/3)` + (s.n >= 3 ? ' Leve tudo para o Cogumelo Carteiro.' : ''), 3500); som('achar');
    this.atualizarTextoVila();
  },

  // ---------- trigêmeos ----------
  conversarTrigemeos(npc){
    if (this.arcoCogumelo === 2) { this.cenaCaminhoMuseu(); return; }
    const falas = this.arcoCogumelo >= 4 ? ['Vocês sobreviveram! A gente nem acredita. ...O que aconteceu com a vila de vocês?']
      : ['Primeiro ajudem o pessoal da cidade! Depois a gente vai junto até o museu.', 'O Carteiro, a Quitandeira e o Curandeiro precisam de uma mão. Com o rei sumido, todo mundo anda meio perdido.'];
    this.falar(npc, falas);
  },

  // ---------- o convite do Robson ----------
  podeViajarCogumelo(){ return this.grupoSegue && !(this.arcoCogumelo > 0) && this.missoesDepoisFeitas && this.missoesDepoisFeitas() >= 4; },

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
      if (d.arco) d.arco.clear(); if (d.gTec) d.gTec.clear();   // (as barrinhas de vida dos aliados não ficam para trás)
    });
  },

  irParaArea(area, x, y){
    this.area = area; this.ajustarCamera(); this.rastroLider = []; this.desenharNoite();
    this.posicionarGrupo(x, y); this.cameras.main.centerOn(x, y);
    if (area === 'museu') this.perderDourado();
    if (area === 'reino' && this.ajustarDourado) this.ajustarDourado();   // o dourado volta ao bosque se tiver se perdido
  },

  // Do museu não dá para voltar ao Reino dos Cogumelos: o cogumelo dourado (que leva à luta secreta) se perde ao entrar.
  perderDourado(){
    let perdeu = false;
    const tirar = () => { if (this.temItem('cogumeloDourado')) { this.tirarDeTudo('cogumeloDourado'); perdeu = true; } };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, tirar)); else tirar();
    this.desenharItens(); if (this.desenharItensJ2) this.desenharItensJ2();
    if (perdeu) this.faixa('O cogumelo dourado se desfez em pó dourado... ele não aguenta ficar longe do bosque amarelo.', 5000);
  },

  figurante(id, x, y){ const s = new HeroiSprite(this, id, x, y, 0xffffff); s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); s.c.setDepth(y); return s; },

  cenaConviteCogumelo(){
    this.rodarCena(async c => {
      await c.fala('Robson', 'Ei, garotos! Vi que o Lucas ganhou ingressos para a exposição do museu do Reino dos Cogumelos. Tão querendo ir?');
      await c.fala(NOME('gatovei'), 'Museu? Lá deve ter lanchonete, né?');
      await c.fala(NOME('kaiser'), 'O Reino dos Cogumelos fica longe. Como a gente chegaria lá? A pé leva dias.');
      await c.fala(NOME('xeno'), 'E com aqueles lobos alfa na estrada... a pé é arriscado.');
      await c.fala('Robson', 'Relaxem! Eu tenho uma carroça velha atrás da minha casa. Podem pegar ela.');
      await c.fala(NOME('lucas'), 'Deixa que eu piloto! Eu sou muito bom nisso.');
      await c.fala('Robson', 'Juízo, hein? E tragam a carroça inteira de volta.');
      await this.viagemCarroca(c);
    });
  },

  // ---------- a viagem de carroça ----------
  // A viagem é uma cutscene: a carroça fica parada no meio da tela e a paisagem passa para a esquerda, em loop.
  // Só a luta contra os lobos alfa é jogada (em cima do mesmo cenário, que para de andar).
  montarPaisagem(cx, cy){
    const W = 2400, H = 1500, L = { objs: [], arvores: [], vel: 0, cx, cy };
    L.grama = this.add.tileSprite(cx, cy, W, H, 'chao', 2).setDepth(-90000);
    L.grama2 = this.add.tileSprite(cx, cy - 330, W, 140, 'chao', 3).setDepth(-89999).setAlpha(.9);
    L.grama3 = this.add.tileSprite(cx, cy + 360, W, 180, 'chao', 3).setDepth(-89999).setAlpha(.9);
    L.estrada = this.add.tileSprite(cx, cy + 6, W, 3*T, 'chao', 7).setDepth(-89998);
    L.borda = this.add.graphics().setDepth(-89997);
    L.borda.fillStyle(0x7a9a4a, 1).fillRect(cx - W/2, cy + 6 - 1.5*T - 2, W, 3).fillRect(cx - W/2, cy + 6 + 1.5*T - 1, W, 3);
    for (let i = 0; i < 26; i++) {   // árvores dos dois lados (em loop)
      const cima = i % 2 === 0, x = cx - 1100 + (i/26)*2200 + Math.random()*60, y = cy + (cima ? -150 - Math.random()*260 : 160 + Math.random()*260);
      L.arvores.push(this.add.image(x, y, 'arvore').setOrigin(.5, .95).setDepth(y));
    }
    L.objs.push(L.grama, L.grama2, L.grama3, L.estrada, L.borda);
    L.ev = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      const d = L.vel*.016;
      for (const t of [L.grama, L.grama2, L.grama3, L.estrada]) t.tilePositionX += d;
      for (const a of L.arvores) { a.x -= d; if (a.x < cx - 1150) a.x += 2300; }
    } });
    return L;
  },
  tirarPaisagem(L){ L.ev.remove(); L.objs.forEach(o => o.destroy()); L.arvores.forEach(a => a.destroy()); },

  async viagemCarroca(c){
    const cam = this.cameras.main, CX = (ESTRADA.x0 + 28)*T, CY = ESTRADA.y*T + 16;
    this.arcoCogumelo = 0.5;
    cam.fadeOut(700, 0, 0, 0); await c.espera(800);
    this.irParaArea('estrada', CX, CY + 120); this.esconderGrupo(true); this.hora = .55;
    const L = this.montarPaisagem(CX, CY);
    const car = this.add.image(CX, CY + 20, 'carroca').setOrigin(.5, .9).setDepth(CY + 20);
    const cavalo = this.add.sprite(CX + 112, CY + 16, 'cavalo').setOrigin(.5, .9).setScale(1.3).setDepth(CY + 21).play('cavalo_anda');   // o cavalo que puxa a carroça
    som('relincho');
    const piloto = this.figurante('lucas', CX + 50, CY - 12); piloto.c.setDepth(CY + 21);
    const sacode = this.tweens.add({ targets: [car], y: CY + 18, duration: 180, yoyo: true, repeat: -1 });   // a carroça chacoalha
    // cavalo trotando no ritmo da paisagem (e o barulho dos cascos)
    const galope = this.time.addEvent({ delay: 380, loop: true, callback: () => { if (L.vel > 60) som('galope'); } });
    const cavalos = [cavalo];
    const trote = this.time.addEvent({ delay: 50, loop: true, callback: () => { for (const cv of cavalos) if (cv.active && !cv.solto) { if (L.vel < 8) cv.anims.pause(); else { cv.anims.resume(); cv.anims.timeScale = Math.max(.3, L.vel/260); } } } });
    const segue = this.time.addEvent({ delay: 16, loop: true, callback: () => { piloto.c.setPosition(car.x + 50, car.y - 32); if (!cavalo.solto) cavalo.setPosition(car.x + 112, car.y - 4); } });
    cam.stopFollow(); cam.centerOn(CX, CY); cam.fadeIn(700, 0, 0, 0);
    const acelera = (v, ms = 800) => new Promise(ok => this.tweens.add({ targets: L, vel: v, duration: ms, onComplete: ok }));
    await acelera(260);
    // a cantoria (letra original)
    await c.fala(NOME('lucas'), 'Segurem firme! Próxima parada: Reino dos Cogumelos!');
    await c.fala(NOME('gatovei'), '♪ Pela estrada de terra, a carroça vai... ♪');
    await c.fala(NOME('lucas'), '♪ Com o Lucas no comando, ninguém cai! ♪');
    await c.fala(NOME('kaiser'), '♪ Cinco heróis sem memória e sem mapa... ♪');
    await c.fala(NOME('yone'), '♪ ...e um museu no fim dessa etapa. ♪');
    await c.fala(NOME('xeno'), '♪ Se um lobo aparecer, ninguém se espanta... ♪');
    await c.fala(NOME('gatovei'), '♪ ...porque o Gatovei já levou a janta! ♪');
    // anoitece: um terço do caminho
    await c.espera(1500);
    this.noiteForcada = true; this.desenharNoite();
    this.faixa('Um terço do caminho. Já é noite...', 2500);
    await c.espera(1800);
    for (let i = 0; i < 3; i++) { this.particulas.setParticleTint(0x3a7a3a); this.particulas.explode(10, CX + 120 + i*40, CY - 150); som('passo'); await c.espera(380); }
    await acelera(0, 900);
    await c.fala(NOME('xeno'), 'Ouviram isso? Tem alguma coisa no mato.');
    // todos põem a cabeça para fora da janela da carroça
    const cabecas = ['kaiser', 'gatovei', 'xeno'].map((id, i) => { const s = this.figurante(id, CX - 24 + i*16, CY - 8); s.c.setDepth(CY + 19).setScale(.8); return s; });
    await c.espera(900);
    // os trigêmeos pulam do mato e caem em cima da carroça
    const cogumelos = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map((id, i) => this.figurante(id, CX + 160 + i*30, CY - 190));
    cogumelos.forEach((s, i) => { s.c.setDepth(CY + 60); this.tweens.add({ targets: s.c, x: CX - 34 + i*34, y: CY - 46, duration: 380, delay: i*60, ease: 'Quad.easeIn' }); });
    som('pulo');
    await c.espera(560);
    cam.shake(400, .02); cam.flash(150, 255, 255, 255); som('rugido'); som('impacto');
    cogumelos.forEach(s => { s.c.setScale(1.5*s.esc); this.tweens.add({ targets: s.c, scale: s.esc, duration: 300 }); });
    await c.fala('Cogumelo 1', 'BUUU!');
    // o Yone, que estava do lado de fora, acha que é um bicho e parte para cima do Cogumelo 1
    await c.fala(NOME('yone'), '...Bicho.');
    const t1 = cogumelos[0], yoneFora = this.figurante('yone', car.x - 40, car.y - 10); yoneFora.c.setDepth(CY + 70);   // o Yone pula de dentro da carroça
    som('pulo'); await new Promise(ok => this.tweens.add({ targets: yoneFora.c, x: car.x - 80, y: car.y + 30, duration: 260, ease: 'Quad.easeOut', onComplete: ok }));
    yoneFora.atualizar(0, { anda: true, vel: 200, ang: Math.atan2(t1.c.y - yoneFora.c.y, t1.c.x - yoneFora.c.x), golpe: -1 });
    await new Promise(ok => this.tweens.add({ targets: yoneFora.c, x: t1.c.x - 18, y: t1.c.y + 10, duration: 260, ease: 'Quad.easeIn', onComplete: ok }));
    yoneFora.atualizar(0, { anda: false, ang: 0, golpe: .5 }); som('golpe');
    this.tweens.add({ targets: t1.c, x: t1.c.x + 30, duration: 120, yoyo: true, hold: 160 });   // o Cogumelo 1 desvia...
    this.texto(t1.c.x, t1.c.y - 50, 'Desviou!', '#c9d4d8');
    await c.espera(300);
    som('impacto'); this.cameras.main.shake(400, .02); this.cameras.main.flash(120, 255, 255, 255);   // ...e revida com um golpe só
    this.texto(yoneFora.c.x, yoneFora.c.y - 60, 'POW!', '#ff8f8f');
    await new Promise(ok => this.tweens.add({ targets: yoneFora.c, x: yoneFora.c.x - 70, y: CY + 70, angle: -90, duration: 420, ease: 'Quad.easeOut', onComplete: ok }));
    this.particulas.setParticleTint(0xb8a890); this.particulas.explode(14, yoneFora.c.x, yoneFora.c.y);
    await c.fala(NOME('gatovei'), 'O Homem Cogumelo derrubou o YONE?! Com um golpe só?!');
    await c.fala('Cogumelo 1', 'Opa! Você veio para cima de mim e eu revidei sem pensar...');
    await c.fala('Cogumelo 1', 'Desculpa. Nós, o povo cogumelo, não sabemos controlar muito a nossa força.');
    await c.fala(NOME('yone'), '...(do chão) ...Achei que era um bicho.');
    await c.fala(NOME('kaiser'), 'É só um mal-entendido. Ninguém aqui é bicho... eu acho.');
    await c.fala(NOME('gatovei'), 'AAAAAH! ...Mas que susto, hein? Vocês nos assustaram!');
    this.tweens.add({ targets: yoneFora.c, angle: 0, x: car.x - 40, y: car.y - 10, alpha: 0, duration: 700, onComplete: () => yoneFora.destruir() });   // o Yone levanta e volta para dentro da carroça
    som('pulo');
    await c.fala('Cogumelo 2', 'Hehehe, desculpa! A gente achou que eram ladrões de estrada.');
    await c.fala(NOME('lucas'), 'E quem são vocês?');
    await c.fala('Cogumelo 1', 'Eu sou o Cogumelo 1.');
    await c.fala('Cogumelo 2', 'Cogumelo 2.');
    await c.fala('Cogumelo 3', 'E eu sou o Cogumelo 3. Somos trigêmeos!');
    await c.fala(NOME('kaiser'), '...Cogumelo 1, 2 e 3? Os pais de vocês não estavam muito criativos naquele dia.');
    await c.fala('Cogumelo 3', 'A gente está voltando para o nosso reino. Vamos juntos? A estrada é perigosa de noite.');
    cabecas.forEach(s => s.destruir());
    // a carroça dos Cogumelos chega por trás e emparelha com a nossa
    const car2 = this.add.image(CX - 700, CY + 120, 'carrocaCogumelo').setOrigin(.5, .9).setDepth(CY + 120);
    // (a carroça chega sem ninguém no banco: o cavalo conhece o caminho. O Cogumelo 1 sobe e assume as rédeas)
    let piloto2 = null;
    const cavalo2 = this.add.sprite(car2.x + 112, car2.y - 4, 'cavalo').setOrigin(.5, .9).setScale(1.3).setDepth(CY + 122).play('cavalo_anda'); cavalos.push(cavalo2);
    const segue2 = this.time.addEvent({ delay: 16, loop: true, callback: () => { if (piloto2) piloto2.c.setPosition(car2.x + 50, car2.y - 32); if (!cavalo2.solto) cavalo2.setPosition(car2.x + 112, car2.y - 4); } });
    await new Promise(ok => this.tweens.add({ targets: car2, x: CX, duration: 1600, ease: 'Sine.easeOut', onComplete: ok }));
    cogumelos.forEach((s, i) => {
      if (i === 0) { this.tweens.add({ targets: s.c, x: car2.x + 50, y: car2.y - 32, duration: 350, onComplete: () => { piloto2 = s; s.c.setDepth(CY + 121); s.atualizar(0, { anda: false, ang: 0, golpe: -1, agachado: true }); } }); return; }
      this.tweens.add({ targets: s.c, x: CX - 30 + i*26, y: CY + 80, duration: 350, delay: i*80, onComplete: () => s.c.setVisible(false) });
    });
    await c.espera(600);
    await acelera(260);
    this.faixa('Seguindo viagem, lado a lado...', 2500);
    await c.espera(3500);
    // dois terços do caminho: uivos... e os lobos alfa aparecem correndo atrás das carroças
    this.faixa('Dois terços do caminho...', 2000);
    await c.espera(1500);
    som('uivo'); await c.espera(1200); som('uivo');
    const lobos = [];
    for (let i = 0; i < 12; i++) {   // 12 lobos alfa, em três fileiras
      const fila = Math.floor(i/4), y = CY - 120 + (i % 4)*80 + (fila % 2)*20 - (fila === 2)*10, s = this.add.sprite(CX - 900 - i*60, y, 'loboAlfa', 0).setOrigin(.5, .88).setDepth(y).play('loboAlfa_anda');
      lobos.push(s); this.tweens.add({ targets: s, x: CX - 380 + (i % 4)*60 - fila*150, duration: 1800 + i*110, ease: 'Sine.easeOut', onComplete: () => s.play('loboAlfa_parado') });
    }
    await c.espera(1600);
    await c.fala(NOME('yone'), '...Lobos.');
    await c.fala(NOME('xeno'), 'Muitos. E são alfas!');
    // um lobo pula na carroça do grupo: ela quebra
    const pulo = lobos[0]; this.tweens.add({ targets: pulo, x: car.x - 20, y: car.y - 20, duration: 400, ease: 'Quad.easeIn' });
    await c.espera(420);
    sacode.stop(); segue.remove(); piloto.c.setVisible(false); acelera(0, 400);
    cavalo.solto = true; som('relincho'); cavalo.anims.resume(); cavalo.anims.timeScale = 2;
    this.tweens.add({ targets: cavalo, x: cavalo.x + 1200, duration: 2200, ease: 'Quad.easeIn', onComplete: () => cavalo.destroy() });   // o cavalo se assusta e foge
    som('impacto'); som('explosao'); cam.shake(500, .02);
    car.setTexture('carrocaQuebrada'); this.particulas.setParticleTint(0x8a5a2b); this.particulas.explode(30, car.x, car.y - 30);
    await c.fala(NOME('lucas'), 'Eles quebraram a carroça! TODO MUNDO PRA FORA!');
    await this.lutaLobosEstrada(c, car, lobos);
    // todos para a carroça dos Cogumelos
    await c.fala('Cogumelo 2', 'A carroça de vocês já era... Subam na nossa! Cabe todo mundo, se ninguém respirar muito.');
    this.esconderGrupo(true);
    cam.stopFollow(); cam.pan(car2.x, CY, 600);
    car.destroy();
    await acelera(260);
    await c.espera(2500);
    // quase chegando: o Xeno assume a carroça e tomba
    await c.fala('Cogumelo 1', '(bocejo) Alguém assume aqui? Eu tô morrendo de sono...');
    await c.fala(NOME('xeno'), 'Pode deixar. Conduzir uma carroça é só física básica: força, atrito e direção.');
    await c.fala('Cogumelo 1', 'Valeu... (o Cogumelo 1 vai deitar lá atrás)');
    segue2.remove(); if (piloto2) piloto2.c.setVisible(false);
    const segue3 = this.time.addEvent({ delay: 16, loop: true, callback: () => { if (!cavalo2.solto) cavalo2.setPosition(car2.x + 112, car2.y - 4); } });
    const pilotoX = this.figurante('xeno', car2.x + 50, car2.y - 32); pilotoX.c.setDepth(car2.y + 1);
    await c.espera(2000);
    // tomba!
    acelera(0, 300);
    som('impacto'); som('explosao'); cam.shake(900, .025);
    this.tweens.add({ targets: car2, angle: 80, y: car2.y + 10, duration: 400, ease: 'Quad.easeIn' });
    segue3.remove(); cavalo2.solto = true; som('relincho'); cavalo2.anims.timeScale = 2;
    this.tweens.add({ targets: cavalo2, x: cavalo2.x + 1200, duration: 2400, ease: 'Quad.easeIn', onComplete: () => cavalo2.destroy() });   // o cavalo se solta e some na estrada
    const roda = this.add.circle(car2.x + 40, car2.y - 6, 10, 0x6a4424).setStrokeStyle(3, 0x3a2414).setDepth(90005);
    this.tweens.add({ targets: roda, x: roda.x + 220, y: roda.y + 40, angle: 720, duration: 1100, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: pilotoX.c, x: car2.x + 90, y: car2.y + 30, angle: 90, duration: 500 });
    await c.espera(1200);
    const x = this.quemE('xeno'); if (x) { x.p.ferida = true; x.p.vida = Math.min(x.p.vida, Math.ceil(x.h.vida*.3)); }
    await c.fala(NOME('xeno'), 'AAAI! Minha perna! Acho que quebrou...');
    await c.fala(NOME('kaiser'), 'O cara mais inteligente do grupo... e não sabe conduzir uma carroça.');
    await c.fala(NOME('xeno'), 'Montarias e eu... nunca nos demos bem. Disso eu lembro.');
    this.faixa(`${NOME('xeno')} sofreu uma ferida grave! A roda da carroça também quebrou.`, 4000);
    // os trigêmeos saem da carroça tombada (a câmera desce um pouco para a cena ficar acima da caixa de fala)
    cam.stopFollow(); cam.pan(car2.x - 70, car2.y + 55, 700, 'Sine.easeInOut');
    cogumelos.forEach((s, i) => { s.c.setVisible(true).setAlpha(1).setAngle(0).setScale(1).setPosition(car2.x - 20 + i*30, car2.y + 20).setDepth(car2.y + 60 + i); s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); });
    cogumelos.forEach((s, i) => this.tweens.add({ targets: s.c, x: car2.x - 40 + i*34, y: car2.y + 56, duration: 380, delay: i*90, ease: 'Quad.easeOut' }));
    som('pulo'); await c.espera(600);
    await c.fala('Cogumelo 1', 'A roda quebrou... Não podemos ir andando com esses lobos no caminho.');
    await c.fala('Cogumelo 1', 'Eu não queria ter que usar isso... mas, dadas as circunstâncias...');
    // o Cogumelo 1 tira a pedra de teleporte do bolso: ela aparece na mão dele, brilhando
    const tPedra = cogumelos[0], pedra = ITENS.pedraTeleporte;
    await new Promise(ok => this.tweens.add({ targets: tPedra.c, y: tPedra.c.y + 22, duration: 300, onComplete: ok }));   // dá um passo à frente
    tPedra.c.setDepth(tPedra.c.y + 1); tPedra.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, arma: pedra, armaBrilho: true });
    this.particulas.setParticleTint(0x9be7ff); this.particulas.explode(12, tPedra.c.x + 8, tPedra.c.y - 20); som('portal');
    await c.fala('Cogumelo 1', '(O Cogumelo 1 tira do bolso uma pedra de teleporte, igualzinha à do Xeno.)');
    await c.fala(NOME('xeno'), 'Ei... essa pedra é igual à minha!');
    await c.fala('Cogumelo 3', 'Essa pedra vai abrir um portal. Todo mundo entra junto, ok?');
    const portal = this.add.image(car2.x - 150, car2.y + 40, 'portal').setOrigin(.5, .9).setScale(0).setDepth(car2.y + 40);
    this.tweens.add({ targets: portal, scale: 1.3, duration: 700, ease: 'Back.easeOut' }); som('portal');
    await c.espera(900);
    tPedra.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, arma: null });
    // todo mundo sai da carroça tombada e entra no portal (o Yone leva o Xeno nos braços)
    const andar = (s, x, y, ms) => new Promise(ok => {
      const ang = Math.atan2(y - s.c.y, x - s.c.x), ev = this.time.addEvent({ delay: 16, loop: true, callback: () => { s.atualizar(.016, { anda: true, vel: 120, ang, golpe: -1 }); s.c.setDepth(s.c.y); } });
      this.tweens.add({ targets: s.c, x, y, duration: ms, onComplete: () => { ev.remove(); s.atualizar(0, { anda: false, ang, golpe: -1 }); ok(); } });
    });
    const entrar = s => new Promise(ok => { som('pulo'); this.tweens.add({ targets: s.c, scale: 0, alpha: 0, angle: (s.c.angle || 0) + 180, y: portal.y - 20, duration: 450, ease: 'Quad.easeIn', onComplete: () => { s.c.setVisible(false); ok(); } }); });
    const herois = ['lucas', 'gatovei', 'kaiser', 'yone'].map((id, i) => { const s = this.figurante(id, car2.x - 10 + i*12, car2.y + 10); s.c.setAlpha(0); return s; });
    for (const [i, s] of herois.entries()) {   // um de cada vez pulam da carroça
      som('pulo'); this.tweens.add({ targets: s.c, alpha: 1, x: car2.x - 60 + i*30, y: car2.y + 70 + (i % 2)*16, duration: 300, ease: 'Quad.easeOut' });
      await c.espera(250);
    }
    await c.espera(300);
    const yone = herois[3];
    await andar(yone, pilotoX.c.x - 18, pilotoX.c.y + 4, 600);   // o Yone vai buscar o Xeno caído
    pilotoX.c.setAngle(90).setDepth(yone.c.y + 1);
    this.tweens.add({ targets: pilotoX.c, x: yone.c.x + 4, y: yone.c.y - 22, duration: 300, ease: 'Quad.easeOut' });   // e pega ele no colo
    await c.espera(350);
    await c.fala(NOME('yone'), '...Segura.');
    await c.fala(NOME('xeno'), 'Ai, ai... devagar com a perna!');
    const noColo = this.time.addEvent({ delay: 16, loop: true, callback: () => { pilotoX.c.setPosition(yone.c.x + 4, yone.c.y - 22).setDepth(yone.c.y + 1); } });
    const filaPortal = [...herois.slice(0, 3), ...cogumelos.slice(1), tPedra];
    const destino = (k) => [portal.x - 20 + (k % 3)*20, portal.y + 14];
    for (const [k, s] of filaPortal.entries()) { andar(s, ...destino(k), 900 + k*130).then(() => entrar(s)); await c.espera(260); }
    await andar(yone, portal.x + 6, portal.y + 14, 1300);
    noColo.remove();
    entrar(yone); await new Promise(ok => this.tweens.add({ targets: pilotoX.c, scale: 0, alpha: 0, y: portal.y - 20, duration: 450, ease: 'Quad.easeIn', onComplete: ok }));
    await c.espera(500);
    this.tweens.add({ targets: portal, scale: 0, duration: 500, ease: 'Back.easeIn' }); som('portal');
    await c.espera(500);
    herois.forEach(s => s.destruir());
    cam.fadeOut(900, 255, 255, 255); await c.espera(1000);
    [car2, portal, roda].forEach(o => o.destroy()); pilotoX.destruir(); cogumelos.forEach(s => s.destruir()); this.tirarPaisagem(L); galope.remove(); trote.remove();
    if (this.devAtePortal) { this.fimTesteDev(); return; }   // modo desenvolvedor: a viagem termina no portal
    this.noiteForcada = false; this.hora = .3; this.desenharNoite();
    await this.chegadaReinoCogumelos(c);
  },

  // Um aliado pula da carroça para a luta (quieto = sem alarde, só aparece do lado).
  sairDaCarroca(i, car, quieto){
    const d = this.dadosJogador(i), x = car.x - 20 + (Math.random() - .5)*60, y = car.y + 40;
    d.p.x = d.p.ux = x; d.p.y = d.p.uy = y; d.p.kx = d.p.ky = 0;
    d.boneco.c.setPosition(x, y).setDepth(y).setVisible(true);
    this.jogadores[i].ausente = false;
    if (quieto) return;
    som('pulo'); this.particulas.setParticleTint(0xc8b48a); this.particulas.explode(10, x, y);
    this.texto(x, y - 60, NOME(d.heroiId) + ' pulou da carroça!', '#ffe9a8');
  },

  // Os lobos alfa atacam: luta de verdade em cima do cenário parado (ninguém morre nessa luta).
  async lutaLobosEstrada(c, car, sprites){
    this.esconderGrupo(false); this.posicionarGrupo(car.x - 30, car.y + 70, 60);
    this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
    const lobos = sprites.map(s => { const e = this.adicionarInimigo('loboAlfa', 'estrada', s.x, s.y); e.semRespawn = true; e.hostil = this.agora; s.destroy(); return e; });
    this.semMorte = true; this.lutaEstrada = true; this.estado = 'jogando';
    this.faixa('Os lobos alfa atacaram! Derrote todos eles.', 3000);
    // o grupo sai da carroça um de cada vez: primeiro quem está jogando, depois os aliados do computador
    const fila = this.jogadores ? this.jogadores.map((j, i) => i).filter(i => this.jogadores[i].bot && !this.jogadores[i].ausente) : [];
    for (const i of fila) { const d = this.dadosJogador(i); this.jogadores[i].ausente = true; d.boneco.c.setVisible(false); if (d.arco) d.arco.clear(); if (d.gTec) d.gTec.clear(); }
    let proxSaida = 4;
    while (lobos.some(e => e.s.visible && e.vida > 0)) {
      await c.espera(300); lobos.forEach(e => { e.hostil = this.agora; });
      if (fila.length && (proxSaida -= .3) <= 0) { this.sairDaCarroca(fila.shift(), car); proxSaida = 4.5; }
    }
    while (fila.length) this.sairDaCarroca(fila.shift(), car, true);   // quem sobrou desce depois da luta
    this.semMorte = false; this.lutaEstrada = false; this.estado = 'cena';
    await c.espera(600);
    await c.fala(NOME('kaiser'), 'Ufa... ganhamos. Mas a carroça do Robson...');
    await c.fala(NOME('lucas'), 'O Robson vai me matar.');
  },

  async chegadaReinoCogumelos(c){
    const cam = this.cameras.main, A = REINO.chegada;
    this.irParaArea('reino', A.x*T, A.y*T); this.esconderGrupo(false);
    cam.stopFollow(); cam.startFollow(this.boneco.c, true, .12, .12);
    const cogumelos = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map(id => this.npcCogumelo(id));
    cogumelos.forEach((n, i) => { n.sentado = false; n.x = (A.x + 2 + i)*T; n.y = (A.y - 1.5)*T; n.b.c.setPosition(n.x, n.y); });
    cam.fadeIn(900, 255, 255, 255); await c.espera(900);
    await c.fala(NOME('gatovei'), 'Noooossssaaaa! Nunca vi tantos cogumelos na minha vida... que são poucos dias, mas mesmo assim!');
    await c.fala(NOME('kaiser'), 'As casas são cogumelos. Os postes são cogumelos. Até as árvores...');
    await c.fala(NOME('lucas'), 'Mas... por que todo mundo aqui tá com essa cara de enterro?');
    await c.fala('Cogumelo 2', '...O nosso rei. O Rei dos Cogumelos desapareceu faz poucos dias.');
    await c.fala('Cogumelo 3', 'Ninguém sabe se ele foi embora sozinho ou se alguém levou ele. O reino inteiro está procurando.');
    await c.fala('Cogumelo 1', 'Por isso tá todo mundo triste. Mas a gente não desiste! ...Primeiro, vamos levar o Xeno ao curandeiro.');
    cam.fadeOut(500, 0, 0, 0); await c.espera(600);
    const C = REINO.curandeiro;
    this.posicionarGrupo(C.x*T, (C.y + 2.6)*T);
    cogumelos.forEach((n, i) => { n.sentado = false; n.x = (C.x - 2 + i*2)*T; n.y = (C.y + 4.2)*T; n.b.c.setPosition(n.x, n.y); });
    cam.centerOn(C.x*T, (C.y + 2)*T); cam.fadeIn(500, 0, 0, 0); await c.espera(500);
    await c.fala('Cogumelo Curandeiro', 'Hm. Perna quebrada. Deixa eu ver isso...');
    await c.fala('Cogumelo Curandeiro', '(Ele imobiliza a perna do Xeno, passa um unguento de cogumelo azul e enfaixa tudo.)');
    const x = this.quemE('xeno'); if (x) { x.p.ferida = false; x.p.testouFerida = false; x.p.vida = x.h.vida; }
    this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(24, this.p.x, this.p.y - 20); som('cura');
    await c.fala('Cogumelo Curandeiro', 'Pronto, novo em folha. Agora...');
    cam.shake(300, .02); cam.flash(120, 255, 255, 255); som('tapa');
    if (x) this.texto(x.p.x, x.p.y - 70, 'PÁ!', '#ffffff');
    await c.fala('Cogumelo Curandeiro', '...ISSO é por ter quebrado a carroça dos meninos!');
    await c.fala(NOME('xeno'), 'Ai! Mas eu sou o paciente!');
    await c.fala('Cogumelo 3', 'Hehe. Bom, agora que todo mundo está inteiro: se aventurem! A cidade é grande.');
    await c.fala('Cogumelo 3', 'Quando terminarem, encontrem a gente no banco da praça. Aí vamos juntos ao museu.');
    // os trigêmeos vão para o banco
    ['cogumelo1', 'cogumelo2', 'cogumelo3'].forEach((id, i) => { const n = this.npcCogumelo(id); n.x = 284.4*T + (i - 1)*30; n.y = 30.7*T + 2; n.cx = n.x; n.cy = n.y; n.sentado = true; n.b.c.setPosition(n.x, n.y); });
    this.arcoCogumelo = 1; this.salvar('reino'); this.textoMissaoCogumelo();
    this.faixa('Reino dos Cogumelos! Ajude os moradores: a Quitandeira, o Curandeiro e o Carteiro precisam de você.', 6000);
  },

  // ---------- trigêmeos -> museu ----------
  cenaCaminhoMuseu(){
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      await c.fala('Cogumelo 1', 'Terminaram tudo? Então bora pro museu! A gente vai junto.');
      cam.fadeOut(500, 0, 0, 0); await c.espera(600);
      const gx = (REINO.muro - 7)*T, gy = 25*T + 16;
      this.posicionarGrupo(gx - 40, gy); cam.centerOn(gx, gy);
      ['cogumelo1', 'cogumelo2', 'cogumelo3'].forEach((id, i) => { const n = this.npcCogumelo(id); n.sentado = false; n.x = gx - 120 + i*30; n.y = gy - 40; n.b.c.setPosition(n.x, n.y); });
      cam.fadeIn(500, 0, 0, 0); await c.espera(500);
      await c.fala('Cogumelo 2', 'Só tem um probleminha... vocês só têm dois ingressos.');
      await c.fala('Cogumelo 3', 'E somos oito. Alguns de nós vão ter que entrar escondido.');
      await c.fala(NOME('kaiser'), 'Entrar escondido num museu real? Que ideia brilhante.');
      await c.fala(NOME('gatovei'), 'Eu topo!');
      await this.cenaGuardas(c);
    });
  },

  async cenaGuardas(c){
    const cam = this.cameras.main, puma = this.npcCogumelo('guardaPuma'), lobo = this.npcCogumelo('guardaLobo');
    await c.andarHeroi(puma.x - 70, (puma.y + lobo.y)/2, 100);
    await c.fala('Guarda Lobo', 'Alto lá! Vocês têm ingressos?');
    const lucas = this.quemE('lucas');
    if (lucas && lucas.idx !== undefined && this.jogadores && !this.jogadores[lucas.idx].bot) this.comJogador(lucas.idx, () => this.tirarDeTudo('ingressos'));
    else if (!this.jogadores && this.heroiId === 'lucas') this.tirarDeTudo('ingressos');
    await c.fala(NOME('lucas'), '(O Lucas entrega os dois ingressos.)');
    await c.fala('Guarda Puma', 'Dois ingressos... e vocês são oito. Isso não vai dar.');
    // uma idosa com um machado de guerra passa na frente
    const idosa = this.figurante('cogumeloIdosa', puma.x - 240, puma.y + 60);
    const mach = this.add.image(idosa.c.x + 12, idosa.c.y - 20, 'machadoGuerra').setDepth(90003);
    await new Promise(ok => this.tweens.add({ targets: [idosa.c, mach], x: '+=120', duration: 1500, onUpdate: () => idosa.atualizar(.016, { anda: true, vel: 60, ang: 0, golpe: -1 }), onComplete: ok }));
    const yone = this.quemE('yone');
    if (yone) {
      await new Promise(ok => this.tweens.add({ targets: yone.boneco.c, x: idosa.c.x - 22, y: idosa.c.y, duration: 500, onComplete: ok }));
      this.tweens.add({ targets: mach, x: idosa.c.x - 26, y: idosa.c.y - 30, duration: 200 });
    }
    await c.fala(NOME('yone'), '...Bonito machado.');
    som('grito');
    await c.fala('Vovó Cogumelo', 'SOCOOORRO! LADRÃO! ELE QUER O MEU MACHADO DE GUERRA!');
    // os guardas correm e espancam o Yone no chão
    const yx = yone ? yone.boneco.c.x : idosa.c.x - 22, yy = yone ? yone.boneco.c.y : idosa.c.y;
    this.tweens.add({ targets: puma, x: yx + 26, y: yy - 6, duration: 500 }); this.tweens.add({ targets: lobo, x: yx - 26, y: yy + 6, duration: 500 });   // (o NPC é movido; o boneco segue)
    await c.espera(550);
    if (yone) this.tweens.add({ targets: yone.boneco.c, angle: 90, duration: 250 });
    for (let i = 0; i < 6; i++) { cam.shake(120, .01); som('acerto'); this.texto(yx + (Math.random() - .5)*30, yy - 50, ['POW!', 'TUM!', 'PAF!'][i % 3], '#ff8f8f'); await c.espera(220); }
    await c.fala('Cogumelo 1', 'VENHAM! RÁPIDO!');
    cam.fadeOut(600, 0, 0, 0); await c.espera(700);
    puma.x = puma.cx; puma.y = puma.cy; lobo.x = lobo.cx; lobo.y = lobo.cy; idosa.destruir(); mach.destroy();
    if (yone) yone.boneco.c.setAngle(0);
    await this.entrarMuseu(c);
  },

  // ---------- o museu ----------
  async entrarMuseu(c){
    const cam = this.cameras.main, E = MUSEU.entrada;
    this.arcoCogumelo = 3; this.textoMissaoCogumelo();
    this.irParaArea('museu', E.x*T, E.y*T);
    this.tirarYone(true);
    this.figCogumelo = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map((id, i) => this.figurante(id, (E.x + 1 + i)*T, (E.y - 2)*T));
    this.sincronizarCogumelo1();
    cam.fadeIn(600, 0, 0, 0); await c.espera(600);
    await c.fala(NOME('kaiser'), '(gritando) O QUE ACABOU DE ACONTECER LÁ FORA?!');
    await c.fala('Cogumelo 2', 'Shhh! Parece que o Yone resolveu assaltar uma idosa... na hora perfeita.');
    await c.fala('Cogumelo 3', 'Os dois guardas correram atrás dele. O portão ficou sem ninguém.');
    await c.fala('Cogumelo 1', 'E isso deu a abertura pra gente entrar no museu sem ingresso!');
    await c.fala(NOME('lucas'), 'Então o Yone... foi um gênio?');
    await c.fala(NOME('xeno'), 'Não. Ele só queria o machado da velhinha. A gente que teve sorte.');
    await c.fala(NOME('gatovei'), 'Coitado. Ele tá levando uma surra lá fora.');
    await c.fala('Cogumelo 3', 'Ele aguenta. Vamos ver a exposição antes que os guardas voltem!');
    this.faixa('Museu Real do Reino dos Cogumelos. Veja a exposição (aperte E nas vitrines do meio).', 4500); this.textoMissaoCogumelo();
  },

  // O Yone fica de fora (apanhando dos guardas). Se alguém joga de Yone, controla o Cogumelo 1 até ele voltar.
  tirarYone(sim){
    const y = this.quemE('yone'); if (!y) return;
    const j = this.jogadores ? this.jogadores[y.idx] : null;
    if (j && j.bot) { j.ausente = sim; y.boneco.c.setVisible(!sim); return; }
    // humano: troca o boneco pelo do Cogumelo 1
    const d = this.jogadores ? j : this;
    if (sim && !d.bonecoYone) {
      d.bonecoYone = d.boneco; d.bonecoYone.c.setVisible(false);
      d.boneco = new HeroiSprite(this, 'cogumelo1', y.p.x, y.p.y, 0xffffff); y.p.comoCogumelo = true;
      if (!this.jogadores || y.idx === 0) { this.boneco = d.boneco; this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }
      this.faixa('Enquanto o Yone apanha lá fora, você controla o Cogumelo 1.', 4000);
    } else if (!sim && d.bonecoYone) {
      d.boneco.destruir(); d.boneco = d.bonecoYone; d.bonecoYone = null; d.boneco.c.setVisible(true); y.p.comoCogumelo = false;
      if (!this.jogadores || y.idx === 0) { this.boneco = d.boneco; this.cameras.main.startFollow(this.boneco.c, true, .12, .12); }
      // o Cogumelo 1 volta para perto dos irmãos (no lugar dele, ao lado do Cogumelo 2)
      const t1 = (this.figCogumelo || []).find(s => s.id === 'cogumelo1');
      if (t1) { this.particulas.setParticleTint(0xffffff); this.particulas.explode(10, t1.c.x, t1.c.y - 20); }
    }
    this.sincronizarCogumelo1();
  },

  // Enquanto alguém joga com o Cogumelo 1, o Cogumelo 1 "figurante" (ao lado dos irmãos) some, para não ficar duplicado.
  sincronizarCogumelo1(){
    const y = this.quemE('yone'), jogando = !!(y && y.p.comoCogumelo);
    for (const s of this.figCogumelo || []) if (s.id === 'cogumelo1') s.c.setVisible(!jogando);
  },

  // O Cogumelo 1 jogável recupera vida sozinho e bem rápido (ele não pode cair).
  regenCogumelo1(dt){
    const y = this.quemE('yone'); if (!y || !y.p.comoCogumelo) return;
    const max = y.h.vida; if (y.p.vida < max) y.p.vida = Math.min(max, y.p.vida + max*.35*dt);
  },

  verExposicao(){
    if (this.devAteExposicao) { this.faixa('Modo desenvolvedor: a entrada do museu termina aqui.', 3000); this.fimTesteDev(); return; }
    if (this.lendariosDados) { this.faixa('A vitrine da espada lendária está vazia agora.', 2500); return; }
    this.rodarCena(async c => {
      await c.fala('Placa', '"Espada Enferrujada Lendária. Dizem que só o seu verdadeiro dono consegue levantá-la."');
      await c.fala('Placa', '"Superball Real. Pertenceu a um campeão que nunca errou um arremesso."');
      await c.fala(NOME('lucas'), 'Ei... essa espada é idêntica à minha!');
      await c.fala(NOME('gatovei'), 'E essa bola é igualzinha à minha!');
      await c.fala(NOME('kaiser'), 'Lendária, é? Deixa eu tentar levantar. (Ele puxa com toda a força...) ...Nada.');
      await c.fala(NOME('xeno'), 'Minha vez. Alavanca, ponto de apoio... (nada). A física não está do meu lado hoje.');
      await c.fala(NOME('gatovei'), 'Hnnnnngh! ...Ela pesa uma tonelada!');
      await c.fala('Cogumelo 1', 'Nem tentem com a gente. A gente mal levanta um garfo.');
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
      for (let i = 0; i < 4; i++) { this.piscarTela('#ff2a3a'); som('alarme'); await c.espera(700); }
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
    const M = MUSEU;
    const fig = Object.entries(INVASORES).map(([k, I], i) => { const s = this.figurante(I.sprite, (M.x1 - 2)*T, (16 + i*5)*T); return s; });
    fig.forEach(s => this.tweens.add({ targets: s.c, x: (M.x1 - 6)*T, duration: 700 }));
    await c.espera(800);
    await c.fala('Mestre dos Punhos', 'ISSO É UMA INVASÃO!! TODO MUNDO NO CHÃO!');
    for (const s of this.figCogumelo || []) { s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, agachado: true }); s.c.setScale(s.esc, s.esc*.72); }   // abaixados
    await c.fala('Cogumelo 3', '(Os homens cogumelo se jogam no chão, com as mãos na cabeça.)');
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
    this.projCogumelo.forEach(b => b.g.destroy()); this.projCogumelo = [];
    if (recomeco) {
      this.area = 'museu'; this.ajustarCamera(); this.arcoCogumelo = 3; this.lendariosDados = true; this.perderDourado();
      this.posicionarGrupo((M.entrada.x + 3)*T, M.entrada.y*T);
      this.exposicao.filter(e => e.t !== 'pedestal').forEach(e => e.s.setTexture('pedestal'));
      if (!this.figCogumelo) this.figCogumelo = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map((id, i) => this.figurante(id, (M.entrada.x + 1 + i)*T, (M.entrada.y - 2)*T));
      for (const s of this.figCogumelo) { s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1, agachado: true }); s.c.setScale(s.esc, s.esc*.72); }
      this.tirarYone(true);
      this.faixa('A invasão recomeçou!', 2500);
    }
    const k = this.quemE('kaiser');
    this.invasao = { t: 0, yone: false, fim: false, kaiserHumano: !!(k && !(this.jogadores && this.jogadores[k.idx].bot)) };
    Object.entries(INVASORES).forEach(([k, I], i) => {
      const alvo = this.quemE(I.heroi), x = (M.x1 - 4)*T, y = (21.5 + i*2.6)*T;   // nascem no fundo do salão, no corredor livre do tapete
      const e = this.adicionarInimigo('invasor', 'museu', x, y);
      e.M = { ...e.M, nome: I.nome, vida: I.vida, dano: I.dano, vel: I.vel };
      e.vida = e.max = I.vida; e.kind = k; e.I = I; e.semContato = true; e.semRespawn = true; e.semXp = false;
      e.alvoIdx = alvo ? alvo.idx : 0; e.alvoBot = !!(this.jogadores && alvo && this.jogadores[alvo.idx].bot);
      if (!alvo) { e.alvoIdx = 0; e.alvoBot = false; }   // (não deveria acontecer: o grupo tem os cinco)
      if (!e.alvoBot) {   // o invasor de quem está jogando é bem mais forte: é uma luta de verdade, sozinho
        e.vida = e.max = Math.round(I.vida*1.8); e.M.dano = Math.round(I.dano*1.35); e.M.vel = Math.round(I.vel*1.1); e.ritmo = .75;
      }
      e.s.setAlpha(0); e.sb.setVisible(false);
      e.boneco = new HeroiSprite(this, I.sprite, x, y, 0xffffff); e.ang = Math.PI; e.tAtk = 1 + i*.4;
      e.arma = I.arma ? ITENS[I.arma] || { id: I.arma, arma: true } : null;
    });
    this.estado = 'jogando'; this.textoMissaoCogumelo();
    this.faixa('Derrote o seu invasor! (se você cair, a invasão recomeça)', 4000);
  },

  removerInimigo(e){
    if (e.boneco) e.boneco.destruir(); e.s.destroy(); e.sb.destroy();
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
  },

  // ---------- inteligência dos invasores ----------
  // Chamado por atualizarInimigo (src/sistemas/inimigos.js) com o pacote do alvo ativo. Devolve true (velocidade em e.vInv).
  movimentoInvasor(e, dt, dx, dy, d){
    const p = this.p, ang = Math.atan2(dy, dx); e.ang = ang; e.tAtk -= dt; e.golpeT = Math.max(0, (e.golpeT || 0) - dt);
    let vx = 0, vy = 0;
    // anda desviando de colunas e vitrines (mesmo desvio dos aliados, src/sistemas/bots.js)
    const ir = (sinal = 1, v = e.M.vel) => { const [ux, uy] = this.rumo(e, sinal > 0 ? p.x : e.x - dx/d*120, sinal > 0 ? p.y : e.y - dy/d*120, dt); vx = ux*v; vy = uy*v; };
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
      if (e.tAtk <= 0 && d < 60) { e.fase = 'preparando'; e.tFase = .32; e.tAtk = 1.3*(e.ritmo || 1); }
      else if (e.tAtk <= 0 && d > 140 && d < 300) { e.fase = 'investida'; e.tFase = .3; e.dirInv = ang; e.acertouInv = false; e.tAtk = 2*(e.ritmo || 1); }
    } else if (e.kind === 'katana') {   // fica a média distância e lança cortes de vento
      if (d > 230) ir(); else if (d < 150) ir(-1, e.M.vel*.8);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .45; e.tAtk = 1.6*(e.ritmo || 1); }
    } else if (e.kind === 'mago') {     // longe; lança bolas de Senkai e invoca ratos
      if (d > 300) ir(); else if (d < 200) ir(-1, e.M.vel*.9);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .5; e.tAtk = 1.8*(e.ritmo || 1); }
      e.tInv = (e.tInv ?? 5) - dt;
      if (e.tInv <= 0) { e.tInv = 8; this.invocarRatos(e); }
    } else if (e.kind === 'arqueiro') { // foge e atira flechas rápidas (mostra a linha da mira antes)
      if (d > 300) ir(); else if (d < 200) ir(-1, e.M.vel);
      if (e.tAtk <= 0) { e.fase = 'preparando'; e.tFase = .38; e.tAtk = 1.25*(e.ritmo || 1); e.miraAng = ang; }
    }
    e.vInv = [vx, vy]; return true;
  },

  ataqueInvasor(e, dx, dy, d, bate){
    const ang = Math.atan2(dy, dx), cor = { katana: 0x6fd8ff, mago: 0xd060ff, arqueiro: 0xffb030 }[e.kind];
    if (e.kind === 'punho') {   // 3 socos rápidos
      for (let i = 0; i < 3; i++) this.time.delayedCall(i*150, () => { if (e.s.visible && Math.hypot(this.dadosJogador(e.alvoIdx).p.x - e.x, this.dadosJogador(e.alvoIdx).p.y - e.y) < 62) this.comJogadorSeguro(e.alvoIdx, () => bate(e.M.dano)); som('soco'); });
      return;
    }
    const vel = e.kind === 'arqueiro' ? 560 : e.kind === 'katana' ? 380 : 260;
    const g = this.add.graphics().setDepth(90002);
    this.projCogumelo.push({ x: e.x + Math.cos(ang)*20, y: e.y - 18 + Math.sin(ang)*14, vx: Math.cos(ang)*vel, vy: Math.sin(ang)*vel, vida: 2.2, dano: e.M.dano, de: e, g, cor, kind: e.kind, ang });
    som({ mago: 'magia', katana: 'corte', arqueiro: 'flecha' }[e.kind] || 'lancar');
  },

  comJogadorSeguro(i, fn){ if (this.jogadores) this.comJogador(i, fn); else fn(); },

  // Depois do museu, a superball do Gatovei explodiu e a marreta do Yone virou pó (Aquele Cara Lá):
  // elas somem da barra e da mochila de quem é cada um (também nos saves antigos e nos testes).
  perderArmasMuseu(){
    if (!this.fimTemporada1) return;
    const tira = () => {
      const ids = ARMAS_DO_MUSEU[this.heroiId]; if (!ids) return;
      this.itens = this.itens.map(it => it && ids.includes(it.id) ? null : it);
      this.mochila = this.mochila.filter(id => !ids.includes(id));
      if (this.slot !== null && this.slot !== undefined && !this.itens[this.slot]) this.slot = null;
    };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, tira)); else tira();
    this.desenharItens(); if (this.desenharItensJ2) this.desenharItensJ2();
  },

  invocarRatos(e){
    for (let i = 0; i < 2; i++) {
      const r = this.adicionarInimigo('rato', 'museu', e.x + (i ? 30 : -30), e.y + 20);
      r.semRespawn = true; r.invocado = true; r.semXp = true; r.hostil = this.agora;
    }
    this.particulas.setParticleTint(0xb46bff); this.particulas.explode(20, e.x, e.y - 10); som('portal');
    this.texto(e.x, e.y - 70, 'Invocação!', '#d896ff');
  },

  atualizarProjCogumelo(dt){
    for (let i = this.projCogumelo.length - 1; i >= 0; i--) {
      const b = this.projCogumelo[i], x0 = b.x, y0 = b.y; b.x += b.vx*dt; b.y += b.vy*dt; b.vida -= dt;
      if (this.cruzaBarreira(x0, y0, b.x, b.y)) { this.bateuNaBarreira(b.x, b.y); b.vida = 0; }   // flechas, cortes e magias param na barreira do Kaiser
      const g = b.g; g.clear();
      // projéteis bem visíveis: rastro, contorno escuro, cor forte e miolo claro
      (b.rastro = b.rastro || []).push([b.x, b.y]); if (b.rastro.length > 7) b.rastro.shift();
      b.rastro.forEach(([rx, ry], k) => g.fillStyle(b.cor, .08 + k*.05).fillCircle(rx, ry, 3 + k*.9));
      const cx = Math.cos(b.ang), sy = Math.sin(b.ang);
      if (b.kind === 'arqueiro') {
        const tx = b.x - cx*28, ty = b.y - sy*28;
        g.lineStyle(7, 0x140c04, .9).lineBetween(tx, ty, b.x, b.y);
        g.lineStyle(3, 0xffe9b0, 1).lineBetween(tx, ty, b.x, b.y);
        g.fillStyle(0x140c04, 1).fillTriangle(b.x + cx*13, b.y + sy*13, b.x - sy*8, b.y + cx*8, b.x + sy*8, b.y - cx*8);
        g.fillStyle(0xffffff, 1).fillTriangle(b.x + cx*10, b.y + sy*10, b.x - sy*5, b.y + cx*5, b.x + sy*5, b.y - cx*5);
        g.lineStyle(3, 0xff4a4a, 1).lineBetween(tx, ty, tx - sy*7 - cx*5, ty + cx*7 - sy*5).lineBetween(tx, ty, tx + sy*7 - cx*5, ty - cx*7 - sy*5);
      } else if (b.kind === 'lanca') {   // lança dos canibais (2ª temporada)
        const tx = b.x - cx*34, ty = b.y - sy*34;
        g.lineStyle(6, 0x140c04, .9).lineBetween(tx, ty, b.x, b.y);
        g.lineStyle(3, 0x8a5a30, 1).lineBetween(tx, ty, b.x, b.y);
        g.fillStyle(0x140c04, 1).fillTriangle(b.x + cx*12, b.y + sy*12, b.x - sy*6, b.y + cx*6, b.x + sy*6, b.y - cx*6);
        g.fillStyle(0xd8dde2, 1).fillTriangle(b.x + cx*9, b.y + sy*9, b.x - sy*4, b.y + cx*4, b.x + sy*4, b.y - cx*4);
      } else if (b.kind === 'katana') {
        const arco = (w, c, a, r) => g.lineStyle(w, c, a).beginPath().arc(b.x, b.y, r, b.ang - 1.1, b.ang + 1.1).strokePath();
        arco(14, b.cor, .25, 20); arco(8, 0x0a1a2a, .85, 20); arco(5, b.cor, 1, 20); arco(2, 0xffffff, 1, 20);
      } else {
        g.fillStyle(b.cor, .25).fillCircle(b.x, b.y, 20);
        g.fillStyle(0x12041e, .9).fillCircle(b.x, b.y, 12);
        g.fillStyle(b.cor, 1).fillCircle(b.x, b.y, 10);
        g.fillStyle(0xffffff, 1).fillCircle(b.x, b.y, 4);
      }
      let fim = b.vida <= 0 || this.paredeBola(b.x, b.y - 16);
      if (!fim) for (const idx of this.heroisVivos()) {
        const d = this.dadosJogador(idx), q = d.p;
        if (Math.hypot(q.x - b.x, q.y - 16 - b.y) > 16) continue;
        fim = true;
        if (this.jogadores && this.jogadores[idx].bot) { this.texto(q.x, q.y - 60, 'Desviou!', '#c9d4d8'); break; }
        this.comJogadorSeguro(idx, () => { if (b.de && b.de.s && this.inimigos.includes(b.de)) this.tomarDano(b.dano, b.de); else this.tomarDano(b.dano, { x: b.x, y: b.y }); });
        break;
      }
      if (fim) { g.destroy(); this.projCogumelo.splice(i, 1); }
    }
  },

  // um invasor caiu (chamado por matar, src/sistemas/inimigos.js)
  invasorCaiu(e){
    e.caido = true; e.s.setVisible(false);
    e.boneco.c.setAngle(90); e.boneco.corpo.setTint(0x8a8a9a);
    this.particulas.setParticleTint(0xffffff); this.particulas.explode(20, e.x, e.y - 10); som('inimigoMorre'); this.ganharXp(15);
    this.texto(e.x, e.y - 70, `${e.M.nome} caiu!`, '#ffd34d');
  },

  removerInvocados(){ for (const e of [...this.inimigos]) if (e.invocado) this.removerInimigo(e); },

  // O Yone entra no museu. Dois jeitos:
  //   'luta'   -> alguém joga de Kaiser e ele ainda está de pé: o Yone só chega depois que a luta acaba ("Poxa, já acabou a diversão?").
  //   'kaiser' -> ninguém joga de Kaiser (ou o Kaiser jogador caiu e há alguém jogando de Yone): o arqueiro derruba o Kaiser
  //               e o Yone entra no meio da luta e continua a luta dele contra o arqueiro.
  entradaYone(modo){
    const v = this.invasao; if (!v || v.yone) return;
    v.yone = true;
    const y = this.quemE('yone'); if (!y) return;
    const E = MUSEU.entrada, humano = !(this.jogadores && this.jogadores[y.idx].bot);
    this.tirarYone(false);
    const dy = this.quemE('yone'); dy.p.x = E.x*T; dy.p.y = E.y*T; dy.p.vida = dy.h.vida; dy.p.sk = dy.h.sk; dy.p.morto = false; dy.boneco.c.setPosition(dy.p.x, dy.p.y).setAngle(0);
    som('rugido'); this.cameras.main.shake(300, .01);
    if (modo === 'luta') { this.texto(dy.p.x, dy.p.y - 80, 'Poxa, já acabou a diversão?', '#ffd34d'); return; }
    this.texto(dy.p.x, dy.p.y - 80, 'Já acabou a diversão?', '#ffd34d');
    const arq = this.inimigos.find(e => e.kind === 'arqueiro' && !e.caido), k = this.quemE('kaiser');
    if (k) this.derrubarKaiser(k);
    if (arq) {
      arq.alvoIdx = y.idx; arq.alvoBot = !humano; arq.tDono = v.t;
      if (humano) { arq.vida = arq.max = Math.max(arq.max, Math.round(INVASORES.arqueiro.vida*1.8)); arq.M.dano = Math.round(INVASORES.arqueiro.dano*1.35); arq.ritmo = .75; }
      this.faixa(humano ? 'O arqueiro derrubou o Kaiser! O Yone chegou: agora a luta é sua.' : 'O arqueiro derrubou o Kaiser... e o Yone chegou para continuar a luta!', 4500);
    }
  },

  derrubarKaiser(k){
    const j = this.jogadores && this.jogadores[k.idx];
    if (j) j.ausente = true;
    if (j && !j.bot) { k.p.morto = true; k.p.vida = 0; }   // Kaiser jogador: fica caído até o fim da luta
    k.boneco.c.setAngle(90).setAlpha(.85);
    this.texto(k.p.x, k.p.y - 70, 'O Kaiser caiu!', '#ff8f8f');
  },

  // Kaiser jogador caiu na invasão: se alguém joga de Yone, o Yone entra no lugar dele (sem recomeçar a invasão).
  kaiserCaiuNaInvasao(){
    const v = this.invasao, y = this.quemE('yone');
    if (!v || v.yone || this.heroiId !== 'kaiser' || !y || !this.jogadores || this.jogadores[y.idx].bot) return false;
    this.entradaYone('kaiser');
    return true;
  },

  // Seta com caveira mostrando a cada jogador (humano) o invasor que é dele:
  // fora da tela, fica na borda apontando para ele; na tela, flutua em cima da cabeça dele.
  setasInvasao(){
    const v = this.invasao; if (!this.setasInv && (!v || v.fim)) return;
    const setas = this.setasInv || (this.setasInv = []);
    const humanos = this.jogadores ? this.jogadores.map((j, i) => j.bot || j.ausente ? -1 : i).filter(i => i >= 0) : [0];
    if (!this.textures.exists('caveiraSeta')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x000000, 1).fillCircle(12, 11, 11).fillRect(5, 14, 14, 10);
      g.fillStyle(0xf2efe6, 1).fillCircle(12, 11, 9).fillRect(7, 14, 10, 8);
      g.fillStyle(0x000000, 1).fillCircle(8, 11, 3).fillCircle(16, 11, 3).fillTriangle(12, 14, 10, 17, 14, 17);
      g.fillRect(9, 19, 1, 3).fillRect(12, 19, 1, 3).fillRect(15, 19, 1, 3);
      g.generateTexture('caveiraSeta', 24, 25); g.destroy();
    }
    for (let k = 0; k < 2; k++) {
      if (!setas[k]) setas[k] = { seta: this.add.image(0, 0, 'setaJogador').setDepth(95001).setVisible(false), cav: this.add.image(0, 0, 'caveiraSeta').setDepth(95002).setVisible(false) };
      const S = setas[k], idx = humanos[k];
      const e = v && !v.fim && this.estado === 'jogando' && idx !== undefined ? this.inimigos.find(e => e.tipo === 'invasor' && !e.caido && !e.alvoBot && e.alvoIdx === idx) : null;
      if (!e) { S.seta.setVisible(false); S.cav.setVisible(false); continue; }
      const cam = this.telaDividida && this.cam2 && idx === 1 ? this.cam2 : this.cameras.main;
      const filtro = this.telaDividida && this.cam2 ? (cam === this.cam2 ? this.cameras.main.id : this.cam2.id) : 0;
      S.seta.cameraFilter = S.cav.cameraFilter = filtro;
      const z = cam.zoom/tela.escala, w = cam.worldView, m = 34/z, bob = Math.sin(this.agora*6)*5;
      const naTela = e.x > w.x + m && e.x < w.right - m && e.y - 20 > w.y + m && e.y < w.bottom - m;
      if (naTela) {   // em cima da cabeça, apontando para baixo
        const yS = Math.max(e.y - 74, w.y + 52/z) + bob;   // perto da borda de cima, desce um pouco para não sumir
        S.seta.setVisible(true).setTint(0xff3030).setPosition(e.x, yS).setRotation(Math.PI).setScale(1.5/z);
        S.cav.setVisible(true).setPosition(e.x, yS - 26/z).setRotation(0).setScale(1.1/z);
      } else {
        this.posicionarSeta(S.seta, cam, e, 0xff3030);
        const a = S.seta.rotation - Math.PI/2;   // a caveira fica logo atrás da ponta, do lado de dentro da tela
        S.cav.setVisible(S.seta.visible).setPosition(S.seta.x - Math.cos(a)*30/z, S.seta.y - Math.sin(a)*30/z).setRotation(0).setScale(1.1/z);
      }
    }
  },

  atualizarInvasao(dt){
    const v = this.invasao; if (!v || v.fim) return;
    v.t += dt;
    if (!v.yone && !v.kaiserHumano && v.t > 16) this.entradaYone('kaiser');   // ninguém joga de Kaiser: ele cai e o Yone assume
    const vivos = this.inimigos.filter(e => e.tipo === 'invasor' && !e.caido);
    // jogador de Yone + Kaiser do computador: o Kaiser perde aos poucos e quase não machuca o arqueiro (a luta fica para o Yone)
    const qy = this.quemE('yone'), qk = this.quemE('kaiser');
    if (!v.yone && !v.kaiserHumano && qy && qk && this.jogadores && !this.jogadores[qy.idx].bot) {
      const arq = vivos.find(e => e.kind === 'arqueiro');
      if (arq) arq.vida = Math.max(arq.vida, arq.max*.92);
      qk.p.vida = Math.max(1, Math.min(qk.p.vida, qk.h.vida*(1 - v.t/16)));
    }
    for (const e of vivos) {
      e.hostil = this.agora; (e.atacou || (e.atacou = {}))[e.alvoIdx] = this.agora;   // o aliado sempre enfrenta o seu invasor
      if (e.alvoBot && v.t - (e.tDono || 0) > 35 + e.alvoIdx*3) { e.vida = 0; this.matar(e); }        // aliados do computador sempre vencem
    }
    for (const e of this.inimigos) if (e.tipo === 'invasor') {
      e.boneco.c.setPosition(e.x, e.y).setDepth(e.y);
      if (!e.caido) {
        e.boneco.atualizar(dt, { anda: Math.hypot(...(e.vInv || [0, 0])) > 5, vel: e.M.vel, ang: e.ang ?? Math.PI, golpe: e.golpeT > 0 ? 1 - e.golpeT/.2 : -1, arma: e.arma, energizado: e.kind === 'mago' && e.fase === 'preparando' });
        if (e.flash > 0) e.boneco.corpo.setTintFill(0xffffff); else if (e.fase !== 'preparando') e.boneco.corpo.clearTint();
        if (e.kind === 'arqueiro' && e.fase === 'preparando') this.barras.lineStyle(2, 0xff4d4d, .6).lineBetween(e.x, e.y - 18, e.x + Math.cos(e.miraAng)*400, e.y - 18 + Math.sin(e.miraAng)*400);
      }
    }
    if (!vivos.length) {
      v.fim = true; this.removerInvocados();
      if (!v.yone) {   // o Kaiser venceu: o Yone só chega agora
        this.rodarCena(async c => {
          this.entradaYone('luta'); await c.espera(400);
          await c.fala(NOME('yone'), 'Poxa... já acabou a diversão?');
          await c.fala(NOME('kaiser'), 'Chegou atrasado, grandão. Como sempre.');
        }).then(() => this.cenaAquele());
      } else this.cenaAquele();
    }
  },

  // ---------- "Aquele Cara Lá" ----------
  cenaAquele(){
    this.rodarCena(async c => {
      const cam = this.cameras.main, inv = k => this.inimigos.find(e => e.kind === k);
      const arq = inv('arqueiro'), mago = inv('mago');
      const k = this.quemE('kaiser'); if (k && this.jogadores) { this.jogadores[k.idx].ausente = false; k.p.morto = false; k.p.vida = Math.max(k.p.vida, Math.ceil(k.h.vida*.3)); k.boneco.c.setAngle(0).setAlpha(1); }
      this.projCogumelo.forEach(b => b.g.destroy()); this.projCogumelo = [];
      // todo mundo junto no meio do salão, de frente para os invasores caídos
      cam.fadeOut(300, 0, 0, 0); await c.espera(350);
      const cx = (MUSEU.x0 + 13)*T, cy = 25*T;
      this.posicionarGrupo(cx, cy, 50);
      (this.figCogumelo || []).forEach((s, i) => s.c.setPosition(cx - 120 + i*30, cy - 60));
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
      // a barreira: tudo fica preto, menos o mago, o arqueiro, os homens cogumelo e os heróis
      const W = MUSEU.x1*T, preto = this.add.rectangle(MUSEU.x0*T - 200, 0, (MUSEU.x1 - MUSEU.x0 + 20)*T, MH_ARCO*T, 0x000000, 1).setOrigin(0).setDepth(89980).setAlpha(0);
      this.tweens.add({ targets: preto, alpha: 1, duration: 500 });
      cam.shake(800, .02); cam.flash(300, 120, 60, 200); som('barreira'); this.musicaForcada = 'aquele';
      const espirais = this.add.particles(mago ? mago.x : W - 200, mago ? mago.y - 30 : 25*T, 'faisca', { speed: { min: 60, max: 260 }, lifespan: 1400, frequency: 40, scale: { start: 1.2, end: 0 }, tint: [0xb46bff, 0x5a1a8a, 0xffffff] }).setDepth(89985);
      const frente = () => {   // personagens por cima da escuridão
        const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).boneco) : [this.boneco];
        for (const b of lista) b.c.setDepth(89990 + b.c.y/1000);
        for (const s of this.figCogumelo || []) s.c.setDepth(89990);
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
      await c.fala('Arqueiro Encapuzado', 'Me levem com vocês! Por favor!');
      await c.fala(NOME('kaiser'), 'Vem logo!');
      // o arqueiro (que se rendeu) também entra no portal, por último
      const todos = [...(this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).boneco) : [this.boneco]), ...(this.figCogumelo || []), ...(arq && arq.boneco ? [arq.boneco] : [])];
      if (luzA) this.tweens.add({ targets: luzA, alpha: 0, duration: 400, delay: (todos.length - 1)*90 });
      todos.forEach((b, i) => this.tweens.add({ targets: b.c, x: px + 40, y: py - 10, scale: 0, duration: 500, delay: i*90 }));
      await c.espera(1200);
      cam.fadeOut(400, 255, 255, 255); await c.espera(500);
      ev.remove(); espirais.destroy(); preto.destroy(); portal.destroy(); if (luzM) luzM.destroy(); if (luzA) luzA.destroy(); cam.startFollow(this.boneco.c, true, .12, .12);
      for (const e of [...this.inimigos]) if (e.tipo === 'invasor') this.removerInimigo(e);
      (this.figCogumelo || []).forEach(s => s.destruir()); this.figCogumelo = null;
      todos.forEach(b => b.c && b.c.active && b.c.setScale(b.esc || 1));
      this.invasao = null;
      await this.vilaDestruida(c);
    });
  },

  // ---------- a Vila de Robson destruída e o fim da temporada ----------
  async vilaDestruida(c){
    const cam = this.cameras.main;
    this.tirarYone(false);
    this.irParaArea('mundo', (VC.x - 2)*T, (VC.y + 5)*T); this.musicaForcada = 'desastre';
    cam.stopFollow(); cam.startFollow(this.boneco.c, true, .12, .12);
    this.destruirVila(true);
    cam.fadeIn(1500, 0, 0, 0); await c.espera(1500);
    await c.fala(NOME('lucas'), '...Conseguimos? Onde a gente...');
    await c.fala(NOME('gatovei'), 'Essa é... a Vila de Robson?');
    await c.fala(NOME('kaiser'), 'Está tudo pegando fogo...');
    await c.fala(NOME('yone'), '...Robson.');
    await c.fala(NOME('xeno'), 'Não... não pode ser.');
    await c.espera(800);
    this.arcoCogumelo = 4; this.fimTemporada1 = true; this.perderArmasMuseu(); this.salvar('vila'); $('missao').textContent = '';
    this.time.delayedCall(30, () => { this.estado = 'cena'; this.mostrarFimTemporada(); });   // depois que a cutscene acaba
  },

  destruirVila(sim){
    if (!sim) { (this.fogoVila || []).forEach(o => o.remove ? o.remove() : o.destroy()); this.fogoVila = null; return; }
    const lista = this.fogoVila = [];
    // chão queimado e brilho do fogo: manchas redondas que somem aos poucos nas bordas (antes eram retângulos com corte reto)
    lista.push(this.add.image(VC.x*T, VC.y*T, this.texManchaQueimada()).setDisplaySize(66*T, 58*T).setAlpha(.55).setDepth(-50000));
    lista.push(this.add.image(VC.x*T, VC.y*T, this.texManchaQueimada('255,90,31')).setDisplaySize(66*T, 58*T).setAlpha(.18).setDepth(89000).setBlendMode(Phaser.BlendModes.ADD));
    for (const cs of CASAS) for (let i = 0; i < 3; i++) {
      if (cs === CASAS[2]) break;   // a casa do Robson nem pegou fogo (2ª temporada: src/sistemas/temporada2.js)
      const x = cs.x*T + (i - 1)*30, y = cs.y*T - 20 - (i % 2)*30;
      const f = this.add.image(x, y, 'chamaGrande').setOrigin(.5, 1).setDepth(cs.y*T + 5).setScale(1 + Math.random()*.6);
      this.tweens.add({ targets: f, scaleY: f.scaleY*1.25, scaleX: f.scaleX*.85, alpha: .8, duration: 200 + Math.random()*200, yoyo: true, repeat: -1 });
      lista.push(f);
    }
    lista.push(this.add.particles(VC.x*T, (VC.y - 6)*T, 'faisca', { x: { min: -500, max: 500 }, speedY: { min: -90, max: -30 }, lifespan: 2600, frequency: 30, scale: { start: 2, end: 0 }, alpha: { start: .5, end: 0 }, tint: [0x3a3a3a, 0x5a5a5a, 0xff8a3c] }).setDepth(89500));
    for (const n of this.npcs) if (!n.doReino && n.b) n.b.c.setVisible(false);
    lista.push(this.time.addEvent({ delay: 450, loop: true, callback: () => som('fogo') }));   // estalos do fogo
  },

  // (a tela de fim da 1ª temporada fica em src/sistemas/temporada2.js)
};
