import { T } from '../mundo/constantes.js';
import { ITENS } from './missoes.js';
import { som } from '../audio/efeitos.js';

// Desafios opcionais, troféus do bestiário e o chefe escondido.
//   - Quadro de desafios (na vila, perto da casa do Robson): 3 desafios com tempo, recorde guardado e prêmio.
//   - Troféus do bestiário: derrotar muitos de um monstro dá moedas e um bônus para sempre contra ele.
//   - Golem Ancião: chefe escondido na floresta, que só acorda depois dos 3 desafios vencidos.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const DESAFIOS = {
  caca:      { nome: 'Caça rápida', desc: 'Derrote 8 monstros em até 90 segundos.', qtd: 8, tempo: 90, premio: { moedas: 20, item: 'torta' } },
  intocavel: { nome: 'Intocável', desc: 'Derrote 5 monstros sem levar nenhum golpe (até 120 s).', qtd: 5, tempo: 120, premio: { moedas: 25, item: 'bandagem' } },
  senkai:    { nome: 'Punho de Senkai', desc: 'Derrote 5 monstros com golpes de Senkai (até 120 s). Os outros golpes não contam.', qtd: 5, tempo: 120, premio: { moedas: 25, item: 'tonico' } },
};
const PREMIO_REPETIDO = 5;   // moedas por vencer de novo um desafio
const QUADRO = { x: 85, y: 16 };            // bloco do quadro de desafios (ao norte da praça, longe de portas e lampiões)
const ANCIAO = { x: 145, y: 40 };           // onde o Golem Ancião dorme (canto leste da floresta)

// meta: quantos derrotar; moedas: prêmio; bonus: texto do bônus (o efeito está em bonusTrofeu)
export const TROFEUS = {
  lobo:        { meta: 30, moedas: 10, bonus: '+10% de dano contra lobos' },
  loboAlfa:    { meta: 15, moedas: 12, bonus: '+10% de dano contra lobos alfa' },
  cobra:       { meta: 20, moedas: 10, bonus: '+10% de dano contra cobras' },
  golem:       { meta: 15, moedas: 15, bonus: '+10% de dano contra golens' },
  macaco:      { meta: 10, moedas: 10, bonus: 'as bananas machucam metade' },
  loboSombrio: { meta: 10, moedas: 15, bonus: '+10% de dano contra lobos sombrios' },
  loboDourado: { meta: 3,  moedas: 20, bonus: 'lobos dourados soltam 5 moedas a mais' },
  rato:        { meta: 25, moedas: 12, bonus: '+10% de dano contra ratos' },
  aranha:      { meta: 20, moedas: 12, bonus: '+10% de dano contra aranhas' },
};

