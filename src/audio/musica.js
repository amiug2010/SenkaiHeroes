// Trilhas sonoras do jogo, tocadas por um pequeno sintetizador (Web Audio), sem arquivos de áudio.
// Cada tema tem acordes (um por compasso), baixo, arpejo, melodia e bateria, em passos de semicolcheia (16 por compasso).
// Notação: 'E5' = nota, '-' = segura a nota anterior, '.' = pausa. Na bateria, 'x' = toca.
// O navegador só deixa tocar som depois do primeiro clique ou tecla; até lá, o tema fica guardado e começa sozinho.

const SEMI = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const midi = n => { const m = n.match(/^([A-G][#b]?)(-?\d)$/); return SEMI[m[1]] + (+m[2] + 1)*12; };
const freq = m => 440*Math.pow(2, (m - 69)/12);
const TIPOS = { m: [0, 3, 7], '': [0, 4, 7], dim: [0, 3, 6], sus: [0, 5, 7], aug: [0, 4, 8], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10] };
// 'F#m' -> semitom da raiz e intervalos
const acorde = nome => { const m = nome.match(/^([A-G][#b]?)(.*)$/); return { raiz: SEMI[m[1]], int: TIPOS[m[2]] }; };
const passos = s => s.trim().split(/\s+/);

export const TEMAS = {
  // tela inicial: heroico, em Dó maior
  lobby: { bpm: 104, acordes: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'],
    baixo: 'x.....x.x.....x.', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'triangle', vol: .07 }, pad: { onda: 'sawtooth', vol: .035, oitava: 3 },
    melodia: { onda: 'square', vol: .06, compassos: [
      'E5 - - G5 - - C6 - - - B5 - A5 - G5 -', 'D5 - - - - - G5 - - - F5 - E5 - D5 -',
      'C5 - - E5 - - A5 - - - G5 - E5 - C5 -', 'A4 - - C5 - - F5 - - - E5 - D5 - C5 -',
      'E5 - - G5 - - C6 - - - D6 - E6 - - -', 'D6 - - - B5 - - - G5 - - - B5 - D6 -',
      'C6 - - - A5 - - - F5 - - - A5 - G5 -', 'G5 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x.......x.......', caixa: '....x.......x...', chimbal: '..x...x...x...x.' } },
  // mundo normal: aventura tranquila, em Sol maior
  mundo: { bpm: 90, acordes: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'],
    baixo: 'x.......x...x...', arpejo: { padrao: '0..1..2.0..1..2.', oitava: 4, onda: 'triangle', vol: .06 }, pad: { onda: 'triangle', vol: .04, oitava: 3 },
    melodia: { onda: 'triangle', vol: .08, compassos: [
      'B4 - - - D5 - - - G5 - - - F#5 - E5 -', 'D5 - - - - - - - A4 - - - - - - -',
      'G4 - - - B4 - - - E5 - - - D5 - B4 -', 'C5 - - - - - - - E5 - - - D5 - - -',
      'B4 - - - D5 - - - G5 - - - A5 - B5 -', 'A5 - - - F#5 - - - D5 - - - E5 - F#5 -',
      'G5 - - - E5 - - - C5 - - - E5 - D5 -', 'D5 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x.......x.......', chimbal: '..x...x...x...x.' } },
  // mundo roxo: misterioso, em Ré menor
  roxo: { bpm: 72, acordes: ['Dm', 'Bb', 'Gm', 'A'],
    baixo: 'x...............', arpejo: { padrao: '0.2.1.2.0.2.1.3.', oitava: 4, onda: 'sine', vol: .07 }, pad: { onda: 'sawtooth', vol: .03, oitava: 3, filtro: 700 },
    sinos: { notas: ['D6', 'F6', 'A5', 'C6', 'E6', 'Bb5'], chance: .1, vol: .04 },
    bateria: { kick: 'x.......x.......' } },
  // laboratório abandonado: sombrio, quase parado, com batidas de coração
  laboratorio: { bpm: 60, acordes: ['Cm', 'Db', 'Cm', 'Bdim'],
    baixo: 'x...............', arpejo: { padrao: '0.......2.......', oitava: 5, onda: 'square', vol: .025 }, pad: { onda: 'sawtooth', vol: .04, oitava: 2, filtro: 420 },
    sinos: { notas: ['C6', 'Db6', 'G5', 'F#5', 'B5'], chance: .07, vol: .035 },
    bateria: { kick: 'x..x............' } },
  // luta contra o Lobo Gigante: rápida e agressiva, em Mi menor
  chefe: { bpm: 140, acordes: ['Em', 'C', 'D', 'B'],
    baixo: 'x.x.x.x.x.x.x.x.', baixoOnda: 'sawtooth', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'square', vol: .035 }, pad: { onda: 'sawtooth', vol: .03, oitava: 3 },
    melodia: { onda: 'sawtooth', vol: .055, filtro: 2400, compassos: [
      'E5 - . E5 . G5 - . F#5 - . E5 . D5 - .', 'E5 - - - - - . . G5 - F#5 - E5 - D5 -',
      'D5 - . D5 . F#5 - . E5 - . D5 . C5 - .', 'B4 - - - D#5 - - - F#5 - - - B5 - - -'] },
    bateria: { kick: 'x...x...x...x.x.', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // luta contra o Skinwalker: escura e dissonante
  skinwalker: { bpm: 152, acordes: ['C#m', 'D', 'C#m', 'C'],
    baixo: 'x.xx.xx.x.xx.xx.', baixoOnda: 'sawtooth', arpejo: { padrao: '0.1.2.3.2.1.0.1.', oitava: 4, onda: 'square', vol: .03 }, pad: { onda: 'sawtooth', vol: .035, oitava: 2, filtro: 900 },
    melodia: { onda: 'square', vol: .05, compassos: [
      'C#5 - . G#4 . C#5 . E5 - . D#5 . C#5 . G#4 .', 'D5 - - - . . A4 - D5 - F5 - E5 - D5 -',
      'E5 - . E5 . G#5 - . F#5 - . E5 . D#5 - .', 'C5 - - - E5 - - - G5 - - - C6 - B5 -'] },
    bateria: { kick: 'x..x..x.x..x..x.', caixa: '....x.......x..x', chimbal: 'xxxxxxxxxxxxxxxx' } },
  // minigames de treino: animado, em Fá maior
  treino: { bpm: 124, acordes: ['F', 'C', 'Dm', 'Bb'],
    baixo: 'x...x.x.x...x.x.', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'triangle', vol: .05 },
    melodia: { onda: 'square', vol: .05, compassos: [
      'F5 - A5 - C6 - A5 - F5 - G5 - A5 - - -', 'G5 - - - E5 - C5 - E5 - G5 - - - . .',
      'F5 - - - D5 - A4 - D5 - F5 - A5 - - -', 'Bb5 - A5 - G5 - F5 - G5 - - - - - . .'] },
    bateria: { kick: 'x...x...x...x...', caixa: '....x.......x...', chimbal: '..x...x...x...x.' } },
  // vila de Robson: aconchegante, em Dó maior
  vila: { bpm: 84, acordes: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'],
    baixo: 'x.......x.......', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'triangle', vol: .05 }, pad: { onda: 'triangle', vol: .035, oitava: 3 },
    melodia: { onda: 'triangle', vol: .075, compassos: [
      'E5 - - - G5 - - - C6 - - - B5 - G5 -', 'A5 - - - - - E5 - C5 - - - - - . .',
      'F5 - - - A5 - - - C6 - - - A5 - F5 -', 'G5 - - - - - D5 - B4 - - - - - . .',
      'E5 - - - G5 - - - C6 - - - D6 - E6 -', 'C6 - - - A5 - - - E5 - - - . . . .',
      'D5 - - - F5 - - - A5 - - - G5 - F5 -', 'G5 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x.......x.......', chimbal: '....x.......x...' } },
  // festival: festa animada, em Sol maior
  festival: { bpm: 132, acordes: ['G', 'C', 'D', 'G', 'Em', 'C', 'D', 'D'],
    baixo: 'x...x.x.x...x.x.', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'square', vol: .03 }, pad: { onda: 'triangle', vol: .03, oitava: 3 },
    sinos: { notas: ['G6', 'B6', 'D7'], chance: .05, vol: .025 },
    melodia: { onda: 'square', vol: .05, compassos: [
      'G5 . B5 . D6 - B5 . G5 . A5 . B5 - - -', 'C6 . E6 . G6 - E6 . C6 - D6 - E6 - - -',
      'F#5 . A5 . D6 - A5 . F#5 . G5 . A5 - - -', 'G5 - - - B5 - - - D6 - - - . . . .',
      'E5 . G5 . B5 - G5 . E5 . F#5 . G5 - - -', 'C6 . B5 . A5 - G5 . E5 - G5 - C6 - - -',
      'D6 - C6 - B5 - A5 - F#5 - A5 - D6 - - -', 'D6 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x...x...x...x...', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // PvP: duelo, competitivo, em Ré menor
  pvp: { bpm: 144, acordes: ['Dm', 'Bb', 'C', 'A'],
    baixo: 'x.x.xx.xx.x.xx.x', baixoOnda: 'sawtooth', arpejo: { padrao: '0.2.1.2.0.2.1.2.', oitava: 4, onda: 'square', vol: .035 }, pad: { onda: 'sawtooth', vol: .03, oitava: 3 },
    melodia: { onda: 'sawtooth', vol: .05, filtro: 2500, compassos: [
      'D5 - . F5 . A5 - . D6 - . C6 . A5 - .', 'Bb5 - - - F5 - - - D5 - F5 - Bb5 - - -',
      'C6 - . G5 . E5 - . C5 - . E5 . G5 - .', 'A5 - - - C#6 - - - E6 - - - A5 - - -'] },
    bateria: { kick: 'x...x.x.x...x.x.', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // Toad Raivoso gigante: chefe bravo mas meio cômico, em Si bemol
  raivoso: { bpm: 136, acordes: ['Bbm', 'Gb', 'Ab', 'F'],
    baixo: 'x..xx..xx..xx..x', baixoOnda: 'sawtooth', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 5, onda: 'square', vol: .025 }, pad: { onda: 'sawtooth', vol: .03, oitava: 3, filtro: 1400 },
    melodia: { onda: 'square', vol: .055, compassos: [
      'Bb4 . Db5 . F5 . Bb5 - Ab5 . F5 . Db5 - . .', 'Gb5 - . Gb5 . Bb5 - . Db6 - - - Bb5 - . .',
      'Ab5 . F5 . Eb5 . C5 - Eb5 . Ab5 . C6 - . .', 'A5 - - - F5 - - - C6 - - - A5 - - -'] },
    bateria: { kick: 'x...x...x..xx...', caixa: '....x.......x.x.', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // ----- arco do Reino Toad -----
  // viagem de carroça: alegre, com o baixo "galopando", em Ré maior
  viagem: { bpm: 116, acordes: ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A'],
    baixo: 'x..xx..xx..xx..x', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'triangle', vol: .05 },
    melodia: { onda: 'square', vol: .055, compassos: [
      'F#5 - - A5 - - D6 - - - C#6 - B5 - A5 -', 'E5 - - - - - A5 - - - G5 - F#5 - E5 -',
      'D5 - - F#5 - - B5 - - - A5 - F#5 - D5 -', 'B4 - - D5 - - G5 - - - F#5 - E5 - D5 -',
      'F#5 - - A5 - - D6 - - - E6 - F#6 - - -', 'E6 - - - C#6 - - - A5 - - - C#6 - E6 -',
      'D6 - - - B5 - - - G5 - - - B5 - A5 -', 'A5 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x.....x.x.....x.', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // Reino Toad: brincalhão, notas curtas, em Fá maior
  reinoToad: { bpm: 108, acordes: ['F', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'C'],
    baixo: 'x...x...x...x...', arpejo: { padrao: '0.2.1.2.0.2.1.2.', oitava: 5, onda: 'square', vol: .025 }, pad: { onda: 'triangle', vol: .035, oitava: 3 },
    sinos: { notas: ['F6', 'A6', 'C7', 'G6'], chance: .05, vol: .03 },
    melodia: { onda: 'triangle', vol: .08, compassos: [
      'C5 . F5 . A5 . F5 . C6 - - - A5 - . .', 'D6 . Bb5 . F5 . Bb5 . D6 - C6 - Bb5 - . .',
      'C6 . G5 . E5 . G5 . C6 - - - E6 - . .', 'F5 - - - A5 - - - C6 - - - . . . .',
      'D5 . F5 . A5 . D6 . C6 - A5 - F5 - . .', 'Bb4 . D5 . F5 . Bb5 . A5 - G5 - F5 - . .',
      'E5 . G5 . C6 . E6 . D6 - C6 - Bb5 - A5 -', 'G5 - - - - - - - . . . . . . . .'] },
    bateria: { kick: 'x.......x.......', caixa: '....x.......x...', chimbal: '..x...x...x...x.' } },
  // museu: calmo e elegante, em Lá menor
  museu: { bpm: 76, acordes: ['Am', 'F', 'C', 'G'],
    baixo: 'x.......x.......', arpejo: { padrao: '0.1.2.3.2.1.0.1.', oitava: 4, onda: 'sine', vol: .07 }, pad: { onda: 'triangle', vol: .04, oitava: 3 },
    sinos: { notas: ['A5', 'C6', 'E6', 'G5'], chance: .05, vol: .035 },
    melodia: { onda: 'sine', vol: .07, compassos: [
      'E5 - - - - - D5 - C5 - - - B4 - A4 -', 'F5 - - - - - E5 - D5 - - - C5 - - -',
      'G5 - - - - - E5 - C5 - - - E5 - G5 -', 'D5 - - - - - - - B4 - - - - - - -'] } },
  // invasão do museu: luta rápida e tensa, em Lá menor
  invasao: { bpm: 150, acordes: ['Am', 'F', 'G', 'E'],
    baixo: 'x.x.x.xxx.x.x.xx', baixoOnda: 'sawtooth', arpejo: { padrao: '0.1.2.1.0.1.2.1.', oitava: 4, onda: 'square', vol: .035 }, pad: { onda: 'sawtooth', vol: .03, oitava: 3 },
    melodia: { onda: 'sawtooth', vol: .055, filtro: 2600, compassos: [
      'A5 - . A5 . C6 - . B5 - . A5 . G5 - .', 'A5 - - - F5 - - - C6 - B5 - A5 - F5 -',
      'G5 - . G5 . B5 - . A5 - . G5 . F5 - .', 'E5 - - - G#5 - - - B5 - - - E6 - - -'] },
    bateria: { kick: 'x...x...x...x.x.', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.' } },
  // Aquele Cara Lá: quase silêncio, grave e sinistro, em Dó menor
  aquele: { bpm: 56, acordes: ['Cm', 'Cm', 'Ab', 'G'],
    baixo: 'x...............', baixoOnda: 'sawtooth', pad: { onda: 'sawtooth', vol: .05, oitava: 2, filtro: 380 },
    sinos: { notas: ['C6', 'Db6', 'G5', 'B5'], chance: .06, vol: .04 },
    bateria: { kick: 'x..x............' } },
  // a vila destruída e o fim da temporada: triste, em Lá menor
  desastre: { bpm: 64, acordes: ['Am', 'F', 'Dm', 'E'],
    baixo: 'x...............', arpejo: { padrao: '0...1...2...1...', oitava: 4, onda: 'sine', vol: .06 }, pad: { onda: 'triangle', vol: .045, oitava: 3 },
    melodia: { onda: 'sine', vol: .075, compassos: [
      'E5 - - - - - - - C5 - - - A4 - - -', 'F5 - - - - - E5 - D5 - - - C5 - - -',
      'D5 - - - - - F5 - A5 - - - G5 - F5 -', 'E5 - - - - - - - G#4 - - - - - - -'] } },
};

const CHAVE_VOLUME = 'senkaiHeroes.volume';
let ctx = null, mestre = null, ruido = null;
let volume = (() => { try { const v = parseFloat(localStorage.getItem(CHAVE_VOLUME)); return isNaN(v) ? .5 : v; } catch { return .5; } })();
let desejado = null, atual = null;   // atual: { nome, def, saida, passo, proximo }

function iniciarAudio(){
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  mestre = ctx.createGain(); mestre.gain.value = volume; mestre.connect(ctx.destination);
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
  setInterval(agendar, 25);   // agenda as notas um pouco à frente do tempo
  if (desejado) trocar(desejado);
}
// app em segundo plano (outra tela, celular bloqueado): o som para; na volta, continua de onde estava
// (com o áudio suspenso, o relógio do áudio também para, então as notas não se acumulam)
const pausarFundo = () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); };
document.addEventListener('visibilitychange', pausarFundo);
window.addEventListener('pagehide', () => { if (ctx) ctx.suspend().catch(() => {}); });
window.addEventListener('pageshow', pausarFundo);
// o primeiro clique ou tecla destrava o som
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { iniciarAudio(); if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); }, { capture: true });

function nota(f, t, dur, onda, vol, saida, filtro){
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = onda; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setTargetAtTime(0, t + dur*.7, dur*.25 + .02);
  let ult = o;
  if (filtro) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filtro; o.connect(fl); ult = fl; }
  ult.connect(g); g.connect(saida);
  o.start(t); o.stop(t + dur + .4);
}

function percussao(tipo, t, saida){
  if (tipo === 'kick') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
    o.connect(g); g.connect(saida); o.start(t); o.stop(t + .2); return;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), dur = tipo === 'caixa' ? .14 : .035;
  s.buffer = ruido; f.type = 'highpass'; f.frequency.value = tipo === 'caixa' ? 1200 : 7000;
  g.gain.setValueAtTime(tipo === 'caixa' ? .22 : .07, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f); f.connect(g); g.connect(saida); s.start(t); s.stop(t + dur + .02);
}

// Toca as notas de um passo (semicolcheia) de um tema.
function tocarPasso(T, i, t){
  const def = T.def, semi = 60/def.bpm/4, comp = Math.floor(i/16) % def.acordes.length, k = i % 16, A = acorde(def.acordes[comp]), s = T.saida;
  const tom = (oit, idx) => freq(12*(oit + 1) + A.raiz + A.int[idx % A.int.length] + 12*Math.floor(idx/A.int.length));
  if (def.baixo[k] === 'x') nota(freq(12*3 + A.raiz), t, semi*1.8, def.baixoOnda || 'triangle', .12, s, 900);
  if (def.pad && k === 0) A.int.slice(0, 3).forEach(iv => nota(freq(12*(def.pad.oitava + 1) + A.raiz + iv), t, semi*15, def.pad.onda, def.pad.vol, s, def.pad.filtro || 1500));
  const ap = def.arpejo; if (ap && ap.padrao[k] !== '.') nota(tom(ap.oitava, +ap.padrao[k]), t, semi*1.5, ap.onda, ap.vol, s, 3000);
  const me = def.melodia;
  if (me) {
    const comps = me.compassos, toks = passos(comps[Math.floor(i/16) % comps.length]), tk = toks[k];
    if (tk !== '-' && tk !== '.') { let n = 1; while (k + n < 16 && toks[k + n] === '-') n++; nota(freq(midi(tk)), t, semi*n, me.onda, me.vol, s, me.filtro); }
  }
  if (def.sinos && Math.random() < def.sinos.chance) nota(freq(midi(def.sinos.notas[Math.floor(Math.random()*def.sinos.notas.length)])), t, semi*10, 'sine', def.sinos.vol, s);
  const b = def.bateria || {};
  for (const tipo of ['kick', 'caixa', 'chimbal']) if (b[tipo] && b[tipo][k] === 'x') percussao(tipo, t, s);
}

function agendar(){
  if (!ctx || !atual) return;
  const ate = ctx.currentTime + .15;
  while (atual.proximo < ate) {
    tocarPasso(atual, atual.passo, atual.proximo);
    atual.passo++; atual.proximo += 60/atual.def.bpm/4;
  }
}

function trocar(nome){
  if (!ctx) return;
  const agora = ctx.currentTime;
  if (atual) { const s = atual.saida; s.gain.setTargetAtTime(0, agora, .4); setTimeout(() => s.disconnect(), 2500); atual = null; }
  if (!nome || !TEMAS[nome]) return;
  const saida = ctx.createGain(); saida.gain.setValueAtTime(0, agora); saida.gain.setTargetAtTime(1, agora + .1, .5); saida.connect(mestre);
  atual = { nome, def: TEMAS[nome], saida, passo: 0, proximo: agora + .12 };
}

// Troca a música (com uma transição suave). null para o silêncio.
export function tocarMusica(nome){
  if (desejado === nome) return;
  desejado = nome;
  trocar(nome);
}

export function volumeMusica(){ return volume; }
export function mudarVolume(v){
  volume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(CHAVE_VOLUME, String(volume)); } catch {}
  if (mestre) mestre.gain.setTargetAtTime(volume, ctx.currentTime, .05);
}
export function temaAtual(){ return atual ? atual.nome : null; }
// os efeitos sonoros (src/audio/efeitos.js) usam o mesmo contexto de áudio
export function contextoAudio(){ return ctx && ctx.state !== 'closed' ? ctx : null; }
