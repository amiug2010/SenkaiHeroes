// Túmulo das moedas (como o casulo de Silksong).
// Ao desmaiar, o herói perde TODAS as moedas: elas ficam num túmulo que surge num dos pontos fixos do mapa,
// o mais perto (andando) de onde ele caiu. Basta bater no túmulo para ele quebrar e devolver as moedas.
// Só existe um túmulo por vez: desmaiar de novo desfaz o túmulo antigo (com as moedas dele) e deixa só o novo.
// O túmulo fica no save (campo tumulo: { x, y, moedas }).
// Com vários jogadores (no mesmo computador ou online), quando o grupo todo cai cada um deixa o próprio túmulo:
// só o dono o vê (na metade dele da tela, ou na tela dele no online) e só ele consegue quebrar.
// Com a tela inteira dividida entre os dois jogadores do mesmo computador, os dois túmulos aparecem.
import { T, BLOQ } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { $ } from '../util.js';

export const TUMULO = {
  grade: 18,      // os pontos fixos ficam numa grade: um a cada 18 quadros, só onde o chão é livre
  busca: 90,      // até quantos quadros de caminhada procurar um ponto a partir de onde o herói caiu
  raio: 22,       // alcance do golpe no túmulo (px)
};

export const sistemaTumulo = {
  // Ponto fixo da grade mais perto de (x, y), andando pelo chão (não atravessa água, parede nem penhasco).
  pontoTumulo(x, y){
    const M = this.mapa, H = M.length, W = M[0].length, G = TUMULO.grade, meio = G >> 1;
    const livre = (tx, ty) => tx >= 0 && ty >= 0 && tx < W && ty < H && !BLOQ.has(M[ty][tx]);
    let tx = Math.floor(x/T), ty = Math.floor(y/T);
    if (!livre(tx, ty)) return null;
    const visto = new Set([ty*W + tx]), fila = [[tx, ty, 0]];
    for (let i = 0; i < fila.length; i++) {
      const [cx, cy, d] = fila[i];
      if (cx % G === meio && cy % G === meio) {
        const px = cx*T + T/2, py = cy*T + T/2;
        if (!this.bloqueado(px, py, 14)) return { x: px, y: py };
      }
      if (d >= TUMULO.busca) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, k = ny*W + nx;
        if (!visto.has(k) && livre(nx, ny)) { visto.add(k); fila.push([nx, ny, d + 1]); }
      }
    }
    return null;   // nenhum ponto perto: o túmulo fica onde o herói caiu
  },

  // Desenho do túmulo (pedra com uma moeda gravada) e o brilho dourado em volta, para achar de longe.
  texturaTumulo(){
    if (this.textures.exists('tumuloMoedas')) return;
    const g = this.make.graphics({}, false);
    g.fillStyle(0x3a3a44, 1).fillRoundedRect(3, 4, 26, 32, { tl: 12, tr: 12, bl: 2, br: 2 });
    g.fillStyle(0x6e6e7e, 1).fillRoundedRect(5, 6, 22, 28, { tl: 10, tr: 10, bl: 1, br: 1 });
    g.fillStyle(0x8c8c9c, 1).fillRoundedRect(7, 8, 10, 10, { tl: 6, tr: 2, bl: 2, br: 2 });
    g.fillStyle(0xb8860b, 1).fillCircle(16, 21, 6);
    g.fillStyle(0xffd34d, 1).fillCircle(16, 21, 4.6);
    g.fillStyle(0xfff1a8, 1).fillCircle(14.6, 19.6, 1.6);
    g.fillStyle(0x4a7a3a, 1).fillRect(0, 35, 32, 4);
    g.fillStyle(0x5f9a48, 1).fillRect(2, 34, 6, 2).fillRect(22, 34, 7, 2);
    g.generateTexture('tumuloMoedas', 32, 39); g.destroy();
  },

  // Põe o túmulo no mundo (ao carregar o save ou logo depois de desmaiar).
  mostrarTumulo(d){
    this.tirarTumulo();
    if (!d || !(d.moedas > 0)) return;
    this.texturaTumulo();
    let { x, y } = d;
    if (this.bloqueado(x, y, 14)) { const q = this.pontoTumulo(x, y); if (q) ({ x, y } = q); }   // o lugar mudou (a montanha caiu, uma ponte sumiu...)
    const brilho = this.add.image(x, y - 14, 'luz').setBlendMode('ADD').setTint(0xffc94d).setAlpha(.35).setScale(.6).setDepth(y - 1);
    const spr = this.add.image(x, y + 3, 'tumuloMoedas').setOrigin(.5, 1).setDepth(y);
    this.tweens.add({ targets: brilho, alpha: { from: .2, to: .5 }, scale: { from: .5, to: .75 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tumulo = { x, y, moedas: d.moedas, spr, brilho, dono: this.jogadores ? this.jogAtivo : 0 };
    this.visaoTumulos();
  },

  // Só para guardar (sem os desenhos).
  dadosTumulo(t){ return t ? { x: t.x, y: t.y, moedas: t.moedas } : null; },

  // Todos os túmulos da partida (um por jogador, no máximo).
  todosTumulos(){
    if (!this.jogadores) return this.tumulo ? [this.tumulo] : [];
    return this.jogadores.map((_, i) => this.dadosJogador(i).tumulo).filter(Boolean);
  },

  // Quem vê cada túmulo: no online, a tela do anfitrião só mostra o dele (os convidados recebem só o deles,
  // src/sistemas/onlineNormal.js); com a tela dividida, cada metade só mostra o do seu jogador.
  visaoTumulos(){
    const cam1 = this.cameras.main, cam2 = this.cam2;
    for (const t of this.todosTumulos()) for (const o of [t.spr, t.brilho]) {
      if (!o || !o.active) continue;
      o.cameraFilter = 0;
      if (t.dono !== 0 && (this.onlineNormal || this.telaDividida)) o.cameraFilter |= cam1.id;
      if (cam2 && t.dono !== 1) o.cameraFilter |= cam2.id;
    }
  },

  // As peças dos túmulos que não são deste jogador (o espelho do online não as manda para ele).
  pecasTumulosDeOutros(idx){
    const L = [];
    for (const t of this.todosTumulos()) if (t.dono !== idx) L.push(t.spr, t.brilho);
    return L;
  },

  tirarTumulo(){
    const t = this.tumulo; if (!t) return;
    this.tweens.killTweensOf(t.brilho); t.spr.destroy(); t.brilho.destroy(); this.tumulo = null;
  },

  // O golpe do herói alcança o túmulo? (chamado pelo ataque, src/sistemas/combate.js)
  tumuloNoGolpe(noArco){ const t = this.tumulo; return !!(t && noArco(t.x, t.y - 12, TUMULO.raio)); },

  quebrarTumulo(){
    const t = this.tumulo; if (!t) return;
    const n = t.moedas;
    this.tweens.killTweensOf(t.brilho);
    this.tweens.add({ targets: t.spr, scaleY: .15, scaleX: 1.35, alpha: 0, duration: 320, onComplete: () => t.spr.destroy() });
    this.tweens.add({ targets: t.brilho, alpha: 0, scale: 1.4, duration: 500, onComplete: () => t.brilho.destroy() });
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(22, t.x, t.y - 14);
    this.tumulo = null;
    this.ouro += n;   // só para quem quebrou (o túmulo é dele)
    $('linhaOuro').style.display = ''; this.desenharItens(); this.verificarMoedas();
    this.texto(t.x, t.y - 50, `+${n} moedas recuperadas!`, '#ffd34d');
    som('moeda');
    this.salvar();   // sem túmulo no save, com as moedas de volta
  },

  // Desmaiou: todas as moedas vão para um túmulo novo, no ponto fixo mais perto (o túmulo antigo some).
  // Mexe no save guardado (é dele que o herói volta). Devolve o texto para a tela de derrota.
  enterrarMoedas(s){
    const antigo = s.tumulo && s.tumulo.moedas > 0 ? s.tumulo.moedas : 0;
    const moedas = Math.max(0, this.ouro || 0);
    const p = this.p, q = this.pontoTumulo(p.x, p.y) || { x: p.x, y: p.y };
    s.tumulo = moedas > 0 ? { x: Math.round(q.x), y: Math.round(q.y), moedas } : null;
    s.ouro = 0;
    const partes = [];
    if (moedas > 0) partes.push(`Suas ${moedas} moeda${moedas > 1 ? 's' : ''} ficaram num túmulo perto de onde você caiu: bata nele para recuperar.`);
    if (antigo) partes.push(`O túmulo anterior se desfez com ${antigo} moeda${antigo > 1 ? 's' : ''}.`);
    return partes.join(' ');
  },
};
