import Phaser from 'phaser';
import { VISUAL } from '../dados/herois.js';

// Desenha, por código, todas as imagens do jogo (personagens, monstros, árvores, casas).
// Quando a arte do grupo ficar pronta, é aqui que as imagens desenhadas entram no lugar.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaTexturas = {
  criarTexturas(){
    if (this.textures.exists('sombra')) return;
    const g = this.add.graphics();
    // Só desenha por código o que não veio como arquivo de arte (public/assets).
    const tex = (k, w, h, f) => { if (this.textures.exists(k)) return; g.clear(); f(g); g.generateTexture(k, w, h); };
    tex('sombra', 34, 12, g => { g.fillStyle(0x000000, .28); g.fillEllipse(17, 6, 32, 10); });
    tex('seta', 12, 12, g => { g.fillStyle(0xffffff, .9); g.fillTriangle(0, 0, 12, 6, 0, 12); });
    tex('faisca', 8, 8, g => { g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 3); });
    // flecha do arco do Gatovei (aponta para a direita; a imagem gira na direção do voo)
    tex('flechaHeroi', 26, 8, g => { g.fillStyle(0x8a5a2b, 1); g.fillRect(4, 3, 16, 2); g.fillStyle(0xd8dde2, 1); g.fillTriangle(19, 0, 26, 4, 19, 8);
      g.fillStyle(0xf2ead2, 1); g.fillTriangle(0, 0, 6, 3, 2, 3); g.fillTriangle(0, 8, 6, 5, 2, 5); });
    tex('bilhete', 14, 12, g => { g.fillStyle(0x6b5a40, 1); g.fillRect(1, 2, 13, 10); g.fillStyle(0xf2ead2, 1); g.fillRect(0, 0, 13, 10); g.fillStyle(0xd8ccae, 1); g.fillTriangle(9, 10, 13, 6, 13, 10); g.fillStyle(0x3a3a48, 1); g.fillRect(3, 3, 6, 1); g.fillRect(3, 6, 4, 1); });
    tex('painelLab', 22, 26, g => { g.fillStyle(0x2a2f3a, 1); g.fillRoundedRect(0, 0, 22, 26, 3); g.fillStyle(0x495266, 1); g.fillRoundedRect(2, 2, 18, 22, 2);
      for (let i = 0; i < 4; i++) { g.fillStyle(0x0d1a12, 1); g.fillRect(3 + i*4.2, 4, 3.4, 6); g.fillStyle(0x4dff7c, .8); g.fillRect(3.6 + i*4.2, 6, 2.2, 2); }
      g.fillStyle(0x1a1410, 1); g.fillRect(6, 13, 10, 8); g.fillStyle(0xc9a34a, .7); g.fillRect(7, 14, 8, 1); g.fillRect(10.5, 14, 1, 6); });
    tex('folha', 6, 4, g => { g.fillStyle(0xffffff, 1); g.fillEllipse(3, 2, 6, 3.4); g.fillStyle(0x000000, .25); g.fillRect(1, 2, 4, .6); });
    tex('onda', 16, 4, g => { g.fillStyle(0xffffff, .7); g.fillRoundedRect(0, 0, 16, 3, 1.5); });
    const ESC = 0x1a1420;
    const escurecer = (c, q) => Phaser.Display.Color.IntegerToColor(c).darken(q).color;
    for (const id in VISUAL) {
      const v = VISUAL[id], w = v.largo ? 26 : 20;
      tex(id + '_corpo', 36, 26, g => {
        g.fillStyle(ESC, 1); g.fillRoundedRect(18 - w/2 - 2, 0, w + 4, 26, 8);
        g.fillStyle(v.roupa, 1); g.fillRoundedRect(18 - w/2, 2, w, 22, 7);
        g.fillStyle(escurecer(v.roupa, 12), 1); g.fillRoundedRect(18 + w/6, 2, w/3, 22, { tl: 0, tr: 7, bl: 0, br: 7 });
        if (v.regata) { g.fillStyle(v.pele, 1); g.fillCircle(18 - w/2 + 3, 5, 4); g.fillCircle(18 + w/2 - 3, 5, 4); g.fillTriangle(14, 2, 22, 2, 18, 8); }
        else { g.fillStyle(v.roupa2, 1); g.fillTriangle(13, 2, 23, 2, 18, 9); g.fillRect(17, 9, 2, 9); }
        g.fillStyle(id === 'kaiser' ? v.roupa2 : 0x3a2a1e, 1); g.fillRect(18 - w/2, 17, w, 3);
        if (v.arco) { g.fillStyle(v.roupa2, 1); g.fillPoints([{x:9,y:3},{x:12,y:2},{x:27,y:21},{x:24,y:22}], true); }
      });
      tex(id + '_perna', 9, 14, g => {
        g.fillStyle(ESC, 1); g.fillRoundedRect(0, 0, 9, 14, 3);
        g.fillStyle(v.calca, 1); g.fillRect(1, 0, 7, 9);
        g.fillStyle(v.sapato, 1); g.fillRoundedRect(1, 9, 7, 4, 2);
      });
      const rm = v.maoGrande ? 6.5 : 4.5;
      tex(id + '_mao', 16, 16, g => { g.fillStyle(ESC, 1); g.fillCircle(8, 8, rm); g.fillStyle(0xffffff, 1); g.fillCircle(8, 8, rm - 1.3); });
      tex(id + '_luva', 16, 16, g => { g.fillStyle(ESC, 1); g.fillCircle(8, 8, rm); g.fillStyle(v.pele, 1); g.fillCircle(8, 8, rm - 1.3); });
      for (const frente of [true, false]) tex(id + (frente ? '_cabeca' : '_costas'), 34, 36, g => {
        const cx = 17, cy = 21, capuz = v.cab === 'capuz' || v.cab === 'capuzGato';
        if (v.cab === 'rabo' && !frente) { g.fillStyle(ESC, 1); g.fillEllipse(cx, cy + 12, 10, 14); g.fillStyle(v.cabelo, 1); g.fillEllipse(cx, cy + 12, 7, 11); }
        if (v.cab === 'capuzGato') { g.fillStyle(ESC, 1); g.fillTriangle(4, 14, 9, 0, 16, 9); g.fillTriangle(30, 14, 25, 0, 18, 9);
          g.fillStyle(v.roupa, 1); g.fillTriangle(6, 13, 9, 3, 14, 9); g.fillTriangle(28, 13, 25, 3, 20, 9);
          g.fillStyle(0xff9fb0, 1); g.fillTriangle(8, 11, 9.5, 6, 12, 9); g.fillTriangle(26, 11, 24.5, 6, 22, 9); }
        if (v.cab === 'capuz') { g.fillStyle(ESC, 1); g.fillTriangle(cx - 4, 8, cx + 14, 6, cx + 4, -1); g.fillStyle(v.roupa, 1); g.fillTriangle(cx - 2, 8, cx + 12, 7, cx + 4, 1); }
        g.fillStyle(ESC, 1); g.fillCircle(cx, cy, capuz ? 14 : 13);
        if (capuz) { g.fillStyle(v.roupa, 1); g.fillCircle(cx, cy, 12.6); }
        if (frente) {
          g.fillStyle(v.pele, 1); if (capuz) g.fillEllipse(cx, cy + 2.5, 19, 17); else g.fillCircle(cx, cy, 11.6);
          if (!capuz) {
            g.fillStyle(v.cabelo, 1); g.fillEllipse(cx, cy - 7, 25, 12);
            if (v.cab === 'espetado') { g.fillTriangle(cx - 12, cy - 6, cx - 9, cy - 16, cx - 4, cy - 8); g.fillTriangle(cx - 4, cy - 9, cx, cy - 19, cx + 4, cy - 9); g.fillTriangle(cx + 4, cy - 8, cx + 9, cy - 16, cx + 12, cy - 6); }
            if (v.cab === 'curto' || v.cab === 'nobre') { g.fillTriangle(cx - 11, cy - 6, cx - 3, cy - 6, cx - 10, cy + 1); g.fillTriangle(cx + 11, cy - 6, cx + 3, cy - 6, cx + 10, cy + 1); }
            if (v.cab === 'coque') { g.fillCircle(cx, cy - 13, 5); g.fillRect(cx - 12, cy - 6, 3, 10); g.fillRect(cx + 9, cy - 6, 3, 10); }
          }
          g.fillStyle(ESC, 1); g.fillEllipse(cx - 4.5, cy + 2, 3.2, 4.6); g.fillEllipse(cx + 4.5, cy + 2, 3.2, 4.6);
          g.fillStyle(0xffffff, 1); g.fillCircle(cx - 4, cy + 1, .9); g.fillCircle(cx + 5, cy + 1, .9);
          g.fillStyle(0xff8f8f, .45); g.fillCircle(cx - 8, cy + 5, 2); g.fillCircle(cx + 8, cy + 5, 2);
          g.fillStyle(ESC, 1); g.fillRect(cx - 1.5, cy + 6.5, 3, 1.2);
          if (v.oculos) { g.lineStyle(1.4, 0x9fdcff, 1); g.strokeRect(cx - 8, cy - 1, 7, 5); g.strokeRect(cx + 1, cy - 1, 7, 5); g.lineBetween(cx - 1, cy + 1, cx + 1, cy + 1); }
          if (v.barba) { g.fillStyle(v.cabelo, 1); g.fillEllipse(cx, cy + 9, 13, 6); g.fillStyle(v.pele, 1); g.fillRect(cx - 2, cy + 6, 4, 2); }
        } else {
          g.fillStyle(capuz ? v.roupa : v.cabelo, 1); g.fillCircle(cx, cy, capuz ? 12.6 : 11.6);
          g.fillStyle(escurecer(capuz ? v.roupa : v.cabelo, 10), 1); g.fillEllipse(cx, cy + 6, 16, 6);
          if (v.cab === 'coque') { g.fillStyle(v.cabelo, 1); g.fillCircle(cx, cy - 12, 5); }
        }
        if (v.cab === 'faixa') { g.fillStyle(v.roupa2, 1); g.fillRect(cx - 12, cy - 6, 24, 3.5); }
        if (v.cab === 'nobre') { g.fillStyle(0xe8c547, 1); g.fillRect(cx - 10, cy - 10, 20, 3); g.fillTriangle(cx - 3, cy - 10, cx + 3, cy - 10, cx, cy - 16); g.fillStyle(0x7fe7ff, 1); g.fillCircle(cx, cy - 11.5, 1.6); }
        if (v.cab === 'chapeuPalha') { g.fillStyle(ESC, 1); g.fillEllipse(cx, cy - 8, 34, 9); g.fillStyle(0xd9b45a, 1); g.fillEllipse(cx, cy - 8, 32, 7); g.fillRect(cx - 8, cy - 17, 16, 9); g.fillStyle(0xa8423a, 1); g.fillRect(cx - 8, cy - 11, 16, 2); }
        if (v.cab === 'bone') { g.fillStyle(0x8a4f9c, 1); g.fillEllipse(cx, cy - 9, 24, 10); if (frente) g.fillEllipse(cx + 6, cy - 5, 16, 4); }
        if (v.cab === 'capuz') { g.fillStyle(0xd94a3a, 1); g.fillTriangle(cx + 9, cy - 9, cx + 16, cy - 18, cx + 12, cy - 7); }
      });
    }
    tex('espantalho', 52, 70, g => {
      g.fillStyle(0x5a3a1e, 1); g.fillRect(23, 20, 6, 50); g.fillRect(4, 30, 44, 5);
      g.fillStyle(0xa6453a, 1); g.fillPoints([{x:12,y:28},{x:40,y:28},{x:36,y:54},{x:16,y:54}], true);
      g.fillStyle(0x7b8f3a, 1); g.fillRect(19, 36, 7, 7);
      g.fillStyle(0xe8c547, 1); g.fillCircle(26, 18, 10); g.fillTriangle(4, 30, 10, 26, 8, 38); g.fillTriangle(48, 30, 42, 26, 44, 38);
      g.fillStyle(0x6b4423, 1); g.fillEllipse(26, 9, 30, 7); g.fillRect(19, 0, 14, 9);
      g.fillStyle(0x1a1420, 1); g.fillCircle(22, 18, 1.8); g.fillCircle(30, 18, 1.8); g.fillRect(21, 23, 10, 1.6);
    });
    tex('lobo', 48, 34, g => {
      g.fillStyle(0x1a1420, 1); g.fillEllipse(22, 20, 34, 20); g.fillCircle(38, 14, 9);
      g.fillStyle(0x4a4e5c, 1); g.fillEllipse(22, 20, 31, 17); g.fillCircle(38, 14, 7.5);
      g.fillTriangle(33, 9, 37, 0, 40, 8); g.fillTriangle(39, 8, 44, 0, 45, 10);
      g.fillStyle(0x6d7385, 1); g.fillEllipse(19, 16, 18, 6); g.fillEllipse(44, 17, 8, 5);
      g.fillStyle(0x4a4e5c, 1); g.fillTriangle(6, 18, 0, 8, 10, 14);
      g.fillRect(10, 26, 5, 8); g.fillRect(28, 26, 5, 8);
      g.fillStyle(0xff5a5a, 1); g.fillCircle(40, 13, 1.8);
    });
    tex('loboGigante', 140, 92, g => {
      g.fillStyle(0x0e0f14, 1); g.fillEllipse(62, 56, 104, 56); g.fillCircle(106, 38, 26); g.fillTriangle(14, 50, 0, 24, 26, 42);
      g.fillStyle(0x2e3140, 1); g.fillEllipse(62, 56, 99, 51); g.fillTriangle(15, 50, 3, 28, 25, 44);
      g.fillStyle(0x50566a, 1); g.fillEllipse(88, 46, 42, 46); g.fillEllipse(56, 40, 62, 14);
      g.fillStyle(0x2e3140, 1); g.fillCircle(106, 38, 23);
      g.fillTriangle(92, 22, 98, 0, 106, 18); g.fillTriangle(108, 18, 118, 0, 120, 22);
      g.fillStyle(0x3d4254, 1); g.fillEllipse(124, 46, 28, 16);
      g.fillStyle(0x0e0f14, 1); g.fillCircle(136, 44, 4);
      g.fillStyle(0xffffff, 1); g.fillTriangle(116, 52, 120, 52, 118, 60); g.fillTriangle(126, 52, 130, 52, 128, 59);
      g.fillStyle(0xff3b3b, .35); g.fillCircle(112, 33, 8);
      g.fillStyle(0xff3b3b, 1); g.fillCircle(112, 33, 3.5);
      g.fillStyle(0x23262f, 1); g.fillRect(30, 72, 12, 18); g.fillRect(52, 74, 12, 16); g.fillRect(78, 72, 12, 18); g.fillRect(96, 70, 12, 20);
    });
    tex('golem', 56, 58, g => {
      g.fillStyle(0x1a1420, 1); g.fillRoundedRect(6, 16, 44, 36, 10); g.fillCircle(8, 32, 9); g.fillCircle(48, 32, 9);
      g.fillStyle(0x6e7480, 1); g.fillRoundedRect(8, 18, 40, 32, 9); g.fillCircle(8, 32, 7.5); g.fillCircle(48, 32, 7.5);
      g.fillStyle(0x8f96a3, 1); g.fillRoundedRect(12, 20, 20, 10, 5);
      g.fillStyle(0x5b9a4a, 1); g.fillEllipse(30, 19, 22, 7); g.fillCircle(44, 24, 4);
      g.fillStyle(0x50555f, 1); g.fillRect(14, 48, 10, 9); g.fillRect(32, 48, 10, 9);
      g.fillStyle(0x7fe7ff, 1); g.fillRect(19, 30, 6, 3); g.fillRect(31, 30, 6, 3);
    });
    tex('arvore', 64, 88, g => {
      g.fillStyle(0x4a2e17, 1); g.fillRect(27, 56, 10, 30);
      g.fillStyle(0x6b4423, 1); g.fillRect(29, 56, 6, 30);
      g.fillStyle(0x17482c, 1); g.fillCircle(32, 38, 27);
      g.fillStyle(0x2e7d4f, 1); g.fillCircle(25, 31, 20); g.fillCircle(41, 34, 18);
      g.fillStyle(0x4fa36a, 1); g.fillCircle(23, 24, 9); g.fillCircle(38, 26, 6);
    });
    tex('pedra', 36, 28, g => {
      g.fillStyle(0x3f444f, 1); g.fillPoints([{x:3,y:26},{x:6,y:10},{x:16,y:3},{x:29,y:6},{x:34,y:18},{x:30,y:27}], true);
      g.fillStyle(0x8c93a1, 1); g.fillPoints([{x:8,y:11},{x:16,y:6},{x:27,y:8},{x:22,y:14},{x:11,y:15}], true);
    });
    tex('pico', 100, 88, g => {
      g.fillStyle(0x4e4034, 1); g.fillTriangle(0, 88, 50, 2, 100, 88);
      g.fillStyle(0x86725c, 1); g.fillTriangle(0, 88, 50, 2, 56, 88);
      g.fillStyle(0xa8937a, 1); g.fillTriangle(20, 54, 50, 2, 38, 58);
      g.fillStyle(0x3b3027, 1); g.fillRect(0, 84, 100, 4);
    });
    tex('casa', 112, 110, g => {
      g.fillStyle(0xcdb38c, 1); g.fillRect(10, 50, 92, 58);
      g.fillStyle(0xb39a74, 1); g.fillRect(80, 50, 22, 58);
      g.fillStyle(0x5a3a1e, 1); g.fillRoundedRect(46, 74, 20, 34, 4);
      g.fillStyle(0x9fd3e6, 1); g.fillRect(20, 66, 18, 15); g.fillRect(82, 66, 14, 15);
      g.fillStyle(0x5e241b, 1); g.fillPoints([{x:0,y:58},{x:16,y:8},{x:96,y:8},{x:112,y:58}], true);
      g.fillStyle(0x9a4434, 1); g.fillPoints([{x:5,y:52},{x:19,y:12},{x:93,y:12},{x:107,y:52}], true);
      g.fillStyle(0xb85a45, 1); g.fillPoints([{x:5,y:52},{x:19,y:12},{x:56,y:12},{x:56,y:52}], true);
    });
    tex('poco', 56, 52, g => {
      g.fillStyle(0x4a4f5b, 1); g.fillEllipse(28, 34, 54, 32);
      g.fillStyle(0x7d8391, 1); g.fillEllipse(28, 31, 52, 28);
      g.fillStyle(0x2b86b5, 1); g.fillEllipse(28, 30, 34, 16);
      g.fillStyle(0x6b4423, 1); g.fillRect(4, 4, 5, 30); g.fillRect(47, 4, 5, 30); g.fillRect(2, 2, 52, 5);
    });
    tex('lenha', 38, 20, g => {
      g.fillStyle(0x5a3a1e, 1); g.fillPoints([{x:2,y:14},{x:6,y:8},{x:36,y:12},{x:33,y:18}], true);
      g.fillPoints([{x:4,y:6},{x:8,y:12},{x:36,y:5},{x:31,y:1}], true);
    });
    tex('chama', 22, 28, g => {
      g.fillStyle(0xff7a1a, 1); g.fillCircle(11, 18, 9); g.fillTriangle(2, 17, 20, 17, 11, 0);
      g.fillStyle(0xffd34d, 1); g.fillCircle(11, 20, 5); g.fillTriangle(6, 20, 16, 20, 11, 8);
    });
    tex('luz', 160, 160, g => { for (let r = 80; r > 0; r -= 8) { g.fillStyle(0xffa64d, .045); g.fillCircle(80, 80, r); } });
    g.destroy();
  }
};
