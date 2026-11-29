import { $ } from '../util.js';

// Menu de pausa (Esc) e tela cheia.
// A cena fica parada (scene.pause) enquanto o menu está aberto; quem fecha o menu é a página (src/main.js),
// porque uma cena pausada não lê o teclado.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const sistemaPausa = {
  pausar(){
    if (this.pausado || !['jogando', 'dialogo', 'cena'].includes(this.estado)) return;
    this.pausado = true; this.inicioPausa = performance.now();
    this.scene.pause();
    atualizarBotaoTelaCheia();
    $('pausa').classList.add('on');
  },

  continuar(){
    if (!this.pausado) return;
    this.pausado = false;
    $('pausa').classList.remove('on');
    // o relógio do jogo continuou andando: a pausa não pode contar como tempo longe do combate
    const pausa = (performance.now() - this.inicioPausa) / 1000;
    if (this.p) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; }
    this.input.keyboard.resetKeys();   // evita tecla "presa" se ela foi solta durante a pausa
    this.scene.resume();
  },
};

// ---------- tela cheia ----------
export function telaCheiaAtiva(){ return !!document.fullscreenElement; }

export function alternarTelaCheia(){
  if (telaCheiaAtiva()) document.exitFullscreen();
  else $('palco').requestFullscreen?.().catch(() => {});
}

export function atualizarBotaoTelaCheia(){
  const t = telaCheiaAtiva() ? 'Sair da tela cheia' : 'Tela cheia';
  document.querySelectorAll('.bTelaCheia').forEach(b => { b.textContent = t; });
}
