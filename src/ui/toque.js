import { $ } from '../util.js';

// Versão para celular: joystick de movimento à esquerda e botões de ação à direita (atacar, dash, técnica,
// Senkai, cura, agachar, descanso e interagir). Dash e logo depois Atacar = dash cortante; Senkai e depois Atacar = soco de Senkai.
// A opção fica guardada no navegador; ela é ligada e desligada no lobby.
// Os métodos de sistemaToque são juntados à cena principal (src/cenas/Jogo.js), por isso usam `this` como a cena.

const CHAVE = 'senkaiHeroes.celular';
export function celularLigado(){
  try { const v = localStorage.getItem(CHAVE); return v === null ? matchMedia('(pointer: coarse)').matches : v === '1'; } catch { return false; }
}
export function ligarCelular(sim){ try { localStorage.setItem(CHAVE, sim ? '1' : '0'); } catch {} }

// Textos que falam de teclas e mouse, trocados pelos botões da versão para celular.
const TROCAS = [
  [/\(1 e 2 selecionam; com o cookie na mão, clique para comer\)/g, '(toque no item para segurar; com o cookie na mão, toque em Atacar para comer)'],
  [/\(clique ou J para usar\)/g, '(toque em Atacar para usar)'],
  [/Aperte o número do slot para segurar\./g, 'Toque no item, no alto da tela, para segurar.'],
  [/\(tecla R\)/g, '(botão Mochila)'], [/: tecla R\)/g, ': botão Mochila)'],
  [/Ataque até 0,3 s antes do dash \(ou até 0,1 s depois\)/g, 'Toque em Dash e logo depois em Atacar'],
  [/Aperte Z para usar/g, 'Toque no botão Técnica para usar'],
  [/Botão direito: dash na direção do cursor/g, 'Botão Dash: dash para onde você está andando'], [/botão direito/g, 'o botão Dash'],
  [/aperte Espaço e o ataque juntos/gi, 'toque em Senkai e depois em Atacar'], [/Aperte o Espaço e o ataque ao mesmo tempo/g, 'Toque em Senkai e depois em Atacar'], [/Espaço e ataque juntos/g, 'Senkai e depois Atacar'],
  [/Segurar Espaço/g, 'Segurar o botão Senkai'], [/Aperte Espaço junto com o ataque/g, 'Toque em Senkai junto com Atacar'], [/\(Espaço\)/g, '(botão Senkai)'],
  [/E o Espaço também defende/g, 'E o botão Senkai também defende'], [/\(aperte 1 para segurar;/g, '(toque nele, no alto da tela, para segurar;'],
  [/\(com o cookie na mão, clique para comer\)/g, '(com o cookie na mão, toque em Atacar para comer)'],
  [/Segure Q/g, 'Segure o botão Cura'], [/segure Q/g, 'segure o botão Cura'],
  [/aperte E no pilar/g, 'toque em Interagir no pilar'],
  // minigames
  [/Aperte Espaço \(ou clique\)/g, 'Toque na tela'], [/aperte Espaço \(ou clique\)/g, 'toque na tela'], [/Aperte Z/g, 'Toque na tela'],
  [/Clique onde/g, 'Toque onde'], [/Aperte a tecla que aparecer \(W, A, S, D ou J; o J também vale com o botão esquerdo do mouse\)/g, 'Toque na tecla que aparecer, nos botões de baixo,'],
  [/Aperte A e D alternando, o mais rápido que puder,/g, 'Toque na tela sem parar, o mais rápido que puder,'],
];
export const paraToque = txt => typeof txt === 'string' ? TROCAS.reduce((t, [de, para]) => t.replace(de, para), txt) : txt;

// Estado dos controles de toque, lido pela cena a cada quadro.
export const toque = { mx: 0, my: 0, cura: false };

