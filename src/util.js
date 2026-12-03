export const $ = id => document.getElementById(id);
export const fmt = v => (Math.round(v*10)/10).toString().replace('.', ',');
export const hex = c => '#' + c.toString(16).padStart(6, '0');

// ---------- arte em alta resolução ----------
// Toda a pixel art (public/assets) é desenhada com ARTE_HD vezes mais pixels do que o tamanho que ela ocupa no mundo
// (um herói de 40x60 pixels ocupa 32x48 no mundo). O jogo desenha a tela com mais pixels (ESCALA_TELA) para os detalhes aparecerem.
export const ARTE_HD = 1.25;
export const hd = n => Math.round(n*ARTE_HD);   // tamanho de um quadro na imagem, a partir do tamanho no mundo
export const tela = { escala: 1 };   // quantos pixels da tela (canvas) por pixel da página

// Depois de carregar: cada textura da arte passa a "medir" o tamanho do mundo (a imagem continua com todos os pixels).
// Guarda em cada quadro o recorte de verdade (frame.real), para quem desenha a imagem num canvas da página.
export function reduzirTexturaHD(tex, F = ARTE_HD){
  if (!tex || tex._hd) return;
  tex._hd = true;
  for (const name of tex.getFrameNames(true)) {
    const f = tex.get(name);
    f.real = { x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight };
  }
  for (const src of tex.source) if (!src._hd) { src._hd = true; src.width /= F; src.height /= F; }   // (o atlas é a mesma imagem de várias texturas: divide uma vez só)
  for (const name of tex.getFrameNames(true)) {
    const f = tex.get(name), r = f.real;
    f.setSize(r.w/F, r.h/F, r.x/F, r.y/F);
  }
}
// recorte de um quadro na imagem de verdade (para drawImage)
export const recorteReal = f => f.real || { x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight };
