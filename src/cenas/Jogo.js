import Phaser from 'phaser';
import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { NPCS, NPCS_FESTIVAL } from '../dados/npcs.js';
import { sistemaVilaMapa } from '../sistemas/vilaMapa.js';
import { sistemaFestival } from '../sistemas/festival.js';
import { sistemaCoop } from '../sistemas/coop.js';
import { sistemaBots } from '../sistemas/bots.js';
import { sistemaReinoCogumelos, OBJ_COGUMELO, PERSONAGENS_COGUMELO } from '../sistemas/reinoCogumelos.js';
import { sistemaCogumeloRaivoso } from '../sistemas/cogumeloRaivoso.js';
import { sistemaTemporada2 } from '../sistemas/temporada2.js';
import { sistemaInteracoes } from '../sistemas/interacoes.js';
import { sistemaHudTransparente } from '../sistemas/hudTransparente.js';
import { sistemaAldeia } from '../sistemas/aldeia.js';
import { sistemaPorto } from '../sistemas/porto.js';
import { sistemaPvp } from '../sistemas/pvp.js';
import { progressoCarregamento, carregou } from '../ui/carregando.js';
import { som } from '../audio/efeitos.js';
import { sistemaOnline } from '../sistemas/online.js';
import { ZONAS } from '../dados/monstros.js';
import { REGRA } from '../regras.js';
import { $, hd, reduzirTexturaHD, tela } from '../util.js';
import ARTE_LISTA from '../dados/arteHD.json';
import { HeroiSprite, carregarHerois, criarAnimacoesHerois, carregarChifre, ARTE_HD } from '../entidades/HeroiSprite.js';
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
import { sistemaSave, lerSave, lerSaveOnline, FLAGS } from '../sistemas/save.js';
import { sistemaTumulo } from '../sistemas/tumulo.js';
import { sistemaSegredos } from '../sistemas/segredos.js';
import { sistemaEventos } from '../sistemas/eventos.js';
import { sistemaDesafios } from '../sistemas/desafios.js';
import ARTE_MONSTROS from '../dados/arteMonstros.json';
// quadros por segundo das animações dos monstros (o padrão: 3 parado, 10 andando)
const VELOCIDADE_ANIM = { loboGigante: { parado: 2, anda: 8 }, loboGiganteFuria: { parado: 5, anda: 10, corre: 14 }, quimera: { parado: 5, anda: 10, corre: 14 },
  golemAnciao: { anda: 5, parado: 2 }, golem: { anda: 6, parado: 2 }, rato: { anda: 13 }, aranha: { anda: 12 }, cobra: { anda: 6 }, loboAlfa: { anda: 9 },
  linus: { parado: 7, voa: 10, carrega: 8, ri: 8 }, linusEspirito: { voa: 12 }, boi: { cinza: 11, marrom: 11, malhado: 11 } };
import { atualizarCartasSave } from '../ui/cartas.js';
import { sistemaHud } from '../ui/hud.js';
import { sistemaEquipamentos } from '../sistemas/equipamentos.js';
import { sistemaTecnicas } from '../sistemas/tecnicas.js';
import { sistemaMinigames } from '../sistemas/minigames.js';
import { sistemaPortais } from '../sistemas/portais.js';
import { sistemaDev } from '../sistemas/dev.js';
import { tocarMusica } from '../audio/musica.js';
import { sistemaToque, celularLigado, estaEditandoBotoes } from '../ui/toque.js';
import { sistemaLojas } from '../sistemas/lojas.js';
import { sistemaVila } from '../sistemas/vila.js';
import { sistemaConquistas } from '../sistemas/conquistas.js';
import { sistemaMundo } from '../sistemas/mundo.js';
import { sistemaDiario } from '../sistemas/diario.js';
import { sistemaSuperball } from '../sistemas/superball.js';
import { sistemaArco } from '../sistemas/arco.js';
import { sistemaOnlineNormal } from '../sistemas/onlineNormal.js';
import { sistemaImpacto } from '../sistemas/impacto.js';
import { carregarAtlas, registrarAtlas } from '../sistemas/atlas.js';
import { sistemaAmbiente } from '../sistemas/ambiente.js';
import { ITENS } from '../sistemas/missoes.js';
import { ARMADURAS, MOCHILAS } from '../sistemas/equipamentos.js';