export const sistemaDesafios = {
  iniciarDesafios(){ this.desafio = null; this.recordes = {}; this.desafiosVencidos = {}; this.anciaoVencido = false; this.anciao = null; },

  // ---------- troféus do bestiário ----------
  temTrofeu(tipo){ const R = TROFEUS[tipo]; return !!(R && this.abates && (this.abates[tipo] || 0) >= R.meta); },
  checarTrofeu(tipo){
    const R = TROFEUS[tipo]; if (!R || this.abates[tipo] !== R.meta) return;   // (só na hora em que bate a meta)
    this.ganharOuro(R.moedas); $linhaOuro();
    this.faixa(`Troféu do bestiário! ${R.meta} derrotados: +${R.moedas} moedas e ${R.bonus}.`, 5000); som('conquista');
    this.conquistar('trofeu1'); if (Object.keys(TROFEUS).every(k => this.temTrofeu(k))) this.conquistar('trofeus');
  },
  // multiplicador do dano do herói contra esse monstro
  bonusTrofeu(e){ return e && TROFEUS[e.tipo] && e.tipo !== 'macaco' && e.tipo !== 'loboDourado' && this.temTrofeu(e.tipo) ? 1.1 : 1; },

  // ---------- quadro de desafios ----------
  criarQuadroDesafios(){
    if (this.modoPvp || this.pvpDados) return;
    if (!this.textures.exists('quadroDesafios')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0x4a2e1a, 1).fillRect(8, 30, 5, 30).fillRect(47, 30, 5, 30);   // pés
      g.fillStyle(0x2a1a10, 1).fillRect(0, 0, 60, 40); g.fillStyle(0x9a6a3c, 1).fillRect(2, 2, 56, 36);   // moldura
      g.fillStyle(0xc9965c, 1).fillRect(5, 5, 50, 30);
      for (const [x, y, c] of [[8, 8, 0xf4ecd8], [24, 7, 0xffe9a8], [40, 9, 0xf4ecd8], [14, 20, 0xffd6d6], [32, 21, 0xf4ecd8]]) {
        g.fillStyle(c, 1).fillRect(x, y, 13, 11); g.fillStyle(0x6a5a48, 1).fillRect(x + 2, y + 3, 9, 1).fillRect(x + 2, y + 6, 7, 1);
        g.fillStyle(0xd23c3c, 1).fillRect(x + 5, y - 1, 3, 3);   // tachinha
      }
      g.generateTexture('quadroDesafios', 60, 62); g.destroy();
    }
    const x = QUADRO.x*T + 16, y = QUADRO.y*T + 26;
    this.add.image(x, y, 'quadroDesafios').setOrigin(.5, 1).setDepth(y).setScale(1.1);
    this.obstaculos.push({ ret: true, x1: x - 30, x2: x + 30, y1: y - 8, y2: y });
    this.interativos.push({ tipo: 'desafios', x, y: y + 6, raio: 46, rotulo: 'quadro de desafios', acao: () => this.abrirQuadroDesafios() });
  },

  textoRecorde(id){ const r = this.recordes[id]; return r ? `recorde ${r.toFixed(1)} s` : 'sem recorde'; },

  abrirQuadroDesafios(){
    if (this.desafio) { this.faixa(`Você já está no desafio "${DESAFIOS[this.desafio.id].nome}". Termine ele primeiro!`, 3000); return; }
    const ids = Object.keys(DESAFIOS);
    const ops = [...ids.map(id => `${DESAFIOS[id].nome}${this.desafiosVencidos[id] ? ' ✔' : ''} (${this.textoRecorde(id)})`), 'Nada'];
    const comecar = i => { const id = ids[i]; if (id) this.confirmarDesafio(id); };
    const remoto = this.pedirAoConvidado && this.pedirAoConvidado('esc', { quem: 'Quadro de desafios', texto: 'Escolha um desafio. Ele começa assim que você aceitar.', opcoes: ops });
    if (remoto) { const idx = this.jogAtivo; remoto.then(i => this.comJogador(idx, () => comecar(i))); return; }
    this.rodarCena(async c => {
      const i = await c.escolha('Quadro de desafios', 'Escolha um desafio. Ele começa assim que você aceitar.', ops);
      if (!ids[i]) return;
      const D = DESAFIOS[ids[i]], P = this.desafiosVencidos[ids[i]] ? `${PREMIO_REPETIDO} moedas` : `${D.premio.moedas} moedas e ${ITENS[D.premio.item].nome}`;
      const ok = await c.escolha(D.nome, `${D.desc} Prêmio: ${P}.`, ['Começar', 'Agora não']);
      if (ok === 0) { this.estado = 'jogando'; this.comecarDesafio(ids[i]); }
    });
  },
  confirmarDesafio(id){ this.comecarDesafio(id); },

  comecarDesafio(id){
    const D = DESAFIOS[id];
    this.desafio = { id, n: 0, t: D.tempo, t0: this.agora, jog: this.jogAtivo || 0 };
    this.faixa(`Desafio: ${D.nome}! ${D.desc}`, 4000); som('missao');
    this.atualizarTextoVila();
  },

  // chamado a cada quadro
  atualizarDesafio(dt){
    const d = this.desafio; if (!d) return;
    d.t -= dt;
    const seg = Math.ceil(d.t);
    if (seg !== d.ultSeg) { d.ultSeg = seg; this.atualizarTextoVila(); if (seg <= 5 && seg > 0) som('menu'); }
    if (d.t <= 0) this.falharDesafio('O tempo acabou!');
  },
  linhasDesafio(){
    const d = this.desafio; if (!d) return [];
    const D = DESAFIOS[d.id];
    return [`⏱ ${D.nome}: ${Math.min(d.n, D.qtd)}/${D.qtd} · ${Math.max(0, Math.ceil(d.t))} s`];
  },

  // um monstro derrotado (senkai: o golpe que derrubou foi de Senkai)
  desafioAbate(e){
    const d = this.desafio; if (!d || (this.jogAtivo || 0) !== d.jog) return;
    if (d.id === 'senkai' && !e.ultimoSenkai) { this.texto(this.p.x, this.p.y - 90, 'Esse não conta: só golpe de Senkai!', '#9fb8bf'); return; }
    d.n++;
    const D = DESAFIOS[d.id];
    this.texto(this.p.x, this.p.y - 90, `${D.nome}: ${d.n}/${D.qtd}`, '#ffe9a8');
    if (d.n >= D.qtd) this.vencerDesafio();
    else this.atualizarTextoVila();
  },
  // o herói levou um golpe
  desafioDano(){ const d = this.desafio; if (d && d.id === 'intocavel' && (this.jogAtivo || 0) === d.jog) this.falharDesafio('Você levou um golpe!'); },

  falharDesafio(motivo){
    const D = DESAFIOS[this.desafio.id]; this.desafio = null;
    this.faixa(`${motivo} Desafio "${D.nome}" perdido. Tente de novo no quadro da vila.`, 4000); som('falhou');
    this.atualizarTextoVila();
  },

  vencerDesafio(){
    const d = this.desafio, D = DESAFIOS[d.id], tempo = this.agora - d.t0; this.desafio = null;
    const primeira = !this.desafiosVencidos[d.id], recorde = !this.recordes[d.id] || tempo < this.recordes[d.id];
    if (recorde) this.recordes[d.id] = Math.round(tempo*10)/10;
    this.desafiosVencidos[d.id] = true;
    let msg = `Desafio vencido: ${D.nome} em ${tempo.toFixed(1)} s${recorde ? ' (novo recorde!)' : ''}.`;
    if (primeira) { this.ganharOuro(D.premio.moedas); const onde = this.receberItem(D.premio.item, true); msg += ` +${D.premio.moedas} moedas e ${ITENS[D.premio.item].nome}${onde === 'mochila' ? ' (na mochila)' : ''}.`; }
    else { this.ganharOuro(PREMIO_REPETIDO); msg += ` +${PREMIO_REPETIDO} moedas.`; }
    $linhaOuro(); this.desenharItens(); this.faixa(msg, 5000); som('conquista');
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(24, this.p.x, this.p.y - 30);
    this.conquistar('desafio1');
    if (Object.keys(DESAFIOS).every(k => this.desafiosVencidos[k])) {
      this.conquistar('desafios');
      if (!this.anciaoVencido && !this.anciao) this.time.delayedCall(5200, () => { this.faixa('A terra treme a leste da floresta... Algo muito antigo acordou.', 5000); this.cameras.main.shake(900, .006); this.criarAnciao(); });
    }
    this.atualizarTextoVila(); this.salvar();
  },

  // ---------- Golem Ancião (chefe escondido) ----------
  criarAnciao(){
    if (this.anciaoVencido || this.anciao || this.modoPvp || this.pvpDados || this.t2) return;
    if (!Object.keys(DESAFIOS).every(k => this.desafiosVencidos[k])) return;
    const e = this.adicionarInimigo('golemAnciao', 'floresta', ANCIAO.x*T + 16, ANCIAO.y*T + 16);
    e.semRespawn = true; this.anciao = e;
  },
  anciaoDerrotado(e){
    this.anciaoVencido = true; this.anciao = null;
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    this.time.delayedCall(500, () => { e.s.destroy(); e.sb.destroy(); });
    this.cameras.main.shake(700, .012);
    this.particulas.setParticleTint(0xb08a5a); this.particulas.explode(40, e.x, e.y - 30);
    this.faixa('Você derrotou o Golem Ancião! A floresta inteira respira aliviada.', 5000); som('conquista');
    this.conquistar('anciao'); this.salvar();
  },
};

function $linhaOuro(){ const el = document.getElementById('linhaOuro'); if (el) el.style.display = ''; }
