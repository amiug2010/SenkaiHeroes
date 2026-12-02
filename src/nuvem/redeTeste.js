// Banco de teste (só para desenvolvimento): imita as funções do Firebase Realtime Database usadas pelo modo online,
// guardando tudo no localStorage do navegador. Abas do mesmo navegador conversam entre si pelo evento 'storage'.
// Liga com localStorage.redeTeste = '1' (e recarregue a página). Ninguém mais vê essas salas.

// Cada valor gravado fica numa chave própria do localStorage ("rt:caminho"), para duas abas não apagarem o que a outra gravou.
const P = 'rt:';
const partes = c => c.split('/').filter(Boolean);
const norm = c => partes(c).join('/');
function chavesSob(c){ const base = P + norm(c); const L = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === base || k.startsWith(base + '/')) L.push(k); } return L; }
function lerCaminho(c){
  const base = P + norm(c); let raiz;
  for (const k of chavesSob(c)) {
    let v; try { v = JSON.parse(localStorage.getItem(k)); } catch { continue; }
    if (k === base) { if (raiz === undefined || typeof raiz !== 'object') raiz = v; continue; }
    if (raiz === undefined || raiz === null || typeof raiz !== 'object') raiz = {};
    const ps = k.slice(base.length + 1).split('/'); let o = raiz;
    for (let i = 0; i < ps.length - 1; i++) { if (typeof o[ps[i]] !== 'object' || o[ps[i]] === null) o[ps[i]] = {}; o = o[ps[i]]; }
    o[ps[ps.length - 1]] = v;
  }
  return raiz === undefined ? null : raiz;
}
const apagar = c => { for (const k of chavesSob(c)) localStorage.removeItem(k); };
const limpo = v => v === undefined ? null : JSON.parse(JSON.stringify(v));

const ouvintes = new Set();
function avisar(){
  for (const L of [...ouvintes]) {
    const v = lerCaminho(L.c);
    if (L.tipo === 'valor') { const t = JSON.stringify(v); if (t !== L.ult) { L.ult = t; L.fn(foto(L.c, v)); } }
    else for (const k of Object.keys(v || {}).sort()) if (!L.vistos.has(k)) { L.vistos.add(k); L.fn(foto(L.c + '/' + k, v[k])); }
  }
}
let marcado = false;
const depois = () => { if (marcado) return; marcado = true; setTimeout(() => { marcado = false; avisar(); }, 0); };
window.addEventListener('storage', ev => { if (!ev.key || ev.key.startsWith(P)) depois(); });
const foto = (c, v) => ({ val: () => limpo(v), exists: () => v !== null && v !== undefined, ref: { c }, key: partes(c).pop() });
const gravarEm = (c, v) => { apagar(c); if (v !== null && v !== undefined) localStorage.setItem(P + norm(c), JSON.stringify(v)); depois(); };

export const getDatabase = () => ({});
export const ref = (_, c) => ({ c });
export const serverTimestamp = () => Date.now();
export const set = (r, v) => { gravarEm(r.c, limpo(v)); return Promise.resolve(); };
export const update = (r, v) => { for (const [k, x] of Object.entries(v)) gravarEm(r.c + '/' + k, limpo(x)); return Promise.resolve(); };
export const remove = r => { apagar(r.c); depois(); return Promise.resolve(); };
export const get = r => Promise.resolve(foto(r.c, lerCaminho(r.c)));
let n = 0;
export const push = (r, v) => { const k = Date.now().toString(36).padStart(9, '0') + (n++).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2, 5); gravarEm(r.c + '/' + k, limpo(v)); return Promise.resolve({ key: k }); };
export function onValue(r, fn){ const L = { c: r.c, tipo: 'valor', fn, ult: undefined }; ouvintes.add(L); depois(); return () => ouvintes.delete(L); }
export function onChildAdded(r, fn){ const L = { c: r.c, tipo: 'filho', fn, vistos: new Set() }; ouvintes.add(L); depois(); return () => ouvintes.delete(L); }
export const onDisconnect = () => ({ remove: () => Promise.resolve(), cancel: () => Promise.resolve() });
export const runTransaction = (r, fn) => { gravarEm(r.c, fn(lerCaminho(r.c))); return Promise.resolve(); };
