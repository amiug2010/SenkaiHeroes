// Espelho da tela para o Normal online (src/sistemas/onlineNormal.js).
// O anfitrião roda o jogo de verdade. Para cada convidado, ele descreve o que está desenhado perto do herói dele
// (imagens, sprites, textos, desenhos, bonecos...) e manda só o que mudou desde o último envio.
// O convidado recria essas peças na tela dele, sem rodar a lógica do jogo (monstros, história, missões).
// O chão do mapa não vai: ele é igual em todos os computadores (o mapa é gerado com a mesma semente).

const LIMIAR_LONGE = 220;   // px: mudança de posição maior que isso aparece na hora (sem deslizar)
const r1 = v => Math.round(v*10)/10, r3 = v => Math.round(v*1000)/1000;

// Diferença entre duas descrições (listas aninhadas): só as posições que mudaram. null = troca tudo.
function remendo(a, b){
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return null;
  const r = {}; let n = 0;
  for (let i = 0; i < b.length; i++) {
    if (a[i] === b[i]) continue;
    if (Array.isArray(a[i]) && Array.isArray(b[i]) && a[i].length === b[i].length && b[i].length > 3) { const sub = remendo(a[i], b[i]); if (sub && !Object.keys(sub).length) continue; r[i] = sub ? { r: sub } : b[i]; }
    else if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) r[i] = b[i]; else continue;
    n++;
  }
  return n ? r : {};
}
function aplicarRemendo(a, r){
  const b = a.slice();
  for (const [i, v] of Object.entries(r)) b[i] = v && typeof v === 'object' && !Array.isArray(v) && v.r ? aplicarRemendo(a[i], v.r) : v;
  return b;
}

// ---------- anfitrião: descreve uma peça ----------
function base(o){
  return [Math.round(o.x), Math.round(o.y), r3(o.scaleX), r3(o.scaleY), r3(o.rotation), r3(o.alpha), o.visible ? 1 : 0, r1(o.depth || 0),
    o.scrollFactorX === 1 ? 1 : r3(o.scrollFactorX), o.scrollFactorY === 1 ? 1 : r3(o.scrollFactorY), o.blendMode || 0];
}
function tinta(o){ return o.isTinted ? [o.tintTopLeft, o.tintFill ? 1 : 0] : 0; }
const primitivo = v => typeof v === 'number' || typeof v === 'boolean';

export function descrever(o){
  const t = o.type;
  if (t === 'Image' || t === 'Sprite') {
    if (!o.texture || !o.frame) return null;
    return ['i', base(o), o.texture.key, o.frame.name, r3(o.originX), r3(o.originY), (o.flipX ? 1 : 0) + (o.flipY ? 2 : 0), tinta(o),
      o.isCropped && o._crop ? [o._crop.x, o._crop.y, o._crop.width, o._crop.height] : 0];
  }
  if (t === 'Text') {
    const st = o.style, e = { fontFamily: st.fontFamily, fontSize: st.fontSize, color: st.color };
    if (st.fontStyle) e.fontStyle = st.fontStyle;
    if (st.strokeThickness) { e.stroke = st.stroke; e.strokeThickness = st.strokeThickness; }
    if (st.align && st.align !== 'left') e.align = st.align;
    if (st.backgroundColor) e.backgroundColor = st.backgroundColor;
    if (st.wordWrapWidth) e.wordWrap = { width: st.wordWrapWidth };
    return ['t', base(o), o.text, e, r3(o.originX), r3(o.originY), o.lineSpacing || 0, tinta(o)];
  }
  if (t === 'Graphics') {
    const cb = o.commandBuffer;
    if (!cb.length) return ['g', base(o), []];
    for (const v of cb) if (!primitivo(v)) return null;   // (desenho com textura: não vai)
    return ['g', base(o), cb.slice()];   // (cópia: o desenho é refeito em cima da mesma lista)
  }
  if (t === 'Container') {
    const filhos = [];
    for (const f of o.list) { const d = descrever(f); if (d) filhos.push(d); }
    return ['c', base(o), filhos];
  }
  if (t === 'TileSprite') {
    return ['ts', base(o), o.texture.key, o.frame.name, o.width, o.height, r1(o.tilePositionX), r1(o.tilePositionY), r3(o.tileScaleX), r3(o.tileScaleY),
      r3(o.originX), r3(o.originY), tinta(o), o.espelhoCirculo || 0];
  }
  if (t === 'Rectangle' || t === 'Ellipse' || t === 'Arc') {
    return ['f', base(o), t, o.width, o.height, o.radius || 0, o.startAngle || 0, o.endAngle || 0, o.anticlockwise ? 1 : 0,
      o.isFilled ? 1 : 0, o.fillColor, r3(o.fillAlpha), o.isStroked ? 1 : 0, o.strokeColor, r3(o.strokeAlpha), o.lineWidth, r3(o.originX), r3(o.originY)];
  }
  return null;   // zonas, partículas (vão como evento), texturas desenhadas e o resto
}

