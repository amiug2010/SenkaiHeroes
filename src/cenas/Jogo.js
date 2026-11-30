import Phaser from 'phaser';
import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { NPCS, NPCS_FESTIVAL } from '../dados/npcs.js';
import { sistemaVilaMapa } from '../sistemas/vilaMapa.js';
import { sistemaFestival } from '../sistemas/festival.js';
import { ZONAS } from '../dados/monstros.js';
import { REGRA } from '../regras.js';
import { T } from '../mundo/constantes.js';
import { $ } from '../util.js';
import { HeroiSprite, carregarHerois, criarAnimacoesHerois } from '../entidades/HeroiSprite.js';
import { sistemaTexturas } from '../sistemas/texturas.js';
import { sistemaMapa } from '../sistemas/mapa.js';
import { sistemaJogador } from '../sistemas/jogador.js';
import { sistemaSenkai } from '../sistemas/senkai.js';
import { sistemaCombate } from '../sistemas/combate.js';
import { sistemaInimigos } from '../sistemas/inimigos.js';
import { sistemaChefe } from '../sistemas/chefe.js';
import { sistemaTutorial } from '../sistemas/tutorial.js';
import { sistemaDialogo } from '../sistemas/dialogo.js';
import { sistemaMissoes } from '../sistemas/missoes.js';
import { sistemaPausa } from '../sistemas/pausa.js';
import { sistemaMacacos } from '../sistemas/macacos.js';
import { sistemaCenas } from '../sistemas/cenas.js';
import { sistemaSkinwalker } from '../sistemas/skinwalker.js';
import { sistemaProgresso } from '../sistemas/progresso.js';
import { sistemaSave, lerSave, ultimoSave, CHECKPOINTS } from '../sistemas/save.js';
import { atualizarCartasSave } from '../ui/cartas.js';
import { sistemaHud } from '../ui/hud.js';
import { sistemaEquipamentos } from '../sistemas/equipamentos.js';
import { sistemaTecnicas } from '../sistemas/tecnicas.js';
import { sistemaMinigames } from '../sistemas/minigames.js';
import { sistemaPortais } from '../sistemas/portais.js';
import { sistemaDev } from '../sistemas/dev.js';
import { tocarMusica } from '../audio/musica.js';
import { sistemaToque, celularLigado } from '../ui/toque.js';
import { sistemaLojas } from '../sistemas/lojas.js';
import { sistemaVila } from '../sistemas/vila.js';
import { sistemaConquistas } from '../sistemas/conquistas.js';
import { sistemaMundo } from '../sistemas/mundo.js';
import { sistemaDiario } from '../sistemas/diario.js';
import { sistemaSuperball } from '../sistemas/superball.js';
import { ITENS } from '../sistemas/missoes.js';
import { ARMADURAS, MOCHILAS } from '../sistemas/equipamentos.js';

// todos os bonecos (heróis, moradores, festival e lutadores de boxe)
const OBJ_VILA = ['casaA', 'casaB', 'casaC', 'estalagem', 'barraca_armas', 'barraca_armaduras', 'barraca_mascate', 'barraca_quitanda', 'lampiao', 'canteiro', 'cerca', 'caixote', 'praca', 'bandeirolas', 'mesaBebidas', 'alvoTiro', 'marteloForca', 'placaFestival'];
const PERSONAGENS = [...ORDEM, ...NPCS.map(n => n.id), ...NPCS_FESTIVAL.map(n => n.id), 'boxeador1', 'boxeador2', 'boxeador3', 'encapuzado', 'cientista'];

// Cena principal do jogo. Aqui fica só a ordem das coisas (criar e atualizar).
// Cada sistema (mapa, herói, Senkai, combate, monstros, chefe, diálogo, interface) mora no seu arquivo.
// Mostra (ou esconde) o botão "Continuar" da tela de escolha, conforme existir um save.
// ícones de todos os itens, armaduras e mochilas (as armas também aparecem na mão do herói)
const ARTE_EQUIP = [...new Set(['espadaKaiser', ...[...Object.values(ITENS), ...Object.values(ARMADURAS), ...Object.values(MOCHILAS)].filter(i => i.icone).map(i => i.id)])];

// Escolher um herói: continua o save dele, se houver; senão, começa um jogo novo.
export function escolherHeroi(cena, id, novo){
  const s = !novo && lerSave(id);
  cena.scene.restart(s ? { heroi: id, carregar: true, partida: s.partida } : { heroi: id });
}

