// Texturas desenhadas na hora (Graphics.generateTexture: luz, faísca, túmulo...).
// Elas moram num <canvas>. No celular, deixar a página em segundo plano pode apagar esses canvas e a memória
// de vídeo: na volta, as luzes da noite, os vaga-lumes e as faíscas ficavam invisíveis.
// Aqui cada textura gerada guarda os comandos de desenho, e redesenharTexturasGeradas() refaz todas.
import Phaser from 'phaser';

const GERADAS = new Map();   // chave -> { w, h, x, y, cmds }
const P = Phaser.GameObjects.Graphics.prototype, gerarOriginal = P.generateTexture;
P.generateTexture = function (key, w, h){
  if (typeof key === 'string') GERADAS.set(key, { w, h, x: this.x, y: this.y, sx: this.scaleX, sy: this.scaleY, cmds: this.commandBuffer.slice() });   // (main.js desenha com o dobro de pixels: a escala vem junto)
  return gerarOriginal.call(this, key, w, h);
};

export function redesenharTexturasGeradas(cena){
  if (!cena || !cena.textures) return;
  const g = cena.make.graphics({}, false);
  for (const [k, r] of GERADAS) {
    if (!cena.textures.exists(k)) continue;
    const src = cena.textures.get(k).getSourceImage();
    if (!(src instanceof HTMLCanvasElement)) continue;
    try {
      src.getContext('2d', { willReadFrequently: true }).clearRect(0, 0, src.width, src.height);
      g.commandBuffer = r.cmds.slice(); g.setPosition(r.x, r.y).setScale(r.sx, r.sy);
      gerarOriginal.call(g, k, r.w, r.h);
    } catch (e) { console.warn('Não deu para redesenhar a textura', k, e); }
  }
  g.destroy();
}