// Monta o joystick e os botões uma vez só (os botões chamam a cena que estiver rodando).
export function montarToque(cena){
  const base = $('joy'), bola = $('joyBola');
  let dedo = null, cx = 0, cy = 0;
  const R = 50;
  const mover = (x, y) => {
    let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx/d*R; dy = dy/d*R; }
    bola.style.transform = `translate(${dx}px, ${dy}px)`;
    const f = Math.min(1, d/R);
    toque.mx = f > .25 ? dx/R : 0; toque.my = f > .25 ? dy/R : 0;
  };
  base.addEventListener('pointerdown', ev => {
    ev.preventDefault(); dedo = ev.pointerId; base.setPointerCapture(dedo);
    const r = base.getBoundingClientRect(); cx = r.left + r.width/2; cy = r.top + r.height/2; mover(ev.clientX, ev.clientY);
  });
  base.addEventListener('pointermove', ev => { if (ev.pointerId === dedo) mover(ev.clientX, ev.clientY); });
  const soltar = ev => { if (ev.pointerId !== dedo) return; dedo = null; toque.mx = toque.my = 0; bola.style.transform = ''; };
  base.addEventListener('pointerup', soltar); base.addEventListener('pointercancel', soltar);

  // joystick de ataque: toque em qualquer lugar da metade direita da tela (fora dos outros botões).
  // Arrastou: aparece a mira no chão e, ao soltar, o golpe vai para lá. Só tocou: mira automática no inimigo mais perto.
  const zona = $('zonaAtaque'), baseM = $('miraBase'), bolaM = $('miraBola'), RM = 46, MORTO = 16;
  let dedoA = null, ax = 0, ay = 0;
  zona.addEventListener('pointerdown', ev => {
    if (dedoA !== null) return;
    ev.preventDefault(); dedoA = ev.pointerId; zona.setPointerCapture(dedoA);
    const r = zona.getBoundingClientRect(); ax = ev.clientX; ay = ev.clientY;
    baseM.style.left = (ev.clientX - r.left) + 'px'; baseM.style.top = (ev.clientY - r.top) + 'px';
    baseM.classList.add('on'); baseM.classList.remove('mirando'); bolaM.style.transform = ''; toque.mira = null;
  });
  zona.addEventListener('pointermove', ev => {
    if (ev.pointerId !== dedoA) return;
    let dx = ev.clientX - ax, dy = ev.clientY - ay; const d = Math.hypot(dx, dy);
    if (d > RM) { dx = dx/d*RM; dy = dy/d*RM; }
    bolaM.style.transform = `translate(${dx}px, ${dy}px)`;
    if (d > MORTO) { toque.mira = { ang: Math.atan2(dy, dx) }; baseM.classList.add('mirando'); }
    else { toque.mira = null; baseM.classList.remove('mirando'); }
  });
  const soltarA = ev => {
    if (ev.pointerId !== dedoA) return;
    dedoA = null; baseM.classList.remove('on', 'mirando');
    const m = toque.mira; toque.mira = null;
    const c = cena(); if (!c || !c.acaoToque || ev.type === 'pointercancel') return;
    if (m) c.acaoToque('ataqueMira', m.ang); else c.acaoToque('ataque', true);
  };
  zona.addEventListener('pointerup', soltarA); zona.addEventListener('pointercancel', soltarA);

  // segurar o dedo num botão não abre o menu do navegador (e não para a cura)
  $('palco').addEventListener('contextmenu', ev => { if (document.body.classList.contains('celular')) ev.preventDefault(); });
  document.querySelectorAll('#toque [data-acao]').forEach(b => {
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); b.classList.add('apertado'); const c = cena(); if (c && c.acaoToque) c.acaoToque(b.dataset.acao, true); });
    const fim = () => { b.classList.remove('apertado'); const c = cena(); if (c && c.acaoToque) c.acaoToque(b.dataset.acao, false); };
    b.addEventListener('pointerup', fim); b.addEventListener('pointercancel', fim); b.addEventListener('pointerleave', fim);
  });
  aplicarPosicoes();
}

