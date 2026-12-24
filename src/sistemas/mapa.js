import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { ARTE_HD, $ } from '../util.js';
import { redesenharTexturasGeradas } from './texturasGeradas.js';
import { HEROIS } from '../dados/herois.js';
const PED = 25;   // pedaços do chão: 25x25 blocos
import { BA, T, MW, MH, TUN, VC, BLOQ, praia, m0, m1, semente, MUNDO_W, ROXA_X0, ROXA_X1, ROXA, PORTAL_SUL, LAGO, MH_ARCO, ALDEIA } from '../mundo/constantes.js';

// Mapa: geração do terreno, colisão, linha de visão, árvores derrubáveis e o desabamento do túnel.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaMapa = {
  gerarMapa(){
    const rnd = semente(20261128), rnd2 = semente(20261130), rnd3 = semente(20261204);   // rnd2: áreas novas (não mexe no sorteio do mapa antigo); rnd3: a aldeia da 2ª temporada
    this.mapa = [];
    for (let y = 0; y < MH; y++) { const L = []; const p = praia(y);
      for (let x = 0; x < MW; x++) {
        let t = x < p ? 0 : x < p + 3.2 ? 1 : (Math.sin(x*.35) + Math.cos(y*.3 + x*.1) > 1.1 ? 3 : 2);
        if (x >= m0(y) && x < m1(y)) t = TUN.includes(y) ? 5 : 4;
        if (TUN.includes(y) && x >= m1(y) && x <= VC.x) t = 7;
        if (Math.hypot(x - VC.x, (y - VC.y)*1.2) < 8.6) t = 7;                   // praça da vila (maior)
        if (y === 24 && x > VC.x && x < BA.x - 5) t = 7;                       // trilha até a clareira do chefe
        const dA = Math.hypot(x - BA.x, y - BA.y);
        if (dA < 7.5) t = dA < 4.6 + Math.sin(x*2.3 + y)*.6 ? 7 : 3;            // clareira pisoteada
        { const dL = Math.hypot((x + .5 - LAGO.x)/LAGO.rx, (y + .5 - LAGO.y)/LAGO.ry) + Math.sin(x*1.7 + y*2.1)*.06;   // laguinho (pescaria)
          if (dL < 1) t = 0; else if (dL < 1.32 && x < MUNDO_W) t = 1;
          if (x === LAGO.pier.x && y >= LAGO.pier.y0 && y <= LAGO.pier.y1) t = 7; }   // píer de madeira (por cima da água)
        if (x >= MUNDO_W) t = y >= MH_ARCO ? 10 : x >= ROXA_X1 ? this.tileExtra(x, y) : this.tileRoxo(x, y);   // (as outras áreas não descem além da linha 50)   // vazio, mundo roxo e o arco do Reino dos Cogumelos (src/sistemas/reinoCogumelos.js)
        L.push(t); }
      this.mapa.push(L); }
    this.tunFim = Math.max(...TUN.map(y => Math.ceil(m1(y)) - 1));
    this.tunIni = Math.min(...TUN.map(y => Math.ceil(m0(y))));

    const M = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 4 : this.mapa[y][x];
    const CH = 50;
    // O chão é montado carimbando os blocos de public/assets/mapas/chao.png (8 tipos x 3 variações).
    // Por cima, um pincel desenha as bordas: espuma do mar, beira da grama, paredão da montanha e teto do túnel.
    // variação de cada bloco (sorteada antes, na mesma ordem de sempre, para o mapa não mudar)
    const VAR = Array.from({ length: MH }, () => new Array(MW));
    const MW_ANTIGO = 594, rnd4 = semente(20261224);   // (as colunas do porto, depois da 594, sorteiam à parte: o resto do mapa não muda)
    const sortearVar = (x, y, r) => { const t = this.mapa[y][x], raro = t === 2 || t >= 8; VAR[y][x] = raro ? (r() < (t === 2 && x <= 64 ? 0 : .08) ? 2 : Math.floor(r()*2)) : Math.floor(r()*3); };   // a variação 2 tem detalhes (flores, brilhos): fica rara
    for (let c = 0; c*CH < MW_ANTIGO; c++) for (let y = 0; y < MH; y++) for (let x = c*CH; x < Math.min(MW_ANTIGO, (c + 1)*CH); x++)
      sortearVar(x, y, x >= ALDEIA.x0 ? rnd3 : x >= ROXA_X1 ? rnd2 : rnd);
    for (let y = 0; y < MH; y++) for (let x = MW_ANTIGO; x < MW; x++) sortearVar(x, y, rnd4);
    this.varChao = VAR;
    // O chão é desenhado em pedaços de 25x25 blocos, só perto da câmera (desenharPedacoChao / atualizarChao):
    // com a arte em alta definição, o mapa inteiro de uma vez gastaria memória de vídeo demais.
    this.chaoRT = [];
    for (let cx = 0; cx*PED < MW; cx++) for (let cy = 0; cy*PED < MH; cy++)
      this.chaoRT.push({ rt: null, cx, cy, xIni: cx*PED, xFim: Math.min(MW, (cx + 1)*PED), yIni: cy*PED, yFim: Math.min(MH, (cy + 1)*PED), ox: cx*PED*T, oy: cy*PED*T });
    this.atualizarChao(true);
    // No celular, deixar a página em segundo plano pode apagar a memória de vídeo (o "contexto" do WebGL):
    // as texturas desenhadas na hora (os pedaços do chão, a luz das lâmpadas, as faíscas) somem. Na volta, tudo é desenhado de novo.
    const rd = this.renderer, redesenhar = () => this.time.delayedCall(50, () => { redesenharTexturasGeradas(this); this.redesenharChao(); });
    const aoVoltar = () => { if (!document.hidden) { this._mmBase = null; redesenhar(); } };   // (o minimapa também: o navegador pode apagar o desenho dele)
    if (rd && rd.on) rd.on(Phaser.Renderer.Events.RESTORE_WEBGL, redesenhar);
    document.addEventListener('visibilitychange', aoVoltar);
    this.events.once('shutdown', () => { if (rd && rd.off) rd.off(Phaser.Renderer.Events.RESTORE_WEBGL, redesenhar); document.removeEventListener('visibilitychange', aoVoltar); });

    // picos da montanha (dão a profundidade 2,5D)
    for (let y = 1; y < MH; y += 2) for (let x = 45; x < 66; x += 2) {
      const tx = x + Math.floor(rnd()*2), ty = y;
      if (M(tx, ty) !== 4 || (ty >= 23 && ty <= 28)) continue;
      const by = ty*T + 30;
      this.add.image(tx*T + 16 + (rnd() - .5)*16, by, 'pico').setOrigin(.5, 1).setScale(.9 + rnd()*.45).setDepth(by);
    }

    const ty0 = 24, tx0 = Math.ceil(praia(ty0)) + 1;
    this.inicio = { x: tx0*T + 16, y: ty0*T + 16 };
    this.obstaculos = [];
    this.interativos = [];
    this.fogueira(this.inicio.x + 110, this.inicio.y + 30);
    this.fogueira((VC.x + 3)*T, (VC.y + 3)*T);
    { // baú da vila, ao lado da fogueira: guarda itens (src/sistemas/lojas.js: abrirBauVila)
      const bx = (VC.x + 4.7)*T, by = (VC.y + 2.3)*T;
      this.bauVilaSpr = this.add.sprite(bx, by, 'bau', 0).setOrigin(.5, .85).setDepth(by);
      this.obstaculos.push({ x: bx, y: by - 4, r: 12 });
      this.interativos.push({ tipo: 'bauVila', x: bx, y: by, raio: 46 });
    }
    // vila: casas, praça, barracas, lampiões e enfeites (src/sistemas/vilaMapa.js)
    this.montarVila(); this.janelasAcesas();
    this.add.image(VC.x*T, VC.y*T + 16, 'poco').setOrigin(.5, .8).setDepth(VC.y*T + 16);
    this.obstaculos.push({ x: VC.x*T, y: VC.y*T + 12, r: 22 });
    this.esp = { x: 80*T + 16, y: 21*T + 16 };
    this.espSpr = this.add.image(this.esp.x, this.esp.y, 'espantalho').setOrigin(.5, .95).setDepth(this.esp.y);
    this.espObs = { x: this.esp.x, y: this.esp.y, r: 12 }; this.obstaculos.push(this.espObs);

    const longe = (x, y, d) => Math.hypot(x - this.inicio.x, y - this.inicio.y) > d;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MUNDO_W - 1; x++) {
      const t = this.mapa[y][x], cx = x*T + 16 + (rnd() - .5)*14, cy = y*T + 16 + (rnd() - .5)*14;
      const pertoVila = Math.hypot(x - VC.x, y - VC.y) < 17 || Math.hypot(x - BA.x, y - BA.y) < 9.5 || (x > VC.x && Math.abs(y - 24) < 2.5)
              || (x >= 91 && x <= 107 && y >= 24 && y <= 36),   // campo do festival
            pertoTunel = TUN.includes(y) || (Math.abs(y - 24) < 4 && x > 44 && x < 70),
            trilhaPortal = Math.abs(x - PORTAL_SUL.x) < 3 && y > VC.y && y <= PORTAL_SUL.y + 3,   // caminho livre até o portal
            pertoLago = Math.hypot((x - LAGO.x)/(LAGO.rx + 3), (y - LAGO.y)/(LAGO.ry + 3)) < 1 || (Math.abs(x - LAGO.x) < 2 && y < LAGO.y && y > VC.y + 6);   // margem livre e trilha até o píer
      const dens = x > 64 ? .12 : .075; // floresta mais fechada do outro lado da montanha
      if ((t === 2 || t === 3) && !pertoVila && !pertoTunel && !trilhaPortal && !pertoLago && rnd() < dens && longe(cx, cy, 200) && !this.bloqueado(cx, cy, 30)) {
        this.obstaculos.push({ x: cx, y: cy, r: 13, arvore: true, ativo: true, spr: this.add.image(cx, cy + 4, 'arvore').setOrigin(.5, .95).setDepth(cy) }); }
      else if ((t === 1 || t === 2) && !pertoVila && !pertoTunel && !trilhaPortal && !pertoLago && rnd() < .01 && longe(cx, cy, 120) && !this.bloqueado(cx, cy, 20)) {
        this.obstaculos.push({ x: cx, y: cy, r: 12 }); this.add.image(cx, cy, 'pedra').setOrigin(.5, .7).setDepth(cy); }
    }
    this.montarMundoRoxo(rnd);
    this.montarArcoCogumelo(rnd2);   // Reino dos Cogumelos, museu e estrada (src/sistemas/reinoCogumelos.js)
    this.montarMapaAldeia(semente(20261205));   // a aldeia dos canibais (2ª temporada, src/sistemas/aldeia.js)
    this.montarMapaPorto();   // o porto de Kaisen (2ª temporada, src/sistemas/porto.js)
    this.montarLago();
    for (let i = 0; i < 50; i++) {
      const x = rnd()*16*T, y = rnd()*MH*T;
      if (this.tile(x, y) !== 0) continue;
      const o = this.add.image(x, y, 'onda').setAlpha(0).setDepth(-99999);
      this.tweens.add({ targets: o, alpha: .55, x: x + 6, duration: 1400 + rnd()*900, yoyo: true, repeat: -1, delay: rnd()*2000 });
    }
  },

  // Tipo de chão nas colunas além do mundo normal: vazio, grama roxa e o piso do laboratório.
  tileRoxo(x, y){
    if (x < ROXA_X0) return 10;
    const L = ROXA.lab;
    if (x >= L.x0 && x <= L.x1 && y >= L.y0 && y <= L.y1) return 11;   // piso do laboratório inteiro
    return Math.sin(x*.4) + Math.cos(y*.33 + x*.12) > 1 ? 9 : 8;
  },

  // Mundo roxo: árvores roxas (machucam ao encostar) e o laboratório abandonado, com várias salas.
  montarMundoRoxo(rnd){
    const L = ROXA.lab, C = ROXA.chegada, P = ROXA.porta;
    this.arvoresRoxas = [];
    for (let y = 1; y < MH_ARCO - 1; y++) for (let x = ROXA_X0 + 1; x < ROXA_X1 - 1; x++) {
      const noLab = x >= L.x0 - 2 && x <= L.x1 + 2 && y >= L.y0 - 2 && y <= L.y1 + 2;
      const caminho = Math.abs(y - C.y) < 3.5 && x < L.x0;                    // trilha da chegada até o portão
      const chegada = Math.hypot(x - C.x, y - C.y) < 4.5;
      if (noLab || caminho || chegada || rnd() > .15) continue;
      const cx = x*T + 16 + (rnd() - .5)*14, cy = y*T + 16 + (rnd() - .5)*14;
      if (this.bloqueado(cx, cy, 28)) continue;
      const o = { x: cx, y: cy, r: 13, roxa: true, spr: this.add.image(cx, cy + 4, 'arvoreRoxa').setOrigin(.5, .95).setDepth(cy) };
      this.obstaculos.push(o); this.arvoresRoxas.push(o);
    }
    // muros: horizontais e verticais, deixando buracos (portas) onde for preciso
    // altura: quanto do chão o pedaço de muro bloqueia (nos verticais, o espaço todo até o próximo pedaço, sem frestas)
    // (os desenhos emendam sem costura: src/../ferramentas/arte/minimalista.py)
    const muro = (x, y, altura = 18, tex = 'muroLab', meia = 30) => { this.add.image(x, y, tex).setOrigin(.5, 1).setDepth(y); this.obstaculos.push({ ret: true, x1: x - meia, x2: x + meia, y1: y - altura, y2: y }); };
    const aberto = (v, [a, b]) => v > a*T && v < (b + 1)*T;
    const horizontal = (xa, xb, ty, porta) => { for (let x = xa*T + 32; x <= (xb + 1)*T; x += 60) if (!porta || !aberto(x, porta)) muro(x, ty*T); };
    // muro vertical: visto de cima (o topo), e a ponta de baixo de cada trecho mostra a frente do muro.
    // A ponta de cima ganha um pedaço extra, por cima do muro horizontal: assim os cantos não ficam com frestas.
    const vertical = (tx, ya, yb, porta) => {
      const ys = [ya*T + 2]; for (let y = ya*T + 40; y <= (yb + 1)*T; y += 40) if (!porta || !aberto(y - 20, porta)) ys.push(y);
      ys.forEach((y, i) => { const prox = i === 0 ? ya*T + 40 : y + 40; muro(tx*T, y, i === 0 ? 30 : 41, ys.includes(prox) ? 'muroLabV' : 'muroLabPe', 18); });
    };
    horizontal(L.x0, L.x1, L.y0 - .2); horizontal(L.x0, L.x1, L.y1 + 1.3);
    vertical(L.x0 - .3, L.y0, L.y1, P); vertical(L.x1 + 1.3, L.y0, L.y1);
    vertical(ROXA.paredeA, L.y0, L.y1, P);                                  // pátio | salão central
    vertical(ROXA.paredeB, L.y0, L.y1, P);                                  // salão central | salão leste
    horizontal(L.x0, ROXA.paredeA - 1, ROXA.salaBau.y1 + .5, ROXA.salaBau.porta);   // sala do baú
    // prédio principal, no fundo do salão central
    const px = (ROXA.paredeA + ROXA.paredeB)/2*T + 16, py = (L.y0 + 6)*T;
    this.add.image(px, py, 'laboratorio').setOrigin(.5, 1).setDepth(py);
    this.obstaculos.push({ ret: true, x1: px - 84, x2: px + 84, y1: py - 100, y2: py - 4 });
    // entulho: barris tóxicos, mesas com frascos e tanques rachados
    // barris, mesas e tanques podem ser quebrados (e soltam gás venenoso)
    const coisa = (k, tx, ty, r) => { const x = tx*T + 16, y = ty*T + 16; const spr = this.add.image(x, y, k).setOrigin(.5, .9).setDepth(y); this.obstaculos.push({ x, y: y - 4, r, quebravel: true, ativo: true, spr }); };
    [[181, 20], [189, 34], [183, 41], [190, 21], [196, 38], [206, 14], [203, 41], [212, 9], [224, 42], [170, 22], [174, 31], [168, 37], [176, 12]].forEach(([x, y]) => coisa('barril', x, y, 10));
    [[180, 30], [186, 37], [195, 18], [205, 33], [180, 12], [189, 12], [171, 12], [172, 27], [176, 40]].forEach(([x, y]) => coisa('mesaLab', x, y, 16));
    [[194, 31], [207, 29], [196, 13], [214, 13], [214, 38], [224, 13], [224, 37], [169, 33], [178, 21]].forEach(([x, y]) => coisa('tanque', x, y, 12));
    this.montarPortaLab();   // porta trancada do salão leste: painel de 4 números + encaixe do livro (src/sistemas/skinwalker.js)
    // baú com o grimório
    const B = ROXA.bau, bx = B.x*T + 16, by = B.y*T + 16;
    this.bau = this.add.sprite(bx, by, 'bau', 0).setOrigin(.5, .85).setDepth(by);
    this.obstaculos.push({ x: bx, y: by - 4, r: 13 });
    this.interativos.push({ tipo: 'bau', x: bx, y: by, raio: 52 });
  },

  // salão leste do laboratório (arena do skinwalker)
  dentroSalaoSW(x, y, r){
    const S = ROXA.sw;
    return x > (ROXA.paredeB + .6)*T + r && x < (S.x1 + 1)*T - r && y > S.y0*T + r && y < (S.y1 + 1)*T - r;
  },

  // Laguinho: tábuas do píer, ondinhas e o lugar de pescar (ponta do píer).
  montarLago(){
    const P = LAGO.pier, g = this.add.graphics().setDepth(-9000);
    const x0 = P.x*T + 4, x1 = P.x*T + T - 4, ya = P.y0*T - 6, yb = (P.y1 + 1)*T;
    g.fillStyle(0x5a3a22, 1).fillRect(x0 - 2, ya + 4, x1 - x0 + 4, yb - ya);                                 // sombra
    for (let y = ya; y < yb; y += 7) { g.fillStyle(((y/7) | 0) % 2 ? 0xa87447 : 0x9a6a3f, 1).fillRect(x0, y, x1 - x0, 6); g.fillStyle(0x6b4428, 1).fillRect(x0, y + 6, x1 - x0, 1); }
    for (const px of [x0 + 1, x1 - 3]) { g.fillStyle(0x5a3a22, 1).fillRect(px, yb - 6, 3, 10); }               // estacas
    for (let i = 0; i < 9; i++) {
      const a = i/9*Math.PI*2, x = (LAGO.x + Math.cos(a)*LAGO.rx*.55)*T, y = (LAGO.y + Math.sin(a)*LAGO.ry*.5)*T;
      if (this.tile(x, y) !== 0) continue;
      const o = this.add.image(x, y, 'onda').setAlpha(0).setDepth(-99999);
      this.tweens.add({ targets: o, alpha: .5, x: x + 5, duration: 1500 + i*120, yoyo: true, repeat: -1, delay: i*230 });
    }
    this.interativos.push({ tipo: 'pesca', x: P.x*T + 16, y: (P.y1 + .4)*T, raio: 40 });
  },

  fogueira(x, y){
    this.obstaculos.push({ x, y, r: 14 });
    const luz = this.add.image(x, y, 'luz').setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1).setScale(1.3);
    this.interativos.push({ tipo: 'fogo', x, y, raio: 70, luz });
    this.luzNoturna(x, y - 12, 1.25, 0xffa050, .8);   // à noite, a fogueira brilha por cima da escuridão
    this.add.image(x, y + 4, 'lenha').setDepth(y);
    const ch = this.add.image(x, y + 2, 'chama').setOrigin(.5, 1).setDepth(y + 1);
    this.tweens.add({ targets: ch, scaleY: 1.18, scaleX: .9, duration: 260, yoyo: true, repeat: -1 });
  },

  tile(x, y){ const tx = Math.floor(x/T), ty = Math.floor(y/T); return (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? 4 : this.mapa[ty][tx]; },

  // Grade de obstáculos (células de 128 px): cada consulta olha só os obstáculos perto do ponto,
  // em vez de todos os ~800 do mapa. Ela é refeita sozinha quando a lista de obstáculos muda de tamanho.
  obstaculosPerto(x1, y1, x2, y2){
    const C = 128;
    if (!this._grade || this._gradeN !== this.obstaculos.length) {
      const g = this._grade = new Map(); this._gradeN = this.obstaculos.length;
      for (const o of this.obstaculos) {
        const [a, b, c, d] = o.ret ? [o.x1, o.y1, o.x2, o.y2] : [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r];
        for (let cx = Math.floor(a/C); cx <= Math.floor(c/C); cx++) for (let cy = Math.floor(b/C); cy <= Math.floor(d/C); cy++) {
          const k = cx*1000 + cy; let l = g.get(k); if (!l) g.set(k, l = []); l.push(o);
        }
      }
    }
    const res = [], marca = this._marca = (this._marca || 0) + 1;
    for (let cx = Math.floor(x1/C); cx <= Math.floor(x2/C); cx++) for (let cy = Math.floor(y1/C); cy <= Math.floor(y2/C); cy++) {
      const l = this._grade.get(cx*1000 + cy); if (!l) continue;
      for (const o of l) if (o._marca !== marca) { o._marca = marca; res.push(o); }
    }
    return res;
  },

  bloqueado(x, y, r){
    if (x < r || y < r || x > MW*T - r || y > MH*T - r) return true;
    for (const [dx, dy] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]) if (BLOQ.has(this.tile(x + dx, y + dy))) return true;
    for (const o of this.obstaculosPerto(x - r, y - r, x + r, y + r)) {
      if (o.ativo === false) continue;
      if (o.ret) { const cx = Math.max(o.x1, Math.min(x, o.x2)), cy = Math.max(o.y1, Math.min(y, o.y2)); if ((x - cx)**2 + (y - cy)**2 < r*r) return true; }
      else { const dx = o.x - x, dy = o.y - y; if (dx*dx + dy*dy < (r + o.r)**2) return true; }
    }
    return false;
  },

  // Com mais de uma pessoa jogando, ninguém passa do meio do túnel enquanto alguém ainda não entrou nele
  // (depois do túnel as pedras desabam e não dá mais para voltar).
  esperaTunel(e, x, y){
    if (!e.ehJogador || this.desabou || this.tunIni === undefined || x <= e.x) return false;
    const meio = (this.tunIni + this.tunFim)/2*T;
    if (x <= meio || e.x > meio || !TUN.includes(Math.floor(y/T))) return false;
    const fora = this.ehConvidado && this.ehConvidado() ? !!this.convidadoEspera : this.alguemForaDoTunel(e);
    if (fora && !(this.agora - (this._tAvisoTunel || -9) < 2.5)) { this._tAvisoTunel = this.agora; this.faixa('Espere seus companheiros!', 2200); }
    return fora;
  },
  alguemForaDoTunel(e){
    if (!this.jogadores) return false;
    return this.humanos().some(i => { const d = this.dadosJogador(i); return d.p !== e && !d.p.morto && !this.jogadores[i].ausente && d.p.x < this.tunIni*T; });
  },

  // Move sem atravessar obstáculos. Com a arena do chefe fechada, o jogador não sai do círculo.
  mover(e, dx, dy){
    const livre = (x, y) => !this.bloqueado(x, y, e.r) &&
      !(e.ehJogador && this.arenaFechada && Math.hypot(x - this.arenaC.x, y - this.arenaC.y) > this.arenaR - e.r) &&
      !(e.ehJogador && this.lutaSW && !this.dentroSalaoSW(x, y, e.r)) &&
      !this.bloqueioTranca(e, x, y) && !this.esperaTunel(e, x, y) &&
      !(this.boxe && (e === this.boxe.p || e.tipo === 'boxeador') && !this.dentroRingue(x, y, e.r)) &&
      !(this.boxe && e !== this.boxe.p && e.tipo !== 'boxeador' && this.dentroRingue(x, y, -e.r - 6));   // e ninguém mais entra no ringue durante a luta   // luta de boxe: dentro das cordas   // arena do lobisomem trancada (src/sistemas/vila.js)
    if (livre(e.x + dx, e.y)) e.x += dx;
    if (livre(e.x, e.y + dy)) e.y += dy;
  },

  // linha de visão: o golpe não atravessa árvores, casas, pedras nem a montanha
  visao(x1, y1, x2, y2, ignorar){
    const d = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(d/6);
    const perto = this.obstaculosPerto(Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2));
    for (let i = 1; i < n; i++) {
      const x = x1 + (x2 - x1)*i/n, y = y1 + (y2 - y1)*i/n, t = this.tile(x, y);
      if (t === 4 || t === 6) return false;
      for (const o of perto) {
        if (o === ignorar || o.ativo === false) continue;
        if (o.ret ? (x > o.x1 && x < o.x2 && y > o.y1 && y < o.y2) : ((o.x - x)**2 + (o.y - y)**2 < (o.r - 2)**2)) return false;
      }
    }
    return true;
  },

  quebrarObjeto(o){
    o.ativo = false;
    this.tweens.add({ targets: o.spr, scaleY: .2, scaleX: 1.3, alpha: 0, duration: 350, onComplete: () => o.spr.destroy() });
    this.particulas.setParticleTint(0x8a8a90); this.particulas.explode(12, o.x, o.y - 10);
    const gas = this.add.particles(o.x, o.y - 10, 'faisca', { speed: { min: 10, max: 40 }, lifespan: 1400, quantity: 2, frequency: 50,
      scale: { start: 1.4, end: 0 }, alpha: { start: .7, end: 0 }, tint: [0x7dff5a, 0xb6ff8a] }).setDepth(o.y + 2);
    this.time.delayedCall(900, () => gas.stop()); this.time.delayedCall(2400, () => gas.destroy());
    this.texto(o.x, o.y - 50, 'Gás tóxico!', '#8dff6a');
    if (Math.hypot(this.p.x - o.x, this.p.y - o.y) < 110) this.envenenar(4, 2);
  },

  derrubarArvore(o, lado){
    if (o.dourado) { if (this.baterDourado) this.baterDourado(o); return; }   // o cogumelo dourado só quebra com dash cortante
    if (o.cogu) { this.colherCogumelo(o); return; }
    o.ativo = false;
    if (o.macaco) this.derrubarMacaco(o.macaco, lado);
    this.particulas.setParticleTint(0x4fa36a); this.particulas.explode(14, o.x, o.y - 30);
    this.tweens.add({ targets: o.spr, angle: lado > 0 ? 85 : -85, alpha: 0, duration: 700, ease: 'Quad.easeIn', onComplete: () => o.spr.setVisible(false) });
    const voltar = () => {
      if (!this.p || Math.hypot(this.p.x - o.x, this.p.y - o.y) < 40 || this.inimigos.some(e => e.s.visible && Math.hypot(e.x - o.x, e.y - o.y) < 30)) { this.time.delayedCall(4000, voltar); return; }
      o.ativo = true; o.spr.setVisible(true).setAngle(0).setAlpha(0);
      this.tweens.add({ targets: o.spr, alpha: 1, duration: 800 });
    };
    this.time.delayedCall(REGRA.respawnArvore*1000, voltar);
  },

  // Depois do túnel: a câmera vai até a vila ("Nossa, uma vila!") e, enquanto a montanha está fora da tela,
  // o mapa encolhe: tudo à esquerda (praia, montanha e túnel) some. A câmera volta e o herói não acredita.
  // silencioso: ao carregar um save, o mapa já começa encolhido, sem cena.
  desabar(silencioso){
    this.desabou = true;
    if (silencioso) { this.encolherMapa(); return; }
    this.rodarCena(async c => {
      const cam = this.cameras.main, p = this.p, nome = HEROIS[this.jogadores ? this.dadosJogador(0).heroiId : this.heroiId].nome;
      // centro da vila, mas longe o bastante para a montanha ficar fora da tela (telas largas)
      const cx = Math.max(VC.x*T, (this.tunFim + 2)*T + cam.worldView.width/2 + 48);
      cam.stopFollow(); cam.pan(cx, VC.y*T, 1500, 'Sine.easeInOut');
      await c.espera(1600);
      await c.fala(nome, 'Nossa... uma vila!');
      this.encolherMapa();   // (a montanha está fora da tela agora)
      await c.espera(300);
      cam.pan(p.x + 120, p.y, 1300, 'Sine.easeInOut');
      await c.espera(1400);
      if (this.boneco) this.boneco.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 });   // olha para trás
      await c.espera(500);
      cam.shake(250, .004);
      await c.fala(nome, 'CADÊ O TÚNEL QUE EU ACABEI DE PASSAR?!');
      await c.fala(nome, '...Tá. Melhor nem pensar nisso. Vamos pra vila.');
      if (!this.machadoPedra && this.robsonEscondido()) $('missao').textContent = 'Converse com os moradores da vila';
      cam.startFollow(this.jogadores ? (this.alvoCam || this.boneco.c) : this.boneco.c, true, .12, .12);
    });
  },

  // Tudo à esquerda do fim do túnel vira vazio: chão, árvores, pedras, ondas, monstros e a própria montanha.
  encolherMapa(){
    if (this.mapaEncolhido) return;
    this.mapaEncolhido = true; this.tunelFechado = true;
    let L = this.tunFim + 2;
    for (let y = 0; y < MH; y++) L = Math.max(L, Math.ceil(m1(y)));   // primeira coluna sem montanha em nenhuma linha
    this.bordaEsquerda = L; const Lpx = L*T;
    for (let y = 0; y < MH; y++) for (let x = 0; x < L; x++) this.mapa[y][x] = 10;
    for (let i = 0; i < (this.jogadores ? this.jogadores.length : 1); i++) { const d = this.jogadores ? this.dadosJogador(i) : this; if (d.p.x < Lpx + 20) { d.p.x = Lpx + 24; d.boneco.c.setPosition(d.p.x, d.p.y); } }
    for (const ch of this.chaoRT || []) if (ch.ox < Lpx && ch.rt) { ch.rt.destroy(); ch.rt = null; }   // redesenha sozinho (atualizarChao)
    const fora = o => !!o && (o.ret ? o.x2 : o.x) < Lpx + 4;
    for (const o of this.obstaculos.filter(fora)) if (o.spr) o.spr.destroy();
    this.obstaculos = this.obstaculos.filter(o => !fora(o));
    (this.pedrasTunel || []).forEach(s => s.destroy()); this.pedrasTunel = [];
    for (const e of [...this.inimigos]) if (e.x < Lpx || e.zona === 'praia') {
      e.s.destroy(); e.sb.destroy(); if (e.maos) e.maos.destroy();
      const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    }
    this.interativos = this.interativos.filter(o => !o || o.npc || o.x == null || o.x >= Lpx);   // (moradores não têm x: ficam)
    // enfeites soltos (ondas, picos, pedras): imagens e sprites do mundo que ficaram do lado de lá
    const herois = new Set((this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).boneco.c) : [this.boneco && this.boneco.c]));
    for (const o of [...this.children.list]) {
      if (herois.has(o) || o.scrollFactorX !== 1 || !(o.type === 'Image' || o.type === 'Sprite')) continue;
      if (o.x < Lpx - 4 && o.y >= 0 && o.y <= MH*T) o.destroy();
    }
    this._grade = null;
    if (this.area === 'mundo') this.ajustarCamera();   // a câmera não passa mais da borda nova
  },

  // As pedras caem depois que o herói sai do outro lado do túnel.
  // Depois da vitória contra o lobisomem, o túnel some: vira montanha (com picos por cima).
  // um bloco do chão mudou: redesenha nos pedaços já desenhados (os outros já nascem com o bloco novo)
  blocoChaoMudou(x, y){
    for (const ch of this.chaoRT || []) if (ch.rt && x >= ch.xIni && x <= ch.xFim && y >= ch.yIni && y <= ch.yFim)   // (inclui a coluna e a linha extras da emenda)
      ch.rt.drawFrame('chao', 4, x*T - ch.ox, y*T - ch.oy);
  },

  // Desenha um pedaço do chão numa textura com 1,25x mais pixels (ARTE_HD), mostrada no tamanho do mundo.
  desenharPedacoChao(ch){
    const F = ARTE_HD, VAR = this.varChao, xDes = Math.min(MW, ch.xFim + 1), yDes = Math.min(MH, ch.yFim + 1);   // uma coluna e uma linha a mais, por baixo dos vizinhos: sem linha na emenda
    const M = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 4 : this.mapa[y][x];
    const w = (xDes - ch.xIni)*T, h = (yDes - ch.yIni)*T;
    const rt = ch.rt = this.add.renderTexture(ch.ox, ch.oy, Math.ceil(w*F), Math.ceil(h*F)).setOrigin(0).setScale(1/F).setDepth(-100000 - ch.cx*3 - ch.cy);
    rt.camera.setOrigin(0, 0).setZoom(F);   // desenha em coordenadas do pedaço, ampliado para a resolução da arte
    const g = this.make.graphics({}, false);
    rt.beginDraw();
    for (let y = ch.yIni; y < yDes; y++) for (let x = ch.xIni; x < xDes; x++) {
      const t = this.mapa[y][x], px = x*T - ch.ox, py = y*T - ch.oy;
      rt.batchDrawFrame('chao', VAR[y][x]*12 + t, px, py);
      const fl = this.florChao(x, y, t); if (fl >= 0) rt.batchDrawFrame('floresChao', fl, px, py);
      if (t === 7) {   // a grama invade a beira do chão de terra com uma franja dentada (ferramentas/arte/vila_bonita.py)
        const v = (x*7 + y*13) % 2*4, G = (a, b) => { const k = M(a, b); return k === 2 || k === 3; };
        if (G(x, y - 1)) rt.batchDrawFrame('bordaGrama', v, px, py);
        if (G(x, y + 1)) rt.batchDrawFrame('bordaGrama', v + 1, px, py);
        if (G(x - 1, y)) rt.batchDrawFrame('bordaGrama', v + 2, px, py);
        if (G(x + 1, y)) rt.batchDrawFrame('bordaGrama', v + 3, px, py);
      }
      if (t === 4 && M(x, y + 1) !== 4) { g.fillStyle(0x4e4034, 1); g.fillRect(px, py + T - 10, T, 10); g.fillStyle(0x3b3027, 1); g.fillRect(px, py + T - 3, T, 3); g.fillStyle(0x5d4d3f, 1); g.fillRect(px, py + T - 10, T, 1.6); }
      if ((t === 5 || t === 6) && M(x, y - 1) === 4) { g.fillStyle(0x15110e, 1); g.fillRect(px, py, T, 9); g.fillStyle(0x2a211b, 1); g.fillRect(px, py + 9, T, 1.6); }
      if (t === 1 && M(x - 1, y) === 0) { g.fillStyle(0xf4f1e6, .9); g.fillRect(px, py, 3, T); g.fillStyle(0x78c4e4, .9); g.fillRect(px + 3, py, 2, T); g.fillStyle(0xffffff, .55); for (let k = 0; k < 4; k++) g.fillRect(px + 4.8, py + ((x*13 + y*7 + k*9) % 30), 1.6, 1.6); }
      if ((t === 2 || t === 3) && M(x - 1, y) === 1) { g.fillStyle(0x9fb860, 1); g.fillRect(px, py, 3, T); g.fillStyle(0x7f9a48, 1); for (let k = 0; k < 3; k++) g.fillRect(px + 3, py + ((x*5 + y*11 + k*11) % 30), 1.6, 2.4); }
    }
    rt.endDraw();
    rt.draw(g, 0, 0); g.destroy();
  },

  // Tufo de flores por cima da grama (quadro de floresChao, ou -1). Um bloco sorteado em cada quadrado de 3x3,
  // em pouco mais da metade deles: as flores ficam bem espalhadas, sem amontoar. Grama roxa: flores mortas, roxas, pretas...
  florChao(x, y, t){
    const verde = t === 2 || t === 3, roxa = t === 8 || t === 9;
    if (!verde && !roxa) return -1;
    const cx = Math.floor(x/3), cy = Math.floor(y/3);
    let h = Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); h = (h ^ (h >>> 15)) >>> 0;
    if (x !== cx*3 + h % 3 || y !== cy*3 + (h >>> 4) % 3 || (h >>> 8) % 100 >= (roxa ? 75 : 55)) return -1;
    return (roxa ? 6 : 0) + (h >>> 16) % 6;
  },

  // Joga fora os pedaços do chão já desenhados e desenha de novo os que estão perto da câmera.
  redesenharChao(){
    if (!this.chaoRT || !this.sys || !this.sys.isActive()) return;
    for (const ch of this.chaoRT) if (ch.rt) { ch.rt.destroy(); ch.rt = null; }
    this.atualizarChao();
  },

  // Mantém desenhados só os pedaços do chão perto da câmera (tudo = desenha os perto do herói no começo).
  atualizarChao(tudo){
    if (!this.chaoRT || !this.chaoRT.length) return;
    const cam = this.cameras.main, v = cam.worldView, P = PED*T;
    let x0 = v.x, y0 = v.y, x1 = v.right, y1 = v.bottom;
    if (tudo || !v.width) { const b = this.boneco ? this.boneco.c : { x: 0, y: 0 }; x0 = b.x - 1200; x1 = b.x + 1200; y0 = b.y - 800; y1 = b.y + 800; }
    const perto = P*.5, longe = P*1.5;
    for (const ch of this.chaoRT) {
      const cx0 = ch.ox, cy0 = ch.oy, cx1 = ch.ox + P, cy1 = ch.oy + P;
      const d = Math.max(cx0 - x1, x0 - cx1, cy0 - y1, y0 - cy1, 0);
      if (!ch.rt && d <= perto) this.desenharPedacoChao(ch);
      else if (ch.rt && d > longe) { ch.rt.destroy(); ch.rt = null; }
    }
  },

  fecharTunel(){
    if (this.tunelFechado || this.mapaEncolhido) { this.tunelFechado = true; return; }   // (com o mapa encolhido, não há mais túnel)
    this.tunelFechado = true;
    if (this.onlineNormal && this.onlineNormal.anfitriao) this.onlineNormal.evs.push(['tunel']);   // convidados: o chão muda também
    (this.pedrasTunel || []).forEach(s => s.destroy()); this.pedrasTunel = [];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MUNDO_W; x++) {
      if (this.mapa[y][x] !== 5 && this.mapa[y][x] !== 6) continue;
      this.mapa[y][x] = 4;
      this.blocoChaoMudou(x, y);
      if ((x + y) % 2 === 0) { const by = y*T + 30; this.add.image(x*T + 16, by, 'pico').setOrigin(.5, 1).setScale(.9 + ((x*7 + y) % 5)*.08).setDepth(by); }
    }
  },

  verificarTunel(){
    // (com 2 jogadores, o túnel só desaba depois que os dois passaram)
    const passou = i => { const p = this.dadosJogador(i).p; return p.x > (this.tunFim + 2)*T && Math.abs(p.y/T - 24.5) < 4; };
    if (!this.desabou && this.heroisVivos().every(passou)) { this.desabar(); return true; }
    return false;
  }
};
