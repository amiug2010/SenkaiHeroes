import { $ } from '../util.js';
import { T, ARENA_COGUMELO as A } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { HEROIS } from '../dados/herois.js';

// Segredo do Reino dos Cogumelos: o cogumelo dourado e o Cogumelo Raivoso.
//   No bosque de cogumelos amarelos (noroeste do reino) existe UM cogumelo dourado, disfarçado no meio dos amarelos.
//   Golpe normal não quebra: só alguns dashes cortantes. Quebrado, ele vira um item.
//   Com o cogumelo dourado, falar com o Cogumelo Raivoso (ele já está bravo porque o rei sumiu) o deixa furioso:
//   a mãe dele era dourada antes de morrer. Abre um buraco embaixo do grupo, todos caem no porão das raízes
//   (uma arena redonda, ARENA_COGUMELO em src/mundo/constantes.js) e ele luta gigante: pisões com área grande,
//   chuva de cogumelos, investidas, e chama mini cogumelos que ficam parados atirando cogumelos marrons.
//   Recompensa: o peitoral de cogumelo reforçado dele (+9 de resistência) e moedas. Depois todos voltam ao reino.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const NOME = id => HEROIS[id].nome;
const CORTES_DOURADO = 3;   // dashes cortantes para quebrar o cogumelo dourado
const RAIV = {
  vidaBase: 720, vidaPorHeroi: 304,   // (20% a menos que antes: 900 e 380)   // vida do chefe: base + por herói do grupo
  pisao: { raio: 150, dano: 16, aviso: .95 },
  chuva: { raio: 58, dano: 11, aviso: 1.15 },
  investida: { vel: 430, dano: 14, tempo: .75 },
  maxMinis: 3,   // no máximo 3 cogumelos lançadores ao mesmo tempo
  tiroMini: [1.8, 2.8], danoCogumelo: 4, velCogumelo: 210, curva: 2.2,
  moedas: 40, xp: 60,
};