// todos os bonecos (heróis, moradores, festival e lutadores de boxe)
const OBJ_VILA = ['casaA', 'casaB', 'casaC', 'estalagem', 'lampiao', 'canteiro', 'cerca', 'caixote', 'praca', 'bandeirolas', 'mesaBebidas', 'alvoTiro', 'marteloForca', 'placaFestival', 'setaJogador'];
const PERSONAGENS = [...ORDEM, ...NPCS.map(n => n.id), ...NPCS_FESTIVAL.map(n => n.id), 'boxeador1', 'boxeador2', 'boxeador3', 'encapuzado', 'cientista', ...PERSONAGENS_COGUMELO, 'erikSemCapuz', 'canibal', 'cacique', 'litch', 'contrabandista1', 'contrabandista2', 'guardaPorto', 'medico', 'criancaChifre'];

// Cena principal do jogo. Aqui fica só a ordem das coisas (criar e atualizar).
// Cada sistema (mapa, herói, Senkai, combate, monstros, chefe, diálogo, interface) mora no seu arquivo.
// Mostra (ou esconde) o botão "Continuar" da tela de escolha, conforme existir um save.
// ícones de todos os itens, armaduras e mochilas (as armas também aparecem na mão do herói)
const ARTE_EQUIP = [...new Set(['espadaKaiser', 'adagaXeno', ...[...Object.values(ITENS), ...Object.values(ARMADURAS), ...Object.values(MOCHILAS)].filter(i => i.icone).map(i => i.id)])];

// Escolher um herói: continua o save dele, se houver; senão, começa um jogo novo.
// Com 2 jogadores, a primeira carta é do Jogador 1 (o save é dele) e a segunda, do Jogador 2.
let escolhaCoop = null;   // null = 1 jogador; { j1: id do herói do Jogador 1 (ou null) }
export function modoEscolhaCoop(sim){   // sim: true (história em dupla) ou 'pvp' (luta entre os dois)
  escolhaCoop = sim ? { j1: null, pvp: sim === 'pvp' } : null;
  $('textoCoop').style.display = sim ? '' : 'none';
  $('textoCoop').textContent = sim === 'pvp' ? 'PvP: Jogador 1 (W A S D), escolha o seu herói.' : 'Jogador 1 (W A S D): escolha o seu herói. O save é dele.';
  document.querySelectorAll('.carta').forEach(c => c.classList.remove('j1'));
}
export function escolherHeroi(cena, id, novo){
  if (escolhaCoop) {
    if (!escolhaCoop.j1) {
      escolhaCoop.j1 = id; escolhaCoop.novo = novo;
      document.querySelector(`.carta[data-id="${id}"]`)?.classList.add('j1');
      $('textoCoop').textContent = escolhaCoop.pvp ? `Jogador 1: ${HEROIS[id].nome}. Agora o Jogador 2 (setas e mouse) escolhe o dele (pode ser o mesmo).`
        : `Jogador 1: ${HEROIS[id].nome}. Agora o Jogador 2 (setas e mouse) escolhe outro herói.`;
      return;
    }
    if (escolhaCoop.pvp) { const j1 = escolhaCoop.j1; modoEscolhaCoop(false); cena.scene.restart({ heroi: j1, heroi2: id, pvp: true }); return; }   // PvP: sem save
    if (id === escolhaCoop.j1) return;   // não pode ser o mesmo herói
    const j1 = escolhaCoop.j1, s = !escolhaCoop.novo && lerSave(j1);
    modoEscolhaCoop(false);
    cena.scene.restart(s ? { heroi: j1, heroi2: id, carregar: true, partida: s.partida } : { heroi: j1, heroi2: id });
    return;
  }
  const s = !novo && lerSave(id);
  cena.scene.restart(s ? { heroi: id, carregar: true, partida: s.partida } : { heroi: id });
}

// (o botão "Continuar" saiu do lobby: o save continua ao escolher a carta do herói)
export function mostrarContinuarSave(){}

export class Jogo extends Phaser.Scene {
  constructor(){ super('Jogo'); }

