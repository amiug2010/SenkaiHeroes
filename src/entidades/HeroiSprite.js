import Phaser from 'phaser';
import { VISUAL } from '../dados/herois.js';
import { hd, reduzirTexturaHD } from '../util.js';
import ARTE from '../dados/arteHD.json';

// Folhas de sprites dos personagens (public/assets/personagens):
// 5 linhas de direção, todas olhando para a direita; 6 colunas (2 parado + 4 andando).
export const DIRECOES = ['frente', 'diag_frente', 'lado', 'diag_costas', 'costas'];
const COLUNAS = 6, QUADRO_L = hd(32), QUADRO_A = hd(48);   // (na imagem; no mundo, 32x48: veja ARTE_HD em src/util.js)
// Arte nova (estilo anime, feita a partir das fichas da IA: ferramentas/arte/herois_hd.py): os heróis e os NPCs de
// src/dados/arteHD.json. Quadros de 160x240 (no mundo continuam 32x48: escala 5) e 8 colunas (4 parado respirando +
// 4 andando). As mãos já estão desenhadas no corpo; a folha _maos é uma cópia delas, só para o brilho do Senkai.
export const HEROIS_HD = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'];
// quem tem arte nova e quem tem retrato grande: lista gerada por ferramentas/arte/herois_hd.py
export const NPCS_HD = ARTE.npcs;
export const ARTE_HD = [...HEROIS_HD, ...NPCS_HD];
const RETRATOS_HD = ARTE.retratos;   // public/assets/retratos/<id>.png
const COLUNAS_HD = 8, QUADRO_HD = [160, 240];
const ehHD = id => ARTE_HD.includes(id);
// Os NPCs têm a folha pela metade (quadros de 80x120: ferramentas/arte/herois_hd.py, reduzir_metade), para gastar
// 4x menos memória de vídeo; os heróis ficam inteiros. No mundo, todos medem 32x48.
export const METADE_HD = id => ehHD(id) && !HEROIS_HD.includes(id);
const quadroHD = id => METADE_HD(id) ? [QUADRO_HD[0]/2, QUADRO_HD[1]/2] : QUADRO_HD;
const escalaHD = id => quadroHD(id)[0]/32;   // quantos pixels da imagem por pixel do mundo (5 nos heróis, 2,5 nos NPCs)

// Os 8 setores de direção (a partir da direita, no sentido horário) → linha da folha e se espelha.
const SETORES = [
  ['lado', false], ['diag_frente', false], ['frente', false], ['diag_frente', true],
  ['lado', true], ['diag_costas', true], ['costas', false], ['diag_costas', false]
];

// Armaduras vestidas: folhas com o mesmo molde do herói (ferramentas/arte/armaduras.py), uma por peça e por herói.
// As luvas e as manoplas só mudam a cor das mãos.
export const HEROIS_ARMADURA = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'];
export const PECAS_ARMADURA = ['gibaoCouro', 'cotaMalha', 'peitoralCogumelo', 'elmoCouro', 'elmoFerro', 'botasCouro'];
const COR_LUVA = { luvasCouro: 0xd59a62, manoplasFerro: 0xd8dee8 };
const chaveArmadura = (peca, id) => `arm_${peca}_${id}`;
const ELMOS = ['elmoCouro', 'elmoFerro'];
const chaveSemCabelo = (elmo, id) => `arm_semCabelo_${elmo}_${id}`;   // o herói sem o cabelo que ficaria para fora do capacete
const chavesArmadura = id => [...PECAS_ARMADURA.map(p => chaveArmadura(p, id)), ...ELMOS.map(e => chaveSemCabelo(e, id))];

export function carregarHerois(cena, ids){
  for (const id of ids) {
    const [fw, fh] = ehHD(id) ? quadroHD(id) : [QUADRO_L, QUADRO_A];
    cena.load.spritesheet(id, `assets/personagens/${id}.png`, { frameWidth: fw, frameHeight: fh });
    cena.load.spritesheet(id + '_maos', `assets/personagens/${id}_maos.png`, { frameWidth: fw, frameHeight: fh });
    if (RETRATOS_HD.includes(id)) cena.load.image('retrato_' + id, `assets/retratos/${id}.png`);   // retrato grande da caixa de diálogo (também de quem não tem a arte nova, como o cientista)
    if (ehHD(id)) continue;
    if (HEROIS_ARMADURA.includes(id)) for (const k of chavesArmadura(id))
      cena.load.spritesheet(k, `assets/personagens/${k}.png`, { frameWidth: QUADRO_L, frameHeight: QUADRO_A });
  }
}

