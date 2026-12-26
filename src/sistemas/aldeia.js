import Phaser from 'phaser';
import { $ } from '../util.js';
import { som } from '../audio/efeitos.js';
import { T, ALDEIA, VC } from '../mundo/constantes.js';
import { HEROIS } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';

// 2ª temporada, parte 2: a viagem continua, a carroça capota e dois canibais levam o Kaiser e o Yone para a aldeia deles.
// O grupo invade a aldeia: desamarra o Yone (árvore) e tira o Kaiser do caldeirão (escada), enfrenta os canibais
// (todos de lança, saindo das ocas de tempos em tempos) e o cacique da máscara branca. No meio da luta o Yone morre
// e o Erik se sacrifica no círculo do ritual; no fim, a faca do cacique, o Litch, o chifre... e o Erik volta.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const A = ALDEIA;
const NOME = id => HEROIS[id].nome;
const TEMPO_TAREFA = 5;                  // segundos para desamarrar o Yone / tirar o Kaiser do caldeirão
const CANIBAL = { vida: 60, dano: 9, vel: 112, alcance: 54, preparo: .38, intervalo: [1.1, 1.7], lanca: [130, 280], velLanca: 420 };
const CACIQUE = { vida: 1500, dano: 18, vel: 142, preparo: .3, intervalo: [.7, 1.1], alcance: 62,
  // ataques de chefe (movimentoCacique): combo de lança, investida, chuva de lanças e grito de guerra (chama canibais e fica mais rápido)
  combo: { golpes: 3, entre: .2 }, investida: { aviso: .6, vel: 620, dur: .5, dano: 24, largura: 46 },
  chuva: { aviso: 1.1, raio: 52, dano: 20, n: 6 }, grito: { a: .5, canibais: 2, dur: 7, vel: 1.45, cada: 22 }, espera: [2.2, 3.4] };
const NASCER = [7, 11];                  // segundos entre um canibal e outro saindo de cada oca
const MAX_CANIBAIS = 7;                  // vivos ao mesmo tempo (fora o cacique)
const px = (x, y) => [x*T + 16, y*T + 16];

