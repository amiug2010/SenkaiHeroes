import Phaser from 'phaser';
import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { NPCS } from '../dados/npcs.js';
import { ZONAS } from '../dados/monstros.js';
import { REGRA } from '../regras.js';
import { T, MW, MH } from '../mundo/constantes.js';
import { $ } from '../util.js';
import { Boneco } from '../entidades/Boneco.js';
import { sistemaTexturas } from '../sistemas/texturas.js';
import { sistemaMapa } from '../sistemas/mapa.js';
import { sistemaJogador } from '../sistemas/jogador.js';
import { sistemaSenkai } from '../sistemas/senkai.js';
import { sistemaCombate } from '../sistemas/combate.js';
import { sistemaInimigos } from '../sistemas/inimigos.js';
import { sistemaChefe } from '../sistemas/chefe.js';
import { sistemaTutorial } from '../sistemas/tutorial.js';
import { sistemaDialogo } from '../sistemas/dialogo.js';
import { sistemaHud } from '../ui/hud.js';

// Cena principal do jogo. Aqui fica só a ordem das coisas (criar e atualizar).
// Cada sistema (mapa, herói, Senkai, combate, monstros, chefe, diálogo, interface) mora no seu arquivo.
export class Jogo extends Phaser.Scene {
  constructor(){ super('Jogo'); }

  init(d){ this.heroiId = d && d.heroi; this.estado = this.heroiId ? 'jogando' : 'escolha'; }

  create(){
    this.criarTexturas();
    this.gerarMapa();
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MW*T, MH*T);
    this.teclas = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,K,Q,E,SPACE,ESC,R,SHIFT,ONE,TWO,THREE,FOUR,FIVE');
    this.input.mouse.disableContextMenu();
    this.arco = this.add.graphics().setDepth(90000);
    this.barras = this.add.graphics().setDepth(90001);
    this.particulas = this.add.particles(0, 0, 'faisca', { speed: { min: 60, max: 180 }, lifespan: 450, scale: { start: 1, end: 0 }, emitting: false }).setDepth(90002);
    ['escolha', 'fim', 'dialogo', 'hud', 'escuro', 'vinheta', 'chefe'].forEach(id => $(id).classList.remove('on'));
    $('faixa').style.display = 'none'; $('aviso').style.display = 'none';
    if (this.estado === 'escolha') { $('escolha').classList.add('on'); cam.centerOn(this.inicio.x + 300, this.inicio.y); return; }
    $('hud').classList.add('on');

    const h = this.h = HEROIS[this.heroiId], p0 = this.inicio;
    this.p = { x: this.inicio.x, y: this.inicio.y, r: 11, ang: 0, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false,
               st: REGRA.staminaMax, tSt: 0, dashT: 0, dashCd: 0, dvx: 0, dvy: 0, descanso: null, ultimoCombate: -99, acumulo: 0, recarga: 0, golpe: 0,
               revestido: false, carga: 0, energizado: false, invul: 0, kx: 0, ky: 0, eraCritico: false };
    this.corSenkai = COR_SENKAI[SENKAI_DE[this.heroiId]];
    this.boneco = new Boneco(this, this.heroiId, p0.x, p0.y, this.corSenkai);
    this.seta = this.add.image(0, 0, 'seta').setOrigin(.5).setAlpha(.7);
    cam.startFollow(this.boneco.c, true, .12, .12);
    this.inimigos = [];
    for (const zona in ZONAS) for (const tipo in ZONAS[zona]) for (let i = 0; i < ZONAS[zona][tipo]; i++) this.criarInimigo(tipo, zona);
    this.senkai = false; this.tutorial = 0; this.dash = false;
    this.criarChefe();
    this.npcs = NPCS.map(n => {
      const x = n.tx*T + 16, y = n.ty*T + 16;
      const o = { ...n, x, y, cx: x, cy: y, r: 12, alvo: null, tAlvo: Math.random()*2,
        b: new Boneco(this, n.id, x, y, 0xffffff), ang: Math.PI/2 };
      this.interativos.push({ tipo: 'npc', npc: o, raio: 58 });
      return o;
    });
    this.desabou = false; this.mouseAtivo = false; this.conversa = null;
    this.input.on('pointermove', () => { this.mouseAtivo = true; });
    this.input.on('pointerdown', ptr => {
      if (this.estado === 'dialogo') { this.avancarDialogo(); return; }
      if (this.estado !== 'jogando') return;
      this.mouseAtivo = true; this.mirar();
      if (this.p.descanso !== null) { this.p.descanso = null; this.texto(this.p.x, this.p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
      this.atacar();
    });
    $('hNome').textContent = h.nome; $('hPapel').textContent = h.papel;
    this.agora = this.time.now / 1000;
    this.atualizarHud();
  }

  // Ordem de cada quadro do jogo. Cada etapa fica no seu sistema (pasta src/sistemas).
  update(_, delta){
    if (this.lerAtalhos()) return;
    const dt = Math.min(delta, 50) / 1000;
    this.agora = this.time.now / 1000;
    this.atualizarNpcs(dt);
    if (this.estado === 'cena') { this.atualizarHud(); return; }
    this.atualizarJogador(dt);
    if (this.estado !== 'jogando') return;
    this.atualizarSenkai(dt);
    this.atualizarInimigos(dt);
    if (this.estado !== 'jogando') return;
    this.desenharJogador(dt);
    if (this.verificarTunel()) return;
    this.atualizarInteracao();
    this.atualizarHud();
  }

  // Teclas que valem em qualquer situação. Devolve true quando o quadro deve parar aqui.
  lerAtalhos(){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    if (this.estado === 'escolha') {
      ['ONE','TWO','THREE','FOUR','FIVE'].forEach((n, i) => { if (J(k[n])) this.scene.restart({ heroi: ORDEM[i] }); });
      this.cameras.main.scrollX += Math.sin(this.time.now/4000)*.3; return true;
    }
    if (J(k.ESC)) { this.scene.restart({}); return true; }
    if (this.estado === 'fim') { if (J(k.R)) this.scene.restart({ heroi: this.heroiId }); return true; }
    if (this.estado === 'dialogo') { if (J(k.E) || J(k.SPACE) || J(k.J)) this.avancarDialogo(); return true; }
    if (this.estado === 'jogando' && J(k.R) && this.p.descanso === null) {
      this.p.descanso = 0; this.texto(this.p.x, this.p.y - 56, 'Descansando...', '#ffd34d');
    }
    return false;
  }
}

Object.assign(Jogo.prototype,
  sistemaTexturas, sistemaMapa, sistemaJogador, sistemaSenkai, sistemaCombate, sistemaInimigos, sistemaChefe, sistemaTutorial, sistemaDialogo, sistemaHud);
