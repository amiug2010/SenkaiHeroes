import { contextoAudio } from './musica.js';

// Efeitos sonoros curtos, feitos pelo sintetizador (sem arquivos): golpes, dano, moedas, nível, compras, conquistas...
// Têm um volume próprio ("Efeitos"), guardado no navegador. Cada efeito tem um intervalo mínimo para não embolar.

const CHAVE = 'senkaiHeroes.volumeEfeitos';
let volume = (() => { try { const v = parseFloat(localStorage.getItem(CHAVE)); return isNaN(v) ? .6 : v; } catch { return .6; } })();
let saida = null, ruido = null;
const ultimo = {};

export function volumeEfeitos(){ return volume; }
export function mudarVolumeEfeitos(v){
  volume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(CHAVE, String(volume)); } catch {}
  if (saida) saida.gain.value = volume*.5;
}

function preparar(){
  const ctx = contextoAudio(); if (!ctx) return null;
  if (!saida || saida.context !== ctx) {
    saida = ctx.createGain(); saida.gain.value = volume*.5; saida.connect(ctx.destination);
    ruido = ctx.createBuffer(1, ctx.sampleRate*.5, ctx.sampleRate);
    const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
  }
  return ctx;
}

// tom com envelope: frequência que desliza de f1 para f2
function tom(ctx, t, f1, f2, dur, onda = 'square', vol = .3){
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = onda; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + .02);
}
function chiado(ctx, t, dur, filtro = 2000, vol = .3, tipo = 'bandpass'){
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruido; f.type = tipo; f.frequency.value = filtro;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(saida); s.start(t); s.stop(t + dur + .02);
}

const EFEITOS = {
  golpe:    (c, t) => chiado(c, t, .09, 1800, .25),
  acerto:   (c, t) => { tom(c, t, 220, 90, .09, 'square', .18); chiado(c, t, .06, 900, .2); },
  senkai:   (c, t) => { tom(c, t, 300, 900, .18, 'sawtooth', .12); chiado(c, t, .15, 3000, .12); },
  dano:     (c, t) => { tom(c, t, 160, 60, .18, 'sawtooth', .22); },
  dash:     (c, t) => chiado(c, t, .16, 1200, .18, 'highpass'),
  moeda:    (c, t) => { tom(c, t, 988, 988, .07, 'square', .12); tom(c, t + .07, 1319, 1319, .14, 'square', .12); },
  nivel:    (c, t) => [523, 659, 784, 1047].forEach((f, i) => tom(c, t + i*.09, f, f, .2, 'triangle', .22)),
  compra:   (c, t) => { tom(c, t, 660, 660, .06, 'square', .12); tom(c, t + .06, 880, 880, .06, 'square', .12); tom(c, t + .12, 1320, 1320, .16, 'triangle', .14); },
  conquista:(c, t) => [784, 988, 1175, 1568].forEach((f, i) => tom(c, t + i*.07, f, f, .3, 'triangle', .2)),
  missao:   (c, t) => [392, 523, 659].forEach((f, i) => tom(c, t + i*.1, f, f, .25, 'triangle', .2)),
  cura:     (c, t) => tom(c, t, 500, 800, .25, 'sine', .15),
  beber:    (c, t) => { for (let i = 0; i < 3; i++) tom(c, t + i*.08, 400 + i*120, 300 + i*120, .07, 'sine', .15); },
  morte:    (c, t) => { tom(c, t, 330, 55, .9, 'sawtooth', .22); },
  inimigoMorre: (c, t) => { tom(c, t, 300, 70, .22, 'square', .14); chiado(c, t, .18, 600, .15); },
  bloqueado:(c, t) => tom(c, t, 140, 120, .12, 'square', .12),
};
const INTERVALO = { golpe: .05, acerto: .04, dano: .12, moeda: .05 };

export function som(nome){
  const ctx = preparar(), f = EFEITOS[nome]; if (!ctx || !f || volume <= 0) return;
  const t = ctx.currentTime;
  if (ultimo[nome] !== undefined && t - ultimo[nome] < (INTERVALO[nome] ?? .03)) return;
  ultimo[nome] = t;
  try { f(ctx, t + .005); } catch {}
}