export const sistemaAldeia = {
  // ---------- mapa (fixo: feito junto com o resto do mapa) ----------
  tileAldeia(x, y){
    if (x > A.x1 || y < A.y0 || y > A.y1) return 10;
    const dc = Math.hypot((x - A.centro.x)/15, (y - A.centro.y)/13.5);
    if (dc < 1) return 7;                                                             // chão batido da aldeia
    if (dc < 1.12) return 3;
    if (x < A.entrada.x && Math.abs(y - A.estrada + Math.sin(x*.4)*.6) <= 1.2) return 7;   // a estrada e a trilha até a aldeia
    return Math.sin(x*.45) + Math.cos(y*.33 + x*.17) > 1 ? 3 : 2;
  },

  montarMapaAldeia(rnd){
    this.criarTexturasAldeia();
    const livre = (x, y) => {
      const dc = Math.hypot((x - A.centro.x)/16.5, (y - A.centro.y)/15);
      return dc > 1 && !(x < A.entrada.x + 1 && Math.abs(y - A.estrada) < 3.4) && !(Math.abs(x - A.carroca.x) < 6 && Math.abs(y - A.estrada) < 6);
    };
    // mato fechado em volta (as árvores bloqueiam a passagem: só se entra pela trilha)
    for (let y = A.y0 + 1; y < A.y1; y++) for (let x = A.x0 + 1; x < A.x1; x++) {
      const borda = x <= A.x0 + 1 || x >= A.x1 - 1 || y <= A.y0 + 1 || y >= A.y1 - 1;
      if (!livre(x, y) || !(borda || rnd() < .32)) continue;
      const cx = x*T + 16 + (rnd() - .5)*12, cy = y*T + 16 + (rnd() - .5)*12;
      if (this.bloqueado(cx, cy, 26)) continue;
      this.obstaculos.push({ x: cx, y: cy, r: 13, arvore: true, ativo: true, aldeia: true, spr: this.add.image(cx, cy + 4, 'arvore').setOrigin(.5, .95).setDepth(cy).setTint(0xb8d8a0) });
    }
    // a árvore grande onde amarram o Yone
    const [ax, ay] = px(A.arvoreYone.x, A.arvoreYone.y);
    this.add.image(ax, ay + 6, 'arvore').setOrigin(.5, .95).setScale(1.6).setDepth(ay - 30);
    this.obstaculos.push({ x: ax, y: ay - 18, r: 16 });
    // o círculo do ritual (pintado no chão)
    const [rx, ry] = px(A.ritual.x, A.ritual.y);
    this.add.image(rx, ry, 'circuloRitualT2').setDepth(-89990);
    // o caldeirão: plataforma de madeira com a escada do lado
    const [cx, cy] = px(A.caldeirao.x, A.caldeirao.y);
    this.add.image(cx, cy + 30, 'plataformaT2').setOrigin(.5, 1).setDepth(cy - 40);
    this.obstaculos.push({ ret: true, x1: cx - 52, x2: cx + 52, y1: cy - 50, y2: cy + 26 });
    const [ex, ey] = px(A.escada.x, A.escada.y);
    this.add.image(ex - 6, ey + 18, 'escadaT2').setOrigin(.5, 1).setDepth(cy - 39);
    // as duas tarefas do resgate (fique 5 s perto: src/sistemas/aldeia.js, atualizarTarefas)
    for (const k of ['yone', 'kaiser']) {
      const pt = this.pontoTarefa(k);
      this.interativos.push({ tipo: 'tarefaAldeia', x: pt.x, y: pt.y, raio: pt.raio,
        ativo: () => this.ehAldeia() && this.tarefaPendente(k) && this.heroiId !== k && !this.p.preso && !this.p.tarefa,
        rotulo: k === 'yone' ? 'desamarrar o Yone (5 s)' : 'subir a escada e tirar o Kaiser (5 s)', acao: () => this.comecarTarefa(k) });
    }
    this.caldeiraoAldeia = this.add.image(cx, cy - 4, 'caldeiraoT2').setOrigin(.5, 1).setDepth(cy + 40);
    // tochas na entrada
    for (const dy of [-2.6, 2.6]) { const [tx, ty] = px(A.entrada.x + 1, A.estrada + dy); this.add.image(tx, ty, 'tochaT2').setOrigin(.5, 1).setDepth(ty); this.obstaculos.push({ x: tx, y: ty - 4, r: 7 }); }
  },

  criarTexturasAldeia(){
    if (this.textures.exists('ocaT2')) return;
    const g = this.add.graphics();
    const tex = (k, w, h, f) => { g.clear(); f(g); g.generateTexture(k, w, h); };
    tex('ocaT2', 112, 92, g2 => {   // oca: domo de palha com a porta escura
      g2.fillStyle(0x3a2a14, 1); g2.fillEllipse(56, 58, 112, 96);
      g2.fillStyle(0xb8903c, 1); g2.fillEllipse(56, 58, 106, 90);
      g2.fillStyle(0x9a7430, 1); for (let i = 0; i < 6; i++) g2.fillEllipse(56, 26 + i*11, 96 - Math.abs(i - 2)*14, 5);
      g2.fillStyle(0xd8b25a, 1); g2.fillEllipse(44, 30, 30, 10);
      g2.fillStyle(0x1a1208, 1); g2.fillRoundedRect(44, 60, 24, 32, { tl: 12, tr: 12, bl: 0, br: 0 });
      g2.fillStyle(0x6a4a20, 1); g2.fillRect(0, 88, 112, 4);
    });
    tex('ocaRuinaT2', 112, 50, g2 => {   // oca destruída: palha queimada e paus caídos
      g2.fillStyle(0x1c1410, 1); g2.fillEllipse(56, 34, 108, 30);
      g2.fillStyle(0x3a2a1a, 1); for (let i = 0; i < 9; i++) g2.fillRect(10 + i*10, 22 + (i % 3)*5, 18, 4);
      g2.fillStyle(0x6a4a2a, 1); g2.fillRect(20, 14, 6, 26); g2.fillRect(80, 10, 6, 30);
      g2.fillStyle(0xff8a3a, .6); g2.fillCircle(40, 30, 3); g2.fillCircle(70, 26, 2);
    });
    tex('caldeiraoT2', 96, 60, g2 => {   // caldeirão preto, com a borda grossa (a frente: esconde as pernas de quem está dentro)
      g2.fillStyle(0x0e0c10, 1); g2.fillEllipse(48, 30, 96, 60);
      g2.fillStyle(0x24222a, 1); g2.fillEllipse(48, 32, 88, 54);
      g2.fillStyle(0x3a3842, 1); g2.fillEllipse(34, 26, 30, 14);
      g2.fillStyle(0x0e0c10, 1); g2.fillRect(0, 0, 96, 12);
      g2.fillStyle(0x4a4852, 1); g2.fillRoundedRect(2, 2, 92, 10, 5);
      g2.fillStyle(0x6ab0c0, .5); g2.fillEllipse(30, 6, 20, 4); g2.fillEllipse(64, 7, 16, 3);
    });
    tex('plataformaT2', 128, 92, g2 => {   // plataforma de madeira (com pernas) e a lenha embaixo
      g2.fillStyle(0x3a2410, 1); g2.fillRect(8, 30, 10, 62); g2.fillRect(110, 30, 10, 62); g2.fillRect(60, 30, 8, 62);
      g2.fillStyle(0x6a4424, 1); g2.fillRect(0, 22, 128, 14); g2.fillStyle(0x8a5a30, 1); for (let x = 2; x < 128; x += 14) g2.fillRect(x, 23, 12, 11);
      g2.fillStyle(0x4a2e16, 1); g2.fillRect(22, 76, 84, 8); g2.fillRect(30, 70, 70, 6);
    });
    tex('escadaT2', 30, 74, g2 => {
      g2.fillStyle(0x4a2e16, 1); g2.fillRect(2, 0, 5, 74); g2.fillRect(23, 0, 5, 74);
      g2.fillStyle(0x8a5a30, 1); for (let y = 6; y < 74; y += 11) g2.fillRect(2, y, 26, 4);
    });
    tex('circuloRitualT2', 200, 112, g2 => {
      g2.lineStyle(7, 0x6a0e0e, .85); g2.strokeEllipse(100, 56, 188, 100);
      g2.lineStyle(3, 0xb02020, .9); g2.strokeEllipse(100, 56, 170, 88);
      g2.lineStyle(2, 0xb02020, .7); for (let k = 0; k < 5; k++) { const a = k*Math.PI*2/5 - Math.PI/2, b = a + Math.PI*4/5; g2.lineBetween(100 + Math.cos(a)*82, 56 + Math.sin(a)*42, 100 + Math.cos(b)*82, 56 + Math.sin(b)*42); }
      g2.fillStyle(0xe8e0d0, 1); for (let k = 0; k < 6; k++) { const a = k*Math.PI/3; g2.fillCircle(100 + Math.cos(a)*94, 56 + Math.sin(a)*50, 5); g2.fillStyle(0x1a1410, 1); g2.fillCircle(98 + Math.cos(a)*94, 55 + Math.sin(a)*50, 1.2); g2.fillCircle(102 + Math.cos(a)*94, 55 + Math.sin(a)*50, 1.2); g2.fillStyle(0xe8e0d0, 1); }
    });
    tex('tochaT2', 14, 46, g2 => { g2.fillStyle(0x4a2e16, 1); g2.fillRect(5, 12, 4, 34); g2.fillStyle(0xff8a2a, 1); g2.fillEllipse(7, 8, 12, 16); g2.fillStyle(0xffe07a, 1); g2.fillEllipse(7, 10, 6, 9); });
    tex('facaT2', 22, 8, g2 => { g2.fillStyle(0x3a2410, 1); g2.fillRect(0, 2, 8, 4); g2.fillStyle(0xd8dde2, 1); g2.fillTriangle(8, 0, 22, 4, 8, 8); });
    tex('lancaT2', 46, 6, g2 => { g2.fillStyle(0x6a4424, 1); g2.fillRect(0, 2, 36, 2); g2.fillStyle(0xc8ccd2, 1); g2.fillTriangle(34, 0, 46, 3, 34, 6); g2.fillStyle(0xb02020, 1); g2.fillRect(30, 1, 3, 4); });
    g.destroy();
  },

  // ---------- estado ----------
  // this.t2.aldeia = { fase, yone, kaiser, cacique, mascara, erik, ocas: [vivas], ... }
  ehAldeia(){ return this.area === 'aldeia' && this.t2 && this.t2.etapa === 'aldeia' && this.t2a; },

  // Começa (ou recomeça, depois de morrer) a parte da aldeia: o Yone amarrado, o Kaiser no caldeirão, o grupo na carroça.
  iniciarAldeia(recomeco, semPrender){
    const t2 = this.t2; t2.etapa = 'aldeia';
    this.limparAldeia();
    const v = this.t2a = { fase: 'chegada', feito: {}, calor: 0, tCalor: 0, tFala: 0, ocas: [], figs: [], objs: [], erik: null, mortes: 0, tYone: 0 };
    this.area = 'aldeia'; this.ajustarCamera(); this.rastroLider = []; this.desenharNoite && this.desenharNoite();
    const [cx, cy] = px(A.carroca.x, A.carroca.y);
    this.posicionarGrupo(cx + 70, cy + 10, 46);
    // a carroça capotada, o Gordão e os homens cogumelo (ficam esperando)
    v.objs.push(this.add.image(cx, cy + 8, 'carrocaQuebrada').setOrigin(.5, .9).setAngle(-12).setDepth(cy + 8));
    this.obstaculos.push(v.obstCarroca = { x: cx, y: cy - 4, r: 30 });
    v.figs.push(this.figurante('boxeador1', cx - 40, cy + 40), this.figurante('cogumelo1', cx - 70, cy + 10), this.figurante('cogumelo2', cx - 60, cy + 44));
    // o Erik vem junto (e ajuda com o arco)
    v.erik = { x: cx + 30, y: cy + 50, r: 12, tFlecha: 1.5, b: new HeroiSprite(this, 'erikSemCapuz', cx + 30, cy + 50, 0xffffff) };
    v.erik.b.atualizar(0, { anda: false, ang: 0, golpe: -1 });
    // o Yone amarrado na árvore e o Kaiser no caldeirão
    if (!semPrender) { this.prenderNaAldeia('yone'); this.prenderNaAldeia('kaiser'); }
    // as ocas e os primeiros canibais (parados até o grupo entrar na aldeia)
    for (const [ox, oy] of A.ocas) {
      const [x, y] = px(ox, oy), e = this.adicionarInimigo('oca', 'aldeia', x, y + 30);
      this.tweens.killTweensOf(e.s); e.s.setScale(1).setOrigin(.5, .9); e.semContato = true; e.semRespawn = true; e.tNasce = 3 + Math.random()*4; e.sb.setVisible(false);
      v.ocas.push(e);
    }
    for (let i = 0; i < 5; i++) { const a = i*1.26; this.novoCanibal(px(A.centro.x + Math.cos(a)*7, A.centro.y + Math.sin(a)*6)); }
    this.musicaForcada = 'aldeia';
    $('missao').textContent = 'Siga os canibais pela trilha até a aldeia';
    if (recomeco) this.faixa('A invasão da aldeia recomeçou!', 3000);
    this.estado = 'jogando';
  },

  limparAldeia(){
    const v = this.t2a; if (!v) return;
    for (const e of [...this.inimigos]) if (e.zona === 'aldeia') { if (e.kind === 'cacique') { this.limparAvisosCacique(e); if (e.aura) e.aura.destroy(); } this.removerInimigo(e); }
    v.figs.forEach(f => f.destruir()); v.objs.forEach(o => o.destroy && o.destroy());
    if (v.erik) v.erik.b.destruir();
    if (v.corpoErik) v.corpoErik.destruir();
    if (v.obstCarroca) this.obstaculos = this.obstaculos.filter(o => o !== v.obstCarroca);
    if (v.mascaraSpr) v.mascaraSpr.destroy();
    if (v.cordas) v.cordas.destroy();
    if (v.fogo) v.fogo.destroy();
    for (const k of ['yone', 'kaiser']) { const q = this.quemE(k); if (q) { q.p.preso = null; q.p.mascara = false; if (this.jogadores) this.jogadores[q.idx].ausente = false; q.boneco.c.setAngle(0).setVisible(true); } }
    this.t2a = null;
  },

  prenderNaAldeia(id){
    const q = this.quemE(id); if (!q) return;
    const v = this.t2a, p = q.p;
    if (this.jogadores) this.jogadores[q.idx].ausente = true;   // ninguém mira em quem está preso (e ele não anda)
    p.preso = id === 'yone' ? 'arvore' : 'caldeirao'; p.morto = false; p.vida = Math.max(p.vida, q.h.vida*.6); p.kx = p.ky = 0; p.tarefa = null;
    const [x, y] = id === 'yone' ? px(A.arvoreYone.x, A.arvoreYone.y + 1.1) : px(A.caldeirao.x, A.caldeirao.y - .9);
    p.x = x; p.y = y; q.boneco.c.setPosition(x, y).setAngle(0).setVisible(true);
    if (id === 'yone') v.cordas = v.cordas || this.add.graphics();
    else if (v.fogo) v.fogo.start();
    else {
      // o fogo embaixo do caldeirão
      const [cx, cy] = px(A.caldeirao.x, A.caldeirao.y);
      v.fogo = this.add.particles(cx, cy + 22, 'faisca', { speed: { min: 20, max: 70 }, angle: { min: 250, max: 290 }, lifespan: 700, frequency: 45, scale: { start: 1.4, end: 0 }, tint: [0xff6a1a, 0xffc43a, 0xff2a1a] }).setDepth(cy - 38);
    }
  },

  soltarNaAldeia(id){
    const q = this.quemE(id); if (!q || !q.p.preso) return;
    const v = this.t2a, p = q.p;
    p.preso = null; if (this.jogadores) this.jogadores[q.idx].ausente = false;
    if (id === 'yone') { if (v.cordas) v.cordas.clear(); p.y += 26; }
    else { const [ex, ey] = px(A.escada.x - 1.4, A.escada.y + .6); p.x = ex; p.y = ey; if (v.fogo) v.fogo.stop(); }
    p.invul = 1.5; q.boneco.c.setPosition(p.x, p.y).setDepth(p.y);
    this.texto(p.x, p.y - 70, id === 'yone' ? 'Valeu! Agora é a minha vez.' : 'TÁ QUENTE, TÁ QUENTE, TÁ QUENTE!', '#ffd34d');
    som('missao');
  },

  // ---------- canibais ----------
  novoCanibal([x, y], cacique){
    const C = cacique ? CACIQUE : CANIBAL;
    const e = this.adicionarInimigo('canibal', 'aldeia', x, y);
    e.vida = e.max = Math.round(C.vida*(e.multGrupo || 1)); e.M = { ...e.M, nome: cacique ? 'Cacique' : 'Canibal', dano: C.dano, vel: C.vel };
    e.kind = cacique ? 'cacique' : 'canibal'; e.C = C; e.semContato = true; e.semRespawn = true; e.tAtk = 1 + Math.random(); e.tLanca = 2 + Math.random()*3;
    e.s.setAlpha(0); e.sb.setVisible(false);
    e.boneco = new HeroiSprite(this, cacique ? 'cacique' : 'canibal', x, y, 0xffffff); e.ang = Math.PI; e.arma = ITENS.lancaFerro;
    if (cacique) e.r = 14;
    return e;
  },

  // Movimento dos canibais (e da oca, que não anda). Devolve true (velocidade em e.vCan).
  movimentoCanibal(e, dt, dx, dy, d){
    e.vCan = [0, 0];
    if (e.tipo === 'oca' || e.caido || !this.t2a || this.t2a.fase === 'chegada') return true;
    if (e.kind === 'cacique') return this.movimentoCacique(e, dt, dx, dy, d);
    const p = this.p, C = e.C, ang = Math.atan2(dy, dx);
    e.ang = ang; e.tAtk -= dt; e.tLanca -= dt; e.golpeT = Math.max(0, (e.golpeT || 0) - dt);
    e.hostil = this.agora;   // (os aliados do computador sempre revidam)
    if (e.fase === 'preparando') {
      e.tFase -= dt; e.boneco.corpo.setTint(Math.floor(e.tFase*16) % 2 ? 0xffd34d : 0xffffff);
      if (e.tFase <= 0) {
        e.fase = null; e.boneco.corpo.clearTint(); e.golpeT = .2;
        if (d < (C.alcance || 58) + 6) { if (this.tomarDano(C.dano, e)) som('acerto'); } else this.texto(e.x, e.y - 60, 'Errou!', '#c9d4d8');
      }
      return true;
    }
    if (d > 46) { const [ux, uy] = this.rumo(e, p.x, p.y, dt); e.vCan = [ux*e.M.vel, uy*e.M.vel]; }
    if (e.tAtk <= 0 && d < (C.alcance || 58)) { e.fase = 'preparando'; e.tFase = C.preparo; e.tAtk = C.intervalo[0] + Math.random()*(C.intervalo[1] - C.intervalo[0]); }
    else if (e.kind === 'canibal' && e.tLanca <= 0 && d > CANIBAL.lanca[0] && d < CANIBAL.lanca[1] && this.visao(e.x, e.y, p.x, p.y, null)) {   // de longe, às vezes arremessa a lança
      e.tLanca = 5 + Math.random()*4;
      const g = this.add.graphics().setDepth(90002);
      this.projCogumelo.push({ x: e.x + Math.cos(ang)*18, y: e.y - 20 + Math.sin(ang)*12, vx: Math.cos(ang)*CANIBAL.velLanca, vy: Math.sin(ang)*CANIBAL.velLanca, vida: 1.4, dano: Math.round(C.dano*.8), de: e, g, cor: 0xb02020, kind: 'lanca', ang });
      som('lancar'); e.golpeT = .2;
    }
    return true;
  },

  // ---------- o cacique (chefe) ----------
  // Todos os heróis (e os aliados do computador) que a função `dentro(p)` pegar levam `dano`.
  acertarHeroisAldeia(e, dano, dentro){
    const bate = () => { const p = this.p; if (!p.morto && dentro(p)) this.tomarDano(Math.round(dano*(e.multGrupo || 1)), e); };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, bate)); else bate();
  },
  limparAvisosCacique(e){ (e.avisos || []).forEach(o => o.destroy()); e.avisos = []; },

  movimentoCacique(e, dt, dx, dy, d){
    const p = this.p, C = e.C, ang = Math.atan2(dy, dx);
    e.golpeT = Math.max(0, (e.golpeT || 0) - dt); e.hostil = this.agora;
    e.tAtk -= dt; e.tEspecial = (e.tEspecial ?? 2.5) - dt; e.tGrito = (e.tGrito ?? 0) - dt;
    const rapido = e.tFuria > 0 ? C.grito.vel : 1; e.tFuria = Math.max(0, (e.tFuria || 0) - dt);
    if (e.aura) e.aura.setPosition(e.x, e.y - 24).setVisible(e.tFuria > 0);
    const pisca = (cor) => e.boneco.corpo.setTint(Math.floor(e.tFase*16) % 2 ? cor : 0xffffff);
    // grito de guerra: na metade da vida (e depois de tempos em tempos), chama canibais e fica mais rápido
    if (!e.fase && e.vida < e.max*C.grito.a && e.tGrito <= 0) {
      e.tGrito = C.grito.cada; e.fase = 'grito'; e.tFase = .8; e.golpeT = .2;
      if (!e.furiaVista) { e.furiaVista = true; $('chefe').classList.add('furia'); $('nomeChefe').textContent = 'Cacique (furioso)'; }
      this.texto(e.x, e.y - 90, 'GRITO DE GUERRA!', '#ff4d4d'); som('rugido'); this.cameras.main.shake(500, .012);
      return true;
    }
    switch (e.fase) {
      case 'grito': {
        e.tFase -= dt; pisca(0xff4d4d);
        if (e.tFase <= 0) {
          e.fase = null; e.boneco.corpo.clearTint(); e.tFuria = C.grito.dur;
          if (!e.aura) e.aura = this.add.image(e.x, e.y - 24, 'luz').setTint(0xff3020).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6).setDepth(-9000);
          const ocas = (this.t2a.ocas || []).filter(o => !o.morto).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y));
          for (let k = 0; k < C.grito.canibais; k++) {
            const o = ocas[k % Math.max(1, ocas.length)], [cx, cy] = o ? [o.x, o.y + 26] : [e.x + (k ? 60 : -60), e.y + 40];
            const n = this.novoCanibal([cx, cy]); n.tAtk = 1.2; this.particulas.setParticleTint(0x8a6a3a); this.particulas.explode(8, cx, cy);
          }
        }
        return true;
      }
      case 'preparando': {   // combo de lança: três estocadas seguidas
        e.tFase -= dt; pisca(0xffd34d);
        if (e.tFase <= 0) {
          e.boneco.corpo.clearTint(); e.golpeT = .18; som('lancar');
          if (d < C.alcance + 8) this.tomarDano(Math.round(C.dano*(e.multGrupo || 1)), e); else this.texto(e.x, e.y - 60, 'Errou!', '#c9d4d8');
          e.nCombo = (e.nCombo || 1) - 1;
          if (e.nCombo > 0) { e.tFase = C.combo.entre; e.vCan = [Math.cos(ang)*120, Math.sin(ang)*120]; }   // (avança um pouco a cada estocada)
          else e.fase = null;
        }
        return true;
      }
      case 'preparandoDash': {   // investida: mira, a faixa vermelha mostra o caminho
        e.tFase -= dt; pisca(0xff3030);
        if (e.tFase <= 0) {
          this.limparAvisosCacique(e); e.boneco.corpo.clearTint();
          e.fase = 'investindo'; e.tFase = C.investida.dur; e.atingidos = new Set(); som('vento');
        }
        return true;
      }
      case 'investindo': {
        e.tFase -= dt; const I = C.investida;
        e.vCan = [Math.cos(e.angDash)*I.vel, Math.sin(e.angDash)*I.vel]; e.ang = e.angDash; e.golpeT = .2;
        if (Math.random() < .5) { this.particulas.setParticleTint(0xb08a5a); this.particulas.explode(2, e.x, e.y); }
        const bate = () => { const q = this.p, k = this.jogAtivo || 0; if (!q.morto && !e.atingidos.has(k) && Math.hypot(q.x - e.x, q.y - e.y) < I.largura) { e.atingidos.add(k); this.tomarDano(Math.round(I.dano*(e.multGrupo || 1)), e); } };
        if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, bate)); else bate();
        if (e.tFase <= 0) { e.fase = null; e.tAtk = .6; }
        return true;
      }
      case 'chuva': {   // chuva de lanças: círculos vermelhos no chão, depois as lanças caem
        e.tFase -= dt; pisca(0xffa030);
        if (e.tFase <= 0) {
          e.fase = null; e.boneco.corpo.clearTint();
          const R = C.chuva.raio, pts = e.alvosChuva || [];
          this.limparAvisosCacique(e); this.cameras.main.shake(260, .008); som('impacto');
          for (const [x, y] of pts) {
            const l = this.add.image(x, y - 300, 'lancaFerro').setRotation(Math.PI/2 + Math.PI/4).setDepth(90003).setScale(1.4);
            this.tweens.add({ targets: l, y: y - 10, duration: 160, onComplete: () => { l.destroy(); this.particulas.setParticleTint(0x8a6a3a); this.particulas.explode(8, x, y); } });
          }
          this.time.delayedCall(170, () => { if (e.boneco && !e.caido) this.acertarHeroisAldeia(e, C.chuva.dano, q => pts.some(([x, y]) => Math.hypot(q.x - x, q.y - y) < R)); });
        }
        return true;
      }
    }
    // escolhe um ataque especial de tempos em tempos (de longe, a investida ou a chuva; de perto, às vezes a chuva também)
    if (e.tEspecial <= 0 && this.visao(e.x, e.y, p.x, p.y, null)) {
      e.tEspecial = (C.espera[0] + Math.random()*(C.espera[1] - C.espera[0]))/rapido;
      if (d > 120 && Math.random() < .55) {
        e.fase = 'preparandoDash'; e.tFase = C.investida.aviso/rapido; e.angDash = ang;
        const L = C.investida.vel*C.investida.dur;
        this.limparAvisosCacique(e);
        e.avisos = [this.add.rectangle(e.x + Math.cos(ang)*L/2, e.y + Math.sin(ang)*L/2, L, C.investida.largura*2, 0xff2020, .16).setStrokeStyle(3, 0xff3030, .9).setRotation(ang).setDepth(-8300)];
        this.texto(e.x, e.y - 80, '!', '#ff4d4d'); som('aviso');
      } else {
        e.fase = 'chuva'; e.tFase = C.chuva.aviso/rapido;
        const heroes = (this.jogadores ? this.heroisVivos().map(i => this.dadosJogador(i).p) : [p]).filter(q => !q.morto);
        const pts = heroes.map(q => [q.x, q.y]);
        while (pts.length < C.chuva.n) { const q = heroes[Math.floor(Math.random()*heroes.length)] || p; pts.push([q.x + (Math.random() - .5)*220, q.y + (Math.random() - .5)*160]); }
        e.alvosChuva = pts; this.limparAvisosCacique(e);
        e.avisos = pts.map(([x, y]) => this.add.circle(x, y, C.chuva.raio, 0xff2020, .16).setStrokeStyle(3, 0xff3030, .9).setDepth(-8300));
        this.texto(e.x, e.y - 80, 'CHUVA DE LANÇAS!', '#ffa030'); som('aviso'); e.golpeT = .3;
      }
      return true;
    }
    // senão: corre atrás do herói e ataca com o combo
    if (d > 46) { const [ux, uy] = this.rumo(e, p.x, p.y, dt); e.vCan = [ux*e.M.vel*rapido, uy*e.M.vel*rapido]; }
    if (e.tAtk <= 0 && d < C.alcance) { e.fase = 'preparando'; e.tFase = C.preparo/rapido; e.nCombo = C.combo.golpes; e.tAtk = (C.intervalo[0] + Math.random()*(C.intervalo[1] - C.intervalo[0]))/rapido + C.combo.golpes*C.combo.entre; }
    return true;
  },

  // Um canibal caiu (ou uma oca foi destruída). Chamado por matar (src/sistemas/inimigos.js), no contexto de quem bateu.
  caiuNaAldeia(e){
    const v = this.t2a;
    if (e.tipo === 'oca') {
      e.morto = true; e.s.clearTint().setTexture('ocaRuinaT2').setOrigin(.5, .7); e.vida = 0;
      this.particulas.setParticleTint(0xff8a3a); this.particulas.explode(30, e.x, e.y - 30); this.cameras.main.shake(300, .008); som('explosao');
      this.texto(e.x, e.y - 80, 'Oca destruída!', '#ffd34d'); this.ganharXp(e.M.xp);
      const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
      if (v) v.objs.push(e.s);
      e.sb.destroy();
      return;
    }
    if (e.kind === 'cacique') {   // o cacique não morre: cai no chão (e a máscara dele sai voando para o Yone)
      this.limparAvisosCacique(e); if (e.aura) { e.aura.destroy(); e.aura = null; } $('chefe').classList.remove('furia');
      e.caido = true; e.vida = 1; e.boneco.c.setAngle(90); e.boneco.corpo.setTint(0x8a8a9a);
      const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
      e.sb.destroy(); e.s.destroy();
      if (v) { v.cacique = e; this.cenaMascara(this._matouErik ? 'Erik' : this.h.nome); }
      return;
    }
    e.caido = true; e.morto = true;
    this.particulas.setParticleTint(0xb02020); this.particulas.explode(14, e.x, e.y - 14); som('inimigoMorre');
    this.ganharXp(e.M.xp); this.soltarMoedas && this.soltarMoedas(e); this.registrarAbate && this.registrarAbate('canibal');
    e.boneco.c.setAngle(90); e.boneco.corpo.setTint(0x8a8a9a);
    this.tweens.add({ targets: e.boneco.c, alpha: 0, duration: 900, delay: 1200, onComplete: () => e.boneco.destruir() });
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    e.s.destroy(); e.sb.destroy();
    // o primeiro canibal que o Yone derruba: ele pega a lança
    if (v && this.heroiId === 'yone' && !v.lancaYone && !this._matouErik) {
      v.lancaYone = true;
      const arma = 'lancaFerro';
      if (!this.temItem(arma)) this.receberItem(arma, true);
      const k = this.itens.findIndex(it => it && it.id === arma); if (k >= 0) this.slot = k;
      this.texto(this.p.x, this.p.y - 80, 'Essa lança é minha agora.', '#ffd34d');
      this.desenharItens && this.desenharItens(); if (this.desenharItensJ2) this.desenharItensJ2();
    }
  },

  // ---------- tarefas: desamarrar o Yone e tirar o Kaiser do caldeirão ----------
  pontoTarefa(k){ const [x, y] = k === 'yone' ? px(A.arvoreYone.x + .2, A.arvoreYone.y + 2.4) : px(A.escada.x - 1.1, A.escada.y + .4); return { x, y, raio: k === 'yone' ? 56 : 46 }; },
  tarefaPendente(k){ const v = this.t2a; return !!(v && v.fase === 'resgate' && !v.feito[k] && this.quemE(k) && this.quemE(k).p.preso); },
  comecarTarefa(k){
    const p = this.p; if (!this.tarefaPendente(k) || p.preso || p.tarefa) return;
    p.tarefa = { k, t: 0 };
    this.texto(p.x, p.y - 64, k === 'yone' ? 'Desamarrando...' : 'Subindo a escada...', '#ffd34d');
  },
  // tarefa de cada herói (humano ou aliado), a cada quadro
  atualizarTarefas(dt){
    const v = this.t2a;
    const lista = this.jogadores ? this.jogadores.map((_, i) => ({ i, d: this.dadosJogador(i) })) : [{ i: 0, d: this }];
    for (const { d } of lista) {
      const p = d.p, tf = p.tarefa; if (!tf) continue;
      const pt = this.pontoTarefa(tf.k);
      if (p.morto || !this.tarefaPendente(tf.k) || Math.hypot(p.x - pt.x, p.y - pt.y) > pt.raio + 18) { p.tarefa = null; continue; }
      tf.t += dt;
      const f = Math.min(1, tf.t/TEMPO_TAREFA), by = p.y - 74;
      this.barras.fillStyle(0x0b141a, .9).fillRect(p.x - 22, by, 44, 7); this.barras.fillStyle(0xffd34d, 1).fillRect(p.x - 21, by + 1, 42*f, 5);
      if (tf.t >= TEMPO_TAREFA) {
        p.tarefa = null; v.feito[tf.k] = true;
        this.soltarNaAldeia(tf.k);
        if (v.feito.yone && v.feito.kaiser) this.time.delayedCall(800, () => this.comecarLutaCacique());
      }
    }
  },

  // Aliado do computador: a tarefa dele (desamarrar o Yone ou tirar o Kaiser), ou null. Chamado por src/sistemas/bots.js.
  // A divisão é feita uma vez por quadro: cada tarefa vai para o aliado livre mais perto (sem dois na mesma).
  tarefaBotAldeia(){
    const v = this.t2a; if (!this.ehAldeia() || v.fase !== 'resgate' || this.p.preso) return null;
    if (v.tDivisao !== this.agora) { v.tDivisao = this.agora; v.divisao = this.dividirTarefas(); }
    const k = v.divisao[this.jogAtivo];
    if (!k || (this.p.tarefa && this.p.tarefa.k !== k)) { if (this.p.tarefa) this.p.tarefa = null; }
    if (!k) return null;
    return { ...this.pontoTarefa(k), k };
  },
  dividirTarefas(){
    const res = {}, L = (this.jogadores || []).map((j, i) => ({ i, j, d: this.dadosJogador(i) }));
    // quem joga e já está fazendo uma tarefa fica com ela
    const ocupadas = new Set(L.filter(o => !o.j.bot && o.d.p.tarefa).map(o => o.d.p.tarefa.k));
    const tarefas = ['yone', 'kaiser'].filter(k => this.tarefaPendente(k) && !ocupadas.has(k));
    const livres = L.filter(o => o.j.bot && !o.d.p.preso && !o.d.p.morto && !o.j.ausente);
    // quem já começou continua (não troca no meio)
    for (const o of livres) { const tf = o.d.p.tarefa; if (tf && tarefas.includes(tf.k) && !Object.values(res).includes(tf.k)) res[o.i] = tf.k; }
    const pares = [];
    for (const k of tarefas) { if (Object.values(res).includes(k)) continue; const pt = this.pontoTarefa(k);
      for (const o of livres) if (!res[o.i] && o.d.heroiId !== k) pares.push({ k, i: o.i, dist: Math.hypot(pt.x - o.d.p.x, pt.y - o.d.p.y) }); }
    pares.sort((a, b) => a.dist - b.dist);
    for (const pr of pares) if (!res[pr.i] && !Object.values(res).includes(pr.k)) res[pr.i] = pr.k;
    return res;
  },

  // ---------- a cada quadro ----------
  atualizarAldeia(dt){
    const v = this.t2a; if (!this.ehAldeia()) return;
    // bonecos dos canibais
    for (const e of this.inimigos) if (e.tipo === 'canibal' && e.boneco) {
      e.boneco.c.setPosition(e.x, e.y).setDepth(e.y);
      e.boneco.atualizar(dt, { anda: Math.hypot(...(e.vCan || [0, 0])) > 5, vel: e.M.vel, ang: e.ang ?? Math.PI, golpe: e.golpeT > 0 ? 1 - e.golpeT/.2 : -1, arma: e.arma });
      if (e.flash > 0) e.boneco.corpo.setTintFill(0xffffff); else if (e.fase !== 'preparando') e.boneco.corpo.clearTint();
      e.hostil = this.agora;
    }
    for (const e of v.ocas) if (!e.morto) e.hostil = this.agora;
    // os presos ficam no lugar; o Yone com as cordas, o Kaiser esquentando
    const qy = this.quemE('yone'), qk = this.quemE('kaiser');
    if (qy && qy.p.preso) {
      const p = qy.p, [x, y] = px(A.arvoreYone.x, A.arvoreYone.y + 1.1); p.x = x; p.y = y; p.kx = p.ky = 0; qy.boneco.c.setPosition(x, y).setDepth(y);
      v.cordas.clear().lineStyle(3, 0xc8a060, 1).lineBetween(x - 13, y - 30, x + 13, y - 26).lineBetween(x - 13, y - 20, x + 13, y - 16).lineBetween(x - 12, y - 10, x + 12, y - 8);
      v.cordas.setDepth(y + 5);
    }
    if (qk && qk.p.preso) {
      const p = qk.p, [x, y] = px(A.caldeirao.x, A.caldeirao.y - .9); p.x = x; p.y = y; p.kx = p.ky = 0; qk.boneco.c.setPosition(x, y).setDepth(this.caldeiraoAldeia.depth - 1);
      if (v.fase === 'resgate') {
        v.calor += dt; v.tCalor -= dt;
        if (v.tCalor <= 0) { v.tCalor = 1; p.vida = Math.max(Math.round(qk.h.vida*.25), p.vida - 2); }   // esquenta: perde vida, mas não morre
        v.tFala -= dt;
        if (v.tFala <= 0) { v.tFala = 6; this.texto(x, y - 80, ['TÁ ESQUENTANDO!', 'ME TIRA DAQUI!', 'EU NÃO SOU SOPA!'][Math.floor(Math.random()*3)], '#ff8f4a'); }
        if (Math.random() < dt*4) { this.particulas.setParticleTint(0xbfe8ff); this.particulas.explode(1, x + (Math.random() - .5)*60, y - 18); }
      }
    }
    // a máscara no rosto do Yone
    if (v.mascaraSpr && qy) {
      const de = Math.cos(qy.p.ang || 0) >= 0 ? 1 : -1, costas = Math.sin(qy.p.ang || 0) < -.6;
      v.mascaraSpr.setPosition(qy.p.x + de*2, qy.p.y - 33).setDepth(qy.p.y + 3).setVisible(!costas && qy.boneco.c.visible && !qy.p.morto).setFlipX(de < 0);
    }
    this.atualizarErik(dt);
    if (this.estado !== 'jogando') return;
    this.atualizarTarefas(dt);
    // o grupo chega na aldeia
    // (se quem joga é o Kaiser ou o Yone, presos, vale a chegada dos aliados)
    const soltos = (this.jogadores ? this.jogadores.map((_, i) => i) : [0]).filter(i => !this.dadosJogador(i).p.preso && (!this.jogadores || !this.jogadores[i].ausente));
    const quemConta = this.humanos().some(i => !this.dadosJogador(i).p.preso) ? this.humanos().filter(i => !this.dadosJogador(i).p.preso) : soltos;
    if (v.fase === 'chegada' && quemConta.some(i => this.dadosJogador(i).p.x > (A.entrada.x - 1)*T)) { this.cenaChegadaAldeia(); return; }
    if (v.fase === 'chegada') return;
    // canibais saindo das ocas
    const vivos = this.inimigos.filter(e => e.tipo === 'canibal' && !e.caido && e.kind === 'canibal').length;
    for (const o of v.ocas) {
      if (o.morto) continue;
      o.tNasce -= dt;
      if (o.tNasce <= 0) { o.tNasce = NASCER[0] + Math.random()*(NASCER[1] - NASCER[0]); if (vivos < MAX_CANIBAIS) { const c = this.novoCanibal([o.x, o.y + 26]); c.tAtk = 1.5; this.particulas.setParticleTint(0x8a6a3a); this.particulas.explode(8, o.x, o.y); } }
    }
    // o Yone caiu na luta (só uma vez): o Erik se sacrifica no círculo do ritual
    if (qy && !v.erikFoi && (v.fase === 'luta' || v.fase === 'ocas') && !qy.p.preso) {
      v.tYone += dt;
      const ocasVivas = v.ocas.filter(o => !o.morto).length;
      if (qy.p.morto || qy.p.vida <= 0 || (v.fase === 'ocas' && ocasVivas <= 3) || v.tYone > 90) { this.cenaYoneCai(); return; }
    }
    // tudo destruído: hora de voltar para a carroça
    if (v.fase === 'ocas' && v.erikFoi && !v.ocas.some(o => !o.morto) && !this.inimigos.some(e => e.tipo === 'canibal' && !e.caido)) {
      v.fase = 'volta'; this.musicaForcada = null; som('missao');
      this.faixa('A aldeia caiu! Voltem para a carroça.', 4000); $('missao').textContent = 'Volte para a carroça';
    }
    if (v.fase === 'volta' && this.humanos().some(i => this.dadosJogador(i).p.x < (A.entrada.x - 2)*T)) this.cenaFaca();
  },

  // O Erik acompanha o grupo de longe e atira flechas nos canibais.
  atualizarErik(dt){
    const v = this.t2a, E = v.erik; if (!E || E.morto) return;
    if (E.fixo) { E.b.c.setPosition(E.x, E.y).setDepth(E.y); return; }
    const lider = this.humanos().map(i => this.dadosJogador(i).p).find(q => !q.preso && !q.morto) || this.dadosJogador(0).p;
    const d = Math.hypot(lider.x - E.x, lider.y - E.y);
    let anda = false, ang = E.ang || 0;
    if (d > 110 && this.estado === 'jogando') { const [ux, uy] = this.rumo(E, lider.x, lider.y, dt); E.x += ux*150*dt; E.y += uy*150*dt; anda = true; ang = Math.atan2(uy, ux); }
    if (d > 900) { E.x = lider.x - 60; E.y = lider.y + 30; }
    E.tFlecha -= dt;
    if (this.estado === 'jogando' && v.fase !== 'chegada' && E.tFlecha <= 0) {
      const alvo = this.inimigos.filter(e => e.tipo === 'canibal' && !e.caido && Math.hypot(e.x - E.x, e.y - E.y) < 320).sort((a, b) => Math.hypot(a.x - E.x, a.y - E.y) - Math.hypot(b.x - E.x, b.y - E.y))[0];
      if (alvo) {
        E.tFlecha = 1.6; ang = Math.atan2(alvo.y - E.y, alvo.x - E.x);
        const fl = this.add.image(E.x, E.y - 20, 'flechaHeroi').setRotation(ang).setDepth(90001); som('flecha');
        this.tweens.add({ targets: fl, x: alvo.x, y: alvo.y - 20, duration: Math.hypot(alvo.x - E.x, alvo.y - E.y)/.6, onComplete: () => {
          fl.destroy(); if (!alvo.caido && this.inimigos.includes(alvo)) this.ferirInimigoPor(alvo, 8);
        } });
      }
    }
    E.ang = ang; E.b.c.setPosition(E.x, E.y).setDepth(E.y); E.b.atualizar(dt, { anda, vel: 150, ang, golpe: -1 });
  },

  // Dano que não vem de um herói (a flecha do Erik): sem área segura, sem combo.
  ferirInimigoPor(e, dano){
    e.vida -= dano; e.flash = .12; this.texto(e.x, e.y - 50, String(dano), '#c8ffb0'); som('acerto');
    if (e.vida <= 0) { this._matouErik = true; try { this.matar(e); } finally { this._matouErik = false; } }
  },

  // ---------- setas verdes ----------
  alvosAldeia(){
    const v = this.t2a; if (!v || this.area !== 'aldeia') return [];
    if (v.fase === 'chegada') { const [x, y] = px(A.entrada.x + 2, A.estrada); return [{ x, y }]; }
    if (v.fase === 'resgate') return ['yone', 'kaiser'].filter(k => this.tarefaPendente(k) && this.heroiId !== k).map(k => this.pontoTarefa(k));
    if (v.fase === 'luta') { const c = this.inimigos.find(e => e.kind === 'cacique' && !e.caido); return c ? [{ x: c.x, y: c.y }] : []; }
    if (v.fase === 'ocas') return v.ocas.filter(o => !o.morto).map(o => ({ x: o.x, y: o.y + 20 }));
    if (v.fase === 'volta') { const [x, y] = px(A.carroca.x + 2, A.estrada); return [{ x, y }]; }
    return [];
  },

  // ---------- cenas ----------
  cenaChegadaAldeia(){
    const v = this.t2a; v.fase = 'resgate';
    this.rodarCena(async c => {
      const cam = this.cameras.main, [ax, ay] = px(A.arvoreYone.x, A.arvoreYone.y), [kx, ky] = px(A.caldeirao.x, A.caldeirao.y);
      cam.stopFollow(); cam.pan(ax + 60, ay + 40, 900, 'Sine.easeInOut'); await c.espera(950);
      await c.fala(this.falaDe(['lucas', 'xeno', 'gatovei']), 'Ali! O Yone tá amarrado naquela árvore!');
      cam.pan(kx - 40, ky, 900, 'Sine.easeInOut'); await c.espera(950);
      await c.fala(this.falaDe(['gatovei', 'lucas', 'xeno']), 'E o Kaiser... eles botaram o Kaiser num CALDEIRÃO!');
      await c.fala(NOME('kaiser'), 'TIRA EU DAQUI! A ÁGUA TÁ ESQUENTANDO!');
      await c.fala(NOME('yone'), '...Eu ainda tô amarrado. Alguém?');
      await c.fala(this.falaDe(['xeno', 'lucas', 'gatovei']), 'Um desamarra o Yone, outro sobe a escada do caldeirão. O resto segura os canibais!');
      await c.fala('Erik', 'Eu cubro vocês com o arco. Vão!');
      cam.pan(this.p.x, this.p.y, 600); await c.espera(620);
      cam.startFollow(this.boneco.c, true, .12, .12);
    }).then(() => {
      $('missao').textContent = 'Desamarre o Yone (árvore) e tire o Kaiser do caldeirão (escada)';
      const preso = ['yone', 'kaiser'].includes(this.heroiPrincipal ? this.heroiPrincipal() : this.heroiId);
      this.faixa(preso ? 'Você está preso! Os outros vão te salvar.' : 'Fique 5 segundos perto da árvore (Yone) ou da escada (Kaiser) para salvá-los. Os canibais não param de sair das ocas!', 6000);
    });
  },

  // nome do primeiro herói da lista que está no grupo e solto (para as falas fazerem sentido com qualquer herói)
  falaDe(ids){ for (const id of ids) { const q = this.quemE(id); if (q && !q.p.preso) return NOME(id); } return NOME(ids[0]); },

  comecarLutaCacique(){
    const v = this.t2a; if (!v || v.fase !== 'resgate') return;
    v.fase = 'luta';
    const [x, y] = px(A.ocas[1][0], A.ocas[1][1] + 2.2);
    const e = this.novoCanibal([x, y], true); e.tAtk = 2;
    this.particulas.setParticleTint(0xffffff); this.particulas.explode(20, x, y - 20); this.cameras.main.shake(400, .01); som('rugido');
    this.texto(x, y - 90, 'O CACIQUE!', '#ff4d4d');
    $('nomeChefe').textContent = 'Cacique'; $('chefe').classList.remove('furia'); $('chefe').classList.add('on'); this.chefeHud = e;
    $('missao').textContent = 'Derrote o cacique';
    this.faixa('O Kaiser e o Yone estão livres! O cacique entrou na luta.', 4500);
  },

  // O cacique caiu: a máscara treme e voa para a mão do Yone.
  cenaMascara(quemDerrubou){
    const v = this.t2a; v.fase = 'ocas';
    $('chefe').classList.remove('on'); this.chefeHud = null;
    const cac = v.cacique, qy = this.quemE('yone');
    this.rodarCena(async c => {
      await c.espera(500);
      const m = this.add.image(cac.x, cac.y - 26, 'mascaraCacique').setDepth(90010).setScale(1.2);
      this.tweens.add({ targets: m, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 12 });
      await c.fala(quemDerrubou, 'Ei... a máscara dele tá... tremendo?');
      if (qy) {
        await new Promise(ok => this.tweens.add({ targets: m, x: qy.p.x + 12, y: qy.p.y - 26, angle: 720, duration: 700, ease: 'Sine.easeInOut', onComplete: ok }));
        som('magia'); this.cameras.main.flash(200, 255, 255, 255);
        await c.fala(NOME('yone'), '...Ela veio sozinha pra minha mão.');
        this.tweens.add({ targets: m, x: qy.p.x, y: qy.p.y - 33, duration: 300 }); await c.espera(320);
        m.destroy();
        qy.p.mascara = true; v.mascara = true;
        v.mascaraSpr = this.add.image(qy.p.x, qy.p.y - 33, 'mascaraCacique').setScale(.62);
        this.particulas.setParticleTint(0xff3a3a); this.particulas.explode(24, qy.p.x, qy.p.y - 30);
        await c.fala(NOME('yone'), 'Eu sinto... uma força estranha. Mais forte. Mais certeiro.');
        await c.fala(this.falaDe(['lucas', 'gatovei', 'xeno']), 'Isso foi muito sinistro. Mas usa isso a nosso favor!');
      } else m.destroy();
    }).then(() => {
      $('missao').textContent = 'Destrua as ocas e acabe com os canibais';
      this.faixa('Máscara do cacique: o Yone ganhou +30% de dano e de acerto, e +10% de crítico. Agora, destruam as ocas!', 5000);
    });
  },

  // Salva o Yone de morrer de verdade (a cena do Erik toma conta). Chamado por tomarDano (src/sistemas/jogador.js).
  salvarYoneAldeia(p){
    const v = this.t2a; if (!this.ehAldeia() || v.erikFoi || this.heroiId !== 'yone' || !(v.fase === 'luta' || v.fase === 'ocas')) return false;
    p.vida = 1; this.time.delayedCall(10, () => this.cenaYoneCai());
    return true;
  },

  // O Yone cai no meio da luta e o Erik troca a própria vida pela dele, no círculo do ritual.
  cenaYoneCai(){
    const v = this.t2a; if (v.erikFoi) return; v.erikFoi = true;
    const qy = this.quemE('yone'); if (!qy) return;
    const E = v.erik, [rx, ry] = px(A.ritual.x, A.ritual.y);
    this.rodarCena(async c => {
      const cam = this.cameras.main, p = qy.p;
      for (const e of this.inimigos) if (e.tipo === 'canibal') { e.fase = null; if (e.boneco) e.boneco.corpo.clearTint(); }
      // uma lança vem de trás e acerta o Yone
      const lanca = this.add.image(p.x - 260, p.y - 30, 'lancaT2').setDepth(90010).setScale(1.3);
      cam.stopFollow(); cam.pan(p.x, p.y, 500); await c.espera(400);
      await new Promise(ok => this.tweens.add({ targets: lanca, x: p.x - 8, duration: 260, onComplete: ok }));
      lanca.destroy(); som('acerto'); cam.shake(400, .02); cam.flash(150, 200, 0, 0);
      p.vida = 0; p.morto = true; if (this.jogadores) this.jogadores[qy.idx].ausente = true;   // (caído, sem túmulo: a história cuida dele)
      qy.boneco.c.setAngle(90); if (v.mascaraSpr) v.mascaraSpr.setVisible(false);
      this.texto(p.x, p.y - 70, 'YONE!!', '#ff4d4d');
      await c.espera(700);
      await c.fala(this.falaDe(['kaiser', 'lucas', 'gatovei']), 'YONE! NÃO!');
      await c.fala(this.falaDe(['xeno', 'gatovei', 'lucas']), 'Ele não tá respirando...');
      await c.fala('Erik', '...Aquele círculo no chão. Eu já vi isso antes, no Reino Yoru.');
      await c.fala('Erik', 'É um ritual de troca. Uma vida por outra.');
      // o Erik anda até o círculo
      E.fixo = true;
      cam.pan(rx, ry, 700);
      await this.andarAte(E.b, E, rx, ry, 110);
      E.b.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 });
      await c.fala(this.falaDe(['lucas', 'kaiser', 'gatovei']), 'Erik... o que você vai fazer?');
      await c.fala('Erik', 'Eu não consegui salvar a minha filha. Pelo menos isso eu consigo fazer.');
      await c.fala('Erik', 'Se um dia vocês passarem pelo Reino Yoru... procurem ela. O nome dela é Lia.');
      // o corte
      cam.shake(500, .02); cam.flash(300, 180, 0, 0); som('corte');
      this.particulas.setParticleTint(0xb00000); this.particulas.explode(30, E.x, E.y - 30);
      this.texto(E.x, E.y - 80, '...', '#ff4d4d');
      E.b.c.setAngle(-90); E.morto = true;
      const brilho = this.add.image(rx, ry, 'luz').setTint(0xff2020).setBlendMode(Phaser.BlendModes.ADD).setScale(.4).setAlpha(0).setDepth(-89980);
      this.tweens.add({ targets: brilho, alpha: .9, scale: 3.2, duration: 900, yoyo: true });
      await c.espera(1200); brilho.destroy();
      await c.fala(this.falaDe(['gatovei', 'xeno', 'lucas']), 'ERIK!!');
      // o Yone volta
      cam.pan(p.x, p.y, 600); await c.espera(650);
      this.particulas.setParticleTint(0xff4040); this.particulas.explode(30, p.x, p.y - 20); som('cura');
      p.morto = false; p.vida = qy.h.vida; p.invul = 2; if (this.jogadores) this.jogadores[qy.idx].ausente = false;
      qy.boneco.c.setAngle(0);
      await c.espera(500);
      await c.fala(NOME('yone'), '*cof* *cof*... O que... aconteceu?');
      await c.fala(this.falaDe(['kaiser', 'xeno', 'lucas']), 'O Erik... deu a vida dele pela sua.');
      await c.fala(NOME('yone'), '...Então vamos fazer valer a pena. Acabem com essas ocas.');
      cam.startFollow(this.boneco.c, true, .12, .12);
      v.corpoErik = E.b; v.erik = null;   // o corpo fica no círculo
    });
  },

  // Voltando para a carroça: o cacique, do chão, joga uma faca no Yone. Depois: o Litch, o chifre e o Erik de volta.
  cenaFaca(){
    const v = this.t2a; if (v.fase !== 'volta') return; v.fase = 'fim';
    const qy = this.quemE('yone'), cac = v.cacique, [rx, ry] = px(A.ritual.x, A.ritual.y);
    this.rodarCena(async c => {
      const cam = this.cameras.main, p = qy ? qy.p : this.p;
      this.posicionarGrupo((A.entrada.x - 3)*T, A.estrada*T + 16, 50);
      if (qy) { qy.p.x = (A.entrada.x - 1)*T; qy.p.y = A.estrada*T + 30; qy.boneco.c.setPosition(qy.p.x, qy.p.y); }
      // o cacique se arrastou até o círculo
      if (cac) { cac.x = rx + 20; cac.y = ry + 6; cac.boneco.c.setPosition(cac.x, cac.y).setAngle(90).setVisible(true); }
      cam.stopFollow(); cam.pan(rx, ry, 800); await c.espera(850);
      await c.fala('Cacique', '...Grrr... vocês... não saem daqui... inteiros...');
      // a faca
      const faca = this.add.image(cac ? cac.x : rx, (cac ? cac.y : ry) - 14, 'facaT2').setDepth(90010).setScale(1.4);
      faca.setRotation(Math.atan2(p.y - faca.y, p.x - faca.x));
      cam.pan(p.x, p.y, 500);
      await new Promise(ok => this.tweens.add({ targets: faca, x: p.x, y: p.y - 22, duration: 520, onComplete: ok }));
      faca.destroy(); som('acerto'); cam.shake(500, .025); cam.flash(200, 200, 0, 0);
      if (qy) { qy.boneco.c.setAngle(90); qy.p.morto = true; if (this.jogadores) this.jogadores[qy.idx].ausente = true; }
      if (v.mascaraSpr) v.mascaraSpr.setVisible(false);
      await c.espera(700);
      await c.fala(this.falaDe(['gatovei', 'lucas', 'xeno']), 'NÃO! DE NOVO NÃO!');
      // alguém acaba com o cacique, em cima do círculo
      await c.fala(this.falaDe(['kaiser', 'lucas', 'xeno']), 'Esse desgraçado ainda tava vivo!');
      cam.pan(rx, ry, 500); await c.espera(550);
      cam.shake(400, .02); som('impacto'); this.particulas.setParticleTint(0xffffff); this.particulas.explode(24, cac ? cac.x : rx, cac ? cac.y : ry);
      if (cac) { this.tweens.add({ targets: cac.boneco.c, alpha: .4, duration: 600 }); }
      const brilho = this.add.image(rx, ry, 'luz').setTint(0xff2020).setBlendMode(Phaser.BlendModes.ADD).setScale(.4).setAlpha(0).setDepth(-89980);
      this.tweens.add({ targets: brilho, alpha: .8, scale: 3, duration: 700, yoyo: true, onComplete: () => brilho.destroy() });
      await c.espera(900);
      // o lugar infernal: todo mundo vê
      await this.visaoLitch(c);
      // de volta: o Yone acorda, com um chifre
      if (qy) {
        this.t2.chifre = true; qy.boneco.porChifre(true);
        qy.p.morto = false; qy.p.vida = qy.h.vida; if (this.jogadores) this.jogadores[qy.idx].ausente = false;
        qy.boneco.c.setAngle(0);
        this.particulas.setParticleTint(0x8a0000); this.particulas.explode(30, qy.p.x, qy.p.y - 30);
      }
      cam.pan(p.x, p.y, 500); await c.espera(550);
      await c.fala(this.falaDe(['gatovei', 'lucas', 'xeno']), 'YONE?! Você tava morto! E isso aí na sua cabeça é um... CHIFRE?!');
      await c.fala(this.falaDe(['kaiser', 'xeno', 'lucas']), 'O que aconteceu com você?');
      await c.fala(NOME('yone'), 'Eu fiz um acordo. Com um tal de Litch.');
      await c.fala(NOME('yone'), 'Ele me devolveu a vida. Em troca, agora eu sou... meio demônio. E o corpo dele, quando ele precisar.');
      await c.fala(this.falaDe(['lucas', 'gatovei', 'xeno']), 'MEIO O QUÊ?!');
      await c.fala(NOME('yone'), '...Depois eu explico. Ou não.');
      // o Erik se levanta
      const Eb = v.corpoErik;
      if (Eb) {
        cam.pan(Eb.c.x, Eb.c.y, 600); await c.espera(650);
        this.tweens.add({ targets: Eb.c, angle: 0, duration: 500 }); som('cura'); await c.espera(600);
        Eb.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 });
      }
      await c.fala(this.falaDe(['gatovei', 'lucas', 'xeno']), 'VOCÊ NÃO TINHA CORTADO O PESCOÇO?!');
      await c.fala('Erik', 'Vocês mataram o cacique EM CIMA do círculo do ritual. A troca se desfez e eu voltei, seus imbecis.');
      await c.fala('Erik', 'Eu tava no céu, idiotas! Tinha até música!');
      await c.fala(this.falaDe(['kaiser', 'xeno', 'lucas']), '...Então ninguém morreu?');
      await c.fala(this.falaDe(['xeno', 'kaiser', 'lucas']), 'Ninguém morreu.');
      await c.fala(this.falaDe(['gatovei', 'lucas', 'xeno']), 'HAHAHA! Hoje foi o dia mais estranho da minha vida!');
      await c.fala(this.falaDe(['lucas', 'gatovei', 'xeno']), 'Vamos sair desse lugar antes que alguém morra de novo.');
      // de volta à carroça
      cam.fadeOut(700, 0, 0, 0); await c.espera(750);
      const [cx, cy] = px(A.carroca.x, A.carroca.y);
      this.posicionarGrupo(cx + 70, cy + 10, 46);
      if (Eb) { Eb.c.setPosition(cx + 40, cy + 50); }
      v.objs.forEach(o => { if (o.texture && o.texture.key === 'carrocaQuebrada') o.setAngle(0).setTexture('carroca'); });
      cam.centerOn(cx + 30, cy + 10); cam.fadeIn(700, 0, 0, 0); await c.espera(700);
      await c.fala('Gordão', 'Vocês demoraram! Desvirei a carroça sozinho, tá? De nada.');
      await c.fala('Cogumelo 1', 'O Yone tá com um chifre?!');
      await c.fala('Cogumelo 2', 'E o arqueiro tá todo sujo de sangue?!');
      await c.fala('Erik', 'Longa história.');
      if (qy) {
        await c.fala(NOME('yone'), '...A máscara. Ela saiu do meu rosto sozinha.');
        await c.fala(NOME('yone'), 'Não encaixa mais. É como se ela não quisesse mais ficar comigo.');
        qy.p.mascara = false; if (v.mascaraSpr) { v.mascaraSpr.destroy(); v.mascaraSpr = null; }
        this.comJogador(qy.idx, () => { if (!this.armaduras.includes('mascaraCacique')) this.armaduras.push('mascaraCacique'); });
        if (!this.jogadores) { if (!this.armaduras.includes('mascaraCacique')) this.armaduras.push('mascaraCacique'); }
        this.faixa('A Máscara do cacique foi para as armaduras do Yone... mas não dá para vestir.', 4500);
      }
      await c.fala('Gordão', 'Todo mundo pra dentro. O Robson tá esperando.');
      cam.fadeOut(1200, 0, 0, 0); await c.espera(1300);
      this.limparAldeia();
      this.musicaForcada = null; $('missao').textContent = '';
      this.t2.etapa = 'porto'; this.t2.porto = { fase: 'inicio' };   // a viagem continua: os bois, a muralha e o porto (src/sistemas/porto.js)
      this.salvar('vila');
      if (this.modoDev && this.devAcao === 't2Aldeia') { this.devConcluido(); return; }   // (modo dev: o teste da aldeia acaba aqui)
      this.time.delayedCall(30, () => this.comecarArcoPorto());
    });
  },

  // O Yone acorda num lugar infernal, ao lado do Litch. (Todos veem.)
  async visaoLitch(c){
    const cam = this.cameras.main, vw = cam.worldView, cx = vw.centerX, cy = vw.centerY;
    cam.fadeOut(500, 120, 0, 0); await c.espera(550);
    const objs = [];
    const fundo = this.add.rectangle(cx, cy, vw.width + 400, vw.height + 400, 0x1a0204, 1).setDepth(95500); objs.push(fundo);
    const chao = this.add.graphics().setDepth(95501); objs.push(chao);
    chao.fillStyle(0x3a0608, 1).fillRect(cx - vw.width, cy + 40, vw.width*2, vw.height);
    for (let i = 0; i < 18; i++) { chao.fillStyle(i % 2 ? 0xff4a10 : 0xffa020, .5).fillTriangle(cx - vw.width/2 + i*60, cy + 40, cx - vw.width/2 + i*60 + 30, cy + 40 - 30 - (i % 3)*14, cx - vw.width/2 + i*60 + 60, cy + 40); }
    const fogo = this.add.particles(cx, cy + 60, 'faisca', { x: { min: -vw.width/2, max: vw.width/2 }, speedY: { min: -120, max: -40 }, lifespan: 1600, frequency: 30, scale: { start: 1.2, end: 0 }, tint: [0xff3a10, 0xffa020] }).setDepth(95502); objs.push(fogo);
    const yone = new HeroiSprite(this, 'yone', cx - 90, cy + 50, 0xffffff); yone.c.setDepth(95503).setAngle(90).setScale(1.5); objs.push({ destroy: () => yone.destruir() });
    const litch = new HeroiSprite(this, 'litch', cx + 110, cy + 60, 0xffffff); litch.c.setDepth(95503); litch.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 }); litch.c.setScale(2.6);   // (a escala depois do atualizar) objs.push({ destroy: () => litch.destruir() });
    const aura = this.add.image(cx + 110, cy - 10, 'luz').setTint(0xff2020).setBlendMode(Phaser.BlendModes.ADD).setScale(2.4).setAlpha(.5).setDepth(95502); objs.push(aura);
    this.musicaForcada = 'aquele';
    cam.fadeIn(800, 0, 0, 0); await c.espera(900);
    this.tweens.add({ targets: yone.c, angle: 0, duration: 600 }); await c.espera(650);
    yone.atualizar(0, { anda: false, ang: 0, golpe: -1 }); yone.c.setScale(1.5);
    await c.fala(NOME('yone'), '...Onde eu tô? Que calor é esse?');
    await c.fala('Litch', 'Bem-vindo, Yone. Morrer duas vezes no mesmo dia... isso é um recorde até pra mim.');
    await c.fala(NOME('yone'), 'Quem é você?');
    await c.fala('Litch', 'Me chamam de Litch. E eu tenho uma proposta.');
    await c.fala('Litch', 'Eu te devolvo a vida. Em troca, você vira meio demônio... e o meu receptáculo.');
    await c.fala(NOME('yone'), 'Receptáculo?');
    await c.fala('Litch', 'Um corpo para eu usar quando eu precisar. Na maior parte do tempo, você nem vai lembrar que eu existo.');
    await c.fala(NOME('yone'), '...E se eu disser não?');
    await c.fala('Litch', 'Aí você fica aqui. Comigo. Para sempre.');
    await c.fala(NOME('yone'), '...');
    await c.fala(NOME('yone'), 'Fechado.');
    await c.fala('Litch', 'Excelente.');
    cam.flash(400, 255, 40, 40); cam.shake(600, .02); som('rugido');
    yone.porChifre(true);
    this.particulas.setParticleTint(0xff2020); this.particulas.explode(30, cx - 90, cy + 10);
    await c.espera(900);
    cam.fadeOut(600, 0, 0, 0); await c.espera(650);
    objs.forEach(o => o.destroy());
    this.musicaForcada = null;
    cam.fadeIn(600, 0, 0, 0);
  },

  // ---------- a viagem continua (depois do telão) e a carroça capota ----------
  async viagemCapotar(c, P, car, cavalo, sacode){
    const cam = this.cameras.main;
    const acelera = (vv, ms = 800) => new Promise(ok => this.tweens.add({ targets: P, vel: vv, duration: ms, onComplete: ok }));
    await acelera(240);
    await c.espera(1200);
    await c.fala(this.falaDe(['kaiser', 'lucas', 'xeno']), 'Ei, arqueiro. A gente nem sabe o seu nome.');
    await c.fala('Erik', '...Erik.');
    await c.fala('Erik', 'E me desculpem pelo negócio do museu. Eu não sou um deles. Nunca fui.');
    await c.fala('Erik', 'O Reino Yoru sequestrou a minha filha. Eu entrei pro grupo deles pra tentar chegar até ela.');
    await c.fala(this.falaDe(['xeno', 'lucas', 'kaiser']), '...Então a gente tem mais um motivo pra seguir em frente.');
    await c.espera(1400);
    await c.fala(this.falaDe(['gatovei']), 'Ô Gordão, você tá ocupando a carroça inteira! E Yone, para de bufar, parece um touro!');
    await c.fala('Gordão', 'Fala isso de novo, gato magrelo.');
    await c.fala(this.falaDe(['gatovei']), 'Eu só tô aliviando o clima! O clima tava pesado! Igual vocês dois!');
    await c.fala(NOME('yone'), '...Agora deu.');
    // a briga: o Yone e o Gordão vão pra cima do Gatovei e acabam batendo um no outro
    cam.shake(400, .01); som('soco');
    await c.fala('Gordão', 'AI! Yone, essa foi na MINHA cara!');
    await c.fala(NOME('yone'), 'Você que entrou na frente!');
    sacode.stop();
    const balanca = this.tweens.add({ targets: car, angle: { from: -6, to: 6 }, duration: 160, yoyo: true, repeat: -1 });
    cam.shake(900, .012); som('soco');
    await c.fala(this.falaDe(['lucas', 'xeno', 'kaiser']), 'PAREM! A carroça tá balançando demais!');
    await c.fala(this.falaDe(['gatovei']), 'Eles não vão parar, eles nunca param!');
    cam.shake(600, .02); som('soco');
    await c.espera(500);
    // capota
    balanca.stop();
    this.tweens.add({ targets: car, angle: 100, y: car.y + 30, duration: 500, ease: 'Quad.easeIn' });
    this.tweens.add({ targets: cavalo, x: cavalo.x + 200, alpha: 0, duration: 900 });
    som('explosao'); cam.shake(900, .03); cam.flash(250, 255, 255, 255);
    await acelera(0, 300);
    await c.espera(800);
    cam.fadeOut(600, 0, 0, 0); await c.espera(650);
  },

  // Depois da capotagem, na estrada perto da aldeia: dois canibais levam o Kaiser e o Yone para o mato.
  async sequestro(c){
    const cam = this.cameras.main;
    this.iniciarAldeia(false, true);
    this.estado = 'cena';
    const [cx, cy] = px(A.carroca.x, A.carroca.y);
    // por enquanto o Kaiser e o Yone estão caídos perto da carroça
    const qk = this.quemE('kaiser'), qy = this.quemE('yone');
    const caidos = [[qk, cx + 40, cy + 64], [qy, cx + 90, cy + 50]].filter(([q]) => q);
    for (const [q, x, y] of caidos) { q.boneco.c.setPosition(x, y).setAngle(90); if (this.jogadores) this.jogadores[q.idx].ausente = true; }
    for (const d of (this.jogadores || []).map((_, i) => this.dadosJogador(i))) if (!caidos.some(([q]) => q.boneco === d.boneco)) d.boneco.c.setAngle(90);
    cam.stopFollow(); cam.centerOn(cx + 60, cy + 20); cam.fadeIn(700, 0, 0, 0); await c.espera(800);
    await c.fala(this.falaDe(['lucas', 'xeno', 'gatovei']), '...Ugh. Todo mundo inteiro?');
    // dois canibais saem do mato
    const sx = cx + 160, sy = cy - 120;
    const c1 = this.figurante('canibal', sx, sy), c2 = this.figurante('canibal', sx + 40, sy + 10);
    await Promise.all(caidos.map(([q, x, y], k) => new Promise(ok => this.tweens.add({ targets: [k ? c2 : c1].map(s => s.c), x: x + 10, y: y - 6, duration: 700, onComplete: ok }))));
    await c.fala(this.falaDe(['gatovei', 'xeno', 'lucas']), 'Quem são esses?!');
    // levam os dois para o mato, para o leste
    const leva = caidos.map(([q], k) => { const s = k ? c2 : c1; return new Promise(ok => this.tweens.add({ targets: [s.c, q.boneco.c], x: `+=${520}`, y: `-=${40}`, duration: 1400, ease: 'Quad.easeIn', onComplete: ok })); });
    await Promise.all(leva);
    c1.destruir(); c2.destruir();
    for (const d of (this.jogadores || []).map((_, i) => this.dadosJogador(i))) d.boneco.c.setAngle(0);
    await c.fala(this.falaDe(['lucas', 'xeno', 'gatovei']), 'ELES LEVARAM O KAIRSER E O YONE!'.replace('KAIRSER', 'KAISER'));
    await c.fala('Cogumelo 1', 'A gente fica com a carroça! Vão atrás deles!');
    await c.fala('Gordão', 'Eu protejo os homens cogumelo. Corre!');
    // o Kaiser e o Yone vão para os lugares deles na aldeia
    this.prenderNaAldeia('yone'); this.prenderNaAldeia('kaiser');
    cam.startFollow(this.boneco.c, true, .12, .12);
    this.salvar('vila');
  },
};
