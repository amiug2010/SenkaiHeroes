import { som } from '../audio/efeitos.js';
import { $, recorteReal } from '../util.js';
// primeiro quadro da textura, na resolução real da arte (o getBase64 do Phaser usa o tamanho reduzido)
const imagemDoQuadro = f => { if (!f) return ''; const R = recorteReal(f), c = document.createElement('canvas'); c.width = R.w; c.height = R.h; c.getContext('2d').drawImage(f.source.image, R.x, R.y, R.w, R.h, 0, 0, R.w, R.h); return c.toDataURL(); };
import { T, MW, MH, MUNDO_W, ROXA_X0, ROXA_X1, REINO, MUSEU, ESTRADA, ARENA_COGUMELO , MH_ARCO, CASA_INT, ALDEIA } from '../mundo/constantes.js';
import { MONSTROS } from '../dados/monstros.js';
import { LOJAS } from './lojas.js';
import { MISSOES_VILA } from './vila.js';
import { TROFEUS } from './desafios.js';

// Minimapa (canto da tela) e diário (tecla M): mapa grande, missões e bestiário.
// O minimapa é desenhado a partir de uma imagem pequena do terreno (1 pixel por bloco), feita uma vez só
// e refeita apenas quando o mapa muda (desabamento do túnel). Ele é redesenhado 5 vezes por segundo, não a cada quadro.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const COR_TILE = ['#2f6fa0', '#e3cf8e', '#5f9a43', '#4b8237', '#6e5d4c', '#2a221b', '#4a3d30', '#a8845a', '#6a3f8a', '#563275', '#05040a', '#7d8590'];
const MINI = { w: 150, h: 100, esc: 3 };
const MONTANHA_X = 48;   // coluna onde começa a montanha   // 3 pixels por bloco: mostra 50 x 33 blocos em volta do herói

// Monstros do bestiário (os de MONSTROS, mais o macaco e o skinwalker)
// Bestiário: separado por mundo, na ordem em que o herói encontra os monstros (o lutador do festival não entra).
const doMonstro = id => { const M = MONSTROS[id]; return { id, nome: M.nome, tex: M.tex, info: `Vida ${M.vida} · dano ${M.dano} · ${M.xp} XP` + (M.veneno ? ' · venenoso' : '') }; };
const BESTIARIO = [
  { mundo: 'Mundo normal', lista: [doMonstro('lobo'), doMonstro('loboAlfa'), doMonstro('cobra'),
    { id: 'macaco', nome: 'Macaco', tex: 'macaco', info: '1 XP · joga bananas do alto' }, doMonstro('golem'), { ...doMonstro('loboSombrio'), filtro: 'sombrio' }, { ...doMonstro('loboDourado'), filtro: 'dourado' }, { ...doMonstro('golemAnciao'), filtro: 'anciao' }, { ...doMonstro('chefe'), nome: 'Lobo Gigante (lobisomem)' }] },
  { mundo: 'Mundo roxo', lista: [doMonstro('rato'), doMonstro('aranha'),
    { id: 'skinwalker', nome: 'Skinwalker', tex: 'quimera', info: 'Copia quem ele vê · 40 XP' }] },
];
const DICAS = {
  lobo: 'Anda em bando pela floresta.', loboAlfa: 'Mais forte e rápido que o lobo comum.', cobra: 'Dá um bote rápido quando você chega perto.',
  golem: 'Lento, mas cada golpe dói muito.', rato: 'Morde e envenena. Vive no mundo roxo.', aranha: 'Pula em você e envenena.',
  chefe: 'O lobisomem da clareira. Quando cai para 10% de vida, fica descontrolado.', macaco: 'Não adianta bater nele: derrube a árvore.',
  skinwalker: 'Muda de forma e copia as técnicas dos heróis.',
  loboSombrio: 'Só sai à noite, depois do Lobo Gigante. Some quando amanhece.', loboDourado: 'Raro, de dia. Não ataca: foge. Vale um monte de moedas.', golemAnciao: 'Dorme no leste da floresta. Só acorda para quem vence todos os desafios.',
};