// ---------- convidado: cria e atualiza as peças ----------
function aplicarBase(o, b, novo){
  const [x, y, sx, sy, rot, a, vis, depth, sfx, sfy, blend] = b;
  if (novo || !o._alvo || Math.hypot(o.x - x, o.y - y) > LIMIAR_LONGE) o.setPosition(x, y);
  else if (o.x !== x || o.y !== y) movendo.add(o);   // desliza até lá (suavizarEspelho)
  o._alvo = { x, y };
  o._vis = !!vis;
  o.setScale(sx, sy); o.setRotation(rot); o.setAlpha(a); o.setVisible(o._vis && o._naTela !== false); o.setDepth(depth);
  if (o.setScrollFactor) o.setScrollFactor(sfx, sfy);
  if (o.setBlendMode && o.blendMode !== blend) o.setBlendMode(blend);
}
function aplicarTinta(o, t){
  if (!o.setTint) return;
  if (!t) { if (o.isTinted) o.clearTint(); return; }
  if (t[1]) o.setTintFill(t[0]); else o.setTint(t[0]);
}
const temTextura = (cena, k) => cena.textures.exists(k);

function criar(cena, d, pai){
  const t = d[0];
  let o;
  if (t === 'i') o = cena.add.image(0, 0, temTextura(cena, d[2]) ? d[2] : '__MISSING');
  else if (t === 't') o = cena.add.text(0, 0, '', {});
  else if (t === 'g') o = cena.add.graphics();
  else if (t === 'c') o = cena.add.container(0, 0);
  else if (t === 'ts') o = cena.add.tileSprite(0, 0, d[4], d[5], temTextura(cena, d[2]) ? d[2] : '__MISSING');
  else if (t === 'f') o = d[2] === 'Rectangle' ? cena.add.rectangle(0, 0, d[3], d[4]) : d[2] === 'Ellipse' ? cena.add.ellipse(0, 0, d[3], d[4]) : cena.add.arc(0, 0, d[5]);
  if (!o) return null;
  o._tipoEsp = t;
  if (pai) { cena.children.remove(o); pai.add(o); }
  atualizar(cena, o, d, true);
  return o;
}

