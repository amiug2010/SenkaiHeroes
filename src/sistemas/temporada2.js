import Phaser from 'phaser';
import { $ } from '../util.js';
import { T, VC, CASA_INT, ESTRADA } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { HEROIS } from '../dados/herois.js';
import { CASAS } from './vilaMapa.js';

// 2ª temporada (começo):
//   tela de fim da 1ª temporada -> "Começar segunda temporada" -> o grupo, os trigêmeos Cogumelo e o arqueiro chegam à vila em chamas
//   -> resgate: entrar nas casas (cômodos, só se vê o cômodo em que se está), achar o morador e voltar carregando (20% mais devagar)
//   -> depois do primeiro resgate, os homens cogumelo dão um balde: encher no poço e jogar nas casas já vazias (minigame), 3 vezes
//   -> o fogo apaga -> a casa do Robson (carta, foto, pedra com o holograma) -> viagem de carroça -> o telão -> "por enquanto é só isso".
// this.t2 (vai no save): { etapa: 'resgate' | 'robson' | 'fim', resgatados: [ids dos moradores da casa], casas: { casa: salvos }, extras: n,
//   aguas: n, baldes: bool, carta, foto }. Em cada casa há tanta gente presa quanto jogadores (cada um carrega uma pessoa).
// this.t2v: o que está desenhado agora (não vai no save).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOME = id => HEROIS[id].nome;
const CASA_ROBSON = 2;
// quem está preso em cada casa (a Lavradora conseguiu sair; a filha dela ficou lá dentro)
const PRESOS = { 0: 'pescador', 1: 'armadureira', 3: 'curandeira', 4: 'crianca', 5: 'vendedor', 6: 'mascate' };
const CASAS_FOGO = Object.keys(PRESOS).map(Number);
const T2_REV = 2;   // versão da 2ª temporada: um save com versão menor recomeça a temporada do início
const AGUAS = 3;   // baldes de água que apagam o incêndio
// onde cada morador espera depois de salvo (em blocos, em volta da praça)
const ABRIGO = { pescador: [80, 27.5], armadureira: [88.5, 27.5], curandeira: [79, 22.5], crianca: [82.6, 29], vendedor: [87, 22.5], mascate: [85.5, 29.5], lavradora: [81.6, 29.2] };
const FALAS_SALVOS = {
  pescador: ['(cof, cof) Obrigado, garoto... achei que era o meu fim.'],
  armadureira: ['Minha forja... minha casa... Mas eu tô viva. Obrigada.'],
  curandeira: ['Vocês arriscaram a vida por uma velha. Não vou esquecer isso.'],
  crianca: ['(funga) Eu tava com tanto medo...', 'Obrigada por me achar.'],
  vendedor: ['Pode ficar com o desconto pra sempre, viu? Pra sempre!'],
  mascate: ['Já vi muita coisa nas estradas... mas nunca tinha ficado preso num incêndio. Obrigado.'],
  lavradora: ['Minha filha! Obrigada, obrigada!'],
};
// depois que o fogo apaga: cada um já começa a reconstruir (e pensa no Robson)
const FALAS_DEPOIS = {
  pescador: ['Perdi as redes, mas o barco sobrou. A gente recomeça.', 'O Robson... ele sempre aparecia de manhã pra comprar peixe. Hoje não veio.'],
  armadureira: ['A forja aguentou. Amanhã já tô martelando de novo.'],
  curandeira: ['Guardei o que sobrou das ervas. Se alguém se machucar, me procura.'],
  crianca: ['Mamãe disse que a gente vai construir uma casa nova. Com janela maior!'],
  vendedor: ['Tô contando o que sobrou do estoque... quase nada. Mas a loja reabre!'],
  mascate: ['Já vi vila renascer das cinzas antes. Essa aqui também vai.'],
  lavradora: ['A plantação queimou, mas a terra continua boa. Ainda bem que vocês voltaram.'],
};
const SALA = { w: 9, h: 7 };   // tamanho de cada cômodo (blocos)
// gente a mais nas casas (com 2 ou mais jogadores): parentes e visitas dos moradores
const EXTRAS = [['taverneiro', 'Taverneiro'], ['atiradora', 'Atiradora'], ['marreteiro', 'Marreteiro'], ['juiz', 'Juiz'], ['boxeador2', 'Tonhão'], ['boxeador3', 'Fortão']];
const ABRIGO_EXTRA = [[78, 25.5], [90, 25.5], [77.5, 28], [91, 28.5], [83.5, 21.5], [86, 21.5], [79.5, 31.5], [89, 31.5], [76.5, 23.5], [92, 23.5], [84, 31.8], [81, 21]];