export const sistemaDiario = {
  iniciarDiario(){
    this.abates = {}; this.diarioAberto = false; this._mmT = 0; this._mmChave = null; this._mmBase = null;
  },

  registrarAbate(tipo){
    this.abates[tipo] = (this.abates[tipo] || 0) + 1;
    this.progressoVila(tipo); this.checarTrofeu(tipo);   // troféus do bestiário (src/sistemas/desafios.js)
  },

  // ---------- imagem do terreno ----------
  baseMapa(){
    const chave = `${this.desabou}|${this.tunelFechado}|${this.mapaEncolhido}`;   // (o mapa muda quando o túnel some)
    if (this._mmBase && this._mmChave === chave) return this._mmBase;
    const cv = this._mmBase || document.createElement('canvas'); cv.width = MW; cv.height = MH;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(MW, MH);
    const rgb = COR_TILE.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const c = rgb[this.mapa[y][x]] || rgb[10], i = (y*MW + x)*4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = '#5a3a24'; for (const c of this.casas || []) ctx.fillRect(Math.round(c.x/T) - 1, Math.round(c.y/T) - 2, 3, 2);   // casas da vila
    this._mmBase = cv; this._mmChave = chave;
    return cv;
  },

  // limites (em blocos) da área onde o herói está: o mundo normal ou o mundo roxo
  // (no mundo normal, só da montanha para leste: a praia do começo fica de fora)
  limitesArea(){ return { roxa: [ROXA_X0, ROXA_X1], reino: [REINO.x0, REINO.x1 + 1], museu: [MUSEU.x0, MUSEU.x1 + 1], estrada: [ESTRADA.x0, ESTRADA.x1 + 1], arenaCogumelo: [ARENA_COGUMELO.x0, ARENA_COGUMELO.x1 + 1], casa: [CASA_INT.x0, CASA_INT.x1 + 1], aldeia: [ALDEIA.x0, ALDEIA.x1 + 1] }[this.area] || [this.mapaEncolhido ? this.bordaEsquerda : MONTANHA_X, MUNDO_W]; },
  alturaArea(){ return this.area === 'mundo' ? MH : MH_ARCO; },   // só o mundo normal desce até o fim do mapa

  // pontos de interesse: { x, y (em pixels do mundo), cor, forma }
  marcadores(){
    const L = [], [x0, x1] = this.limitesArea(), dentro = o => o.x/T >= x0 && o.x/T < x1;
    for (const it of this.interativos) {
      if (it.npc) continue;
      const cor = { fogo: '#ff9a3c', poco: '#50dcff', portal: '#b46bff', pilar: '#ff4d6d', bau: '#ffd34d', bauVila: '#ffd34d', pesca: '#9fe8ff', piao: '#ffe066' }[it.tipo];
      const cor2 = cor || (it.tipo === 'busca' ? '#ffe066' : null);
      if (cor2 && dentro(it)) L.push({ x: it.x, y: it.y, cor: cor2, forma: it.tipo === 'piao' || it.tipo === 'busca' ? 'estrela' : 'ponto' });
    }
    for (const n of this.npcs || []) {
      if (!dentro(n) || !n.b.c.visible) continue;
      const missao = (() => { const k = this.missaoDoNpc(n.id); if (!k) return null; const s = this.missoesVila[k].estado; return s === 'nenhuma' || s === 'pronta' || this.conferirPronta(k); })();
      const robson = n.id === 'robson' && this.missaoLobo === 'nenhuma' && this.vilaConcluida();
      L.push({ x: n.x, y: n.y, cor: missao || robson ? '#ffe066' : LOJAS[n.id] ? '#f2c14e' : '#e8e0c8', forma: missao || robson ? 'alerta' : LOJAS[n.id] ? 'loja' : 'npc' });
    }
    if (this.ev) L.push(...this.marcadoresEventos(dentro));   // chuva de estrelas (src/sistemas/eventos.js)
    if (this.temVantagem('olho')) for (const sg of this.segredosNoMapa || []) if (!sg.aberto && dentro(sg)) L.push({ x: sg.x, y: sg.y, cor: '#8fe0ff', forma: 'segredo' });   // Olho de criança
    if (this.tumulo && dentro(this.tumulo)) L.push({ x: this.tumulo.x, y: this.tumulo.y, cor: '#ffd34d', forma: 'tumulo' });   // as moedas de quando desmaiou
    const ch = this.chefe;
    if (ch && ch.s.visible && dentro(ch)) L.push({ x: ch.x, y: ch.y, cor: this.arenaTrancada ? '#8a8a9a' : '#ff3b3b', forma: 'chefe' });
    return L;
  },

  desenharMarcador(ctx, m, x, y, esc){
    const r = Math.max(2, esc*.9);
    ctx.fillStyle = m.cor; ctx.strokeStyle = '#0b141a'; ctx.lineWidth = 1;
    if (m.forma === 'alerta') { ctx.font = `bold ${Math.round(r*4)}px sans-serif`; ctx.textAlign = 'center'; ctx.strokeText('!', x, y + r*1.4); ctx.fillText('!', x, y + r*1.4); return; }
    if (m.forma === 'estrela') { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, rr = i % 2 ? r*.8 : r*2; ctx.lineTo(x + Math.cos(a)*rr, y + Math.sin(a)*rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
    if (m.forma === 'tumulo') { ctx.fillStyle = '#8c8c9c'; ctx.fillRect(x - r, y - r*1.4, r*2, r*2.4); ctx.strokeRect(x - r, y - r*1.4, r*2, r*2.4); ctx.fillStyle = m.cor; ctx.beginPath(); ctx.arc(x, y - r*.1, r*.7, 0, Math.PI*2); ctx.fill(); return; }
    if (m.forma === 'segredo') { ctx.font = `bold ${Math.round(r*3.4)}px sans-serif`; ctx.textAlign = 'center'; ctx.strokeText('?', x, y + r*1.2); ctx.fillText('?', x, y + r*1.2); return; }   // Olho de criança
    if (m.forma === 'chefe') { ctx.beginPath(); ctx.arc(x, y, r*1.8, 0, Math.PI*2); ctx.fill(); ctx.stroke(); return; }
    if (m.forma === 'loja') { ctx.fillRect(x - r, y - r, r*2, r*2); ctx.strokeRect(x - r, y - r, r*2, r*2); return; }
    ctx.beginPath(); ctx.arc(x, y, m.forma === 'npc' ? r*.8 : r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  },

  desenharHeroi(ctx, x, y, esc){
    const a = this.p.ang, r = Math.max(4, esc*1.6);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0b141a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a)*r*1.4, y + Math.sin(a)*r*1.4);
    ctx.lineTo(x + Math.cos(a + 2.4)*r, y + Math.sin(a + 2.4)*r); ctx.lineTo(x + Math.cos(a - 2.4)*r, y + Math.sin(a - 2.4)*r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  },

  // ---------- minimapa ----------
  atualizarMinimapa(dt){
    const mostrar = (this.estado === 'jogando' || this.estado === 'dialogo') && !(this.area === 'mundo' && this.p.x/T < MONTANHA_X) && !this.noBoxe() && this.area !== 'museu' && this.area !== 'estrada' && this.area !== 'arenaCogumelo';
    this.hud('minimapa', 'c', mostrar ? 'on' : '');
    if (!mostrar) return;
    this._mmT -= dt; if (this._mmT > 0) return; this._mmT = .2;
    const cv = $('mmCanvas'), ctx = cv.getContext('2d'), base = this.baseMapa(), E = MINI.esc;
    const vw = MINI.w/E, vh = MINI.h/E, [x0, x1] = this.limitesArea();
    // recorte em volta do herói, sem passar da borda da área (nunca mostra a outra área)
    const sx = Math.max(x0, Math.min(x1 - vw, this.p.x/T - vw/2)), sy = Math.max(0, Math.min(this.alturaArea() - vh, this.p.y/T - vh/2));
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, MINI.w, MINI.h);
    ctx.drawImage(base, sx, sy, vw, vh, 0, 0, MINI.w, MINI.h);
    for (const m of this.marcadores()) {
      const x = (m.x/T - sx)*E, y = (m.y/T - sy)*E;
      if (x < -4 || y < -4 || x > MINI.w + 4 || y > MINI.h + 4) continue;
      this.desenharMarcador(ctx, m, x, y, E);
    }
    this.desenharHeroi(ctx, (this.p.x/T - sx)*E, (this.p.y/T - sy)*E, E);
    this.hud('mmHora', 't', this.textoHora());
  },

  // ---------- diário (mapa grande, missões, bestiário) ----------
  abrirDiario(aba = 'mapa'){
    if (this.bloquearMenuRemoto && this.bloquearMenuRemoto()) return;
    if (this.estado !== 'jogando' || this.pausado || this.diarioAberto) return;
    this.diarioAberto = true; this.inicioMenu = performance.now(); if (!this.onlineNormal) this.scene.pause();   // (no Normal online o jogo não para para os outros)
    $('diario').classList.add('on'); this.abaDiario(aba); som('menu');
  },

  fecharDiario(){
    if (!this.diarioAberto) return;
    this.diarioAberto = false; $('diario').classList.remove('on');
    const pausa = (performance.now() - this.inicioMenu)/1000;
    if (!this.onlineNormal) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; }
    this.input.keyboard.resetKeys(); this.scene.resume();
  },

  abaDiario(aba){
    this.abaAtual = aba;
    document.querySelectorAll('#diarioAbas button').forEach(b => b.classList.toggle('sel', b.dataset.aba === aba));
    $('diarioMapa').style.display = aba === 'mapa' ? '' : 'none';
    $('diarioLista').style.display = aba === 'mapa' ? 'none' : '';
    if (aba === 'mapa') this.desenharMapaGrande();
    else if (aba === 'missoes') this.desenharMissoes();
    else this.desenharBestiario();
  },

  desenharMapaGrande(){
    const cv = $('mapaGrande'), [x0, x1] = this.limitesArea(), larg = x1 - x0, alt = this.alturaArea();
    const esc = Math.max(3, Math.floor(Math.min(640/larg, 360/alt)));
    cv.width = larg*esc; cv.height = alt*esc;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.baseMapa(), x0, 0, larg, alt, 0, 0, cv.width, cv.height);
    for (const m of this.marcadores()) this.desenharMarcador(ctx, m, (m.x/T - x0)*esc, (m.y/T)*esc, esc);
    this.desenharHeroi(ctx, (this.p.x/T - x0)*esc, (this.p.y/T)*esc, esc);
    $('mapaLegenda').innerHTML = [['#ffffff', 'Você'], ['#ffe066', '! Missão'], ['#f2c14e', 'Loja'], ['#ff9a3c', 'Fogueira'], ['#b46bff', 'Portal'], ['#9fe8ff', 'Pescaria'], ['#ff3b3b', 'Chefe'], ['#ffd34d', 'Túmulo das moedas'], ...(this.temVantagem('olho') ? [['#8fe0ff', '? Segredo']] : [])]
      .map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') + `<span>${this.textoHora()}</span>`
      + `<div class="segredosDiario">🗝️ Segredos: ${this.textoSegredos()}</div>`
      + (this.listaVantagens().length ? `<div class="segredosDiario">🎁 Vantagens: ${this.listaVantagens().map(V => `<b title="${V.desc}">${V.nome}</b>`).join(' · ')}</div>` : '');   // histórias dos moradores (src/sistemas/vila.js)   // quantos faltam em cada área (src/sistemas/segredos.js)
  },

  desenharMissoes(){
    const nomes = { aceita: 'Em andamento', pronta: 'Pronta para entregar', concluida: 'Concluída', disponivel: 'Disponível', bloqueada: 'Bloqueada' };
    $('diarioLista').innerHTML = this.listaMissoes().map(m => `<div class="itemDiario ${m.estado}">
      <b>${m.titulo}</b><small>${m.principal ? 'História' : (m.quem ? m.quem + ' · ' : '') + (nomes[m.estado] || '')}${m.progresso ? ' · ' + m.progresso : ''}</small></div>`).join('');
  },

  desenharBestiario(){
    this._imgs = this._imgs || {};
    const img = tex => {
      if (this._imgs[tex] !== undefined) return this._imgs[tex];
      let url = '';
      try { url = this.textures.exists(tex) ? imagemDoQuadro(this.textures.getFrame(tex, 0)) : ''; } catch {}
      return (this._imgs[tex] = url);
    };
    const carta = b => {
      const n = this.abates[b.id] || 0;
      const R = TROFEUS[b.id], tro = R ? (n >= R.meta ? `<small class="trofeu">🏆 Troféu: ${R.bonus}</small>` : `<small class="trofeu falta">Troféu: ${n}/${R.meta} (${R.bonus})</small>`) : '';
      return n ? `<div class="itemDiario besta"><img src="${img(b.tex)}" alt=""${b.filtro ? ` class="filtro-${b.filtro}"` : ''}><div><b>${b.nome}</b><small>${b.info}</small><small>${DICAS[b.id] || ''}</small>${tro}</div><i>${n}×</i></div>`
               : `<div class="itemDiario besta oculto"><span class="interroga">?</span><div><b>???</b><small>Derrote um para descobrir.</small></div></div>`;
    };
    $('diarioLista').innerHTML = `<div class="bestiario">${BESTIARIO.map(g => `<h4>${g.mundo}</h4><div class="grade">${g.lista.map(carta).join('')}</div>`).join('')}</div>`;
  },
};