export function mostrarContinuarSave(){
  const s = ultimoSave(), b = $('bContinuarSave');
  if (!s) { b.style.display = 'none'; return; }
  b.style.display = ''; b.textContent = `Continuar (${HEROIS[s.heroi].nome}, nível ${s.nivel})`; b.title = CHECKPOINTS[s.checkpoint].nome;
}

export class Jogo extends Phaser.Scene {
  constructor(){ super('Jogo'); }

  // d.heroi: herói escolhido; d.carregar: continuar do save; d.partida: identifica a partida (para o "tentar de novo")
  init(d){
    this.heroiId = d && d.heroi; this.estado = this.heroiId ? 'jogando' : 'escolha'; this.pausado = false; this.equipDireto = false; this.lojaAberta = null; this.diarioAberto = false;
    this.dadosSave = d && d.carregar ? lerSave(d.heroi) : null;
    this.idPartida = (d && d.partida) || Date.now().toString(36);
    this.telaInicial = (d && d.tela) || 'lobby';
    this.dev = d && d.dev; this.modoDev = false; this.devInvencivel = false; this.voltandoLobby = false;   // opções de desenvolvedor (src/sistemas/dev.js)   // sem herói: lobby (tela inicial) ou direto a escolha de herói
  }

  // Carrega os arquivos de arte (public/assets) antes da cena começar.
  preload(){
    carregarHerois(this, PERSONAGENS);
    this.load.spritesheet('chao', 'assets/mapas/chao.png', { frameWidth: 32, frameHeight: 32 });
    for (const k of ['arvore', 'pedra', 'casa', 'poco', 'lenha', 'chama', 'espantalho', 'pico', 'barreira', 'arvoreRoxa', 'laboratorio', 'muroLab', 'portal',
                     'livroAberto', 'bocaSW', 'barril', 'mesaLab', 'tanque', 'pilar', ...OBJ_VILA])
      this.load.image(k, `assets/objetos/${k}.png`);
    this.load.spritesheet('bau', 'assets/objetos/bau.png', { frameWidth: 32, frameHeight: 30 });
    for (const k of ['lobo', 'loboAlfa', 'golem', 'rato', 'aranha']) this.load.image(k, `assets/monstros/${k}.png`);
    for (const k of ['moeda', ...ARTE_EQUIP]) this.load.image(k, `assets/itens/${k}.png`);
    this.load.spritesheet('macaco', 'assets/monstros/macaco.png', { frameWidth: 28, frameHeight: 28 });
    this.load.image('banana', 'assets/monstros/banana.png');
    this.load.spritesheet('loboGigante', 'assets/monstros/loboGigante.png', { frameWidth: 72, frameHeight: 88 });
    this.load.spritesheet('loboGiganteFuria', 'assets/monstros/loboGiganteFuria.png', { frameWidth: 72, frameHeight: 88 });
    this.load.spritesheet('quimera', 'assets/monstros/quimera.png', { frameWidth: 72, frameHeight: 88 });
    this.load.image('marreta', 'assets/objetos/marreta.png');
    this.load.spritesheet('cobra', 'assets/monstros/cobra.png', { frameWidth: 44, frameHeight: 22 });
  }

