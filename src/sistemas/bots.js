import { $ } from '../util.js';
import { REGRA } from '../regras.js';
import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';
import { PRESENTE_DO_ROBSON } from './portais.js';
import { som } from '../audio/efeitos.js';

// Aliados controlados pelo computador: depois do festival, os heróis que ninguém está jogando seguem o grupo,
// lutam junto e revivem quem cair. Eles usam o mesmo "pacote" de herói dos jogadores (src/sistemas/coop.js):
// em vez do teclado, a cada quadro a IA aperta as teclas de mentira deles.
//   - Quem revive é sempre o Kaiser; se ele também caiu, o aliado mais perto revive ele.
//   - O Yone é o tanque: só para de atacar no estado crítico. Os outros recuam com pouca vida.
//   - O Gatovei lança a superball e, enquanto ela está no ar (ou com o inimigo colado), briga na mão.
//   - Os chefes às vezes largam tudo para atrapalhar quem está revivendo.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOMES_TECLAS = ['W', 'A', 'S', 'D', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'J', 'SPACE', 'Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'M', 'SHIFT', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'DASH'];
const tecladoBot = () => Object.fromEntries(NOMES_TECLAS.map(n => [n, { isDown: false, _justDown: false }]));
const IA = {
  alcanceVisao: 380,     // distância (do aliado ou do líder) em que ele vê um inimigo para atacar
  distSeguir: 70,        // fica a essa distância do líder quando não há luta
  recuarAbaixo: .35,     // fração da vida em que os aliados (menos o Yone) recuam
  curarAbaixo: .6,       // fora de luta, usa a cura de Senkai abaixo disso
  bolaPerto: 140, bolaLonge: 250,   // o Gatovei fica entre essas distâncias do alvo
  focoChance: .35, focoIntervalo: 3,   // chefes: chance de focar em quem está revivendo (testada a cada 3 s)
};

