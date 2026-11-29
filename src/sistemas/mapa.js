import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { BA, T, MW, MH, TUN, VC, BLOQ, praia, m0, m1, semente } from '../mundo/constantes.js';

// Mapa: geração do terreno, colisão, linha de visão, árvores derrubáveis e o desabamento do túnel.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaMapa = {
  gerarMapa(){
    const rnd = semente(20261128);
    this.mapa = [];
    for (let y = 0; y < MH; y++) { const L = []; const p = praia(y);
      for (let x = 0; x < MW; x++) {
        let t = x < p ? 0 : x < p + 3.2 ? 1 : (Math.sin(x*.35) + Math.cos(y*.3 + x*.1) > 1.1 ? 3 : 2);
        if (x >= m0(y) && x < m1(y)) t = TUN.includes(y) ? 5 : 4;
        if (TUN.includes(y) && x >= m1(y) && x <= VC.x) t = 7;
        if (Math.hypot(x - VC.x, (y - VC.y)*1.15) < 6.5) t = 7;
        if (y === 24 && x > VC.x && x < BA.x - 5) t = 7;                       // trilha até a clareira do chefe
        const dA = Math.hypot(x - BA.x, y - BA.y);
        if (dA < 7.5) t = dA < 4.6 + Math.sin(x*2.3 + y)*.6 ? 7 : 3;            // clareira pisoteada
        L.push(t); }
      this.mapa.push(L); }
    this.tunFim = Math.max(...TUN.map(y => Math.ceil(m1(y)) - 1));
    this.tunIni = Math.min(...TUN.map(y => Math.ceil(m0(y))));

    const M = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 4 : this.mapa[y][x];
    const CH = 50;
    for (let c = 0; c*CH < MW; c++) {
    const g = this.add.graphics(), ox = c*CH*T, xIni = c*CH, xFim = Math.min(MW, (c + 1)*CH);
    const base = [0x2b86b5, 0xe8d39a, 0x5aa64a, 0x4b9440, 0x7d6b57, 0x2b2420, 0x2b2420, 0xb48a5a];
    for (let y = 0; y < MH; y++) for (let x = xIni; x < xFim; x++) {
      const t = this.mapa[y][x], px = x*T - ox, py = y*T;
      g.fillStyle(t === 0 ? (((x+y) % 3) ? 0x2b86b5 : 0x2982b0) : t === 4 ? ((x*7 + y*3) % 4 ? 0x7d6b57 : 0x75644f) : base[t], 1);
      g.fillRect(px, py, T, T);
      if (t === 1 && rnd() < .45) { g.fillStyle(0xcdb373, 1); g.fillRect(px + rnd()*28, py + rnd()*28, 2, 2); }
      if ((t === 2 || t === 3) && rnd() < .35) { g.fillStyle(0x3e8434, 1); const ox = px + 4 + rnd()*20, oy = py + 6 + rnd()*18; g.fillRect(ox, oy, 2, 6); g.fillRect(ox + 4, oy + 2, 2, 5); }
      if ((t === 2 || t === 3) && x > 64 && rnd() < .07) { g.fillStyle([0xffe066, 0xff8fab, 0xffffff][Math.floor(rnd()*3)], 1); g.fillCircle(px + 6 + rnd()*20, py + 6 + rnd()*20, 2.5); }
      if (t === 4 && rnd() < .5) { g.fillStyle(rnd() < .5 ? 0x5f5141 : 0x9c8a73, 1); g.fillRect(px + rnd()*26, py + rnd()*26, 4, 3); }
      if (t === 4 && M(x, y + 1) !== 4) { g.fillStyle(0x4e4034, 1); g.fillRect(px, py + T - 10, T, 10); }
      if (t === 5) { g.fillStyle(0x3a312a, 1); g.fillRect(px + rnd()*26, py + rnd()*26, 4, 3); if (M(x, y - 1) === 4) { g.fillStyle(0x15110e, 1); g.fillRect(px, py, T, 9); } }
      if (t === 7 && rnd() < .5) { g.fillStyle(0x9c7448, 1); g.fillRect(px + rnd()*26, py + rnd()*26, 3, 3); }
      if (t === 1 && M(x - 1, y) === 0) { g.fillStyle(0xf4f1e6, .85); g.fillRect(px, py, 5, T); }
      if ((t === 2 || t === 3) && M(x - 1, y) === 1) { g.fillStyle(0x9fb860, 1); g.fillRect(px, py, 4, T); }
    }
    g.generateTexture('chao' + c, (xFim - xIni)*T, MH*T); g.destroy();
    this.add.image(ox, 0, 'chao' + c).setOrigin(0).setDepth(-100000);
    }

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
    // vila
    this.casas = [[76, 17], [92, 17], [76, 33], [92, 33], [99, 19]].map(([x, y]) => ({ x: x*T, y: y*T }));
    for (const c of this.casas) { this.add.image(c.x, c.y, 'casa').setOrigin(.5, 1).setDepth(c.y); this.obstaculos.push({ ret: true, x1: c.x - 50, x2: c.x + 50, y1: c.y - 46, y2: c.y }); }
    this.add.image(VC.x*T, VC.y*T + 16, 'poco').setOrigin(.5, .8).setDepth(VC.y*T + 16);
    this.obstaculos.push({ x: VC.x*T, y: VC.y*T + 12, r: 22 });
    this.esp = { x: 78*T + 16, y: 20*T + 16 };
    this.espSpr = this.add.image(this.esp.x, this.esp.y, 'espantalho').setOrigin(.5, .95).setDepth(this.esp.y);
    this.espObs = { x: this.esp.x, y: this.esp.y, r: 12 }; this.obstaculos.push(this.espObs);

    const longe = (x, y, d) => Math.hypot(x - this.inicio.x, y - this.inicio.y) > d;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const t = this.mapa[y][x], cx = x*T + 16 + (rnd() - .5)*14, cy = y*T + 16 + (rnd() - .5)*14;
      const pertoVila = Math.hypot(x - VC.x, y - VC.y) < 17 || Math.hypot(x - BA.x, y - BA.y) < 9.5 || (x > VC.x && Math.abs(y - 24) < 2.5),
            pertoTunel = TUN.includes(y) || (Math.abs(y - 24) < 4 && x > 44 && x < 70);
      const dens = x > 64 ? .12 : .075; // floresta mais fechada do outro lado da montanha
      if ((t === 2 || t === 3) && !pertoVila && !pertoTunel && rnd() < dens && longe(cx, cy, 200) && !this.bloqueado(cx, cy, 30)) {
        this.obstaculos.push({ x: cx, y: cy, r: 13, arvore: true, ativo: true, spr: this.add.image(cx, cy + 4, 'arvore').setOrigin(.5, .95).setDepth(cy) }); }
      else if ((t === 1 || t === 2) && !pertoVila && !pertoTunel && rnd() < .01 && longe(cx, cy, 120) && !this.bloqueado(cx, cy, 20)) {
        this.obstaculos.push({ x: cx, y: cy, r: 12 }); this.add.image(cx, cy, 'pedra').setOrigin(.5, .7).setDepth(cy); }
    }
    for (let i = 0; i < 50; i++) {
      const x = rnd()*16*T, y = rnd()*MH*T;
      if (this.tile(x, y) !== 0) continue;
      const o = this.add.image(x, y, 'onda').setAlpha(0).setDepth(-99999);
      this.tweens.add({ targets: o, alpha: .55, x: x + 6, duration: 1400 + rnd()*900, yoyo: true, repeat: -1, delay: rnd()*2000 });
    }
  },

  fogueira(x, y){
    this.obstaculos.push({ x, y, r: 14 });
    this.interativos.push({ tipo: 'fogo', x, y, raio: 70 });
    this.add.image(x, y, 'luz').setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1).setScale(1.3);
    this.add.image(x, y + 4, 'lenha').setDepth(y);
    const ch = this.add.image(x, y + 2, 'chama').setOrigin(.5, 1).setDepth(y + 1);
    this.tweens.add({ targets: ch, scaleY: 1.18, scaleX: .9, duration: 260, yoyo: true, repeat: -1 });
  },

  tile(x, y){ const tx = Math.floor(x/T), ty = Math.floor(y/T); return (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? 4 : this.mapa[ty][tx]; },

  bloqueado(x, y, r){
    if (x < r || y < r || x > MW*T - r || y > MH*T - r) return true;
    for (const [dx, dy] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]) if (BLOQ.has(this.tile(x + dx, y + dy))) return true;
    for (const o of this.obstaculos) {
      if (o.ativo === false) continue;
      if (o.ret) { const cx = Math.max(o.x1, Math.min(x, o.x2)), cy = Math.max(o.y1, Math.min(y, o.y2)); if ((x - cx)**2 + (y - cy)**2 < r*r) return true; }
      else { const dx = o.x - x, dy = o.y - y; if (dx*dx + dy*dy < (r + o.r)**2) return true; }
    }
    return false;
  },

  mover(e, dx, dy){ if (!this.bloqueado(e.x + dx, e.y, e.r)) e.x += dx; if (!this.bloqueado(e.x, e.y + dy, e.r)) e.y += dy; },

  // linha de visão: o golpe não atravessa árvores, casas, pedras nem a montanha
  visao(x1, y1, x2, y2, ignorar){
    const d = Math.hypot(x2 - x1, y2 - y1), n = Math.ceil(d/6);
    for (let i = 1; i < n; i++) {
      const x = x1 + (x2 - x1)*i/n, y = y1 + (y2 - y1)*i/n, t = this.tile(x, y);
      if (t === 4 || t === 6) return false;
      for (const o of this.obstaculos) {
        if (o === ignorar || o.ativo === false) continue;
        if (o.ret ? (x > o.x1 && x < o.x2 && y > o.y1 && y < o.y2) : ((o.x - x)**2 + (o.y - y)**2 < (o.r - 2)**2)) return false;
      }
    }
    return true;
  },

  derrubarArvore(o, lado){
    o.ativo = false;
    this.particulas.setParticleTint(0x4fa36a); this.particulas.explode(14, o.x, o.y - 30);
    this.tweens.add({ targets: o.spr, angle: lado > 0 ? 85 : -85, alpha: 0, duration: 700, ease: 'Quad.easeIn', onComplete: () => o.spr.setVisible(false) });
    const voltar = () => {
      if (!this.p || Math.hypot(this.p.x - o.x, this.p.y - o.y) < 40 || this.inimigos.some(e => e.s.visible && Math.hypot(e.x - o.x, e.y - o.y) < 30)) { this.time.delayedCall(4000, voltar); return; }
      o.ativo = true; o.spr.setVisible(true).setAngle(0).setAlpha(0);
      this.tweens.add({ targets: o.spr, alpha: 1, duration: 800 });
    };
    this.time.delayedCall(REGRA.respawnArvore*1000, voltar);
  },

  desabar(){
    this.desabou = true; this.estado = 'cena';
    const cam = this.cameras.main; cam.shake(1100, .012);
    const xs = [this.tunFim - 2, this.tunFim - 1, this.tunFim];
    for (const ty of TUN) for (const tx of xs) {
      if (this.mapa[ty][tx] !== 5) continue;
      this.mapa[ty][tx] = 6;
      for (let k = 0; k < 2; k++) {
        const x = tx*T + 8 + Math.random()*16, y = ty*T + 10 + Math.random()*14;
        const s = this.add.image(x, y - 320, 'pedra').setOrigin(.5, .7).setScale(1.1 + Math.random()*.7).setAngle(Math.random()*40 - 20).setDepth(y);
        this.tweens.add({ targets: s, y, duration: 500 + Math.random()*500, delay: Math.random()*500, ease: 'Bounce.easeOut',
          onComplete: () => { this.particulas.setParticleTint(0xa89a88); this.particulas.explode(6, x, y); } });
      }
    }
    this.time.delayedCall(1300, () => { this.estado = 'jogando'; this.faixa('As pedras desabaram! Não dá mais para voltar pelo túnel.', 3500); });
  },

  // As pedras caem depois que o herói sai do outro lado do túnel.
  verificarTunel(){
    const p = this.p;
    if (!this.desabou && p.x > (this.tunFim + 2)*T && Math.abs(p.y/T - 24.5) < 4) { this.desabar(); return true; }
    return false;
  }
};
