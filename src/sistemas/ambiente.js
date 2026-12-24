// Pacote de ambiente (mundo normal e Reino dos Cogumelos):
//   - a cor do dia: laranja no fim da tarde, rosado no amanhecer, azul à noite (uma camada que tinge o jogo; o HUD fica de fora);
//   - luzes que brilham POR CIMA da noite: lampiões, fogueiras e as janelas das casas da vila;
//   - uma "piscina" de imagens reaproveitadas (projéteis e efeitos voltam para ela em vez de serem criados de novo).
// (vaga-lumes, folhas caindo e poeira nos passos existiram aqui e foram tirados a pedido)
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
import Phaser from 'phaser';
import { T, MUNDO_W } from '../mundo/constantes.js';
import { CASAS } from './vilaMapa.js';

export const AMB = {
  profundidade: { noite: 89900, luz: 89950 },
  cor: { noite: [10, 20, 64], tarde: [255, 150, 80], manha: [255, 170, 170] },
  // janelas: deslocamento (x, y) em relação ao pé da casa, em px do mundo
  janelas: { casa: [[-33.6, -41], [33.6, -41]], estalagem: [[-54, -34], [57, -34], [-52, -75], [0, -75], [52, -75]] },
};

const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v)*t));
const cor = c => (c[0] << 16) | (c[1] << 8) | c[2];

export const sistemaAmbiente = {
  iniciarAmbiente(){
    this.camadaNoite = null; this.luzesNoite = []; this._poolImg = {}; this._noiteAlfa = -1;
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
    this.luzesNoite.push({ l, forca }); this._noiteChave = null; return l;   // (acende já no próximo quadro, mesmo no meio da noite)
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
    const fora = ((this.area === 'mundo' && this.p && this.p.x < MUNDO_W*T && !this.noTunel) || this.area === 'reino' || this.area === 'estrada' || this.area === 'aldeia' || this.area === 'porto');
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
};
