import Phaser from 'phaser';
import { $, tela } from '../util.js';
import { REGRA } from '../regras.js';
import { HEROIS, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';
import { som } from '../audio/efeitos.js';
import { toque } from '../ui/toque.js';

// Modo de 2 jogadores no mesmo computador (presencial).
// O jogo inteiro foi escrito para um herói (this.p, this.h, this.itens...). Em vez de reescrever tudo,
// cada jogador guarda o seu "pacote" de dados e a cena troca o pacote ativo (usar(i)) antes de rodar
// o que é daquele jogador: movimento, ataques, Senkai, técnicas, menus. Os monstros usam o pacote
// do herói que estão perseguindo. Quando nada está acontecendo, o pacote ativo é o do jogador que
// abriu a conversa ou o menu (contextoPadrao); no resto do tempo, o do Jogador 1.
//
// Controles:
//   Jogador 1: W A S D anda · V ataca · B dash · Espaço Senkai · Q cura · E interage · R mochila · F descansa · Z X C técnicas · 1 2 3 itens
//              (mira para onde anda)
//   Jogador 2: setas andam · mouse mira, ataca (esquerdo) e dá dash (direito) · O Senkai · I cura · U interage · P mochila · J descansa
//              · K L Ç técnicas · 8 9 0 itens (ou a roda do mouse)
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// o que é de cada jogador (o resto da cena, como as missões e a história, é do grupo)
const CHAVES = ['p', 'h', 'boneco', 'seta', 'heroiId', 'corSenkai', 'itens', 'slot', 'mochila', 'tipoMochila', 'armaduras', 'vestido',
  'tecnica', 'dashCortante', 'recargaTecnica', 'barreiraK', 'bolaFora', 'nivel', 'xp', 'pontos', 'ouro', 'flechas', '_anda', '_vel', 'teclas', 'gTec', 'arco', 'tFaiscaTec', 'tumulo'];
// o que vai para o save, por herói do Jogador 2
const CHAVES_SAVE = ['nivel', 'xp', 'pontos', 'ouro', 'flechas', 'mochila', 'tipoMochila', 'armaduras', 'vestido', 'tecnica', 'dashCortante'];
export const REVIVER = { tempo: 10, tempoKaiser: 5, raio: 34, vidaVolta: .5 };

// 2 jogadores: dá para desligar a mira pelo mouse no menu de pausa (o ataque vai no inimigo mais perto ou para onde o herói olha)
export const mouseDesligado = () => { try { return localStorage.senkaiMouseOff === '1'; } catch { return false; } };
export const trocarMouse = () => { try { localStorage.senkaiMouseOff = mouseDesligado() ? '0' : '1'; } catch {} };

const falsa = () => ({ isDown: false, _justDown: false });   // tecla que nunca é apertada

export const sistemaCoop = {
  iniciarCoop(heroi2){
    this.coop = !!heroi2; this.jogAtivo = 0; this.contextoPadrao = 0; this.jogadores = null; this.tumulos = [];
    this.idxMouse = 0;   // o mouse é sempre do Jogador 1
    this.gTumulo = this.add.graphics().setDepth(90001);
    $('hud2').classList.remove('on'); $('palco').classList.remove('coop'); $('divisorTela').classList.remove('on');
    if (!this.textures.exists('tumulo')) {   // túmulo de pedra com uma cruz
      const g = this.make.graphics({}, false);
      g.fillStyle(0x5a5a68, 1).fillRoundedRect(4, 4, 24, 30, { tl: 10, tr: 10, bl: 0, br: 0 });
      g.fillStyle(0x8a8a9a, 1).fillRoundedRect(6, 6, 20, 26, { tl: 9, tr: 9, bl: 0, br: 0 });
      g.fillStyle(0x5a5a68, 1).fillRect(14, 10, 4, 14).fillRect(10, 14, 12, 4);
      g.fillStyle(0x4a7a3a, 1).fillRect(0, 32, 32, 4);
      g.generateTexture('tumulo', 32, 36); g.destroy();
    }
    if (!this.coop) return;
    const K = this.input.keyboard, k = c => K.addKey(c);
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const t = this.teclas;
    // Jogador 1: W A S D (ou setas), C ataca, V dash, Z X técnicas, Espaço Senkai, Q cura, E interage, R mochila, F descansa,
    //            1 2 3 itens, B mapa (o M é técnica do Jogador 2), e o mouse
    this.teclasJ1 = { ...t, J: falsa(), ATK: t.C, DASH: t.V, C: falsa(), M: k(KC.B) };
    // Jogador 2: U H J K anda, O ataca, P dash, N M técnicas, vírgula Senkai, ponto agacha, Y cura, I interage, L mochila, T descansa, 8 9 0 itens
    this.teclasJ2 = {
      W: k(KC.U), A: k(KC.H), S: t.J, D: k(KC.K), UP: falsa(), DOWN: falsa(), LEFT: falsa(), RIGHT: falsa(),
      J: k(KC.O), ATK: falsa(), DASH: k(KC.P), SPACE: k(KC.COMMA), Q: k(KC.Y), E: k(KC.I), R: k(KC.L), F: k(KC.T), Z: k(KC.N), X: t.M, C: falsa(),
      ONE: k(KC.EIGHT), TWO: k(KC.NINE), THREE: k(KC.ZERO), M: falsa(), SHIFT: k(KC.PERIOD), FOUR: falsa(), FIVE: falsa(),   // ponto: agachar
    };
    this.teclas = this.teclasJ1;
    this.p.ehJogador = true; this.p.idx = 0;
    $('hud2').classList.add('on'); $('palco').classList.add('coop');
    this.alvoCam = this.add.zone(this.p.x, this.p.y, 1, 1);
    // setas que apontam para o outro jogador: a A aparece na câmera principal; a B, na metade do Jogador 2
    this.setaA = this.add.image(0, 0, 'setaJogador').setDepth(95000).setScale(1.6).setVisible(false);
    this.setaB = this.add.image(0, 0, 'setaJogador').setDepth(95000).setScale(1.6).setVisible(false);
    this.setaA.espelhoNao = this.setaB.espelhoNao = true;   // (setas da borda desta tela: não vão para a tela dos convidados)
    this.cameras.main.ignore(this.setaB);
  },

  // Depois do save (ou do jogo novo) do Jogador 1: monta o Jogador 2 ao lado dele.
  criarJogador2(heroi2, dadosGrupo){
    if (!this.coop) return;
    const p1 = this.p, salvo = dadosGrupo && dadosGrupo[heroi2];
    this.garantirJogadores();
    // dados novos do Jogador 2
    const h = { ...HEROIS[heroi2] };
    if (salvo && salvo.atrib) Object.assign(h, salvo.atrib);
    if (salvo && salvo.skMax) h.sk = salvo.skMax;
    const p = { ...p1, x: p1.x + 36, y: p1.y + 6, vida: h.vida, sk: h.sk, reserva: 0, reservaAtiva: false, st: REGRA.staminaMax, descanso: null,
      empurrao: null, tAtordoado: 0, cortante: null, energizado: false, carga: 0, curaT: 0, veneno: 0, refletir: 0, corteRapido: 0, berserk: 0, preciso: 0, idx: 1, ehJogador: true };
    const cor = COR_SENKAI[SENKAI_DE[heroi2]];
    this.jogadores[1] = { humano: true,
      p, h, heroiId: heroi2, corSenkai: cor, boneco: new HeroiSprite(this, heroi2, p.x, p.y, cor), seta: this.add.image(0, 0, 'seta').setOrigin(.5).setAlpha(.7).setTint(0xffd34d),
      itens: salvo ? (salvo.itens || []).map(id => id ? ITENS[id] : null) : [null, null, null], slot: null,
      mochila: [], tipoMochila: 'bolsa', armaduras: [], vestido: {}, tecnica: false, dashCortante: false, recargaTecnica: 0, barreiraK: null, bolaFora: null,
      nivel: 1, xp: 0, pontos: 0, ouro: p1 ? this.ouro : 0, _anda: false, _vel: 0, teclas: this.teclasJ2,
      gTec: this.add.graphics().setDepth(90000), arco: this.add.graphics().setDepth(90000), tFaiscaTec: 0,
    };
    if (salvo) for (const c of CHAVES_SAVE) if (salvo[c] !== undefined) this.jogadores[1][c] = salvo[c];
    while (this.jogadores[1].itens.length < 3) this.jogadores[1].itens.push(null);
    if (salvo && salvo.tumulo) this.comJogador(1, () => this.mostrarTumulo(salvo.tumulo));   // as moedas do Jogador 2 (src/sistemas/tumulo.js)
    $('h2Nome').textContent = h.nome;
    this.desenharItensJ2();
  },

  garantirJogadores(){ if (!this.jogadores) { this.jogadores = [this.pacote()]; this.jogadores[0].humano = true; this.p.ehJogador = true; this.p.idx = 0; } },

  // pacote com os dados do jogador ativo agora
  pacote(){ const o = {}; for (const c of CHAVES) o[c] = this[c]; return o; },

  // Troca o jogador ativo (todo this.p, this.h, this.itens... passam a ser os dele).
  usar(i){
    if (!this.jogadores || this.jogAtivo === i || !this.jogadores[i]) return;
    const atual = this.jogadores[this.jogAtivo];
    for (const c of CHAVES) atual[c] = this[c];
    const novo = this.jogadores[i];
    for (const c of CHAVES) this[c] = novo[c];
    this.jogAtivo = i;
    if (this.pvpAlvos) this.verAlvosPvp();   // PvP: cada um só enxerga o alvo do outro (src/sistemas/pvp.js)
  },
  // dados de um jogador (atualizados), sem trocar o ativo
  dadosJogador(i){ if (!this.jogadores) return i === 0 ? this : null; return i === this.jogAtivo ? this : this.jogadores[i]; },
  heroisVivos(){ if (!this.jogadores) return [0]; return this.jogadores.map((_, i) => i).filter(i => !this.dadosJogador(i).p.morto && !this.jogadores[i].ausente); },
  humanos(){ return this.jogadores ? this.jogadores.map((j, i) => i).filter(i => !this.jogadores[i].bot) : [0]; },
  ehBot(i = this.jogAtivo){ return !!(this.jogadores && this.jogadores[i] && this.jogadores[i].bot); },

  // O mouse é do Jogador 1 (o Jogador 2 mira no inimigo mais perto ou para onde anda); os aliados do computador não usam.
  // os botões de toque (joystick, bloquear, curar) desta tela valem só para o herói de quem está segurando o celular
  toqueDaqui(){ return !!this.modoCelular && !this.ehBot() && !(this.jogadorRemoto && this.jogadorRemoto()) && (!this.jogadores || this.jogAtivo === 0); },
  usaMouse(){ return !this.modoCelular && !(this.jogadorRemoto && this.jogadorRemoto()) && this.mouseAtivo && !(this.coop && mouseDesligado()) && this.jogAtivo === (this.idxMouse || 0); },

  // Roda um trecho com o jogador i ativo e volta para o anterior.
  comJogador(i, fn){ const antes = this.jogAtivo; this.usar(i); try { return fn(); } finally { this.usar(antes); } },

  // Moedas que vêm do mundo (do chão, de missões) vão para os dois jogadores.
  ganharOuro(n){
    if (!this.jogadores) { this.ouro += n; return; }
    for (const i of this.humanos()) this.dadosJogador(i).ouro += n;
    this.desenharItensJ2();
  },

  // ---------- quadro a quadro ----------
  // Jogador 2: movimento, ações e desenho. (O Jogador 1 roda no fluxo normal da cena.)
  atualizarJogador2(dt){
    if (!this.jogadores) return;
    for (let i = 1; i < this.jogadores.length; i++) {
      this.usar(i);
      if (this.p.morto || this.jogadores[i].ausente) continue;   // ausente: fora da cena (o Yone apanhando dos guardas)
      if (this.jogadores[i].bot) { this.atualizarBot(dt); continue; }   // aliado do computador (src/sistemas/bots.js)
      this.lerAcoesJogador(); this.atualizarJogador(dt); this.atualizarSenkai(dt); this.atualizarTecnicas(dt);
      this.desenharJogador(dt); this.atualizarInteracao(i);
      // se o Jogador 2 abriu uma conversa, um menu ou um treino, ele continua ativo até aquilo acabar
      if (this.estado !== 'jogando' || this.scene.isPaused()) { this.contextoPadrao = i; return; }
    }
    this.usar(0);
  },

  // atalhos de cada jogador (itens, técnica, mochila, descanso)
  lerAcoesJogador(){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    if (this.estado !== 'jogando') return;
    ['ONE', 'TWO', 'THREE'].forEach((n, i) => { if (J(k[n])) this.selecionarSlot(i); });
    if (J(k.Z)) this.usarTecnica();
    if (J(k.X)) this.faixa('Nenhuma técnica nesse atalho ainda.', 1800);
    if (J(k.F)) this.descansarAqui();
    if (k.DASH && J(k.DASH)) this.iniciarDash();
    if (J(k.R)) { this.contextoPadrao = this.jogAtivo; this.abrirInventario(); }
  },

  // Câmera: com os dois perto, uma câmera só, no meio deles. Quando se afastam, a tela se divide ao meio
  // (estilo jogos da Lego): a metade esquerda segue o Jogador 1 e a direita, o Jogador 2.
  atualizarCameraCoop(){
    if (!this.coop || !this.jogadores) return;
    const cam = this.cameras.main, a = this.dadosJogador(0).p, b = this.dadosJogador(1).p;
    const umSo = a.morto || b.morto || this.estado !== 'jogando' || this.descansandoFogo;
    const W = this.scale.width, H = this.scale.height, z = this.zoomBase;
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    // divide quando um deles chegaria perto da borda; junta de novo com folga (para não ficar piscando)
    const longe = dx > W/z*.62 || dy > H/z*.62, perto = dx < W/z*.45 && dy < H/z*.45;
    if (!this.telaDividida && longe && !umSo) this.dividirTela(true);
    else if (this.telaDividida && (perto || umSo)) this.dividirTela(false);
    if (this.telaDividida) return;
    const vivos = [a, b].filter(p => !p.morto), ps = vivos.length ? vivos : [a];
    const xs = ps.map(p => p.x), ys = ps.map(p => p.y);
    this.alvoCam.setPosition((Math.min(...xs) + Math.max(...xs))/2, (Math.min(...ys) + Math.max(...ys))/2);
    if (this.estado === 'jogando' && cam._follow !== this.alvoCam) cam.startFollow(this.alvoCam, true, .12, .12);
  },

  dividirTela(sim){
    const cam = this.cameras.main, W = this.scale.width, H = this.scale.height;
    this.telaDividida = sim;
    $('divisorTela').classList.toggle('on', sim);
    if (sim) {
      cam.setViewport(0, 0, Math.floor(W/2), H);
      cam.startFollow(this.dadosJogador(0).boneco.c, true, .12, .12);
      this.cam2 = this.cameras.add(Math.ceil(W/2), 0, Math.floor(W/2), H).setZoom(cam.zoom).setBackgroundColor('#0a141a');
      this.cam2.ignore(this.setaA);
      if (cam._bounds) this.cam2.setBounds(cam._bounds.x, cam._bounds.y, cam._bounds.width, cam._bounds.height);
      this.cam2.startFollow(this.dadosJogador(1).boneco.c, true, .12, .12);
      this.cam2.centerOn(this.dadosJogador(1).p.x, this.dadosJogador(1).p.y);
    } else {
      if (this.cam2) { this.cameras.remove(this.cam2); this.cam2 = null; }
      cam.setViewport(0, 0, W, H);
      cam.startFollow(this.alvoCam, true, .12, .12);
    }
    this.visaoTumulos();   // com a tela dividida, cada metade só mostra o túmulo do seu jogador
  },

  // Setas na borda da tela apontando para o outro jogador:
  //   tela dividida: em cada metade, uma seta para o parceiro (azul = vivo, vermelho = estado crítico);
  //   tela inteira (um caiu): uma seta preta para o túmulo, quando ele está fora da tela.
  atualizarSetasCoop(){
    // Normal online: cada um anda pelo mapa com a própria tela; uma seta na borda mostra onde estão os amigos
    if (this.onlineNormal) {
      const mostrar = this.estado === 'jogando' || this.estado === 'dialogo';
      const alvos = mostrar ? this.jogadores.map((j, i) => ({ j, d: this.dadosJogador(i) })).filter(o => o.j.remoto && !o.d.p.morto).map(o => ({ x: o.d.p.x, y: o.d.p.y, cor: o.d.corSenkai })) : [];
      this.setasAmigos(alvos);
    }
    if (!this.coop || !this.jogadores) return;
    const a = this.dadosJogador(0).p, b = this.dadosJogador(1).p, cor = q => q.reservaAtiva || q.vida < REGRA.vidaCritica ? 0xff4646 : 0x4da3ff;
    const mostrar = this.estado === 'jogando' || this.estado === 'dialogo';
    if (this.telaDividida && mostrar) {
      this.posicionarSeta(this.setaA, this.cameras.main, b, cor(b));
      this.posicionarSeta(this.setaB, this.cam2, a, cor(a));
      return;
    }
    this.setaB.setVisible(false);
    const t = this.tumulos.find(t => true);
    if (t && mostrar) this.posicionarSeta(this.setaA, this.cameras.main, t, 0x34343c); else this.setaA.setVisible(false);
  },
  // setas na borda da tela apontando para cada amigo fora dela (anfitrião e convidados do Normal online)
  setasAmigos(alvos){
    const pool = this.setasGrupo || (this.setasGrupo = []), cam = this.cameras.main;
    alvos.forEach((a, i) => {
      let s = pool[i];
      if (!s || !s.scene) { s = pool[i] = this.add.image(0, 0, 'setaJogador').setDepth(95000).setVisible(false); s.espelhoNao = true; }
      this.posicionarSeta(s, cam, a, a.cor || 0xffd34d);
      if (s.visible) s.setAlpha(.85);
    });
    for (let i = alvos.length; i < pool.length; i++) pool[i].setVisible(false);
  },

  // Põe a seta na borda da câmera, na direção do alvo (some se o alvo já aparece na tela).
  posicionarSeta(seta, cam, alvo, cor){
    if (!cam) { seta.setVisible(false); return; }
    const v = cam.worldView, cx = v.centerX, cy = v.centerY, m = 34*tela.escala/cam.zoom;
    const dentro = alvo.x > v.x + m && alvo.x < v.right - m && alvo.y - 20 > v.y + m && alvo.y < v.bottom - m;
    if (dentro) { seta.setVisible(false); return; }
    const dx = alvo.x - cx, dy = alvo.y - 16 - cy, hw = v.width/2 - m, hh = v.height/2 - m;
    const k = Math.min(Math.abs(dx) > 1e-6 ? hw/Math.abs(dx) : Infinity, Math.abs(dy) > 1e-6 ? hh/Math.abs(dy) : Infinity);
    const pulso = 1 + Math.sin(this.agora*6)*.08;
    seta.setVisible(true).setTint(cor).setPosition(cx + dx*k, cy + dy*k).setRotation(Math.atan2(dy, dx) + Math.PI/2).setScale(1.6*tela.escala/cam.zoom*pulso);
  },

  // A tela mudou de tamanho: refaz a divisão.
  refazerDivisao(){ if (this.telaDividida) { this.dividirTela(false); this.dividirTela(true); } },

  // Câmera de quem está jogando agora (para a mira do mouse do Jogador 2 na tela dividida).
  cameraDoJogador(){ return this.telaDividida && this.jogAtivo === 1 && this.cam2 ? this.cam2 : this.cameras.main; },

  // Se um herói foi levado para outro lugar (cutscene, portal, checkpoint), o outro vai junto.
  juntarJogadores(forcar){
    if (!this.jogadores) return;
    const a = this.dadosJogador(0).p;
    for (let i = 1; i < this.jogadores.length; i++) {
      const d = this.dadosJogador(i), b = d.p; if (b.morto) continue;
      if (d.bot && this.modoAliados === 'parado' && !forcar) continue;
      if (this.jogadores[i].ausente) continue;   // aliados esperando no checkpoint
      const outraArea = (a.x >= 150*32) !== (b.x >= 150*32), limite = d.bot ? 650 : 2400;
      // Normal online: cada um tem a própria tela, então ninguém é puxado por estar longe ou por uma cena começar
      // (só quando o grupo muda de lugar de vez, como num portal)
      if (this.jogadores[i].remoto && !outraArea) continue;
      // aliado do computador que saiu da tela (com uma folga) é teleportado para perto do líder
      const v = this.cameras.main.worldView, foraDaTela = d.bot && !this.telaDividida && v.width > 0 && !(this.ehAldeia && this.ehAldeia()) &&   // (na aldeia, os aliados vão longe salvar o Kaiser e o Yone)
         (b.x < v.x - 30 || b.x > v.right + 30 || b.y < v.y - 30 || b.y > v.bottom + 60);
      if (!forcar && !outraArea && !foraDaTela && Math.hypot(a.x - b.x, a.y - b.y) < limite) continue;
      if (!forcar && !outraArea && this.invasao && !this.invasao.fim) continue;   // batalha do museu: cada um fica no seu duelo, sem teleporte
      let ok = false;
      for (const raio of [44, 70, 24]) for (let k = 0; k < 8 && !ok; k++) {
        const ang = i*1.3 + k*Math.PI/4; b.x = a.x + Math.cos(ang)*raio; b.y = a.y + Math.sin(ang)*raio*.7;
        ok = !this.bloqueado(b.x, b.y, b.r);
      }
      if (!ok) { b.x = a.x; b.y = a.y; }
      b.kx = b.ky = 0; b.ux = b.x; b.uy = b.y; b.andandoFila = false;
      if (d.bot && !forcar) { this.particulas.setParticleTint(d.corSenkai); this.particulas.explode(8, b.x, b.y - 20); }
      d.boneco.c.setPosition(b.x, b.y);
    }
  },

  // Fogueira: se o outro herói está perto do fogo quando um descansa, ele descansa junto.
  descansarParceiro(fx, fy){
    for (let i = 0; i < this.jogadores.length; i++) if (i !== this.jogAtivo) this.descansarUm(this.dadosJogador(i), fx, fy);
  },
  descansarUm(outro, fx, fy){
    const q = outro.p;
    if (q.morto || Math.hypot(q.x - fx, q.y - fy) > 150) return;
    q.vida = outro.h.vida; q.sk = outro.h.sk; q.reservaAtiva = false; q.reserva = 0; q.tCritSk = 0; q.st = REGRA.staminaMax; q.descanso = null; q.veneno = 0;
    this.time.delayedCall(1200, () => { this.texto(q.x, q.y - 56, 'Descansou junto!', '#ffd34d'); this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(14, q.x, q.y - 20); });
  },

  // ---------- túmulo e reviver ----------
  // O herói caiu, mas o outro ainda está de pé: vira um túmulo até alguém reviver (segurando interagir em cima dele).
  cairJogador(motivo){
    const p = this.p;
    som('tumulo'); p.morto = true; p.vida = 0; p.descanso = null; p.carga = 0; p.curaT = 0; p.dashT = 0; p.empurrao = null;
    const bot = this.ehBot(), perda = !bot && this.ouro > 0 ? Math.ceil(this.ouro*.2) : 0;   // perde moedas a cada morte (itens só quando o grupo todo cai)
    this.ouro -= perda;
    this.boneco.c.setVisible(false); this.seta.setVisible(false); this.arco.clear(); this.gTec.clear();
    if (this.jogAtivo === 0 && this.gVidaHost && this.gVidaHost.scene) this.gVidaHost.clear();   // (barrinha de vida do anfitrião no online)
    const t = this.add.image(p.x, p.y + 2, 'tumulo').setOrigin(.5, 1).setDepth(p.y);
    this.tumulos.push({ idx: this.jogAtivo, x: p.x, y: p.y, spr: t, progresso: 0 });
    this.particulas.setParticleTint(0x9aa0b0); this.particulas.explode(16, p.x, p.y - 10);
    this.faixa(bot ? `${this.h.nome} caiu! ${this.heroiId === 'kaiser' ? 'Alguém do grupo vai levantar ele.' : 'O Kaiser vai levantar ele.'}`
      : `${this.h.nome} caiu! ${motivo} ${perda ? `(-${perda} moedas) ` : ''}Fique em cima do túmulo segurando o botão de interagir para reviver.`, 5000);
    som('morte'); this.desenharItensJ2();
  },

  // Um herói vivo em cima do túmulo, segurando interagir, revive o outro (10 s; o Kaiser leva 5 s).
  atualizarTumulos(dt){
    const g = this.gTumulo; if (g) g.clear();
    if (!this.tumulos || !this.tumulos.length) return;
    for (let k = this.tumulos.length - 1; k >= 0; k--) {
      const t = this.tumulos[k];
      let ajudando = null;
      for (const i of this.heroisVivos()) {   // jogador segurando interagir, ou aliado do computador revivendo
        const d = this.dadosJogador(i);
        const segura = d.teclas.E.isDown || (i === 0 && this.modoCelular && toque.interagir);   // (no celular: segurando o botão Interagir)
        if (Math.hypot(d.p.x - t.x, d.p.y - t.y) < REVIVER.raio && (d.bot ? d.p.revivendo === t : segura)) ajudando = d;
      }
      if (!ajudando) { t.progresso = Math.max(0, t.progresso - dt); continue; }
      const total = ajudando.heroiId === 'kaiser' ? REVIVER.tempoKaiser : REVIVER.tempo;
      t.progresso += dt;
      if (g) { g.lineStyle(5, 0x0b141a, .8).strokeCircle(t.x, t.y - 46, 12); g.lineStyle(4, 0x8dff9a, 1).beginPath().arc(t.x, t.y - 46, 12, -Math.PI/2, -Math.PI/2 + t.progresso/total*Math.PI*2).strokePath(); }
      if (t.progresso >= total) { this.reviver(t); this.tumulos.splice(k, 1); }
    }
  },

  reviver(t){
    const d = this.dadosJogador(t.idx), p = d.p;
    p.morto = false; p.vida = Math.round(d.h.vida*REVIVER.vidaVolta); p.sk = Math.max(p.sk, d.h.sk*.5); p.reservaAtiva = false; p.reserva = 0;
    p.invul = 2; p.x = t.x; p.y = t.y; som('reviver');
    t.spr.destroy();
    d.boneco.c.setVisible(true).setPosition(p.x, p.y); d.seta.setVisible(true);
    this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(24, p.x, p.y - 20); som('cura');
    this.faixa(`${d.h.nome} voltou para a luta!`, 2500);
  },

  // ---------- HUD do Jogador 2 ----------
  atualizarHudJ2(){
    if (!this.coop || !this.jogadores) return;
    const d = this.dadosJogador(1), p = d.p, h = d.h;
    this.hud('b2Vida', 'w', Math.max(0, p.vida/h.vida*100));
    this.hud('t2Vida', 't', p.morto ? 'caiu' : `${Math.ceil(p.vida)}/${h.vida}`);
    const sk = p.reservaAtiva ? p.reserva : p.sk;
    this.hud('b2Sk', 'w', Math.max(0, sk/h.sk*100)); this.hud('t2Sk', 't', `${Math.round(sk*10)/10}/${h.sk}`);
    this.hud('b2St', 'w', p.st/REGRA.staminaMax*100);
    this.hud('l2Nivel', 't', `Nível ${d.nivel}`); this.hud('t2Ouro', 't', d.ouro);
    this.hud('linha2Sk', 'd', this.senkai ? '' : 'none');
    this.atualizarAtalhosJ2();
  },

  desenharItensJ2(){
    if (!this.coop || !this.jogadores || !this.jogadores[1]) return;
    const d = this.dadosJogador(1);
    document.querySelectorAll('#itens2 .slot').forEach((el, i) => {
      const it = d.itens[i];
      el.classList.toggle('sel', d.slot === i && !!it);
      const img = el.querySelector('img'); img.src = it ? it.icone : ''; img.style.visibility = it ? 'visible' : 'hidden';
    });
    $('t2Ouro').textContent = d.ouro;
  },

  // ---------- save ----------
  // O save é do Jogador 1. O Jogador 2 fica guardado dentro dele, por herói (assim dá para trocar de herói da próxima vez).
  dadosSaveJ2(){
    if (!this.coop || !this.jogadores || !this.jogadores[1]) return null;
    const d = this.dadosJogador(1), o = {};
    for (const c of CHAVES_SAVE) o[c] = d[c];
    o.itens = d.itens.map(it => it && it.id); o.atrib = { F: d.h.F, I: d.h.I, V: d.h.V, C: d.h.C }; o.skMax = d.h.sk;
    o.tumulo = this.dadosTumulo(d.tumulo);
    return { heroi: d.heroiId, dados: o };
  },
};