// O Yone com o chifre (2ª temporada): folhas inteiras desenhadas com o chifre. Ele não é simétrico: a primeira folha
// é para quando o boneco olha para a direita; a segunda, para quando o jogo espelha o boneco (olhando para a esquerda).
const YONE_CHIFRE = ['yoneChifre', 'yoneChifreB'];
// carrega o chifre do Yone (2ª temporada) no molde da arte nova, e o homem ferido do laboratório caído (3 quadros)
export function carregarChifre(cena){
  cena.load.spritesheet('chifreYone', 'assets/personagens/chifreYone.png', { frameWidth: QUADRO_HD[0], frameHeight: QUADRO_HD[1] });
  for (const k of YONE_CHIFRE) for (const s of [k, k + '_maos']) cena.load.spritesheet(s, `assets/personagens/${s}.png`, { frameWidth: QUADRO_HD[0], frameHeight: QUADRO_HD[1] });
  cena.load.spritesheet('cientistaDeitado', 'assets/personagens/cientistaDeitado.png', { frameWidth: 320, frameHeight: 157 });
}

export function criarAnimacoesHerois(cena, ids){
  // arte HD: as texturas "encolhem" 5x (um quadro de 160x240 ocupa 32x48 no mundo) e são suavizadas ao reduzir
  for (const id of ids) if (ehHD(id)) for (const k of [id, id + '_maos', ...(id === 'yone' ? ['chifreYone', ...YONE_CHIFRE, ...YONE_CHIFRE.map(c => c + '_maos')] : []), ...(id === 'xeno' ? ['cientistaDeitado'] : [])]) {
    const t = cena.textures.exists(k) && cena.textures.get(k);
    if (t) { reduzirTexturaHD(t, k === 'cientistaDeitado' || k === 'chifreYone' || k.startsWith('yoneChifre') ? 5 : escalaHD(id)); t.setFilter(Phaser.Textures.FilterMode.LINEAR); }
  }
  for (const id of ids) {
    const hdArte = ehHD(id), cols = hdArte ? COLUNAS_HD : COLUNAS, nParado = hdArte ? 4 : 2;
    if (!hdArte && HEROIS_ARMADURA.includes(id)) for (const k of chavesArmadura(id)) if (cena.textures.exists(k)) cena.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (const chave of [id, id + '_maos']) {
    if (!hdArte) cena.textures.get(chave).setFilter(Phaser.Textures.FilterMode.NEAREST); // pixel art nítida
    DIRECOES.forEach((dir, linha) => {
      const base = linha*cols;
      if (!cena.anims.exists(`${chave}_parado_${dir}`))
        cena.anims.create({ key: `${chave}_parado_${dir}`, frames: cena.anims.generateFrameNumbers(chave, { start: base, end: base + nParado - 1 }), frameRate: hdArte ? 3 : 2, repeat: -1 });
      if (!cena.anims.exists(`${chave}_andando_${dir}`))
        cena.anims.create({ key: `${chave}_andando_${dir}`, frames: cena.anims.generateFrameNumbers(chave, { start: base + nParado, end: base + nParado + 3 }), frameRate: 9, repeat: -1 });
    });
    }
  }
}

