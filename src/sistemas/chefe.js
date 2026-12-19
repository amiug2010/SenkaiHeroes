import ARTE_MONSTROS from '../dados/arteMonstros.json';
import { som } from '../audio/efeitos.js';
import Phaser from 'phaser';
import { BA, T, ROXA } from '../mundo/constantes.js';
import { $ } from '../util.js';
import { REGRA } from '../regras.js';

// Chefe Lobo Gigante (humanoide, anda em duas patas).
// Ataques: garra (de perto, avisada por brilho amarelo), investida (sempre avisada por brilho vermelho)
// e pulo (avisado só pela marca vermelha no chão, onde ele vai cair).
// Quando acorda, a arena se fecha com pedras e só abre quando ele é derrotado.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.

const ESCALA = 1.35;                       // tamanho do sprite do chefe
const RAIO_ARENA = 9*T;                    // raio da parede de pedras
const ATAQUE = {
  garra:     { alcance: 82, dano: 16, preparo: .35, duracao: .3 },
  investida: { preparo: .7, alcance: 320 },   // distância da investida = tamanho da linha vermelha do aviso
  pulo:      { preparo: .55, voo: .75, raio: 72, dano: 26, altura: 120 },
  atordoado: { duracao: 3, duracaoFuria: 1.5 }   // depois de bater na parede durante a investida
};

// No modo descontrolado, cada ataque acontece na metade do tempo...
const tempo = (e, t) => e.furia ? t/2 : t;
// ...e o intervalo entre um ataque e outro cai pela metade.
const intervalo = (e, t) => e.furia ? t/2 : t;
const FURIA = { gatilho: .1, voltaPara: .5, multVel: 1.2, multDano: .5 };   // descontrolado: mais rápido, mas o dano cai pela metade
// dano de um ataque do Lobo Gigante (no modo descontrolado, a metade)
export const danoChefe = (e, d) => e.tipo === 'chefe' && e.furia ? Math.max(1, Math.round(d*FURIA.multDano)) : d;

