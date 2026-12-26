import { REGRA } from '../regras.js';
import { ARMAS_DO_MUSEU } from './reinoCogumelos.js';
import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';
import { PRESENTE_DO_ROBSON, PREMIO_FESTIVAL } from './portais.js';
import { som } from '../audio/efeitos.js';
import { CURA_KAISER } from './senkai.js';
import { CHECKPOINTS } from './save.js';

// Aliados controlados pelo computador: depois do festival, os heróis que ninguém está jogando seguem o grupo,
// lutam junto e revivem quem cair. Eles usam o mesmo "pacote" de herói dos jogadores (src/sistemas/coop.js):
// em vez do teclado, a cada quadro a IA aperta as teclas de mentira deles.
//   - Quem revive é sempre o Kaiser; se ele também caiu, o aliado mais perto revive ele.
//   - O Yone é o tanque: só para de atacar no estado crítico. Os outros recuam com pouca vida.
//   - O Gatovei lança a superball e, enquanto ela está no ar (ou com o inimigo colado), briga na mão.
//   - Os chefes às vezes largam tudo para atrapalhar quem está revivendo.
//   - Só atacam um bicho depois que ele ataca alguém do grupo (chefes acordados contam sempre). Macacos: atacam sempre, derrubando a árvore deles.
//   - Para andar, seguem o rastro do líder e desviam de árvores, casas e pedras.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOMES_TECLAS = ['W', 'A', 'S', 'D', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'J', 'SPACE', 'Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'M', 'SHIFT', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'DASH'];
export const tecladoBot = () => Object.fromEntries(NOMES_TECLAS.map(n => [n, { isDown: false, _justDown: false }]));
const IA = {
  alcanceVisao: 380,     // distância (do aliado ou do líder) em que ele vê um inimigo para atacar
  distSeguir: 36,        // fica a essa distância do líder quando não há luta (atrás dele, no caminho por onde ele passou)
  espacoFila: 30,        // distância entre um aliado e o próximo na fila
  pararEm: 22,           // chega no lugar e para
  soltarFila: 120,       // parado, só volta a andar quando o líder fica mais longe que isso (+ espacoFila por posição na fila)
  coleira: 300,          // em luta, não persegue um inimigo para mais longe que isso do líder
  esperaAtaque: [.6, .9],   // segundos de espera entre um ataque e outro de cada aliado
  esqueceHostil: 15,     // segundos: depois disso sem ser atacado, o grupo para de mirar aquele bicho
  recuarAbaixo: .35,     // fração da vida em que os aliados (menos o Yone) recuam
  curarAbaixo: .6,       // fora de luta, usa a cura de Senkai abaixo disso
  bolaPerto: 140, bolaLonge: 250,   // o Gatovei fica entre essas distâncias do alvo
  focoChance: .35, focoIntervalo: 3,   // chefes: chance de focar em quem está revivendo (testada a cada 3 s)
};

// Modos dos aliados (tecla '): o que eles atacam e se seguem o líder.
export const MODOS_ALIADOS = {
  caotico:  { nome: 'Caótico',  desc: 'atacam qualquer monstro por perto' },
  normal:   { nome: 'Normal',   desc: 'atacam quem atacar (ou for atacado por) alguém do grupo' },
  pacifico: { nome: 'Pacífico', desc: 'cada um só se defende de quem atacar ele' },
  parado:   { nome: 'Parado',   desc: 'ficam esperando aqui (só em um checkpoint) e só se defendem' },
};
const ORDEM_MODOS = ['caotico', 'normal', 'pacifico', 'parado'];