// Herói desenhado com os sprites oficiais (corpo + mãos pintadas por código).
// (propriedades c, esc, dir e o método atualizar), então o resto do jogo não precisa mudar.
export class HeroiSprite {
  constructor(cena, id, x, y, corSenkai){
    this.id = id; this.cor = corSenkai; this.esc = VISUAL[id].escala || 1;   // escala: boneco maior que os outros (Robson)
    this.dir = 1; this.t = 0;
    this.pele = VISUAL[id].mao ?? VISUAL[id].pele;   // Robson usa manoplas de aço
    this.sombra = cena.add.image(0, 0, 'sombra').setScale(VISUAL[id].largo ? 1.1 : .95);
    this.corpo = cena.add.sprite(0, 2, id).setOrigin(.5, 1);
    this.brilho = cena.add.sprite(0, 2, id + '_maos').setOrigin(.5, 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.maos = cena.add.sprite(0, 2, id + '_maos').setOrigin(.5, 1);
    this.arma = cena.textures.exists('machadinho') ? cena.add.image(0, 0, 'machadinho').setOrigin(.19, .88).setVisible(false) : null;
    this.arma2 = this.arma ? cena.add.image(0, 0, 'machadinho').setOrigin(.19, .88).setVisible(false) : null;   // segunda espada do Kaiser
    this.aura = cena.add.sprite(0, 2, id).setOrigin(.5, 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);  // berserk do Yone
    // armaduras vestidas (por cima do corpo, por baixo das mãos): pés, corpo e cabeça; vestir() escolhe as peças
    this.hd = ehHD(id);   // arte nova: mãos já desenhadas no corpo, sem peças de armadura por cima (ainda)
    this.temArmadura = !this.hd && HEROIS_ARMADURA.includes(id) && cena.textures.exists(chaveArmadura('gibaoCouro', id));
    this.armPes = cena.add.sprite(0, 2, id).setOrigin(.5, 1).setVisible(false);
    this.armCorpo = cena.add.sprite(0, 2, id).setOrigin(.5, 1).setVisible(false);
    this.armCabeca = cena.add.sprite(0, 2, id).setOrigin(.5, 1).setVisible(false);
    this.pecas = { pes: this.armPes, corpo: this.armCorpo, cabeca: this.armCabeca };
    // o chifre do Yone (2ª temporada, depois do acordo com o Litch): uma peça por cima de tudo, no mesmo quadro do corpo
    this.chifre = cena.add.sprite(0, 2, cena.textures.exists('chifreYone') ? 'chifreYone' : id).setOrigin(.5, 1).setVisible(false);
    if (id === 'yone' && cena.t2 && cena.t2.chifre) this.porChifre(true);
    this.vestidoChave = ''; this.corLuva = null; this.texCorpo = id;   // texCorpo: com capacete, a folha do herói sem o cabelo de fora
    // as peças acompanham cada quadro da animação, também nas cenas (quando atualizar() não é chamado todo quadro)
    this.corpo.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.sincronizarPecas());
    this.corpo.on(Phaser.Animations.Events.ANIMATION_START, () => this.sincronizarPecas());
    this.corpo.on(Phaser.Animations.Events.ANIMATION_RESTART, () => this.sincronizarPecas());
    this.armaBrilho = this.arma ? cena.add.image(0, 0, 'machadinho').setOrigin(.19, .88).setBlendMode(Phaser.BlendModes.ADD).setVisible(false) : null;   // corte rápido do Lucas
    this.c = cena.add.container(x, y, [this.sombra, this.corpo, this.armPes, this.armCorpo, this.armCabeca, this.chifre, this.aura, this.brilho, this.maos, ...(this.arma ? [this.arma2, this.arma, this.armaBrilho] : [])]);
    this.anim = '';
    // a sombra acompanha o corpo quando o herói está deitado ou caído (o container girado)
    this.escSombra = this.sombra.scaleX;
    cena.events.on('postupdate', this.ajustarSombra, this);
    this.c.once('destroy', () => cena.events.off('postupdate', this.ajustarSombra, this));
  }

  // Em pé: sombra embaixo dos pés. Deitado: sombra deitada no chão, embaixo do corpo inteiro e um pouco mais comprida.
  ajustarSombra(){
    const th = this.c.rotation, sn = Math.sin(th), cs = Math.cos(th);
    if (Math.abs(sn) < .03 && cs > 0) { if (this.sombra.rotation || this.sombra.x || this.sombra.y) this.sombra.setPosition(0, 0).setRotation(0).setScale(this.escSombra); return; }
    const H = 34;   // altura do corpo desenhado (o quadro tem 48 px, com folga em cima)
    const wx = H/2*sn, wy = Math.abs(sn)*5;   // centro do corpo no chão, um pouco abaixo
    this.sombra.setPosition(wx*cs + wy*sn, -wx*sn + wy*cs).setRotation(-th).setScale(this.escSombra*(1 + Math.abs(sn)*.9), this.escSombra*(1 + Math.abs(sn)*.25));
  }