export const sistemaChefe = {
  criarChefe(){
    const e = this.chefe = this.adicionarInimigo('chefe', 'arena', BA.x*T + 16, BA.y*T + 16);
    $('chefe').classList.remove('furia'); $('nomeChefe').textContent = 'Lobo Gigante';
    e.fase = 'dormindo'; e.tFase = 0; e.tAtaque = 0; e.uivou = false; e.alt = 0; e.s.setTint(0x8890a8).setScale(ESCALA);
    this.arenaC = { x: BA.x*T + 16, y: BA.y*T + 16 }; this.arenaR = RAIO_ARENA; this.arenaFechada = false; this.barreiras = [];
    this.marcaPulo = this.add.graphics().setDepth(-90000);
    this.estrelas = this.add.graphics().setDepth(90002);
    this.zzz = this.add.text(e.x + 30, e.y - 110, 'Z z z', { fontFamily: 'Chakra Petch, sans-serif', fontSize: '18px', color: '#cfe3ea', stroke: '#0b141a', strokeThickness: 4 }).setDepth(90003);
    this.tweens.add({ targets: this.zzz, y: e.y - 122, alpha: .4, duration: 1200, yoyo: true, repeat: -1 });
  },

  // Save carregado depois da vitória: o chefe não aparece mais.
  removerChefeDormindo(){
    const e = this.chefe; if (!e) return;
    e.s.setVisible(false); e.sb.setVisible(false); this.zzz.destroy(); this.chefe = null;
  },

  acordarChefe(e){
    if (e.fase !== 'dormindo' || this.arenaTrancada) return;   // trancada: dorme até o Robson pedir a missão
    e.fase = 'acordando'; e.tFase = 1.2; e.s.clearTint(); this.zzz.destroy();
    this.cameras.main.shake(700, .01); this.texto(e.x, e.y - 120, 'GRRRAAAU!', '#ff8fa3'); som('rugido'); this.ondaDeChoque(e);
    this.faixa('O Lobo Gigante despertou! Não há como fugir.', 3000); $('chefe').classList.add('on');
    this.fecharArena();
  },

  // ---------- arena ----------
  fecharArena(){
    this.arenaFechada = true;
    const { x: cx, y: cy } = this.arenaC, n = Math.ceil(2*Math.PI*RAIO_ARENA/24);
    for (let i = 0; i < n; i++) {
      const a = i/n*Math.PI*2, x = cx + Math.cos(a)*(RAIO_ARENA + 14), y = cy + Math.sin(a)*(RAIO_ARENA + 14);
      const b = this.add.image(x, y + 40, 'barreira').setOrigin(.5, 1).setDepth(y).setAlpha(0).setFlipX(i % 2 === 0);
      this.tweens.add({ targets: b, y, alpha: 1, duration: 380, delay: i*12, ease: 'Back.easeOut' });
      this.barreiras.push(b);
    }
    // quem estiver fora do círculo é puxado para dentro (com 2 jogadores, os dois)
    for (const i of this.heroisVivos()) {
      const p = this.dadosJogador(i).p, d = Math.hypot(p.x - cx, p.y - cy);
      if (d > RAIO_ARENA - p.r) { p.x = cx + (p.x - cx)/d*(RAIO_ARENA - 30); p.y = cy + (p.y - cy)/d*(RAIO_ARENA - 30); }
    }
  },

  abrirArena(){
    this.arenaFechada = false;
    this.barreiras.forEach((b, i) => this.tweens.add({ targets: b, y: b.y + 40, alpha: 0, duration: 400, delay: i*8, onComplete: () => b.destroy() }));
    this.barreiras = [];
  },

  // ---------- comportamento ----------
  escolherAtaque(e, d){
    if (d < ATAQUE.garra.alcance + 10) { e.fase = 'preparandoGarra'; e.tFase = tempo(e, ATAQUE.garra.preparo); return; }
    if (d < 380 && Math.random() < .5) { e.fase = 'preparando'; e.tFase = tempo(e, ATAQUE.investida.preparo); e.dir = Math.atan2(this.p.y - e.y, this.p.x - e.x); return; }
    // pulo: mira onde o jogador está agora (sem sair da arena)
    const { x: cx, y: cy } = this.arenaC, lim = RAIO_ARENA - 90;   // longe da parede: assim ele nunca cai encostado nas pedras
    let ax = this.p.x, ay = this.p.y; const da = Math.hypot(ax - cx, ay - cy);
    if (e.tipo === 'skinwalker') {   // o skinwalker pula para qualquer lugar do salão (que é retangular)
      const S = ROXA.sw; ax = Math.max((ROXA.paredeB + 1.6)*T, Math.min((S.x1 + .3)*T, ax)); ay = Math.max((S.y0 + 1)*T, Math.min((S.y1 + .5)*T, ay));
    } else if (da > lim) { ax = cx + (ax - cx)/da*lim; ay = cy + (ay - cy)/da*lim; }
    e.fase = 'mirandoPulo'; e.tFase = tempo(e, ATAQUE.pulo.preparo); e.pulo = { sx: e.x, sy: e.y, ax, ay };
  },

  movimentoChefe(e, dt, dx, dy, d){
    const p = this.p; let vx = 0, vy = 0;
    if (e.fase === 'dormindo') { if (Math.hypot(p.x/T - BA.x, p.y/T - BA.y) < 8) this.acordarChefe(e); return [0, 0]; }
    e.tFase -= dt;
    if (!e.fase) { e.fase = 'cacando'; e.tAtaque = intervalo(e, 1); }   // segurança: sem fase, volta a caçar
    if (e.fase === 'acordando' || e.fase === 'uivando' || e.fase === 'aterrissando' || e.fase === 'enfurecendo') {
      if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = intervalo(e, 1.6 + Math.random()); }
      return [0, 0];
    }
    if (!e.uivou && e.vida < e.max/2 && e.fase === 'cacando') {
      e.uivou = true; e.fase = 'uivando'; e.tFase = 1.3; this.texto(e.x, e.y - 120, 'AUUUUU!', '#ffd34d'); som('uivo'); this.cameras.main.shake(500, .008);
      for (let i = 0; i < 3; i++) { const a = i*2.1, c = this.arenaC, l = this.adicionarInimigo('loboAlfa', 'arena', c.x + Math.cos(a)*50, c.y + Math.sin(a)*50); l.semXp = !!e.revanche; }   // 3 lobos alfa, no meio da arena
      return [0, 0];
    }
    // Cada ataque tem um aviso só dele: vermelho piscando = investida (sempre); amarelo = garra; marca no chão = pulo.
    const piscar = (cor) => e.s.setTint(Math.floor(e.tFase*10) % 2 ? cor : 0xffffff);
    switch (e.fase) {
      case 'cacando':
        { const v = e.M.vel*(e.furia ? FURIA.multVel : 1); vx = dx/d*v; vy = dy/d*v; } e.tAtaque -= dt;
        if (e.tAtaque <= 0) this.escolherAtaque(e, d);
        break;
      case 'preparandoGarra':
        piscar(0xffd34d); e.dir = Math.atan2(dy, dx);
        if (e.tFase <= 0) { e.fase = 'garra'; e.tFase = tempo(e, ATAQUE.garra.duracao); e.s.clearTint(); this.golpeGarra(e); }
        break;
      case 'garra':
        if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = intervalo(e, 1.4 + Math.random()); }
        break;
      case 'preparando':
        piscar(0xff4040);
        if (e.tFase <= 0) { e.fase = 'investindo'; e.tFase = tempo(e, ATAQUE.investida.alcance/e.M.velInvestida); e.s.clearTint(); }   // vai até o fim da linha vermelha
        break;
      case 'investindo':
        { const v = e.M.velInvestida*(e.furia ? 2 : 1); vx = Math.cos(e.dir)*v; vy = Math.sin(e.dir)*v; }   // na fúria: metade do tempo, mesma distância
        if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = intervalo(e, 2 + Math.random()*1.5); }
        break;
      case 'atordoado':
        e.s.setTint(0xa8b4d0);
        if (e.tFase <= 0) { e.fase = 'cacando'; e.tAtaque = intervalo(e, 1 + Math.random()); e.s.clearTint(); }
        break;
      case 'mirandoPulo':
        if (e.tFase <= 0) { e.fase = 'pulando'; e.tFase = tempo(e, ATAQUE.pulo.voo); e.s.clearTint(); e.kx = e.ky = 0; }
        break;
      case 'pulando': {
        const f = 1 - Math.max(0, e.tFase)/tempo(e, ATAQUE.pulo.voo), j = e.pulo;
        e.x = j.sx + (j.ax - j.sx)*f; e.y = j.sy + (j.ay - j.sy)*f; e.alt = Math.sin(f*Math.PI)*ATAQUE.pulo.altura;
        if (e.tFase <= 0) this.aterrissar(e);
        break;
      }
    }
    return [vx, vy];
  },

  // Abaixo de 10% da vida: volta para a metade e entra no modo descontrolado (só uma vez).
  // Onda de choque: quando o chefe surge, fica descontrolado ou vira quimera, todo mundo é jogado para longe dele.
  ondaDeChoque(e, vel = 720, dur = .42){
    const empurrar = () => {
      const p = this.p; if (!p || p.morto) return;
      const d = Math.hypot(p.x - e.x, p.y - e.y); if (d > 420) return;
      const ang = d > 1 ? Math.atan2(p.y - e.y, p.x - e.x) : Math.random()*Math.PI*2;
      this.arremessarHeroi(ang, vel*(1 - Math.min(d, 300)/600), dur);
    };
    if (this.jogadores) this.jogadores.forEach((_, i) => this.comJogador(i, empurrar)); else empurrar();
    this.particulas.setParticleTint(0xffffff); this.particulas.explode(30, e.x, e.y - 10);
    const anel = this.add.circle(e.x, e.y - 10, 20).setStrokeStyle(6, 0xffffff, .8).setDepth(90001);
    this.tweens.add({ targets: anel, scale: 12, alpha: 0, duration: 450, onComplete: () => anel.destroy() });
    som('impacto');
  },

  enfurecer(e){
    e.furia = true; e.vida = Math.ceil(e.max*FURIA.voltaPara);
    e.fase = 'enfurecendo'; e.tFase = 1.4; e.kx = e.ky = 0; e.alt = 0;
    e.s.anims.stop(); e.s.setTexture('loboGiganteFuria', 0).clearTint();
    this.marcaPulo.clear(); this.estrelas.clear();
    this.cameras.main.shake(900, .016); this.cameras.main.flash(250, 160, 20, 20); som('rugido'); som('uivo'); this.ondaDeChoque(e, 820);
    this.texto(e.x, e.y - 130, 'GRRRRAAAAAAU!', '#ff5a5a');
    this.particulas.setParticleTint(0xff3b3b); this.particulas.explode(36, e.x, e.y - 50);
    this.faixa('O Lobo Gigante ficou DESCONTROLADO!', 3500);
    $('chefe').classList.add('furia'); $('nomeChefe').textContent = 'Lobo Gigante (descontrolado)';
  },

  // A investida acertou o herói: o chefe para ali mesmo (sem bater na parede)
  // e o herói é arremessado longe, ficando atordoado quando bate na parede.
  investidaAcertou(e){
    e.fase = 'cacando'; e.tAtaque = intervalo(e, 1.4 + Math.random()); e.kx = e.ky = 0;
    this.arremessarHeroi(e.dir, REGRA.empurraoInvestida, REGRA.duracaoEmpurrao);
  },

  // A investida bateu na parede: tremor, poeira e 3 segundos atordoado (hora de bater nele!).
  baterNaParede(e){
    e.fase = 'atordoado'; e.tFase = e.furia ? ATAQUE.atordoado.duracaoFuria : ATAQUE.atordoado.duracao; e.kx = e.ky = 0;
    const bx = e.x + Math.cos(e.dir)*e.r, by = e.y + Math.sin(e.dir)*e.r;
    this.cameras.main.shake(400, .014); som('impacto');
    this.particulas.setParticleTint(0xb8a890); this.particulas.explode(24, bx, by - 10);
    this.texto(e.x, e.y - 120, 'BAM! Atordoado!', '#ffd34d');
  },

  golpeGarra(e){
    const p = this.p, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const frente = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - e.dir)) < 1.2;
    const g = this.add.graphics().setDepth(90000);
    g.lineStyle(5, 0xff6b6b, .9).beginPath().arc(e.x, e.y - 40, ATAQUE.garra.alcance, e.dir - 1, e.dir + 1).strokePath();
    g.lineStyle(2, 0xffffff, .9).beginPath().arc(e.x, e.y - 40, ATAQUE.garra.alcance - 8, e.dir - .9, e.dir + .9).strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
    if (d < ATAQUE.garra.alcance + p.r && frente) this.tomarDano(danoChefe(e, ATAQUE.garra.dano), e);
  },

  aterrissar(e){
    const j = e.pulo; e.x = j.ax; e.y = j.ay; e.alt = 0;
    e.fase = 'aterrissando'; e.tFase = tempo(e, .45);
    this.marcaPulo.clear(); this.cameras.main.shake(350, .015); som('impacto');
    this.particulas.setParticleTint(0xb8a890); this.particulas.explode(28, e.x, e.y);
    if (Math.hypot(this.p.x - e.x, this.p.y - e.y) < ATAQUE.pulo.raio + this.p.r) this.tomarDano(danoChefe(e, ATAQUE.pulo.dano), e);
  },

  // Pose e animação do chefe a cada quadro (chamado pelo sistema de inimigos).
  animarChefe(e, mov){
    const s = e.s, f = e.fase;
    // cada folha (Lobo Gigante, fúria, quimera) diz o quadro de cada fase do ataque: src/dados/arteMonstros.json, poses
    const tex = s.texture.key, A = ARTE_MONSTROS[tex] || {}, quadroFixo = (A.poses || {})[f];
    if (f === 'investindo' && this.anims.exists(`${tex}_corre`)) s.play(`${tex}_corre`, true);   // fúria e quimera correm na investida
    else if (quadroFixo !== undefined) { s.anims.stop(); s.setFrame(quadroFixo); }
    else s.play(`${tex}_${mov && f === 'cacando' ? 'anda' : 'parado'}`, true);
    s.y -= e.alt || 0;
    e.sb.setScale((e.r/14)*(1 - Math.min(.5, (e.alt || 0)/240)));
    s.setScale(ESCALA, ESCALA*(f === 'dormindo' ? 1 + Math.sin(this.agora*1.5)*.03 : 1));
    s.setAngle(f === 'atordoado' ? Math.sin(this.agora*6)*5 : 0);
    // estrelinhas girando sobre a cabeça enquanto está atordoado
    this.estrelas.clear();
    if (f === 'atordoado') for (let i = 0; i < 3; i++) {
      const a = this.agora*4 + i*2.09, sx = e.x + Math.cos(a)*26, sy = e.y - 118 + Math.sin(a)*7;
      this.estrelas.fillStyle(0xffd34d, 1).fillPoints([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => {
        const r = k % 2 ? 2.5 : 6, t = k*Math.PI/5 - Math.PI/2; return { x: sx + Math.cos(t)*r, y: sy + Math.sin(t)*r };
      }), true);
    }
    if (f === 'investindo' || f === 'garra') s.setFlipX(Math.cos(e.dir) < 0);
    else if (f !== 'dormindo' && f !== 'pulando') s.setFlipX(this.p.x < e.x);
    // marca no chão onde o pulo vai cair, e a linha da investida
    this.marcaPulo.clear();
    if (f === 'preparando') {
      const L = ATAQUE.investida.alcance, a = .25 + .2*Math.abs(Math.sin(this.agora*12));
      this.marcaPulo.lineStyle(e.r*1.4, 0xff3b3b, a).lineBetween(e.x, e.y, e.x + Math.cos(e.dir)*L, e.y + Math.sin(e.dir)*L);
    }
    if ((f === 'mirandoPulo' || f === 'pulando') && e.pulo) {
      const k = f === 'pulando' ? 1 - Math.max(0, e.tFase)/tempo(e, ATAQUE.pulo.voo) : 0;
      this.marcaPulo.fillStyle(0xff3b3b, .18 + .25*k).fillCircle(e.pulo.ax, e.pulo.ay, ATAQUE.pulo.raio);
      this.marcaPulo.lineStyle(3, 0xff3b3b, .9).strokeCircle(e.pulo.ax, e.pulo.ay, ATAQUE.pulo.raio*(.4 + .6*k));
    }
  }
};