export const sistemaBots = {
  // Cria um aliado do computador (com a arma que o Robson daria a ele) perto de (x, y).
  adicionarBot(heroi, x, y){
    this.garantirJogadores();
    const lider = this.dadosJogador(0), h = { ...HEROIS[heroi] }, cor = COR_SENKAI[SENKAI_DE[heroi]];
    const p = { ...lider.p, x, y, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false, st: REGRA.staminaMax, descanso: null, morto: false, invul: 0,
      empurrao: null, tAtordoado: 0, cortante: null, energizado: false, carga: 0, curaT: 0, veneno: 0, refletir: 0, corteRapido: 0, berserk: 0, preciso: 0,
      dashT: 0, kx: 0, ky: 0, golpe: 0, recarga: 0, revivendo: null, idx: this.jogadores.length, ehJogador: true };
    const arma = PRESENTE_DO_ROBSON[heroi];
    this.jogadores.push({ bot: true,
      p, h, heroiId: heroi, corSenkai: cor, boneco: new HeroiSprite(this, heroi, x, y, cor), seta: this.add.image(0, 0, 'seta').setVisible(false),
      itens: [ITENS[arma] || null, null, null], slot: ITENS[arma] ? 0 : null, mochila: [], tipoMochila: 'bolsa', armaduras: [], vestido: {},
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
  reviverDe(t){
    const vivos = this.heroisVivos().filter(i => this.ehBot(i));
    const kaiser = vivos.find(i => this.dadosJogador(i).heroiId === 'kaiser');
    if (kaiser !== undefined) return kaiser;
    let melhor = null, dm = Infinity;
    for (const i of vivos) { const q = this.dadosJogador(i).p, d = Math.hypot(q.x - t.x, q.y - t.y); if (d < dm) { dm = d; melhor = i; } }
    return melhor;
  },

  // Quem está revivendo alguém agora (os chefes às vezes vão atrás dele).
  quemRevive(){
    if (!this.jogadores) return null;
    for (let i = 0; i < this.jogadores.length; i++) { const d = this.dadosJogador(i); if (!d.p.morto && (d.p.revivendo || (!d.bot && this.tumulos.some(t => Math.hypot(d.p.x - t.x, d.p.y - t.y) < 34 && d.teclas.E.isDown)))) return i; }
    return null;
  },

  // Chefe: de vez em quando, mira em quem está revivendo, só para atrapalhar.
  focoDoChefe(e){
    if (e.tipo !== 'chefe' && e.tipo !== 'skinwalker') return null;
    if (!(this.agora < e.proxFoco)) { e.proxFoco = this.agora + IA.focoIntervalo; e.focando = Math.random() < IA.focoChance; }
    if (!e.focando) return null;
    return this.quemRevive();
  },

  inimigoPerto(p, lider){
    let melhor = null, dm = Infinity;
    for (const e of this.inimigos) {
      if (!e.s.visible || e.fase === 'dormindo' || e.tipo === 'boxeador' || e.morto) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y), dl = Math.hypot(e.x - lider.x, e.y - lider.y);
      if (Math.min(d, dl) > IA.alcanceVisao) continue;
      if (d < dm) { dm = d; melhor = e; }
    }
    return melhor;
  },

  // Um quadro de um aliado do computador (o pacote dele está ativo).
  atualizarBot(dt){
    const p = this.p, k = this.teclas, h = this.h;
    for (const n of ['W', 'A', 'S', 'D', 'Q']) k[n].isDown = false;
    k.J._justDown = false; k.Q._justDown = false;
    const humano = this.humanos().map(i => this.dadosJogador(i).p).find(q => !q.morto) || this.dadosJogador(0).p;
    let vx = 0, vy = 0;
    const ir = (x, y, parar = 8) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d > parar) { vx = dx/d; vy = dy/d; } return d; };
    // 1) alguém caiu: o encarregado vai até o túmulo e revive
    const t = this.tumulos.find(t => this.reviverDe(t) === this.jogAtivo);
    p.revivendo = null;
    if (t) {
      const d = ir(t.x, t.y, 14);
      if (d < 24) p.revivendo = t;
    } else {
      const alvo = this.inimigoPerto(p, humano), critico = this.critico();
      const recuar = this.heroiId === 'yone' ? critico : critico || p.vida < h.vida*IA.recuarAbaixo;   // o Yone é o tanque
      if (alvo && !recuar) {
        const d = Math.hypot(alvo.x - p.x, alvo.y - p.y), ang = Math.atan2(alvo.y - p.y, alvo.x - p.x);
        const temBola = this.itens[0] && this.itens[0].bola;
        if (this.heroiId === 'gatovei' && temBola && !this.bolaFora && d > 70) {   // Gatovei: lança a bola e depois entra no soco
          if (this.slot !== 0) this.slot = 0;
          if (d > IA.bolaLonge) ir(alvo.x, alvo.y);
          else { p.ang = ang; if (p.recarga <= 0) k.J._justDown = true; }
        } else {
          if (this.heroiId === 'gatovei' && temBola) this.slot = this.bolaFora ? null : 0;   // com a bola no ar, briga na mão
          if (this.heroiId === 'gatovei' && !this.bolaFora && d <= 70) this.slot = null;
          const alcance = this.alcanceGolpe() + alvo.r - 6;
          if (d > alcance) ir(alvo.x, alvo.y);
          else { p.ang = ang; if (p.recarga <= 0) k.J._justDown = true; }
        }
      } else if (alvo && recuar) {   // pouca vida: foge do inimigo, para perto do líder
        const ax = p.x - alvo.x, ay = p.y - alvo.y, d = Math.hypot(ax, ay) || 1;
        vx = ax/d*.7 + (humano.x - p.x)/(Math.hypot(humano.x - p.x, humano.y - p.y) || 1)*.5;
        vy = ay/d*.7 + (humano.y - p.y)/(Math.hypot(humano.x - p.x, humano.y - p.y) || 1)*.5;
      } else {
        if (this.heroiId === 'gatovei' && this.itens[0] && this.itens[0].bola && !this.bolaFora) this.slot = 0;
        // sem luta: segue o líder, cada um num lugar em volta dele; com pouca vida, usa a cura de Senkai
        const ang = p.idx*1.25 + 2.2, ox = humano.x + Math.cos(ang)*IA.distSeguir, oy = humano.y + Math.sin(ang)*IA.distSeguir*.6;
        ir(ox, oy, 18);
        if (!vx && !vy && this.cura && p.vida < h.vida*IA.curarAbaixo && (p.reservaAtiva ? p.reserva : p.sk) > 1.5) { k.Q.isDown = true; if (!(p.curaT > 0)) k.Q._justDown = true; }
      }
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
    const p = this.p, nome = this.h.nome, g = this.npcsGrupo, res = this.festivalRes, eu = this.heroiId;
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
      await c.fala(nome, res === 1 ? 'Primeiro lugar!' : 'Segundo lugar! Quase...');
      for (const n of g) if (!humanos.has(n.id)) await c.fala(n.nome, fala(n.id));
      await c.fala(nome, 'Mandamos bem! Daqui pra frente, a gente anda junto. Me sigam!');
      await c.fala(g[0].nome, 'Fechado! Se alguém cair, a gente levanta.');
      this.grupoSegue = true;
      this.criarBotsDoGrupo(); som('missao');
      this.faixa('O grupo agora segue você: eles lutam junto e revivem quem cair.', 5000);
      this.salvar();
    });
  },
};
