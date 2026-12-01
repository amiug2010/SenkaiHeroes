// Modo online: salas no Firebase Realtime Database (https://senkai-heroes-default-rtdb.firebaseio.com).
// Cada sala tem um código de 4 letras e guarda:
//   salas/CODIGO/info        { modo, estado: 'espera' | 'luta' | 'fim', rodada, vencedor }
//   salas/CODIGO/jogadores   { id: { nome, heroi, vitorias, entrou } }   (até 5)
//   salas/CODIGO/pos         { id: estado do herói, enviado ~10 vezes por segundo }
//   salas/CODIGO/dano/id     golpes recebidos (cada um some depois de aplicado)
// Cada jogador manda só no próprio herói: anda, ataca e diz em quem acertou; quem leva o golpe desconta a própria vida.
// As regras do banco (no console do Firebase) só liberam leitura e escrita dentro de "salas".
import { getDatabase, ref, set, update, get, push, remove, onValue, onChildAdded, onDisconnect, serverTimestamp, runTransaction } from 'firebase/database';
import { appFirebase } from './conta.js';

const URL_DB = 'https://senkai-heroes-default-rtdb.firebaseio.com';
export const MAX_SALA = 5;
let db = null;
const banco = () => { if (!db) db = getDatabase(appFirebase, URL_DB); return db; };
const r = caminho => ref(banco(), caminho);

// identidade deste jogador (por aba do navegador)
export const meuId = (() => { try { return sessionStorage.senkaiId || (sessionStorage.senkaiId = Math.random().toString(36).slice(2, 10)); } catch { return Math.random().toString(36).slice(2, 10); } })();

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const novoCodigo = () => Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random()*LETRAS.length)]).join('');

export async function criarSala(modo, eu){
  let cod = novoCodigo();
  for (let i = 0; i < 5 && (await get(r(`salas/${cod}/info`))).exists(); i++) cod = novoCodigo();
  await set(r(`salas/${cod}/info`), { modo, estado: 'espera', rodada: 0, criada: serverTimestamp() });
  await entrarSala(cod, eu);
  return cod;
}

export async function entrarSala(cod, eu){
  cod = String(cod || '').trim().toUpperCase();
  const info = (await get(r(`salas/${cod}/info`))).val();
  if (!info) throw new Error('Sala não encontrada. Confira o código.');
  const jog = (await get(r(`salas/${cod}/jogadores`))).val() || {};
  if (!jog[meuId] && Object.keys(jog).length >= MAX_SALA) throw new Error('Essa sala já está cheia (5 pessoas).');
  if (nomeRepetido(jog, eu.nome)) throw new Error(`Já tem alguém chamado "${eu.nome}" nessa sala. Escolha outro nome.`);
  await set(r(`salas/${cod}/jogadores/${meuId}`), { nome: eu.nome, heroi: eu.heroi, vitorias: (jog[meuId] && jog[meuId].vitorias) || 0, entrou: serverTimestamp() });
  onDisconnect(r(`salas/${cod}/jogadores/${meuId}`)).remove();
  onDisconnect(r(`salas/${cod}/pos/${meuId}`)).remove();
  return { cod, info };
}

export async function sairSala(cod){
  if (!cod) return;
  try {
    await onDisconnect(r(`salas/${cod}/jogadores/${meuId}`)).cancel(); await onDisconnect(r(`salas/${cod}/pos/${meuId}`)).cancel();
    await remove(r(`salas/${cod}/jogadores/${meuId}`)); await remove(r(`salas/${cod}/pos/${meuId}`)); await remove(r(`salas/${cod}/dano/${meuId}`));
    const resto = (await get(r(`salas/${cod}/jogadores`))).val();
    if (!resto) await remove(r(`salas/${cod}`));   // o último a sair apaga a sala
  } catch (e) { console.warn(e); }
}

export const mudarEu = (cod, dados) => update(r(`salas/${cod}/jogadores/${meuId}`), dados);
export const mudarInfo = (cod, dados) => update(r(`salas/${cod}/info`), dados);
export const ganhouRodada = (cod, id) => runTransaction(r(`salas/${cod}/jogadores/${id}/vitorias`), v => (v || 0) + 1);

export const ouvirInfo = (cod, fn) => onValue(r(`salas/${cod}/info`), s => fn(s.val()));
export const ouvirJogadores = (cod, fn) => onValue(r(`salas/${cod}/jogadores`), s => fn(s.val() || {}));
export const ouvirPos = (cod, fn) => onValue(r(`salas/${cod}/pos`), s => fn(s.val() || {}));

export const enviarPos = (cod, estado) => set(r(`salas/${cod}/pos/${meuId}`), estado).catch(() => {});
export const enviarDano = (cod, alvo, dano, extra) => push(r(`salas/${cod}/dano/${alvo}`), { de: meuId, d: dano, ...(extra || {}) }).catch(() => {});   // extra: { veneno, dps }
// golpes recebidos: aplica e apaga
export const ouvirDano = (cod, fn) => onChildAdded(r(`salas/${cod}/dano/${meuId}`), s => { const v = s.val(); remove(s.ref).catch(() => {}); if (v) fn(v); });
export const limparDano = cod => remove(r(`salas/${cod}/dano/${meuId}`)).catch(() => {});

// dois jogadores com o mesmo nome na sala não pode (maiúsculas e minúsculas contam igual)
export const nomeRepetido = (jogadores, nome) => Object.entries(jogadores || {}).some(([id, j]) => id !== meuId && String(j.nome || '').trim().toLowerCase() === String(nome || '').trim().toLowerCase());

// quem manda na sala: quem entrou primeiro (se ele sair, passa para o próximo)
export function anfitriao(jogadores){
  const ids = Object.keys(jogadores || {});
  ids.sort((a, b) => ((jogadores[a].entrou || 0) - (jogadores[b].entrou || 0)) || a.localeCompare(b));
  return ids[0] || null;
}