export const sistemaCogumeloRaivoso = {
  iniciarCogumeloRaivoso(){
    this.lutaRaivoso = null; this.cogusMarrons = []; this.chefeHud = null; this.decorArena = null; this.devArenaDireto = false;   // (o dourado nasce junto com o mapa)
  },

  // ---------- o bosque amarelo e o cogumelo dourado ----------
  // Chamado ao montar o reino (src/sistemas/reinoCogumelos.js), antes das outras árvores-cogumelo.
  montarBosqueAmarelo(rnd){
    const pos = []; this.dourado = null;
    for (let n = 0; pos.length < 14 && n < 400; n++) {
      const tx = 246 + rnd()*15, ty = 2.6 + rnd()*7;
      const x = tx*T, y = ty*T;
      if (this.mapa[Math.floor(ty)][Math.floor(tx)] === 7 || this.bloqueado(x, y, 24) || pos.some(([a, b]) => Math.hypot(a - x, b - y) < 46)) continue;
      pos.push([x, y]);
    }
    // um do meio do bosque, sorteado (mas sempre o mesmo lugar); se couberem menos árvores, o último (antes, às vezes ele nem nascia)
    const iDourado = Math.min(6 + Math.floor(rnd()*5), pos.length - 1);
    pos.forEach(([x, y], i) => {
      const dourado = i === iDourado;
      const o = { x, y, r: 12, cogu: 'Y', ativo: true, golpes: 0, dourado, cortes: 0,
        spr: this.add.image(x, y + 4, dourado ? 'arvoreCogumeloD' : 'arvoreCogumeloY').setOrigin(.5, .95).setDepth(y) };
      this.obstaculos.push(o); this.arvoresCogu.push(o);
      if (dourado) this.dourado = o;
    });
    // de vez em quando, uma faísca dourada quase imperceptível (a única pista)
    this.time.addEvent({ delay: 3800, loop: true, callback: () => {
      const o = this.dourado; if (!o || o.ativo === false || this.area !== 'reino') return;
      this.particulas.setParticleTint(0xfff1a0); this.particulas.explode(2, o.x + (Math.random() - .5)*30, o.y - 44 - Math.random()*14);
    } });
  },

  // O dourado está no bosque enquanto ninguém do grupo estiver com ele e o Cogumelo Raivoso não tiver sido vencido.
  // Assim, se o cogumelo se perder (no museu, por exemplo), ele nasce de novo no mesmo lugar.
  // Chamado ao carregar o save, ao entrar no reino e depois de dormir.
  alguemTemDourado(){
    if (!this.jogadores) return this.temItem('cogumeloDourado');
    return this.jogadores.some((_, i) => this.comJogador(i, () => this.temItem('cogumeloDourado')));
  },
  ajustarDourado(){
    const o = this.dourado; if (!o) return;
    const fora = this.raivosoVencido || this.alguemTemDourado();
    if (fora && o.ativo !== false) this.sumirDourado();
    else if (!fora && o.ativo === false) this.reaparecerDourado();
  },
  reaparecerDourado(){
    const o = this.dourado; o.ativo = true; o.cortes = 0; o.golpes = 0;
    o.spr.setVisible(true).setTexture('arvoreCogumeloD').clearTint().setAlpha(1).setScale(1).setAngle(0);
    if (!this.obstaculos.includes(o)) this.obstaculos.push(o);
    if (!this.arvoresCogu.includes(o)) this.arvoresCogu.push(o);
  },
  sumirDourado(){
    const o = this.dourado; o.ativo = false; o.spr.setVisible(false);
    this.obstaculos = this.obstaculos.filter(b => b !== o); this.arvoresCogu = this.arvoresCogu.filter(b => b !== o);
  },

  // golpe normal: não quebra (é a pista de que ele é diferente)
  baterDourado(o){
    this.tweens.add({ targets: o.spr, angle: { from: o.x > this.p.x ? 2 : -2, to: 0 }, duration: 180 });
    if (!(this.agora - (o.tAviso || -9) < 1.2)) { o.tAviso = this.agora; this.texto(o.x, o.y - 70, 'Tóim! Esse cogumelo é duro feito pedra...', '#ffe27a'); }
    this.particulas.setParticleTint(0xffe27a); this.particulas.explode(3, o.x, o.y - 40); som('bloqueado');
  },

  // dash cortante passando pelo cogumelo dourado (chamado por cortarNoCaminho, src/sistemas/jogador.js)
  cortarDourado(a, bx, by, L2, atingidos){
    const o = this.dourado; if (!o || o.ativo === false || atingidos.has(o)) return;
    const t = Math.max(0, Math.min(1, ((o.x - a.x)*bx + (o.y - a.y)*by)/L2));
    if (Math.hypot(o.x - (a.x + bx*t), o.y - (a.y + by*t)) > 30 + o.r) return;
    atingidos.add(o); o.cortes++;
    this.tweens.add({ targets: o.spr, angle: { from: 8, to: 0 }, duration: 320, ease: 'Back.easeOut' });
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(10, o.x, o.y - 40); som('corte');
    if (o.cortes < CORTES_DOURADO) { this.texto(o.x, o.y - 76, o.cortes === 1 ? 'Ele trincou... e brilhou por dentro?!' : 'Mais um pouco!', '#ffd34d'); return; }
    // quebrou: era um cogumelo dourado!
    this.sumirDourado(); this.douradoPego = true;
    o.spr.setVisible(true).setTexture('arvoreCogumeloD').setTint(0xffe066);
    this.tweens.add({ targets: o.spr, scaleY: .2, scaleX: 1.4, alpha: 0, duration: 400, onComplete: () => o.spr.setVisible(false) });
    this.particulas.setParticleTint(0xffe066); this.particulas.explode(36, o.x, o.y - 30); som('achar'); this.cameras.main.flash(300, 255, 236, 150);
    this.receberItem('cogumeloDourado', true); this.desenharItens();
    this.faixa('Você achou um COGUMELO DOURADO! Raríssimo... será que alguém no reino conhece isso?', 5000);
    this.salvar();
  },

  // ---------- o Cogumelo Raivoso ----------
  conversarRaivoso(npc){
    if (this.raivosoVencido) {
      this.falar(npc, ['...Ainda estou bravo. Mas é com quem levou o nosso rei, não com vocês.', 'Usem bem o peitoral. Era da minha mãe que eu mais gostava de lembrar.']);
      return;
    }
    if (this.temItem('cogumeloDourado') && this.arcoCogumelo < 4) { this.cenaRaivoso(npc); return; }
    const falas = [
      ['Que é?! Não tá vendo que eu tô ocupado ficando bravo?', 'O REI SUMIU! Faz dias! E todo mundo aqui só sabe chorar e fazer sopa!'],
      ['Me deixa em paz. Eu sento aqui perto dos amarelos porque era o lugar preferido da minha mãe.', '...Não perguntem dela.'],
      ['Se vocês acharem o rei, aí sim, venham falar comigo. Até lá, xô!'],
    ];
    npc.vezes = ((npc.vezes || 0) + 1) % falas.length;
    this.falar(npc, falas[npc.vezes]);
  },

  cenaRaivoso(npc){
    this.rodarCena(async c => {
      const cam = this.cameras.main, eu = NOME(this.heroiId);
      await c.fala('Cogumelo Raivoso', 'O que foi AGORA?! O rei sumiu e vocês vêm me encher a paciên... ');
      await c.fala('Cogumelo Raivoso', '...Esse brilho. Isso na sua mão é... um cogumelo DOURADO?');
      await c.fala('Cogumelo Raivoso', 'A minha mãe era dourada. A Mulher Cogumelo mais brilhante do reino inteiro... até o dia em que ela se foi.');
      await c.fala('Cogumelo Raivoso', 'E vocês ARRANCAM um parente dela do chão e ainda vêm balançar na minha cara?!');
      await c.fala(eu, 'Calma! A gente nem sabia! A gente só achou ele no meio dos amarelos...');
      await c.fala('Cogumelo Raivoso', 'CHEGA! O rei sumiu, minha mãe se foi... e agora ISSO?! VOCÊS VÃO VER O QUE É RAIVA!');
      som('rugido'); cam.shake(1400, .02);
      npc.b.corpo.setTint(0xff6a6a);
      // um buraco se abre embaixo do grupo
      const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)).filter(d => !d.p.morto) : [{ p: this.p, boneco: this.boneco }];
      const bx = this.p.x, by = this.p.y + 6;
      const buraco = this.add.ellipse(bx, by, 10, 5, 0x050304).setDepth(by - 30);
      const borda = this.add.ellipse(bx, by, 14, 8, 0x3a2418).setDepth(by - 31);
      this.tweens.add({ targets: [buraco, borda], scaleX: 22, scaleY: 18, duration: 700, ease: 'Quad.easeOut' });
      await c.espera(700);
      lista.forEach((d, i) => { d.p.x = bx + (i ? (Math.random() - .5)*90 : 0); d.p.y = by + (i ? (Math.random() - .5)*40 : 0); d.boneco.c.setPosition(d.p.x, d.p.y); });
      await c.fala(eu, 'O CHÃO! O CHÃO SUMIU!');
      som('vento'); lista.forEach((d, i) => this.tweens.add({ targets: d.boneco.c, scale: .1, y: d.p.y + 30, angle: 200, duration: 650, delay: i*70, ease: 'Quad.easeIn' }));
      await c.espera(750);
      cam.fadeOut(500, 0, 0, 0); await c.espera(600);
      buraco.destroy(); borda.destroy(); npc.b.corpo.clearTint();
      lista.forEach(d => d.boneco.c.setScale(1).setAngle(0));
      // o porão das raízes
      const C = A.centro;
      this.irParaArea('arenaCogumelo', C.x*T, (C.y + 9)*T); this.montarArenaCogumelo();
      this.posicionarGrupo(C.x*T, (C.y + 9)*T, 60);
      npc.b.c.setVisible(false); npc.escondido = true;
      cam.stopFollow(); cam.centerOn(C.x*T, (C.y + 3)*T); cam.fadeIn(700, 0, 0, 0);
      await c.espera(800);
      await c.fala(eu, 'Ai... onde a gente tá? Isso aqui é... embaixo do reino?');
      // ele desce gigante
      const g = new HeroiSprite(this, 'cogumeloRaivoso', C.x*T, (C.y - 4)*T - 500, 0xffffff); g.c.setScale(3.2).setDepth(90000);
      g.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 });
      await new Promise(ok => this.tweens.add({ targets: g.c, y: (C.y - 4)*T, duration: 600, ease: 'Quad.easeIn', onComplete: ok }));
      som('impacto'); som('explosao'); cam.shake(700, .03); this.particulas.setParticleTint(0x7a5034); this.particulas.explode(40, C.x*T, (C.y - 4)*T);
      await c.fala('Cogumelo Raivoso', 'Bem-vindos ao porão das raízes! Aqui embaixo, o cogumelo cresce do jeito que EU quero!');
      await c.fala('Cogumelo Raivoso', 'MINIS! Venham ajudar o papai a ensinar boas maneiras pra esses forasteiros!');
      g.destruir();
      cam.startFollow(this.boneco.c, true, .12, .12);
      this.iniciarLutaRaivoso();
    });
  },

  // Chão de terra escura, cogumelos gigantes em volta e raízes no teto (só decoração).
  montarArenaCogumelo(){
    if (this.decorArena) return;
    const C = A.centro, cx = C.x*T + 16, cy = C.y*T + 16, R = A.raio*T;
    const piso = this.add.tileSprite(cx, cy, R*2 + 64, R*2 + 64, 'pisoArenaCogumelo').setDepth(-95400);
    const mask = this.make.graphics({ add: false }); mask.fillStyle(0xffffff).fillCircle(cx, cy, R + 6);
    piso.setMask(mask.createGeometryMask()); piso.espelhoCirculo = { cx, cy, r: R + 6 };   // (Normal online: o convidado refaz a máscara)
    const decor = [piso];
    for (let i = 0; i < 26; i++) {   // parede de cogumelos gigantes
      const a = i/26*Math.PI*2, x = cx + Math.cos(a)*(R + 18), y = cy + Math.sin(a)*(R + 10);
      decor.push(this.add.image(x, y + 20, ['cogumeloGiganteV', 'cogumeloGiganteM', 'cogumeloGiganteY'][i % 3]).setOrigin(.5, 1).setDepth(y + 20).setScale(.8 + (i % 4)*.1));
    }
    this.decorArena = decor;
  },

  // ---------- a luta ----------
  iniciarLutaRaivoso(){
    const C = A.centro, x = C.x*T, y = (C.y - 4)*T;
    const e = this.adicionarInimigo('cogumeloGigante', 'arenaCogumelo', x, y);
    const n = this.jogadores ? this.jogadores.filter(j => !j.ausente).length : 1;
    e.vida = e.max = RAIV.vidaBase + RAIV.vidaPorHeroi*n;
    e.semRespawn = true; e.semXp = true; e.hostil = this.agora;
    e.s.setAlpha(0); e.sb.setScale(4.4).setAlpha(.8);
    e.boneco = new HeroiSprite(this, 'cogumeloRaivoso', x, y, 0xffffff); e.boneco.esc = 3.2; e.boneco.c.setScale(3.2);
    e.ang = Math.PI/2; e.tAtk = 2.2; e.ciclo = 0; e.fase = null;
    this.lutaRaivoso = { e, t: 0, fim: false, g: this.add.graphics().setDepth(-9000) };
    this.chefeHud = e; $('nomeChefe').textContent = 'Cogumelo Raivoso'; $('chefe').classList.remove('furia'); $('chefe').classList.add('on');
    this.estado = 'jogando';
    this.faixa('O Cogumelo Raivoso ficou GIGANTE! Fuja dos círculos vermelhos e derrote os mini cogumelos que atiram cogumelos.', 5500);
  },

  // Chamado por atualizarInimigo (src/sistemas/inimigos.js) com o herói alvo como ativo. Velocidade em e.vRaiv.
  movimentoRaivoso(e, dt, dx, dy, d){
    const L = this.lutaRaivoso; if (!L) { e.vRaiv = [0, 0]; return true; }
    const ang = Math.atan2(dy, dx); e.tAtk -= dt;
    let vx = 0, vy = 0;
    const vel = e.M.vel*(e.furia ? 1.35 : 1);
    if (e.fase === 'investida') {
      e.tFase -= dt; vx = Math.cos(e.dirInv)*RAIV.investida.vel; vy = Math.sin(e.dirInv)*RAIV.investida.vel;
      this.danoArea(e.x, e.y, e.r + 22, RAIV.investida.dano, e, e.acertados);
      if (e.tFase <= 0 || !this.naZona(e.x + vx*dt*3, e.y + vy*dt*3, 'arenaCogumelo')) {
        e.fase = 'tonto'; e.tFase = 1.1; this.cameras.main.shake(250, .01); som('impacto');
        this.texto(e.x, e.y - 150, 'Tonto!', '#ffd34d');
      }
    } else if (e.fase === 'tonto') {   // depois da investida: parado e vulnerável
      e.tFase -= dt; if (e.tFase <= 0) e.fase = null;
    } else if (e.fase) {   // preparando um ataque (pisão, chuva, investida): parado, piscando
      e.tFase -= dt; e.boneco.corpo.setTint(Math.floor(e.tFase*14) % 2 ? 0xff8a6a : 0xffffff);
      if (e.fase === 'prepInvestida') e.dirInv = ang;
      if (e.tFase <= 0) { e.boneco.corpo.clearTint(); this.soltarAtaqueRaivoso(e); }
    } else {
      if (d > e.r + 30) { vx = dx/d*vel; vy = dy/d*vel; }
      if (e.tAtk <= 0) this.escolherAtaqueRaivoso(e, d, ang);
    }
    if (e.furia && !e.fase) e.boneco.corpo.setTint(0xffb0a0);
    e.vRaiv = [vx, vy];
    e.boneco.c.setPosition(e.x, e.y).setDepth(e.y);
    e.boneco.atualizar(dt, { anda: Math.hypot(vx, vy) > 5, vel: Math.hypot(vx, vy), ang: e.fase === 'investida' ? e.dirInv : ang, golpe: -1 });
    return true;
  },

  escolherAtaqueRaivoso(e, d, ang){
    const ordem = ['pisao', 'chuva', 'invocar', 'investida', 'pisao', 'chuva', 'investida', 'invocar'];
    let atk = ordem[e.ciclo++ % ordem.length];
    if (atk === 'pisao' && d > RAIV.pisao.raio*1.4) atk = 'investida';   // longe demais para o pisão
    const pausa = e.furia ? .7 : 1;
    if (atk === 'pisao') { e.fase = 'prepPisao'; e.tFase = RAIV.pisao.aviso*pausa; e.tAtk = 2.6*pausa; this.texto(e.x, e.y - 160, 'PISÃÃÃO!', '#ff8f6a'); }
    else if (atk === 'chuva') { e.fase = 'prepChuva'; e.tFase = .5; e.tAtk = 3*pausa; this.prepararChuva(e); }
    else if (atk === 'investida') { e.fase = 'prepInvestida'; e.tFase = .6*pausa; e.tAtk = 2.8*pausa; e.dirInv = ang; e.acertados = new Set(); }
    else { this.invocarMinis(e); e.tAtk = 2*pausa; }
  },

  soltarAtaqueRaivoso(e){
    const f = e.fase; e.fase = null;
    if (f === 'prepPisao') {   // onda de choque em volta dele
      const R = RAIV.pisao.raio*(e.furia ? 1.15 : 1);
      this.danoArea(e.x, e.y, R, RAIV.pisao.dano, e);
      som('impacto'); som('explosao'); this.cameras.main.shake(450, .02);
      const onda = this.add.circle(e.x, e.y, 20, 0x7a5034, .55).setDepth(e.y - 5);
      this.tweens.add({ targets: onda, radius: R, alpha: 0, duration: 380, onComplete: () => onda.destroy() });
      this.particulas.setParticleTint(0x7a5034); this.particulas.explode(30, e.x, e.y);
    } else if (f === 'prepInvestida') { e.fase = 'investida'; e.tFase = RAIV.investida.tempo; som('rugido'); }
  },

  // chuva de cogumelos: círculos vermelhos no chão (em cima dos heróis e em volta) e, depois, cogumelos caindo
  prepararChuva(e){
    const alvos = [];
    for (const i of this.heroisVivos()) { const q = this.dadosJogador(i).p; alvos.push([q.x, q.y]); }
    const C = A.centro;
    for (let k = 0; k < (e.furia ? 7 : 4); k++) { const a = Math.random()*Math.PI*2, r = Math.random()*(A.raio - 2)*T; alvos.push([C.x*T + 16 + Math.cos(a)*r, C.y*T + 16 + Math.sin(a)*r]); }
    this.texto(e.x, e.y - 160, 'Chuva de cogumelos!', '#ff8f6a'); som('aviso');
    for (const [x, y] of alvos) {
      const g = this.add.circle(x, y, RAIV.chuva.raio, 0xff3030, .22).setStrokeStyle(3, 0xff3030, .8).setDepth(-8000);
      this.tweens.add({ targets: g, alpha: { from: .4, to: 1 }, duration: 200, yoyo: true, repeat: -1 });
      const queda = this.add.image(x, y - 420, 'cogumeloMarrom').setScale(3).setDepth(90004);
      this.tweens.add({ targets: queda, y, duration: RAIV.chuva.aviso*1000, ease: 'Quad.easeIn', onComplete: () => {
        g.destroy(); queda.destroy();
        if (!this.lutaRaivoso || this.lutaRaivoso.fim) return;
        this.danoArea(x, y, RAIV.chuva.raio, RAIV.chuva.dano, { x, y });
        this.particulas.setParticleTint(0x8a5a34); this.particulas.explode(12, x, y); som('plop');
      } });
    }
  },

  invocarMinis(e){
    const vivos = this.inimigos.filter(m => m.tipo === 'miniCogumelo' && m.s.visible).length;
    const n = Math.min(e.furia ? 3 : 2, RAIV.maxMinis - vivos);
    if (n <= 0) { e.tAtk = .3; return; }
    this.texto(e.x, e.y - 160, 'MINIS!', '#ffd34d'); som('portal');
    const C = A.centro;
    for (let k = 0; k < n; k++) {
      let x = 0, y = 0;
      for (let t = 0; t < 30; t++) {
        const a = Math.random()*Math.PI*2, r = (A.raio - 2.5)*T;
        x = C.x*T + 16 + Math.cos(a)*r; y = C.y*T + 16 + Math.sin(a)*r*.9;
        if (!this.bloqueado(x, y, 12)) break;
      }
      const m = this.adicionarInimigo('miniCogumelo', 'arenaCogumelo', x, y);
      m.semRespawn = true; m.semContato = true; m.hostil = this.agora;
      m.tTiro = 1 + Math.random(); m.s.setScale(.95);
      this.particulas.setParticleTint(0x8a5a34); this.particulas.explode(14, x, y - 10);
    }
  },

  // mini cogumelo: fica parado e atira cogumelos marrons que fazem curva atrás do herói (como as bananas dos macacos)
  movimentoMini(e, dt){
    e.vMini = [0, 0];
    e.tTiro -= dt; e.hostil = this.agora;
    if (e.tTiro > 0 || !this.lutaRaivoso || this.lutaRaivoso.fim) return true;
    e.tTiro = RAIV.tiroMini[0] + Math.random()*(RAIV.tiroMini[1] - RAIV.tiroMini[0]);
    const alvo = this.jogAtivo || 0, p = this.p, ax = p.x - e.x, ay = (p.y - 16) - (e.y - 14), dd = Math.hypot(ax, ay) || 1;
    const b = { x: e.x, y: e.y - 14, vx: ax/dd*RAIV.velCogumelo, vy: ay/dd*RAIV.velCogumelo, vida: 2.4, alvo, spr: this.pegarImagem('cogumeloMarrom').setPosition(e.x, e.y - 14) };
    this.cogusMarrons.push(b);
    this.tweens.add({ targets: e.s, scaleY: .8, duration: 90, yoyo: true });
    som('lancar');
    return true;
  },

  // dano em área (pisão, chuva, investida). `ja`: quem já levou (para não acertar duas vezes no mesmo golpe)
  danoArea(x, y, r, dano, de, ja){
    for (const i of this.heroisVivos()) {
      const q = this.dadosJogador(i).p;
      if (Math.hypot(q.x - x, (q.y - y)*1.15) > r + q.r) continue;
      if (ja) { if (ja.has(i)) continue; ja.add(i); }
      this.comJogadorSeguro(i, () => this.tomarDano(dano, de));
    }
  },

  // a cada quadro: o desenho dos avisos, os cogumelos voando e o "furioso"
  atualizarRaivoso(dt){
    const L = this.lutaRaivoso;
    // cogumelos marrons
    for (let i = this.cogusMarrons.length - 1; i >= 0; i--) {
      const b = this.cogusMarrons[i];
      const d = this.jogadores ? this.dadosJogador(b.alvo) : { p: this.p }, p = d.p;
      const alvo = Math.atan2(p.y - 16 - b.y, p.x - b.x), atual = Math.atan2(b.vy, b.vx);
      const giro = Math.max(-RAIV.curva*dt, Math.min(RAIV.curva*dt, Math.atan2(Math.sin(alvo - atual), Math.cos(alvo - atual))));
      b.vx = Math.cos(atual + giro)*RAIV.velCogumelo; b.vy = Math.sin(atual + giro)*RAIV.velCogumelo;
      const x0 = b.x, y0 = b.y; b.x += b.vx*dt; b.y += b.vy*dt; b.vida -= dt;
      b.spr.setPosition(b.x, b.y).setDepth(b.y + 30).rotation += dt*10;
      let fim = b.vida <= 0 || !L || L.fim;
      if (!fim && this.cruzaBarreira(x0, y0, b.x, b.y)) { this.bateuNaBarreira(b.x, b.y); fim = true; }   // a barreira do Kaiser segura os cogumelos
      if (!fim && !p.morto && Math.hypot(b.x - p.x, b.y - (p.y - 16)) < 18) {
        fim = true;
        this.comJogadorSeguro(b.alvo, () => this.tomarDano(RAIV.danoCogumelo, b));
      }
      if (fim) { this.particulas.setParticleTint(0x8a5a34); this.particulas.explode(4, b.x, b.y); this.soltarImagem(b.spr); this.cogusMarrons.splice(i, 1); }
    }
    if (!L || L.fim) return;
    const e = L.e; L.t += dt; e.hostil = this.agora;
    // aviso do pisão: círculo vermelho em volta dele
    L.g.clear();
    if (e.fase === 'prepPisao') {
      const R = RAIV.pisao.raio*(e.furia ? 1.15 : 1);
      L.g.fillStyle(0xff3030, .18 + (1 - e.tFase/RAIV.pisao.aviso)*.2).fillEllipse(e.x, e.y, R*2, R*2/1.15).lineStyle(3, 0xff3030, .9).strokeEllipse(e.x, e.y, R*2, R*2/1.15);
    }
    if (e.fase === 'prepInvestida') L.g.lineStyle(10, 0xff3030, .35).lineBetween(e.x, e.y, e.x + Math.cos(e.dirInv)*500, e.y + Math.sin(e.dirInv)*500);
    if (!e.furia && e.vida < e.max/2) {   // metade da vida: furioso (mais rápido, mais minis, mais cogumelos)
      e.furia = true; $('chefe').classList.add('furia'); $('nomeChefe').textContent = 'Cogumelo Raivoso (FURIOSO)';
      som('rugido'); this.cameras.main.shake(600, .015); this.faixa('O Cogumelo Raivoso está FURIOSO!', 3000);
    }
  },

  // ---------- fim da luta ----------
  limparLutaRaivoso(){
    const L = this.lutaRaivoso; if (!L) return;
    L.fim = true;
    try { L.g.destroy(); } catch {}
    for (const m of [...this.inimigos]) if (m.tipo === 'miniCogumelo' || m.tipo === 'cogumeloGigante') { try { this.removerInimigo(m); } catch (err) { console.error(err); } }
    if (L.e && L.e.boneco) { try { L.e.boneco.destruir(); } catch {} }   // o boneco gigante nunca fica para trás
    (this.cogusMarrons || []).forEach(b => { try { b.spr.destroy(); } catch {} }); this.cogusMarrons = [];
    this.chefeHud = null; $('chefe').classList.remove('on', 'furia');
  },

  raivosoDerrotado(e){
    this.camaraLenta();
    const L = this.lutaRaivoso; if (!L || L.fim) return;
    const x = e.x, y = e.y;
    try { this.limparLutaRaivoso(); } catch (err) { console.error(err); L.fim = true; }
    this.estado = 'jogando'; this.cenaEmCurso = null;   // a cena da vitória começa já, sem esperar nada que tenha ficado preso
    this.cameras.main.shake(600, .015); som('explosao');
    this.rodarCena(async c => {
      const eu = NOME(this.heroiId);
      const g = new HeroiSprite(this, 'cogumeloRaivoso', x, y, 0xffffff); g.c.setScale(3.2).setDepth(y);
      g.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 });
      this.particulas.setParticleTint(0xffffff); this.particulas.explode(40, x, y - 60);
      await new Promise(ok => this.tweens.add({ targets: g.c, scale: 1, duration: 900, ease: 'Sine.easeInOut', onComplete: ok }));
      this.posicionarGrupo(x, y + 90, 60);
      await c.fala('Cogumelo Raivoso', '...Chega. Chega. Eu... desculpem.');
      await c.fala('Cogumelo Raivoso', 'Desde que o rei sumiu eu não durmo direito. E quando eu vi aquele brilho dourado... lembrei da minha mãe.');
      await c.fala(eu, 'A gente sente muito. De verdade. Fica com o cogumelo dourado, ele é seu.');
      await c.fala('Cogumelo Raivoso', '(Ele segura o cogumelo dourado com cuidado, como quem segura uma foto antiga.)');
      await c.fala('Cogumelo Raivoso', 'Tomem. É o meu peitoral de cogumelo reforçado. Foi ela que fez. Aguenta qualquer pancada... inclusive as minhas.');
      await c.fala('Cogumelo Raivoso', 'E levem essas moedas também. Não quero ver mais nada brilhando na minha frente hoje.');
      this.tirarDeTudo('cogumeloDourado'); this.desenharItens();
      this.ganharArmadura('peitoralCogumelo'); this.ganharOuro(RAIV.moedas); this.ganharXp(RAIV.xp);
      $('linhaOuro').style.display = ''; som('missao'); this.raivosoVencido = true; this.conquistar('raivoso');
      this.particulas.setParticleTint(0xffd34d); this.particulas.explode(24, this.p.x, this.p.y - 30);
      this.faixa(`Você ganhou: Peitoral de cogumelo reforçado (+9 de resistência) e ${RAIV.moedas} moedas! Vista pelo menu de equipamentos.`, 6000);
      await c.fala('Cogumelo Raivoso', 'Agora segurem firme. Eu levo vocês lá pra cima.');
      this.cameras.main.fadeOut(600, 0, 0, 0); await c.espera(700);
      g.destruir();
      if (this.modoDev && this.devArenaDireto) { this.fimTesteDev(); return; }
      this.voltarDaArena();
      await c.fala('Cogumelo Raivoso', 'E se acharem o rei... me avisem primeiro. Eu quero dar um abraço nele. Bem apertado. De raiva.');
      this.salvar();
      if (this.modoDev) this.fimTesteDev();
    });
  },

  // Volta para o reino, perto do Cogumelo Raivoso.
  voltarDaArena(){
    const npc = this.npcCogumelo('cogumeloRaivoso');
    this.irParaArea('reino', npc.x, npc.y + 60); this.posicionarGrupo(npc.x, npc.y + 60, 46);
    npc.b.c.setVisible(true); npc.escondido = false;
    this.cameras.main.startFollow(this.boneco.c, true, .12, .12); this.cameras.main.fadeIn(600, 0, 0, 0);
    this.textoMissaoCogumelo();   // a missão do reino volta a aparecer
  },

  // O grupo todo caiu na arena: ele joga todo mundo de volta para cima (dá para tentar de novo com o cogumelo dourado).
  raivosoPerdeu(){
    this.limparLutaRaivoso();
    this.estado = 'cena';
    for (const t of this.tumulos || []) t.spr.destroy();
    if (this.tumulos) this.tumulos.length = 0;
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, h: this.h, boneco: this.boneco }];
    for (const d of lista) { d.p.morto = false; d.p.vida = Math.max(1, Math.round(d.h.vida*.4)); d.p.invul = 2; d.boneco.c.setVisible(true).setAngle(0).setAlpha(1); }
    if (this.jogadores) this.usar(0);
    this.rodarCena(async c => {
      this.cameras.main.fadeOut(500, 0, 0, 0); await c.espera(600);
      if (this.modoDev && this.devArenaDireto) { this.fimTesteDev(); return; }
      this.voltarDaArena();
      await c.fala('Cogumelo Raivoso', 'HUNF! Voltem quando aprenderem a respeitar os mortos. E o meu humor.');
      this.faixa('Vocês foram derrotados pelo Cogumelo Raivoso. Com o cogumelo dourado, dá para tentar de novo.', 5000);
    });
  },
};