function atualizar(cena, o, d, novo){
  const t = d[0];
  aplicarBase(o, d[1], novo);
  if (t === 'i') {
    const k = temTextura(cena, d[2]) ? d[2] : '__MISSING';
    if (o.texture.key !== k || o.frame.name !== d[3]) { try { o.setTexture(k, d[3]); } catch { o.setTexture(k); } }
    o.setOrigin(d[4], d[5]); o.setFlip(!!(d[6] & 1), !!(d[6] & 2)); aplicarTinta(o, d[7]);
    if (d[8]) o.setCrop(d[8][0], d[8][1], d[8][2], d[8][3]); else if (o.isCropped) o.setCrop();
  } else if (t === 't') {
    const est = JSON.stringify(d[3]);
    if (o._est !== est) { o._est = est; o.setStyle(d[3]); }
    if (o.text !== d[2]) o.setText(d[2]);
    o.setOrigin(d[4], d[5]); o.setLineSpacing(d[6]); aplicarTinta(o, d[7]);
  } else if (t === 'g') {
    o.commandBuffer = d[2].slice();
  } else if (t === 'c') {
    // os filhos de um boneco são poucos: refaz quando muda a quantidade, senão atualiza um a um
    const filhos = d[2];
    if (o.list.length !== filhos.length || o.list.some((f, i) => f._tipoEsp !== filhos[i][0])) {
      o.removeAll(true);
      for (const f of filhos) criar(cena, f, o);
    } else o.list.forEach((f, i) => atualizar(cena, f, filhos[i], true));
  } else if (t === 'ts') {
    const k = temTextura(cena, d[2]) ? d[2] : '__MISSING';
    if (o.texture.key !== k || o.frame.name !== d[3]) { try { o.setTexture(k, d[3]); } catch { o.setTexture(k); } }
    if (o.width !== d[4] || o.height !== d[5]) o.setSize(d[4], d[5]);
    o.tilePositionX = d[6]; o.tilePositionY = d[7]; o.tileScaleX = d[8]; o.tileScaleY = d[9]; o.setOrigin(d[10], d[11]); aplicarTinta(o, d[12]);
    const c = d[13];
    if (c && !o._mascara) { const m = cena.make.graphics({ add: false }); m.fillStyle(0xffffff).fillCircle(c.cx, c.cy, c.r); o.setMask(m.createGeometryMask()); o._mascara = m; }
  } else if (t === 'f') {
    if (d[2] === 'Arc') { o.setRadius(d[5]); o.setStartAngle(d[6]); o.setEndAngle(d[7]); }
    else if (o.width !== d[3] || o.height !== d[4]) o.setSize(d[3], d[4]);
    o.isFilled = !!d[9]; o.fillColor = d[10]; o.fillAlpha = d[11];
    o.isStroked = !!d[12]; o.strokeColor = d[13]; o.strokeAlpha = d[14]; o.lineWidth = d[15];
    o.setOrigin(d[16], d[17]);
  }
}

// Convidado: aplica um pacote { n: novas/mudadas [id, descrição], x: ids que sumiram }.
export function aplicarEspelho(cena, mapa, pacote){
  for (const id of pacote.x || []) { const o = mapa.get(id); if (o) { o.destroy(); mapa.delete(id); } }
  for (const item of pacote.n || []) {
    const id = item[0];
    let d = item[1];
    if (item.length === 3) { const ant = mapa.get(id); if (!ant || !ant._desc) continue; d = aplicarRemendo(ant._desc, item[2]); }
    const o = mapa.get(id);
    if (o && o._tipoEsp === d[0] && !(d[0] === 'f' && o.type !== { Rectangle: 'Rectangle', Ellipse: 'Ellipse', Arc: 'Arc' }[d[2]])) { atualizar(cena, o, d, false); o._desc = d; }
    else { if (o) o.destroy(); const novo = criar(cena, d, null); if (novo) { novo._desc = d; mapa.set(id, novo); } }
  }
}

// Convidado, a cada quadro: as peças deslizam até a posição recebida (os envios chegam ~10 vezes por segundo).
// (só as peças que estão a caminho de algum lugar; as paradas não custam nada)
const movendo = new Set();
export function suavizarEspelho(mapa, dt){
  const k = 1 - Math.exp(-dt*14);
  for (const o of movendo) {
    const a = o._alvo;
    if (!a || !o.scene) { movendo.delete(o); continue; }
    if (Math.abs(o.x - a.x) < .3 && Math.abs(o.y - a.y) < .3) { o.setPosition(a.x, a.y); movendo.delete(o); continue; }
    o.setPosition(o.x + (a.x - o.x)*k, o.y + (a.y - o.y)*k);
  }
}

