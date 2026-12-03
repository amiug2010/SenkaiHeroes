// Pacote de ambiente (mundo normal e Reino Toad):
//   - a cor do dia: laranja no fim da tarde, rosado no amanhecer, azul à noite (uma camada que tinge o jogo; o HUD fica de fora);
//   - luzes que brilham POR CIMA da noite: lampiões, fogueiras e as janelas das casas da vila;
//   - vaga-lumes à noite, folhas caindo das árvores de dia e poeira nos passos de quem corre.
// Tudo é reaproveitado (folhas, vaga-lumes e textos voltam para uma "piscina" em vez de serem criados de novo).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
import Phaser from 'phaser';
import { T, MUNDO_W } from '../mundo/constantes.js';
import { CASAS } from './vilaMapa.js';

export const AMB = {
  profundidade: { noite: 89900, luz: 89950, vagalume: 89960 },
  cor: { noite: [10, 20, 64], tarde: [255, 150, 80], manha: [255, 170, 170] },
  vagalumes: 16, folhas: 10, tFolha: .35, tPoeira: .16,
  // janelas: deslocamento (x, y) em relação ao pé da casa, em px do mundo
  janelas: { casa: [[-33.6, -41], [33.6, -41]], estalagem: [[-54, -34], [57, -34], [-52, -75], [0, -75], [52, -75]] },
};

const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v)*t));
const cor = c => (c[0] << 16) | (c[1] << 8) | c[2];