// ---------- posição dos botões (o jogador arrasta cada botão para onde quiser; fica guardado no navegador) ----------
const CHAVE_POS = 'senkaiHeroes.posBotoes';
const editaveis = () => [...document.querySelectorAll('#toque [data-acao], #joy')];
const chaveDe = el => el.id === 'joy' ? 'joy' : el.dataset.acao;
// Posição padrão: botões da direita a 140%, os da esquerda a 100% (Mochila em cima, Agachar ao lado, Descansar embaixo)
// e o joystick de movimento a 170%. Vale para quem nunca mexeu nos botões e para o botão "Posição padrão".
// ([dx, dy, tamanho em %], deslocando cada botão a partir do lugar dele no CSS)
const PADRAO = {
  joy: [0, 22, 170],
  mochila: [-22, -58, 100], agachar: [39, 39, 100], descanso: [-22, -44, 100],
  tecnica: [-94, 9, 140], cura: [145, -68, 140], senkai: [-65, 77, 140], dash: [68, -3, 140], interagir: [-285, 185, 140],
};
const copiaPadrao = () => JSON.parse(JSON.stringify(PADRAO));
function lerPosicoes(){ try { return JSON.parse(localStorage.getItem(CHAVE_POS)) || copiaPadrao(); } catch { return copiaPadrao(); } }
function gravarPosicoes(pos){ try { localStorage.setItem(CHAVE_POS, JSON.stringify(pos)); } catch {} }
// (a propriedade `translate` desloca o botão a partir do lugar padrão, sem atrapalhar o `transform` de escala do CSS)
// (e a propriedade `scale` muda o tamanho de cada um: [dx, dy, tamanho em %])
export function aplicarPosicoes(pos = lerPosicoes()){
  for (const el of editaveis()) {
    const v = pos[chaveDe(el)];
    el.style.translate = v ? `${v[0]}px ${v[1]}px` : '';
    el.style.scale = v && v[2] && v[2] !== 100 ? String(v[2]/100) : '';
  }
}
const NOMES_BOTOES = { joy: 'Joystick', pausa: 'Pausa', descanso: 'Descansar', mochila: 'Mochila', agachar: 'Agachar', interagir: 'Interagir', ataque: 'Atacar', dash: 'Dash', tecnica: 'Técnica', senkai: 'Senkai', cura: 'Cura' };
let edicao = null;
export const estaEditandoBotoes = () => !!edicao;
export function editarBotoes(ligar, aoFim){
  const T = $('toque');
  if (!ligar) {
    if (!edicao) return;
    T.removeEventListener('pointerdown', edicao.pegar, true); window.removeEventListener('pointermove', edicao.mover); window.removeEventListener('pointerup', edicao.soltar);
    T.classList.remove('editando'); $('editarToque').classList.remove('on'); edicao = null;
    T.querySelectorAll('.escolhido').forEach(e => e.classList.remove('escolhido')); return;
  }
  const pos = lerPosicoes(); let arrasto = null, escolhido = null;
  const tam = $('posTamanho'), txtTam = $('posTamanhoTxt'), nome = $('posEscolhido');
  // o botão tocado por último fica escolhido, e a barra de tamanho muda só ele
  const escolher = el => {
    if (escolhido) escolhido.classList.remove('escolhido');
    escolhido = el; el.classList.add('escolhido');
    const v = pos[chaveDe(el)] || [0, 0, 100];
    tam.disabled = false; tam.value = v[2] || 100; txtTam.textContent = `${tam.value}%`; nome.textContent = NOMES_BOTOES[chaveDe(el)] || '';
  };
  tam.disabled = true; tam.value = 100; txtTam.textContent = ''; nome.textContent = 'toque num botão';
  tam.oninput = () => {
    if (!escolhido) return;
    const k = chaveDe(escolhido), v = pos[k] || [0, 0, 100];
    pos[k] = [v[0], v[1], +tam.value]; txtTam.textContent = `${tam.value}%`;
    aplicarPosicoes(pos); gravarPosicoes(pos);
  };
  const pegar = ev => {
    if (ev.target.closest && ev.target.closest('#editarToque')) return;   // a barra de tamanho e os botões "Posição padrão" e "Pronto" funcionam normalmente
    const el = ev.target.closest && ev.target.closest('#toque [data-acao], #joy');
    ev.preventDefault(); ev.stopPropagation(); if (!el) return;
    // quanto o botão anda na tela para cada 1 px de `translate` (escala do celular, zoom da interface...)
    escolher(el);
    const k = chaveDe(el), v = pos[k] || [0, 0, 100], r0 = el.getBoundingClientRect();
    el.style.translate = `${v[0] + 100}px ${v[1]}px`; const f = Math.max(.1, (el.getBoundingClientRect().left - r0.left)/100);
    el.style.translate = `${v[0]}px ${v[1]}px`;
    arrasto = { el, k, v, f, x: ev.clientX, y: ev.clientY, r0, palco: $('palco').getBoundingClientRect() };
    el.classList.add('arrastando');
  };
  const mover = ev => {
    if (!arrasto) return;
    const A = arrasto, P = A.palco;
    // o botão não sai da tela do jogo
    const dx = Math.min(Math.max(ev.clientX - A.x, P.left - A.r0.left), P.right - A.r0.right);
    const dy = Math.min(Math.max(ev.clientY - A.y, P.top - A.r0.top), P.bottom - A.r0.bottom);
    pos[A.k] = [Math.round(A.v[0] + dx/A.f), Math.round(A.v[1] + dy/A.f), A.v[2] || 100];
    A.el.style.translate = `${pos[A.k][0]}px ${pos[A.k][1]}px`;
  };
  const soltar = () => { if (!arrasto) return; arrasto.el.classList.remove('arrastando'); arrasto = null; gravarPosicoes(pos); };
  edicao = { pegar, mover, soltar };
  T.addEventListener('pointerdown', pegar, true); window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
  T.classList.add('editando'); $('editarToque').classList.add('on');
  $('bPosPadrao').onclick = () => { for (const k in pos) delete pos[k]; Object.assign(pos, copiaPadrao()); gravarPosicoes(pos); aplicarPosicoes(pos); if (escolhido) escolher(escolhido); };
  $('bPosPronto').onclick = () => { editarBotoes(false); if (aoFim) aoFim(); };
}

