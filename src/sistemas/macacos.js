import { T, MW, MH, BA, VC, semente } from '../mundo/constantes.js';

// Macacos: ficam no alto das árvores (perto das estradas, e alguns do lado da praia) e jogam bananas no jogador.
// As bananas fazem uma curva em direção ao jogador, então andar em linha reta não basta para desviar.
// Não dá para acertar o macaco: o único jeito de derrotá-lo é derrubar a árvore dele
// (com um soco de Senkai ou com o machadinho).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
const MACACO = {
  quantidade: 6,        // do outro lado da montanha, perto das estradas
  quantidadePraia: 3,   // antes da montanha
  curva: 2.4,           // quanto a banana consegue virar por segundo (radianos), para perseguir o jogador
  vidaBanana: 1.8,      // segundos até a banana cair no chão
  distEstrada: 5,       // árvore a até 5 blocos de uma estrada de terra
  espacamento: 9,       // blocos entre um macaco e outro
  alcance: 300,         // distância em que ele começa a jogar bananas
  intervalo: [1.5, 2.4],// segundos entre um arremesso e outro
  velBanana: 240,
  danoBanana: 3,
  alturaCopa: 46,       // onde ele fica sentado, acima do pé da árvore
  disfarceLucas: 110,   // o Lucas se disfarça: os macacos só percebem ele quando chega bem perto
};

