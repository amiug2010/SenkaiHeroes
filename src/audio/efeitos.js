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
  // --- novos ---
  tecnica:  (c, t) => { tom(c, t, 200, 1200, .22, 'sawtooth', .12); tom(c, t + .05, 400, 1600, .2, 'triangle', .1); chiado(c, t, .25, 4000, .1); },
  concentrar:(c, t) => tom(c, t, 440, 660, .12, 'sine', .14),
  falhou:   (c, t) => { tom(c, t, 300, 150, .16, 'square', .12); tom(c, t + .14, 200, 90, .22, 'square', .12); },
  certo:    (c, t) => { tom(c, t, 880, 880, .06, 'triangle', .16); tom(c, t + .06, 1175, 1175, .12, 'triangle', .16); },
  portal:   (c, t) => { tom(c, t, 120, 600, .8, 'sine', .2); tom(c, t, 180, 900, .8, 'triangle', .08); chiado(c, t, .8, 2500, .1); },
  uivo:     (c, t) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(520, t + .35); o.frequency.linearRampToValueAtTime(380, t + 1.1);
                        g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.16, t + .2); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); o.connect(g); g.connect(saida); o.start(t); o.stop(t + 1.25); },
  impacto:  (c, t) => { tom(c, t, 120, 35, .35, 'sine', .4); chiado(c, t, .3, 300, .3, 'lowpass'); },
  aviso:    (c, t) => { tom(c, t, 880, 880, .08, 'square', .1); tom(c, t + .12, 880, 880, .08, 'square', .1); },
  menu:     (c, t) => tom(c, t, 700, 900, .05, 'triangle', .1),
  fechar:   (c, t) => tom(c, t, 800, 550, .06, 'triangle', .1),
  fala:     (c, t) => tom(c, t, 520 + Math.random()*160, 480, .035, 'square', .05),
  bau:      (c, t) => { chiado(c, t, .2, 500, .18); [523, 659, 784, 1047, 1319].forEach((f, i) => tom(c, t + .15 + i*.06, f, f, .2, 'triangle', .14)); },
  reviver:  (c, t) => [392, 494, 587, 784].forEach((f, i) => tom(c, t + i*.08, f, f*1.01, .3, 'sine', .18)),
  pegarBola:(c, t) => { tom(c, t, 300, 500, .06, 'square', .12); chiado(c, t, .05, 2500, .1); },
  lancar:   (c, t) => chiado(c, t, .12, 2500, .15, 'highpass'),
  agua:     (c, t) => { chiado(c, t, .25, 900, .14, 'lowpass'); tom(c, t + .05, 600, 300, .1, 'sine', .08); },
  passo:    (c, t) => chiado(c, t, .04, 700, .05, 'lowpass'),
  arvore:   (c, t) => { tom(c, t, 140, 80, .15, 'square', .14); chiado(c, t, .12, 1200, .12); },
  explosao: (c, t) => { chiado(c, t, .6, 400, .35, 'lowpass'); tom(c, t, 90, 30, .5, 'sawtooth', .2); },
  vento:    (c, t) => chiado(c, t, .5, 600, .12, 'bandpass'),
  sino:     (c, t) => [1047, 1568].forEach((f, i) => tom(c, t + i*.02, f, f, 1, 'sine', .14)),
  martelada:(c, t) => { tom(c, t, 180, 50, .2, 'square', .25); chiado(c, t, .1, 800, .2); },
  torcida:  (c, t) => { for (let i = 0; i < 6; i++) chiado(c, t + i*.06, .3, 1200 + Math.random()*1500, .07); },
  transformar:(c, t) => { tom(c, t, 800, 100, .5, 'sawtooth', .12); tom(c, t + .1, 100, 700, .45, 'square', .08); },
  rugido:   (c, t) => { tom(c, t, 110, 70, .7, 'sawtooth', .25); chiado(c, t, .6, 350, .2, 'lowpass'); },
  tumulo:   (c, t) => [392, 330, 262].forEach((f, i) => tom(c, t + i*.15, f, f, .35, 'triangle', .14)),
  equipar:  (c, t) => { chiado(c, t, .05, 3000, .1); tom(c, t + .03, 1400, 1100, .06, 'square', .06); },
  // --- arco do Reino dos Cogumelos ---
  relincho: (c, t) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t);
                        for (let i = 0; i < 6; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 560 : 900, t + .08 + i*.08); o.frequency.linearRampToValueAtTime(300, t + .75);
                        g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.12, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .8); o.connect(g); g.connect(saida); o.start(t); o.stop(t + .82); },
  galope:   (c, t) => { tom(c, t, 220, 160, .05, 'square', .07); chiado(c, t, .04, 1400, .06); tom(c, t + .1, 200, 140, .05, 'square', .06); chiado(c, t + .1, .04, 1200, .05); },
  pulo:     (c, t) => tom(c, t, 260, 720, .16, 'square', .1),
  tapa:     (c, t) => { chiado(c, t, .12, 3500, .35, 'highpass'); tom(c, t, 600, 200, .08, 'square', .12); },
  alarme:   (c, t) => { for (let i = 0; i < 4; i++) tom(c, t + i*.18, i % 2 ? 660 : 880, i % 2 ? 660 : 880, .16, 'square', .1); },
  barreira: (c, t) => { tom(c, t, 60, 220, 1.4, 'sawtooth', .22); tom(c, t, 90, 330, 1.4, 'square', .08); chiado(c, t, 1.2, 500, .2, 'lowpass'); },
  flecha:   (c, t) => { chiado(c, t, .14, 4000, .14, 'highpass'); tom(c, t, 1200, 600, .1, 'sine', .05); },
  corte:    (c, t) => { chiado(c, t, .22, 2600, .18, 'bandpass'); tom(c, t, 900, 300, .18, 'sawtooth', .05); },
  magia:    (c, t) => { [523, 784, 659, 1047].forEach((f, i) => tom(c, t + i*.04, f, f*1.5, .2, 'sine', .07)); },
  soco:     (c, t) => { tom(c, t, 140, 60, .1, 'square', .2); chiado(c, t, .06, 700, .2); },
  plop:     (c, t) => { tom(c, t, 300, 900, .08, 'sine', .18); tom(c, t + .07, 700, 500, .08, 'sine', .1); },
  achar:    (c, t) => [784, 1047, 1319].forEach((f, i) => tom(c, t + i*.08, f, f, .18, 'triangle', .14)),
  fogo:     (c, t) => { for (let i = 0; i < 5; i++) chiado(c, t + i*.09 + Math.random()*.05, .06, 600 + Math.random()*900, .08); },
  grito:    (c, t) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.linearRampToValueAtTime(1300, t + .2); o.frequency.linearRampToValueAtTime(800, t + .6);
                        g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.12, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .65); o.connect(g); g.connect(saida); o.start(t); o.stop(t + .7); },
  block:    (c, t) => { tom(c, t, 300, 180, .1, 'square', .16); chiado(c, t, .08, 1600, .14); },
  perfectBlock: (c, t) => { tom(c, t, 1200, 1800, .08, 'triangle', .18); tom(c, t + .06, 1800, 2400, .12, 'sine', .16); chiado(c, t, .05, 5000, .12, 'highpass'); },
  descanso: (c, t) => [392, 330, 262].forEach((f, i) => tom(c, t + i*.12, f, f*.98, .3, 'sine', .08)),
  agachar:  (c, t) => { tom(c, t, 220, 160, .06, 'triangle', .08); chiado(c, t, .04, 900, .05, 'lowpass'); },
  levantar: (c, t) => tom(c, t, 160, 240, .06, 'triangle', .08),
  atordoado:(c, t) => [1200, 1500, 1200, 1500].forEach((f, i) => tom(c, t + i*.07, f, f, .05, 'sine', .06)),
  clique:   (c, t) => tom(c, t, 900, 1100, .03, 'square', .05),
  vitoria:  (c, t) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tom(c, t + i*.1, f, f, .18, 'square', .1)),
  noite:    (c, t) => [523, 392, 330].forEach((f, i) => tom(c, t + i*.25, f, f, .6, 'sine', .1)),
  manha:    (c, t) => [330, 392, 523, 659].forEach((f, i) => tom(c, t + i*.18, f, f, .5, 'sine', .1)),
};
const INTERVALO = { galope: .25, fogo: .4, golpe: .05, acerto: .04, dano: .12, moeda: .05, fala: .06, passo: .25, menu: .05, aviso: .3 };

// Normal online: o anfitrião escuta os sons tocados para mandar aos convidados
let ouvinte = null;
export function ouvirSons(fn){ ouvinte = fn; }
export function som(nome){
  if (ouvinte) ouvinte(nome);
  const ctx = preparar(), f = EFEITOS[nome]; if (!ctx || !f || volume <= 0) return;
  const t = ctx.currentTime;
  if (ultimo[nome] !== undefined && t - ultimo[nome] < (INTERVALO[nome] ?? .03)) return;
  ultimo[nome] = t;
  try { f(ctx, t + .005); } catch {}
}