export const sistemaBots = {
  // Tecla ': passa para o próximo modo dos aliados. "Parado" só vale perto de um checkpoint.
  trocarModoAliados(){
    if (this.estado !== 'jogando' || !this.jogadores || !this.jogadores.some(j => j.bot)) return;
    let i = ORDEM_MODOS.indexOf(this.modoAliados || 'normal'), novo;
    do { i = (i + 1) % ORDEM_MODOS.length; novo = ORDEM_MODOS[i]; } while (novo === 'parado' && !this.pertoDeCheckpoint());
    if (this.modoAliados === 'parado' && novo !== 'parado') this.juntarJogadores(false);
    this.modoAliados = novo;
    if (novo === 'parado') for (const j of this.jogadores) if (j.bot) j.p.posParado = { x: j.p.x, y: j.p.y };
    const M = MODOS_ALIADOS[novo];
    this.faixa(`Aliados: ${M.nome} — ${M.desc}.` + (novo === 'caotico' && !this.pertoDeCheckpoint() ? ' (Parado: só em um checkpoint)' : ''), 3500);
    som('menu');
  },

  pertoDeCheckpoint(){
    const p = this.dadosJogador(0).p;
    return Object.values(CHECKPOINTS).some(c => c.area === this.area && Math.hypot(c.x - p.x, c.y - p.y) < 220);
  },

  // Cria um aliado do computador (com a arma que o Robson daria a ele) perto de (x, y).
  adicionarBot(heroi, x, y){
    this.garantirJogadores();
    const lider = this.dadosJogador(0), h = { ...HEROIS[heroi] }, cor = COR_SENKAI[SENKAI_DE[heroi]];
    const p = { ...lider.p, x, y, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false, st: REGRA.staminaMax, descanso: null, morto: false, invul: 0,
      empurrao: null, tAtordoado: 0, cortante: null, energizado: false, carga: 0, curaT: 0, veneno: 0, refletir: 0, corteRapido: 0, berserk: 0, preciso: 0,
      dashT: 0, kx: 0, ky: 0, golpe: 0, recarga: 0, revivendo: null, idx: this.jogadores.length, ehJogador: true };
    let arma = PRESENTE_DO_ROBSON[heroi] || (this.festivalPremio ? PREMIO_FESTIVAL[heroi] : null);   // a do festival só depois da premiação
    if (this.fimTemporada1 && (ARMAS_DO_MUSEU[heroi] || []).includes(arma)) arma = null;   // (a superball e a marreta ficaram no museu)
    this.jogadores.push({ bot: true,
      p, h, heroiId: heroi, corSenkai: cor, boneco: new HeroiSprite(this, heroi, x, y, cor), seta: this.add.image(0, 0, 'seta').setVisible(false),
      itens: [ITENS[arma] || null, heroi === 'gatovei' && this.fimTemporada1 ? ITENS.arco : null, null], slot: ITENS[arma] ? 0 : null, /* o arco só depois da 1ª temporada */ mochila: [], tipoMochila: 'bolsa', armaduras: [], vestido: {},
      tecnica: false, dashCortante: false, recargaTecnica: 0, barreiraK: null, bolaFora: null, nivel: lider.nivel, xp: 0, pontos: 0, ouro: 0,
      _anda: false, _vel: 0, teclas: tecladoBot(), gTec: this.add.graphics().setDepth(90000), arco: this.add.graphics().setDepth(90000), tFaiscaTec: 0 });
  },

  // O grupo passa a seguir o jogador: os viajantes da estalagem viram aliados.
  criarBotsDoGrupo(){
    const humanos = new Set(this.humanos().map(i => this.dadosJogador(i).heroiId));
    if (this.jogadores && this.jogadores.some(j => j.bot)) return;
    const base = this.dadosJogador(0).p;
    ORDEM.filter(id => !humanos.has(id)).forEach((id, k) => {
      const npc = (this.npcsGrupo || []).find(n => n.id === id);
      const x = npc ? npc.x : base.x + Math.cos(k*1.6)*50, y = npc ? npc.y : base.y + Math.sin(k*1.6)*30;
      if (npc) this.removerNpc(npc);
      this.adicionarBot(id, x, y);
    });
    this.npcsGrupo = [];
  },

  removerNpc(n){
    n.b.destruir();
    this.npcs = this.npcs.filter(o => o !== n);
    this.interativos = this.interativos.filter(i => i.npc !== n);
  },

  // ---------- inteligência ----------
  // Quem deve reviver este túmulo: o Kaiser (se estiver de pé e não for ele no túmulo); senão, o aliado mais perto.
  // Só vai reviver se for seguro: sem inimigo perigoso em cima do túmulo (senão quem vai reviver morre também, em cadeia).
  // Enquanto não é seguro, ninguém vai: os aliados continuam lutando, o que afasta o inimigo do túmulo.
  reviverDe(t){
    if (this.agora < (t.inseguroAte ?? -9)) return null;
    if (this.perigoPerto(t.x, t.y)) { t.inseguroAte = this.agora + .8; return null; }
    const vivos = this.heroisVivos().filter(i => this.ehBot(i)).filter(i => { const d = this.dadosJogador(i); return d.p.vida > d.h.vida*.35 && !(d.p.ferida && d.p.vida < d.h.vida*.5); });
    const kaiser = vivos.find(i => this.dadosJogador(i).heroiId === 'kaiser');
    if (kaiser !== undefined) return kaiser;
    let melhor = null, dm = Infinity;
    for (const i of vivos) { const q = this.dadosJogador(i).p, d = Math.hypot(q.x - t.x, q.y - t.y); if (d < dm) { dm = d; melhor = i; } }
    return melhor;
  },

  // Tem inimigo perigoso perto deste ponto? (chefes contam de mais longe)
  perigoPerto(x, y, mult = 1){
    for (const e of this.inimigos) {
      if (!e.s.visible || e.morto || e.caido || e.fase === 'dormindo' || e.tipo === 'pvpAlvo') continue;
      const chefe = e.tipo === 'chefe' || e.tipo === 'skinwalker' || e.tipo === 'cogumeloGigante';
      const alvoPulo = e.pulo && (e.fase === 'mirandoPulo' || e.fase === 'pulando') && Math.hypot(e.pulo.ax - x, e.pulo.ay - y) < 130;
      if (alvoPulo || Math.hypot(e.x - x, e.y - y) < (chefe ? 150 : 90)*mult + e.r) return e;
    }
    return null;
  },

  // Dash do aliado do computador (só se ele já aprendeu o dash e tem stamina sobrando).
  dashBot(ang, guardar = 0){
    const p = this.p;
    if (!this.dash || p.dashT > 0 || p.dashCd > 0 || p.curaT > 0 || p.carga > 0 || this.agora < (p.proxDashBot ?? -9)) return false;
    if (p.st < this.custoDash() + guardar) return false;
    p.ang = ang; this.iniciarDash();
    if (!(p.dashT > 0)) return false;
    p.proxDashBot = this.agora + 1.1 + Math.random()*.8;
    return true;
  },

  // Esquiva: um inimigo perto está preparando um ataque (investida, garra, pulo, dash cortante): dash para o lado.
  esquivarBot(){
    const p = this.p;
    for (const e of this.inimigos) {
      if (!e.s.visible || e.morto) continue;
      const prep = { preparando: 1, preparandoGarra: 1, mirandoPulo: 1, preparandoDash: 1, preparandoBote: 1, preparandoSoco: 1, preparandoLinha: 1 }[e.fase];
      if (!prep) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      const alvoPulo = e.fase === 'mirandoPulo' && e.pulo && Math.hypot(e.pulo.ax - p.x, e.pulo.ay - p.y) < 120;
      if (!alvoPulo && d > (e.fase === 'preparando' ? 320 : 150) + e.r) continue;
      if (p.esquivaDe === e && p.esquivaFase === e.fase) continue;   // decide uma vez por ataque
      p.esquivaDe = e; p.esquivaFase = e.fase;
      if (Math.random() > (this.critico() || p.vida < this.h.vida*.4 ? .85 : .55)) continue;   // nem sempre (mais vezes quando está mal)
      const a = alvoPulo ? Math.atan2(p.y - e.pulo.ay, p.x - e.pulo.ax) : Math.atan2(p.y - e.y, p.x - e.x) + (Math.random() < .5 ? 1.3 : -1.3);
      if (this.dashBot(a)) return true;
    }
    return false;
  },

  // Quem está revivendo alguém agora (os chefes às vezes vão atrás dele).
  quemRevive(){
    if (!this.jogadores) return null;
    for (let i = 0; i < this.jogadores.length; i++) { const d = this.dadosJogador(i); if (!d.p.morto && (d.p.revivendo || (!d.bot && this.tumulos.some(t => Math.hypot(d.p.x - t.x, d.p.y - t.y) < 34 && d.teclas.E.isDown)))) return i; }
    return null;
  },

  // Chefe: de vez em quando, mira em quem está revivendo, só para atrapalhar.
  focoDoChefe(e){
    if (e.tipo !== 'chefe' && e.tipo !== 'skinwalker' && e.tipo !== 'cogumeloGigante') return null;
    if (!(this.agora < e.proxFoco)) { e.proxFoco = this.agora + IA.focoIntervalo; e.focando = Math.random() < IA.focoChance; }
    if (!e.focando) return null;
    return this.quemRevive();
  },

  inimigoPerto(p, lider){
    const meu = this.inimigos.find(e => e.tipo === 'invasor' && !e.caido && e.alvoIdx === this.jogAtivo);   // museu: cada aliado no seu invasor
    if (meu) return meu;
    let melhor = null, dm = Infinity;
    for (const e of this.inimigos) {
      if (!e.s.visible || e.fase === 'dormindo' || e.tipo === 'boxeador' || e.morto) continue;
      if (e.tipo === 'invasor' && e.alvoIdx !== this.jogAtivo) continue;   // no museu, cada um luta sozinho contra o seu
      const chefe = e.tipo === 'chefe' || e.tipo === 'skinwalker' || e.tipo === 'cogumeloGigante' || e.tipo === 'miniCogumelo', modo = this.modoAliados || 'normal';
      const meAtacou = e.atacou && this.agora - (e.atacou[this.jogAtivo] ?? -99) < IA.esqueceHostil;
      if (modo === 'pacifico' || modo === 'parado') { if (!meAtacou) continue; }                                          // só se defende
      else if (modo === 'normal' && !chefe && !(e.hostil && this.agora - e.hostil < IA.esqueceHostil)) continue;         // só quem atacou o grupo
      if (Math.hypot(e.x - lider.x, e.y - lider.y) > IA.coleira + 80 && !chefe) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y), dl = Math.hypot(e.x - lider.x, e.y - lider.y);
      if (Math.min(d, dl) > IA.alcanceVisao) continue;
      if (d < dm) { dm = d; melhor = e; }
    }
    // macacos jogando banana: o aliado vai até a árvore e bate até ela cair (o macaco cai junto)
    const modoM = this.modoAliados || 'normal';
    for (const m of this.macacos || []) {
      if ((modoM === 'pacifico' || modoM === 'parado') && !(m.atacou && this.agora - (m.atacou[this.jogAtivo] ?? -99) < IA.esqueceHostil)) continue;
      if (modoM === 'normal' && !(m.hostil && this.agora - m.hostil < IA.esqueceHostil)) continue;   // só o macaco que acertou alguém do grupo
      if (!m.vivo || !m.arvore || m.arvore.ativo === false || Math.hypot(m.x - lider.x, m.y - lider.y) > 330) continue;
      const a = m.alvoBot || (m.alvoBot = { macaco: m, x: m.arvore.x, y: m.arvore.y, r: m.arvore.r || 14 });
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d < dm) { dm = d; melhor = a; }
    }
    return melhor;
  },

  // Caminho livre entre dois pontos (para um corpo de raio r)?
  caminhoLivre(x1, y1, x2, y2, r){
    const d = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(d/14);
    for (let i = 1; i <= n; i++) if (this.bloqueado(x1 + (x2 - x1)*i/n, y1 + (y2 - y1)*i/n, r*.9)) return false;
    return true;
  },

  // Rastro do líder: pontos por onde ele passou (os aliados seguem esse caminho quando não o enxergam direto).
  gravarRastro(lider){
    const R = this.rastroLider || (this.rastroLider = []), u = R[R.length - 1];
    if (!u || Math.hypot(u.x - lider.x, u.y - lider.y) > 22) { R.push({ x: lider.x, y: lider.y }); if (R.length > 80) R.shift(); }
  },

  // Ponto do caminho do líder a `dist` px atrás dele (medido pelo próprio caminho). Sem caminho gravado: atrás dele, em linha reta.
  pontoNoRastro(lider, dist){
    const R = this.rastroLider || [];
    let x = lider.x, y = lider.y, falta = dist;
    for (let i = R.length - 1; i >= 0; i--) {
      const q = R[i], seg = Math.hypot(q.x - x, q.y - y);
      if (seg >= falta) { const f = falta/(seg || 1); return [x + (q.x - x)*f, y + (q.y - y)*f]; }
      falta -= seg; x = q.x; y = q.y;
    }
    // o caminho acabou antes (o líder quase não andou): continua na direção de onde ele veio
    const a = R.length ? Math.atan2(y - lider.y, x - lider.x) : lider.ang + Math.PI;
    return [x + Math.cos(a)*falta*(R.length ? 1 : .6), y + Math.sin(a)*falta*(R.length ? 1 : .6)];
  },

  // Direção para chegar em (x, y): em linha reta se der; senão pelo rastro do líder; e, se travar, desvia para o lado.
  rumo(p, x, y, dt){
    let tx = x, ty = y;
    if (!this.caminhoLivre(p.x, p.y, x, y, p.r)) {
      const R = this.rastroLider || [];
      // ponto do rastro que o aliado enxerga e que fica mais perto do destino (e não em cima de onde ele já está)
      let melhor = Infinity;
      for (let i = R.length - 1; i >= 0; i--) {
        const q = R[i]; if (Math.hypot(q.x - p.x, q.y - p.y) < 14 || !this.caminhoLivre(p.x, p.y, q.x, q.y, p.r)) continue;
        const dq = Math.hypot(q.x - x, q.y - y); if (dq < melhor) { melhor = dq; tx = q.x; ty = q.y; }
      }
    }
    let a = Math.atan2(ty - p.y, tx - p.x);
    // sonda um pouco à frente; se bater, tenta ângulos para os lados
    const livre = ang => !this.bloqueado(p.x + Math.cos(ang)*20, p.y + Math.sin(ang)*20, p.r);
    if (!livre(a)) for (const off of [.5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const b = a + off*(p.ladoDesvio || 1); if (livre(b)) { a = b; break; } }
    // travado (quase não andou): escolhe um lado e insiste nele por um tempinho
    const mov = Math.hypot(p.x - (p.ux ?? p.x), p.y - (p.uy ?? p.y)); p.ux = p.x; p.uy = p.y;
    p.tTravado = mov < 30*dt ? (p.tTravado || 0) + dt : 0;
    if (p.tTravado > .4) { p.ladoDesvio = -(p.ladoDesvio || 1); p.tDesvio = .5; p.tTravado = 0; }
    if (p.tDesvio > 0) { p.tDesvio -= dt; a += 1.3*(p.ladoDesvio || 1); }
    return [Math.cos(a), Math.sin(a)];
  },

  // Kaiser do computador: quem ele deve ir curar agora (o companheiro mais ferido), ou null.
  // Começa quando alguém fica abaixo de 75% da vida e continua (já curando) até todos passarem de 95%.
  kaiserVaiCurar(){
    const p = this.p;
    if (this.heroiId !== 'kaiser' || !this.cura || p.ferida || p.reservaAtiva || this.modoPvp) return null;
    if (p.sk < (p.curaT > 0 ? .3 : 1.5)) return null;
    const limite = p.curaT > 0 ? .95 : .75;
    let pior = null, menor = 1;
    for (let i = 0; i < this.jogadores.length; i++) {
      const d = this.dadosJogador(i), q = d.p;
      if (q.morto || this.jogadores[i].ausente || this.venenoImpedeCura(q)) continue;   // envenenado (fora do crítico) não recebe cura
      const f = q.vida/d.h.vida;
      if (f < limite && f < menor) { menor = f; pior = d; }
    }
    return pior;
  },

  // Um quadro de um aliado do computador (o pacote dele está ativo).
  atualizarBot(dt){
    const p = this.p, k = this.teclas, h = this.h;
    for (const n of ['W', 'A', 'S', 'D', 'Q']) k[n].isDown = false;
    k.J._justDown = false; k.Q._justDown = false;
    if (p.tAtkBot > 0) p.tAtkBot -= dt;   // espera entre um golpe e outro
    const humano = this.humanos().map(i => this.dadosJogador(i).p).find(q => !q.morto) || this.dadosJogador(0).p;
    let vx = 0, vy = 0; p.pressaBot = 1;
    const ir = (x, y, parar = 8) => { const d = Math.hypot(x - p.x, y - p.y); if (d > parar) [vx, vy] = this.rumo(p, x, y, dt); return d; };
    if (this.jogAtivo === this.jogadores.findIndex(j => j.bot)) this.gravarRastro(humano);   // um aliado por quadro grava o rastro
    // 1) alguém caiu: o encarregado vai até o túmulo e revive
    const t = this.tumulos.find(t => this.reviverDe(t) === this.jogAtivo);
    p.revivendo = null;
    const tarefa = !t && this.tarefaBotAldeia ? this.tarefaBotAldeia() : null;   // aldeia (2ª temporada): desamarrar o Yone / tirar o Kaiser do caldeirão
    if (t && !this.esquivarBot()) {
      const d = ir(t.x, t.y, 14);
      if (d < 24) p.revivendo = t;
      else if (d > 220 && (vx || vy)) this.dashBot(Math.atan2(vy, vx), 25);   // longe do túmulo e o caminho é seguro: dash para chegar antes
    } else if (t) {
      // (esquivou: neste quadro só o dash)
    } else if (tarefa) {
      const d = ir(tarefa.x, tarefa.y, 10);
      if (d < tarefa.raio*.8 && !p.tarefa) this.comecarTarefa(tarefa.k);
      else if (d > 260 && (vx || vy)) this.dashBot(Math.atan2(vy, vx), 30);
    } else {
      const alvo = this.inimigoPerto(p, humano), critico = this.critico();
      const ferido = this.kaiserVaiCurar();   // o Kaiser prefere curar os companheiros a bater
      const recuar = this.heroiId === 'yone' ? critico : critico || p.vida < h.vida*IA.recuarAbaixo;   // o Yone é o tanque
      if (ferido) {
        const d = Math.hypot(ferido.p.x - p.x, ferido.p.y - p.y);
        if (d > CURA_KAISER.raio*.55 && !(p.curaT > 0)) ir(ferido.p.x, ferido.p.y, 10);   // vai até quem está ferido
        else { k.Q.isDown = true; if (!(p.curaT > 0)) k.Q._justDown = true; }        // e segura a cura (cura todos em volta)
      } else if (alvo && !recuar && (alvo.tipo === 'invasor' || Math.hypot(alvo.x - humano.x, alvo.y - humano.y) <= IA.coleira + 80)) {
        const d = Math.hypot(alvo.x - p.x, alvo.y - p.y), ang = Math.atan2(alvo.y - p.y, alvo.x - p.x);
        this.esquivarBot();   // desvia dos ataques avisados (investida, garra, pulo...)
        const temBola = this.itens[0] && this.itens[0].bola;
        // Gatovei do computador: até o fim da 1ª temporada, a superball; depois, o arco (flechas infinitas)
        if (this.heroiId === 'gatovei' && this.fimTemporada1 && !(this.itens[1] && this.itens[1].arcoFlecha)) this.itens[1] = ITENS.arco;
        const usarArco = this.heroiId === 'gatovei' && this.fimTemporada1;
        if (usarArco) {   // com o arco: fica de longe e atira
          if (this.slot !== 1) this.slot = 1;
          if (d > IA.bolaLonge + 40) ir(alvo.x, alvo.y);
          else if (d < IA.bolaPerto) { const fx = p.x - alvo.x, fy = p.y - alvo.y, n = Math.hypot(fx, fy) || 1; ir(p.x + fx/n*60, p.y + fy/n*60, 4); }
          if (!vx && !vy) p.ang = ang;
          if (d <= Math.min(IA.bolaLonge + 60, this.alcanceArco() - 10) && p.recarga <= 0 && !(p.tAtkBot > 0)) { p.ang = ang; p.miraFixa = this.agora; k.J._justDown = true; p.tAtkBot = .35; }
        } else if (this.heroiId === 'gatovei' && temBola) {   // Gatovei com a superball: briga de longe (lança, espera a bola voltar e lança de novo)
          if (this.slot !== 0) this.slot = 0;
          if (d > IA.bolaLonge) ir(alvo.x, alvo.y);
          else if (d < IA.bolaPerto) { const fx = p.x - alvo.x, fy = p.y - alvo.y, n = Math.hypot(fx, fy) || 1; ir(p.x + fx/n*60, p.y + fy/n*60, 4); }   // perto demais: recua
          if (!vx && !vy) p.ang = ang;
          if (!this.bolaFora && d <= IA.bolaLonge && p.recarga <= 0 && !(p.tAtkBot > 0)) { p.ang = ang; p.miraFixa = this.agora; k.J._justDown = true; p.tAtkBot = IA.esperaAtaque[0] + Math.random()*(IA.esperaAtaque[1] - IA.esperaAtaque[0]); }
        } else {
          if (this.heroiId === 'gatovei' && temBola) this.slot = this.bolaFora ? null : 0;   // com a bola no ar, briga na mão
          if (this.heroiId === 'gatovei' && !this.bolaFora && d <= 70) this.slot = null;
          const alcance = this.alcanceGolpe() + alvo.r - 6;
          if (d > alcance) ir(alvo.x, alvo.y);
          else {
            p.ang = ang;
            if (p.recarga <= 0 && !(p.tAtkBot > 0)) {
              { k.J._justDown = true; p.tAtkBot = IA.esperaAtaque[0] + Math.random()*(IA.esperaAtaque[1] - IA.esperaAtaque[0]); }
              if (alvo.macaco) {   // pancada na árvore do macaco: 3 e ela cai
                alvo.golpes = (alvo.golpes || 0) + 1; p.recarga = .45;
                this.particulas.setParticleTint(0x7a502c); this.particulas.explode(5, alvo.x, alvo.y - 20);
                if (alvo.golpes >= 3 && alvo.macaco.arvore.ativo !== false) this.derrubarArvore(alvo.macaco.arvore, alvo.x - p.x);
              }
            }
          }
        }
      } else if (alvo && recuar) {   // pouca vida: foge do inimigo (com dash, se ele estiver perto) e se cura ou vai até o Kaiser
        const ax = p.x - alvo.x, ay = p.y - alvo.y, d = Math.hypot(ax, ay) || 1;
        const kaiser = this.heroisVivos().map(i => this.dadosJogador(i)).find(q => q.heroiId === 'kaiser' && q.p !== p && q.cura);
        const ref = kaiser && Math.hypot(kaiser.p.x - alvo.x, kaiser.p.y - alvo.y) > 160 ? kaiser.p : humano;   // o Kaiser cura quem está em volta dele
        const dr = Math.hypot(ref.x - p.x, ref.y - p.y) || 1;
        if (d > 230 && !(kaiser && dr > 70) && this.cura && !this.venenoImpedeCura() && (p.reservaAtiva ? p.reserva : p.sk) > 1.5) {   // longe o bastante: para e se cura
          k.Q.isDown = true; if (!(p.curaT > 0)) k.Q._justDown = true;
        } else {
          vx = ax/d*.7 + (ref.x - p.x)/dr*.5; vy = ay/d*.7 + (ref.y - p.y)/dr*.5;
          if (kaiser && dr <= 70 && d > 160) vx = vy = 0;   // perto do Kaiser e longe do perigo: espera a cura dele
          if (!this.esquivarBot() && d < 150 + alvo.r) this.dashBot(Math.atan2(vy, vx));   // inimigo em cima: dash para longe
        }
      } else {
        if (this.heroiId === 'gatovei' && this.itens[0] && this.itens[0].bola && !this.bolaFora) this.slot = 0;
        // sem luta: segue o líder, cada um num lugar em volta dele; com pouca vida, usa a cura de Senkai
        // lugar na fila: atrás do líder (do lado oposto para onde ele olha), um ao lado do outro
        if (this.modoAliados === 'parado' && p.posParado) {   // modo parado: espera no lugar onde estava
          if (Math.hypot(p.posParado.x - p.x, p.posParado.y - p.y) > 24) ir(p.posParado.x, p.posParado.y, 10);
        } else {
        // segue o caminho por onde o líder passou (como uma fila andando atrás dele), cada um um pouco mais para trás;
        // assim eles andam ATRÁS do jogador, e não copiam o movimento dele (girar o herói não gira a fila)
        const bots = this.jogadores.filter(j => j.bot), k2 = Math.max(0, bots.findIndex(j => j.p === p));
        // fila indiana: cada aliado segue quem está logo à frente dele (o 1º segue o jogador).
        // Só anda quando quem está à frente se afasta; para logo atrás dele. Assim eles andam em fila, atrás,
        // e não acompanham cada passinho do jogador.
        // cada um tem um lugar no CAMINHO por onde o líder passou (o 1º logo atrás dele, os outros mais para trás),
        // então enquanto o jogador anda a fila anda junto, pelo mesmo caminho, como uma cobrinha
        const dist = IA.distSeguir + k2*IA.espacoFila, [sx, sy] = this.pontoNoRastro(humano, dist);
        const dVaga = Math.hypot(sx - p.x, sy - p.y), dLider = Math.hypot(humano.x - p.x, humano.y - p.y);
        const emCima = dLider < dist*.7;   // o jogador voltou para cima da fila: espera ele passar, em vez de atravessar
        if (!p.andandoFila && dVaga > 20 && !emCima) { p.tReacao = (p.tReacao ?? (.05 + k2*.05)) - dt; if (p.tReacao <= 0) { p.andandoFila = true; p.tReacao = null; } }
        else if (!p.andandoFila) p.tReacao = null;
        if (p.andandoFila) {
          if (emCima || dVaga < 6) p.andandoFila = false;
          else {
            ir(sx, sy, 4);
            p.pressaBot = dVaga > 30 ? 1.5 : dVaga > 12 ? 1.2 : 1;   // atrasado na fila: aperta o passo
            if (dLider > 320 && (vx || vy) && Math.random() < .02) this.dashBot(Math.atan2(vy, vx), 30);   // ficou muito para trás: de vez em quando, um dash
          }
        }
        if (!p.andandoFila && Math.hypot(humano.x - p.x, humano.y - p.y) > 16) {   // parado: vira aos poucos para o líder
          const alvoAng = Math.atan2(humano.y - p.y, humano.x - p.x), dif = Math.atan2(Math.sin(alvoAng - p.ang), Math.cos(alvoAng - p.ang));
          if (Math.abs(dif) > .9) p.ang += Math.sign(dif)*Math.min(Math.abs(dif), 5*dt);
        }
        }
        const kaiserCura = this.aliadosFeridos().some(d => d.p.vida < d.h.vida*(p.curaT > 0 ? .95 : IA.curarAbaixo));   // o Kaiser cura o grupo em volta
        if (!vx && !vy && this.cura && ((p.vida < h.vida*IA.curarAbaixo && !this.venenoImpedeCura()) || kaiserCura) && (p.reservaAtiva ? p.reserva : p.sk) > 1.5) { k.Q.isDown = true; if (!(p.curaT > 0)) k.Q._justDown = true; }
      }
    }
    // Senkai cheio: usa para se curar (o Kaiser também quando algum aliado perto não está de vida cheia).
    // Segura a cura até ficar de vida cheia (e o grupo, no caso do Kaiser) ou até gastar boa parte do Senkai.
    if (!t && this.cura && !p.reservaAtiva && !p.ferida) {
      const precisa = (p.vida < h.vida && !this.venenoImpedeCura()) || this.aliadosFeridos().length > 0;
      if (p.curaT > 0 ? precisa && p.sk > h.sk*.3 : precisa && p.sk >= h.sk - .05) { k.Q.isDown = true; if (!(p.curaT > 0)) k.Q._justDown = true; vx = vy = 0; }
    }
    // a direção vira as teclas de mentira (o resto do movimento é o mesmo dos jogadores)
    k.D.isDown = vx > .38; k.A.isDown = vx < -.38; k.S.isDown = vy > .38; k.W.isDown = vy < -.38;
    this.atualizarJogador(dt); this.atualizarSenkai(dt); this.atualizarTecnicas(dt);
    this.desenharJogador(dt);
    // barrinha de vida em cima da cabeça
    const g = this.arco, f = Math.max(0, p.vida/h.vida), by = p.y - 58;
    g.fillStyle(0x0b141a, .85).fillRect(p.x - 15, by, 30, 5);
    g.fillStyle(this.critico() ? 0xff4646 : 0x8dff9a, 1).fillRect(p.x - 14, by + 1, 28*f, 3);
  },

  // ---------- fim do festival: os amigos contam como foram e passam a seguir o jogador ----------
  cenaFestivalAmigos(quem){
    const p = this.p, nome = this.h.nome, g = this.npcsGrupo, eu = this.heroiId, res = this.resFestival(eu);
    const outrosHumanos = this.jogadores ? this.humanos().map(i => this.dadosJogador(i)).filter(d => d.heroiId !== eu) : [];
    const disse = r => r === 1 ? 'Primeiro lugar!' : r === 2 ? 'Segundo lugar! Quase...' : r ? 'Ainda não subi no pódio... mas vou tentar de novo!' : 'Eu ainda nem fui na minha!';
    const humanos = new Set(this.humanos().map(i => this.dadosJogador(i).heroiId));
    const fala = id => {
      if (id === 'xeno') return 'Primeiro lugar nas bebidas! Nem fiquei tonto... muito.';
      if (id === 'gatovei') return 'Primeiro no tiro ao alvo! Acertei todos, um atrás do outro!';
      if (id === 'lucas') return 'Primeiro no boxe! Derrubei os três!';
      // martelo de força: o Kaiser perdeu para o Yone (a não ser que um deles seja o jogador)
      if (id === 'yone') return eu === 'kaiser' ? (res === 1 ? 'Segundo no martelo. ...Você bate forte, Kaiser.' : 'Primeiro no martelo. ...Foi por pouco.') : 'Primeiro no martelo. O Kaiser chegou perto.';
      if (id === 'kaiser') return eu === 'yone' ? (res === 1 ? 'Segundo... perdi pra você, Yone. De novo.' : 'Primeiro! Finalmente ganhei de você, Yone!') : 'Segundo no martelo... o Yone bate forte demais. Não é justo.';
      return '';
    };
    if (!g || !g.length) { this.grupoSegue = true; this.criarBotsDoGrupo(); return; }
    this.rodarCena(async c => {
      g.forEach(n => { n.fixo = true; this.trazerNpc(n); });
      await Promise.all(g.map((n, i) => c.andarNpc(n, p.x - 70 + i*46, p.y - 60 + (i % 2)*14, 90)));
      g.forEach(n => { n.ang = Math.atan2(p.y - n.y, p.x - n.x); });
      await c.fala(quem.nome, 'E aí, como foi na sua atração?');
      await c.fala(nome, disse(res));
      for (const d of outrosHumanos) await c.fala(d.h.nome, disse(this.resFestival(d.heroiId)));   // (os outros jogadores contam o deles)
      for (const n of g) if (!humanos.has(n.id)) await c.fala(n.nome, fala(n.id));
      await c.fala(nome, 'Mandamos bem! Daqui pra frente, a gente anda junto. Me sigam!');
      await c.fala((g[0] || quem).nome, 'Fechado! Se alguém cair, a gente levanta.');
      this.grupoSegue = true;
      this.criarBotsDoGrupo(); som('missao');
      this.faixa('O grupo agora segue você: eles lutam junto e revivem quem cair.', 5000);
      this.salvar();
    });
  },
};