export const sistemaMacacos = {
  criarMacacos(){
    this.macacos = []; this.bananas = [];
    const ehEstrada = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && this.mapa[y][x] === 7;
    const pertoEstrada = o => {
      const tx = Math.floor(o.x/T), ty = Math.floor(o.y/T), R = MACACO.distEstrada;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++)
        if (dx*dx + dy*dy <= R*R && ehEstrada(tx + dx, ty + dy)) return true;
      return false;
    };
    // nenhum macaco dentro da arena do chefe, nem dentro (ou na beira) da área segura da vila: de lá ele não conseguiria atacar
    const fora = o => Math.hypot(o.x/T - BA.x, o.y/T - BA.y) > 11 && Math.hypot(o.x/T - VC.x, o.y/T - VC.y) > 22 && !o.aldeia;   // (nenhum na aldeia dos canibais)
    const rnd = semente(424242);
    const candidatas = this.obstaculos.filter(o => o.arvore && pertoEstrada(o) && fora(o))
      .map(o => ({ o, k: rnd() })).sort((a, b) => a.k - b.k).map(c => c.o);
    // do lado da praia não há estradas: vale qualquer árvore antes da montanha, longe do ponto de partida
    const praia = this.obstaculos.filter(o => o.arvore && o.x < 44*T && Math.hypot(o.x - this.inicio.x, o.y - this.inicio.y) > 10*T)
      .map(o => ({ o, k: rnd() })).sort((a, b) => a.k - b.k).map(c => c.o);
    const colocar = (lista, n) => {
      let postos = 0;
      for (const o of lista) {
        if (postos >= n) break;
        if (this.macacos.some(m => Math.hypot(m.arvore.x - o.x, m.arvore.y - o.y) < MACACO.espacamento*T)) continue;
        const m = { arvore: o, x: o.x, y: o.y - MACACO.alturaCopa, vivo: true, t: 1 + Math.random(), tPose: 0,
          spr: this.add.sprite(o.x, o.y - MACACO.alturaCopa, 'macaco', 0).setOrigin(.5, .8).setDepth(o.y + 2) };
        o.macaco = m; this.macacos.push(m); postos++;
      }
    };
    colocar(candidatas, MACACO.quantidade);
    colocar(praia, MACACO.quantidadePraia);
  },

  atualizarMacacos(dt){
    // alvo de cada macaco: o herói vivo mais perto (jogador ou aliado do computador)
    // quem está na área segura (a vila) não vira alvo dos macacos
    // o Lucas se disfarça: os macacos só enxergam ele de bem perto (MACACO.disfarceLucas)
    const herois = (this.jogadores ? this.heroisVivos().map(i => ({ i, p: this.dadosJogador(i).p, id: this.dadosJogador(i).heroiId })) : [{ i: 0, p: this.p, id: this.heroiId }])
      .filter(h => !this.naAreaSegura(h.p.x, h.p.y));
    const pDe = i => this.jogadores ? this.dadosJogador(i).p : this.p;
    for (const m of this.macacos) {
      if (!m.vivo) continue;
      let alvo = herois[0], dm = Infinity;
      alvo = null;
      for (const h of herois) {
        const d = Math.hypot(h.p.x - m.x, h.p.y - m.y);
        if (h.id === 'lucas' && d > MACACO.disfarceLucas) continue;   // longe: ele passa por mais um macaco no meio das folhas
        if (d < dm) { dm = d; alvo = h; }
      }
      if (!alvo) continue;
      const p = alvo.p;
      m.spr.setFlipX(p.x < m.x);
      m.tPose -= dt; m.spr.setFrame(m.tPose > 0 ? 1 : 0);
      m.spr.y = m.y + Math.sin(this.agora*3 + m.x)*1.2;    // balança no galho
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d > MACACO.alcance || !m.arvore.ativo || this.arenaFechada) continue;   // na luta com o chefe, ficam quietos
      m.t -= dt;
      if (m.t <= 0) {
        m.t = MACACO.intervalo[0] + Math.random()*(MACACO.intervalo[1] - MACACO.intervalo[0]);
        m.tPose = .3; this.jogarBanana(m, false, null, alvo.i);
      }
    }
    // bananas voando
    for (let i = this.bananas.length - 1; i >= 0; i--) {
      const b = this.bananas[i];
      // curva em direção ao jogador, com velocidade constante
      // refletida pelo Xeno: persegue quem jogou
      const p = pDe(b.alvo || 0);
      const dono = b.refletida ? b.dono : null, mira = dono ? { x: dono.x, y: dono.y - (dono.arvore ? 0 : 20) } : { x: p.x, y: p.y - 16 };
      const alvo = Math.atan2(mira.y - b.y, mira.x - b.x), atual = Math.atan2(b.vy, b.vx);
      const giro = Math.max(-b.curva*dt, Math.min(b.curva*dt, Math.atan2(Math.sin(alvo - atual), Math.cos(alvo - atual))));
      b.vx = Math.cos(atual + giro)*b.vel; b.vy = Math.sin(atual + giro)*b.vel;
      const bx0 = b.x, by0 = b.y; b.x += b.vx*dt; b.y += b.vy*dt; b.vida -= dt;
      if (this.cruzaBarreira && this.cruzaBarreira(bx0, by0, b.x, b.y)) b.vida = 0;   // nenhuma banana atravessa a barreira do Kaiser
      if (!b.refletida && this.naAreaSegura(b.x, b.y)) b.vida = 0;   // nenhuma banana entra na área segura (a vila)
      b.spr.setPosition(b.x, b.y).setDepth(b.y + 30).rotation += dt*14;
      let acertou = false;
      if (b.refletida) {
        if (dono && Math.hypot(b.x - mira.x, b.y - mira.y) < 20) {
          acertou = true;
          if (dono.arvore) { if (dono.vivo) this.derrubarMacaco(dono, b.vx); }                         // o macaco cai do galho
          else if (dono.s && dono.s.visible) this.ferirInimigo(dono, MACACO.danoBanana*4, 'Banana de volta! ' + MACACO.danoBanana*4, '#ffe066', false);
        }
      } else if (this.bananaNoMonstro(b)) acertou = true;   // passou por um monstro: acerta ele (src/sistemas/interacoes.js)
      else if (!p.morto && Math.hypot(b.x - p.x, b.y - (p.y - 16)) < 16) {
        const acertar = () => {
          if (b.dono && b.dono.arvore) { b.dono.hostil = this.agora; (b.dono.atacou || (b.dono.atacou = {}))[this.jogAtivo || 0] = this.agora; }   // o grupo revida no macaco
          if (p.refletir > 0 && p.invul <= 0) { this.refletirBanana(b); return 'refletiu'; }
          this.tomarDano(Math.round(MACACO.danoBanana*(this.temTrofeu('macaco') ? .5 : 1)), b);   // troféu dos macacos: metade return 'acertou';
        };
        const r = this.jogadores ? this.comJogador(b.alvo || 0, acertar) : acertar();
        if (r === 'refletiu') continue;
        acertou = true;
      }
      const t = this.tile(b.x, b.y), parede = t === 4 || t === 6;
      if (acertou || parede || b.vida <= 0) {
        if (!acertou) { this.particulas.setParticleTint(0xfad63c); this.particulas.explode(4, b.x, b.y); }
        b.spr.destroy(); this.bananas.splice(i, 1);
      }
    }
  },

  // forte: bananas do skinwalker (mais rápidas e mais teleguiadas)
  jogarBanana(m, forte, dono, alvoIdx){
    const p = alvoIdx !== undefined && this.jogadores ? this.dadosJogador(alvoIdx).p : this.p, ax = p.x - m.x, ay = (p.y - 16) - m.y, d = Math.hypot(ax, ay) || 1;
    const vel = MACACO.velBanana*(forte ? 1.5 : 1), curva = MACACO.curva*(forte ? 1.8 : 1);
    const b = { x: m.x, y: m.y - 6, vx: ax/d*vel, vy: ay/d*vel, vel, curva, vida: MACACO.vidaBanana,
      spr: this.add.image(m.x, m.y - 6, 'banana'), dono: dono || m, alvo: alvoIdx !== undefined ? alvoIdx : (this.jogAtivo || 0) };   // dono: quem leva a banana de volta se ela for refletida
    this.bananas.push(b);
  },

  // Depois de dormir: os macacos derrubados voltam para as árvores deles (a árvore cresce de novo, se tiver caído).
  // Macaco cuja árvore sumiu do mapa (o lado da praia, depois do túnel) não volta.
  repovoarMacacos(){
    for (const m of this.macacos || []) {
      if (m.vivo) continue;
      const o = m.arvore;
      if (!o || !this.obstaculos.includes(o) || !o.spr || !o.spr.scene) continue;
      if (o.ativo === false) { o.ativo = true; o.spr.setVisible(true).setAngle(0).setAlpha(1); }
      if (m.spr && m.spr.scene) m.spr.destroy();
      m.vivo = true; m.x = o.x; m.y = o.y - MACACO.alturaCopa; m.t = 1 + Math.random(); m.tPose = 0; m.hostil = 0; m.atacou = null; m.alvoBot = null;
      m.spr = this.add.sprite(m.x, m.y, 'macaco', 0).setOrigin(.5, .8).setDepth(o.y + 2);
      o.macaco = m;
    }
  },

  // Chamado quando a árvore cai: o macaco despenca junto.
  derrubarMacaco(m, lado){
    if (!m.vivo) return;
    m.vivo = false;
    this.texto(m.x, m.y - 30, 'Macaco derrotado!', '#ffd34d');
    this.ganharXp(1); this.registrarAbate('macaco'); this.conquistar('macaco');
    this.particulas.setParticleTint(0x7a502c); this.particulas.explode(12, m.x, m.y);
    this.tweens.add({ targets: m.spr, y: m.arvore.y, x: m.x + (lado > 0 ? 30 : -30), angle: lado > 0 ? 200 : -200,
      duration: 600, ease: 'Quad.easeIn', onComplete: () => this.tweens.add({ targets: m.spr, alpha: 0, duration: 500, onComplete: () => m.spr.destroy() }) });
  },
};
