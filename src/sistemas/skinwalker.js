import { som } from '../audio/efeitos.js';
import Phaser from 'phaser';
import { $, fmt , recorteReal } from '../util.js';
import { T, ROXA } from '../mundo/constantes.js';
import { MONSTROS } from '../dados/monstros.js';
import { VISUAL, HEROIS, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { REGRA } from '../regras.js';
import { CHECKPOINTS } from './save.js';
import { HeroiSprite, HEROIS_HD } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';

// Laboratório do mundo roxo: o baú com o grimório, o homem quase morto e o chefe da dimensão, o skinwalker.
// O skinwalker copia o herói e se transforma em qualquer criatura que já apareceu no jogo,
// assumindo as características dela (velocidade, dano, bote, veneno, bananas, ataques do lobisomem).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const SW = {
  vida: 420,
  trocaForma: [7, 10],     // segundos entre uma transformação e outra
  // criaturas e heróis que ele imita (o herói que está jogando vira a 'copia')
  formas: ['copia', 'lobo', 'loboAlfa', 'golem', 'cobra', 'macaco', 'rato', 'aranha', 'lobisomem', 'xeno', 'gatovei', 'kaiser', 'lucas', 'yone'],
  quimeraEm: .2,           // abaixo de 20% da vida: vira a quimera
  multVel: .64,            // ele é 36% mais lento que a criatura copiada (20% dele + 20% de todos os chefes): andar, bote, investida, rolagem
  transformacao: .8,       // segundos flutuando durante a transformação
  lentos: { cobra: 1.9, rato: 1.6, aranha: 1.7 },   // formas lentas andam mais rápido (compensa o multVel)
  // arma de cada herói copiado (a do Robson ou a do festival); a cópia do jogador usa a arma que ele tiver na mão
  armas: { xeno: 'adagasDuplas', lucas: 'espadaEnferrujada', gatovei: 'superball', yone: 'marretaYone', kaiser: 'duasEspadas' },
  regenAbaixo: .5, regenAte: .7, regenPorSeg: .025,   // a quimera se cura 2,5% da vida por segundo
  // técnicas das cópias de heróis: mais fracas que as do jogador (senão a luta fica impossível)
  copia: { intervaloTecnica: [10, 14], intervaloDash: [5.5, 7.5], atordoaDash: .5,
           refletir: 1.8, refletirPct: 1,                  // Xeno: reflete o golpe inteiro, por um pouco menos de tempo
           barreira: 3, prendeBarreira: .8,                  // Kaiser: barreira de 3 s; prende o herói por 0,8 s
           bolaVel: 280, bolaDano: .8,                       // Gatovei: superball mais lenta (dá para desviar) e mais fraca
           corteRapido: 3, alcanceCorte: 16,                 // Lucas: alcance um pouco maior por 3 s
           berserk: 4, berserkVel: 1.35, berserkDano: 1.3 }, // Yone: +35% de velocidade e +30% de dano por 4 s   // só na quimera: abaixo de 50%, recupera 5% por segundo até 70%
  nomes: { copia: 'você', lobo: 'Lobo', loboAlfa: 'Lobo alfa', golem: 'Golem', cobra: 'Cobra', macaco: 'Macaco', rato: 'Rato radioativo', aranha: 'Aranha', lobisomem: 'Lobo Gigante' },
};

export const COPIA_SW = SW.copia;

// O que está escrito no grimório (dá para ler depois de derrotar o skinwalker).
const PAGINAS_GRIMORIO = [
  'Dia 1. O portal roxo se abriu de novo. Do outro lado, uma criatura que copia a forma de quem olha para ela.',
  'Dia 9. Chamamos de skinwalker. Ele vira lobo, macaco, cobra, até golem... e vira a gente. Copia até a arma que seguramos.',
  'Dia 14. Descobri que este livro guarda Senkai. Quando o skinwalker chega perto, as páginas brilham e devolvem a força a quem o segura.',
  'Dia 20. Ele pegou os outros. Se alguém achar este livro: não lute sozinho. E não acredite em ninguém que tenha o seu rosto.',
];