export const sistemaTemporada2 = {
  criarTexturasT2(){
    if (this.textures.exists('baldeT2')) return;
    const g = this.add.graphics();
    const tex = (k, w, h, f) => { g.clear(); f(g); g.generateTexture(k, w, h); };
    const balde = cheio => g2 => {
      g2.fillStyle(0x3a2a1e, 1); g2.fillPoints([{ x: 1, y: 4 }, { x: 15, y: 4 }, { x: 13, y: 16 }, { x: 3, y: 16 }], true);
      g2.fillStyle(0x8a5a2b, 1); g2.fillPoints([{ x: 2, y: 5 }, { x: 14, y: 5 }, { x: 12.4, y: 15 }, { x: 3.6, y: 15 }], true);
      g2.fillStyle(0x6a4424, 1); g2.fillRect(3, 8, 10, 1.5); g2.fillRect(3.4, 12, 9.2, 1.5);
      if (cheio) { g2.fillStyle(0x4aa8e8, 1); g2.fillEllipse(8, 5.5, 12, 3); g2.fillStyle(0xbfe8ff, 1); g2.fillRect(5, 5, 3, 1); }
      g2.lineStyle(1.2, 0x2a2a2a, 1); g2.beginPath(); g2.arc(8, 5, 6.5, Math.PI, 0); g2.strokePath();
    };
    tex('baldeT2', 16, 17, balde(false)); tex('baldeCheioT2', 16, 17, balde(true));
    tex('pisoCasaT2', 32, 32, g2 => {   // assoalho de madeira
      g2.fillStyle(0x7a5232, 1); g2.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 4; i++) { g2.fillStyle(i % 2 ? 0x845a37 : 0x6e4a2d, 1); g2.fillRect(0, i*8, 32, 7); g2.fillStyle(0x4a3020, 1); g2.fillRect(0, i*8 + 7, 32, 1); g2.fillRect((i*13) % 32, i*8, 1, 7); }
    });
    tex('mesaT2', 92, 50, g2 => {
      g2.fillStyle(0x3a2414, 1); g2.fillRect(8, 22, 6, 28); g2.fillRect(78, 22, 6, 28);
      g2.fillStyle(0x5a3820, 1); g2.fillRoundedRect(0, 8, 92, 18, 3); g2.fillStyle(0x7a5232, 1); g2.fillRoundedRect(2, 6, 88, 14, 3);
    });
    tex('cartaT2', 16, 12, g2 => { g2.fillStyle(0xd8ccae, 1); g2.fillRect(1, 1, 15, 11); g2.fillStyle(0xf2ead2, 1); g2.fillRect(0, 0, 15, 11); g2.fillStyle(0x3a3a48, 1); for (let i = 0; i < 4; i++) g2.fillRect(2, 2 + i*2.2, 10 - (i % 2)*3, .8); });
    tex('fotoT2', 13, 15, g2 => { g2.fillStyle(0xeee8d6, 1); g2.fillRect(0, 0, 13, 15); g2.fillStyle(0x9a8a6a, 1); g2.fillRect(1.5, 1.5, 10, 9); g2.fillStyle(0x5a4a3a, 1); g2.fillRect(3, 6, 2, 4); g2.fillRect(6, 7, 2, 3); g2.fillRect(9, 7, 2, 3); });
    tex('pedraT2', 14, 12, g2 => { g2.fillStyle(0x1a4a9a, 1); g2.fillPoints([{ x: 7, y: 0 }, { x: 14, y: 5 }, { x: 10, y: 12 }, { x: 3, y: 12 }, { x: 0, y: 5 }], true); g2.fillStyle(0x5ab8ff, 1); g2.fillPoints([{ x: 7, y: 1.5 }, { x: 11, y: 5 }, { x: 7, y: 9 }, { x: 3, y: 5 }], true); g2.fillStyle(0xe0f6ff, 1); g2.fillRect(5, 3, 2, 2); });
    tex('camaT2', 40, 60, g2 => { g2.fillStyle(0x4a3020, 1); g2.fillRect(0, 0, 40, 60); g2.fillStyle(0xc8c0b0, 1); g2.fillRect(3, 3, 34, 14); g2.fillStyle(0x7a2a2a, 1); g2.fillRect(3, 18, 34, 39); g2.fillStyle(0x5a1e1e, 1); for (let y = 22; y < 56; y += 6) g2.fillRect(3, y, 34, 1); });
    tex('estanteT2', 56, 64, g2 => { g2.fillStyle(0x3a2414, 1); g2.fillRect(0, 0, 56, 64); g2.fillStyle(0x5a3820, 1); g2.fillRect(3, 3, 50, 58); g2.fillStyle(0x3a2414, 1); for (const y of [20, 40]) g2.fillRect(3, y, 50, 3);
      const cores = [0x8a2a2a, 0x2a5a8a, 0x2a7a4a, 0xa88a3a, 0x6a3a8a]; for (let i = 0; i < 9; i++) { g2.fillStyle(cores[i % 5], 1); g2.fillRect(6 + i*5, 6 + (i % 2)*2, 4, 14 - (i % 2)*2); g2.fillRect(8 + i*4.6, 26, 3.6, 14); } });
    // carro de guerra (estilo século 19): carroça blindada, rodas grandes e um canhão em cima
    tex('carroGuerraT2', 150, 92, g2 => {
      g2.fillStyle(0x1e1a18, 1); g2.fillCircle(30, 74, 18); g2.fillCircle(118, 74, 18);
      g2.fillStyle(0x5a4a3a, 1); g2.fillCircle(30, 74, 13); g2.fillCircle(118, 74, 13); g2.fillStyle(0x2a221c, 1); g2.fillCircle(30, 74, 4); g2.fillCircle(118, 74, 4);
      g2.fillStyle(0x2c2a2e, 1); g2.fillRoundedRect(6, 30, 138, 38, 4); g2.fillStyle(0x45424a, 1); g2.fillRoundedRect(9, 33, 132, 18, 3);
      g2.fillStyle(0x6a6670, 1); for (let x = 16; x < 140; x += 20) g2.fillCircle(x, 59, 2);
      g2.fillStyle(0x2c2a2e, 1); g2.fillRect(50, 14, 52, 18); g2.fillStyle(0x1a1a1e, 1); g2.fillRect(96, 18, 50, 8); g2.fillStyle(0x45424a, 1); g2.fillRect(56, 17, 40, 4);
      g2.fillStyle(0x7a1e1e, 1); g2.fillRect(14, 36, 10, 10);
    });
    g.destroy();
  },

  // ---------- tela de fim da 1ª temporada ----------
  mostrarFimTemporada(){
    this.estado = 'cena';
    const el = $('fimTemporada'); el.classList.add('on');
    const sair = fn => { el.classList.remove('on'); fn(); };
    $('ftComecarT2').onclick = () => sair(() => this.comecarTemporada2());
    $('ftLobby').onclick = () => sair(() => this.scene.restart({ tela: 'lobby' }));
  },

  // ---------- começo: a chegada à vila em chamas ----------
  comecarTemporada2(){
    this.t2 = { rev: T2_REV, etapa: 'resgate', resgatados: [], casas: {}, extras: 0, aguas: 0, baldes: false, carta: false, foto: false };
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.fadeOut(400, 0, 0, 0); await c.espera(450);
      if (this.area !== 'mundo' || !this.fogoVila) { this.irParaArea('mundo', VC.x*T, (VC.y + 6)*T); this.destruirVila(true); }
      this.montarTemporada2();
      const gx = VC.x*T, gy = (VC.y + 6)*T;
      this.posicionarGrupo(gx, gy, 54);
      const v = this.t2v;
      v.cogumelos = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map((id, i) => this.figuranteT2(id, gx - 90 + i*30, gy + 60));
      v.arqueiro = this.figuranteT2('invasorArqueiro', gx + 100, gy + 50);
      cam.stopFollow(); cam.startFollow(this.boneco.c, true, .12, .12); this.musicaForcada = 'desastre';
      cam.fadeIn(900, 0, 0, 0); await c.espera(900);
      await c.fala('Cogumelo 1', '...O que aconteceu aqui?');
      await c.fala('Arqueiro Encapuzado', '(baixinho) Eles chegaram antes da gente...');
      await c.fala(NOME('gatovei'), 'Tá tudo... pegando fogo...');
      await c.espera(700);
      await c.fala('Lavradora', 'SOCORRO! Tem gente presa nas casas! A minha filha ainda tá lá dentro!');
      await c.fala(NOME('kaiser'), 'Acordem! Não é hora de ficar parado!');
      await c.fala(NOME('lucas'), 'Cada um numa casa. Vamos tirar todo mundo de lá!');
      await c.fala(NOME('xeno'), 'Cuidado com o fogo. E fiquem abaixados: a fumaça não deixa ver quase nada lá dentro.');
      await c.fala('Cogumelo 2', 'A gente vai procurar baldes! Vão, vão!');
      v.cogumelos.forEach((s, i) => this.tweens.add({ targets: s.c, x: s.c.x - 300, alpha: 0, duration: 1200, delay: i*120, onComplete: () => s.c.setVisible(false) }));
      $('missao').textContent = 'Salve os moradores presos nas casas em chamas';
      this.faixa('Entre nas casas em chamas (setas verdes) e traga os moradores para fora.', 5000);
      this.salvar('vila');
    });
  },

  figuranteT2(id, x, y){ const s = new HeroiSprite(this, id, x, y, 0xffffff); s.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); s.c.setDepth(y); return s; },

  // Monta (de novo) tudo o que a 2ª temporada precisa na vila: moradores, interativos, sobreviventes, cogumelos com baldes...
  montarTemporada2(){
    const t2 = this.t2; if (!t2) return;
    const v = this.t2v = this.t2v || {};
    v.objs = v.objs || [];
    // os moradores somem da vila (Robson foi levado; os outros estão presos ou já salvos)
    for (const n of this.npcs) if (!n.doReino) { n.emCena = true; n.b.c.setVisible(false); n.falasT2 = null; }
    for (const id of [...t2.resgatados, 'lavradora']) this.mostrarSalvo(id);
    if (!this.t2Interativos) {
      this.t2Interativos = true;
      CASAS.forEach((cs, i) => {
        if (i === CASA_ROBSON) return;
        this.interativos.push({ tipo: 'casaT2', x: cs.x*T, y: cs.y*T + 26, raio: 46, casa: i,
          ativo: () => this.t2 && this.t2.etapa === 'resgate' && this.area === 'mundo',
          rotulo: () => this.rotuloCasaT2(i), acao: () => this.usarCasaT2(i) });
      });
      const rb = CASAS[CASA_ROBSON];
      this.interativos.push({ tipo: 'casaRobsonT2', x: rb.x*T, y: rb.y*T + 26, raio: 46,
        ativo: () => this.t2 && this.t2.etapa === 'robson' && this.area === 'mundo', rotulo: 'entrar na casa do Robson', acao: () => this.entrarCasaRobson() });
      this.interativos.push({ tipo: 'pocoT2', x: VC.x*T, y: VC.y*T + 16, raio: 64,
        ativo: () => this.t2 && this.t2.etapa === 'resgate' && this.t2.baldes && this.p.balde === 'vazio' && this.t2.aguas < AGUAS && this.area === 'mundo',
        rotulo: 'encher o balde no poço', acao: () => this.encherBalde() });
    }
    if (t2.etapa === 'resgate') {
      if (!this.fogoVila) this.destruirVila(true);
      for (const n of this.npcs) if (!n.doReino) n.b.c.setVisible(false);
      for (const id of [...t2.resgatados, 'lavradora']) this.mostrarSalvo(id);
      this.mostrarExtrasT2();
      $('missao').textContent = !this.todosSalvosT2() ? 'Salve os moradores presos nas casas em chamas' : 'Apague o incêndio com o balde';
      if (t2.baldes) { this.darBaldes(true); this.cogumelosComBaldes(); }
      this.ajustarFogoT2();
    } else if (t2.etapa === 'robson') {
      this.vilaQueimada(); this.mostrarExtrasT2();
      for (const id of [...CASAS_FOGO.map(i => PRESOS[i]), 'lavradora']) this.mostrarSalvo(id);
      $('missao').textContent = 'Entre na casa do Robson';
    }
  },

  // morador salvo: espera em volta da praça
  mostrarSalvo(id){
    const n = this.npcs.find(o => o.id === id); if (!n) return;
    const [tx, ty] = ABRIGO[id] || [VC.x, VC.y + 4];
    n.x = n.cx = tx*T; n.y = n.cy = ty*T; n.dentro = false; n.voltando = false; n.emCena = true; n.fixo = true;
    n.ang = Math.PI/2; n.b.c.setVisible(true).setPosition(n.x, n.y).setDepth(n.y).setAngle(0); n.b.atualizar(0, { anda: false, ang: n.ang, golpe: -1 });
    if (this.t2 && this.t2.etapa === 'robson') { n.falasT2 = FALAS_DEPOIS[id] || FALAS_SALVOS[id]; return; }
    n.falasT2 = this.t2 && this.t2.etapa === 'resgate' && id === 'lavradora' && !this.t2.resgatados.includes('crianca') ? ['A minha filha! Ela ainda tá lá dentro! Na casa de baixo, perto da plantação!'] : FALAS_SALVOS[id];
  },

  // quantas pessoas presas por casa: uma por jogador
  presosPorCasa(){ return this.jogadores ? Math.max(1, this.humanos().length) : 1; },
  casaVaziaT2(i){ return (this.t2.casas[i] || 0) >= this.presosPorCasa(); },
  todosSalvosT2(){ return CASAS_FOGO.every(i => this.casaVaziaT2(i)); },
  contaSalvosT2(){ return CASAS_FOGO.reduce((n, i) => n + Math.min(this.presosPorCasa(), this.t2.casas[i] || 0), 0); },
  // quem ainda está preso na casa: o morador (se ainda não saiu) e as visitas
  pessoasPresasT2(i){
    const falta = this.presosPorCasa() - (this.t2.casas[i] || 0), l = [];
    const mor = PRESOS[i], npc = this.npcs.find(n => n.id === mor);
    if (falta > 0 && !this.t2.resgatados.includes(mor)) l.push({ id: mor, nome: npc ? npc.nome : 'Morador', sprite: npc ? (npc.sprite || npc.id) : 'crianca' });
    for (let k = 0; l.length < falta; k++) { const [sp, nome] = EXTRAS[(i*2 + k + (this.t2.casas[i] || 0)) % EXTRAS.length]; l.push({ id: 'extra', nome, sprite: sp }); }
    return l;
  },
  // as visitas salvas esperam na praça
  mostrarExtrasT2(){
    const v = this.t2v; (v.extrasSpr || []).forEach(s => s.destruir()); v.extrasSpr = [];
    for (let k = 0; k < (this.t2.extras || 0); k++) {
      const [sp] = EXTRAS[k % EXTRAS.length], [tx, ty] = ABRIGO_EXTRA[k % ABRIGO_EXTRA.length];
      v.extrasSpr.push(this.figuranteT2(sp, tx*T, ty*T));
    }
  },

  rotuloCasaT2(i){
    const t2 = this.t2;
    if (!this.casaVaziaT2(i)) return 'entrar na casa em chamas';
    if (t2.aguas >= AGUAS) return 'casa vazia';
    if (this.p.balde === 'cheio') return 'jogar água no fogo';
    return t2.baldes ? 'casa vazia (encha o balde no poço)' : 'casa vazia';
  },

  usarCasaT2(i){
    const t2 = this.t2;
    if (!this.casaVaziaT2(i)) { this.entrarCasaT2(i); return; }
    if (t2.aguas < AGUAS && this.p.balde === 'cheio') { this.jogarAgua(i); return; }
    this.texto(this.p.x, this.p.y - 60, 'Não tem mais ninguém aí dentro', '#c9d4d8');
  },

  // ---------- o interior das casas ----------
  // Cômodos numa grade (3x2; a estalagem, 3x3). As portas entre eles formam um labirinto (sempre com caminho);
  // o morador fica no cômodo mais longe da entrada. O fogo fica espalhado pelos cômodos (alguns acendem e apagam).
  entrarCasaT2(i){
    if (this.jogadores && this.jogadores.some((_, k) => this.dadosJogador(k).p.carregando)) return;
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.fadeOut(250, 0, 0, 0); await c.espera(280);
      const L = this.montarInterior(i);
      this.irParaArea('casa', L.entrada.x, L.entrada.y - 70); this.posicionarGrupo(L.entrada.x, L.entrada.y - 70, 28);
      cam.fadeIn(300, 0, 0, 0);
      this.faixa(i === 6 ? 'A estalagem é grande... procure em todos os cômodos.' : 'Procure o morador. Cuidado com o fogo!', 3000);
    });
  },

  montarInterior(i){
    this.limparInterior();
    const robson = i === 'robson', grande = i === 6;
    const C = robson ? 1 : 3, R = robson ? 1 : grande ? 3 : 2;
    const sw = robson ? 13 : SALA.w, sh = robson ? 9 : SALA.h;
    const ox = CASA_INT.x0 + 1 + Math.floor((27 - C*sw)/2), oy = CASA_INT.y0 + 1 + (robson ? 6 : grande ? 2 : 6);
    let semente = (typeof i === 'number' ? i + 1 : 99)*977 + (this.contaSalvosT2() + 1)*131;
    const rnd = () => { semente = (semente*16807) % 2147483647; return semente/2147483647; };
    const L = this.t2v.int = { casa: i, objs: [], fogos: [], salas: [], paredes: [], inters: [], C, R };
    const add = o => { L.objs.push(o); return o; };
    // salas
    for (let r = 0; r < R; r++) for (let col = 0; col < C; col++) L.salas.push({ col, r, x0: (ox + col*sw)*T, y0: (oy + r*sh)*T, x1: (ox + (col + 1)*sw)*T, y1: (oy + (r + 1)*sh)*T, portas: {} });
    const sala = (col, r) => L.salas[r*C + col];
    // labirinto de portas (sorteio em profundidade a partir da entrada) + uma porta a mais
    const ent = sala(Math.floor(C/2), R - 1); ent.entrada = true;
    const visto = new Set([ent]), pilha = [ent];
    while (pilha.length) {
      const s = pilha[pilha.length - 1];
      const viz = [[1, 0, 'L', 'O'], [-1, 0, 'O', 'L'], [0, 1, 'S', 'N'], [0, -1, 'N', 'S']].map(([dx, dy, a, b]) => [sala(s.col + dx, s.r + dy), a, b])
        .filter(([o]) => o && o.col >= 0 && o.col < C && !visto.has(o) && Math.abs(o.col - s.col) + Math.abs(o.r - s.r) === 1);
      if (!viz.length) { pilha.pop(); continue; }
      const [o, a, b] = viz[Math.floor(rnd()*viz.length)];
      s.portas[a] = true; o.portas[b] = true; visto.add(o); pilha.push(o);
    }
    if (!robson && L.salas.length > 2) {   // uma passagem extra (dá dois caminhos)
      for (let k = 0; k < 10; k++) {
        const s = L.salas[Math.floor(rnd()*L.salas.length)], dir = rnd() < .5 ? ['L', 'O', 1, 0] : ['S', 'N', 0, 1], o = sala(s.col + dir[2], s.r + dir[3]);
        if (o && s.col + dir[2] < C && !s.portas[dir[0]]) { s.portas[dir[0]] = true; o.portas[dir[1]] = true; break; }
      }
    }
    // distância de cada sala até a entrada (para pôr o morador na mais longe)
    const dist = new Map([[ent, 0]]), fila = [ent];
    while (fila.length) { const s = fila.shift(); for (const [d, dx, dy] of [['L', 1, 0], ['O', -1, 0], ['S', 0, 1], ['N', 0, -1]]) { if (!s.portas[d]) continue; const o = sala(s.col + dx, s.r + dy); if (o && !dist.has(o)) { dist.set(o, dist.get(s) + 1); fila.push(o); } } }
    // chão
    const X0 = ox*T, Y0 = oy*T, X1 = (ox + C*sw)*T, Y1 = (oy + R*sh)*T;
    add(this.add.rectangle((CASA_INT.x0 - 3)*T, (CASA_INT.y0 - 5)*T, (CASA_INT.x1 - CASA_INT.x0 + 7)*T, (CASA_INT.y1 - CASA_INT.y0 + 10)*T, 0x07050a, 1).setOrigin(0).setDepth(-95600));   // fundo escuro em volta da casa
    add(this.add.tileSprite(X0, Y0, X1 - X0, Y1 - Y0, 'pisoCasaT2').setOrigin(0).setDepth(-95500));
    // paredes: um traço grosso, com vãos de 2 blocos nas portas
    const gp = add(this.add.graphics().setDepth(-94000)), E = 12, VAO = 2.2*T;
    const parede = (x1, y1, x2, y2) => {
      const hz = y1 === y2, a = Math.min(x1, x2), b = Math.max(x1, x2), c1 = Math.min(y1, y2), d = Math.max(y1, y2);
      const rx1 = hz ? a : a - E/2, rx2 = hz ? b : a + E/2, ry1 = hz ? c1 - E/2 - 14 : c1, ry2 = hz ? c1 + E/2 : d;
      gp.fillStyle(0x2a1a12, 1).fillRect(rx1, ry1, rx2 - rx1, ry2 - ry1);
      gp.fillStyle(0x6a4a34, 1).fillRect(rx1, ry1, rx2 - rx1, hz ? 14 : ry2 - ry1); if (!hz) gp.fillStyle(0x4a3424, 1).fillRect(rx1 + 2, ry1, 3, ry2 - ry1);
      L.paredes.push({ ret: true, x1: rx1, y1: hz ? c1 - E/2 : ry1, x2: rx2, y2: ry2 });
    };
    const comVao = (x1, y1, x2, y2, temPorta) => {
      if (!temPorta) { parede(x1, y1, x2, y2); return; }
      if (y1 === y2) { const m = (x1 + x2)/2; parede(x1, y1, m - VAO/2, y1); parede(m + VAO/2, y1, x2, y2); }
      else { const m = (y1 + y2)/2; parede(x1, y1, x1, m - VAO/2); parede(x1, m + VAO/2, x2, y2); }
    };
    for (const s of L.salas) {
      comVao(s.x0, s.y0, s.x1, s.y0, s.portas.N);
      comVao(s.x0, s.y0, s.x0, s.y1, s.portas.O);
      if (s.col === C - 1) comVao(s.x1, s.y0, s.x1, s.y1, false);
      if (s.r === R - 1) comVao(s.x0, s.y1, s.x1, s.y1, s === ent);
    }
    // a porta da rua (na parede de baixo da sala da entrada)
    const px = (ent.x0 + ent.x1)/2, py = ent.y1;
    L.entrada = { x: px, y: py };
    L.paredes.push({ ret: true, x1: px - VAO, y1: py + 8, x2: px + VAO, y2: py + 40 });   // (não dá para sair andando pela porta: só pelo E)
    add(this.add.rectangle(px, py + 2, VAO - 6, 10, 0xffc870, .5).setDepth(-93000));
    const sair = { tipo: 'saidaT2', x: px, y: py - 18, raio: 50, rotulo: () => this.p.carregando ? `sair carregando ${this.p.carregando.nome}` : 'sair da casa', acao: () => this.sairDaCasaT2() };
    L.inters.push(sair);
    this.obstaculos.push(...L.paredes);
    // móveis
    if (robson) {
      const mx = (X0 + X1)/2, my = Y0 + 4.2*T;
      add(this.add.image(mx, my + 30, 'mesaT2').setOrigin(.5, 1).setDepth(my + 30));
      L.paredes.push({ ret: true, x1: mx - 44, y1: my + 4, x2: mx + 44, y2: my + 26 }); this.obstaculos.push(L.paredes[L.paredes.length - 1]);
      add(this.add.image(X0 + 50, Y0 + 70, 'camaT2').setOrigin(.5, .5).setDepth(Y0 + 90)); L.paredes.push({ ret: true, x1: X0 + 30, y1: Y0 + 40, x2: X0 + 70, y2: Y0 + 100 }); this.obstaculos.push(L.paredes[L.paredes.length - 1]);
      add(this.add.image(X1 - 50, Y0 + 34, 'estanteT2').setOrigin(.5, .5).setDepth(Y0 + 60));
      const item = (tex, dx, nome, rot, f) => {
        const s = add(this.add.image(mx + dx, my + 6, tex).setOrigin(.5, 1).setDepth(my + 31).setScale(1.6));
        const it = { tipo: 'mesaT2', x: mx + dx, y: my + 44, raio: 40, rotulo: rot, acao: () => f(s), spr: s, nome };
        L.inters.push(it); return s;
      };
      L.carta = item('cartaT2', -28, 'carta', 'ler a carta', () => this.lerCartaT2());
      L.foto = item('fotoT2', 0, 'foto', 'ver a foto', () => this.verFotoT2());
      L.pedra = item('pedraT2', 28, 'pedra', 'pegar a pedra brilhante', s => this.pegarPedraT2(s));
      const brilho = add(this.add.image(mx + 28, my - 4, 'luz').setTint(0x5ab8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(.25).setAlpha(.6).setDepth(my + 32));
      this.tweens.add({ targets: brilho, alpha: .2, duration: 900, yoyo: true, repeat: -1 });
      L.brilhoPedra = brilho;
    } else {
      // quem está preso: cada um caído no chão de um cômodo, dos mais longe da entrada para os mais perto
      const salas = [...dist.entries()].sort((x, y) => y[1] - x[1]).map(e => e[0]).filter(o => o !== ent);
      if (!salas.length) salas.push(ent);
      L.pessoas = [];
      this.pessoasPresasT2(i).forEach((pe, k) => {
        const sl = salas[k % salas.length], mesma = Math.floor(k/salas.length);
        const qx = (sl.x0 + sl.x1)/2 + (rnd() - .5)*50 + mesma*44, qy = (sl.y0 + sl.y1)/2 + (rnd() - .5)*30;
        const corpo = this.figuranteT2(pe.sprite, qx, qy); corpo.c.setAngle(90); L.objs.push({ destroy: () => corpo.destruir() });
        const o = { ...pe, corpo, x: qx, y: qy, pego: false };
        L.pessoas.push(o);
        L.inters.push({ tipo: 'pessoaT2', x: qx, y: qy, raio: 46, ativo: () => !o.pego && !this.p.carregando, rotulo: () => `carregar ${o.nome}`, acao: () => this.pegarPessoaT2(o) });
      });
      L.pessoa = L.pessoas[0];
      L.tossir = this.time.addEvent({ delay: 2600, loop: true, callback: () => { const o = L.pessoas.find(q => !q.pego); if (o) this.texto(o.x, o.y - 30, '(cof, cof)', '#c9d4d8'); } });
      const longe = (x, y) => L.pessoas.every(o => Math.hypot(x - o.x, y - o.y) >= 56);
      // fogo: 1 a 3 por cômodo (menos na entrada), longe das portas e do morador
      const portasDe = s => {
        const l = [];
        if (s.portas.N) l.push([(s.x0 + s.x1)/2, s.y0]); if (s.portas.S) l.push([(s.x0 + s.x1)/2, s.y1]);
        if (s.portas.O) l.push([s.x0, (s.y0 + s.y1)/2]); if (s.portas.L) l.push([s.x1, (s.y0 + s.y1)/2]);
        if (s === ent) l.push([px, py]);
        return l;
      };
      for (const s of L.salas) {
        const n = s === ent ? 1 : 1 + Math.floor(rnd()*(grande ? 3 : 2.6));
        for (let k = 0, tent = 0; k < n && tent < 40; tent++) {
          const fx = s.x0 + 34 + rnd()*(s.x1 - s.x0 - 68), fy = s.y0 + 40 + rnd()*(s.y1 - s.y0 - 70);
          if (portasDe(s).some(([dx, dy]) => Math.hypot(dx - fx, dy - fy) < 74)) continue;
          if (!longe(fx, fy) || L.fogos.some(f => Math.hypot(f.x - fx, f.y - fy) < 60)) continue;
          if (s === ent && Math.hypot(fx - px, fy - py) < 110) continue;
          const pisca = rnd() < .35, f = { x: fx, y: fy, r: 17, pisca, t: rnd()*4, aceso: true };
          f.spr = add(this.add.image(fx, fy + 8, 'chamaGrande').setOrigin(.5, 1).setScale(.62).setDepth(fy + 8));
          this.tweens.add({ targets: f.spr, scaleY: .72, scaleX: .56, duration: 180 + rnd()*120, yoyo: true, repeat: -1 });
          f.luz = add(this.add.image(fx, fy - 10, 'luz').setTint(0xff7a2a).setBlendMode(Phaser.BlendModes.ADD).setScale(.45).setAlpha(.5).setDepth(fy + 9));
          L.fogos.push(f); k++;
        }
      }
      // fumaça no ar
      add(this.add.particles((X0 + X1)/2, (Y0 + Y1)/2, 'faisca', { x: { min: -(X1 - X0)/2, max: (X1 - X0)/2 }, y: { min: -(Y1 - Y0)/2, max: (Y1 - Y0)/2 }, speedY: { min: -20, max: -6 },
        lifespan: 2600, frequency: 60, scale: { start: 2.4, end: 0 }, alpha: { start: .25, end: 0 }, tint: [0x3a3a3a, 0x555555] }).setDepth(89000));
      // névoa: só se vê o cômodo onde se está
      L.nevoa = add(this.add.graphics().setDepth(89300)); L.salaVista = null;
      L.limites = { X0, Y0, X1, Y1 };
    }
    this.interativos.push(...L.inters);
    this._grade = null;   // (a grade de obstáculos é refeita)
    return L;
  },

  limparInterior(){
    const L = this.t2v && this.t2v.int; if (!L) return;
    L.objs.forEach(o => o && o.destroy && o.destroy()); if (L.tossir) L.tossir.remove();
    this.obstaculos = this.obstaculos.filter(o => !L.paredes.includes(o) && !(o._t2));
    this.interativos = this.interativos.filter(o => !L.inters.includes(o));
    this._grade = null; this.t2v.int = null;
  },

  pegarPessoaT2(o){
    const L = this.t2v.int; if (!L || !o || o.pego || this.p.carregando) return;
    const p = this.p; o.pego = true; p.carregando = { id: o.id, nome: o.nome, corpo: o.corpo };
    som('levantar'); this.texto(p.x, p.y - 64, `Você pegou ${o.nome}! Volte para a porta.`, '#8dff9a');
    this.faixa('Leve o morador até a porta (você anda 20% mais devagar).', 3500);
  },

  // Entra um, entram todos; mas para voltar à vila, todos os jogadores precisam sair pela porta.
  // Quem sai antes espera do lado de fora (some da casa) até o último sair. (Os bots saem junto com o grupo.)
  sairDaCasaT2(){
    const L = this.t2v.int; if (!L) return;
    const casa = L.casa;
    if (casa !== 'robson' && this.jogadores) {
      const hs = this.humanos();
      const fora = hs.filter(k => this.dadosJogador(k).p.saiuCasa || this.dadosJogador(k).p === this.p).length;
      if (fora < hs.length) {
        this.p.saiuCasa = true;
        som('passo'); this.faixa(`${this.h.nome} saiu da casa. Esperando os outros saírem (${fora}/${hs.length})...`, 3500);
        return;
      }
    }
    const casaVaziaAntes = casa !== 'robson' && this.casaVaziaT2(casa);
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.fadeOut(250, 0, 0, 0); await c.espera(280);
      // quem estava carregando alguém
      const lista = this.jogadores ? this.jogadores.map((_, k) => this.dadosJogador(k).p) : [this.p];
      const salvos = [];
      for (const q of lista) { q.saiuCasa = false; if (q.carregando) { salvos.push(q.carregando.id); q.carregando = null; } }
      if (this.jogadores) this.jogadores.forEach((_, k) => { const d = this.dadosJogador(k); if (d.boneco && !d.p.morto) d.boneco.c.setVisible(true); });   // (quem esperou do lado de fora aparece de novo)
      if (casa !== 'robson') this.t2.casas[casa] = (this.t2.casas[casa] || 0) + salvos.length;
      this.limparInterior();
      const cs = casa === 'robson' ? CASAS[CASA_ROBSON] : CASAS[casa];
      this.irParaArea('mundo', cs.x*T, cs.y*T + 56);
      cam.fadeIn(300, 0, 0, 0);
      if (casa === 'robson') return;
      for (const id of salvos) {
        if (id === 'extra') this.t2.extras = (this.t2.extras || 0) + 1;
        else if (!this.t2.resgatados.includes(id)) { this.t2.resgatados.push(id); this.mostrarSalvo(id); }
      }
      if (!salvos.length) return;
      if (salvos.includes('extra')) this.mostrarExtrasT2();
      if (salvos.includes('crianca')) this.mostrarSalvo('lavradora');
      const n = this.contaSalvosT2(), tot = CASAS_FOGO.length*this.presosPorCasa();
      som('certo'); this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(20, this.p.x, this.p.y - 30);
      this.ajustarFogoT2();
      if (!casaVaziaAntes && this.casaVaziaT2(casa)) {   // alguém comenta que não sobrou ninguém lá dentro
        const quem = ['kaiser', 'lucas', 'xeno', 'gatovei', 'yone'][(casa + this.t2.resgatados.length) % 5];
        const fala = ['Essa casa tá vazia agora. Não sobrou ninguém lá dentro.', 'Pronto, dessa casa não tem mais ninguém pra tirar.', 'Conferi tudo: não tem mais gente nessa casa.'][casa % 3];
        await c.fala(NOME(quem), fala);
      }
      if (!this.t2.baldes && this.todosSalvosT2()) await this.cenaBaldesT2(c);   // o balde só vem depois de esvaziar todas as casas
      else this.faixa(`Morador salvo! (${n}/${tot})`, 3000);
      if (this.todosSalvosT2()) $('missao').textContent = this.t2.aguas >= AGUAS ? '' : 'Apague o incêndio com o balde';
      this.salvar('vila');
      if (this.todosSalvosT2() && this.t2.aguas >= AGUAS) await this.cenaFogoApagadoT2(c);
    });
  },

  // ---------- os baldes ----------
  async cenaBaldesT2(c){
    const v = this.t2v, p = this.p;
    v.cogumelos = (v.cogumelos || []).filter(s => s.c && s.c.active);
    for (const s of v.cogumelos) s.destruir(); v.cogumelos = [];
    const t2 = this.figuranteT2('cogumelo2', p.x + 160, p.y + 10); v.cogumelos.push(t2);
    await new Promise(ok => this.tweens.add({ targets: t2.c, x: p.x + 70, duration: 600, onComplete: ok }));
    await c.fala('Cogumelo 2', 'Vocês tiraram todo mundo! Agora é apagar esse fogo. Achamos baldes, os outros já tão jogando água!');
    const b = this.add.image(t2.c.x, t2.c.y - 30, 'baldeT2').setDepth(90010).setScale(1.6);
    som('lancar');
    await new Promise(ok => this.tweens.add({ targets: b, x: p.x, y: p.y - 24, angle: 360, duration: 500, ease: 'Quad.easeOut', onComplete: ok }));
    b.destroy();
    await c.fala('Cogumelo 2', 'Pega esse aqui e ajuda a gente! Enche no poço e joga nas casas!');
    t2.destruir(); v.cogumelos = [];
    this.t2.baldes = true; this.darBaldes(); this.cogumelosComBaldes();
    this.faixa(`Todos salvos! Agora você tem um balde: encha no poço e jogue nas casas (${AGUAS} vezes).`, 6000);
    $('missao').textContent = 'Apague o incêndio com o balde';
  },

  darBaldes(manter){
    const lista = this.jogadores ? this.humanos().map(k => this.dadosJogador(k).p) : [this.p];
    for (const q of lista) if (!manter || !q.balde) q.balde = 'vazio';
  },

  // os trigêmeos jogando água nas casas
  cogumelosComBaldes(){
    const v = this.t2v;
    if (v.evCogumelos) v.evCogumelos.remove();
    (v.cogumelosBalde || []).forEach(s => s.destruir());
    const casas = [0, 5, 6];
    v.cogumelosBalde = ['cogumelo1', 'cogumelo2', 'cogumelo3'].map((id, k) => { const cs = CASAS[casas[k]]; const s = this.figuranteT2(id, cs.x*T + 30, cs.y*T + 70); s.atualizar(0, { anda: false, ang: -Math.PI/2, golpe: -1 }); s.casa = casas[k]; return s; });
    v.evCogumelos = this.time.addEvent({ delay: 1400, loop: true, callback: () => {
      if (!this.t2 || this.t2.etapa !== 'resgate' || this.area !== 'mundo') return;
      const s = v.cogumelosBalde[Math.floor(Math.random()*3)]; if (!s || !s.c.active) return;
      const cs = CASAS[s.casa], ax = cs.x*T, ay = cs.y*T - 30;
      s.atualizar(0, { anda: false, ang: -Math.PI/2, golpe: .5 });
      this.time.delayedCall(250, () => s.c.active && s.atualizar(0, { anda: false, ang: -Math.PI/2, golpe: -1 }));
      const gota = this.add.particles(s.c.x, s.c.y - 30, 'faisca', { speed: { min: 140, max: 220 }, angle: { min: -110, max: -70 }, gravityY: 300, lifespan: 700, quantity: 14, emitting: false, scale: { start: 1, end: .3 }, tint: [0x5ab8ff, 0xbfe8ff] }).setDepth(90000);
      gota.explode(14, s.c.x, s.c.y - 30); this.time.delayedCall(900, () => gota.destroy());
      if (Math.hypot(this.p.x - ax, this.p.y - ay) < 500) som('agua');
    } });
    if (!v.arqueiro || !v.arqueiro.c.active) v.arqueiro = this.figuranteT2('invasorArqueiro', (VC.x + 2.2)*T, (VC.y + 1.6)*T);
  },

  encherBalde(){
    const p = this.p; p.balde = 'cheio'; som('agua');
    this.particulas.setParticleTint(0x5ab8ff); this.particulas.explode(14, VC.x*T, VC.y*T);
    this.texto(p.x, p.y - 60, 'Balde cheio!', '#8fd8ff');
  },

  async jogarAgua(i){
    const idx = this.jogAtivo, p = this.p;
    const ok = await this.abrirMinigame('apagarFogo');
    this.comJogador(idx, () => {
      if (!ok) { this.texto(p.x, p.y - 60, 'O fogo continua... tente de novo', '#ff8f8f'); return; }
      p.balde = 'vazio'; this.t2.aguas++;
      som('agua'); this.particulas.setParticleTint(0x5ab8ff); this.particulas.explode(30, CASAS[i].x*T, CASAS[i].y*T - 30);
      this.ajustarFogoT2();
      const a = this.t2.aguas, tudo = this.todosSalvosT2();
      if (a < AGUAS) this.faixa(`O fogo está diminuindo! (${a}/${AGUAS}) Encha o balde de novo no poço.`, 4000);
      else if (!tudo) { this.faixa('O fogo está quase controlado... mas ainda tem gente presa!', 4000); $('missao').textContent = 'Salve os moradores presos nas casas em chamas'; }
      this.salvar('vila');
      if (a >= AGUAS && tudo) this.rodarCena(c => this.cenaFogoApagadoT2(c));
    });
  },

  // as chamas da vila diminuem conforme a água e os resgates
  ajustarFogoT2(){
    const t2 = this.t2; if (!t2 || !this.fogoVila) return;
    const k = 1 - Math.min(AGUAS, t2.aguas)*.22;
    for (const o of this.fogoVila) if (o.texture && o.texture.key === 'chamaGrande') { if (o.escalaBase === undefined) o.escalaBase = o.scaleX; o.setAlpha(.4 + .6*k); }
  },

  // ---------- o fogo apaga ----------
  async cenaFogoApagadoT2(c){
    const cam = this.cameras.main, v = this.t2v;
    cam.fadeOut(600, 0, 0, 0); await c.espera(650);
    if (v.evCogumelos) { v.evCogumelos.remove(); v.evCogumelos = null; }
    this.destruirVila(false); this.vilaQueimada();
    const lista = this.jogadores ? this.humanos().map(k => this.dadosJogador(k).p) : [this.p];
    for (const q of lista) q.balde = null;
    this.t2.etapa = 'robson';
    for (const id of [...CASAS_FOGO.map(i => PRESOS[i]), 'lavradora']) this.mostrarSalvo(id);
    const gx = VC.x*T, gy = (VC.y + 5)*T;
    this.posicionarGrupo(gx, gy, 54);
    (v.cogumelosBalde || []).forEach((s, k) => { s.c.setPosition(gx - 120 + k*30, gy + 60); s.atualizar(0, { anda: false, ang: -Math.PI/2, golpe: -1 }); });
    if (v.arqueiro && v.arqueiro.c.active) v.arqueiro.c.setPosition(gx + 120, gy + 50);
    this.musicaForcada = null;
    cam.fadeIn(900, 0, 0, 0); await c.espera(900);
    await c.fala(NOME('kaiser'), 'Acabou... o fogo apagou.');
    await c.fala('Curandeira', 'Que bom que ninguém se feriu.');
    await c.fala('Cogumelo 3', 'Ufa... foi por pouco. Muito pouco.');
    await c.fala(NOME('gatovei'), 'Peraí... cadê o Robson?');
    await c.fala(NOME('lucas'), 'Ninguém viu ele desde que a gente chegou.');
    await c.fala('Pescador', 'Ele tava aqui quando o fogo começou... depois sumiu.');
    await c.fala(NOME('xeno'), 'Olhem aquilo. A casa do Robson nem pegou fogo.');
    await c.fala(NOME('yone'), '...Estranho.');
    await c.fala(NOME('kaiser'), 'Vamos dar uma olhada lá dentro.');
    $('missao').textContent = 'Entre na casa do Robson';
    this.faixa('Entre na casa do Robson (a casa verde, na entrada da vila).', 4000);
    this.salvar('vila');
  },

  // mancha escura redonda que vai sumindo até a borda (o chão queimado da vila)
  texManchaQueimada(rgb = '18,6,4'){
    const k = 'mancha_' + rgb;
    if (!this.textures.exists(k)) {
      const t = this.textures.createCanvas(k, 256, 256), ctx = t.getContext();
      const gr = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.55, `rgba(${rgb},.85)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256); t.refresh();
    }
    return k;
  },

  // chão queimado e um pouco de fumaça, depois que o fogo apagou
  vilaQueimada(){
    const v = this.t2v = this.t2v || {};
    if (v.queimada && v.queimada.length) return;
    v.queimada = [
      this.add.image(VC.x*T, VC.y*T, this.texManchaQueimada()).setDisplaySize(66*T, 58*T).setAlpha(.42).setDepth(-50000),   // (some aos poucos nas bordas: antes era um retângulo com corte reto)
      this.add.particles(VC.x*T, (VC.y - 6)*T, 'faisca', { x: { min: -500, max: 500 }, speedY: { min: -50, max: -20 }, lifespan: 3000, frequency: 160, scale: { start: 2, end: 0 }, alpha: { start: .25, end: 0 }, tint: [0x3a3a3a, 0x5a5a5a] }).setDepth(89500),
    ];
    for (const cs of CASAS) for (let k = 0; k < 2; k++) v.queimada.push(this.add.ellipse(cs.x*T + (k ? 30 : -26), cs.y*T - 26 - k*12, 46, 22, 0x1a120e, .45).setDepth(cs.y*T + 4));
    // a reconstrução já começou: andaimes nas casas queimadas e pilhas de tábuas na frente
    CASAS.forEach((cs, i) => {
      if (i === CASA_ROBSON) return;
      const x = cs.x*T, y = cs.y*T, g = this.add.graphics().setDepth(y + 6);
      g.lineStyle(3, 0x8a6a42, 1);
      for (const dx of [-46, -16, 16, 46]) g.lineBetween(x + dx, y + 4, x + dx, y - 70);
      for (const dy of [-20, -46]) g.lineBetween(x - 50, y + dy, x + 50, y + dy);
      g.lineStyle(2, 0x6a4a2a, 1).lineBetween(x - 46, y - 20, x - 16, y - 46).lineBetween(x + 16, y - 20, x + 46, y - 46);
      const t = this.add.graphics().setDepth(y + 40);
      for (let k = 0; k < 4; k++) t.fillStyle(k % 2 ? 0x9a7a4a : 0x8a6a3a, 1).fillRect(x + 58, y + 28 - k*5, 34, 5);
      v.queimada.push(g, t);
    });
  },

  // ---------- a casa do Robson ----------
  entrarCasaRobson(){
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      cam.fadeOut(250, 0, 0, 0); await c.espera(280);
      const L = this.montarInterior('robson');
      this.irParaArea('casa', L.entrada.x, L.entrada.y - 70); this.posicionarGrupo(L.entrada.x, L.entrada.y - 70, 28);
      cam.fadeIn(300, 0, 0, 0); await c.espera(300);
      await c.fala(NOME('lucas'), 'Tá tudo arrumado... como se ele tivesse saído com calma.');
      await c.fala(NOME('gatovei'), 'Tem umas coisas em cima da mesa.');
      this.faixa('Veja o que tem em cima da mesa.', 3000);
    });
  },

  lerCartaT2(){
    this.estado = 'cena';
    const el = $('cartaT2'); el.classList.add('on');
    $('cartaT2Fechar').onclick = () => {
      el.classList.remove('on'); this.estado = 'jogando';
      const primeira = !this.t2.carta; this.t2.carta = true;
      if (primeira) this.rodarCena(async c => {
        await c.fala(NOME('lucas'), 'Ele... se entregou. Por nossa causa.');
        await c.fala(NOME('kaiser'), 'Aquele cabeça-dura. Ninguém pediu pra ele fazer isso.');
        await c.fala(NOME('yone'), '...A gente vai buscar ele.');
      });
    };
  },

  verFotoT2(){
    this.estado = 'cena';
    const el = $('fotoT2'); el.classList.add('on');
    $('fotoT2Fechar').onclick = () => {
      el.classList.remove('on'); this.estado = 'jogando';
      const primeira = !this.t2.foto; this.t2.foto = true;
      if (primeira) this.rodarCena(async c => {
        await c.fala(NOME('gatovei'), 'Quem são esses?');
        await c.fala(NOME('kaiser'), 'Um homem mais velho e três crianças. A foto parece bem antiga.');
        await c.fala(NOME('xeno'), 'Pera... ESSE É O ROBSON CRIANÇA?!');
        await c.fala(NOME('gatovei'), 'O carequinha?! Ele já era careca de criança?!');
        await c.fala(NOME('lucas'), 'Olha essa carinha... que fofura.');
        await c.fala(NOME('kaiser'), '(Ninguém consegue sorrir de verdade. Não depois de hoje.)');
        await c.fala(NOME('yone'), '...E essa menina? E os outros dois?');
        await c.fala(NOME('xeno'), 'Não faço ideia. Ele nunca falou da infância dele.');
      });
    };
  },

  pegarPedraT2(spr){
    if (!this.t2.carta || !this.t2.foto) { this.rodarCena(async c => { await c.fala(NOME('kaiser'), 'Calma. Antes, vamos ver o resto do que tem na mesa.'); }); return; }
    const L = this.t2v.int;
    this.interativos = this.interativos.filter(o => !L.inters.includes(o));   // (ninguém mais mexe na mesa)
    this.rodarCena(async c => {
      const cam = this.cameras.main;
      const x0 = spr.x, y0 = spr.y;
      som('achar');
      spr.setTint(0xbfe8ff); if (L.brilhoPedra) this.tweens.killTweensOf(L.brilhoPedra);
      const luz = this.add.image(x0, y0 - 6, 'luz').setTint(0x5ab8ff).setBlendMode(Phaser.BlendModes.ADD).setScale(.3).setDepth(90005);
      L.objs.push(luz);
      await c.fala(this.h.nome, '(A pedra está quente... e começa a brilhar!)');
      this.tweens.add({ targets: luz, scale: 2.6, alpha: .9, duration: 900 });
      cam.flash(500, 140, 200, 255); som('magia');
      await c.espera(900);
      // ela cai da mão e rola no chão
      this.tweens.add({ targets: spr, x: x0 + 18, y: y0 + 62, angle: 200, duration: 500, ease: 'Bounce.easeOut' });
      this.tweens.add({ targets: luz, x: x0 + 18, y: y0 + 56, scale: 1.1, alpha: .6, duration: 500 });
      som('impacto'); await c.espera(600);
      await c.fala(NOME('gatovei'), 'Ela tá... projetando alguma coisa!');
      await this.hologramaT2(c, x0 + 18, y0 + 56);
      await c.fala(NOME('lucas'), 'Levaram ele... como um prisioneiro.');
      await c.fala(NOME('xeno'), 'Aqueles carros de guerra... parecem de outra época.');
      await c.fala(NOME('gatovei'), '(Todos ficam em silêncio.)');
      await c.fala(NOME('yone'), '...Vamos.');
      await c.fala(NOME('kaiser'), 'Nossa carroça ficou destruída na estrada. Precisamos de outra.');
      await c.fala(NOME('lucas'), 'O Pescador tem uma. Vou pedir emprestada.');
      await this.viagemT2(c);
    });
  },

  // holograma em cima da pedra: os encapuzados levando o Robson nos carros de guerra
  async hologramaT2(c, sx, sy){
    const cam = this.cameras.main;
    const W = 420, H = 210, cx = sx, cy = sy - 170;
    const objs = [];
    const cone = this.add.graphics().setDepth(90100).setBlendMode(Phaser.BlendModes.ADD);
    cone.fillStyle(0x5ab8ff, .14).fillTriangle(sx, sy - 6, cx - W/2, cy + H/2, cx + W/2, cy + H/2); objs.push(cone);
    const tela = this.add.rectangle(cx, cy, W, H, 0x0a3a6a, .5).setStrokeStyle(2, 0x9fe0ff, .8).setDepth(90101); objs.push(tela);
    const linhas = this.add.graphics().setDepth(90110); objs.push(linhas);
    const desenharLinhas = () => { linhas.clear(); linhas.fillStyle(0xbfe8ff, .08); for (let y = cy - H/2 + ((this.time.now/40) % 6); y < cy + H/2; y += 6) linhas.fillRect(cx - W/2, y, W, 2); };
    const evL = this.time.addEvent({ delay: 40, loop: true, callback: desenharLinhas });
    const chao = cy + H/2 - 24;
    const azul = o => { o.setTintFill(0x8fdcff); o.setAlpha(.75); return o; };
    const prof = 90105;
    const carro1 = azul(this.add.image(cx + 80, chao + 10, 'carroGuerraT2').setOrigin(.5, 1).setScale(.8).setDepth(prof)); objs.push(carro1);
    const carro2 = azul(this.add.image(cx + 150, chao + 4, 'carroGuerraT2').setOrigin(.5, 1).setScale(.55).setDepth(prof - 1)); carro2.setAlpha(.6); objs.push(carro2);
    const fig = (id, x) => { const s = new HeroiSprite(this, id, x, chao, 0xffffff); s.c.setDepth(prof + 1); const pintar = () => s.c.iterate(o => { if (o.setTintFill && o.visible) o.setTintFill(o === s.sombra ? 0x2a6a9a : 0x9fe4ff); }); pintar(); s.pintar = pintar; s.c.setAlpha(.8); objs.push({ destroy: () => s.destruir() }); return s; };
    const rob = fig('robson', cx - 70); rob.atualizar(0, { anda: false, ang: 0, golpe: -1 }); rob.pintar();
    const enc = [fig('encapuzado', cx - 110), fig('encapuzado', cx - 30), fig('invasorPunho', cx - 150)];
    enc.forEach(s => { s.atualizar(0, { anda: false, ang: 0, golpe: -1 }); s.pintar(); });
    cam.flash(200, 120, 200, 255); som('magia');
    // o holograma pisca de vez em quando
    const evP = this.time.addEvent({ delay: 120, loop: true, callback: () => { const a = Math.random() < .08 ? .3 : .85; for (const o of [tela]) o.setAlpha(a > .5 ? .5 : .2); } });
    await c.espera(700);
    await c.fala(NOME('kaiser'), 'É uma gravação...');
    // arrastam o Robson até o carro
    const andar = (s, x, ms) => new Promise(ok => { const t = { x: s.c.x }; this.tweens.add({ targets: t, x, duration: ms, onUpdate: () => { s.c.setPosition(t.x, chao); s.atualizar(1/60, { anda: true, vel: 60, ang: 0, golpe: -1 }); s.pintar(); }, onComplete: () => { s.atualizar(0, { anda: false, ang: 0, golpe: -1 }); s.pintar(); ok(); } }); });
    await Promise.all([andar(rob, cx + 40, 2200), ...enc.map((s, k) => andar(s, cx + 40 - 40*(k + 1), 2200))]);
    await c.fala(NOME('gatovei'), 'Os encapuzados...');
    // o Robson é jogado dentro do carro
    await new Promise(ok => this.tweens.add({ targets: rob.c, x: carro1.x, y: chao - 40, alpha: 0, duration: 500, onComplete: ok }));
    enc.forEach(s => this.tweens.add({ targets: s.c, x: carro1.x + 20, alpha: 0, duration: 600 }));
    await c.espera(700);
    // os carros vão embora
    this.tweens.add({ targets: [carro1, carro2], x: `+=${W}`, duration: 2200, ease: 'Quad.easeIn' });
    await c.espera(1600);
    this.tweens.add({ targets: [carro1, carro2], alpha: 0, duration: 400 });
    await c.espera(500);
    evP.remove(); evL.remove();
    this.tweens.add({ targets: [tela, cone, linhas], alpha: 0, duration: 600 });
    await c.espera(650);
    objs.forEach(o => o && o.destroy && o.destroy());
  },

  // ---------- a viagem e o telão ----------
  async viagemT2(c){
    const cam = this.cameras.main; $('missao').textContent = '';
    cam.fadeOut(700, 0, 0, 0); await c.espera(750);
    this.limparInterior();
    // lá fora: o Pescador empresta a carroça; o Gordão e os trigêmeos vão junto; o arqueiro também
    const rb = CASAS[CASA_ROBSON];
    this.irParaArea('mundo', rb.x*T + 40, rb.y*T + 90);
    const gordao = this.figuranteT2('boxeador1', rb.x*T + 150, rb.y*T + 110);
    cam.fadeIn(600, 0, 0, 0); await c.espera(600);
    await c.fala('Pescador', 'A carroça é de vocês. Tragam o Robson de volta. É só isso que eu peço.');
    await c.fala('Gordão', 'Eu vou junto! O Robson me ensinou a lutar. Agora é minha vez de ajudar ele.');
    await c.fala('Cogumelo 1', 'A gente também vai. Ninguém fica pra trás.');
    await c.fala('Cogumelo 3', 'Eu fico. Alguém precisa ajudar a reconstruir a vila. Quando vocês voltarem, vai estar tudo de pé de novo.');
    await c.fala('Cogumelo 2', 'Se cuida, mano.');
    await c.fala('Arqueiro Encapuzado', 'Eu também vou. Depois de tudo... é o mínimo que eu posso fazer.');
    await c.fala(NOME('kaiser'), '...Obrigado.');
    gordao.destruir();
    cam.fadeOut(700, 0, 0, 0); await c.espera(800);
    // a estrada (o mesmo cenário da primeira viagem)
    const CX = (ESTRADA.x0 + 28)*T, CY = ESTRADA.y*T + 16;
    this.irParaArea('estrada', CX, CY + 120); this.esconderGrupo(true); this.hora = .4; this.noiteForcada = false;
    const P = this.montarPaisagem(CX, CY);
    const car = this.add.image(CX, CY + 20, 'carroca').setOrigin(.5, .9).setDepth(CY + 20);
    const cavalo = this.add.sprite(CX + 112, CY + 16, 'cavalo').setOrigin(.5, .9).setScale(1.3).setDepth(CY + 21).play('cavalo_anda');
    const piloto = this.figurante('lucas', CX + 50, CY - 12); piloto.c.setDepth(CY + 21);
    const sacode = this.tweens.add({ targets: [car], y: CY + 18, duration: 180, yoyo: true, repeat: -1 });
    const galope = this.time.addEvent({ delay: 380, loop: true, callback: () => { if (P.vel > 60) som('galope'); } });
    const segue = this.time.addEvent({ delay: 16, loop: true, callback: () => { piloto.c.setPosition(car.x + 50, car.y - 32); cavalo.setPosition(car.x + 112, car.y - 4); cavalo.anims.timeScale = Math.max(.3, P.vel/260); if (P.vel < 8) cavalo.anims.pause(); else cavalo.anims.resume(); } });
    // (o Gordão, os homens cogumelo e o arqueiro vão dentro da carroça, com o grupo)
    cam.stopFollow(); cam.centerOn(CX, CY); cam.fadeIn(700, 0, 0, 0);
    const acelera = (vv, ms = 800) => new Promise(ok => this.tweens.add({ targets: P, vel: vv, duration: ms, onComplete: ok }));
    await acelera(240);
    await c.espera(1400);
    await c.fala('Cogumelo 2', '...');
    await c.fala(NOME('gatovei'), 'Ninguém tá a fim de cantar hoje, né?');
    await c.fala(NOME('kaiser'), 'Não.');
    await c.espera(1800);
    await c.fala('Gordão', '(Gordão olha a estrada em silêncio, com os punhos fechados.)');
    await c.espera(1600);
    // o Lucas para a carroça
    await acelera(0, 1200);
    sacode.stop();
    await c.fala(NOME('lucas'), 'Saiam todos. Vejam isso.');
    // todo mundo desce e olha para o telão gigante ao lado da estrada
    const quem = ['kaiser', 'xeno', 'gatovei', 'yone', 'lucas', 'boxeador1', 'invasorArqueiro', 'cogumelo1', 'cogumelo2'];   // (o Cogumelo 3 ficou na vila)
    piloto.destruir(); segue.remove();
    const desceu = quem.map((id, k) => { const s = this.figurante(id, CX - 165 + k*34, CY + 70 + (k % 2)*16); s.atualizar(0, { anda: false, ang: -Math.PI/2, golpe: -1 }); return s; });
    const TX = CX + 40, TY = CY - 230, TW = 560, TH = 300;
    const telao = [];
    const g = this.add.graphics().setDepth(90050); telao.push(g);
    g.fillStyle(0x2a2a30, 1).fillRect(TX - TW/2 - 30, TY + TH/2 - 10, 14, 200).fillRect(TX + TW/2 + 16, TY + TH/2 - 10, 14, 200);   // postes
    g.fillStyle(0x1a1a20, 1).fillRect(TX - TW/2 - 12, TY - TH/2 - 12, TW + 24, TH + 24);
    const fundo = this.add.rectangle(TX, TY, TW, TH, 0x2a0e3a, 1).setDepth(90051); telao.push(fundo);
    const brilho = this.add.image(TX, TY, 'luz').setTint(0xb46bff).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(.0).setDepth(90052); telao.push(brilho);
    cam.pan(TX - 20, CY - 120, 900, 'Sine.easeInOut');
    som('barreira'); this.tweens.add({ targets: brilho, alpha: .5, duration: 600 });
    await c.espera(1000);
    // Aquele Cara Lá no telão
    const cara = new HeroiSprite(this, 'encapuzado', TX, TY + 120, 0xffffff); cara.c.setDepth(90055); cara.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); cara.c.setScale(3);
    telao.push({ destroy: () => cara.destruir() });
    this.musicaForcada = 'aquele';
    await c.fala('Aquele Cara Lá', 'Essa gravação está sendo enviada ao mundo todo, ao mesmo tempo.');
    await c.fala('Aquele Cara Lá', 'Quero que aqueles que se dizem heróis nem tentem salvar o Robson. Vocês estariam desperdiçando as suas vidas.');
    await c.fala('Aquele Cara Lá', 'Então é isso. Fiquem livres para decidir se vão sacrificar as suas vidas para tentar salvar o seu amado treinador.');
    // a imagem troca: o Robson acorrentado
    cam.flash(250, 0, 0, 0);
    cara.c.setVisible(false); fundo.setFillStyle(0x1e1a1c, 1); brilho.setAlpha(.15).setTint(0xff6a4a);
    const masmorra = this.add.graphics().setDepth(90053); telao.push(masmorra);
    for (let y = TY - TH/2; y < TY + TH/2; y += 24) for (let x = TX - TW/2 + ((y/24) % 2)*20; x < TX + TW/2; x += 40) masmorra.fillStyle(0x2e2a2c, 1).fillRect(x + 1, y + 1, 37, 21);
    const rob = new HeroiSprite(this, 'robson', TX, TY + 110, 0xffffff); rob.c.setDepth(90056); rob.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); rob.c.setScale(2.6);
    telao.push({ destroy: () => rob.destruir() });
    const correntes = this.add.graphics().setDepth(90057); telao.push(correntes);
    correntes.lineStyle(4, 0x8a8a94, 1);
    for (const [ax, ay, bx, by] of [[TX - 30, TY - 30, TX - TW/2, TY - TH/2 + 30], [TX + 30, TY - 30, TX + TW/2, TY - TH/2 + 30], [TX - 26, TY + 10, TX - TW/2, TY + 40], [TX + 26, TY + 10, TX + TW/2, TY + 40], [TX - 14, TY + 100, TX - TW/2 + 60, TY + TH/2], [TX + 14, TY + 100, TX + TW/2 - 60, TY + TH/2]]) {
      const n = 12; for (let k = 0; k < n; k++) { const x = ax + (bx - ax)*k/n, y = ay + (by - ay)*k/n; correntes.strokeEllipse(x, y + Math.sin(k)*2, 9, 6); }
    }
    const peito = this.add.graphics().setDepth(90057); telao.push(peito);   // sem a armadura: só a pele (e uns machucados)
    peito.fillStyle(0xc98c60, 1).fillRoundedRect(TX - 46, TY + 46, 92, 30, 12).fillEllipse(TX - 50, TY + 54, 26, 22).fillEllipse(TX + 50, TY + 54, 26, 22);
    peito.fillStyle(0xa86e48, 1).fillRect(TX - 1, TY + 52, 2, 18).fillEllipse(TX - 16, TY + 58, 18, 6).fillEllipse(TX + 16, TY + 58, 18, 6);
    peito.fillStyle(0x8a2a2a, .8).fillRect(TX - 28, TY + 50, 14, 2).fillRect(TX + 18, TY + 64, 12, 2);
    const manto = this.add.graphics().setDepth(90058); telao.push(manto);   // só um manto cobrindo as pernas
    manto.fillStyle(0x5a3a2a, 1).fillRoundedRect(TX - 40, TY + 66, 80, 50, 10); manto.fillStyle(0x4a2e20, 1).fillRect(TX - 36, TY + 80, 72, 4).fillRect(TX - 32, TY + 98, 64, 4);
    som('impacto');
    await c.espera(900);
    await c.fala(NOME('gatovei'), 'Robson...');
    await c.fala(NOME('lucas'), '...');
    await c.fala(NOME('kaiser'), 'Esse cara odeia mesmo o Robson, para ser tão cruel assim.');
    await c.fala('Gordão', '(Os punhos do Gordão tremem.)');
    await c.fala(NOME('yone'), '...Aguenta firme, Robson. A gente tá indo.');
    // o telão apaga e some; todo mundo volta para a carroça e a viagem continua
    this.musicaForcada = null;
    this.tweens.add({ targets: telao.filter(o => o && o.setAlpha), alpha: 0, duration: 900 });
    som('barreira'); await c.espera(950);
    telao.forEach(o => o && o.destroy && o.destroy());
    await c.fala(NOME('lucas'), 'Todo mundo pra carroça. A gente não tem tempo a perder.');
    cam.fadeOut(600, 0, 0, 0); await c.espera(650);
    desceu.forEach(s => s.destruir());
    const piloto2 = this.figurante('lucas', CX + 50, CY - 12); piloto2.c.setDepth(CY + 21);
    const segue2 = this.time.addEvent({ delay: 16, loop: true, callback: () => { piloto2.c.setPosition(car.x + 50, car.y - 32); if (cavalo.active && cavalo.alpha > .5) { cavalo.setPosition(car.x + 112, car.y - 4); cavalo.anims.timeScale = Math.max(.3, P.vel/260); if (P.vel < 8) cavalo.anims.pause(); else cavalo.anims.resume(); } } });
    const sacode2 = this.tweens.add({ targets: [car], y: CY + 18, duration: 180, yoyo: true, repeat: -1 });
    cam.centerOn(CX, CY); cam.fadeIn(600, 0, 0, 0); await c.espera(600);
    await this.viagemCapotar(c, P, car, cavalo, sacode2);   // o nome do Erik, a briga e a carroça capotando (src/sistemas/aldeia.js)
    segue2.remove(); piloto2.destruir();
    galope.remove(); this.tirarPaisagem(P); car.destroy(); cavalo.destroy();
    this.esconderGrupo(false);
    await this.sequestro(c);   // os canibais levam o Kaiser e o Yone (src/sistemas/aldeia.js)
  },

  mostrarFimT2(){
    this.estado = 'cena';
    const el = $('fimT2'); el.classList.add('on');
    $('fimT2Lobby').onclick = () => { el.classList.remove('on'); this.scene.restart({ tela: 'lobby' }); };
  },

  // ---------- a cada quadro ----------
  // (sempre: baldes na mão, o morador nas costas e a névoa dentro das casas)
  visualTemporada2(){
    const v = this.t2v; if (!v || !this.t2) return;
    const lista = this.jogadores ? this.jogadores.map((_, k) => this.dadosJogador(k)) : [{ p: this.p, boneco: this.boneco }];
    v.baldes = v.baldes || new Map();
    for (const d of lista) {
      const q = d.p;
      // balde na mão
      let b = v.baldes.get(q);
      if (q.balde && this.area === 'mundo') {
        if (!b || !b.active) { b = this.add.image(0, 0, 'baldeT2'); v.baldes.set(q, b); }
        const lado = Math.cos(q.ang || 0) >= 0 ? 1 : -1;
        b.setTexture(q.balde === 'cheio' ? 'baldeCheioT2' : 'baldeT2').setVisible(d.boneco.c.visible).setPosition(q.x + 13*lado, q.y - 10).setDepth(q.y + 2).setScale(1.2);
      } else if (b) b.setVisible(false);
      if (q.saiuCasa && this.area === 'casa') { d.boneco.c.setVisible(false); if (q.carregando && q.carregando.corpo) q.carregando.corpo.c.setVisible(false); continue; }
      // morador nas costas
      if (q.carregando && q.carregando.corpo && q.carregando.corpo.c.active) q.carregando.corpo.c.setPosition(q.x, q.y - 24).setDepth(q.y + 3).setAngle(90).setScale(.85);
    }
    // névoa: só o cômodo onde o herói está fica visível
    const L = v.int; if (!L || !L.nevoa || this.area !== 'casa') return;
    const p = this.jogadores ? this.dadosJogador(0).p : this.p;
    const s = L.salas.find(o => p.x >= o.x0 - 4 && p.x <= o.x1 + 4 && p.y >= o.y0 - 4 && p.y <= o.y1 + 4) || L.salaVista;
    if (s === L.salaVista) return;
    L.salaVista = s;
    const { X0, Y0, X1, Y1 } = L.limites, M = 400, g = L.nevoa;
    g.clear(); g.fillStyle(0x050302, 1);
    if (!s) { g.fillRect(X0 - M, Y0 - M, X1 - X0 + 2*M, Y1 - Y0 + 2*M); return; }
    const a = s.x0 - 8, b = s.y0 - 22, c2 = s.x1 + 8, d2 = s.y1 + 10;
    g.fillRect(X0 - M, Y0 - M, X1 - X0 + 2*M, b - (Y0 - M));          // em cima
    g.fillRect(X0 - M, d2, X1 - X0 + 2*M, Y1 + M - d2);                // embaixo
    g.fillRect(X0 - M, b, a - (X0 - M), d2 - b);                       // esquerda
    g.fillRect(c2, b, X1 + M - c2, d2 - b);                            // direita
  },

  // (só jogando: o fogo de dentro das casas queima quem encosta)
  atualizarTemporada2(dt){
    const v = this.t2v, L = v && v.int; if (!L || this.area !== 'casa' || !L.fogos.length) return;
    for (const f of L.fogos) {
      if (f.pisca) {   // acende 2,6 s e apaga 1,6 s; meio segundo antes de acender, uma fumacinha avisa
        f.t = (f.t + dt) % 4.2;
        const aceso = f.t < 2.6, aviso = f.t > 3.7;
        if (aceso !== f.aceso) { f.aceso = aceso; f.spr.setVisible(aceso); f.luz.setVisible(aceso); }
        if (aviso && !aceso) f.spr.setVisible(Math.floor(f.t*12) % 2 === 0).setAlpha(.4); else f.spr.setAlpha(1);
      }
      if (!f.aceso) continue;
      const lista = this.jogadores ? this.humanos() : [0];
      for (const k of lista) {
        const q = this.jogadores ? this.dadosJogador(k).p : this.p;
        if (q.morto || q.saiuCasa || q.invul > 0 || Math.hypot(q.x - f.x, q.y - f.y) > f.r + q.r) continue;
        const queima = () => {
          if (this.tomarDano(8, { x: f.x, y: f.y, fogo: true })) { this.texto(q.x, q.y - 60, 'Queimou!', '#ff8f4a'); q.invul = Math.max(q.invul, .9); }   // (o empurrão para longe do fogo vem junto)
        };
        if (this.jogadores) this.comJogador(k, queima); else queima();
      }
    }
  },

  // ---------- seta verde ----------
  alvosSetaT2(){
    const t2 = this.t2; if (!t2 || t2.etapa === 'fim' || t2.etapa === 'fimPorto') return null;
    if (t2.etapa === 'aldeia') return this.alvosAldeia();
    if (t2.etapa === 'porto') return this.alvosPorto();   // src/sistemas/porto.js   // a aldeia dos canibais (src/sistemas/aldeia.js)
    if (this.area !== 'mundo') return [];
    const l = [];
    if (t2.etapa === 'resgate') {
      for (const i of CASAS_FOGO) if (!this.casaVaziaT2(i)) l.push({ x: CASAS[i].x*T, y: CASAS[i].y*T + 26 });
      if (t2.baldes && t2.aguas < AGUAS) {
        if (this.p.balde === 'vazio') l.push({ x: VC.x*T, y: VC.y*T + 16 });
        else if (this.p.balde === 'cheio') for (const i of CASAS_FOGO) if (this.casaVaziaT2(i)) l.push({ x: CASAS[i].x*T, y: CASAS[i].y*T + 26 });
      }
    } else if (t2.etapa === 'robson') l.push({ x: CASAS[CASA_ROBSON].x*T, y: CASAS[CASA_ROBSON].y*T + 26 });
    return l;
  },

  // ---------- save ----------
  // depois de carregar: no fim da 1ª temporada (sem a 2ª começada), a tela de fim; na 2ª, o estado em que parou
  carregarTemporada2(){
    if (!this.fimTemporada1) return;
    // save que terminou a 1ª temporada: começa direto na 2ª. Saves de antes desta versão (rev < T2_REV) recomeçam a 2ª temporada do início
    if (!this.t2 || (this.t2.rev || 0) < T2_REV) { this.t2 = undefined; this.time.delayedCall(60, () => this.comecarTemporada2()); return; }
    { const qy = this.quemE && this.quemE('yone'); if (qy) qy.boneco.porChifre(!!this.t2.chifre); }   // o chifre do Yone (depois do Litch)
    if (this.t2.etapa === 'aldeia') { this.time.delayedCall(60, () => this.iniciarAldeia(true)); return; }   // morreu (ou saiu) na aldeia: recomeça a invasão
    // 'fim': saves que pararam no fim da aldeia (antes do arco do porto existir) continuam a viagem; 'porto': volta ao último ponto do arco
    if (this.t2.etapa === 'fim' || this.t2.etapa === 'porto') { this.time.delayedCall(60, () => this.retomarPorto()); return; }
    if (this.t2.etapa === 'fimPorto') { this.time.delayedCall(60, () => this.mostrarFimT2()); return; }
    this.musicaForcada = this.t2.etapa === 'resgate' ? 'desastre' : null;
    if (this.t2.etapa === 'resgate') this.destruirVila(true);
    this.montarTemporada2();
    const v = this.t2v;
    if (!v.arqueiro || !v.arqueiro.c || !v.arqueiro.c.active) v.arqueiro = this.figuranteT2('invasorArqueiro', (VC.x + 2.2)*T, (VC.y + 1.6)*T);
  },
};