  // Peças vestidas: v = { cabeca, corpo, maos, pes } com os ids das armaduras (src/sistemas/equipamentos.js).
  vestir(v){
    const chave = v ? `${v.cabeca || ''}|${v.corpo || ''}|${v.maos || ''}|${v.pes || ''}` : '';
    if (chave === this.vestidoChave) return;
    this.vestidoChave = chave;
    for (const [parte, s] of Object.entries(this.pecas)) {
      const peca = v && v[parte], k = peca && this.temArmadura ? chaveArmadura(peca, this.id) : null;
      if (k && s.scene && s.scene.textures.exists(k)) { s.setTexture(k, this.corpo.frame.name).setVisible(true); s.ligada = true; }
      else { s.setVisible(false); s.ligada = false; }
    }
    this.corLuva = (v && COR_LUVA[v.maos]) || null;
    const semCabelo = v && v.cabeca && this.temArmadura ? chaveSemCabelo(v.cabeca, this.id) : null;
    this.texCorpo = semCabelo && this.corpo.scene && this.corpo.scene.textures.exists(semCabelo) ? semCabelo : this.id;
    this.sincronizarPecas();
  }

  porChifre(sim){
    const cena = this.corpo.scene;
    if (cena && this.id === 'yone' && YONE_CHIFRE.every(k => cena.textures.exists(k))) {   // folhas próprias do Yone com chifre
      this.chifreCorpo = !!sim; this.chifre.ligada = false; this.chifre.setVisible(false);
      if (!sim) { this.corpo.setTexture(this.texCorpo, this.corpo.frame.name); this.maos.setTexture(this.id + '_maos', this.maos.frame.name); this.brilho.setTexture(this.id + '_maos', this.brilho.frame.name); }
      this.sincronizarPecas(); return;
    }
    const ok = sim && this.chifre.scene && this.chifre.scene.textures.exists('chifreYone');
    this.chifre.ligada = !!ok; this.chifre.setVisible(!!ok); if (ok) this.sincronizarPecas();
  }

  // Mesmo quadro (e espelho e inclinação) do corpo em todas as peças; com capacete, o corpo usa a folha sem o cabelo de fora.
  sincronizarPecas(){
    const f = this.corpo.frame && this.corpo.frame.name;
    if (f === undefined || f === null || !this.corpo.scene) return;
    const tex = this.chifreCorpo ? YONE_CHIFRE[this.corpo.flipX ? 1 : 0] : this.texCorpo;   // (Yone com chifre: a folha do lado certo)
    if (this.corpo.texture.key !== tex) this.corpo.setTexture(tex, f);
    if (this.chifreCorpo) for (const s of [this.maos, this.brilho]) { const fm = s.frame && s.frame.name; if (fm !== undefined && s.texture.key !== tex + '_maos') s.setTexture(tex + '_maos', fm); }
    for (const s of [...Object.values(this.pecas), this.chifre]) {
      if (!s.ligada) continue;
      s.setFrame(f).setFlipX(this.corpo.flipX).setAngle(this.corpo.angle);
    }
  }

  // o = { anda, vel, ang, golpe (0..1 ou -1), agachado, carregando, energizado (mãos brilhando), arma (item na mão),
  //       armaBrilho (arma na cor do Senkai), aura (corpo inteiro brilhando) }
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
    for (const s of [this.corpo, this.maos, this.brilho, this.aura]) s.setFlipX(espelha);
    this.aura.setVisible(!!o.aura);
    if (o.aura) { this.aura.setFrame(this.corpo.frame.name).setTint(this.cor).setAlpha(.75 + Math.sin(this.t*10)*.25).setScale(1.12, 1.06); }

    // golpe: as mãos avançam na direção da mira e o corpo inclina de leve
    let mx = 0, my = 0;
    if (o.golpe >= 0) { const ext = Math.sin(o.golpe*Math.PI)*5; mx = Math.cos(o.ang)*ext; my = Math.sin(o.ang)*ext*.6; }
    if (o.carregando) { mx += (Math.random() - .5)*1.5; my += (Math.random() - .5)*1.5; }
    if (this.hd) { mx = my = 0; }   // arte HD: as mãos fazem parte do desenho (a camada _maos só brilha por cima delas)
    this.maos.setPosition(mx, 2 + my); this.brilho.setPosition(mx, 2 + my);
    this.corpo.setAngle(o.golpe >= 0 ? Math.sin(o.golpe*Math.PI)*4*Math.sign(Math.cos(o.ang) || 1) : 0);
    this.sincronizarPecas();

