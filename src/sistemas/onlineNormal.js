import Phaser from 'phaser';
import { $ } from '../util.js';
import { REGRA } from '../regras.js';
import { som, ouvirSons } from '../audio/efeitos.js';
import { tocarMusica } from '../audio/musica.js';
import { HEROIS, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';
import { tecladoBot } from './bots.js';
import { diferencas, aplicarEspelho, suavizarEspelho, recortarEspelho } from './espelho.js';
import { meuId, enviarEntrada, ouvirEntradas, enviarTela, ouvirTela, limparTela, enviarResposta, ouvirRespostas, prepararSaidaNormal, mudarInfo } from '../nuvem/online.js';
import { sairDaSalaOnline, salaAtual } from '../ui/salaOnline.js';
import { toque, paraToque } from '../ui/toque.js';
import { conectarConvidado, esperarAnfitriao } from '../nuvem/p2p.js';

// Normal online: a história com até 5 pessoas, cada uma com um herói diferente.
// O ANFITRIÃO (quem criou a sala) roda o jogo de verdade: o mundo, os monstros, a história e o save são dele.
// Cada CONVIDADO vira um jogador do grupo no jogo do anfitrião (como o Jogador 2 do modo presencial),
// só que os botões chegam pela internet. O progresso dos convidados fica guardado no save do anfitrião, por herói.
// O convidado não roda a lógica do jogo: ele anda com o próprio herói na tela dele (para não sentir atraso),
// manda o que está apertando, e recebe do anfitrião o que está desenhado em volta (src/sistemas/espelho.js),
// a HUD do herói dele, as falas, os sons e a música.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// tela e botões: pela conexão direta (src/nuvem/p2p.js) vão mais vezes por segundo; pelo Firebase, menos
const ENVIO_TELA = .1, ENVIO_TELA_DIRETO = 1/20, ENVIO_ENT = 1/15, ENVIO_ENT_DIRETO = 1/30;
// botões do convidado -> teclas do jogador dele no jogo do anfitrião
const BOTOES = { atk: 'J', dash: 'DASH', esp: 'SPACE', cura: 'Q', e: 'E', f: 'F', z: 'Z', x: 'X', um: 'ONE', dois: 'TWO', tres: 'THREE', quatro: 'FOUR', agachar: 'SHIFT' };
const SEGURA = ['esp', 'cura', 'e', 'atk'];   // botões que contam enquanto estão apertados (bit a bit, nesta ordem)
// teclas do convidado (no computador dele) -> botões
const TECLAS_CONV = { atk: ['J', 'C'], dash: ['V'], esp: ['SPACE'], cura: ['Q'], e: ['E'], f: ['F'], z: ['Z'], x: ['X'], um: ['ONE'], dois: ['TWO'], tres: ['THREE'], quatro: ['FOUR'], agachar: ['SHIFT'], mochila: ['R'], mapa: ['M'] };
// partes da página que o convidado vê igual ao anfitrião
const DOM_ESPELHO = ['missao', 'missaoVila', 'chefe', 'faixa', 'dialogo', 'fim', 'flashTela', 'copiaSW'];
// campos do herói que o convidado controla sozinho (não vêm do anfitrião)
const LOCAIS = new Set(['x', 'y', 'ang', 'dashT', 'dvx', 'dvy', 'dashCd', 'kx', 'ky', 'agachado', 'agachadoLig', 'golpe', 'ux', 'uy', 'idx', 'ehJogador', 'r']);
const tecladoRemoto = () => tecladoBot();
// o que o convidado faz nos menus dele (mochila, equipamentos, lojas) e o anfitrião repete no herói dele
const OPS = ['vestirArmadura', 'guardarNaMochila', 'tirarDaMochila', 'moverItem', 'comprar', 'vender', 'pegarDoBau', 'guardarNoBau'];
const primitivo = v => v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string';

export const sistemaOnlineNormal = {
  ehConvidado(){ return !!(this.onlineNormal && this.onlineNormal.convidado); },
  ehAnfitriaoOnline(){ return !!(this.onlineNormal && this.onlineNormal.anfitriao); },
  // o jogador ativo (ou o i) é um convidado do Normal online?
  jogadorRemoto(i = this.jogAtivo){ return !!(this.onlineNormal && this.jogadores && this.jogadores[i] && this.jogadores[i].remoto); },
  menuLocalAberto(){ return !!(this.lojaAberta || this.diarioAberto || this.menuAtributos || this.minigameAberto || this.menuEquip || this.pausado || (this.conversa && this.conversa.particular) || (this.onlineNormal && this.onlineNormal.fala)); },

  // o que o convidado ativo está mandando (ex.: 'cel' = joga no celular, 'mo' = mira pelo mouse)
  entradaRemota(k){
    const O = this.onlineNormal; if (!O || !O.remotos) return undefined;
    const R = Object.values(O.remotos).find(r => r.idx === this.jogAtivo);
    return R && R.ent ? R.ent[k] : undefined;
  },
  // menus que o convidado ainda não abre pela internet
  bloquearMenuRemoto(){
    if (!this.jogadorRemoto()) return false;
    this.faixa('Esse menu abre na tela de quem está jogando com esse herói.', 2500);
    return true;
  },

  // =====================================================================
  // ANFITRIÃO
  // =====================================================================
  iniciarAnfitriaoNormal(cfg){
    const O = this.onlineNormal = { cod: cfg.cod, anfitriao: true, sess: Math.random().toString(36).slice(2, 8), remotos: {}, ent: {}, evs: [],
      tEnvio: 0, tObst: 0, obstVer: 0, obstAssin: '', pend: {}, nReq: 0, solta: [] };
    this.garantirJogadores();
    // o que acontece na tela e não é uma peça: partículas, câmera, sons
    const part = this.particulas, explode = part.explode.bind(part), tint = part.setParticleTint.bind(part);
    part.setParticleTint = t => { part._tintEsp = t; return tint(t); };
    part.explode = (n, x, y) => { O.evs.push(['p', n, Math.round(x), Math.round(y), part._tintEsp ?? 0xffffff]); return explode(n, x, y); };
    const cam = this.cameras.main;
    for (const [m, cod] of [['shake', 'cs'], ['flash', 'cf'], ['fadeOut', 'co'], ['fadeIn', 'ci']]) {
      const orig = cam[m].bind(cam);
      cam[m] = (...a) => { O.evs.push([cod, ...a.slice(0, 4).map(v => typeof v === 'number' ? v : 0)]); return orig(...a); };
    }
    ouvirSons(nome => { if (this.onlineNormal === O) O.evs.push(['s', nome]); });
    for (const [id, j] of Object.entries(cfg.jogadores || {})) if (id !== meuId) this.adicionarRemoto(id, j);
    O.entN = {};
    O.solta.push(ouvirEntradas(O.cod, e => { for (const [id, v] of Object.entries(e)) this.receberEntrada(id, v); }));
    O.solta.push(ouvirRespostas(O.cod, v => this.respostaConvidado(v)));
    this.events.on('postupdate', this.enviarTelas, this);
    // aba em segundo plano: o jogo continua para os convidados (um relógio num Web Worker não é congelado)
    try {
      O.relogio = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })));
      O.relogio.onmessage = () => { if (document.hidden && this.onlineNormal === O && this.sys.isActive()) this.game.loop.tick(); };
    } catch {}
    this.events.once('shutdown', () => {
      ouvirSons(null); this.events.off('postupdate', this.enviarTelas, this); this.mostrarMinigameAoVivo(null);
      if (O.relogio) O.relogio.terminate(); O.solta.forEach(f => { try { f(); } catch {} }); O.solta = [];
      for (const R of Object.values(O.remotos)) if (R.canal) R.canal.fechar(false);   // (a cena vai recomeçar e abrir de novo)
    });
    this.faixa(`Normal online: sala ${O.cod}. Os amigos entram com esse código.`, 4000);
    $('mmSala').textContent = 'Sala ' + O.cod;
  },

  // A lista de pessoas da sala mudou: entra quem chegou, sai quem saiu.
  salaNormalMudou(jog){
    const O = this.onlineNormal; if (!O) return;
    if (O.convidado) {   // o anfitrião saiu: acabou a sessão
      if (O.anfitriaoId && !jog[O.anfitriaoId]) { this.faixa('O anfitrião saiu. Voltando ao lobby...', 3000); this.time.delayedCall(2500, () => sairDaSalaOnline()); }
      return;
    }
    for (const [id, j] of Object.entries(jog)) if (id !== meuId && !(O.remotos[id] && !O.remotos[id].saiu)) this.adicionarRemoto(id, j);
    for (const id of Object.keys(O.remotos)) if (!jog[id] && !O.remotos[id].saiu) this.removerRemoto(id);
  },

  adicionarRemoto(id, j){
    const O = this.onlineNormal; this.garantirJogadores();
    const heroi = j.heroi, base = this.dadosJogador(0).p;
    let idx = this.jogadores.findIndex(x => x.remoto === id || (x.remotoAntes === id));
    if (idx < 0) idx = this.jogadores.findIndex(x => x.bot && x.heroiId === heroi);   // já era um aliado do computador: a pessoa assume
    if (idx >= 0) {
      const jg = this.jogadores[idx]; jg.bot = false; jg.humano = true; jg.remoto = id; jg.ausente = false; jg.teclas = tecladoRemoto();
      const d = this.dadosJogador(idx); d.boneco.c.setVisible(!d.p.morto);
    } else {
      const salvo = ((this.dadosSave && this.dadosSave.grupo) || {})[heroi];
      const h = { ...HEROIS[heroi] };
      if (salvo && salvo.atrib) Object.assign(h, salvo.atrib);
      if (salvo && salvo.skMax) h.sk = salvo.skMax;
      idx = this.jogadores.length;
      const x = base.x + Math.cos(idx*1.3)*44, y = base.y + Math.sin(idx*1.3)*30;
      const p = { ...base, x, y, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false, st: REGRA.staminaMax, descanso: null, morto: false, invul: 0,
        empurrao: null, tAtordoado: 0, cortante: null, energizado: false, carga: 0, curaT: 0, veneno: 0, refletir: 0, corteRapido: 0, berserk: 0, preciso: 0,
        dashT: 0, kx: 0, ky: 0, golpe: 0, recarga: 0, idx, ehJogador: true, agachadoLig: false, atkPendente: null };
      const cor = COR_SENKAI[SENKAI_DE[heroi]];
      const jg = { humano: true, remoto: id, p, h, heroiId: heroi, corSenkai: cor, boneco: new HeroiSprite(this, heroi, x, y, cor),
        seta: this.add.image(0, 0, 'seta').setOrigin(.5).setAlpha(.7).setTint(0xffd34d),
        itens: salvo ? (salvo.itens || []).map(i => i ? ITENS[i] || null : null) : [null, null, null], slot: null,
        mochila: [], tipoMochila: 'bolsa', armaduras: [], vestido: {}, tecnica: false, dashCortante: false, recargaTecnica: 0, barreiraK: null, bolaFora: null,
        nivel: 1, xp: 0, pontos: 0, ouro: 0, _anda: false, _vel: 0, teclas: tecladoRemoto(),
        gTec: this.add.graphics().setDepth(90000), arco: this.add.graphics().setDepth(90000), tFaiscaTec: 0 };
      if (salvo) for (const c of ['nivel', 'xp', 'pontos', 'ouro', 'mochila', 'tipoMochila', 'armaduras', 'vestido', 'tecnica', 'dashCortante']) if (salvo[c] !== undefined) jg[c] = salvo[c];
      while (jg.itens.length < 3) jg.itens.push(null);
      this.jogadores.push(jg);
      if (salvo && salvo.tumulo) this.comJogador(idx, () => this.mostrarTumulo(salvo.tumulo));   // as moedas que ele deixou (só ele vê)
    }
    if (O.remotos[id] && O.remotos[id].canal) O.remotos[id].canal.fechar(false);
    const R = O.remotos[id] = { id, idx, nome: j.nome || 'Amigo', est: { enviado: new Map() }, tp: 1, ult: null, cont: {}, dom: {}, ctl: 'h', q: 0, obstVer: -1, reqs: [], ent: null,
      g: 0, fila: [], tEnvio: 0 };
    limparTela(O.cod, id);
    // conexão direta com esse convidado (menos atraso); enquanto não abre, vai tudo pelo Firebase
    R.canal = conectarConvidado(O.cod, id, msg => this.mensagemDireta(R, msg), () => this.recomecarEnvio(R));
    this.faixa(`${j.nome || 'Um amigo'} entrou no grupo com o ${HEROIS[heroi].nome}!`, 3500); som('missao');
  },

  removerRemoto(id){
    const O = this.onlineNormal, R = O.remotos[id]; if (!R) return;
    R.saiu = true; delete O.remotos[id];
    if (R.canal) R.canal.fechar();
    delete O.ent[id]; delete O.entN[id];
    const jg = this.jogadores[R.idx];
    if (jg) {
      jg.remoto = null; jg.remotoAntes = id; jg.humano = false;
      if (this.grupoSegue || this.grupoFormado) { jg.bot = true; jg.teclas = tecladoBot(); }   // com o grupo formado, o herói vira aliado do computador
      else { jg.ausente = true; const d = this.dadosJogador(R.idx); d.boneco.c.setVisible(false); d.seta.setVisible(false); d.arco.clear(); }
    }
    for (const [req, pd] of Object.entries(O.pend)) if (pd.id === id) { delete O.pend[req]; this.usar(pd.idx); pd.ok(null); }
    this.faixa(`${R.nome} saiu da sala.`, 3000);
  },

  // Os botões e a posição de um convidado chegaram (pelo Firebase ou pela conexão direta): vale só a mais nova.
  receberEntrada(id, e){
    const O = this.onlineNormal; if (!O || !e) return;
    const n = e.n || 0;
    if (n && n <= (O.entN[id] || 0)) return;
    if (n) O.entN[id] = n;
    O.ent[id] = e;
  },
  // mensagem que chegou pela conexão direta
  mensagemDireta(R, msg){
    if (!this.onlineNormal || R.saiu) return;
    if (msg.t === 'ent') this.receberEntrada(R.id, msg.e);
    else if (msg.t === 'resp') this.respostaConvidado({ ...msg.v, de: R.id });
  },
  // a conexão direta abriu ou caiu: o convidado recebe tudo de novo pelo caminho novo
  recomecarEnvio(R){
    R.g++; R.est = { enviado: new Map() }; R.hAnt = null; R.dom = {}; R.obstVer = -1; R.mgVer = -1; R.tEnvio = 0;
  },

  // Começo de cada quadro: os botões e a posição de cada convidado.
  entradasRemotas(){
    const O = this.onlineNormal; if (!O || !O.anfitriao) return;
    for (const R of Object.values(O.remotos)) {
      const e = O.ent[R.id], d = this.dadosJogador(R.idx); if (!d) continue;
      const p = d.p, jg = this.jogadores[R.idx];
      const presoAqui = this.estado !== 'jogando' || p.morto || jg.ausente || !!p.empurrao || p.tAtordoado > 0;
      R.ctl = presoAqui ? 'h' : 'c';
      if (R.ult && Math.hypot(p.x - R.ult.x, p.y - R.ult.y) > 48) R.tp++;   // levado para outro lugar entre um quadro e outro (timers da cena)
      if (!e) { R.ult = { x: p.x, y: p.y }; continue; }
      R.ent = e;
      const k = d.teclas, c = e.c || {};
      if (!R.iniciado) { R.iniciado = true; R.cont = { ...c }; }   // (a contagem de antes desta cena não vira aperto)
      SEGURA.forEach((b, i) => { k[BOTOES[b]].isDown = !!(e.k & (1 << i)); });
      for (const [b, nome] of Object.entries(BOTOES)) {
        if ((c[b] || 0) > (R.cont[b] || 0)) k[nome]._justDown = true;
        R.cont[b] = c[b] || 0;
      }
      if (!presoAqui && e.ack === R.tp && typeof e.x === 'number') {
        // a posição chega ~20 vezes por segundo: em vez de pular de uma para a outra, o herói desliza até ela
        const dx = e.x - p.x, dy = e.y - p.y, dd = Math.hypot(dx, dy), kk = Math.min(1, (this.game.loop.delta || 16)/1000*18);
        if (dd > 160 || dd < .5) { p.x = e.x; p.y = e.y; } else { p.x += dx*kk; p.y += dy*kk; }
        p.ang = e.a;
      }
      R.ult = { x: p.x, y: p.y };
    }
  },

  // Fim de cada quadro: manda para cada convidado o que mudou.
  enviarTelas(){
    const O = this.onlineNormal; if (!O || !O.anfitriao || !this.jogadores) return;
    for (const R of Object.values(O.remotos)) {   // o jogo levou o herói do convidado para outro lugar (cena, portal, checkpoint): ele vai junto
      const p = this.dadosJogador(R.idx).p;
      if (R.ctl === 'c' && R.ult && Math.hypot(p.x - R.ult.x, p.y - R.ult.y) > 48) R.tp++;
      R.ult = { x: p.x, y: p.y };
    }
    const agora = this.time.now/1000;
    if (agora - O.tEnvio < ENVIO_TELA_DIRETO) return;
    O.tEnvio = agora;
    if (!Object.keys(O.remotos).length) { O.evs = []; return; }
    // cada convidado tem o seu ritmo (conexão direta: mais vezes por segundo); os efeitos esperam na fila dele
    const vez = [];
    for (const R of Object.values(O.remotos)) {
      R.fila.push(...O.evs);
      if (agora - R.tEnvio >= (R.canal && R.canal.aberto() ? ENVIO_TELA_DIRETO : ENVIO_TELA) - .005) { R.tEnvio = agora; vez.push(R); }
    }
    O.evs = [];
    if (!vez.length) return;
    // obstáculos (árvores cortadas, pedras novas...) para o convidado não esbarrar no que não existe mais
    if (agora - O.tObst > 1) {
      O.tObst = agora;
      const ativos = this.obstaculos.filter(o => o.ativo !== false);
      const assin = ativos.length + ':' + Math.round(ativos.reduce((s, o) => s + (o.x || o.x1 || 0) + (o.y || o.y1 || 0), 0));
      if (assin !== O.obstAssin) { O.obstAssin = assin; O.obstVer++; O.obstLista = ativos.map(o => o.ret ? [1, Math.round(o.x1), Math.round(o.y1), Math.round(o.x2), Math.round(o.y2)] : [0, Math.round(o.x), Math.round(o.y), Math.round(o.r)]); }
    }
    const dom = {}, conversaAqui = !!(this.conversa && this.conversa.particular);
    for (const id of DOM_ESPELHO) {
      const el = $(id); if (!el) continue;
      // (a conversa do anfitrião com um morador é só dele: na tela dos convidados a caixa fica fechada)
      const cls = id === 'dialogo' && conversaAqui ? el.className.replace(/\bon\b/g, '').trim() : el.className;
      dom[id] = [cls, el.style.cssText, el.innerHTML, el.dataset.pc || ''];   // pc: o texto sem as trocas do celular (cada um vê o do aparelho dele)
    }
    const cam = this.cameras.main, tema = this.temaMusica();
    this._missoesOn = this.comJogador(0, () => this.listaMissoes ? this.listaMissoes() : []);   // (para o diário dos convidados)
    const mov = { h: Math.round(this.hora*1000)/1000, nf: this.noiteForcada ? 1 : 0, ds: this.desabou ? 1 : 0, af: this.arenaFechada ? 1 : 0, sw: this.lutaSW ? 1 : 0, tr: this.arenaTrancada ? 1 : 0 };
    const cache = new Map();   // (cada peça da tela é descrita uma vez só, para todos os convidados)
    // onde está cada pessoa do grupo (para as setas na borda da tela de cada convidado)
    const grupo = this.jogadores.map((j, i) => ({ i, j, d: this.dadosJogador(i) })).filter(o => (o.i === 0 || o.j.remoto) && !o.d.p.morto)
      .map(o => [o.i, Math.round(o.d.p.x), Math.round(o.d.p.y), o.d.corSenkai || 0xffd34d]);
    for (const R of vez) {
      const d = this.dadosJogador(R.idx), p = d.p, e = R.ent || {};
      const cx = e.cx ?? p.x, cy = e.cy ?? p.y, vw = (e.vw || 1200)/2 + 420, vh = (e.vh || 800)/2 + 420;
      const pular = new Set([d.seta, d.arco]); if (R.ctl === 'c') pular.add(d.boneco.c);
      for (const o of this.pecasTumulosDeOutros(R.idx)) pular.add(o);   // cada um só vê o próprio túmulo (src/sistemas/tumulo.js)
      const dd = {};
      for (const [id, v] of Object.entries(dom)) { const s = v.join('\u0001'); if (R.dom[id] !== s) { R.dom[id] = s; dd[id] = v; } }
      const vis = diferencas(this, R.est, { x0: cx - vw, y0: cy - vh, x1: cx + vw, y1: cy + vh }, pular, cache);
      const hud = this.hudMudou(R, this.hudRemoto(R, d));
      const pacote = {
        s: O.sess, g: R.g, q: ++R.q, v: vis,
        h: hud, d: dd, e: R.fila, a: this.area, m: tema, c: R.ctl, x: Math.round(p.x*10)/10, y: Math.round(p.y*10)/10, tp: R.tp,
        cam: this.estado === 'cena' && !cam._follow ? [Math.round(cam.midPoint.x), Math.round(cam.midPoint.y)] : 0, mv: { ...mov, bx: this.boxe && this.boxe.p === p ? 1 : 0, ch: this.t2 && this.t2.chifre ? 1 : 0, tn: this.alguemForaDoTunel(p) ? 1 : 0 },
        r: R.reqs.length ? R.reqs : 0, gr: grupo.filter(g => g[0] !== R.idx).map(g => g.slice(1)),
      };
      if (R.evs && R.evs.length) { pacote.e = [...R.fila, ...R.evs]; R.evs = []; }
      R.fila = [];
      R.reqs = [];
      if (R.obstVer !== O.obstVer) { R.obstVer = O.obstVer; pacote.ob = O.obstLista; }
      if ((R.mgVer || 0) !== (O.mgVer || 0)) { R.mgVer = O.mgVer; pacote.mg = O.mgTela && O.mgTela.de !== R.id ? O.mgTela : 0; }
      if (!(R.canal && R.canal.enviar({ t: 'tela', p: pacote }))) enviarTela(O.cod, R.id, pacote);
    }
  },

  // Só o que mudou na HUD desde o último envio (a primeira vai inteira).
  hudMudou(R, H){
    const ant = R.hAnt; R.hAnt = H;
    if (!ant) return H;
    const d = {};
    for (const [k, v] of Object.entries(H)) {
      if (k === 'p') { const pd = {}; let n = 0; for (const [a, b] of Object.entries(v)) if (ant.p[a] !== b) { pd[a] = b; n++; } if (n) d.p = pd; }
      else if (JSON.stringify(v) !== JSON.stringify(ant[k])) d[k] = v;
    }
    return d;
  },

  // A HUD do convidado: o herói dele no jogo do anfitrião.
  hudRemoto(R, d){
    const p = d.p, pc = {};
    for (const [k, v] of Object.entries(p)) if (!LOCAIS.has(k) && primitivo(v)) pc[k] = v;
    pc.empurrado = !!p.empurrao;
    const h = d.h;
    return {
      p: pc, h: { vida: h.vida, sk: h.sk, F: h.F, I: h.I, V: h.V, C: h.C, R: h.R },
      it: d.itens.map(it => it && it.id), sl: d.slot, fl: d.flechas || 0, n: d.nivel, xp: d.xp, pt: d.pontos, o: d.ouro, tec: !!d.tecnica, dc: !!d.dashCortante,
      rt: d.recargaTecnica || 0, bf: d.bolaFora ? 1 : 0, bk: d.barreiraK ? Math.round(d.barreiraK.t*10)/10 : 0,
      f: { senkai: !!this.senkai, dash: !!this.dash, cura: !!this.cura, tutorial: this.tutorial || 0 },
      vel: this.comJogador(R.idx, () => this.velocidadeHeroi()), av: (this._avisosOn || [])[R.idx] || '',
      arm: d.armaduras, ve: d.vestido, mo: d.mochila, tm: d.tipoMochila,
      ms: this._missoesOn, ab: this.abates,
    };
  },

  // Efeito só na tela de um convidado (a tela piscando quando ele apanha, por exemplo). Devolve true se mandou.
  eventoDoRemoto(ev){
    if (!this.jogadorRemoto()) return false;
    const R = Object.values(this.onlineNormal.remotos).find(r => r.idx === this.jogAtivo); if (!R) return true;
    (R.evs = R.evs || []).push(ev); return true;
  },

  // Treinos com o Robson e pontos de atributo de um convidado: abrem na tela DELE; o anfitrião espera a resposta.
  // Devolve null se quem está ativo não é um convidado (aí o menu abre aqui mesmo).
  pedirAoConvidado(tipo, dados){
    if (!this.jogadorRemoto()) return null;
    const O = this.onlineNormal, idx = this.jogAtivo, R = Object.values(O.remotos).find(r => r.idx === idx); if (!R) return null;
    const req = ++O.nReq;
    R.reqs.push([req, tipo, dados]);
    return new Promise(ok => { O.pend[req] = { ok, idx, id: R.id }; });
  },
  // Aviso para o convidado abrir algo na tela dele, sem esperar resposta (ex.: uma loja).
  avisarConvidado(tipo, dados){
    const O = this.onlineNormal, R = O && Object.values(O.remotos).find(r => r.idx === this.jogAtivo);
    if (R) R.reqs.push([0, tipo, dados]);
  },

  respostaConvidado(v){
    const O = this.onlineNormal; if (!O) return;
    if (v.mgTela !== undefined) {   // tela do minigame de um convidado
      const R = O.remotos[v.de]; if (!R) return;
      this.mudarTelaMinigame(v.mgTela ? { ...v.mgTela, n: this.dadosJogador(R.idx).h.nome, de: v.de } : null);
      return;
    }
    if (v.op) {   // mudança nos menus do convidado: repete no herói dele
      const R = O.remotos[v.de], [nome, ...args] = v.op;
      if (!R || !OPS.includes(nome)) return;
      this._opRemota = true;
      try { this.comJogador(R.idx, () => this[nome](...args)); } catch (e) { console.warn(e); } finally { this._opRemota = false; }
      return;
    }
    const pd = O.pend[v.req]; if (!pd) return;
    delete O.pend[v.req];
    this.usar(pd.idx);   // a continuação (o que o treino ensina, por exemplo) vale para o herói do convidado
    pd.ok(v.v);
  },

  // Salvar: o progresso de cada convidado vai junto no save do anfitrião (por herói).
  dadosSaveGrupo(){
    if (!this.jogadores) return [];
    const L = [];
    this.jogadores.forEach((jg, i) => {
      if (i === 0 || jg.bot || !(jg.humano || jg.remotoAntes)) return;
      const d = this.dadosJogador(i), o = {};
      for (const c of ['nivel', 'xp', 'pontos', 'ouro', 'flechas', 'mochila', 'tipoMochila', 'armaduras', 'vestido', 'tecnica', 'dashCortante']) o[c] = d[c];
      o.itens = d.itens.map(it => it && it.id); o.atrib = { F: d.h.F, I: d.h.I, V: d.h.V, C: d.h.C }; o.skMax = d.h.sk;
      o.tumulo = this.dadosTumulo(d.tumulo);
      L.push({ heroi: d.heroiId, dados: o });
    });
    return L;
  },

  // Para recomeçar a cena (tentar de novo, checkpoint) sem perder a sala.
  paramsOnline(){
    const O = this.onlineNormal; if (!O || !O.anfitriao) return {};
    return { onlineNormal: { ...this.onlineNormalCfg, jogadores: { ...salaAtual().jogadores } } };
  },

  // Sair (pelo menu): o anfitrião encerra a sessão de todos.
  sairNormalOnline(){
    const O = this.onlineNormal;
    if (O && O.anfitriao) { this.salvar(); mudarInfo(O.cod, { estado: 'espera' }); }
    sairDaSalaOnline();
  },

  // =====================================================================
  // CONVIDADO
  // =====================================================================
  iniciarConvidadoNormal(cfg){
    const O = this.onlineNormal = { cod: cfg.cod, convidado: true, anfitriaoId: cfg.anfitriaoId, espelho: new Map(), sess: null, tp: 0, ctl: 'h', hx: null, hy: null,
      cont: {}, tEnt: 0, mus: null, cam: 0, vel: 150, solta: [], itStr: '', reqAtrib: null };
    $('palco').classList.add('convidado'); $('mmSala').textContent = 'Sala ' + O.cod;
    // o mundo daqui vira só o chão: tudo o que se mexe vem do anfitrião
    const manter = new Set([this.boneco.c, this.seta, this.arco, this.gTec, this.particulas, ...(this.chaoRT || []).filter(c => c.rt).map(c => c.rt)]);
    // (saem da lista de desenho, mas continuam existindo para o que ainda olha para eles, como o minimapa)
    for (const o of [...this.children.list]) if (!manter.has(o)) { if (o.setVisible) o.setVisible(false); o.espelhoLocal = true; this.children.remove(o); }
    for (const e of this.inimigos) { if (e.boneco) e.boneco.destruir(); }
    this.inimigos = []; this.chefe = null; this.interativos = []; this.moedasChao = []; this.macacos = [];
    this.tutorial = 3; $('missao').textContent = '';
    this.boneco.c.setVisible(false); this.seta.setVisible(false);
    this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
    // menus: o convidado mexe na tela dele e o anfitrião repete (src/sistemas/equipamentos.js, lojas.js)
    for (const n of OPS) { const orig = this[n]; this[n] = (...a) => { O.tOp = this.agora; this.responderAnfitriao({ op: [n, ...a] }); return orig.apply(this, a); }; }
    this.listaMissoes = () => O.missoes || [];   // diário: as missões do grupo vêm do anfitrião
    O.solta.push(ouvirTela(O.cod, pk => this.pacoteDoAnfitriao(pk)));
    // conexão direta com o anfitrião (src/nuvem/p2p.js): quando abre, a tela e os botões passam a ir por ela
    O.canal = esperarAnfitriao(O.cod, msg => { if (msg.t === 'tela') this.pacoteDoAnfitriao(msg.p); }, () => {});
    O.solta.push(() => O.canal.fechar());
    prepararSaidaNormal(O.cod);
    this.events.once('shutdown', () => { this.mostrarMinigameAoVivo(null); for (const n of [...OPS, 'listaMissoes']) delete this[n]; $('palco').classList.remove('convidado'); O.solta.forEach(f => { try { f(); } catch {} }); O.solta = []; });
    this.faixa('Conectando ao jogo do anfitrião...', 3000);
  },

  // Resposta para o anfitrião (menus, treinos, conversas): pela conexão direta, se estiver aberta.
  responderAnfitriao(v){
    const O = this.onlineNormal; if (!O) return;
    if (!(O.canal && O.canal.enviar({ t: 'resp', v }))) enviarResposta(O.cod, v);
  },

  pacoteDoAnfitriao(pk){
    const O = this.onlineNormal; if (!O || !O.convidado || !(this.sys.isActive() || this.sys.isPaused())) return;
    // g: muda quando o anfitrião troca o caminho (Firebase <-> conexão direta) e manda tudo de novo.
    // Pacote de um caminho antigo que chegou atrasado é ignorado.
    const g = pk.g || 0;
    if (pk.s === O.sess && g < (O.g || 0)) return;
    O.q = pk.q;
    if (pk.s !== O.sess || g !== (O.g || 0)) {   // o anfitrião recomeçou a cena (checkpoint, tentar de novo) ou trocou o caminho: tudo é mandado de novo
      for (const o of O.espelho.values()) o.destroy();
      O.espelho.clear(); O.sess = pk.s; O.g = g; O.hud = null; O.itStr = '';
    }
    aplicarEspelho(this, O.espelho, pk.v || {});
    // HUD
    if (pk.h) {   // (chega só o que mudou: junta com o que já tinha)
      const novo = pk.h, H = O.hud = O.hud || { p: {} };
      for (const [k, v] of Object.entries(novo)) { if (k === 'p') Object.assign(H.p, v); else H[k] = v; }
      if (H.it) {
      for (const [k, v] of Object.entries(novo.p || {})) this.p[k] = v;
      if (!this.menuAtributos) { Object.assign(this.h, H.h); this.pontos = H.pt; }
      const mexeu = this.agora - (O.tOp || -9) < .8;   // acabou de mexer na mochila: espera o anfitrião confirmar
      if (H.fl !== undefined) this.flechas = H.fl;
      const its = JSON.stringify([H.it, H.sl, H.mo, H.arm, H.ve, H.tm, H.o, H.fl]);
      if (its !== O.itStr && !mexeu) {
        O.itStr = its; this.itens = H.it.map(id => id ? ITENS[id] || null : null); this.slot = H.sl;
        this.armaduras = H.arm || []; this.vestido = H.ve || {}; this.mochila = H.mo || []; this.tipoMochila = H.tm || 'bolsa'; this.ouro = H.o;
        this.desenharItens();
        if (this.menuEquip) this.desenharEquipamentos();
        if (this.lojaAberta) this.desenharLoja($('lojaMsg').textContent);
      }
      O.missoes = H.ms || []; if (H.ab) this.abates = H.ab;
      this.nivel = H.n; this.xp = H.xp; this.tecnica = H.tec; this.dashCortante = H.dc; this.recargaTecnica = H.rt;
      this.bolaFora = H.bf ? {} : null; this.barreiraK = H.bk ? { t: H.bk } : null;
      this.senkai = H.f.senkai; this.dash = H.f.dash; this.cura = H.f.cura; this.tutorial = Math.max(3, H.f.tutorial);
      O.vel = H.vel;
      $('aviso').innerHTML = H.av ? '<span class="tecla">E</span> ' + H.av : ''; $('aviso').style.display = H.av && !this.modoCelular ? 'block' : 'none';
      this.atualizarBotoesToque(H.av ? H.av.charAt(0).toUpperCase() + H.av.slice(1) : null);
      }
    }
    // página
    for (const [id, [cls, css, html, pc]] of Object.entries(pk.d || {})) {
      const el = $(id); if (!el) continue;
      if (id === 'dialogo' && O.fala) {   // a caixa está com a conversa deste convidado
        if (!/\bon\b/.test(cls)) continue;   // (a do anfitrião está fechada: nada muda aqui)
        this.fecharFalaConvidado(true);   // começou uma cena para todos: a conversa daqui termina
      }
      if (el.className !== cls) el.className = cls;
      if (el.style.cssText !== css) el.style.cssText = css;
      if (el.innerHTML !== html) el.innerHTML = html;
      this.textoDoAparelho(el, pc);
    }
    // eventos
    const cam = this.cameras.main;
    for (const e of pk.e || []) {
      if (e[0] === 'p') { this.particulas.setParticleTint(e[4]); this.particulas.explode(e[1], e[2], e[3]); }
      else if (e[0] === 's') som(e[1]);
      else if (e[0] === 'cs') cam.shake(e[1], e[2]);
      else if (e[0] === 'cf') cam.flash(e[1], e[2], e[3], e[4]);
      else if (e[0] === 'co') cam.fadeOut(e[1], e[2], e[3], e[4]);
      else if (e[0] === 'ci') cam.fadeIn(e[1], e[2], e[3], e[4]);
      else if (e[0] === 'tunel') this.fecharTunelConvidado();
      else if (e[0] === 'fl') this.piscarTela(e[1], e[2]);
    }
    if (pk.a && pk.a !== this.area) { this.area = pk.a; this.ajustarCamera(); }
    O.mus = pk.m; O.cam = pk.cam;
    // quem manda na posição do herói
    O.hx = pk.x; O.hy = pk.y;
    const p = this.p;
    if (pk.tp !== O.tp) { O.tp = pk.tp; p.x = pk.x; p.y = pk.y; p.dashT = 0; }   // levado para outro lugar
    if (O.ctl === 'h' && pk.c === 'c') { p.x = pk.x; p.y = pk.y; }   // voltou a andar: começa de onde o anfitrião deixou
    O.ctl = pk.c;
    if (pk.mv) { if (pk.mv.h != null) this.hora = pk.mv.h; this.noiteForcada = !!pk.mv.nf; this.convidadoEspera = !!pk.mv.tn; this.desabou = !!pk.mv.ds; if (this.desabou && !this.mapaEncolhido) this.encolherMapa(); this.arenaFechada = !!pk.mv.af; this.lutaSW = !!pk.mv.sw; this.arenaTrancada = !!pk.mv.tr; this.boxe = pk.mv.bx ? { p } : null; if (pk.mv.ch && this.heroiId === 'yone' && !this._chifreOn) { this._chifreOn = true; this.boneco.porChifre(true); } }
    if (pk.ob) this._grade = null;
    if (pk.ob) this.obstaculos = pk.ob.map(o => o[0] ? { ret: true, x1: o[1], y1: o[2], x2: o[3], y2: o[4] } : { x: o[1], y: o[2], r: o[3] });
    for (const [req, tipo, dados] of pk.r || []) this.pedidoDoAnfitriao(req, tipo, dados);
    if (pk.gr) O.grupo = pk.gr;
    if (pk.mg !== undefined) this.mostrarMinigameAoVivo(pk.mg || null);
  },

  // Textos copiados do anfitrião (faixa, falas das cenas): com os nomes dos botões do aparelho DESTE convidado
  // (o anfitrião no celular e o convidado no computador, ou o contrário).
  textoDoAparelho(el, pc){
    const troca = t => this.modoCelular ? paraToque(t) : t;
    if (el.id === 'faixa' && pc) el.textContent = troca(pc);
    if (el.id === 'dialogo') {
      const fala = $('dFala'), dica = $('dDica');
      if (fala && fala.dataset.pc) fala.textContent = troca(fala.dataset.pc);
      if (dica && dica.style.display !== 'none') dica.textContent = this.modoCelular ? 'Toque para continuar' : 'E, Espaço ou clique para continuar';
    }
  },

  // ---------- conversa do convidado com um morador ----------
  // O anfitrião manda as falas; a caixa abre só aqui, e o jogo continua para todo mundo.
  abrirFalaConvidado(req, L){
    const O = this.onlineNormal;
    if (O.fala) this.fecharFalaConvidado(true);
    O.fala = { req, L, i: 0 };
    $('dialogo').classList.add('on'); $('aviso').style.display = 'none';
    this.mostrarFalaConvidado();
  },
  mostrarFalaConvidado(){
    const F = this.onlineNormal.fala, [quem, txt] = F.L[F.i] || ['', ''];
    $('dQuem').textContent = quem; this.desenharRetrato(quem); this.textoFala(txt);
    $('dDica').textContent = this.modoCelular ? 'Toque para continuar' : 'E, Espaço ou clique para continuar';
    $('dEscolhas').innerHTML = ''; $('dDica').style.display = '';
  },
  avancarFalaConvidado(){
    const F = this.onlineNormal.fala; if (!F) return;
    F.i++; som('fala');
    if (F.i >= F.L.length) this.fecharFalaConvidado(); else this.mostrarFalaConvidado();
  },
  fecharFalaConvidado(interrompida){
    const O = this.onlineNormal, F = O.fala; if (!F) return;
    O.fala = null;
    if (!interrompida) $('dialogo').classList.remove('on');
    this.responderAnfitriao({ req: F.req, v: 1 });   // o anfitrião continua o que vem depois da conversa (aceitar a missão, abrir a loja...)
  },

  // O anfitrião pediu algo que abre na tela do convidado.
  pedidoDoAnfitriao(req, tipo, dados){
    const O = this.onlineNormal;
    if (tipo === 'fala') { this.abrirFalaConvidado(req, dados.L || []); return; }
    if (tipo === 'mg') this.abrirMinigame(dados.tipo, dados.opcoes || {}).then(v => this.responderAnfitriao({ req, v: v === undefined ? null : v }));
    else if (tipo === 'atrib') { O.reqAtrib = req; this.pontos = dados.pontos; this.abrirAtributos(); }
    else if (tipo === 'esc') this.escolhaConvidado(dados).then(v => this.responderAnfitriao({ req, v }));
    else if (tipo === 'bau') { this.bauVila = (dados.B || []).slice(); if (!this.lojaAberta) this.abrirBauVila(); }
    else if (tipo === 'loja') { const npc = this.npcs.find(n => n.id === dados.npc); if (npc && !this.lojaAberta) this.abrirLoja(npc); }
  },
  // Um menu de opções aberto na tela do convidado (ex.: a fogueira). Devolve o número da opção (a última = desistir).
  escolhaConvidado({ quem, texto, opcoes }){
    return new Promise(ok => {
      const velho = $('escolhaOn'); if (velho) velho.remove();
      const caixa = document.createElement('div'); caixa.id = 'escolhaOn';
      caixa.innerHTML = `<div class="pc"><h3></h3><p></p><div class="eoBot"></div></div>`;
      caixa.querySelector('h3').textContent = quem; caixa.querySelector('p').textContent = texto;
      const fim = i => { window.removeEventListener('keydown', tecla, true); caixa.remove(); ok(i); };
      const tecla = ev => {
        const n = parseInt(ev.key, 10);
        if (n >= 1 && n <= opcoes.length) { ev.preventDefault(); ev.stopPropagation(); fim(n - 1); }
        else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fim(opcoes.length - 1); }
      };
      opcoes.forEach((o, i) => {
        const b = document.createElement('button'); b.className = 'btn'; b.textContent = `${i + 1}. ${o}`;
        b.addEventListener('click', ev => { ev.stopPropagation(); fim(i); });
        caixa.querySelector('.eoBot').appendChild(b);
      });
      window.addEventListener('keydown', tecla, true);
      $('palco').appendChild(caixa);
    });
  },

  // (chamado ao fechar os atributos no convidado)
  respostaAtributos(){
    const O = this.onlineNormal; if (!O || !O.convidado || !O.reqAtrib) return;
    const h = this.h;
    this.responderAnfitriao({ req: O.reqAtrib, v: { h: { F: h.F, I: h.I, V: h.V, C: h.C }, pontos: this.pontos } });
    O.reqAtrib = null;
  },

  fecharTunelConvidado(){
    for (let y = 0; y < this.mapa.length; y++) for (let x = 0; x < this.mapa[y].length; x++) {
      if (this.mapa[y][x] !== 5 && this.mapa[y][x] !== 6) continue;
      this.mapa[y][x] = 4;
      this.blocoChaoMudou(x, y);
    }
  },

  // Quadro a quadro do convidado: só o próprio herói (andar, dash, mira) e o espelho do resto.
  atualizarConvidado(delta){
    this.atualizarChao(); this.desenharNoite();   // a cor do céu, com a hora do anfitrião (src/sistemas/ambiente.js)
    const O = this.onlineNormal, p = this.p, k = this.teclas, J = Phaser.Input.Keyboard.JustDown, dt = Math.min(delta, 50)/1000;
    this.agora = this.time.now/1000;
    if (O.mus !== undefined) tocarMusica(O.mus);
    suavizarEspelho(O.espelho, dt);
    this.hudTranslucido();   // (src/sistemas/hudTransparente.js)
    if (this.agora - (O.tRecorte || 0) > .2) { O.tRecorte = this.agora; recortarEspelho(O.espelho, this.cameras.main); }
    const menu = this.menuLocalAberto();   // com um menu aberto, o herói fica parado
    if (O.fala && (J(k.E) || J(k.SPACE) || J(k.J))) this.avancarFalaConvidado();   // conversa com um morador
    const solto = O.ctl === 'c' && !p.morto && !menu;
    if (!menu) for (const [b, nomes] of Object.entries(TECLAS_CONV)) for (const n of nomes) if (k[n] && J(k[n])) this.botaoConvidado(b);
    // andar
    let mx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown), my = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    if (this.modoCelular && (toque.mx || toque.my)) { mx = toque.mx; my = toque.my; }   // joystick do celular
    const anda = !!(mx || my); if (anda) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    this._anda = false; this._vel = O.vel;
    p.dashCd -= dt; p.golpe -= dt;
    if (solto) {
      if (this.usaMouse()) this.mirar(); else if (anda) p.ang = Math.atan2(my, mx);
      if (p.dashT > 0) { p.dashT -= dt; this.mover(p, p.dvx*dt, p.dvy*dt); }
      else if (p.descanso === null && !(p.tAtordoado > 0)) {
        const x0 = p.x, y0 = p.y;
        this.mover(p, mx*O.vel*(p.agachadoLig ? REGRA.multAgachado : 1)*dt, my*O.vel*(p.agachadoLig ? REGRA.multAgachado : 1)*dt);
        this._anda = anda && Math.hypot(p.x - x0, p.y - y0) > .2;
      }
      p.agachado = !!p.agachadoLig && !(p.dashT > 0);
    } else if (O.hx !== null) {   // cena, conversa, caído, arremessado: o herói fica onde o anfitrião manda
      const kk = 1 - Math.exp(-dt*12);
      if (Math.hypot(O.hx - p.x, O.hy - p.y) > 200) { p.x = O.hx; p.y = O.hy; } else { p.x += (O.hx - p.x)*kk; p.y += (O.hy - p.y)*kk; }
    }
    // o herói daqui só aparece quando é ele quem anda (na cena, o anfitrião manda o boneco pronto)
    this.boneco.c.setVisible(solto); this.seta.setVisible(solto);
    if (solto) this.desenharJogador(dt); else { this.boneco.c.setPosition(p.x, p.y); this.arco.clear(); }
    // câmera: na cena, segue a câmera do anfitrião
    const cam = this.cameras.main;
    if (O.cam) { if (cam._follow) cam.stopFollow(); cam.centerOn(cam.midPoint.x + (O.cam[0] - cam.midPoint.x)*.1, cam.midPoint.y + (O.cam[1] - cam.midPoint.y)*.1); }
    else if (cam._follow !== this.boneco.c) cam.startFollow(this.boneco.c, true, .12, .12);
    // manda os botões
    if (this.agora - O.tEnt >= (O.canal && O.canal.aberto() ? ENVIO_ENT_DIRETO : ENVIO_ENT)) {
      O.tEnt = this.agora;
      let bits = 0;
      const segura = { esp: k.SPACE.isDown || !!toque.espaco, cura: k.Q.isDown || !!toque.cura, e: k.E.isDown || !!toque.interagir, atk: k.J.isDown || k.C.isDown || (this.input.activePointer.leftButtonDown() && this.mouseAtivo) };
      if (!menu) SEGURA.forEach((b, i) => { if (segura[b]) bits |= 1 << i; });
      const v = cam.worldView;
      const mf = O.miraAte && performance.now() < O.miraAte ? 1 : 0;   // ataque mirado pelo joystick de ataque (celular)
      O.nEnt = Math.max((O.nEnt || 0) + 1, Date.now());   // (número que só cresce: o anfitrião ignora uma entrada velha que chegue depois)
      const ent = { n: O.nEnt, x: Math.round(p.x*10)/10, y: Math.round(p.y*10)/10, a: Math.round((mf ? O.angMira : p.ang)*1000)/1000, k: bits, c: O.cont, ack: O.tp, mf,
        cx: Math.round(v.centerX), cy: Math.round(v.centerY), vw: Math.round(v.width), vh: Math.round(v.height),
        cel: this.modoCelular ? 1 : 0, mo: !this.modoCelular && this.mouseAtivo ? 1 : 0 };
      // pela conexão direta; pelo Firebase só de vez em quando (para o anfitrião não ficar sem nada se ela cair)
      const direto = O.canal && O.canal.enviar({ t: 'ent', e: ent });
      if (!direto || this.agora - (O.tEntFb || 0) > 1) { O.tEntFb = this.agora; enviarEntrada(O.cod, ent); }
    }
    this.atualizarHud(); this.atualizarMinimapa(dt);
    this.setasAmigos(O.ctl === 'c' && !p.morto ? (O.grupo || []).map(([x, y, cor]) => ({ x, y, cor })) : []);   // onde estão os amigos (src/sistemas/coop.js)
  },

  // Um botão apertado no convidado: conta (o anfitrião vê a contagem subir) e dá a resposta imediata na tela.
  botaoConvidado(b){
    const O = this.onlineNormal, p = this.p;
    if (b === 'mochila') { this.abrirInventario(); return; }
    if (b === 'mapa') { this.abrirDiario(); return; }
    O.cont[b] = (O.cont[b] || 0) + 1;
    if (O.ctl !== 'c' || p.morto) return;
    if (b === 'atk' && !(p.recarga > 0)) p.golpe = .18;
    if (b === 'agachar') p.agachadoLig = !p.agachadoLig;
    if (b === 'dash' && this.dash && !(p.dashT > 0) && !(p.dashCd > 0) && p.descanso === null && !(p.carga > 0) && !(p.curaT > 0) && p.st >= this.custoDash()) {
      if (this.usaMouse()) this.mirar();
      p.dvx = Math.cos(p.ang)*REGRA.velDash; p.dvy = Math.sin(p.ang)*REGRA.velDash; p.dashT = REGRA.duracaoDash; p.dashCd = .35;
    }
  },

  // ---------- assistir ao minigame de quem está treinando ----------
  // Quem está jogando manda uma foto pequena da tela do minigame ~3 vezes por segundo; os outros veem num quadro no alto.
  transmitirMinigame(cv, titulo, agora){
    const O = this.onlineNormal; if (!O) return;
    if (!cv) { O.tMg = 0; if (O.convidado) this.responderAnfitriao({ mgTela: 0 }); else this.mudarTelaMinigame(null); return; }
    if (agora - (O.tMg || 0) < 330) return;
    O.tMg = agora;
    const peq = O.cvMg || (O.cvMg = document.createElement('canvas')); peq.width = 240; peq.height = Math.round(240*cv.height/cv.width);
    peq.getContext('2d').drawImage(cv, 0, 0, peq.width, peq.height);
    const t = { u: peq.toDataURL('image/jpeg', .5), t: titulo };
    if (O.convidado) this.responderAnfitriao({ mgTela: t });
    else this.mudarTelaMinigame({ ...t, n: this.dadosJogador(0).h.nome, de: meuId });
  },
  // Anfitrião: guarda a tela do minigame que está acontecendo (para mandar aos convidados) e mostra aqui se não for o dele.
  mudarTelaMinigame(t){
    const O = this.onlineNormal; if (!O || !O.anfitriao) return;
    O.mgTela = t; O.mgVer = (O.mgVer || 0) + 1;
    this.mostrarMinigameAoVivo(t && t.de !== meuId ? t : null);
  },
  mostrarMinigameAoVivo(t){
    const el = $('mgAoVivo'); if (!el) return;
    if (!t) { el.classList.remove('on'); return; }
    el.classList.add('on');
    el.querySelector('b').textContent = `${t.n} está no ${t.t.replace(/^(Treino|Festival): /, '')}`;
    el.querySelector('img').src = t.u;
  },

  // Clique do mouse no convidado: esquerdo ataca, direito dá dash (o anfitrião faz o golpe de verdade).
  cliqueConvidado(ptr){
    if (this.onlineNormal.fala) { this.avancarFalaConvidado(); return; }   // conversa com um morador: o clique passa a fala
    if (this.modoCelular) return;   // no celular, tocar na tela não ataca (há botões)
    this.mouseAtivo = true; this.mirar();
    this.botaoConvidado(ptr.button === 2 ? 'dash' : 'atk');
  },
};
