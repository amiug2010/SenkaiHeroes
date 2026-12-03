// Atlas de texturas (gerado por ferramentas/arte/atlas.py): as imagens pequenas do jogo e as folhas dos personagens
// vêm em poucas imagens grandes. Assim o jogo baixa 2 arquivos em vez de ~220 e a placa de vídeo troca menos de textura.
// Cada pedaço é registrado com o nome de sempre ('arvore', 'xeno', 'cookie'...), então o resto do código não muda:
// a "textura" registrada é só uma vista do atlas (mesma imagem na placa de vídeo), com os quadros de sempre.
import ATLAS from '../dados/atlas.json';

export const noAtlas = k => !!ATLAS.quadros[k];

// No preload: carrega as páginas do atlas e pula os arquivos soltos que já estão nele.
export function carregarAtlas(cena, carregarResto){
  ATLAS.paginas.forEach((arq, i) => cena.load.image('atlas' + i, `assets/atlas/${arq}`));
  const L = cena.load, img = L.image, folha = L.spritesheet;
  L.image = function(k, ...r){ return noAtlas(k) ? this : img.call(this, k, ...r); };
  L.spritesheet = function(k, ...r){ return noAtlas(k) ? this : folha.call(this, k, ...r); };
  try { carregarResto(); } finally { L.image = img; L.spritesheet = folha; }   // (os métodos do carregador ficam no próprio objeto: devolve os originais)
}

// No create (uma vez por jogo): registra cada pedaço como uma textura com o nome dele.
export function registrarAtlas(cena){
  const tm = cena.textures;
  for (const [nome, [pag, x, y, w, h, fw, fh]] of Object.entries(ATLAS.quadros)) {
    if (tm.exists(nome)) continue;
    const atlas = tm.get('atlas' + pag);
    if (!atlas || atlas.key === '__MISSING') continue;
    const t = Object.create(atlas);
    t.key = nome; t.frames = {}; t.firstFrame = '__BASE'; t.frameTotal = 0; t.customData = {}; t._hd = false;
    t.add('__BASE', 0, x, y, w, h);
    if (fw) {   // folha de quadros (personagens): quadros 0, 1, 2... da esquerda para a direita, linha por linha
      const cols = Math.floor(w/fw), lins = Math.floor(h/fh);
      for (let i = 0; i < cols*lins; i++) t.add(i, 0, x + (i % cols)*fw, y + Math.floor(i/cols)*fh, fw, fh);
    }
    tm.list[nome] = t;
  }
}