    // cor das mãos: pele normalmente; cor do Senkai quando concentrado
    if (this.hd) { this.maos.setAngle(this.corpo.angle).setVisible(!!o.energizado); this.brilho.setAngle(this.corpo.angle); }
    if (o.energizado) {
      this.maos.setTint(this.cor);
      this.brilho.setVisible(true).setTint(this.cor).setAlpha(.6 + Math.sin(this.t*9)*.3).setScale(1.06);
    } else {
      this.maos.setTint(this.corLuva ?? this.pele);   // luvas e manoplas: as mãos na cor delas
      this.brilho.setVisible(!!o.carregando).setTint(this.cor).setAlpha(Math.random()*.6).setScale(1.03);
    }
    // cura: o corpo pulsa em verde
    if (o.curando) this.corpo.setTint(Math.sin(this.t*14) > 0 ? 0xc8ffc8 : 0xffffff);
    else if (o.envenenado) this.corpo.setTint(Math.sin(this.t*6) > 0 ? 0xa6ff8a : 0xd8ffcc);   // veneno: esverdeado
    else if (o.aura) this.corpo.setTint(Math.sin(this.t*10) > 0 ? this.cor : 0xffc8c8);   // berserk: o corpo pisca na cor do Senkai
    else this.corpo.clearTint();
    for (const s of Object.values(this.pecas)) if (s.ligada) { if (this.corpo.isTinted) s.setTint(this.corpo.tintTopLeft); else s.clearTint(); }
    // item na mão: as armas são seguradas pelo cabo (e giram no golpe); os outros itens, pelo meio
    if (this.arma) {
      const it = o.arma, duas = !!(it && it.duas);
      this.arma.setVisible(!!it); this.arma2.setVisible(duas); if (!it) this.armaBrilho.setVisible(false);
      if (it) {
        const tex = it.mao || it.id, cabo = !!it.arma && !it.bola;
        for (const a of duas ? [this.arma, this.arma2] : [this.arma])
          if (a.texture.key !== tex) a.setTexture(tex).setOrigin(cabo ? .19 : .5, cabo ? .88 : .5).setScale(cabo ? 1 : .7);
        const costas = dir === 'costas' || dir === 'diag_costas', lado = this.dir;
        const giro = cabo ? lado*(-10 + (o.golpe >= 0 ? Math.sin(o.golpe*Math.PI)*80 : 0)) : 0;
        this.arma.setFlipX(espelha).setPosition(lado*(dir === 'frente' || dir === 'costas' ? 9 : 6) + mx, -13 + my).setAngle(giro);
        // segunda espada (Kaiser): de frente fica na outra mão; de lado, um pouco atrás da primeira, abrindo em leque
        const frontal = dir === 'frente' || dir === 'costas';
        if (duas) this.arma2.setFlipX(frontal ? !espelha : espelha).setPosition(frontal ? -lado*9 - mx*.5 : lado*3 + mx, -11 + my).setAngle(frontal ? -giro : giro + lado*35);
        if (costas) { this.c.moveBelow(this.arma, this.corpo); this.c.moveBelow(this.arma2, this.corpo); }
        else { this.c.bringToTop(this.arma2); this.c.bringToTop(this.arma); }
        // corte rápido: a arma brilha na cor do Senkai
        this.armaBrilho.setVisible(!!o.armaBrilho);
        if (o.armaBrilho) {
          this.armaBrilho.setTexture(this.arma.texture.key).setOrigin(this.arma.originX, this.arma.originY).setFlipX(this.arma.flipX)
            .setPosition(this.arma.x, this.arma.y).setAngle(this.arma.angle).setScale(this.arma.scaleX*1.15).setTint(this.cor).setAlpha(.6 + Math.sin(this.t*14)*.35);
          this.c.bringToTop(this.armaBrilho);
          this.arma.setTint(Math.sin(this.t*12) > 0 ? this.cor : 0xffffff);
        } else this.arma.clearTint();
        this.arma2.clearTint();
      }
    }
    this.c.setScale(this.esc, this.esc*(o.agachado ? .85 : 1));   // esc: tamanho do boneco (o Cogumelo Raivoso gigante usa 3,2)
  }

  destruir(){ this.c.destroy(); }
}
