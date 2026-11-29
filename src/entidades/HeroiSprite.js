import Phaser from 'phaser';
import { VISUAL } from '../dados/herois.js';

// Folhas de sprites dos heróis (public/assets/personagens):
// 5 linhas de direção, todas olhando para a direita; 6 colunas (2 parado + 4 andando).
export const DIRECOES = ['frente', 'diag_frente', 'lado', 'diag_costas', 'costas'];
const COLUNAS = 6, QUADRO_L = 32, QUADRO_A = 48;

// Os 8 setores de direção (a partir da direita, no sentido horário) → linha da folha e se espelha.
const SETORES = [
  ['lado', false], ['diag_frente', false], ['frente', false], ['diag_frente', true],
  ['lado', true], ['diag_costas', true], ['costas', false], ['diag_costas', false]
];

export function carregarHerois(cena, ids){
  for (const id of ids) {
    cena.load.spritesheet(id, `assets/personagens/${id}.png`, { frameWidth: QUADRO_L, frameHeight: QUADRO_A });
    cena.load.spritesheet(id + '_maos', `assets/personagens/${id}_maos.png`, { frameWidth: QUADRO_L, frameHeight: QUADRO_A });
  }
}

export function criarAnimacoesHerois(cena, ids){
  for (const id of ids) for (const chave of [id, id + '_maos']) {
    cena.textures.get(chave).setFilter(Phaser.Textures.FilterMode.NEAREST); // pixel art nítida
    DIRECOES.forEach((dir, linha) => {
      const base = linha*COLUNAS;
      if (!cena.anims.exists(`${chave}_parado_${dir}`))
        cena.anims.create({ key: `${chave}_parado_${dir}`, frames: cena.anims.generateFrameNumbers(chave, { start: base, end: base + 1 }), frameRate: 2, repeat: -1 });
      if (!cena.anims.exists(`${chave}_andando_${dir}`))
        cena.anims.create({ key: `${chave}_andando_${dir}`, frames: cena.anims.generateFrameNumbers(chave, { start: base + 2, end: base + 5 }), frameRate: 9, repeat: -1 });
    });
  }
}

// Herói desenhado com os sprites oficiais (corpo + mãos pintadas por código).
// (propriedades c, esc, dir e o método atualizar), então o resto do jogo não precisa mudar.
export class HeroiSprite {
  constructor(cena, id, x, y, corSenkai){
    this.id = id; this.cor = corSenkai; this.esc = 1; this.dir = 1; this.t = 0;
    this.pele = VISUAL[id].mao ?? VISUAL[id].pele;   // Robson usa manoplas de aço
    this.sombra = cena.add.image(0, 0, 'sombra').setScale(VISUAL[id].largo ? 1.1 : .95);
    this.corpo = cena.add.sprite(0, 2, id).setOrigin(.5, 1);
    this.brilho = cena.add.sprite(0, 2, id + '_maos').setOrigin(.5, 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.maos = cena.add.sprite(0, 2, id + '_maos').setOrigin(.5, 1);
    this.arma = cena.textures.exists('machadinho') ? cena.add.image(0, 0, 'machadinho').setOrigin(.19, .88).setVisible(false) : null;
    this.c = cena.add.container(x, y, [this.sombra, this.corpo, this.brilho, this.maos, ...(this.arma ? [this.arma] : [])]);
    this.anim = '';
  }

  // o = { anda, vel, ang, golpe (0..1 ou -1), agachado, carregando, energizado }
  atualizar(dt, o){
    this.t += dt;
    const setor = ((Math.round(o.ang/(Math.PI/4)) % 8) + 8) % 8;
    const [dir, espelha] = SETORES[setor];
    this.dir = espelha ? -1 : 1;
    const anim = `${o.anda ? 'andando' : 'parado'}_${dir}`;
    if (anim !== this.anim) {
      this.anim = anim;
      this.corpo.play(`${this.id}_${anim}`, true);
      this.maos.play(`${this.id}_maos_${anim}`, true);
      this.brilho.play(`${this.id}_maos_${anim}`, true);
    }
    this.maos.anims.setProgress(this.corpo.anims.getProgress()); // mãos sempre no mesmo quadro do corpo
    this.brilho.anims.setProgress(this.corpo.anims.getProgress());
    for (const s of [this.corpo, this.maos, this.brilho]) s.setFlipX(espelha);

    // golpe: as mãos avançam na direção da mira e o corpo inclina de leve
    let mx = 0, my = 0;
    if (o.golpe >= 0) { const ext = Math.sin(o.golpe*Math.PI)*5; mx = Math.cos(o.ang)*ext; my = Math.sin(o.ang)*ext*.6; }
    if (o.carregando) { mx += (Math.random() - .5)*1.5; my += (Math.random() - .5)*1.5; }
    this.maos.setPosition(mx, 2 + my); this.brilho.setPosition(mx, 2 + my);
    this.corpo.setAngle(o.golpe >= 0 ? Math.sin(o.golpe*Math.PI)*4*Math.sign(Math.cos(o.ang) || 1) : 0);

    // cor das mãos: pele normalmente; cor do Senkai quando concentrado
    if (o.energizado) {
      this.maos.setTint(this.cor);
      this.brilho.setVisible(true).setTint(this.cor).setAlpha(.6 + Math.sin(this.t*9)*.3).setScale(1.06);
    } else {
      this.maos.setTint(this.pele);
      this.brilho.setVisible(!!o.carregando).setTint(this.cor).setAlpha(Math.random()*.6).setScale(1.03);
    }
    // cura: o corpo pulsa em verde
    if (o.curando) this.corpo.setTint(Math.sin(this.t*14) > 0 ? 0xc8ffc8 : 0xffffff);
    else if (o.envenenado) this.corpo.setTint(Math.sin(this.t*6) > 0 ? 0xa6ff8a : 0xd8ffcc);   // veneno: esverdeado
    else this.corpo.clearTint();
    // item na mão (machadinho): acompanha a mão da frente e gira no golpe
    if (this.arma) {
      this.arma.setVisible(!!o.arma);
      if (o.arma) {
        if (this.arma.texture.key !== o.arma) {   // o machadinho é segurado pelo cabo; os outros itens, pelo meio
          const cabo = o.arma === 'machadinho';
          this.arma.setTexture(o.arma).setOrigin(cabo ? .19 : .5, cabo ? .88 : .5).setScale(cabo ? 1 : .7);
        }
        const costas = dir === 'costas' || dir === 'diag_costas', lado = this.dir;
        this.arma.setFlipX(espelha).setPosition(lado*(dir === 'frente' || dir === 'costas' ? 9 : 6) + mx, -13 + my);
        this.arma.setAngle(o.arma !== 'machadinho' ? 0 : lado*(-10 + (o.golpe >= 0 ? Math.sin(o.golpe*Math.PI)*80 : 0)));
        if (costas) this.c.moveBelow(this.arma, this.corpo); else this.c.bringToTop(this.arma);
      }
    }
    this.c.setScale(1, o.agachado ? .85 : 1);
  }

  destruir(){ this.c.destroy(); }
}