export const sistemaAmbiente = {
  iniciarAmbiente(){
    this.camadaNoite = null; this.luzesNoite = []; this.vagalumes = []; this.folhasAtivas = []; this._poolImg = {};
    this.tFolha = 0; this.tPoeira = 0; this._noiteAlfa = -1;
    this.poeira = this.add.particles(0, 0, 'faisca', { speed: { min: 8, max: 28 }, angle: { min: 200, max: 340 }, lifespan: 420, gravityY: -12,
      scale: { start: .55, end: 0 }, alpha: { start: .55, end: 0 }, tint: 0xd2c19a, emitting: false }).setDepth(-9000);
  },

  // ---------- piscina de imagens (reaproveitamento) ----------
  pegarImagem(tex, frame){
    const pool = (this._poolImg[tex] = this._poolImg[tex] || []);
    while (pool.length) {
      const s = pool.pop();
      if (s.active) return s.setTexture(tex, frame).setVisible(true).setAlpha(1).setScale(1).setAngle(0).clearTint().setBlendMode(0).setOrigin(.5).setDepth(0);
    }
    return this.add.image(0, 0, tex, frame);
  },
  soltarImagem(s){
    if (!s || !s.active) return;
    this.tweens.killTweensOf(s); s.setVisible(false);
    const pool = (this._poolImg[s.texture.key] = this._poolImg[s.texture.key] || []);
    if (pool.length < 60) pool.push(s); else s.destroy();
  },

  // ---------- luzes da noite ----------
  // Uma luz que acende com a escuridão e fica por cima da camada da noite (por isso brilha de verdade).
  luzNoturna(x, y, escala = .7, tinta = 0xffc870, forca = .85){
    const l = this.add.image(x, y, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(tinta).setScale(escala).setAlpha(0).setDepth(AMB.profundidade.luz);
    this.luzesNoite.push({ l, forca }); return l;
  },
  janelasAcesas(){
    for (const c of CASAS) {
      const lista = c.tex === 'estalagem' ? AMB.janelas.estalagem : AMB.janelas.casa;
      for (const [dx, dy] of lista) {
        const x = c.x*T + dx, y = c.y*T + dy;
        const vidro = this.add.rectangle(x, y, 12, 10, 0xffd27a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(AMB.profundidade.luz + 1);
        this.luzesNoite.push({ l: vidro, forca: .8 });
        this.luzNoturna(x, y + 4, .32, 0xffb860, .55);
      }
    }
  },

  // Cor e força da camada (0 = nada) conforme a hora. Também usada pelos convidados do online.
  corDoCeu(){
    const h = this.hora, e = this.escuridao();
    let c = AMB.cor.noite, a = e*.62;   // (um pouco mais escuro que antes: as luzes agora brilham por cima)
    const tarde = h > .62 && h < .83 ? Math.max(0, 1 - Math.abs(h - .72)/.1) : 0;   // pico às 0,72 (pôr do sol)
    const manha = h > .14 && h < .34 ? Math.max(0, 1 - Math.abs(h - .24)/.1) : 0;
    if (tarde > 0) { c = mistura(AMB.cor.tarde, AMB.cor.noite, Math.min(1, e*1.4)); a = Math.max(a, tarde*.3); }
    else if (manha > 0) { c = mistura(AMB.cor.manha, AMB.cor.noite, Math.min(1, e*1.4)); a = Math.max(a, manha*.22); }
    return [c, a];
  },

  // A camada que tinge o jogo (multiplica as cores) e as luzes por cima dela.
  desenharNoite(){
    const fora = ((this.area === 'mundo' && this.p && this.p.x < MUNDO_W*T && !this.noTunel) || this.area === 'toad' || this.area === 'estrada');
    let [c, a] = this.corDoCeu();
    if (this.noiteForcada) { c = AMB.cor.noite; a = .55; } else if (!fora) a = 0;   // noiteForcada: viagem de carroça
    if (!this.camadaNoite || !this.camadaNoite.active)
      this.camadaNoite = this.add.rectangle(0, 0, 60000, 60000, 0x000000).setScrollFactor(0).setDepth(AMB.profundidade.noite).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0);
    const chave = Math.round(a*100) + '|' + c.join(',');
    if (chave === this._noiteChave) return;
    this._noiteChave = chave;
    this.camadaNoite.setFillStyle(cor(c), 1).setAlpha(a).setVisible(a > 0);
    const e = this.noiteForcada ? 1 : fora ? this.escuridao() : 0;
    for (const { l, forca } of this.luzesNoite) if (l.active) l.setAlpha(e*forca);
  },

  // ---------- vaga-lumes, folhas e poeira (chamado a cada quadro, só por quem roda o jogo) ----------
  atualizarAmbiente(dt){
    if (this.area !== 'mundo' && this.area !== 'toad') { this.limparVagalumes(); return; }
    const cam = this.cameras.main, v = cam.worldView, e = this.escuridao();
    this.atualizarVagalumes(dt, v, e);
    this.atualizarFolhas(dt, v, e);
    this.atualizarPoeira(dt);
  },

  limparVagalumes(){ for (const f of this.vagalumes) this.soltarImagem(f.s); this.vagalumes = []; },

  atualizarVagalumes(dt, v, e){
    const quer = e > .35 ? (this.onlineNormal ? AMB.vagalumes/2 : AMB.vagalumes) : 0;   // (no online, metade: cada um vai pela rede)
    while (this.vagalumes.length < quer) {
      const x = v.x + Math.random()*v.width, y = v.y + Math.random()*v.height;
      if (this.bloqueado(x, y, 4)) break;
      const s = this.pegarImagem('faisca').setTint(0xd8ff7a).setBlendMode(Phaser.BlendModes.ADD).setScale(.55).setDepth(AMB.profundidade.vagalume);
      this.vagalumes.push({ s, x, y, f: Math.random()*6.28, v: .6 + Math.random()*.8 });
    }
    const t = this.agora || 0;
    for (let i = this.vagalumes.length - 1; i >= 0; i--) {
      const f = this.vagalumes[i];
      f.x += Math.cos(t*f.v + f.f)*12*dt; f.y += Math.sin(t*f.v*1.3 + f.f*2)*9*dt;
      const longe = f.x < v.x - 200 || f.x > v.right + 200 || f.y < v.y - 200 || f.y > v.bottom + 200;
      if (longe || i >= quer) { this.soltarImagem(f.s); this.vagalumes.splice(i, 1); continue; }
      f.s.setPosition(f.x, f.y).setAlpha(Math.min(1, e*1.3)*(.35 + .65*Math.max(0, Math.sin(t*2.2*f.v + f.f))));
    }
  },

  atualizarFolhas(dt, v, e){
    this.tFolha -= dt;
    if (this.tFolha > 0 || e > .6 || this.folhasAtivas.length >= AMB.folhas) return;
    this.tFolha = AMB.tFolha*(.6 + Math.random()*.8);
    const arvores = this.obstaculosPerto(v.x, v.y, v.right, v.bottom).filter(o => o.arvore && o.ativo !== false && o.spr && o.spr.visible);
    if (!arvores.length) return;
    const a = arvores[Math.floor(Math.random()*arvores.length)];
    const x0 = a.x + (Math.random() - .5)*34, y0 = a.y - 44 - Math.random()*20, queda = 50 + Math.random()*40;
    const s = this.pegarImagem('folha').setPosition(x0, y0).setDepth(a.y + 2).setAngle(Math.random()*360).setTint([0x6fb04a, 0x8cc05a, 0xc9b04a][Math.floor(Math.random()*3)]);
    this.folhasAtivas.push(s);
    const lado = Math.random() < .5 ? -1 : 1;
    this.tweens.add({ targets: s, y: y0 + queda, duration: 2600 + Math.random()*900, ease: 'Sine.easeIn',
      onUpdate: tw => { const p = tw.progress; s.x = x0 + Math.sin(p*9)*10*lado; s.angle += 2*lado; s.setAlpha(p > .75 ? (1 - p)*4 : 1); },
      onComplete: () => { const i = this.folhasAtivas.indexOf(s); if (i >= 0) this.folhasAtivas.splice(i, 1); this.soltarImagem(s); } });
  },

  atualizarPoeira(dt){
    this.tPoeira -= dt; if (this.tPoeira > 0) return;
    this.tPoeira = AMB.tPoeira;
    const lista = this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i).p) : [this.p];
    for (const p of lista) {
      if (!p || p.morto) continue;
      const vel = Math.hypot(p.x - (p._px ?? p.x), p.y - (p._py ?? p.y))/AMB.tPoeira; p._px = p.x; p._py = p.y;
      if (vel < 150) continue;   // só correndo ou no dash
      const t = this.tile(p.x, p.y); if (t === 0 || t === 10) continue;
      this.poeira.setParticleTint(t === 1 ? 0xe8d7a4 : t === 7 ? 0xb89a72 : 0xcfc39a);
      this.poeira.explode(p.dashT > 0 ? 4 : 2, p.x, p.y);
    }
  },
};
