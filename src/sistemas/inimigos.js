import { MONSTROS, ZONAS } from '../dados/monstros.js';
import { REGRA } from '../regras.js';
import { BA, T, MH, MH_ARCO, VC, praia, m0, m1, MUNDO_W, ROXA, ROXA_X0, ESTRADA, MUSEU, ARENA_COGUMELO, ALDEIA, PORTO } from '../mundo/constantes.js';
import { $ } from '../util.js';
import { danoChefe } from './chefe.js';
import { COPIA_SW } from './skinwalker.js';
import { som } from '../audio/efeitos.js';

// Monstros comuns: onde nascem, como andam, dano por contato, animação e morte.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaInimigos = {
  naZona(x, y, zona){
    if (zona === 'praia') return x < (m0(y/T) - 3)*T && x > (praia(y/T) + 1)*T;
    if (zona === 'boxe') return this.dentroRingue(x, y, 0);
    if (zona === 'estrada') return x > ESTRADA.x0*T && x < (ESTRADA.x1 + 1)*T;
    if (zona === 'arenaCogumelo') return Math.hypot(x/T - ARENA_COGUMELO.centro.x, y/T - ARENA_COGUMELO.centro.y) < ARENA_COGUMELO.raio - .8;   // porão do Cogumelo Raivoso
    if (zona === 'museu') return x > MUSEU.x0*T && x < (MUSEU.x1 + 1)*T && y > MUSEU.y0*T && y < (MUSEU.y1 + 1)*T;
    if (zona === 'arena') return Math.hypot(x/T - BA.x - .5, y/T - BA.y - .5) < 8.3; // dentro da parede da arena (centro no meio do bloco, igual ao arenaC)
    const L = ROXA.lab;
    if (zona === 'porto') { const C = this.arenaPorto ? this.arenaPorto() : PORTO.cais; return x > (C.x0 + .4)*T && x < (C.x1 + .6)*T && y > (C.y0 + .6)*T && y < (C.y1 + .6)*T; }   // o cais do porto (src/sistemas/porto.js)
    if (zona === 'aldeia') return x > (ALDEIA.x0 + 12)*T && x < (ALDEIA.x1 - .5)*T && y > (ALDEIA.y0 + 1)*T && y < (ALDEIA.y1 - 1)*T;   // a aldeia dos canibais (2ª temporada)
    if (zona === 'laboratorio') return x > (L.x0 + .5)*T && x < (ROXA.paredeB - .6)*T && y > (L.y0 + .5)*T && y < (L.y1 + .5)*T;   // pátio e salão central
    if (zona === 'sw') return x > (ROXA.paredeB + .6)*T && x < (L.x1 + .5)*T && y > (L.y0 + .5)*T && y < (L.y1 + .5)*T;            // salão leste
    if (zona === 'roxa') return x > (ROXA_X0 + 1)*T && x < (L.x0 - 2)*T;                                                         // floresta roxa
    return x > (m1(y/T) + 3)*T && x < (MUNDO_W - 2)*T && Math.hypot(x/T - VC.x, y/T - VC.y) > 20 && Math.hypot(x/T - BA.x, y/T - BA.y) > 12;
  },

  // um lugar livre de grama (ou areia) numa região do mundo normal
  lugarLivre(zona){
    for (let n = 0; n < 600; n++) {
      const ty = 3 + Math.random()*(MH - 6), [a, b] = zona === 'praia' ? [praia(ty) + 1, m0(ty) - 3] : [m1(ty) + 3, MUNDO_W - 2];
      const x = (a + Math.random()*(b - a))*T, y = ty*T;
      if ([1, 2, 3].includes(this.tile(x, y)) && !this.bloqueado(x, y, 16) && this.naZona(x, y, zona)) return { x, y };
    }
    return null;
  },

  // Tira um monstro do jogo de vez (os de evento e os chefes escondidos não renascem).
  // sumir: em ms, some devagar (ele não foi derrotado: o dia chegou); sem isso, espera a explosão de partículas e apaga.
  removerInimigo(e, sumir){
    if (e.avisoPisao) { e.avisoPisao.destroy(); e.avisoPisao = null; }
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    if (sumir) this.tweens.add({ targets: [e.s, e.sb], alpha: 0, duration: sumir, onComplete: () => { e.s.destroy(); e.sb.destroy(); } });
    else this.time.delayedCall(500, () => { e.s.destroy(); e.sb.destroy(); });
  },

  criarInimigo(tipo, zona){
    if (zona === 'praia' && this.mapaEncolhido) return;   // a praia sumiu junto com a montanha (src/sistemas/mapa.js: encolherMapa)
    if (this.boxe && zona !== 'boxe') { this.time.delayedCall(3000, () => this.criarInimigo(tipo, zona)); return; }   // luta de boxe: espera acabar
    const M = MONSTROS[tipo], L = ROXA.lab; let x, y, n = 0;
    // retângulo onde procurar um lugar livre, e em que chão o monstro pode nascer
    const [xi, xf, yi, yf] = zona === 'praia' ? [(praia(24) + 5)*T, 42*T, 60, MH*T - 60]
      : zona === 'laboratorio' ? [(L.x0 + 1)*T, (ROXA.paredeB - 1)*T, (ROXA.salaBau.y1 + 2)*T, L.y1*T]   // fora da sala do baú
      : zona === 'roxa' ? [(ROXA_X0 + 2)*T, (L.x0 - 3)*T, 60, MH_ARCO*T - 60]
      : [(m1(24) + 4)*T, (MUNDO_W - 3)*T, 60, MH*T - 60];
    const chao = zona === 'laboratorio' ? [11] : zona === 'roxa' ? [8, 9] : [2, 3];
    do { x = xi + Math.random()*(xf - xi); y = yi + Math.random()*(yf - yi); n++; }
    while (n < 400 && (!chao.includes(this.tile(x, y)) || this.bloqueado(x, y, M.raio) || !this.naZona(x, y, zona) || Math.hypot(x - this.p.x, y - this.p.y) < 300 || (this.decorFestival && this.dentroRingue(x, y, -60))));
    return this.adicionarInimigo(tipo, zona, x, y);
  },

  adicionarInimigo(tipo, zona, x, y){
    const M = MONSTROS[tipo];
    const s = this.add.sprite(x, y, M.tex).setOrigin(.5, .88);
    const sb = this.add.image(x, y, 'sombra').setScale(M.raio/14);
    const k = M.escala || 1; if (k !== 1) { s.setScale(k); sb.setScale(M.raio/14); }
    if (tipo !== 'chefe' && zona !== 'sw') this.tweens.add({ targets: s, scaleY: k*(tipo === 'golem' || tipo === 'golemAnciao' ? .97 : .95), scaleX: k*1.02, duration: 380 + Math.random()*120, yoyo: true, repeat: -1 });
    // 2 jogadores: monstros +50% de vida e de força; os chefes, o dobro (N vezes, com N jogadores)
    const mult = !(this.coop || (this.onlineNormalCfg && Object.keys(this.onlineNormalCfg.jogadores || {}).length > 1)) ? 1 : tipo === 'chefe' ? 2 : tipo === 'boxeador' ? 1 : 1.5;
    if (M.tint) s.setTint(M.tint);
    const e = { tipo, zona, M, tint: M.tint, x, y, r: M.raio, vida: M.vida*mult, max: M.vida*mult, multGrupo: mult, s, sb, kx: 0, ky: 0, alvo: null, tAlvo: 0, flash: 0 };
    this.inimigos.push(e); return e;
  },

  matar(e){
    if (e.avisoPisao) { e.avisoPisao.destroy(); e.avisoPisao = null; }
    if (e.aoMorrer) { e.aoMorrer(e); return; }   // quem cuida da própria queda (src/sistemas/porto.js)
    if (e.tipo === 'boxeador') { e.vida = 1; this.fimRodadaBoxe(true); return; }   // nocaute no festival
    if (e.tipo === 'skinwalker') { this.derrotarSW(e); return; }
    if (e.tipo === 'invasor') { this.invasorCaiu(e); return; }   // museu do Reino dos Cogumelos
    if (e.tipo === 'canibal' || e.tipo === 'oca') { this.caiuNaAldeia(e); return; }   // aldeia dos canibais (src/sistemas/aldeia.js)
    if (e.tipo === 'cogumeloGigante') { this.raivosoDerrotado(e); return; }   // segredo do Reino dos Cogumelos (src/sistemas/cogumeloRaivoso.js)
    if (e.tipo === 'chefe' && e.revanche) {   // revanche no pilar: sem XP, sem moedas e sem pata
      this.particulas.setParticleTint(0xff3b3b); this.particulas.explode(30, e.x, e.y - 20);
      e.s.setVisible(false); e.sb.setVisible(false); this.chefe = null; $('chefe').classList.remove('on', 'furia');
      this.marcaPulo.clear(); this.estrelas.clear(); this.abrirArena(); this.cameras.main.shake(600, .01);
      this.fimRevanche('lobo'); this.fimTesteDev(); return;
    }
    if (e.tipo === 'chefe') this.camaraLenta();
    if (e.tipo === 'chefe') {
      for (let i = 0; i < 4; i++) this.time.delayedCall(i*150, () => { this.particulas.setParticleTint([0x9aa0b0, 0xff3b3b, 0xffd34d][i % 3]); this.particulas.explode(30, e.x + (Math.random() - .5)*60, e.y - 20); });
      e.s.setVisible(false); e.sb.setVisible(false); this.chefe = null; $('chefe').classList.remove('on');
      this.marcaPulo.clear(); this.estrelas.clear(); this.abrirArena(); this.aoDerrotarChefe();
      this.cameras.main.shake(600, .01); this.faixa('Você derrotou o Lobo Gigante!', 3000);
      this.ganharXp(e.M.xp); this.soltarMoedas(e); this.registrarAbate(e.tipo); this.conquistar('lobisomem');
      if (this.modoDev) { this.fimTesteDev(); return; }   // teste de desenvolvedor: sem a cena da pata
      this.cenaPata(e); return;
    }
    som('inimigoMorre');
    if (!e.semXp) { this.ganharXp(e.M.xp); this.soltarMoedas(e); this.registrarAbate(e.tipo); }
    if (e.tipo === 'loboDourado' || e.tipo === 'loboSombrio') this.aoDerrotarEvento(e);
    if (!e.semXp) this.desafioAbate(e);   // desafios do quadro (src/sistemas/desafios.js)
    if (e.tipo === 'golemAnciao') { this.anciaoDerrotado(e); return; }   // os lobos chamados na revanche não dão XP
    if (e.zona === 'arena' || e.semRespawn) { e.s.setVisible(false); e.sb.setVisible(false); this.particulas.setParticleTint(0x9aa0b0); this.particulas.explode(16, e.x, e.y - 8); return; }
    this.particulas.setParticleTint({ lobo: 0xd0d4da, loboAlfa: 0x6a7080, loboSombrio: 0x7c86ff, loboDourado: 0xffd34d, golem: 0xa8b0bc, cobra: 0x5c963e, rato: 0x8aff6a, aranha: 0x5a2a6a }[e.tipo]); this.particulas.explode(16, e.x, e.y - 8);
    e.s.setVisible(false); e.sb.setVisible(false);
    this.time.delayedCall(8000, () => { const i = this.inimigos.indexOf(e); if (i >= 0) { e.s.destroy(); e.sb.destroy(); this.inimigos.splice(i, 1); this.criarInimigo(e.tipo, e.zona); } });
  },

  // Depois de dormir: todos os monstros comuns voltam, com a vida cheia, cada um na sua região.
  repovoarMonstros(){
    for (const e of [...this.inimigos]) {
      if (!e.zona || !ZONAS[e.zona]) continue;   // chefes, lobos da arena e lutadores ficam como estão
      e.s.destroy(); e.sb.destroy(); { const _i = this.inimigos.indexOf(e); if (_i >= 0) this.inimigos.splice(_i, 1); }
    }
    for (const zona in ZONAS) for (const tipo in ZONAS[zona]) for (let i = 0; i < ZONAS[zona][tipo]; i++) this.criarInimigo(tipo, zona);
    if (this.repovoarCogumelos) this.repovoarCogumelos();   // Reino dos Cogumelos: as árvores-cogumelo colhidas nascem de novo
    if (this.repovoarMacacos) this.repovoarMacacos();   // os macacos voltam para as árvores (src/sistemas/macacos.js)
  },

  atualizarInimigos(dt){
    this.barras.clear();
    for (const e of this.inimigos) {
      if (!e.s.visible) continue;
      // longe da tela, os monstros comuns ficam parados (economiza processamento; ninguém vê)
      if (e.tipo !== 'chefe' && e.tipo !== 'skinwalker' && !this.pertoDeAlguem(e)) continue;
      if (this.jogadores) this.usar(this.alvoInimigo(e));   // 2 jogadores: o monstro persegue o herói mais perto
      this.atualizarInimigo(e, dt);
      if (this.estado !== 'jogando') { if (this.jogadores) this.usar(0); return; }
    }
    if (this.jogadores) this.usar(0);
    this.separarCorpos();
  },

  // herói vivo mais perto do monstro (no boxe, o lutador só enxerga quem está no ringue)
  alvoInimigo(e){
    if (e.tipo === 'boxeador' && this.boxe) return this.boxe.idx || 0;   // o lutador só olha para quem está no ringue
    if (e.alvoIdx !== undefined && this.heroisVivos().includes(e.alvoIdx)) return e.alvoIdx;   // invasor do museu: cada um no seu herói
    const foco = this.focoDoChefe ? this.focoDoChefe(e) : null;   // chefes às vezes atrapalham quem está revivendo (src/sistemas/bots.js)
    if (foco !== null && foco !== undefined) return foco;
    let melhor = 0, dm = Infinity;
    for (const i of this.heroisVivos()) { const q = this.dadosJogador(i).p, d = Math.hypot(q.x - e.x, q.y - e.y); if (d < dm) { dm = d; melhor = i; } }
    return melhor;
  },
  pertoDeAlguem(e){
    for (const i of this.heroisVivos()) { const q = this.dadosJogador(i).p; if (Math.abs(e.x - q.x) < 1100 && Math.abs(e.y - q.y) < 800) return true; }
    return false;
  },

  // Colisão entre corpos: monstros não entram uns nos outros nem no herói; no contato, um empurra o outro.
  // Quem tem menos peso (M.peso baixo, como o Lobo Gigante) quase não sai do lugar: quem é empurrado é o outro.
  separarCorpos(){
    const PESO_HEROI = .5;
    const ativo = e => e.s.visible && e.tipo !== 'pvpAlvo' && !['dormindo', 'pulando', 'transformando', 'mirandoPulo'].includes(e.fase) && !e.morto && this.pertoDeAlguem(e);
    const L = this.inimigos.filter(ativo);
    const empurrar = (a, b, pa, pb) => {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d >= min) return;
      const nx = d > .01 ? dx/d : 1, ny = d > .01 ? dy/d : 0, sobra = min - d, total = pa + pb || 1;
      this.mover(a, -nx*sobra*pa/total, -ny*sobra*pa/total);
      this.mover(b, nx*sobra*pb/total, ny*sobra*pb/total);
    };
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j];
      if (Math.abs(a.x - b.x) > 80 || Math.abs(a.y - b.y) > 80) continue;
      empurrar(a, b, a.M.peso ?? 1, b.M.peso ?? 1);
    }
    for (const i of this.heroisVivos()) this.comJogador(i, () => this.separarHeroi(L, empurrar, PESO_HEROI));
  },

  separarHeroi(L, empurrar, PESO_HEROI){
    const p = this.p;
    if (p.dashT > 0 || this.estado !== 'jogando' || p.morto) return;   // no dash (e no dash cortante) o herói atravessa
    for (const e of L) {
      if (Math.abs(e.x - p.x) > 80 || Math.abs(e.y - p.y) > 80) continue;
      if (e.fase === 'investindo' || e.fase === 'rolando' || e.fase === 'dashSW' || e.fase === 'bote') continue;   // ataques em movimento passam por cima (e acertam)
      empurrar(p, e, PESO_HEROI, e.M.peso ?? 1);
    }
  },

  // Andando (não nos ataques em linha reta), desvia de obstáculos: sonda um pouco à frente e, se bater, tenta ângulos
  // para os lados, sempre para o mesmo lado por um tempo; se ficar travado, troca de lado.
  desviarObstaculos(e, vx, vy, dt){
    const v = Math.hypot(vx, vy);
    if (v < 1 || ['investindo', 'rolando', 'dashSW', 'esquivaSW', 'bote'].includes(e.fase)) { e.tTravado = 0; return [vx, vy]; }
    const r = Math.max(10, e.r*.8), sonda = Math.max(22, e.r + 10);
    const livre = a => !this.bloqueado(e.x + Math.cos(a)*sonda, e.y + Math.sin(a)*sonda, r);
    let a = Math.atan2(vy, vx);
    if (e.tDesvio > 0) { e.tDesvio -= dt; if (livre(a + e.angDesvio)) a += e.angDesvio; }
    else if (!livre(a)) {
      const lado = e.ladoDesvio || (e.ladoDesvio = Math.random() < .5 ? 1 : -1);
      for (const off of [.6, 1.1, 1.6, 2.1, 2.6]) {
        if (livre(a + off*lado)) { e.angDesvio = off*lado; break; }
        if (livre(a - off*lado)) { e.angDesvio = -off*lado; break; }
      }
      if (e.angDesvio) { a += e.angDesvio; e.tDesvio = .35; }
    } else e.angDesvio = 0;
    // travado (quase não andou): troca de lado e insiste um pouco mais
    const mov = Math.hypot(e.x - (e.ux ?? e.x), e.y - (e.uy ?? e.y)); e.ux = e.x; e.uy = e.y;
    e.tTravado = mov < v*dt*.25 ? (e.tTravado || 0) + dt : 0;
    if (e.tTravado > .5) { e.ladoDesvio = -(e.ladoDesvio || 1); e.angDesvio = 1.4*e.ladoDesvio; e.tDesvio = .7; e.tTravado = 0; }
    return [Math.cos(a)*v, Math.sin(a)*v];
  },

  // Persegue ou passeia, respeita a própria região, causa dano por contato e desenha a barra de vida.
  atualizarInimigo(e, dt){
    if (e.tipo === 'pvpAlvo') return;   // PvP: só acompanha o herói (src/sistemas/pvp.js)
    const p = this.p;
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    let vx = 0, vy = 0;
    if (e.mover && e.mover(e, dt, dx, dy, d)) [vx, vy] = e.vMov;   // monstro com o movimento próprio (contrabandistas e o Linus: src/sistemas/porto.js)
    else if (e.tipo === 'chefe') [vx, vy] = this.movimentoChefe(e, dt, dx, dy, d);
    else if (e.tipo === 'skinwalker' && this.movimentoSW(e, dt, dx, dy, d)) [vx, vy] = e.vSW;
    else if (e.tipo === 'boxeador' && this.movimentoBoxe(e, dt, dx, dy, d)) [vx, vy] = e.vBox;
    else if (e.tipo === 'invasor' && this.movimentoInvasor(e, dt, dx, dy, d)) [vx, vy] = e.vInv;
    else if ((e.tipo === 'canibal' || e.tipo === 'oca') && this.movimentoCanibal(e, dt, dx, dy, d)) [vx, vy] = e.vCan;
    else if (e.tipo === 'cogumeloGigante' && this.movimentoRaivoso(e, dt, dx, dy, d)) [vx, vy] = e.vRaiv;   // segredo do Reino dos Cogumelos (src/sistemas/cogumeloRaivoso.js)
    else if (e.tipo === 'miniCogumelo' && this.movimentoMini(e, dt)) [vx, vy] = e.vMini;   // src/sistemas/reinoCogumelos.js   // festival (src/sistemas/festival.js)
    else if (e.M.foge && d < e.M.alcance) { vx = -dx/d*e.M.vel; vy = -dy/d*e.M.vel; }   // lobo dourado: corre do herói (src/sistemas/eventos.js)
    else if (e.M.alcanceBote && this.boteCobra(e, dt, dx, dy, d)) [vx, vy] = e.vBote;   // cobra e aranha dão bote
    else if (e.M.pisao && this.pisaoGolem(e, dt, d)) vx = vy = 0;   // golem: pisa no chão (cratera)
    else if (d < e.M.alcance * (p.agachado ? REGRA.alcanceAgachado : 1)) { const v = e.M.vel*(e.berserk > 0 ? COPIA_SW.berserkVel : 1); vx = dx/d*v; vy = dy/d*v; }   // berserk (cópia do Yone): mais rápido
    else { e.tAlvo -= dt; if (e.tAlvo <= 0 || !e.alvo) { e.alvo = { x: e.x + (Math.random() - .5)*160, y: e.y + (Math.random() - .5)*160 }; e.tAlvo = 2 + Math.random()*2; }
      const ax = e.alvo.x - e.x, ay = e.alvo.y - e.y, ad = Math.hypot(ax, ay); if (ad > 4) { vx = ax/ad*30; vy = ay/ad*30; } }
    if (e.tipo === 'skinwalker' || e.M.foge) [vx, vy] = this.desviarObstaculos(e, vx, vy, dt);   // não fica preso atrás dos tubos e mesas do laboratório
    if (e.tStun > 0) { e.tStun -= dt; vx = vy = 0; }   // atordoado: não anda nem ataca
    this.atualizarVenenoInimigo(e, dt); if (!e.s.visible || this.estado !== 'jogando') return;
    const ax0 = e.x, ay0 = e.y;
    this.mover(e, (vx + e.kx)*dt, (vy + e.ky)*dt); e.kx *= .85; e.ky *= .85;
    if (!this.naZona(e.x, e.y, e.zona)) { e.x = ax0; e.y = ay0; e.alvo = null; } // monstros não saem da sua região
    this.interacoesEmpurrao(e, ax0, ay0, dt);   // voando de um empurrão: bate em árvore/parede ou em outro monstro (src/sistemas/interacoes.js)
    // Lobo Gigante encostado na parede (depois de um pulo ou de um empurrão): escorrega para o meio da arena em vez de ficar preso
    if (e.tipo === 'chefe' && e.zona === 'arena' && e.fase !== 'pulando' && e.fase !== 'investindo' && (this.bloqueado(e.x, e.y, e.r*.9) || !this.naZona(e.x, e.y, e.zona))) {
      const c = this.arenaC, cd = Math.hypot(c.x - e.x, c.y - e.y) || 1, passo = Math.min(cd, 160*dt);
      e.x += (c.x - e.x)/cd*passo; e.y += (c.y - e.y)/cd*passo;
    }
    // investida que não avança = bateu na parede da arena (ou num obstáculo): fica atordoado
    // (no quadro em que a investida começa ele ainda está parado, então só vale quando ele tenta andar)
    const tentou = Math.hypot(vx, vy)*dt;
    if (e.fase === 'investindo' && tentou > 1 && Math.hypot(e.x - ax0, e.y - ay0) < tentou*.3) this.baterNaParede(e);
    if (e.fase === 'rolando' && tentou > 1 && Math.hypot(e.x - ax0, e.y - ay0) < tentou*.3) this.rolagemBateu(e);   // golem do skinwalker
    const forma = e.forma || e.tipo;   // o skinwalker se comporta como a forma atual
    if (vx && forma !== 'copia') e.s.setFlipX(['lobo', 'loboAlfa', 'loboSombrio', 'loboDourado', 'cobra', 'rato', 'aranha', 'golem', 'golemAnciao', 'chefe', 'lobisomem'].includes(forma) ? vx < 0 : false);
    if (!e.M.foge && d < p.r + e.r + 4 + (e.corteRapido > 0 ? COPIA_SW.alcanceCorte : 0) + (e.alcanceArmaSW || 0) && e.fase !== 'dormindo' && e.fase !== 'pulando' && e.fase !== 'atordoado' && e.fase !== 'transformando' && !(e.tStun > 0) && !e.semContato) {
      const bruto = e.fase === 'investindo' ? e.M.danoInvestida : e.fase === 'bote' ? e.M.danoBote : e.fase === 'rolando' ? e.M.dano*2 : e.M.dano;
      const acertou = this.tomarDano(Math.round(danoChefe(e, bruto)*(e.berserk > 0 ? COPIA_SW.berserkDano : 1)), e);
      if (acertou && e.fase === 'dashSW') this.atordoarHeroi(COPIA_SW.atordoaDash);   // dash cortante da cópia: atordoa o herói
      if (acertou && e.fase === 'rolando') this.rolagemAcertou(e);
      if (acertou && (e.tipo === 'chefe' || e.forma === 'lobisomem') && e.fase === 'investindo') this.investidaAcertou(e);
      if (acertou && e.M.veneno) this.envenenar(e.M.veneno, e.M.venenoDps);
    }
    // cor: branco piscando quando apanha; o skinwalker controla a própria cor (brilhos de transformação, avisos de ataque)
    e.flash -= dt;
    if (e.flash > 0) { e.s.setTintFill(0xffffff); e.piscando = true; }
    else if (e.tipo === 'skinwalker') { if (e.piscando) { e.piscando = false; e.s.clearTint(); } }
    else if (e.tipo !== 'chefe' && forma !== 'lobisomem') { if (e.fase !== 'preparandoBote' && e.fase !== 'preparandoSoco' && e.fase !== 'preparandoLinha') e.s.clearTint(); } else if (!['preparando', 'preparandoGarra', 'dormindo', 'atordoado'].includes(e.fase)) e.s.clearTint();
    if (e.tint && e.flash <= 0 && !(e.veneno > 0) && !(e.tStun > 0) && e.fase !== 'preparandoBote' && e.fase !== 'preparandoSoco' && e.fase !== 'preparandoLinha') e.s.setTint(e.tint);   // cor dos monstros de evento
    if (e.veneno > 0 && e.flash <= 0) e.s.setTint(0xa6ff8a);   // envenenado (adaga do Xeno): esverdeado
    if (e.tStun > 0 && e.flash <= 0) {
      e.s.setTint(0xa8b4d0);
      for (let i = 0; i < 2; i++) { const a = this.agora*6 + i*Math.PI; this.barras.fillStyle(0xffd34d, 1).fillCircle(e.x + Math.cos(a)*12, e.y - e.r*2 - 14 + Math.sin(a)*4, 2.5); }
    }
    e.s.setPosition(e.x, e.y).setDepth(e.y); e.sb.setPosition(e.x, e.y).setDepth(e.y - 1);
    this.animarInimigo(e, vx, vy);
    if (e.flutuar) { e.s.y -= e.flutuar; if (e.maos) e.maos.y -= e.flutuar; e.sb.setScale((e.r/14)*(1 - e.flutuar/60)); }
    if (e.vida < e.max && e.tipo !== 'chefe' && e.tipo !== 'skinwalker') { const by = e.y - e.r*2 - 10; this.barras.fillStyle(0x0b141a, .85).fillRect(e.x - 15, by, 30, 5); this.barras.fillStyle(0xff6b6b, 1).fillRect(e.x - 14, by + 1, 28*e.vida/e.max, 3); }
  },

  // Golem: com o herói a menos de ~2 golens, para, pisca em vermelho e, depois de 1 s, bate no chão: abre uma cratera
  // em volta e machuca quem estiver dentro. Dá para fugir no aviso. Devolve true enquanto está parado no golpe.
  pisaoGolem(e, dt, d){
    const P = e.M.pisao; e.tPisao = (e.tPisao ?? 1) - dt;
    if (e.tPose > 0) { e.tPose -= dt; return true; }   // logo depois do pisão: fica um instante agachado
    if (e.fase === 'preparandoSoco') {
      e.tFase -= dt;
      e.s.setTint(Math.floor(e.tFase*10) % 2 ? 0xff3030 : 0xffffff);
      if (e.avisoPisao) e.avisoPisao.setPosition(e.x, e.y).setAlpha(.5 + .5*Math.sin(e.tFase*20));
      if (e.tFase <= 0) { e.fase = null; e.tPisao = P.espera; e.tPose = .7; e.s.clearTint(); this.baterNoChao(e, P); }
      return true;
    }
    const L = e.M.linha;
    if (L) {
      e.tLinha = (e.tLinha ?? 2) - dt;
      if (e.fase === 'preparandoLinha') {
        e.tFase -= dt;
        e.s.setTint(Math.floor(e.tFase*10) % 2 ? 0xff3030 : 0xffffff);
        if (e.avisoPisao) e.avisoPisao.setAlpha(.5 + .5*Math.sin(e.tFase*20));
        if (e.tFase <= 0) { e.fase = null; e.tLinha = L.espera; e.tPisao = Math.max(e.tPisao, 1); e.tPose = .8; e.s.clearTint(); this.linhaDestruicao(e, L); }
        return true;
      }
      const al = this.aliadoMaisPerto ? this.aliadoMaisPerto(e.x, e.y) : null, miraAliado = al && al.d >= P.raio*.85 && al.d <= L.alcance && (al.d < d || d > L.alcance);
      if ((miraAliado || (d >= P.raio*.85 && d <= L.alcance && this.visao(e.x, e.y, this.p.x, this.p.y, null))) && e.tLinha <= 0 && !(e.tStun > 0)) {
        const q = miraAliado ? al.A : this.p;   // às vezes ele mira no Gordão ou no Erik
        e.fase = 'preparandoLinha'; e.tFase = L.aviso; e.angLinha = Math.atan2(q.y - e.y, q.x - e.x); som('aviso');
        // o retângulo vermelho no chão: a linha que vai rachar (do golem para a frente)
        if (e.avisoPisao) e.avisoPisao.destroy();
        e.avisoPisao = this.add.rectangle(e.x + Math.cos(e.angLinha)*L.alcance/2, e.y + Math.sin(e.angLinha)*L.alcance/2, L.alcance, L.largura, 0xff2020, .16)
          .setStrokeStyle(3, 0xff3030, .9).setRotation(e.angLinha).setDepth(-8300);
        return true;
      }
    }
    const alP = this.aliadoMaisPerto ? this.aliadoMaisPerto(e.x, e.y) : null;   // (o Gordão ou o Erik perto também fazem ele pisar)
    if (((d < P.raio*.85 && this.visao(e.x, e.y, this.p.x, this.p.y, null)) || (alP && alP.d < P.raio*.8)) && e.tPisao <= 0 && !(e.tStun > 0)) {
      e.fase = 'preparandoSoco'; e.tFase = P.aviso; som('aviso');
      // o círculo vermelho no chão: mostra até onde o pisão vai pegar
      if (e.avisoPisao) e.avisoPisao.destroy();
      e.avisoPisao = this.add.circle(e.x, e.y, P.raio, 0xff2020, .16).setStrokeStyle(3, 0xff3030, .9).setDepth(-8300);
      return true;
    }
    return false;
  },
  // A linha de destruição do golem: o chão racha numa faixa reta (que some como a cratera) e machuca quem estiver nela.
  linhaDestruicao(e, L){
    this.cameras.main.shake(300, .01); som('impacto');
    if (e.avisoPisao) { e.avisoPisao.destroy(); e.avisoPisao = null; }
    const a = e.angLinha, ca = Math.cos(a), sa = Math.sin(a);
    if (!this.textures.exists('rachaduraLinha')) {
      const g = this.make.graphics({ add: false }), W = 256, H = 64;
      g.fillStyle(0x3e2f22, .45).fillRoundedRect(0, 8, W, H - 16, 20);
      g.fillStyle(0x2a1f16, .6).fillRoundedRect(6, 22, W - 12, H - 44, 10);
      g.lineStyle(3, 0x1e150e, .85); let y = H/2;
      for (let x = 4; x < W - 4; x += 14) { const ny = H/2 + (Math.sin(x*.37)*10); g.lineBetween(x, y, x + 14, ny); if (x % 42 === 4) g.lineBetween(x + 7, (y + ny)/2, x + 12, (y + ny)/2 + (x % 84 === 4 ? 16 : -16)); y = ny; }
      g.generateTexture('rachaduraLinha', W, H); g.destroy();
    }
    const c = this.add.image(e.x + ca*L.alcance/2, e.y + sa*L.alcance/2, 'rachaduraLinha').setDepth(-8500).setRotation(a).setDisplaySize(L.alcance, L.largura*1.3);
    this.tweens.add({ targets: c, alpha: 0, delay: 2800, duration: 1200, onComplete: () => c.destroy() });
    // a poeira vai correndo pela linha
    for (let k = 1; k <= 8; k++) this.time.delayedCall(k*45, () => { this.particulas.setParticleTint(0x8a7356); this.particulas.explode(6, e.x + ca*L.alcance*k/8, e.y + sa*L.alcance*k/8); });
    const atingir = () => {
      const p = this.p; if (p.morto) return;
      const dx = p.x - e.x, dy = p.y - e.y, ao = dx*ca + dy*sa, lado = Math.abs(-dx*sa + dy*ca);
      if (ao > -20 && ao < L.alcance && lado < L.largura/2 + 10) this.tomarDano(Math.round(L.dano*(e.multGrupo || 1)), e);
    };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, atingir)); else atingir();
    if (this.danoAliadosPorto) this.danoAliadosPorto(q => { const dx = q.x - e.x, dy = q.y - e.y, ao = dx*ca + dy*sa; return ao > -20 && ao < L.alcance && Math.abs(-dx*sa + dy*ca) < L.largura/2 + 10; }, L.dano, e);
  },
  baterNoChao(e, P){
    this.cameras.main.shake(260, .008); som('impacto');
    if (e.avisoPisao) { e.avisoPisao.destroy(); e.avisoPisao = null; }
    this.particulas.setParticleTint(0x8a7356); this.particulas.explode(22, e.x, e.y);
    // cratera: some sozinha depois de uns segundos
    if (!this.textures.exists('crateraRedonda')) {   // (redonda, do mesmo tamanho do círculo do aviso)
      const g = this.make.graphics({ add: false }), R = 64;
      g.fillStyle(0x3e2f22, .5).fillCircle(R, R, R);
      g.fillStyle(0x2a1f16, .55).fillCircle(R, R, R*.55);
      g.lineStyle(3, 0x2a1f16, .8);
      for (let i = 0; i < 9; i++) { const a = i/9*Math.PI*2 + .3*Math.sin(i*7), r1 = R*.45, r2 = R*(.8 + .18*Math.sin(i*3));
        g.lineBetween(R + Math.cos(a)*r1, R + Math.sin(a)*r1, R + Math.cos(a)*r2, R + Math.sin(a)*r2); }
      g.generateTexture('crateraRedonda', R*2, R*2); g.destroy();
    }
    const c = this.add.image(e.x, e.y, 'crateraRedonda').setDepth(-8500).setScale(P.raio/64);
    this.tweens.add({ targets: c, alpha: 0, delay: 2800, duration: 1200, onComplete: () => c.destroy() });
    const anel = this.add.circle(e.x, e.y, 10, 0xd9c29a, 0).setStrokeStyle(4, 0xd9c29a, .8).setDepth(-8400);
    this.tweens.add({ targets: anel, radius: P.raio, alpha: 0, duration: 380, onComplete: () => anel.destroy() });
    // machuca todos os heróis dentro do círculo
    const atingir = () => { const p = this.p; if (!p.morto && Math.hypot(p.x - e.x, p.y - e.y) < P.raio) this.tomarDano(Math.round(P.dano*(e.multGrupo || 1)), e); };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, atingir)); else atingir();
    if (this.danoAliadosPorto) this.danoAliadosPorto(q => Math.hypot(q.x - e.x, q.y - e.y) < P.raio, P.dano, e);   // o Gordão e o Erik também
  },

  // Cobra: anda devagar como os lobos, mas quando chega perto se enrola (pisca) e dá um bote rápido.
  // Devolve true enquanto o bote está controlando o movimento (a velocidade fica em e.vBote).
  boteCobra(e, dt, dx, dy, d){
    const p = this.p; e.tBote = (e.tBote ?? 1) - dt;
    if (e.fase === 'preparandoBote') {
      e.tFase -= dt; e.vBote = [0, 0]; e.s.setFlipX(dx < 0);
      e.s.setTint(Math.floor(e.tFase*12) % 2 ? 0xffe066 : 0xffffff);
      if (e.tFase <= 0) { e.fase = 'bote'; e.tFase = .6;   // o bote vai o dobro de longe
        e.dir = Math.atan2(dy, dx); e.s.clearTint(); }
      return true;
    }
    if (e.fase === 'bote') {
      e.tFase -= dt; e.vBote = [Math.cos(e.dir)*e.M.velBote, Math.sin(e.dir)*e.M.velBote];
      if (e.tFase <= 0) { e.fase = null; e.tBote = 1.8 + Math.random()*1.2; }
      return true;
    }
    if (d < e.M.alcanceBote && e.tBote <= 0 && this.visao(e.x, e.y, p.x, p.y, null)) { e.fase = 'preparandoBote'; e.tFase = .45; e.vBote = [0, 0]; return true; }
    return false;
  },

  // Trote dos lobos, balanço do golem e respiração do chefe.
  animarInimigo(e, vx, vy){
    const t = e.forma || e.tipo;   // o skinwalker anima como a forma atual
    const mov = Math.hypot(vx, vy) > 1;
    if (t === 'chefe' || t === 'lobisomem' || t === 'quimera') { this.animarChefe(e, mov); return; }   // a quimera usa o corpo do lobisomem
    if (e.heroi || t === 'macaco') { this.animarSW(e, vx, vy); return; }                                 // cópias de heróis (e do próprio jogador)
    // arte nova (ferramentas/arte/monstros_hd.py): anda e parado são animações de verdade
    const tex = e.s.texture.key;
    if (this.anims.exists(`${tex}_pisaoPrep`) && (e.fase === 'preparandoSoco' || e.fase === 'preparandoLinha' || e.tPose > 0)) {   // pisão com quadros próprios (Golem Ancião)
      e.s.play(e.fase === 'preparandoSoco' || e.fase === 'preparandoLinha' ? `${tex}_pisaoPrep` : e.tPose > .45 ? `${tex}_pisaoBate` : `${tex}_pisaoDepois`, true); return;
    }
    if (t === 'cobra' && (e.fase === 'bote' || e.fase === 'preparandoBote')) { e.s.play(e.fase === 'bote' ? 'cobra_bote' : 'cobra_preparo', true); return; }
    if (this.anims.exists(`${tex}_anda`)) e.s.play(mov ? `${tex}_anda` : `${tex}_parado`, true);
  }
};