// Convidado, de vez em quando: o que está fora da câmera não é desenhado (o Phaser desenharia tudo, até o que não aparece).
export function recortarEspelho(mapa, cam){
  const v = cam.worldView, m = 160;
  for (const o of mapa.values()) {
    if (o.type === 'Graphics' || o.scrollFactorX !== 1) continue;
    const dentro = o.x > v.x - m - 200 && o.x < v.right + m + 200 && o.y > v.y - m && o.y < v.bottom + m + 260;
    if (dentro === (o._naTela !== false)) continue;
    o._naTela = dentro; o.setVisible(dentro && o._vis !== false);
  }
}

// ---------- anfitrião: o que mudou para um convidado ----------
// estado do convidado: { enviado: Map(id -> texto), ids: WeakMap(peça -> id) compartilhado }
let proximoId = 1;
const idDe = new WeakMap(), porId = new Map();
export function idEspelho(o){ let id = idDe.get(o); if (!id) { id = proximoId++; idDe.set(o, id); porId.set(id, o); } return id; }
export function zerarIds(){ porId.clear(); }

// visao: { x0, y0, x1, y1 } (mundo); pular: Set de peças que esse convidado desenha sozinho (o próprio herói)
// cache: um Map criado a cada envio e dividido entre os convidados (cada peça é descrita uma vez só por envio,
// e não uma vez por convidado: com 3 ou 4 convidados isso pesava muito no anfitrião)
export function diferencas(cena, est, visao, pular, cache = null){
  const n = [], vistos = new Set(), x = [];
  for (const o of cena.children.list) {
    if (o.espelhoNao) continue;
    if (pular.has(o)) {   // o convidado passou a desenhar essa peça sozinho: a cópia some da tela dele
      const id = idDe.get(o); if (id && est.enviado.has(id)) { est.enviado.delete(id); x.push(id); }
      continue;
    }
    const t = o.type;
    if (t !== 'Graphics' && o.scrollFactorX === 1) {   // fora da área do convidado: não manda (o que já foi mandado fica como está)
      if (o.x < visao.x0 || o.x > visao.x1 || o.y < visao.y0 || o.y > visao.y1) continue;
    }
    if (!o.visible && !est.enviado.has(idDe.get(o))) continue;   // invisível e nunca mandado: nada a fazer
    let c = cache && cache.get(o);
    if (!c) { const d = descrever(o); c = d ? { d, txt: JSON.stringify(d) } : { d: null }; if (cache) cache.set(o, c); }
    if (!c.d) continue;
    const d = c.d, id = idEspelho(o), txt = c.txt;
    vistos.add(id);
    const ant = est.enviado.get(id);
    if (!ant || ant.txt !== txt) {
      const r = ant ? remendo(ant.d, d) : null;
      n.push(r && JSON.stringify(r).length < txt.length*.8 ? [id, 0, r] : [id, d]);
      est.enviado.set(id, { txt, d });
    }
  }
  // peças destruídas desde o último envio, e as que ficaram muito longe do convidado
  // (ele apaga; se ele voltar para perto, elas são mandadas de novo)
  const L = 1400, longe = o => o.type !== 'Graphics' && o.scrollFactorX === 1 && (o.x < visao.x0 - L || o.x > visao.x1 + L || o.y < visao.y0 - L || o.y > visao.y1 + L);
  for (const id of est.enviado.keys()) {
    if (vistos.has(id)) continue;
    const o = porId.get(id);
    if (!o || !o.scene || !o.active) { x.push(id); est.enviado.delete(id); if (o && !o.scene) porId.delete(id); }
    else if (longe(o)) { x.push(id); est.enviado.delete(id); }
  }
  return { n, x };
}