  create(){
    criarAnimacoesHerois(this, PERSONAGENS);
    this.cenaToken = (this.cenaToken || 0) + 1;   // invalida cutscenes de uma partida anterior
    this.cenaAvancar = null; this.cenaEscolher = null; this.guia = null; this.portal = null; this.temPata = false;
    this.filaCenas = Promise.resolve(); this.descansandoFogo = false; this._hudCache = {}; this._atalhos = null; this._grade = null;
    for (const k of ['chao', 'arvore', 'pedra', 'casa', 'poco', 'lenha', 'chama', 'espantalho', 'pico', 'barreira', 'lobo', 'loboAlfa', 'golem', 'loboGigante', 'loboGiganteFuria', 'cobra', 'machadinho', 'cookie', 'macaco', 'banana', 'arvoreRoxa', 'laboratorio', 'muroLab', 'portal', 'rato', 'aranha', 'pata', 'livroAberto', 'bocaSW', 'barril', 'mesaLab', 'tanque', 'bau', 'grimorio', 'grimorioAceso', 'quimera', 'marreta', 'moeda', 'pilar', ...ARTE_EQUIP, ...OBJ_VILA, ...PERSONAGENS])
      if (this.textures.exists(k)) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);  // pixel art nítida
    if (!this.anims.exists('chefe_parado')) {
      this.anims.create({ key: 'chefe_parado', frames: this.anims.generateFrameNumbers('loboGigante', { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
      this.anims.create({ key: 'chefe_andando', frames: this.anims.generateFrameNumbers('loboGigante', { start: 2, end: 5 }), frameRate: 8, repeat: -1 });
      this.anims.create({ key: 'chefeF_parado', frames: this.anims.generateFrameNumbers('loboGiganteFuria', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
      this.anims.create({ key: 'chefeF_andando', frames: this.anims.generateFrameNumbers('loboGiganteFuria', { start: 2, end: 5 }), frameRate: 10, repeat: -1 });
      this.anims.create({ key: 'quimera_parado', frames: this.anims.generateFrameNumbers('quimera', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
      this.anims.create({ key: 'quimera_andando', frames: this.anims.generateFrameNumbers('quimera', { start: 2, end: 5 }), frameRate: 10, repeat: -1 });
      this.anims.create({ key: 'cobra_rasteja', frames: this.anims.generateFrameNumbers('cobra', { start: 0, end: 1 }), frameRate: 5, repeat: -1 });
    }
    this.criarTexturas();
    this.gerarMapa();
    const cam = this.cameras.main;
    // Em telas pequenas (celular), a câmera se afasta para mostrar mais do mapa ao redor do herói.
    // (a câmera também acompanha o tamanho da tela: o Phaser cria a câmera com o tamanho inicial da página)
    this.ajustarZoom = () => { cam.setSize(this.scale.width, this.scale.height); this.zoomBase = Math.max(.55, Math.min(1, this.scale.height/600)); if (!this.descansandoFogo) cam.setZoom(this.zoomBase); };
    this.ajustarZoom(); this.scale.off('resize', this._aoRedimensionar); this._aoRedimensionar = () => this.ajustarZoom(); this.scale.on('resize', this._aoRedimensionar);
    this.area = 'mundo'; this.ajustarCamera();
    this.teclas = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,Q,E,F,SPACE,R,Z,X,C,M,SHIFT,ONE,TWO,THREE,FOUR,FIVE');
    this.input.mouse.disableContextMenu();
    this.arco = this.add.graphics().setDepth(90000);
    this.barras = this.add.graphics().setDepth(90001);
    this.particulas = this.add.particles(0, 0, 'faisca', { speed: { min: 60, max: 180 }, lifespan: 450, scale: { start: 1, end: 0 }, emitting: false }).setDepth(90002);
    ['toque', 'atalhos', 'lobby', 'escolha', 'fim', 'equipamentos', 'minigame', 'dialogo', 'hud', 'escuro', 'vinheta', 'chefe', 'itens', 'estado', 'pausa', 'atributos', 'loja', 'diario', 'minimapa', 'noite'].forEach(id => $(id).classList.remove('on'));
    $('faixa').style.display = 'none'; $('aviso').style.display = 'none'; $('chefe').classList.remove('furia');
    if (this.estado === 'escolha') { mostrarContinuarSave(); this.mostrarTela(this.telaInicial); cam.centerOn(this.inicio.x + 300, this.inicio.y); return; }
    $('hud').classList.add('on'); $('estado').classList.add('on'); $('atalhos').classList.add('on');
    this.modoCelular = celularLigado(); $('palco').classList.toggle('celular', this.modoCelular); $('toque').classList.add('on');

    // cópia dos dados do herói: o que mudar na partida (ex.: Senkai máximo) não altera os dados originais
    const h = this.h = { ...HEROIS[this.heroiId] }, p0 = this.inicio;
    this.p = { x: this.inicio.x, y: this.inicio.y, r: 11, ang: 0, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false,
               st: REGRA.staminaMax, tSt: 0, dashT: 0, dashCd: 0, dvx: 0, dvy: 0, descanso: null, ultimoCombate: -99, ultimoDano: -99, acumulo: 0, recarga: 0, golpe: 0,
               revestido: false, carga: 0, energizado: false, curaT: 0, invul: 0, kx: 0, ky: 0, eraCritico: false,
               empurrao: null, tAtordoado: 0, tCritSk: 0, cortante: null, tentouCortante: false, refletir: 0, corteRapido: 0, berserk: 0 };
    this.corSenkai = COR_SENKAI[SENKAI_DE[this.heroiId]];
    this.boneco = new HeroiSprite(this, this.heroiId, p0.x, p0.y, this.corSenkai);
    this.seta = this.add.image(0, 0, 'seta').setOrigin(.5).setAlpha(.7);
    cam.startFollow(this.boneco.c, true, .12, .12);
    this.inimigos = [];
    for (const zona in ZONAS) for (const tipo in ZONAS[zona]) for (let i = 0; i < ZONAS[zona][tipo]; i++) this.criarInimigo(tipo, zona);
    this.senkai = false; this.tutorial = 0; this.dash = false; this.cura = false;
    this.iniciarMissoes(); this.iniciarEquipamentos(); this.iniciarTecnicas(); this.iniciarPortais(); this.iniciarVila(); this.iniciarMundo(); this.iniciarDiario(); this.iniciarSuperball();
    this.iniciarProgresso(); this.checkpoint = null; this.naVila = false; this.encapuzadoSeguido = false; this.drConcluida = false; this.tunelFechado = false; this.pedrasTunel = [];
    this.criarChefe();
    this.criarMacacos();
    this.iniciarLaboratorio();
    this.npcs = NPCS.map(n => this.criarNpc(n));   // moradores (src/sistemas/vilaMapa.js)
    this.iniciarFestival();
    this.desabou = false; this.mouseAtivo = false; this.conversa = null;
    this.input.on('pointermove', () => { if (!this.modoCelular) this.mouseAtivo = true; });   // no celular, a mira segue o joystick
    this.input.on('pointerdown', ptr => {
      if (this.estado === 'dialogo') { this.avancarDialogo(); return; }
      if (this.estado === 'cena') { this.avancarCena(); return; }
      if (this.estado !== 'jogando' || this.modoCelular) return;   // no celular, tocar na tela não ataca (há botões)
      this.mouseAtivo = true; this.mirar();
      if (ptr.button === 2) { this.iniciarDash(); return; }   // botão direito: dash
      if (this.p.descanso !== null) { this.p.descanso = null; this.texto(this.p.x, this.p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
      this.atacar();
    });
    $('hNome').textContent = h.nome;
    this.agora = this.time.now / 1000;
    this.atualizarHud();
    if (this.dev) this.iniciarDev(this.dev);
    else if (this.dadosSave && this.dadosSave.heroi === this.heroiId) this.carregarSave(this.dadosSave);
    else this.cenaAbertura();   // só na primeira partida da sessão
    this.atualizarTrancaArena(); this.atualizarTextoVila(); this.montarEstadoFestival();   // arena do lobisomem trancada até a última missão (src/sistemas/vila.js)
    this.conquistar('acordar'); this.registrarHeroiJogado();
  }

  // Antes do jogo: a tela inicial (lobby) ou a escolha de herói.
  mostrarTela(qual){
    $('lobby').className = qual === 'lobby' ? 'camada on' : 'camada';
    $('escolha').classList.toggle('on', qual === 'escolha');
    if (qual === 'escolha') atualizarCartasSave();
  }

  // Música de cada momento: lobby, mundo normal, mundo roxo, laboratório e lutas contra chefes.
  temaMusica(){
    if (this.estado === 'escolha') return 'lobby';
    if (this.estado === 'fim') return null;
    if (this.lutaSW) return 'skinwalker';
    if (this.chefe && this.chefe.tipo === 'chefe' && this.arenaFechada) return 'chefe';
    if (this.area === 'roxa') return this.tile(this.p.x, this.p.y) === 11 ? 'laboratorio' : 'roxo';
    return 'mundo';
  }

  // Ordem de cada quadro do jogo. Cada etapa fica no seu sistema (pasta src/sistemas).
  update(_, delta){
    tocarMusica(this.temaMusica());
    if (this.modoCelular) this.hud('toque', 'c', this.estado === 'jogando' ? 'on' : 'on parado');   // controles de toque somem em conversas e cenas
    if (this.lerAtalhos()) return;
    const dt = Math.min(delta, 50) / 1000;
    this.agora = this.time.now / 1000;
    this.atualizarNpcs(dt);
    this.atualizarMinimapa(dt);
    if (this.estado === 'cena') { this.atualizarHud(); return; }
    this.atualizarJogador(dt);
    if (this.estado !== 'jogando') return;
    this.atualizarSenkai(dt);
    this.atualizarMundo(dt);
    this.atualizarTecnicas(dt);
    this.atualizarInimigos(dt);
    if (this.estado === 'jogando') { this.atualizarMacacos(dt); this.atualizarGuia(dt); this.atualizarMundoRoxo(); this.atualizarMoedas(); this.verificarCheckpoints(); }
    if (this.estado !== 'jogando') return;
    this.desenharJogador(dt);
    if (this.verificarTunel()) return;
    this.atualizarInteracao();
    this.atualizarHud();
  }

  // Game over: volta ao último checkpoint desta partida (ou começa de novo, se ainda não houver um).
  tentarDeNovo(){
    if (this.dev) { this.scene.restart({ heroi: this.heroiId, dev: this.dev }); return; }   // teste de desenvolvedor: recomeça o mesmo teste
    const s = lerSave(this.heroiId), temCp = s && s.partida === this.idPartida;
    this.scene.restart({ heroi: this.heroiId, carregar: temCp, partida: this.idPartida });
  }

  // Teclas que valem em qualquer situação. Devolve true quando o quadro deve parar aqui.
  lerAtalhos(){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    if (this.estado === 'escolha') {
      if ($('escolha').classList.contains('on')) ['ONE','TWO','THREE','FOUR','FIVE'].forEach((n, i) => { if (J(k[n])) escolherHeroi(this, ORDEM[i]); });
      this.cameras.main.scrollX += Math.sin(this.time.now/4000)*.3; return true;
    }
    if (this.estado === 'fim') { if (J(k.R)) this.tentarDeNovo(); return true; }
    if (this.estado === 'dialogo') { if (J(k.E) || J(k.SPACE) || J(k.J)) this.avancarDialogo(); return true; }
    if (this.estado === 'cena') {   // cutscene: avançar fala ou escolher opção (1, 2)
      if (this.cenaEscolher) { if (J(k.ONE)) this.cenaEscolher(0); else if (J(k.TWO)) this.cenaEscolher(1); else if (J(k.THREE)) this.cenaEscolher(2); }
      else if (J(k.E) || J(k.SPACE) || J(k.J)) this.avancarCena();
      return false;
    }
    if (this.estado === 'jogando') ['ONE','TWO','THREE'].forEach((n, i) => { if (J(k[n])) this.selecionarSlot(i); });
    if (this.estado === 'jogando' && J(k.Z)) this.usarTecnica();   // Z: técnica especial do herói
    if (this.estado === 'jogando' && (J(k.X) || J(k.C))) this.faixa('Nenhuma técnica nesse atalho ainda.', 1800);   // X e C: futuras técnicas
    if (this.estado === 'jogando' && J(k.R)) { this.abrirInventario(); return true; }   // R: mochila e equipamentos
    if (this.estado === 'jogando' && J(k.M)) { this.abrirDiario('mapa'); return true; }   // M: mapa, missões e bestiário
    if (this.estado === 'jogando' && J(k.F)) this.descansarAqui();   // F: descansar onde estiver
    return false;
  }

  // Descanso no campo (tecla F ou botão no celular): 10 s parado.
  descansarAqui(){
    if (this.p.descanso !== null || this.heroiPreso() || this.boxe) return;
    this.interromperCura('Cura interrompida pelo descanso'); this.p.descanso = 0; this.texto(this.p.x, this.p.y - 56, 'Descansando...', '#ffd34d');
  }
}

Object.assign(Jogo.prototype,
  sistemaTexturas, sistemaMapa, sistemaJogador, sistemaSenkai, sistemaCombate, sistemaInimigos, sistemaChefe, sistemaTutorial, sistemaDialogo, sistemaHud, sistemaMissoes, sistemaPausa, sistemaMacacos, sistemaCenas, sistemaSkinwalker, sistemaProgresso, sistemaSave,
  sistemaEquipamentos, sistemaTecnicas, sistemaMinigames, sistemaPortais, sistemaDev, sistemaToque, sistemaLojas, sistemaVila, sistemaConquistas, sistemaMundo, sistemaDiario, sistemaSuperball, sistemaVilaMapa, sistemaFestival);
