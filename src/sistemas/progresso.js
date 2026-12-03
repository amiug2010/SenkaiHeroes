import { $ } from '../util.js';
import { som } from '../audio/efeitos.js';
import { HEROIS } from '../dados/herois.js';

// Progresso do herói: XP, níveis, pontos de atributo e moedas que caem dos monstros.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const NIVEIS_POR_BIOMA = 5;                 // sem ir para a dimensão roxa, o nível máximo é 5
export const xpParaSubir = n => 10*(n + 1);        // do nível n para o n+1: 20, 30, 40, 50...
export const ATRIBUTOS = [                         // a Resistência só sobe com armaduras, então fica de fora
  { k: 'F', nome: 'Força', efeito: 'dano dos golpes' },
  { k: 'I', nome: 'Inteligência', efeito: 'recarga da técnica (-4% por ponto)' },
  { k: 'V', nome: 'Velocidade', efeito: 'movimento, ataque e dash (menos stamina por ponto)' },
  { k: 'C', nome: 'Carisma', efeito: 'desconto nas lojas (3% por ponto)' },
];
const MAX_ATRIBUTO = 10;
const TIRAR_ATE = 2;   // dá para tirar pontos até o valor inicial do herói menos 2 (o ponto volta para distribuir)

export const sistemaProgresso = {
  iniciarProgresso(){
    this.nivel = 1; this.xp = 0; this.pontos = 0; this.biomas = 1;
    this.moedasChao = []; this.menuAtributos = false;
  },

  nivelMax(){ return NIVEIS_POR_BIOMA*this.biomas; },

  ganharXp(q){
    if (!q || !this.p) return;
    const p = this.p;
    this.texto(p.x + 26, p.y - 74, `+${q} XP`, '#b6f0ff');
    this.xp += q;
    while (this.nivel < this.nivelMax() && this.xp >= xpParaSubir(this.nivel)) { this.xp -= xpParaSubir(this.nivel); this.subirNivel(); }
    if (this.nivel >= this.nivelMax()) this.xp = Math.min(this.xp, xpParaSubir(this.nivel));   // travado até o próximo bioma
  },

  // Cada nível: +1 moeda, +1 ponto de atributo (+1 de Senkai máximo só nos níveis múltiplos de 5), recupera metade da vida e do Senkai, e +1 ponto de atributo.
  subirNivel(){
    const p = this.p, h = this.h;
    this.nivel++; this.pontos++; this.ouro++; som('nivel'); if (this.nivel >= 5) this.conquistar('nivel5'); this.verificarMoedas();
    const ganhaSk = this.nivel % 5 === 0; if (ganhaSk) h.sk += 1;   // o Senkai máximo só sobe nos níveis 5, 10, 15...
    p.vida = Math.min(h.vida, p.vida + h.vida*.5);
    if (!p.reservaAtiva) p.sk = Math.min(h.sk, p.sk + h.sk*.5);
    $('linhaOuro').style.display = ''; this.desenharItens();
    this.particulas.setParticleTint(0xffe066); this.particulas.explode(30, p.x, p.y - 20);
    this.cameras.main.flash(200, 255, 240, 160);
    this.texto(p.x, p.y - 90, `NÍVEL ${this.nivel}!`, '#ffe066');
    this.faixa(`Nível ${this.nivel}! +1 moeda${ganhaSk ? ', +1 de Senkai máximo' : ''}, +1 ponto de atributo (descanse para distribuir).`, 4500);
    this.salvar();
  },

  // ---------- moedas no chão ----------
  soltarMoedas(e){
    const m = e.M.moeda; if (!m || Math.random() >= m.chance) return;
    for (let i = 0; i < m.qtd; i++) {
      const x = e.x + (Math.random() - .5)*30, y = e.y + (Math.random() - .5)*20;
      const spr = this.add.image(x, y - 20, 'moeda').setDepth(y).setScale(1.4);
      this.tweens.add({ targets: spr, y, duration: 450, ease: 'Bounce.easeOut' });
      this.moedasChao.push({ x, y, spr });
    }
  },

  atualizarMoedas(){
    for (let i = this.moedasChao.length - 1; i >= 0; i--) {
      const m = this.moedasChao[i];
      const quem = this.heroisVivos().find(j => { const q = this.dadosJogador(j).p; return Math.hypot(m.x - q.x, m.y - q.y) <= 28; });
      if (quem === undefined) continue;
      const p = this.dadosJogador(quem).p;
      this.ganharOuro(1); m.spr.destroy(); this.moedasChao.splice(i, 1);   // com 2 jogadores, a moeda vai para os dois
      $('linhaOuro').style.display = ''; this.desenharItens();
      this.texto(p.x, p.y - 64, '+1 moeda', '#ffd34d'); som('moeda'); this.verificarMoedas();
    }
  },

  // ---------- pontos de atributo (só depois de descansar) ----------
  abrirAtributos(){
    if (this.pontos <= 0 || this.menuAtributos) return;
    const jg = this.jogadores && this.jogadores[this.jogAtivo];
    if (jg && jg.remoto) {   // Normal online: os pontos do convidado se distribuem na tela dele
      if (jg.atribPendente) return;
      jg.atribPendente = true;
      this.pedirAoConvidado('atrib', { pontos: this.pontos }).then(v => {
        jg.atribPendente = false; if (!v) return;
        Object.assign(this.h, v.h); this.pontos = v.pontos; this.salvar();
      });
      return;
    }
    this.menuAtributos = true; this.inicioMenu = performance.now();
    if (!this.onlineNormal) this.scene.pause();   // (no Normal online o jogo não para para os outros)
    this.desenharAtributos();
    $('atributos').classList.add('on');
  },

  desenharAtributos(){
    const h = this.h;
    $('ptsAtributos').textContent = this.pontos;
    $('notaAtributos').textContent = `Cada atributo vai até ${MAX_ATRIBUTO}. Com o "-", dá para tirar até ${TIRAR_ATE} pontos do valor inicial do herói e usar em outro. A Resistência (${h.R}) só sobe com armaduras.`;
    $('listaAtributos').innerHTML = ATRIBUTOS.map(a => `
      <div class="attr"><b>${a.nome}</b><span>${a.efeito}</span>
      <button class="btn menos" data-k="${a.k}" ${h[a.k] <= this.minimoAtributo(a.k) ? 'disabled' : ''} title="Mínimo: ${this.minimoAtributo(a.k)}">-</button><i>${h[a.k]}</i>
      <button class="btn mais" data-k="${a.k}" ${this.pontos <= 0 || h[a.k] >= MAX_ATRIBUTO ? 'disabled' : ''}>+</button></div>`).join('');
    document.querySelectorAll('#listaAtributos .mais').forEach(b => b.addEventListener('click', () => {
      if (this.pontos <= 0 || this.h[b.dataset.k] >= MAX_ATRIBUTO) return;
      this.h[b.dataset.k]++; this.pontos--; this.desenharAtributos();
    }));
    document.querySelectorAll('#listaAtributos .menos').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k; if (this.h[k] <= this.minimoAtributo(k)) return;
      this.h[k]--; this.pontos++; this.desenharAtributos();
    }));
  },

  // o menor valor que um atributo pode ter: o inicial do herói menos TIRAR_ATE (nunca abaixo de 1)
  minimoAtributo(k){ const H = HEROIS[this.heroiId]; return Math.max(1, (H && H[k] != null ? H[k] : 1) - TIRAR_ATE); },

  fecharAtributos(){
    if (!this.menuAtributos) return;
    this.menuAtributos = false; $('atributos').classList.remove('on');
    const pausa = (performance.now() - this.inicioMenu)/1000;
    if (!this.onlineNormal) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; }
    this.input.keyboard.resetKeys();
    this.scene.resume();
    if (this.respostaAtributos) this.respostaAtributos();   // Normal online: o convidado devolve os pontos para o anfitrião
    this.salvar();
  },
};
