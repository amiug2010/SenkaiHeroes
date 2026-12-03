import { $ } from '../util.js';

// Tela de carregamento: aparece ao abrir ou recarregar o site e só sai quando os dois estão prontos:
//   'jogo'  -> a arte (Phaser preload) carregou e o lobby apareceu
//   'conta' -> o login do Google respondeu (e, se estiver logado, o save da nuvem foi sincronizado)
const falta = new Set(['jogo', 'conta']);
let fracJogo = 0, terminou = false;

function desenhar(){
  const pronto = (1 - falta.size/2);
  const frac = Math.max(.04, Math.min(1, fracJogo*.75 + (falta.has('conta') ? 0 : .25)));
  const b = $('cBarra'); if (b) b.style.width = Math.round((falta.size ? Math.min(frac, .97) : 1)*100) + '%';
  const t = $('cTexto'); if (t && falta.size) t.textContent = falta.has('jogo') ? `Carregando o jogo... ${Math.round(fracJogo*100)}%` : 'Conectando à conta do Google...';
  return pronto;
}

export function progressoCarregamento(frac){ if (!terminou) { fracJogo = frac; desenhar(); } }

export function carregou(parte){
  if (terminou || !falta.delete(parte)) return;
  if (parte === 'jogo') fracJogo = 1;
  desenhar();
  if (falta.size) return;
  terminou = true;
  const el = $('carregando'); if (!el) return;
  el.classList.add('saindo'); setTimeout(() => el.remove(), 600);
}
// sem internet (aplicativo offline): não espera a conta do Google
if (!navigator.onLine) carregou('conta');
addEventListener('offline', () => carregou('conta'));
// se algo travar (internet ruim), a tela não fica para sempre
setTimeout(() => { carregou('conta'); }, 12000);
// demorou mais de 10 s: avisa embaixo da barra para conferir a internet
setTimeout(() => {
  if (terminou || !$('carregando') || $('cAviso')) return;
  const p = document.createElement('p'); p.id = 'cAviso'; p.textContent = 'Verifique se a conexão é estável';
  p.style.cssText = 'margin:0;color:#ffd34d;font-size:14px';
  $('carregando').appendChild(p);
}, 10000);
