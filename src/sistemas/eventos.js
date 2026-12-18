import { T, MH, MUNDO_W, m1, m0, praia } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';

// Mundo que reage: coisas que acontecem sozinhas conforme a hora do dia.
//   - À noite, depois do Lobo Gigante, lobos sombrios saem para caçar (mais fortes, dão mais XP e moedas). Somem ao amanhecer.
//   - Chuva de estrelas (noite, às vezes): pedaços de estrela caem pela floresta e pela praia. Pegar: XP e o Senkai cheio.
//   - Lobo dourado (dia, às vezes): não ataca, foge rápido; derrotado, solta um monte de moedas. Some ao anoitecer.
// Os moradores comentam o que aconteceu (src/sistemas/interacoes.js: comentarioDoMomento).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const EVENTOS = {
  sombrios: { floresta: 4, praia: 2 },   // quantos lobos sombrios por noite
  chanceEstrelas: .3, estrelas: 7,         // chance de chuva de estrelas por noite, e quantas caem
  chanceDourado: .25,                      // chance de aparecer um lobo dourado por dia
  xpEstrela: 6,
};

export const sistemaEventos = {
  iniciarEventos(){
    this.ev = { noite: undefined, sombrios: [], estrelas: [], dourado: null };
    this.eventosVistos = {};
  },

  // eventos só no jogo normal (não no PvP, no modo de teste, na 2ª temporada nem na tela de um convidado)
  podeEventos(){
    return !this.modoPvp && !this.pvpDados && !this.modoDev && !this.t2 && !(this.ehConvidado && this.ehConvidado()) && this.missoesVila && this.missoesVilaFeitas() >= 1;
  },

  atualizarEventos(){
    const noite = this.escuridao() > .5, E = this.ev;
    if (noite === E.noite) { this.limparEventosMortos(); this.seguirLuzes(); return; }
    const primeira = E.noite === undefined; E.noite = noite;
    if (!this.podeEventos()) return;
    if (noite) this.aoAnoitecer(primeira); else this.aoAmanhecer(primeira);
  },

  aoAnoitecer(quieto){
    this.tirarDourado(true);
    if (this.recompensaDada) {   // lobos sombrios (só depois do Lobo Gigante)
      for (const [zona, n] of Object.entries(EVENTOS.sombrios)) for (let i = 0; i < n; i++) {
        const e = this.criarInimigo('loboSombrio', zona);
        if (e) { e.semRespawn = true; e.luz = this.luzNoturna(e.x, e.y - 14, .32, 0x6f8cff, .9); this.ev.sombrios.push(e); }   // brilho azul em volta dele, no escuro
      }
      this.eventosVistos.sombrios = true;
      if (!quieto) this.time.delayedCall(3200, () => this.faixa('Olhos brilham na floresta... Os lobos sombrios saíram para caçar.', 4000));
    }
    if (Math.random() < EVENTOS.chanceEstrelas) this.chuvaDeEstrelas(quieto);
  },

  aoAmanhecer(quieto){
    for (const e of this.ev.sombrios) this.sumirInimigo(e);
    this.ev.sombrios = [];
    for (const s of this.ev.estrelas) this.tirarEstrela(s, true);
    this.ev.estrelas = [];
    if (Math.random() < EVENTOS.chanceDourado) {
      const e = this.criarInimigo('loboDourado', 'floresta');
      if (e) {
        e.semRespawn = true; this.ev.dourado = e; this.eventosVistos.dourado = true;
        if (!quieto) this.time.delayedCall(3200, () => this.faixa('Um lobo dourado foi visto na floresta! Ele não ataca, mas foge rápido...', 4500));
      }
    }
  },

  seguirLuzes(){
    for (const e of this.ev.sombrios) if (e.luz) e.luz.setPosition(e.x, e.y - 14).setVisible(e.s.visible);
  },
  apagarLuz(e){ if (e.luz) { e.luz.destroy(); e.luz = null; } },

  // monstro de evento que sai de cena sem morrer (o dia chegou): some devagar
  sumirInimigo(e){
    this.apagarLuz(e);
    const i = this.inimigos.indexOf(e); if (i < 0) return;
    this.inimigos.splice(i, 1);
    this.tweens.add({ targets: [e.s, e.sb], alpha: 0, duration: 900, onComplete: () => { e.s.destroy(); e.sb.destroy(); } });
  },
  tirarDourado(){ if (this.ev.dourado) { this.sumirInimigo(this.ev.dourado); this.ev.dourado = null; } },
  // tira da lista os que já foram derrotados
  limparEventosMortos(){
    const E = this.ev;
    if (E.sombrios.length) E.sombrios = E.sombrios.filter(e => this.inimigos.includes(e));
    if (E.dourado && !this.inimigos.includes(E.dourado)) E.dourado = null;
  },
  // derrotado: sai da lista de monstros (ele não renasce)
  aoDerrotarEvento(e){
    this.apagarLuz(e);
    const i = this.inimigos.indexOf(e); if (i >= 0) this.inimigos.splice(i, 1);
    this.time.delayedCall(500, () => { e.s.destroy(); e.sb.destroy(); });
    if (e.tipo === 'loboDourado') { this.eventosVistos.douradoVencido = true; this.faixa('Você pegou o lobo dourado! Olha quanta moeda!', 3500); som('conquista'); this.conquistar('dourado'); }
  },

  // ---------- chuva de estrelas ----------
  texturaEstrela(){
    if (this.textures.exists('estrelaChao')) return;
    const g = this.make.graphics({ add: false }), r = 11, pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, rr = i % 2 ? r*.45 : r; pts.push({ x: 12 + Math.cos(a)*rr, y: 12 + Math.sin(a)*rr }); }
    g.fillStyle(0x2a3a66, 1).fillPoints(pts.map(p => ({ x: p.x, y: p.y + 1 })), true);
    g.fillStyle(0xfff4b8, 1).fillPoints(pts, true);
    g.fillStyle(0xffffff, 1).fillCircle(11, 10, 3);
    g.generateTexture('estrelaChao', 24, 26); g.destroy();
  },
  chuvaDeEstrelas(quieto){
    this.texturaEstrela(); this.eventosVistos.estrelas = true;
    for (let i = 0; i < EVENTOS.estrelas; i++) {
      const praiaZ = i < 2 && !this.mapaEncolhido, ponto = this.lugarLivre(praiaZ ? 'praia' : 'floresta'); if (!ponto) continue;
      const { x, y } = ponto;
      const spr = this.add.image(x, y, 'estrelaChao').setOrigin(.5, .8).setDepth(y);
      const brilho = this.add.circle(x, y - 6, 18, 0xbfe0ff, .4).setDepth(y - 1);
      this.tweens.add({ targets: brilho, scale: 1.7, alpha: 0, duration: 1300, repeat: -1 });
      this.tweens.add({ targets: spr, y: y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      const s = { x, y, spr, brilho, luz: this.luzNoturna(x, y - 8, .55, 0xbfe0ff, 1) };   // a estrela brilha de verdade no escuro
      s.inter = { tipo: 'estrela', x, y, raio: 40, rotulo: 'pegar pó de estrela', acao: () => this.pegarEstrela(s) };
      this.interativos.push(s.inter); this.ev.estrelas.push(s);
    }
    if (!quieto) this.time.delayedCall(6500, () => { this.faixa('Uma chuva de estrelas! Pedaços caíram pela floresta e pela praia. Corra antes do amanhecer!', 5000); som('sino'); });
  },
  pegarEstrela(s){
    this.tirarEstrela(s); this.ev.estrelas = this.ev.estrelas.filter(o => o !== s);
    const p = this.p; p.sk = this.h.sk; this.ganharXp(EVENTOS.xpEstrela);
    this.eventosVistos.estrelasPegas = (this.eventosVistos.estrelasPegas || 0) + 1;
    this.texto(p.x, p.y - 60, `Pó de estrela: +${EVENTOS.xpEstrela} XP e Senkai cheio`, '#cfe8ff'); som('cura');
    this.particulas.setParticleTint(0xcfe8ff); this.particulas.explode(18, s.x, s.y - 10);
    if (!this.ev.estrelas.length) this.faixa('Você pegou todas as estrelas desta noite!', 3000);
  },
  tirarEstrela(s, devagar){
    this.interativos = this.interativos.filter(i => i !== s.inter);
    if (s.luz) { s.luz.destroy(); s.luz = null; }
    this.tweens.killTweensOf([s.spr, s.brilho]);
    if (devagar) this.tweens.add({ targets: [s.spr, s.brilho], alpha: 0, duration: 800, onComplete: () => { s.spr.destroy(); s.brilho.destroy(); } });
    else { s.spr.destroy(); s.brilho.destroy(); }
  },

  // um lugar livre de grama (ou areia) numa região do mundo normal
  lugarLivre(zona){
    for (let n = 0; n < 600; n++) {
      const ty = 3 + Math.random()*(MH - 6), [a, b] = zona === 'praia' ? [praia(ty) + 1, m0(ty) - 3] : [m1(ty) + 3, MUNDO_W - 2];
      const x = (a + Math.random()*(b - a))*T, y = ty*T;
      if ([1, 2, 3].includes(this.tile(x, y)) && !this.bloqueado(x, y, 16) && this.naZona(x, y, zona)) return { x, y };
    }
    return null;
  },

  // pontos no mapa do diário e no minimapa
  marcadoresEventos(dentro){
    const L = [];
    for (const s of this.ev.estrelas) if (dentro(s)) L.push({ x: s.x, y: s.y, cor: '#cfe8ff', forma: 'estrela' });
    return L;
  },
};
