// Segredos espalhados pelo mapa (lista em src/dados/segredos.js): baús escondidos, cristais de Senkai,
// segredos que só um herói consegue abrir e selos que só abrem mais adiante na história.
// Quais já foram achados fica no save (segredos: { id: true }); o diário mostra quantos faltam em cada área.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
import { T } from '../mundo/constantes.js';
import { SEGREDOS, AREAS_SEGREDO, TRAVAS } from '../dados/segredos.js';
import { ITENS } from './missoes.js';
import { HEROIS } from '../dados/herois.js';
import { som } from '../audio/efeitos.js';
import { $ } from '../util.js';

const RAIO_INTERAGIR = 46, RAIO_GOLPE = 20;

export const sistemaSegredos = {
  // Desenhos (feitos uma vez): baú, cristal, pedra rachada, toca, ninho, cadeado e os selos.
  texturasSegredos(){
    const fazer = (k, w, h, f) => { if (this.textures.exists(k)) return; const g = this.make.graphics({}, false); f(g); g.generateTexture(k, w, h); g.destroy(); };
    const chao = (g, w, h) => g.fillStyle(0x000000, .18).fillEllipse(w/2, h - 3, w - 6, 6);
    fazer('segBau', 34, 30, g => {
      chao(g, 34, 30);
      g.fillStyle(0x5a3618, 1).fillRect(3, 9, 28, 18); g.fillStyle(0x8a5a2b, 1).fillRect(5, 11, 24, 14);
      g.fillStyle(0x6b4220, 1).fillRoundedRect(3, 3, 28, 10, { tl: 5, tr: 5, bl: 0, br: 0 }); g.fillStyle(0x9c6a35, 1).fillRoundedRect(5, 5, 24, 6, { tl: 4, tr: 4, bl: 0, br: 0 });
      g.fillStyle(0xd9a62e, 1).fillRect(3, 12, 28, 2).fillRect(15, 10, 4, 7); g.fillStyle(0x3a2410, 1).fillRect(16, 14, 2, 2);
    });
    fazer('segBauAberto', 34, 30, g => {
      chao(g, 34, 30);
      g.fillStyle(0x6b4220, 1).fillRect(3, 1, 28, 9); g.fillStyle(0x2a1a0c, 1).fillRect(5, 9, 24, 5);
      g.fillStyle(0x5a3618, 1).fillRect(3, 12, 28, 15); g.fillStyle(0x8a5a2b, 1).fillRect(5, 14, 24, 11); g.fillStyle(0xd9a62e, 1).fillRect(3, 12, 28, 2);
    });
    fazer('segCadeado', 34, 32, g => {
      chao(g, 34, 32);
      g.fillStyle(0x3a3a44, 1).fillRect(3, 11, 28, 18); g.fillStyle(0x6a6a78, 1).fillRect(5, 13, 24, 14);
      g.fillStyle(0x4a4a56, 1).fillRoundedRect(3, 5, 28, 10, { tl: 5, tr: 5, bl: 0, br: 0 });
      g.lineStyle(3, 0xd9a62e, 1).strokeCircle(17, 15, 4); g.fillStyle(0xffd34d, 1).fillRect(12, 16, 10, 9); g.fillStyle(0x3a2410, 1).fillRect(16, 19, 2, 3);
    });
    fazer('segCristal', 30, 40, g => {
      chao(g, 30, 40);
      g.fillStyle(0x3f9fd6, 1).fillTriangle(15, 2, 25, 18, 15, 36).fillTriangle(15, 2, 5, 18, 15, 36);
      g.fillStyle(0x8fe0ff, 1).fillTriangle(15, 4, 9, 18, 15, 32); g.fillStyle(0xe6fbff, 1).fillTriangle(15, 6, 12, 15, 15, 20);
      g.fillStyle(0x2c7fb3, 1).fillTriangle(7, 20, 11, 28, 4, 34).fillTriangle(23, 22, 27, 34, 20, 34);
    });
    fazer('segPedra', 40, 32, g => {
      chao(g, 40, 32);
      g.fillStyle(0x5d5d66, 1).fillRoundedRect(3, 5, 34, 24, 10); g.fillStyle(0x7d7d88, 1).fillRoundedRect(6, 7, 26, 16, 8);
      g.lineStyle(2, 0x2f2f36, 1).beginPath().moveTo(20, 6).lineTo(17, 13).lineTo(23, 17).lineTo(19, 27).strokePath();
      g.beginPath().moveTo(17, 13).lineTo(10, 16).strokePath();
    });
    fazer('segToca', 42, 30, g => {
      chao(g, 42, 30);
      g.fillStyle(0x5a3a1c, 1).fillEllipse(21, 16, 40, 24); g.fillStyle(0x7a5228, 1).fillEllipse(21, 12, 34, 14);
      g.fillStyle(0x140c06, 1).fillEllipse(21, 19, 16, 11);
      g.lineStyle(3, 0x4a2e14, 1).beginPath().moveTo(4, 22).lineTo(12, 14).strokePath().beginPath().moveTo(38, 22).lineTo(30, 13).strokePath();
    });
    fazer('segNinho', 34, 46, g => {
      chao(g, 34, 46);
      g.fillStyle(0x5a3a1c, 1).fillRect(11, 18, 12, 26); g.fillStyle(0x7a5228, 1).fillRect(13, 18, 4, 26);
      g.fillStyle(0x8a6a3a, 1).fillEllipse(17, 15, 30, 12); g.fillStyle(0x6a4a24, 1).fillEllipse(17, 13, 22, 7);
      g.fillStyle(0xffd34d, 1).fillCircle(14, 11, 3); g.fillStyle(0xfff1a8, 1).fillCircle(13, 10, 1);
    });
    const pedraSelo = (cor, cor2) => g => {
      chao(g, 34, 40);
      g.fillStyle(0x4a4a56, 1).fillRoundedRect(4, 4, 26, 33, { tl: 12, tr: 12, bl: 2, br: 2 }); g.fillStyle(0x6e6e7e, 1).fillRoundedRect(6, 6, 22, 29, { tl: 10, tr: 10, bl: 1, br: 1 });
      g.lineStyle(2, cor, 1).strokeCircle(17, 20, 7).beginPath().moveTo(17, 11).lineTo(17, 29).strokePath().beginPath().moveTo(9, 20).lineTo(25, 20).strokePath();
      g.fillStyle(cor2, 1).fillCircle(17, 20, 2.5);
    };
    fazer('segSelo', 34, 40, pedraSelo(0xffd34d, 0xfff1a8));
    fazer('segSeloRoxo', 34, 40, pedraSelo(0xb46bff, 0xe6c8ff));
  },

  // Cria no mapa os segredos ainda não achados (no começo da partida, depois de carregar o save).
  criarSegredos(){
    this.texturasSegredos();
    this.segredosNoMapa = [];
    for (const S of SEGREDOS) {
      if (this.segredosAchados[S.id]) continue;
      const x = S.x*T + 16, y = S.y*T + 24;
      const tex = { bau: 'segBau', cristal: 'segCristal', pedra: 'segPedra', toca: 'segToca', ninho: 'segNinho', cadeado: 'segCadeado', selo: 'segSelo', seloRoxo: 'segSeloRoxo' }[S.tipo];
      const spr = this.add.image(x, y, tex).setOrigin(.5, 1).setDepth(y);
      // um brilho fraquinho de vez em quando: quem passa perto e presta atenção, nota
      const brilho = this.add.image(x, y - 14, 'faisca').setBlendMode('ADD').setAlpha(0).setDepth(y + 1).setTint(S.tipo === 'seloRoxo' ? 0xb46bff : S.tipo === 'cristal' ? 0x8fe0ff : 0xffd34d);
      this.tweens.add({ targets: brilho, alpha: { from: 0, to: .9 }, scale: { from: .4, to: 1.2 }, duration: 500, yoyo: true, repeat: -1, repeatDelay: 2600 + Math.random()*2000, delay: Math.random()*3000 });
      const s = { S, x, y, spr, brilho };
      s.inter = { tipo: 'segredo', x, y: y - 10, raio: RAIO_INTERAGIR, rotulo: () => this.rotuloSegredo(s), acao: () => this.mexerNoSegredo(s) };
      this.interativos.push(s.inter);
      this.segredosNoMapa.push(s);
    }
  },

  rotuloSegredo(s){
    const t = s.S.tipo;
    if (t === 'bau') return 'abrir o baú';
    if (t === 'cristal') return 'examinar o cristal';
    if (t === 'seloRoxo') return 'examinar o selo roxo';
    return TRAVAS[t].rotulo;
  },

  // Botão de interagir em cima de um segredo.
  mexerNoSegredo(s){
    const t = s.S.tipo, p = this.p;
    if (t === 'bau') { this.abrirSegredo(s, ''); return; }
    if (t === 'cristal') { this.texto(s.x, s.y - 56, 'Um cristal de Senkai... dá um soco de Senkai nele!', '#8fe0ff'); return; }
    if (t === 'seloRoxo') {
      if (this.drConcluida) { this.abrirSegredo(s, 'O selo roxo se apaga: o Senkai do skinwalker não segura mais nada!'); return; }
      this.texto(s.x, s.y - 56, 'O selo pulsa com o mesmo Senkai roxo do portal... ainda não dá para abrir.', '#b46bff'); return;
    }
    const tr = TRAVAS[t];
    if (this.heroiId === tr.heroi) { this.abrirSegredo(s, tr.abre); return; }
    this.texto(s.x, s.y - 56, tr.nao, '#c9d4d8');
  },

  // O golpe alcança um cristal? Com um soco de Senkai ele quebra; com um golpe comum, só um aviso.
  golpeNosCristais(noArco, senkai){
    for (const s of this.segredosNoMapa || []) {
      if (s.S.tipo !== 'cristal' || s.aberto || !noArco(s.x, s.y - 16, RAIO_GOLPE)) continue;
      if (senkai) this.abrirSegredo(s, 'O cristal estoura e o Senkai entra em você!');
      else this.texto(s.x, s.y - 56, 'Só um soco de Senkai quebra o cristal', '#8fe0ff');
    }
  },
  cristalNoGolpe(noArco){ return (this.segredosNoMapa || []).some(s => s.S.tipo === 'cristal' && !s.aberto && noArco(s.x, s.y - 16, RAIO_GOLPE)); },

  abrirSegredo(s, frase){
    if (s.aberto) return;
    s.aberto = true;
    const S = s.S, P = S.premio, p = this.p;
    this.segredosAchados[S.id] = true;
    this.interativos = this.interativos.filter(i => i !== s.inter);
    this.tweens.killTweensOf(s.brilho); s.brilho.destroy();
    if (S.tipo === 'bau' || S.tipo === 'cadeado') s.spr.setTexture('segBauAberto');
    else this.tweens.add({ targets: s.spr, alpha: 0, scaleY: .2, scaleX: 1.3, duration: 400, onComplete: () => s.spr.destroy() });
    this.particulas.setParticleTint(S.tipo === 'cristal' ? 0x8fe0ff : S.tipo === 'seloRoxo' ? 0xb46bff : 0xffd34d);
    this.particulas.explode(20, s.x, s.y - 14);
    som('nivel');
    // prêmio
    const ganhos = [];
    if (P.moedas) { this.ouro += P.moedas; $('linhaOuro').style.display = ''; ganhos.push(`+${P.moedas} moedas`); }
    if (P.skPct) {   // cada herói tem um Senkai bem diferente (o Xeno 4, o Yone 30): o cristal dá uma parte do Senkai dele
      const mais = Math.round((HEROIS[this.heroiId] || this.h).sk*P.skPct/10)/10;
      this.h.sk = Math.round((this.h.sk + mais)*10)/10; p.sk = Math.min(this.h.sk, p.sk + mais); ganhos.push(`+${mais} de Senkai máximo`);
    }
    for (const id of P.itens || []) { const onde = this.receberItem(id, true); if (onde) ganhos.push(ITENS[id].nome); }
    if (P.xp) { this.ganharXp(P.xp); ganhos.push(`+${P.xp} XP`); }
    this.desenharItens();
    const [n, total] = this.contarSegredos(S.area);
    this.faixa(`${frase ? frase + ' ' : ''}Segredo encontrado! ${AREAS_SEGREDO[S.area]}: ${n}/${total}. ${ganhos.join(', ')}.`, 5000);
    this.texto(s.x, s.y - 60, 'Segredo encontrado!', '#ffd34d');
    this.conquistar('segredo1');
    if (this.contarSegredosTodos()[0] === SEGREDOS.length) this.conquistar('segredos');
    this.salvar();
  },

  // [achados, total] de uma área; e de todas juntas
  contarSegredos(area){ const L = SEGREDOS.filter(S => S.area === area); return [L.filter(S => this.segredosAchados[S.id]).length, L.length]; },
  contarSegredosTodos(){ return [SEGREDOS.filter(S => this.segredosAchados[S.id]).length, SEGREDOS.length]; },

  // Texto para o diário: "Floresta 2/7 · Vila 1/1 ..."
  textoSegredos(){
    return Object.keys(AREAS_SEGREDO).map(a => { const [n, t] = this.contarSegredos(a); return `${AREAS_SEGREDO[a]} ${n}/${t}`; }).join(' · ');
  },
};

