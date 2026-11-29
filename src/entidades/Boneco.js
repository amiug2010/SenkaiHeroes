import Phaser from 'phaser';
import { VISUAL } from '../dados/herois.js';

export class Boneco {
  constructor(cena, id, x, y, corSenkai){
    const v = VISUAL[id]; this.id = id; this.cor = corSenkai; this.esc = v.esc || 1; this.t = Math.random()*9; this.fase = 0; this.dir = 1;
    const add = (dx, dy, k) => cena.add.image(dx, dy, k);
    this.sombra = add(0, 0, 'sombra').setScale(v.largo ? 1.15 : 1);
    this.arco = v.arco ? add(-9, -24, 'arco').setAngle(-20) : null;
    this.maoT = add(-11, -19, id + '_luva');
    this.pernaE = add(-5, -12, id + '_perna').setOrigin(.5, 0); this.pernaD = add(5, -12, id + '_perna').setOrigin(.5, 0);
    this.corpo = add(0, -21, id + '_corpo');
    this.cabeca = add(0, -38, id + '_cabeca');
    this.maoF = add(11, -19, id + '_luva');
    this.brilhoT = add(0, 0, 'brilhoMao').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.brilhoF = add(0, 0, 'brilhoMao').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    const partes = [this.sombra, this.arco, this.maoT, this.brilhoT, this.pernaE, this.pernaD, this.corpo, this.cabeca, this.maoF, this.brilhoF].filter(Boolean);
    this.c = cena.add.container(x, y, partes).setScale(this.esc);
  }
  // o = { anda, vel, ang, golpe (0..1 ou -1), agachado, carregando, energizado, falando }
  atualizar(dt, o){
    this.t += dt;
    if (o.anda) this.fase += dt*Math.max(6, o.vel/14); else this.fase *= .8;
    const s = Math.sin(this.fase), cx = Math.cos(o.ang), sy = Math.sin(o.ang);
    if (cx < -.15) this.dir = -1; else if (cx > .15) this.dir = 1;
    const costas = sy < -.6;
    this.cabeca.setTexture(this.id + (costas ? '_costas' : '_cabeca'));
    const passo = o.anda ? 1 : 0;
    this.pernaE.setPosition(-5 + s*1.6*passo, -12 - Math.max(0, s)*3*passo);
    this.pernaD.setPosition(5 - s*1.6*passo, -12 - Math.max(0, -s)*3*passo);
    const bob = o.anda ? -Math.abs(s)*2.2 : Math.sin(this.t*2.4)*.7;
    this.corpo.y = -21 + bob;
    this.cabeca.y = -38 + bob*1.2 + (o.falando ? Math.sin(this.t*16)*1 : 0);
    this.cabeca.setAngle(o.anda ? s*3 : Math.sin(this.t*1.3)*2);
    let fx = 11, fy = -19 + bob - s*3*passo, tx = -11, ty = -19 + bob + s*3*passo;
    if (o.carregando) { const tr = () => (Math.random() - .5)*2; fx = 9 + tr(); fy = -17 + tr(); tx = 4 + tr(); ty = -16 + tr(); }
    if (o.golpe >= 0) {
      const aL = this.dir > 0 ? o.ang : Math.PI - o.ang, ext = Math.sin(o.golpe*Math.PI)*17;
      fx = 11 + Math.cos(aL)*ext; fy = -19 + Math.sin(aL)*ext; this.corpo.setAngle(Math.sin(o.golpe*Math.PI)*6);
    } else this.corpo.setAngle(0);
    this.maoF.setPosition(fx, fy); this.maoT.setPosition(tx, ty);
    const brilha = o.energizado || o.carregando;
    for (const [m, b] of [[this.maoF, this.brilhoF], [this.maoT, this.brilhoT]]) {
      if (o.energizado) m.setTexture(this.id + '_mao').setTint(this.cor); else m.setTexture(this.id + '_luva').clearTint();
      b.setVisible(brilha).setPosition(m.x, m.y).setTint(this.cor)
       .setAlpha(o.energizado ? .75 + Math.sin(this.t*9)*.25 : Math.random()*.6).setScale(o.energizado ? .9 + Math.sin(this.t*9)*.15 : .6);
    }
    this.c.setScale(this.esc*this.dir, this.esc*(o.agachado ? .8 : 1));
  }
  destruir(){ this.c.destroy(); }
}