  // d.heroi: herói escolhido; d.carregar: continuar do save; d.partida: identifica a partida (para o "tentar de novo")
  init(d){
    this.tumulo = null; this.segredosAchados = {}; this.segredosNoMapa = [];   // (a cena é reaproveitada: nada da partida anterior fica)
    this.heroiId = d && d.heroi; this.estado = this.heroiId ? 'jogando' : 'escolha'; this.pausado = false; this.equipDireto = false; this.heroi2 = (d && d.heroi2) || null; this.retentativa = !!(d && d.partida && !d.carregar); this.telaDividida = false; this.cam2 = null; this.lojaAberta = null; this.diarioAberto = false;   // retentativa: "tentar de novo" sem save
    this.slotOnline = (d && d.onlineNormal && d.onlineNormal.anfitriao && d.onlineNormal.slot) || null;   // Normal online: espaço de save escolhido
    this.dadosSave = d && d.carregar ? (this.slotOnline ? lerSaveOnline(this.slotOnline) : lerSave(d.heroi)) : null;
    this.idPartida = (d && d.partida) || Date.now().toString(36);
    this.telaInicial = (d && d.tela) || 'lobby';
    this.pvpDados = d && d.pvp && d.heroi2 ? { placar: d.placar || [0, 0] } : null; this.modoPvp = false; this.pvpAlvos = null;
    this.onlineDados = d && d.online ? { ...d.online } : null;   // PvP online (src/sistemas/online.js)   // PvP presencial (src/sistemas/pvp.js)
    this.onlineNormalCfg = (d && d.onlineNormal) || null; this.onlineNormal = null;   // Normal online (src/sistemas/onlineNormal.js)
    this.dev = d && d.dev; this.modoDev = false; this.devInvencivel = false; this.voltandoLobby = false;   // opções de desenvolvedor (src/sistemas/dev.js)   // sem herói: lobby (tela inicial) ou direto a escolha de herói
  }

  // Carrega os arquivos de arte (public/assets) antes da cena começar.
  preload(){
    this.load.on('progress', v => progressoCarregamento(v));   // tela de carregamento (src/ui/carregando.js)
    // internet ruim: se nenhum arquivo terminar em 20 s, desiste dos que travaram e segue (o jogo abre sem aquela arte)
    let ultimo = Date.now(); const andou = () => { ultimo = Date.now(); };
    this.load.on('filecomplete', andou); this.load.on('loaderror', andou);
    const vigia = setInterval(() => {
      if (!this.load.isLoading()) { if (this.load.progress >= 1 || !this.load.inflight.size) clearInterval(vigia); return; }
      if (Date.now() - ultimo < 20000) return;
      for (const f of [...this.load.inflight.entries]) { try { f.xhrLoader && f.xhrLoader.abort(); } catch {} console.warn('Arquivo demorou demais, pulando:', f.url); this.load.nextFile(f, false); }
      andou();
    }, 1000);
    this.load.once('complete', () => clearInterval(vigia));
    carregarAtlas(this, () => this.carregarArquivos());   // o que está no atlas não é baixado de novo (src/sistemas/atlas.js)
  }

  carregarArquivos(){
    carregarHerois(this, PERSONAGENS); carregarChifre(this);
    for (const id of ARTE_LISTA.retratos) if (!PERSONAGENS.includes(id)) this.load.image('retrato_' + id, `assets/retratos/${id}.png`);   // retratos de quem não é boneco de herói (o Linus e o espírito dele)
    this.load.spritesheet('chao', 'assets/mapas/chao.png', { frameWidth: hd(32), frameHeight: hd(32) });
    for (const k of ['floresChao', 'bordaGrama']) this.load.spritesheet(k, `assets/mapas/${k}.png`, { frameWidth: hd(32), frameHeight: hd(32) });   // flores e beira da grama (src/sistemas/mapa.js)
    this.load.spritesheet('cavalo', 'assets/objetos/cavalo.png', { frameWidth: hd(72), frameHeight: hd(56) });   // cavalos das carroças (src/sistemas/reinoCogumelos.js)
    for (const k of ['arvore', 'pedra', 'casa', 'poco', 'lenha', 'chama', 'espantalho', 'pico', 'barreira', 'arvoreRoxa', 'laboratorio', 'muroLab', 'muroLabV', 'muroLabPe', 'portal',
                     'livroAberto', 'bocaSW', 'barril', 'mesaLab', 'tanque', 'pilar', ...OBJ_VILA, ...OBJ_COGUMELO])
      this.load.image(k, `assets/objetos/${k}.png`);
    this.load.spritesheet('bau', 'assets/objetos/bau.png', { frameWidth: hd(32), frameHeight: hd(30) });
    for (const k of ['moeda', ...ARTE_EQUIP]) this.load.image(k, `assets/itens/${k}.png`);
    // monstros com a arte nova (ferramentas/arte/monstros_hd.py): faixas de quadros, F pixels da imagem por pixel do mundo
    for (const [k, M] of Object.entries(ARTE_MONSTROS)) this.load.spritesheet(k, `assets/monstros/${k}.png`, { frameWidth: M.fw, frameHeight: M.fh });
    this.load.image('marreta', 'assets/objetos/marreta.png');
  }