export const sistemaToque = {
  // Um botão foi apertado (apertou = true) ou solto (false).
  acaoToque(acao, apertou){
    let miraAng = null;   // ataque mirado pelo joystick de ataque: apertou = ângulo
    if (acao === 'ataqueMira') { miraAng = apertou; acao = 'ataque'; apertou = true; }
    if (acao === 'cura') toque.cura = apertou;
    if (acao === 'senkai') toque.espaco = apertou;   // segurar = block
    if (acao === 'interagir') toque.interagir = apertou;   // segurar em cima do túmulo = reviver
    if (!apertou) return;
    if (acao === 'pausa') { this.pausar(); return; }
    if (this.ehConvidado && this.ehConvidado() && this.onlineNormal.fala) { if (acao !== 'mochila' && acao !== 'pausa') this.passarFala(); return; }   // a conversa do convidado é dele
    if (this.ehConvidado && this.ehConvidado()) {   // Normal online: o botão vai para o anfitrião
      const b = { interagir: 'e', descanso: 'f', ataque: 'atk', tecnica: 'z', senkai: 'esp', cura: 'cura', dash: 'dash', mochila: 'mochila', agachar: 'agachar' }[acao];
      if (miraAng !== null) { const O = this.onlineNormal; O.angMira = miraAng; O.miraAte = performance.now() + 400; }   // a mira vai junto na próxima entrada
      if (b) this.botaoConvidado(b); return;
    }
    if (this.emConversaAqui()) { this.avancarDialogo(); return; }
    if (this.estado === 'cena') { this.avancarCena(); return; }
    if (this.estado !== 'jogando') return;
    const p = this.p;
    if (acao === 'interagir') { this.toqueInteragir = true; return; }
    if (acao === 'descanso') { this.descansarAqui(); return; }
    if (acao === 'mochila') { this.abrirInventario(); return; }
    if (this.heroiPreso()) return;
    if (p.descanso !== null) { p.descanso = null; this.texto(p.x, p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
    if (acao === 'ataque') { if (miraAng !== null) { p.ang = miraAng; p.miraFixa = this.agora; } this.atacar(); }
    else if (acao === 'tecnica') this.usarTecnica();
    else if (acao === 'senkai') this.apertarEspaco();   // perfect block na hora do golpe; junto com o ataque, soco de Senkai
    else if (acao === 'cura') this.iniciarCura();
    else if (acao === 'dash') this.iniciarDash();   // dash e logo depois Atacar = dash cortante; Senkai e depois Dash = dash cortante de Senkai
    else if (acao === 'agachar') this.alternarAgachar();
  },

  // Mira no chão enquanto o joystick de ataque está puxado: a área do golpe em branco; com a superball (ou o arco), a trajetória.
  desenharMiraToque(){
    if (!this.gMira || !this.gMira.scene) this.gMira = this.add.graphics().setDepth(5);
    const g = this.gMira;
    g.clear();
    const m = toque.mira, p = this.p;
    if (!m || !p || p.morto || this.estado !== 'jogando' || !this.modoCelular) { g.setVisible(false); return; }
    g.setVisible(true);
    const item = this.itemEquipado && this.itemEquipado(), a = m.ang, x = p.x, y = p.y - 4;
    g.setDepth(p.y - 2);
    if (item && (item.bola || item.arcoFlecha)) {   // trajetória (a superball vai e volta; a flecha segue reto)
      const L = item.bola ? 270 : (this.alcanceArco ? this.alcanceArco() : 304), larg = item.bola ? 16 : 8;
      const nx = -Math.sin(a), ny = Math.cos(a), fx = x + Math.cos(a)*L, fy = y + Math.sin(a)*L;
      g.fillStyle(0xffffff, .22).beginPath();
      g.moveTo(x + nx*larg/2, y + ny*larg/2); g.lineTo(fx + nx*larg/2, fy + ny*larg/2); g.lineTo(fx - nx*larg/2, fy - ny*larg/2); g.lineTo(x - nx*larg/2, y - ny*larg/2);
      g.closePath().fillPath();
      g.lineStyle(2, 0xffffff, .55).strokeCircle(fx, fy, item.bola ? 12 : 7);
      for (let t = 40; t < L; t += 40) g.fillStyle(0xffffff, .5).fillCircle(x + Math.cos(a)*t, y + Math.sin(a)*t, 2.5);
      return;
    }
    const r = this.alcanceGolpe ? this.alcanceGolpe() + 10 : 60, abre = 1.15;   // golpe na mão: o leque do ataque
    g.fillStyle(0xffffff, .22).slice(x, y, r, a - abre, a + abre, false).fillPath();
    g.lineStyle(2, 0xffffff, .5).beginPath().arc(x, y, r, a - abre, a + abre, false).strokePath();
  },

  // Mostra só os botões das habilidades já aprendidas (e o de interagir quando há algo perto).
  atualizarBotoesToque(interagir){
    if (!this.modoCelular) return;
    const vis = { dash: this.dash, tecnica: this.tecnica, senkai: this.senkai, cura: this.cura, interagir: !!interagir };
    for (const k in vis) this.hud('bt_' + k, 'd', vis[k] ? '' : 'none');
    if (interagir) this.hud('bt_interagirTxt', 't', interagir);
  },
};