export const sistemaSkinwalker = {
  iniciarLaboratorio(){
    this.temGrimorio = false; this.bauAberto = false; this.moribundoVisto = false;
    this.swIniciado = false; this.swDerrotado = false; this.livro = null; this.avisoGrimorio = false; this.livroLido = false;
    this.lutaSW = false; this.resgate = false; this.semMorte = false;
    // código da porta do skinwalker: 4 números sorteados a cada jogo novo (fica no save)
    if (!this.codigoLab) this.codigoLab = Array.from({ length: 4 }, () => Math.floor(Math.random()*10)).join('');
    this.bilhetesLab = this.bilhetesLab || [];
    // o homem quase morto, caído no salão central
    const M = ROXA.moribundo, x = M.x*T + 16, y = M.y*T + 16;
    const sangue = this.add.graphics().setDepth(y - 2);
    sangue.fillStyle(0x7a0f1c, .85).fillEllipse(x + 4, y + 2, 46, 18).fillEllipse(x + 22, y + 8, 14, 6);
    this.moribundo = new HeroiSprite(this, 'cientista', x, y, 0xffffff);
    this.moribundo.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 });
    this.moribundo.c.setAngle(-90).setDepth(y);
    this.moribundo.corpo.setTint(0xd8c8c8);
  },

  // ---------- baú ----------
  abrirBau(it){
    { const _i = this.interativos.indexOf(it); if (_i >= 0) this.interativos.splice(_i, 1); }
    this.bau.setFrame(1); this.bauAberto = true; som('bau');
    this.rodarCena(async c => {
      await c.espera(300);
      await c.fala(this.h.nome, 'Só tem um livro velho aqui dentro... Parece muito antigo. Melhor levar.');
      this.temGrimorio = true; this.receberItem('grimorio', true); this.conquistar('grimorio');
      this.texto(this.p.x, this.p.y - 60, 'Você guardou o livro velho', '#ffe9a8');
      this.salvar();
    });
  },

  // ---------- porta do salão leste: 4 números espalhados pelo laboratório + o livro ----------
  montarPortaLab(){
    const P = ROXA.porta, x = ROXA.paredeB*T;
    const imgs = [];
    for (let y = P[0]*T + 20; y <= (P[1] + 1)*T; y += 36) imgs.push(this.add.image(x, y, 'barreira').setOrigin(.5, 1).setDepth(y).setTint(0x8f9bb0));
    const obst = { ret: true, x1: x - 30, x2: x + 30, y1: P[0]*T - 12, y2: (P[1] + 1)*T + 26 };
    this.obstaculos.push(obst);
    this.portaLab = { imgs, obst };
    const Pn = ROXA.painel, px = Pn.x*T, py = Pn.y*T;
    this.painelLabSpr = this.add.image(px, py, 'painelLab').setOrigin(.5, 1).setDepth(py);
    this.interativos.push({ tipo: 'painelLab', x: px, y: py + 40, raio: 56 });
    this.bilhetesSpr = ROXA.bilhetes.map((b, i) => {
      const bx = b.x*T + 16, by = b.y*T + 16, spr = this.add.image(bx, by, 'bilhete').setDepth(by - 20).setAngle((i*37) % 30 - 15);
      const it = { tipo: 'bilhete', i, x: bx, y: by, raio: 40, spr };
      this.interativos.push(it); return it;
    });
  },

  // Ao carregar o save: tira os papéis já pegos e abre a porta se ela já foi aberta.
  ajustarLabDoSave(){
    this.bilhetesLab = this.bilhetesLab || [];
    for (const it of this.bilhetesSpr || []) if (this.bilhetesLab.includes(it.i)) { it.spr.destroy(); this.interativos = this.interativos.filter(o => o !== it); }
    if (this.portaLabAberta || this.drConcluida) this.abrirPortaLab(true);
  },

  pegarBilhete(it){
    this.interativos = this.interativos.filter(o => o !== it); it.spr.destroy(); som('menu');
    this.bilhetesLab = [...new Set([...(this.bilhetesLab || []), it.i])];
    const n = this.codigoLab[it.i], ord = ['primeiro', 'segundo', 'terceiro', 'quarto'][it.i];
    this.rodarCena(async c => {
      await c.fala(this.h.nome, `Um papel amassado... Está escrito: "${ord} número: ${n}".`);
      if (this.bilhetesLab.length === 4) await c.fala(this.h.nome, `Achei os quatro: ${this.codigoLab.split('').join(' ')}. Deve ser o código daquela porta trancada.`);
      else await c.fala(this.h.nome, `Já tenho ${this.bilhetesLab.length} de 4. Deve ter mais papéis assim pelo laboratório.`);
    });
    this.salvar && this.salvar();
  },

  abrirPortaLab(silencioso){
    if (!this.portaLab) return;
    const { imgs, obst } = this.portaLab; this.portaLab = null; this.portaLabAberta = true;
    const i = this.obstaculos.indexOf(obst); if (i >= 0) this.obstaculos.splice(i, 1);
    this.interativos = this.interativos.filter(o => o.tipo !== 'painelLab');
    if (silencioso) { imgs.forEach(b => b.destroy()); return; }
    imgs.forEach((b, k) => this.tweens.add({ targets: b, y: b.y + 40, alpha: 0, duration: 450, delay: k*80, onComplete: () => b.destroy() }));
    this.cameras.main.shake(400, .006); som('portal');
  },

  usarPainelLab(){
    const nome = this.h.nome, achados = this.bilhetesLab || [];
    if (this.jogadorRemoto && this.jogadorRemoto()) { this.texto(this.p.x, this.p.y - 56, 'Só o anfitrião mexe no painel', '#9fb8bf'); return; }
    if (!this.temGrimorio) {
      this.rodarCena(async c => {
        await c.fala(nome, 'Uma porta trancada. O painel tem quatro visores de números... e um encaixe com o formato de um livro.');
        await c.fala(nome, achados.length ? `Os números eu vou achando (${achados.length} de 4). Mas e o livro?` : 'Preciso achar os números... e um livro que caiba aqui.');
      });
      return;
    }
    // teclado de código (4 dígitos)
    if (!this.onlineNormal) this.scene.pause(); this.inicioMenu = performance.now(); this.minigameAberto = true;
    const caixa = document.createElement('div'); caixa.id = 'painelCodigo';
    const dica = [0, 1, 2, 3].map(k => achados.includes(k) ? this.codigoLab[k] : '?').join(' ');
    caixa.innerHTML = `<div class="pc"><h3>Painel da porta</h3><p>O livro encaixou. Agora falta o código.</p><div class="pcDig">${[0, 1, 2, 3].map(k => `<div><button data-k="${k}" data-d="1">▲</button><b id="pcD${k}">0</b><button data-k="${k}" data-d="-1">▼</button></div>`).join('')}</div>
      <p class="pcDica">Papéis achados: ${dica}</p><p id="pcMsg"></p><div class="pcBot"><button class="btn" id="pcOk">Abrir (Enter)</button><button class="btn" id="pcSair">Sair (Esc)</button></div><small>Digite os números no teclado ou use as setas.</small></div>`;
    document.getElementById('palco').appendChild(caixa);
    const dig = [0, 0, 0, 0]; let pos = 0;
    const mostrar = () => dig.forEach((d, k) => { const el = document.getElementById('pcD' + k); el.textContent = d; el.classList.toggle('sel', k === pos); });
    const fechar = () => {
      window.removeEventListener('keydown', tecla, true); caixa.remove(); this.minigameAberto = false; this.fecharMinigame = null;
      const pausa = (performance.now() - this.inicioMenu)/1000; this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa;
      this.input.keyboard.resetKeys(); this.scene.resume();
    };
    const tentar = () => {
      if (dig.join('') === this.codigoLab) { fechar(); this.abrirPortaLab(); this.faixa('A porta se abriu!', 3000); this.salvar && this.salvar(); }
      else { document.getElementById('pcMsg').textContent = 'Código errado. A porta não se mexe.'; som('falhou'); caixa.querySelector('.pc').classList.remove('treme'); void caixa.offsetWidth; caixa.querySelector('.pc').classList.add('treme'); }
    };
    const tecla = ev => {
      ev.preventDefault(); ev.stopPropagation();
      if (/^[0-9]$/.test(ev.key)) { dig[pos] = +ev.key; pos = Math.min(3, pos + 1); }
      else if (ev.key === 'Backspace' || ev.key === 'ArrowLeft') pos = Math.max(0, pos - 1);
      else if (ev.key === 'ArrowRight') pos = Math.min(3, pos + 1);
      else if (ev.key === 'ArrowUp') dig[pos] = (dig[pos] + 1) % 10;
      else if (ev.key === 'ArrowDown') dig[pos] = (dig[pos] + 9) % 10;
      else if (ev.key === 'Enter') { tentar(); return; }
      else if (ev.key === 'Escape') { fechar(); return; }
      mostrar();
    };
    window.addEventListener('keydown', tecla, true); this.fecharMinigame = fechar;
    caixa.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.k; pos = k; dig[k] = (dig[k] + +b.dataset.d + 10) % 10; mostrar(); }));
    caixa.querySelector('#pcOk').addEventListener('click', tentar);
    caixa.querySelector('#pcSair').addEventListener('click', fechar);
    mostrar();
  },

  // ---------- o homem quase morto ----------
  cenaMoribundo(){
    this.moribundoVisto = true;
    const nome = this.h.nome, quem = 'Homem ferido';
    this.rodarCena(async c => {
      await c.fala(quem, 'Ei... você... não... não siga em frente...');
      await c.fala(quem, 'Tem uma coisa... lá no leste. Ela imita... tudo o que vê.');
      await c.fala(quem, 'Se quiser viver... volte. Volte enquanto pode...');
      await c.fala(nome, 'Voltar? Eu nem sei como sair daqui. Vou seguir em frente.');
      await c.fala(quem, '...');
    });
  },

  // Gatilhos do laboratório (chamado a cada quadro no mundo roxo).
  atualizarLaboratorio(){
    if (this.drConcluida) return;   // depois do resgate, o laboratório fica livre (a revanche é pelo pilar)
    const p = this.p, M = ROXA.moribundo;
    if (!this.moribundoVisto && Math.hypot(p.x - (M.x*T + 16), p.y - (M.y*T + 16)) < 120) { this.cenaMoribundo(); return; }
    if (!this.swIniciado && p.x > (ROXA.paredeB + 1.2)*T) {
      if (!this.temGrimorio) {   // sem o livro, algo segura o herói na porta
        p.x = (ROXA.paredeB - .8)*T;
        if (!this.avisoGrimorio) { this.avisoGrimorio = true; this.faixa('Algo te impede de seguir... Parece que você deixou alguma coisa para trás.', 4000); }
      } else this.cenaSkinwalker();
    }
    // herói em estado crítico contra a quimera, ou a quimera morreu: aparece Aquele Cara Lá (e depois o Robson)
    if (this.semMorte && !this.resgate && this.estado === 'jogando') {
      if (this.swDerrotado && this.agora - (this.tMorteSW || 0) > 1.8) { this.cenaResgate(true); return; }
      if (!this.swDerrotado && this.critico()) { this.cenaResgate(false); return; }
    }
    // dica: se o herói ainda não pegou o livro, lembra dele aos 12 s de luta e depois a cada 30 s
    if (this.lutaSW && this.livro && !this.livro.pego && this.agora >= this.proximaDicaLivro) {
      this.proximaDicaLivro = this.agora + 30;
      this.faixa('O livro está brilhando... talvez você devesse pegá-lo.', 3500);
    }
    // pegar o livro brilhante durante a luta
    if (this.livro && !this.livro.pego && Math.hypot(p.x - this.livro.x, p.y - this.livro.y) < 26) this.cenaLivro();
  },

  // ---------- a luta ----------
  cenaSkinwalker(){
    this.swIniciado = true;
    const S = ROXA.sw, p = this.p, nome = this.h.nome;
    this.arenaC = { x: S.centro.x*T, y: S.centro.y*T + 16 };   // usado pelo pulo da forma de lobisomem
    this.fecharPortaSW();
    // o grupo todo entra junto (no online, quem ficou para trás não fica trancado do lado de fora)
    if (this.jogadores) {
      const outros = this.jogadores.map((j, i) => i).filter(i => i !== this.jogAtivo && !this.jogadores[i].ausente && !this.dadosJogador(i).p.morto);
      outros.forEach((i, k) => {
        const d = this.dadosJogador(i);
        d.p.x = (ROXA.paredeB + 1.6)*T; d.p.y = S.centro.y*T + 16 + (k - (outros.length - 1)/2)*38; d.p.kx = d.p.ky = 0;
        d.boneco.c.setPosition(d.p.x, d.p.y);
      });
    }
    const e = this.criarSkinwalker((S.centro.x + 3)*T, S.centro.y*T + 16);
    this.rodarCena(async c => {
      await c.andarHeroi((ROXA.paredeB + 3)*T, S.centro.y*T + 16, 80);
      p.ang = Math.atan2(e.y - p.y, e.x - p.x); this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
      await c.espera(600);
      await c.fala(nome, 'Quem... quem é você?');
      await c.fala('???', 'Eu sou você.');
      // a boca gigante se abre no rosto da cópia
      const boca = this.add.image(e.x, e.y - 34, 'bocaSW').setScale(0).setDepth(e.y + 5);   // no lugar do rosto
      this.tweens.add({ targets: boca, scale: .85, duration: 450, ease: 'Back.easeOut' });
      this.cameras.main.shake(700, .014); this.cameras.main.flash(200, 120, 0, 10);
      this.texto(e.x, e.y - 80, 'GRAAAAAH!', '#ff4d6d'); som('rugido');
      await c.espera(1000);
      await c.fala(nome, 'Isso não é uma pessoa... É um skinwalker!');
      // o herói, por instinto, arremessa o livro velho
      this.tirarItem('grimorio');
      const livro = this.add.image(p.x, p.y - 20, 'grimorio').setDepth(90002).setScale(1.3);
      this.tweens.add({ targets: livro, x: e.x - 10, y: e.y - 30, angle: 720, duration: 450 });
      await c.espera(500);
      this.texto(e.x, e.y - 70, '...', '#c9d4d8');
      const lx = (p.x + e.x)/2 + 10, ly = (p.y + e.y)/2 + 14;
      this.tweens.add({ targets: livro, x: lx, y: ly, angle: 900, duration: 420, ease: 'Quad.easeIn' });
      await c.espera(500);
      livro.destroy();
      this.livroNoChao(lx, ly);
      await c.espera(900);
      await c.fala(nome, 'Nem fez cócegas... Mas o livro... está brilhando?');
      this.tweens.add({ targets: boca, alpha: 0, scale: .6, duration: 400, onComplete: () => boca.destroy() });
      e.fase = null; e.tForma = 6; this.lutaSW = true; this.proximaDicaLivro = this.agora + 12; this.ondaDeChoque(e);   // o skinwalker não morre; o herói só fica imortal quando ele vira quimera
      this.chefe = e; $('nomeChefe').textContent = 'Skinwalker (forma: você)'; $('chefe').classList.add('on');
      this.faixa('O Skinwalker ataca!', 2500);
      $('missao').textContent = 'Derrote o Skinwalker';
    });
  },

  livroNoChao(x, y){
    const luz = this.add.image(x, y, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe066).setDepth(y - 1).setScale(.7);
    const spr = this.add.image(x, y, 'livroAberto').setOrigin(.5, .7).setDepth(y);
    this.tweens.add({ targets: luz, scale: 1, alpha: .6, duration: 700, yoyo: true, repeat: -1 });
    const brilho = this.add.particles(x, y - 6, 'faisca', { speedY: { min: -50, max: -20 }, speedX: { min: -10, max: 10 }, lifespan: 1100, frequency: 120,
      scale: { start: .4, end: 0 }, tint: [0xffe066, 0xfff4b0] }).setDepth(y + 1);
    this.livro = { x, y, spr, luz, brilho, pego: false };
  },

  // Usar o grimório (segurar e atacar). Antes do skinwalker, as páginas estão em branco.
  // Se o livro ainda brilha (o herói não o pegou na luta), dá o Senkai extra; depois disso, dá para ler as páginas.
  lerLivro(i){
    const p = this.p, it = this.itens[i], nome = this.h.nome;
    if (!this.swDerrotado && !this.drConcluida) { this.texto(p.x, p.y - 56, 'As páginas estão em branco... por enquanto', '#c9d4d8'); return; }
    if (!this.livroLido) {   // quem não pegou o livro brilhando na luta ganha o Senkai extra ao ler
      this.livroLido = true; this.itens[i] = ITENS.grimorio; this.desenharItens();
      const ganho = Math.round(this.h.sk*.5*10)/10;
      this.h.sk += ganho; p.sk = Math.min(this.h.sk, p.sk + ganho); this.livroLido = true;
      this.receberItem('grimorio', true);   // o livro volta para o herói (dá para ler depois do skinwalker)
      this.cameras.main.flash(250, 255, 230, 120); this.particulas.setParticleTint(0xffe066); this.particulas.explode(24, p.x, p.y - 20); som('nivel');
      this.faixa(`O livro parou de brilhar. Você ganhou mais ${fmt(ganho)} de Senkai máximo!`, 4000);
      this.salvar(); return;
    }
    som('menu');
    this.rodarCena(async c => {
      await c.fala(nome, 'Deixa eu ver o que tem escrito nesse livro...');
      for (const pag of PAGINAS_GRIMORIO) await c.fala('Grimório', pag);
      await c.fala(nome, 'Então era isso que estava naquele laboratório...');
    });
  },

  // Pisar no livro: o herói flutua com ele e ganha 50% a mais de Senkai máximo.
  cenaLivro(){
    const L = this.livro, p = this.p, b = this.boneco, nome = this.h.nome;
    L.pego = true;
    this.rodarCena(async c => {
      this.tweens.add({ targets: L.spr, x: p.x, y: p.y - 24, scale: .6, duration: 500 });
      const sobe = this.tweens.add({ targets: b.c, y: p.y - 9, duration: 500, ease: 'Sine.easeOut' });
      this.particulas.setParticleTint(0xffe066); this.particulas.explode(24, p.x, p.y - 20);
      L.brilho.setPosition(p.x, p.y - 10);
      await c.espera(500);
      const flutua = this.tweens.add({ targets: b.c, y: p.y - 13, duration: 380, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
      await c.espera(1600);
      this.tweens.add({ targets: b.c, y: p.y, duration: 350, ease: 'Sine.easeIn' });
      L.spr.destroy(); L.luz.destroy(); L.brilho.stop(); this.time.delayedCall(1200, () => L.brilho.destroy());
      const ganho = Math.round(this.h.sk*.5*10)/10;   // 50% do Senkai máximo de antes
      this.h.sk += ganho; p.sk = Math.min(this.h.sk, p.sk + ganho);
      this.cameras.main.flash(250, 255, 230, 120);
      this.faixa(`Você ganhou mais ${fmt(ganho)} de Senkai máximo!`, 4000);
      await c.espera(400);
      await c.fala(nome, 'Que energia é essa...? Meu Senkai... ficou mais forte.');
      sobe.stop(); flutua.stop(); b.c.y = p.y;
    });
  },

  // ---------- o skinwalker ----------
  criarSkinwalker(x, y){
    const e = this.adicionarInimigo('lobo', 'sw', x, y);
    e.tipo = 'skinwalker'; e.multGrupo = this.coop || (this.onlineNormalCfg && Object.keys(this.onlineNormalCfg.jogadores || {}).length > 1) ? 2 : 1; e.vida = e.max = SW.vida*e.multGrupo; e.fase = 'dormindo';   // 2 jogadores: o dobro
    e.maos = this.add.sprite(x, y, this.heroiId + '_maos').setOrigin(.5, .96);
    this.mudarForma(e, 'copia', true);
    return e;
  },

  // Troca de forma. Toda habilidade copiada vem 1,5x mais forte que a original.
  mudarForma(e, forma, silencioso){
    const s = e.s, heroi = forma === 'copia' ? this.heroiId : HEROIS[forma] ? forma : null;
    if (e.forma === 'lobisomem' || e.forma === 'quimera') { this.marcaPulo.clear(); this.estrelas.clear(); e.alt = 0; }
    e.forma = forma; e.heroi = heroi; e.fase = null; e.tFase = 0; e.tStun = 0; e.kx = e.ky = 0; e.tBote = 1.2; e.tBanana = 1; e.tRolar = 2;
    e.furia = false; e.animPrefixo = null;
    e.refletir = e.corteRapido = e.berserk = 0; e.tDashSW = 2; e.tTecSW = 2.5; this.desfazerBarreiraSW(e);   // técnicas das cópias de heróis
    if (heroi) {                        // cópia de um herói: dano 1,5x o dele, mesma velocidade
      const H = HEROIS[heroi];
      e.M = { nome: H.nome, dano: Math.round(REGRA.danoBase(H.F)*(H.multDano || 1)*1.5), vel: REGRA.velocidade(H.V)*(H.multVel || 1), raio: 11, alcance: 9999, peso: .6 };
      const naMao = forma === 'copia' && this.itemEquipado() && this.itemEquipado().arma ? this.itemEquipado().id : null;
      this.armarCopia(e, forma === 'copia' ? naMao : SW.armas[heroi]);
    } else if (forma === 'macaco') e.M = { nome: 'Macaco', dano: 2, vel: 0, raio: 12, alcance: 9999, peso: .5 };
    else if (forma === 'lobisomem') e.M = { ...MONSTROS.chefe };
    else if (forma === 'quimera') e.M = { ...MONSTROS.chefe, nome: 'Quimera', dano: 18, danoInvestida: 28, veneno: 6, venenoDps: 3 };
    else {
      const B = MONSTROS[forma];
      e.M = { ...B, alcance: 9999 };
      if (forma === 'lobo' || forma === 'loboAlfa') e.M.vel = B.vel*1.5;                                   // +50% de velocidade
      if (B.alcanceBote) e.M.velBote = B.velBote*1.5;                                                       // bote: +50% velocidade
      if (SW.lentos[forma]) e.M.vel = B.vel*SW.lentos[forma];                                              // formas lentas: mais rápidas
      if (forma === 'rato') { e.M.veneno = B.veneno*1.5; e.M.venenoDps = 3; }                             // veneno mais forte
    }
    e.M.vel *= SW.multVel; if (e.M.velBote) e.M.velBote *= SW.multVel; if (e.M.velInvestida) e.M.velInvestida *= SW.multVel;
    e.r = e.M.raio; e.sb.setScale(e.r/14);
    s.anims.stop(); s.setAngle(0).setScale(1).clearTint().setFlipX(false);
    if (heroi) { s.setTexture(heroi, 0).setOrigin(.5, .96); e.maos.setTexture(heroi + '_maos', 0).setTint(VISUAL[heroi].pele); }
    else if (forma === 'lobisomem' || forma === 'quimera') {
      // forma de lobisomem já vem descontrolada (ataques mais rápidos); a quimera também
      const tex = forma === 'quimera' ? 'quimera' : 'loboGiganteFuria';
      s.setTexture(tex, 0).setOrigin(.5, .88); e.animPrefixo = forma === 'quimera' ? 'quimera_' : 'chefeF_';
      e.fase = 'cacando'; e.tAtaque = 1.2; e.uivou = true; e.furia = true; e.alt = 0;
    }
    else if (forma === 'macaco') s.setTexture('macaco', 0).setOrigin(.5, .8);
    else s.setTexture(MONSTROS[forma].tex, 0).setOrigin(.5, .88);
    e.maos.setVisible(!!heroi);
    if (!heroi) this.armarCopia(e, null);
    if (!silencioso) {
      this.particulas.setParticleTint(0x2a0f3a); this.particulas.explode(26, e.x, e.y - 20);
      this.cameras.main.shake(200, .006);
      som('transformar'); if (forma === 'quimera') this.ondaDeChoque(e, 860); this.texto(e.x, e.y - 70, forma === 'copia' ? 'Ele virou VOCÊ de novo!' : `Virou: ${this.nomeForma(forma)}!`, '#d896ff');
      $('nomeChefe').textContent = `Skinwalker (forma: ${this.nomeForma(forma)})`;
    }
  },

  nomeForma(f){ return f === 'copia' ? 'você' : f === 'quimera' ? 'QUIMERA' : HEROIS[f] ? HEROIS[f].nome : SW.nomes[f]; },

  // Dano no skinwalker: antes de virar quimera ele não morre (abaixo de 20% vira a quimera). A quimera morre.
  feridaSW(e){
    if (e.quimera && e.vida <= 0) {
      if (e.revanche) this.derrotarSW(e, true);
      else if (!this.resgate) { this.tMorteSW = this.agora; this.derrotarSW(e, false, 'heroi'); }   // em seguida aparece Aquele Cara Lá
      return;
    }
    e.vida = Math.max(1, e.vida);
    if (!e.quimera && e.vida < e.max*SW.quimeraEm) this.virarQuimera(e);
  },

  virarQuimera(e){
    e.quimera = true; e.tForma = Infinity; this.semMorte = !e.revanche;   // daqui em diante o herói também não morre (menos na revanche)
    e.tStun = 0; this.iniciarTransformacao(e, 'quimera');
  },

  anunciarQuimera(e){
    this.cameras.main.shake(900, .018); this.cameras.main.flash(300, 90, 0, 120);
    this.particulas.setParticleTint(0xd896ff); this.particulas.explode(40, e.x, e.y - 40);
    this.texto(e.x, e.y - 130, 'GRRRAAAAAHHH!', '#ff4d6d');
    this.faixa('O Skinwalker entrou em fúria e virou uma QUIMERA!', 3500);
    $('nomeChefe').textContent = 'Skinwalker (QUIMERA)'; $('chefe').classList.add('furia');
  },

  // Movimento próprio de algumas formas. Devolve true quando controla o movimento (velocidade em e.vSW).
  movimentoSW(e, dt, dx, dy, d){
    if (e.fase === 'dormindo') { e.vSW = [0, 0]; return true; }
    // regeneração (só depois de virar quimera): abaixo de 50% da vida, recupera 5% por segundo até 70%
    if (e.quimera && e.vida < e.max*SW.regenAbaixo) e.regenerando = true;
    if (e.regenerando) {
      e.vida = Math.min(e.max*SW.regenAte, e.vida + e.max*SW.regenPorSeg*dt);
      if (e.vida >= e.max*SW.regenAte) e.regenerando = false;
      e.tFagulha = (e.tFagulha || 0) - dt;
      if (e.tFagulha <= 0) { e.tFagulha = .25; this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(3, e.x + (Math.random() - .5)*30, e.y - 30); }
    }
    // transformação em andamento: flutua parado no centro da arena
    if (e.fase === 'transformando') { this.atualizarTransformacao(e, dt); e.vSW = [0, 0]; return true; }
    // troca de forma de tempos em tempos (só fora de um ataque)
    e.tForma -= dt;
    const livre = !e.fase || e.fase === 'cacando';
    if (e.tForma <= 0 && livre && !(e.tStun > 0)) {
      e.tForma = SW.trocaForma[0] + Math.random()*(SW.trocaForma[1] - SW.trocaForma[0]);
      const opcoes = SW.formas.filter(f => f !== e.forma && f !== this.heroiId);
      this.iniciarTransformacao(e, opcoes[Math.floor(Math.random()*opcoes.length)]);
      e.vSW = [0, 0]; return true;
    }
    if (e.forma === 'lobisomem' || e.forma === 'quimera') {
      if (e.forma === 'quimera') {   // a quimera também joga bananas (e envenena ao tocar, pelo e.M.veneno)
        e.tBanana -= dt;
        if (e.tBanana <= 0 && (e.fase === 'cacando')) { e.tBanana = 2.2; this.jogarBanana({ x: e.x, y: e.y - 70 }, true, e); }
      }
      e.vSW = this.movimentoChefe(e, dt, dx, dy, d); return true;
    }
    if (e.forma === 'macaco') {   // fica parado jogando bananas mais rápidas e mais teleguiadas
      e.tBanana -= dt; e.s.setFlipX(dx < 0);
      if (e.tBanana <= 0) { e.tBanana = 1 + Math.random()*.5; e.tPose = .3; this.jogarBanana({ x: e.x, y: e.y - 20 }, true, e); }
      e.vSW = [0, 0]; return true;
    }
    if (e.forma === 'golem') return this.rolagemGolem(e, dt, dx, dy, d);
    if (e.heroi) return this.acoesCopia(e, dt, dx, dy, d);
    return false;   // as outras formas usam o movimento normal dos monstros (perseguir, bote, veneno)
  },

  // Transformação: some numa fumaça, reaparece no centro da arena (perto do livro) e troca de forma flutuando.
  iniciarTransformacao(e, nova){
    this.particulas.setParticleTint(0x2a0f3a); this.particulas.explode(22, e.x, e.y - 20);
    // o macaco e a quimera vão para o centro (o macaco de lá alcança a arena toda);
    // as outras formas só se afastam da parede (1 bloco e meio), para não ficarem presas nela
    const C = ROXA.sw.centro, S = ROXA.sw, m = 1.6*T;
    if (nova === 'macaco' || nova === 'quimera') { e.x = C.x*T + 16; e.y = C.y*T + 16; }
    else {
      e.x = Math.max((ROXA.paredeB + .6)*T + m, Math.min((S.x1 + 1)*T - m, e.x));
      e.y = Math.max(S.y0*T + m + 16, Math.min((S.y1 + 1)*T - m, e.y));
      if (this.bloqueado(e.x, e.y, 14)) { e.x = C.x*T + 16; e.y = C.y*T + 16; }
    }
    e.kx = e.ky = 0; e.alt = 0;
    if (e.forma === 'lobisomem' || e.forma === 'quimera') { this.marcaPulo.clear(); this.estrelas.clear(); }
    this.particulas.setParticleTint(0xd896ff); this.particulas.explode(22, e.x, e.y - 20);
    e.fase = 'transformando'; e.tFase = SW.transformacao; e.novaForma = nova; e.trocou = false; e.flutuar = 0;
  },

  atualizarTransformacao(e, dt){
    e.tFase -= dt;
    const passou = SW.transformacao - e.tFase;
    e.flutuar = Math.min(18, passou*40) + Math.sin(this.agora*6)*3;          // sobe e fica balançando no ar
    e.s.setTint(Math.floor(this.agora*12) % 2 ? 0xd896ff : 0xffffff);
    if (!e.trocou && e.tFase <= SW.transformacao/2) {                          // no meio, troca de forma
      e.trocou = true;
      const quimera = e.novaForma === 'quimera', resta = e.tFase;
      this.mudarForma(e, e.novaForma, quimera);
      e.faseDepois = e.fase; e.fase = 'transformando'; e.tFase = resta;   // mudarForma zera o tempo da fase
      this.cameras.main.shake(250, .008); this.particulas.setParticleTint(0xd896ff); this.particulas.explode(30, e.x, e.y - 40);
      this.mostrarCopia(e.novaForma);
      if (quimera) this.anunciarQuimera(e);
    }
    if (e.tFase <= 0) { e.fase = e.faseDepois || null; e.flutuar = 0; e.s.clearTint(); }
  },

  // Cartão na tela com o retrato e o nome do ser copiado.
  mostrarCopia(forma){
    const cv = $('copiaRetrato'), ctx = cv.getContext('2d');
    const heroi = forma === 'copia' ? this.heroiId : HEROIS[forma] ? forma : null;
    const chave = heroi || { lobisomem: 'loboGigante', quimera: 'quimera' }[forma] || (MONSTROS[forma] ? MONSTROS[forma].tex : forma);
    const fr = this.textures.getFrame(chave, 0) || this.textures.getFrame(chave);
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = !!(heroi && HEROIS_HD.includes(heroi));
    if (fr) {
      const R = recorteReal(fr), esc = Math.min(cv.width/R.w, cv.height/R.h), w = R.w*esc, h = R.h*esc, x = (cv.width - w)/2, y = (cv.height - h)/2;
      ctx.drawImage(fr.source.image, R.x, R.y, R.w, R.h, x, y, w, h);
      if (heroi && !HEROIS_HD.includes(heroi)) {   // mãos do herói, pintadas na cor da pele (a arte nova já tem as mãos)
        const m = this.textures.getFrame(heroi + '_maos', 0), M = recorteReal(m), tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height;
        const t = tmp.getContext('2d'); t.imageSmoothingEnabled = false;
        t.drawImage(m.source.image, M.x, M.y, M.w, M.h, x, y, w, h);
        t.globalCompositeOperation = 'multiply'; t.fillStyle = '#' + VISUAL[heroi].pele.toString(16).padStart(6, '0'); t.fillRect(0, 0, tmp.width, tmp.height);
        t.globalCompositeOperation = 'destination-in'; t.drawImage(m.source.image, M.x, M.y, M.w, M.h, x, y, w, h);
        ctx.drawImage(tmp, 0, 0);
      }
    }
    $('copiaNome').textContent = forma === 'copia' ? `Você (${this.h.nome})` : this.nomeForma(forma);
    const el = $('copiaSW'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  },

  // Golem do skinwalker: em vez de correr, se encolhe e sai rolando (como a investida do lobisomem, com dano em dobro).
  rolagemGolem(e, dt, dx, dy, d){
    if (e.fase === 'atordoado') { e.tFase -= dt; e.s.setTint(0xa8b4d0); if (e.tFase <= 0) { e.fase = null; e.s.clearTint(); } e.vSW = [0, 0]; return true; }
    const velRolar = 680*SW.multVel, durRolar = .7;
    if (e.fase === 'preparandoRolar') {
      e.tFase -= dt; e.s.setTint(Math.floor(e.tFase*10) % 2 ? 0xff8a3d : 0xffffff); e.dir = Math.atan2(dy, dx);
      // linha vermelha no chão mostrando por onde ele vai rolar (como a investida do lobisomem)
      const L = velRolar*durRolar, a = .25 + .2*Math.abs(Math.sin(this.agora*12));
      this.marcaPulo.clear().lineStyle(e.r*1.6, 0xff3b3b, a).lineBetween(e.x, e.y, e.x + Math.cos(e.dir)*L, e.y + Math.sin(e.dir)*L);
      if (e.tFase <= 0) { e.fase = 'rolando'; e.tFase = durRolar; e.s.clearTint(); this.marcaPulo.clear(); }
      e.vSW = [0, 0]; return true;
    }
    if (e.fase === 'rolando') {
      e.tFase -= dt; e.s.angle += (Math.cos(e.dir) >= 0 ? 1 : -1)*1200*dt;
      e.vSW = [Math.cos(e.dir)*velRolar, Math.sin(e.dir)*velRolar];
      if (e.tFase <= 0) { e.fase = null; e.s.setAngle(0); e.tRolar = 2.5 + Math.random(); }
      return true;
    }
    e.tRolar -= dt;
    if (e.tRolar <= 0 && d < 420) { e.fase = 'preparandoRolar'; e.tFase = .5; e.vSW = [0, 0]; return true; }
    return false;
  },

  // ---------- cópias de heróis: dash cortante e a técnica do herói copiado (mesmo que o jogador ainda não a tenha) ----------
  acoesCopia(e, dt, dx, dy, d){
    const cor = COR_SENKAI[SENKAI_DE[e.heroi]];
    for (const k of ['refletir', 'corteRapido', 'berserk']) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
    if (e.barreira) this.atualizarBarreiraSW(e, dt);
    // aparência: mãos na cor do Senkai (reflexão, corte rápido) e corpo brilhando (berserk)
    e.maos.setTint(e.refletir > 0 || e.corteRapido > 0 ? cor : VISUAL[e.heroi].pele);
    if (e.berserk > 0 && !(e.flash > 0)) e.s.setTint(Math.sin(this.agora*10) > 0 ? cor : 0xffc8c8);
    else if (e.fase !== 'preparandoDash' && !(e.flash > 0) && !(e.veneno > 0)) e.s.clearTint();
    if (e.refletir > 0) { this.particulas.setParticleTint(cor); if (Math.random() < .3) this.particulas.explode(1, e.x + (dx > 0 ? 14 : -14), e.y - 18); }
    // dash cortante: pisca em branco e dispara na direção do herói, um pouco mais longe que um dash normal
    if (e.fase === 'preparandoDash') {
      e.tFase -= dt; e.s.setTint(Math.floor(e.tFase*14) % 2 ? 0xffffff : cor); e.dir = Math.atan2(dy, dx);
      if (e.tFase <= 0) { e.fase = 'dashSW'; e.tFase = Math.min(.55, (d + 50)/(REGRA.velDash*.85)); e.s.clearTint(); }   // vai até o herói e passa um pouco
      e.vSW = [0, 0]; return true;
    }
    if (e.fase === 'dashSW') {
      e.tFase -= dt; const v = REGRA.velDash*.85;
      e.vSW = [Math.cos(e.dir)*v, Math.sin(e.dir)*v];
      const fant = this.add.image(e.x, e.y, e.heroi, e.s.frame.name).setOrigin(.5, .96).setFlipX(e.s.flipX).setAlpha(.4).setTint(cor).setDepth(e.y - 2);
      this.tweens.add({ targets: fant, alpha: 0, duration: 220, onComplete: () => fant.destroy() });
      if (e.tFase <= 0) e.fase = null;
      return true;
    }
    // dash comum (sem corte): de vez em quando ele desvia para o lado quando o herói chega perto, ou encurta a distância
    if (e.fase === 'esquivaSW') {
      e.tFase -= dt; const v = REGRA.velDash*.85;
      e.vSW = [Math.cos(e.dir)*v, Math.sin(e.dir)*v];
      if (Math.random() < .5) { const fant = this.add.image(e.x, e.y, e.heroi, e.s.frame.name).setOrigin(.5, .96).setFlipX(e.s.flipX).setAlpha(.3).setDepth(e.y - 2); this.tweens.add({ targets: fant, alpha: 0, duration: 180, onComplete: () => fant.destroy() }); }
      if (e.tFase <= 0) e.fase = null;
      return true;
    }
    e.tEsqSW = (e.tEsqSW ?? 2) - dt;
    if (e.tEsqSW <= 0 && (d < 80 || (d > 300 && d < 520))) {
      e.tEsqSW = 3 + Math.random()*2.5;
      if (Math.random() < .7) {
        const perto = d < 80;
        e.dir = Math.atan2(dy, dx) + (perto ? (Math.random() < .5 ? 1 : -1)*(1.6 + Math.random()*.9) : 0);   // perto: sai de lado/para trás; longe: vai na direção do herói
        e.fase = 'esquivaSW'; e.tFase = perto ? .18 : .22; som('dash');
        e.vSW = [0, 0]; return true;
      }
    }
    e.tDashSW -= dt; e.tTecSW -= dt;
    const C = SW.copia;
    if (e.armaSW === 'superball') {   // cópia do Gatovei: lança a bola de tempos em tempos
      e.tBolaSW = (e.tBolaSW ?? 1.5) - dt;
      if (e.tBolaSW <= 0 && !e.bolaFora && d < 340 && d > 60) { e.tBolaSW = 2.2 + Math.random(); this.lancarBolaSW(e); }
    }
    if (e.tTecSW <= 0 && d < 420) { e.tTecSW = C.intervaloTecnica[0] + Math.random()*(C.intervaloTecnica[1] - C.intervaloTecnica[0]); this.tecnicaSW(e, cor); }
    if (e.tDashSW <= 0 && d < 280 && d > 70) { e.tDashSW = C.intervaloDash[0] + Math.random()*(C.intervaloDash[1] - C.intervaloDash[0]); e.fase = 'preparandoDash'; e.tFase = .4; e.vSW = [0, 0]; return true; }
    return false;
  },

  tecnicaSW(e, cor){
    const nome = { xeno: 'Reflexão!', kaiser: 'Barreira!', gatovei: 'Arremesso preciso!', lucas: 'Corte rápido!', yone: 'BERSERK!' }[e.heroi];
    this.texto(e.x, e.y - 70, nome, '#d896ff');
    this.particulas.setParticleTint(cor); this.particulas.explode(14, e.x, e.y - 20);
    const C = SW.copia;
    if (e.heroi === 'xeno') e.refletir = C.refletir;
    else if (e.heroi === 'lucas') e.corteRapido = C.corteRapido;
    else if (e.heroi === 'yone') { e.berserk = C.berserk; this.cameras.main.shake(250, .008); }
    else if (e.heroi === 'gatovei') { if (!e.bolaFora) { this.lancarBolaSW(e, true); } }
    else if (e.heroi === 'kaiser') this.barreiraSW(e, cor);
  },

  // Superball da cópia do Gatovei: vai na direção do herói e explode no impacto (dano em área).
  superballSW(e, cor){
    const p = this.p, a = Math.atan2(p.y - e.y, p.x - e.x), x = e.x + Math.cos(a)*20, y = e.y - 14 + Math.sin(a)*14;
    const spr = this.add.image(x, y, 'bolaSenkai').setTint(cor).setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setDepth(90001);
    const rastro = this.add.particles(0, 0, 'faisca', { speed: { min: 5, max: 30 }, lifespan: 380, frequency: 18, scale: { start: .8, end: 0 }, alpha: { start: .8, end: 0 }, tint: cor }).setDepth(90000);
    rastro.startFollow(spr);
    this.bolas.push({ x, y, vx: Math.cos(a)*SW.copia.bolaVel, vy: Math.sin(a)*SW.copia.bolaVel, t: 1.6, spr, rastro, inimiga: true, dono: e, cor, dano: Math.round(e.M.dano*SW.copia.bolaDano) });
  },

  // Barreira da cópia do Kaiser: anel de tijolos em volta dele; se o herói encostar, fica preso por um instante.
  barreiraSW(e, cor){
    const R = 78, b = e.barreira = { x: e.x, y: e.y, t: SW.copia.barreira, R, tijolos: [], prendeu: false, cor };
    const n = Math.round(2*Math.PI*R/13);
    for (let fila = 0; fila < 3; fila++) for (let i = 0; i < n; i++) {
      const a = (i + (fila % 2)*.5)/n*Math.PI*2, x = b.x + Math.cos(a)*R, y = b.y + Math.sin(a)*R*.8;
      b.tijolos.push(this.add.image(x, y - fila*8, 'tijolo').setTint(0x6a2a8a).setDepth(y + 1).setAlpha(.9));
    }
  },

  atualizarBarreiraSW(e, dt){
    const b = e.barreira, p = this.p; b.t -= dt;
    for (const t of b.tijolos) t.setTint(Math.sin(this.agora*6 + t.x*.05) > .6 ? b.cor : 0x6a2a8a).setAlpha(b.t < 1 && Math.floor(b.t*10) % 2 === 0 ? .25 : .9);
    if (!b.prendeu && Math.abs(Math.hypot(p.x - b.x, (p.y - b.y)/.8) - b.R) < p.r + 6) {
      b.prendeu = true; this.atordoarHeroi(Math.min(SW.copia.prendeBarreira, b.t)); this.texto(p.x, p.y - 74, 'Preso na barreira!', '#d896ff');
    }
    if (b.t <= 0) this.desfazerBarreiraSW(e);
  },

  desfazerBarreiraSW(e){
    if (!e.barreira) return;
    for (const t of e.barreira.tijolos) this.tweens.add({ targets: t, alpha: 0, y: t.y + 10, duration: 300, onComplete: () => t.destroy() });
    e.barreira = null;
  },

  rolagemAcertou(e){
    e.fase = null; e.s.setAngle(0); e.tRolar = 2.5;
    this.arremessarHeroi(e.dir, REGRA.empurraoInvestida, REGRA.duracaoEmpurrao);
  },

  rolagemBateu(e){
    e.fase = 'atordoado'; e.tFase = 1.5; e.s.setAngle(0);
    this.cameras.main.shake(300, .012); this.texto(e.x, e.y - 70, 'BAM!', '#ffd34d');
  },

  // Arma na mão da cópia de herói: o mesmo efeito da arma do jogador, um pouco mais fraco.
  armarCopia(e, id){
    if (e.armaSpr) { e.armaSpr.forEach(s => s.destroy()); e.armaSpr = null; }
    if (e.alcanceArmaSW) e.alcanceArmaSW = 0;
    e.armaSW = id;
    if (!id) return;
    const it = ITENS[id]; if (!it) return;
    const tex = it.mao || it.id, bola = !!it.bola;
    e.armaSpr = (it.duas ? [0, 1] : [0]).map(() => this.add.image(e.x, e.y, tex).setOrigin(bola ? .5 : .19, bola ? .5 : .88).setScale(bola ? .7 : 1));
    if (it.bonusDano) e.M.dano += Math.round(it.bonusDano*.8);
    if (it.multDanoArma) e.M.dano = Math.round(e.M.dano*1.4);           // duas espadas: +40% (o jogador ganha o dobro)
    if (it.veneno) { e.M.veneno = it.veneno.s*.7; e.M.venenoDps = Math.max(2, it.veneno.dps - 2); }
    if (it.alcance) e.alcanceArmaSW = 26;                                // lança: alcança mais longe
  },

  // Animação das cópias de herói (corpo + mãos) e do macaco.
  animarSW(e, vx, vy){
    const mov = Math.hypot(vx, vy) > 1;
    if (e.heroi) {
      const dir = Math.abs(vx) >= Math.abs(vy) ? 'lado' : vy > 0 ? 'frente' : 'costas';
      const chave = `${e.heroi}_${mov ? 'andando' : 'parado'}_${mov ? dir : 'frente'}`;
      if (e.s.anims.currentAnim?.key !== chave) e.s.play(chave, true);
      if (mov && dir === 'lado') e.s.setFlipX(vx < 0);
      e.maos.setPosition(e.x, e.y).setDepth(e.y + 1).setFrame(e.s.frame.name).setFlipX(e.s.flipX);
      if (e.armaSpr) {
        const lado = e.s.flipX ? -1 : 1, golpe = e.fase === 'dashSW' ? 60 : 0;
        e.armaSpr.forEach((a, i) => a.setVisible(!(e.armaSW === 'superball' && e.bolaFora) && e.s.visible)
          .setPosition(e.x + lado*(i ? -5 : 8), e.y - 13 - (e.flutuar || 0)).setFlipX(e.s.flipX).setAngle(lado*(-10 + golpe + i*35)).setDepth(e.y + 2).setAlpha(e.s.alpha));
      }
    }
    if (e.forma === 'macaco') { e.tPose = (e.tPose || 0) - 1/60; e.s.setFrame(e.tPose > 0 ? 1 : 0); }
  },

  // ---------- Aquele Cara Lá e o resgate do Robson ----------
  // quimeraMorta: o herói matou a quimera. Senão (o herói ficou em estado crítico), Aquele Cara Lá mata a quimera.
  // Ele vem atrás do herói; o Robson abre um portal e manda o herói entrar.
  cenaResgate(quimeraMorta){
    this.resgate = true;
    const e = this.chefe || this.swUltimo, p = this.p, cam = this.cameras.main, nome = this.h.nome;
    const rb = this.npcs.find(n => n.id === 'robson'); this.trazerNpc(rb);
    const ENC = 'Homem encapuzado';
    this.rodarCena(async c => {
      if (e && !e.morto) { e.fase = 'dormindo'; e.s.clearTint(); this.desfazerBarreiraSW(e); e.refletir = e.berserk = e.corteRapido = 0; }
      this.marcaPulo.clear(); this.estrelas.clear();
      p.empurrao = null; p.tAtordoado = 0;
      await c.espera(500);
      // ele surge num clarão roxo, atrás de onde a quimera está (ou estava)
      const ex = e ? e.x : p.x + 120, ey = e ? e.y : p.y, ang = Math.atan2(ey - p.y, ex - p.x);
      const ax = quimeraMorta ? ex : ex + Math.cos(ang)*90, ay = quimeraMorta ? ey : ey + Math.sin(ang)*60;
      cam.flash(400, 120, 40, 200); cam.shake(600, .012); som('portal');
      this.particulas.setParticleTint(0xb46bff); this.particulas.explode(40, ax, ay - 30);
      const cara = new HeroiSprite(this, 'encapuzado', ax, ay, 0xffffff); cara.c.setDepth(ay).setAlpha(0);
      cara.atualizar(0, { anda: false, ang: Math.atan2(p.y - ay, p.x - ax), golpe: -1 });
      const luz = this.add.image(ax, ay - 20, 'luz').setTint(0xb46bff).setBlendMode(Phaser.BlendModes.ADD).setDepth(ay - 1).setScale(1.4).setAlpha(0);
      this.tweens.add({ targets: [cara.c], alpha: 1, duration: 500 });
      this.tweens.add({ targets: luz, alpha: .7, duration: 500 });
      const flutua = this.tweens.add({ targets: cara.c, y: ay - 8, duration: 1300, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      this.musicaForcada = 'aquele';
      p.ang = Math.atan2(ay - p.y, ax - p.x); this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
      await c.espera(900);
      if (!quimeraMorta && e && !e.morto) {
        // ele acaba com a quimera com um estalar de dedos
        await c.fala(ENC, 'Chega.');
        const raio = this.add.graphics().setDepth(90001);
        raio.lineStyle(10, 0xb46bff, .9).lineBetween(ax, ay - 30, e.x, e.y - 40);
        raio.lineStyle(4, 0xffffff, 1).lineBetween(ax, ay - 30, e.x, e.y - 40);
        cam.shake(900, .03); cam.flash(250, 200, 140, 255); som('explosao');
        this.particulas.setParticleTint(0xb46bff); this.particulas.explode(50, e.x, e.y - 40);
        this.texto(e.x, e.y - 100, 'KRA-KOOM!', '#d896ff');
        e.s.anims.stop(); if (e.maos) e.maos.setVisible(false);
        this.tweens.add({ targets: e.s, angle: 90, duration: 300 }); e.s.setTint(0x2a0f3a);
        this.derrotarSW(e, false, 'aquele');
        this.tweens.add({ targets: raio, alpha: 0, duration: 500, onComplete: () => raio.destroy() });
        await c.espera(1200);
        await c.fala(nome, '(Ele matou a quimera... com um estalar de dedos?)');
        await c.fala(ENC, 'Essa criatura estava se divertindo demais com você.');
        await c.fala(ENC, 'Mas ninguém além de mim vai ter o prazer de acabar com você. Eu mesmo faço isso, com as minhas próprias mãos.');
      } else {
        await c.fala(ENC, 'Ora, ora... Você matou a minha quimera.');
        await c.fala(ENC, 'Confesso que fiquei impressionado. Não achei que alguém como você fosse capaz disso.');
        await c.fala(ENC, 'Mas não importa. Você vai morrer de qualquer jeito. Agora.');
      }
      // ele vem andando, devagar
      flutua.stop();
      const parar = { x: ax, y: ay }, alvoX = p.x + Math.cos(ang)*70, alvoY = p.y + Math.sin(ang)*40;
      const andar = this.andarAte(cara, parar, alvoX, alvoY, 35);
      this.tweens.add({ targets: luz, alpha: 0, duration: 800 });
      // o Robson abre um portal no chão, do lado do herói
      await c.espera(900);
      const px = p.x - Math.cos(ang)*60, py = p.y - Math.sin(ang)*30 + 40;
      const portal = this.add.image(px, py, 'portal').setScale(0, 0).setDepth(py - 30).setTint(0xb080ff);
      this.tweens.add({ targets: portal, scaleX: 3, scaleY: 1, duration: 700, ease: 'Back.easeOut' });
      cam.shake(800, .01); som('portal');
      await c.espera(700);
      // o Robson sobe do portal, com a marreta gigante
      rb.fixo = true; rb.x = px; rb.y = py; rb.ang = Math.atan2(alvoY - py, alvoX - px);
      rb.b.c.setPosition(px, py).setScale(0);
      this.tweens.add({ targets: rb.b.c, scale: 1, duration: 500, ease: 'Back.easeOut' });
      const marreta = this.add.image(px + 14, py - 18, 'marreta').setOrigin(.5, .92).setDepth(py + 2).setAngle(-20).setScale(0);
      this.tweens.add({ targets: marreta, scale: 1.2, duration: 500 });
      const segue = this.time.addEvent({ delay: 16, loop: true, callback: () => marreta.setPosition(rb.x + 14, rb.y - 16).setDepth(rb.y + 2) });
      await c.espera(600);
      // quem ainda está de pé: o Robson chama todo mundo pelo nome
      const vivos = this.jogadores ? this.heroisVivos().map(i => this.dadosJogador(i)) : [{ p, h: this.h, boneco: this.boneco }];
      const nomes = vivos.map(d => d.h.nome), lista = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0] || nome;
      await c.fala('Robson', nomes.length > 1 ? `${lista}! Entrem no portal, RÁPIDO!` : `${lista}! Entra no portal, RÁPIDO!`);
      await c.fala(ENC, 'Robson... sempre atrapalhando.');
      // o herói pula no portal (e o resto do grupo junto); o Robson vai logo atrás
      for (const d of vivos) if (d.boneco !== this.boneco) this.tweens.add({ targets: d.boneco.c, x: px, y: py - 4, scale: 0, duration: 600 });
      await c.andarHeroi(px, py - 4, 220);
      this.tweens.add({ targets: this.boneco.c, scale: 0, duration: 350 }); som('portal');
      await c.espera(300);
      this.tweens.add({ targets: [rb.b.c, marreta], scale: 0, duration: 350 });
      await andar;
      cam.fadeOut(900, 0, 0, 0);
      await c.espera(1100);
      this.musicaForcada = null;
      cara.destruir(); luz.destroy();
      if (this.modoDev) { this.fimTesteDev(); return; }
      // de volta à vila
      segue.remove(); marreta.destroy(); portal.destroy();
      this.lutaSW = false; this.semMorte = false; this.drConcluida = true;
      this.area = 'mundo'; this.ajustarCamera();
      const v = CHECKPOINTS.vila;
      p.x = v.x; p.y = v.y; p.vida = this.h.vida; p.sk = this.h.sk; p.reservaAtiva = false; p.reserva = 0; p.veneno = 0;
      this.boneco.c.setPosition(p.x, p.y).setAngle(0).setScale(1);
      if (this.jogadores) { this.posicionarGrupo(p.x, p.y); this.jogadores.forEach((_, i) => this.dadosJogador(i).boneco.c.setScale(1)); }   // (o grupo todo volta junto)
      rb.x = p.x + 46; rb.y = p.y - 6; rb.b.c.setPosition(rb.x, rb.y).setScale(1);
      cam.centerOn(p.x, p.y); cam.fadeIn(900, 0, 0, 0);
      p.ang = 0; this.boneco.atualizar(0, { anda: false, ang: 0, golpe: -1 }); rb.ang = Math.PI;
      await c.espera(1000);
      await c.fala('Robson', 'Ufa... Essa foi por pouco. Ele não vai seguir a gente até aqui.');
      await c.fala(nome, 'Robson... quem era aquele homem encapuzado?');
      await c.fala('Robson', 'Ninguém sabe muita coisa sobre ele. O que se sabe é que ele é o mago mais forte do mundo.');
      await c.fala('Robson', 'Nunca ouvi falar de alguém que lutou com ele e saiu vivo... tirando eu. Já enfrentei ele várias vezes, e sempre termina empatado.');
      await c.fala('Robson', 'Ninguém sabe o nome dele. Todo mundo só chama ele de "Aquele Cara Lá".');
      await c.fala(nome, 'E aliás... como você abriu aquele portal?');
      await c.fala('Robson', 'Com força bruta o suficiente, tudo é possível.');
      await c.fala('Robson', 'E com uma boa marreta, ajuda.');
      await c.fala('Robson', 'Ah, e aquele portal eu deixei aberto, lá no norte da vila. Se quiser voltar praquele lugar, é só entrar.');
      rb.fixo = false; rb.cx = rb.x; rb.cy = rb.y;
      $('missao').textContent = '';
      this.abrirPortaisFixos(true); this.erguerPilar('sw');
      this.faixa('Um portal para o mundo roxo ficou aberto ao norte da vila.', 4000);
      this.salvar('vila');
      this.cenaDecoracao();   // os moradores decoram a vila para o festival; depois, o presente do Robson
    });
  },

  fecharPortaSW(){
    const P = ROXA.porta, x = ROXA.paredeB*T;
    this.portaSW = [];
    for (let y = P[0]*T + 20; y <= (P[1] + 1)*T; y += 36) {
      const b = this.add.image(x, y + 40, 'barreira').setOrigin(.5, 1).setDepth(y).setAlpha(0).setTint(0xb080ff);
      this.tweens.add({ targets: b, y, alpha: 1, duration: 380, ease: 'Back.easeOut' });
      this.portaSW.push(b);
    }
    this.obstPortaSW = { ret: true, x1: x - 30, x2: x + 30, y1: P[0]*T - 12, y2: (P[1] + 1)*T + 26 };   // cobre a porta inteira, sem fresta
    this.obstaculos.push(this.obstPortaSW);
  },

  // quem: 'heroi' (o herói matou a quimera) ou 'aquele' (Aquele Cara Lá acabou com ela)
  derrotarSW(e, revanche, quem){
    this.camaraLenta();
    if (e.morto) return; e.morto = true; this.desfazerBarreiraSW(e); this.armarCopia(e, null);
    if (revanche) this.fimTesteDev();   // teste de desenvolvedor: volta ao lobby (na primeira luta, depois da cena do resgate)
    this.swDerrotado = true; this.swUltimo = e; this.chefe = null; $('chefe').classList.remove('on', 'furia');
    if (!revanche) { this.ganharXp(40); this.conquistar('skinwalker'); }
    if (!revanche && this.livro && !this.livro.pego) {   // o herói não pegou o livro na luta: ele vai brilhando para a mochila
      const L = this.livro; L.pego = true; L.spr.destroy(); L.luz.destroy(); L.brilho.destroy(); this.livro = null;
      this.receberItem('grimorioAceso', true);
    }
    this.registrarAbate('skinwalker');
    this.marcaPulo.clear(); this.estrelas.clear();
    for (let i = 0; i < 4; i++) this.time.delayedCall(i*160, () => { this.particulas.setParticleTint([0x2a0f3a, 0xd896ff, 0xff4d6d][i % 3]); this.particulas.explode(28, e.x + (Math.random() - .5)*50, e.y - 20); });
    this.tweens.add({ targets: [e.s, e.maos], alpha: 0, duration: 1600, delay: 600, onComplete: () => { e.s.setVisible(false); e.maos.setVisible(false); } });
    e.sb.setVisible(false);
    // abre a porta de volta
    (this.portaSW || []).forEach(b => this.tweens.add({ targets: b, y: b.y + 40, alpha: 0, duration: 400, onComplete: () => b.destroy() }));
    this.portaSW = null;
    const iPorta = this.obstaculos.indexOf(this.obstPortaSW); if (iPorta >= 0) this.obstaculos.splice(iPorta, 1);   // (sem a porta na lista, não tira outro obstáculo por engano)
    this.cameras.main.shake(600, .01);
    if (revanche) { this.lutaSW = false; this.fimRevanche('sw'); }
    else if (quem === 'heroi') this.faixa('Você derrotou a Quimera!', 3000);
  },
};