  create(){
    registrarAtlas(this);
    criarAnimacoesHerois(this, PERSONAGENS);
    if (!this.anims.exists('cavalo_anda')) this.anims.create({ key: 'cavalo_anda', frames: this.anims.generateFrameNumbers('cavalo', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    this.cenaToken = (this.cenaToken || 0) + 1;   // invalida cutscenes de uma partida anterior
    this.cenaAvancar = null; this.cenaEscolher = null; this.guia = null; this.portal = null; this.temPata = false;
    this.filaCenas = Promise.resolve(); this.cenaEmCurso = null; this.descansandoFogo = false; this._hudCache = {}; this._atalhos = null; this._grade = null;
    for (const k of ['chao', 'floresChao', 'bordaGrama', 'arvore', 'pedra', 'casa', 'poco', 'lenha', 'chama', 'espantalho', 'pico', 'barreira', 'lobo', 'loboAlfa', 'golem', 'loboGigante', 'loboGiganteFuria', 'cobra', 'machadinho', 'cookie', 'macaco', 'banana', 'arvoreRoxa', 'laboratorio', 'muroLab', 'muroLabV', 'muroLabPe', 'portal', 'rato', 'aranha', 'pata', 'livroAberto', 'bocaSW', 'barril', 'mesaLab', 'tanque', 'bau', 'grimorio', 'grimorioAceso', 'quimera', 'marreta', 'moeda', 'pilar', ...ARTE_EQUIP, ...OBJ_VILA, ...PERSONAGENS])
      if (this.textures.exists(k) && !ARTE_HD.includes(k) && !ARTE_MONSTROS[k]) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);  // pixel art nítida
    // monstros da arte nova: medem o tamanho do mundo, ficam suaves e ganham as animações (<monstro>_<animação>)
    for (const [k, M] of Object.entries(ARTE_MONSTROS)) {
      const t = this.textures.get(k); reduzirTexturaHD(t, M.F); t.setFilter(Phaser.Textures.FilterMode.LINEAR);
      for (const [a, quadros] of Object.entries(M.animacoes)) if (!this.anims.exists(`${k}_${a}`))
        this.anims.create({ key: `${k}_${a}`, frames: quadros.map(frame => ({ key: k, frame })), frameRate: VELOCIDADE_ANIM[k]?.[a] || (a === 'parado' ? 3 : 10), repeat: -1 });
    }
    // arte em alta resolução: as texturas carregadas passam a medir o tamanho do mundo (src/util.js)
    for (const k of this.textures.getTextureKeys()) if (!k.startsWith('__') && this.textures.get(k).source[0] && this.textures.get(k).source[0].image instanceof HTMLImageElement) reduzirTexturaHD(this.textures.get(k));
    this.criarTexturas(); this.criarTexturasT2(); this.iniciarImpacto(); this.iniciarAmbiente();
    this.gerarMapa();
    const cam = this.cameras.main;
    // Em telas pequenas (celular), a câmera se afasta para mostrar mais do mapa ao redor do herói.
    // (a câmera também acompanha o tamanho da tela: o Phaser cria a câmera com o tamanho inicial da página)
    this.ajustarZoom = () => { cam.setSize(this.scale.width, this.scale.height); this.zoomBase = 1.2*tela.escala*Math.max(.55, Math.min(1, this.scale.height/tela.escala/600));   /* (1,2: a câmera mostra uns 70% da área de antes) */ /* (tela.escala: a tela tem mais pixels que a página) */ if (!this.descansandoFogo) cam.setZoom(this.zoomBase); };
    this.ajustarZoom(); this.scale.off('resize', this._aoRedimensionar); this._aoRedimensionar = () => { this.ajustarZoom(); if (this.refazerDivisao) this.refazerDivisao(); }; this.scale.on('resize', this._aoRedimensionar);
    this.mapaEncolhido = false; this.desabou = false;   // (a cena é reaproveitada: sem isso, a câmera ficava presa na vila, com o limite da partida anterior)
    this.area = 'mundo'; this.ajustarCamera();
    this.teclas = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,Q,E,F,SPACE,R,Z,X,C,V,M,SHIFT,ONE,TWO,THREE,FOUR,FIVE');
    this.teclas.ATK = this.teclas.C; this.teclas.DASH = this.teclas.V;   // C ataca e V dá dash (além do mouse e do J)
    this.input.mouse.disableContextMenu();
    // tecla ' (no teclado ABNT2 é a tecla ao lado do 1; com acento "morto" ela chega como Backquote): modo dos aliados
    this.input.keyboard.off('keydown', this._teclaModo); this._teclaModo = ev => { if (ev.key === "'" || ev.code === 'Backquote' || ev.code === 'Quote') this.trocarModoAliados(); };
    this.input.keyboard.on('keydown', this._teclaModo);
    this.arco = this.add.graphics().setDepth(90000);
    this.barras = this.add.graphics().setDepth(90001);
    this.particulas = this.add.particles(0, 0, 'faisca', { speed: { min: 60, max: 180 }, lifespan: 450, scale: { start: 1, end: 0 }, emitting: false }).setDepth(90002);
    ['toque', 'atalhos', 'habilidades', 'auraSenkai', 'lobby', 'escolha', 'fim', 'equipamentos', 'minigame', 'dialogo', 'hud', 'escuro', 'vinheta', 'chefe', 'itens', 'estado', 'pausa', 'atributos', 'loja', 'diario', 'minimapa', 'noite'].forEach(id => $(id).classList.remove('on')); this._aura = null; this._habChave = null;
    $('faixa').style.display = 'none'; $('aviso').style.display = 'none'; $('mmSala').textContent = ''; $('chefe').classList.remove('furia');
    $('palco').classList.remove('coop', 'pvp'); $('hud2').classList.remove('on');   // (volta a ser coop em iniciarCoop, com 2 jogadores)
    if (this.estado === 'escolha') { mostrarContinuarSave(); this.mostrarTela(this.telaInicial); cam.centerOn(this.inicio.x + 300, this.inicio.y); this.time.delayedCall(50, () => carregou('jogo')); return; }
    $('hud').classList.add('on'); $('estado').classList.add('on'); $('atalhos').classList.add('on'); $('habilidades').classList.add('on');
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
    this.p.ehJogador = true; this.p.idx = 0;
    this.iniciarCoop(this.modoCelular ? null : this.heroi2);   // 2 jogadores no mesmo computador (src/sistemas/coop.js)
    cam.startFollow(this.boneco.c, true, .12, .12);
    this.inimigos = [];
    for (const zona in ZONAS) for (const tipo in ZONAS[zona]) for (let i = 0; i < ZONAS[zona][tipo]; i++) this.criarInimigo(tipo, zona);
    for (const k of FLAGS) this[k] = undefined;
    this.pedrasTranca = null; this.arenaTrancada = false; this.voltaBoxe = null; this.minigameAberto = false; this.fecharMinigame = null; this.portaSW = null; this.obstPortaSW = null;   // restos visuais da partida anterior   // a cena é reaproveitada entre partidas: nada do progresso da partida anterior (ou de um teste do modo dev) pode sobrar
    this.senkai = false; this.tutorial = 0; this.dash = false; this.cura = false;
    this.iniciarMissoes(); this.iniciarEquipamentos(); this.iniciarTecnicas(); this.iniciarPortais(); this.iniciarVila(); this.iniciarEventos(); this.iniciarDesafios(); this.iniciarMundo(); this.iniciarDiario(); this.iniciarSuperball();
    this.iniciarProgresso(); this.checkpoint = null; this.naVila = false; this.modoAliados = 'normal'; this.encapuzadoSeguido = false; this.drConcluida = false; this.tunelFechado = false; this.mapaEncolhido = false; this.pedrasTunel = [];
    this.criarChefe();
    this.criarMacacos();
    this.iniciarLaboratorio();
    this.npcs = NPCS.map(n => this.criarNpc(n));   // moradores (src/sistemas/vilaMapa.js)
    this.iniciarCogumeloRaivoso();   // segredo do reino (src/sistemas/cogumeloRaivoso.js)
    this.iniciarReinoCogumelos();   // moradores do Reino dos Cogumelos e o estado do arco (src/sistemas/reinoCogumelos.js)
    this.t2v = null; this.t2Interativos = false;   // 2ª temporada (src/sistemas/temporada2.js)
    this.iniciarFestival();
    this.desabou = false; this.mouseAtivo = false; this.conversa = null;
    this.input.on('pointermove', () => { if (!this.modoCelular) this.mouseAtivo = true; });   // no celular, a mira segue o joystick
    this.input.on('pointerdown', ptr => {
      if (this.onlineNormal && this.onlineNormal.convidado) { this.cliqueConvidado(ptr); return; }   // convidado do Normal online
      if (this.emConversaAqui()) { this.avancarDialogo(); return; }
      if (this.estado === 'cena') { this.avancarCena(); return; }
      if (this.estado !== 'jogando' || this.modoCelular) return;   // no celular, tocar na tela não ataca (há botões)
      this.mouseAtivo = true;
      this.comJogador(this.idxMouse || 0, () => {   // o mouse é do Jogador 1 (também com 2 jogadores)
        if (this.p.morto) return;
        if (this.usaMouse()) this.mirar(); else if (this.mirarInimigoProximo) this.mirarInimigoProximo();   // mouse desligado (2 jogadores): mira sozinho
        if (ptr.button === 2) { this.iniciarDash(); return; }   // botão direito: dash
        if (this.p.descanso !== null) { this.p.descanso = null; this.texto(this.p.x, this.p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
        this.atacar();
      });
    });
    // roda do mouse: troca o item da mão (com 2 jogadores, do Jogador 2)
    this.input.on('wheel', (ptr, objs, dx, dy) => { if (this.estado === 'jogando' && dy) this.comJogador(this.idxMouse || 0, () => this.trocarSlotRoda(dy > 0 ? 1 : -1)); });
    $('hNome').textContent = h.nome;
    this.agora = this.time.now / 1000;
    this.atualizarHud();
    const temSave = !this.dev && this.dadosSave && this.dadosSave.heroi === this.heroiId;
    const cfgOn = this.onlineNormalCfg;
    if (this.dev) this.iniciarDev(this.dev);
    else if (cfgOn && cfgOn.convidado) { this.iniciarConvidadoNormal(cfgOn); return; }   // convidado: o jogo de verdade roda no anfitrião
    else if (temSave) this.carregarSave(this.dadosSave);
    if (cfgOn && cfgOn.anfitriao) this.iniciarAnfitriaoNormal(cfgOn);
    if (this.coop) this.criarJogador2(this.heroi2, this.dadosSave && this.dadosSave.grupo);   // 2 jogadores (src/sistemas/coop.js)
    if (!this.modoPvp && !this.pvpDados) { this.criarSegredos(); this.criarQuadroDesafios(); this.criarAnciao(); }   // baús, cristais e selos escondidos (src/sistemas/segredos.js)
    if (this.onlineDados) this.iniciarOnline();
    else if (this.pvpDados && this.coop) this.iniciarPvp();
    else if (!this.dev && !temSave) { if (this.coop || (cfgOn && this.humanos().length > 1)) this.cenaAberturaGrupo(); else this.cenaAbertura(); }   // abertura: sozinho ou em grupo
    this.atualizarTrancaArena(); this.atualizarTextoVila(); this.montarEstadoFestival();
    if (temSave) this.carregarTemporada2();   // fim da 1ª temporada / 2ª temporada (src/sistemas/temporada2.js)   // arena do lobisomem trancada até a última missão (src/sistemas/vila.js)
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
    if (this.musicaForcada) return this.musicaForcada;   // momentos do arco do Reino dos Cogumelos (Aquele Cara Lá, a vila destruída)
    if (this.pvpDados || this.onlineDados) return 'pvp';   // PvP (presencial e online)
    if (this.boxe) return 'chefe';
    if (this.lutaSW) return 'skinwalker';
    if (this.invasao && !this.invasao.fim) return 'invasao';
    if (this.lutaEstrada) return 'chefe';
    if (this.area === 'estrada') return 'viagem';
    if (this.area === 'porao') return 'porao';   // 2ª temporada: o navio, Kaisen e a barreira do Linus (src/sistemas/porto.js)
    if (this.area === 'barreira') return 'tempestade';
    if (this.area === 'porto') return 'kaisen';
    if (this.area === 'aldeia') return 'aldeia';
    if (this.area === 'reino') return 'reinoCogumelos';
    if (this.area === 'museu') return 'museu';
    if (this.area === 'arenaCogumelo') return 'raivoso';
    if (this.chefe && this.chefe.tipo === 'chefe' && this.arenaFechada) return 'chefe';
    if (this.area === 'roxa') return this.tile(this.p.x, this.p.y) === 11 ? 'laboratorio' : 'roxo';
    if (this.naVila) return this.festival === 'ativo' || this.festival === 'preparando' ? 'festival' : 'vila';
    return 'mundo';
  }

  // Ordem de cada quadro do jogo. Cada etapa fica no seu sistema (pasta src/sistemas).
  update(_, delta){
    this.atualizarChao();   // pedaços do chão perto da câmera (src/sistemas/mapa.js)
    if (this.modoCelular) this.desenharMiraToque();   // mira do joystick de ataque (src/ui/toque.js)
    if (this.onlineNormal && this.onlineNormal.convidado) { this.atualizarConvidado(delta); return; }   // convidado do Normal online
    if (this.onlineNormal) this.entradasRemotas();   // anfitrião: botões dos convidados
    tocarMusica(this.temaMusica());
    if (this.modoCelular) this.hud('toque', 'c', (this.estado === 'jogando' ? 'on' : 'on parado') + (estaEditandoBotoes() ? ' editando' : ''));   // controles de toque somem em conversas e cenas
    if (this.jogadores) {   // 2 jogadores: quem "manda" agora (quem abriu a conversa ou o menu; senão, o Jogador 1)
      if (this.estado === 'jogando') this.contextoPadrao = 0;
      this.usar(this.contextoPadrao);
    }
    const menuAqui = this.onlineNormal && this.menuLocalAberto();   // Normal online: com um menu aberto aqui, o jogo segue, mas o herói daqui fica parado
    const parar = menuAqui ? false : this.lerAtalhos();
    if (menuAqui && this.conversa && this.conversa.particular) { const k = this.teclas, J = Phaser.Input.Keyboard.JustDown; if (J(k.E) || J(k.SPACE) || J(k.J)) this.avancarDialogo(); }   // conversa do anfitrião no Normal online
    if (this.jogadores) this.usar(0);
    if (parar) return;
    const [congelado, dt] = this.passarTempoImpacto(Math.min(delta, 50) / 1000);   // congelamento no impacto / câmera lenta (src/sistemas/impacto.js)
    if (congelado) { this.atualizarHud(); this.fimQuadroCoop(); return; }
    this.agora = this.time.now / 1000;
    this.atualizarNpcs(dt);
    this.atualizarMinimapa(dt);
    if (this.jogadores) { this.atualizarCameraCoop(); this.atualizarSetasCoop(); }
    this.atualizarSetaMissao();   // seta verde para quem pediu a missão pronta (src/sistemas/vila.js)
    this.hudTranslucido();   // herói embaixo de uma parte da HUD: ela fica translúcida (src/sistemas/hudTransparente.js)
    this.visualTemporada2();   // baldes, morador nas costas e névoa das casas (src/sistemas/temporada2.js)
    this.visualPorto(dt);   // bonecos dos contrabandistas e do Linus, a corda, o Gordão (src/sistemas/porto.js)
    if (this.estado === 'cena') {
      // na cutscene não sobra nada da luta: barras de vida dos monstros e o último golpe de cada herói
      this.barras.clear();
      if (this.jogadores) this.jogadores.forEach((j, i) => { const d = this.dadosJogador(i); if (d.arco) d.arco.clear(); if (d.gTec) d.gTec.clear(); });
      else { this.arco.clear(); if (this.gTec) this.gTec.clear(); }
      this.atualizarHud(); this.atualizarHudJ2(); this.fimQuadroCoop(); return;
    }
    if (!this.p.morto && !menuAqui) this.atualizarJogador(dt);
    if (this.estado !== 'jogando') { this.fimQuadroCoop(); return; }
    if (!this.p.morto) { this.atualizarSenkai(dt); this.atualizarTecnicas(dt); }
    if (this.jogadores) { this.atualizarJogador2(dt); if (this.estado !== 'jogando' || this.scene.isPaused()) { this.fimQuadroCoop(); return; } this.atualizarTumulos(dt); this.juntarJogadores(); }
    this.atualizarMundo(dt); this.atualizarEventos(); this.atualizarDesafio(dt);   // eventos do dia e da noite (src/sistemas/eventos.js)
    this.atualizarSuperball(dt); this.atualizarFlechas(dt);
    this.atualizarInimigos(dt);
    this.atualizarProjCogumelo(dt); this.atualizarInvasao(dt); this.setasInvasao(); this.regenCogumelo1(dt); this.atualizarRaivoso(dt); this.atualizarPvp(); this.atualizarOnline(dt);   // invasão do museu (src/sistemas/reinoCogumelos.js)
    if (this.estado === 'jogando') { this.atualizarTemporada2(dt); this.atualizarAldeia(dt); this.atualizarPorto(dt); }   // (o porto de Kaisen: src/sistemas/porto.js)   // (a aldeia dos canibais: src/sistemas/aldeia.js)   // fogo dentro das casas
    if (this.estado === 'jogando') { this.atualizarMacacos(dt); this.atualizarGuia(dt); this.atualizarMundoRoxo(); this.atualizarMoedas(); this.verificarCheckpoints(); }
    if (this.estado !== 'jogando') { this.fimQuadroCoop(); return; }
    if (!this.p.morto) this.desenharJogador(dt);
    if (this.verificarTunel()) return;
    if (!this.p.morto && !menuAqui) this.atualizarInteracao(0);
    this.atualizarHud(); this.atualizarHudJ2();
    this.fimQuadroCoop();
  }

  // 2 jogadores: no fim do quadro, fica ativo quem abriu a conversa ou o menu (senão, o Jogador 1).
  fimQuadroCoop(){ if (this.jogadores) this.usar(this.contextoPadrao); }

  // Game over: volta ao último checkpoint desta partida (ou começa de novo, se ainda não houver um).
  tentarDeNovo(){
    if (this.onlineDados) { this.novaRodadaOnline(); return; }   // PvP online: só o anfitrião começa outra rodada
    if (this.pvpDados) { this.revanchePvp(); return; }   // PvP: revanche com os mesmos heróis
    if (this.dev) { this.scene.restart({ heroi: this.heroiId, dev: this.dev }); return; }   // teste de desenvolvedor: recomeça o mesmo teste
    if (this.onlineNormal && this.onlineNormal.convidado) return;   // no Normal online, quem recomeça é o anfitrião
    const s = this.lerMeuSave(), temCp = s && s.partida === this.idPartida;
    this.scene.restart({ heroi: this.heroiId, heroi2: this.heroi2 || undefined, carregar: temCp, partida: this.idPartida, ...this.paramsOnline() });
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
      // Normal online: passa as falas e escolhe quem é o anfitrião ou quem começou a cena (um convidado falando com o Robson, por exemplo)
      const ks = this.onlineNormal ? [...new Set([0, this.contextoPadrao || 0])].map(i => this.dadosJogador(i)).filter(Boolean).map(d => d.teclas) : [this.teclas];
      const aperta = n => ks.some(k => k[n] && J(k[n]));
      if (this.cenaEscolher) { if (aperta('ONE')) this.cenaEscolher(0); else if (aperta('TWO')) this.cenaEscolher(1); else if (aperta('THREE')) this.cenaEscolher(2); else if (aperta('FOUR')) this.cenaEscolher(3); }
      else if (aperta('E') || aperta('SPACE') || aperta('J')) this.avancarCena();
      return false;
    }
    if (this.estado === 'jogando' && this.p.morto) return false;   // 2 jogadores: caído não usa atalhos
    if (this.estado === 'jogando') ['ONE','TWO','THREE'].forEach((n, i) => { if (J(k[n])) this.selecionarSlot(i); });
    if (this.estado === 'jogando' && J(k.Z)) this.usarTecnica();   // Z: técnica especial do herói
    if (this.estado === 'jogando' && J(k.X)) this.faixa('Nenhuma técnica nesse atalho ainda.', 1800);   // X: futuras técnicas
    if (this.estado === 'jogando' && J(k.R)) { this.abrirInventario(); return true; }   // R: mochila e equipamentos
    if (this.estado === 'jogando' && J(k.M)) { this.abrirDiario('mapa'); return true; }   // M: mapa, missões e bestiário
    if (this.estado === 'jogando' && J(k.F)) this.descansarAqui();   // F: descansar onde estiver
    if (this.estado === 'jogando' && k.DASH && J(k.DASH)) this.iniciarDash();   // V: dash na direção em que o herói está virado
    return false;
  }

  // Descanso no campo (tecla F ou botão no celular): 10 s parado.
  descansarAqui(){
    if (this.p.descanso !== null || this.heroiPreso() || this.noBoxe()) return;
    this.interromperCura('Cura interrompida pelo descanso'); this.p.descanso = 0; som('descanso'); this.texto(this.p.x, this.p.y - 56, 'Descansando...', '#ffd34d');
  }
}

Object.assign(Jogo.prototype,
  sistemaTexturas, sistemaMapa, sistemaJogador, sistemaSenkai, sistemaCombate, sistemaInimigos, sistemaChefe, sistemaTutorial, sistemaDialogo, sistemaHud, sistemaMissoes, sistemaPausa, sistemaMacacos, sistemaCenas, sistemaSkinwalker, sistemaProgresso, sistemaSave, sistemaTumulo, sistemaSegredos, sistemaEventos, sistemaDesafios,
  sistemaEquipamentos, sistemaTecnicas, sistemaMinigames, sistemaPortais, sistemaDev, sistemaToque, sistemaLojas, sistemaVila, sistemaConquistas, sistemaMundo, sistemaDiario, sistemaSuperball, sistemaArco, sistemaVilaMapa, sistemaFestival, sistemaCoop, sistemaBots, sistemaReinoCogumelos, sistemaCogumeloRaivoso, sistemaTemporada2, sistemaInteracoes, sistemaHudTransparente, sistemaAldeia, sistemaPorto, sistemaPvp, sistemaOnline, sistemaOnlineNormal, sistemaImpacto, sistemaAmbiente);
