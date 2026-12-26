import { som } from '../audio/efeitos.js';
import { mouseDesligado } from './coop.js';
import { $ } from '../util.js';

// Menu de pausa (Esc) e tela cheia.
// A cena fica parada (scene.pause) enquanto o menu está aberto; quem fecha o menu é a página (src/main.js),
// porque uma cena pausada não lê o teclado.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const sistemaPausa = {
  pausar(){
    if (this.pausado || !['jogando', 'dialogo', 'cena'].includes(this.estado)) return;
    this.pausado = true; this.inicioPausa = performance.now(); som('menu');
    if (!this.onlineDados && !this.onlineNormal) this.scene.pause();   // online, o jogo continua para os outros (não para)   // online, a luta continua para os outros (o jogo não para)
    atualizarBotaoTelaCheia();
    // PvP: menu mais curto (sem mochila, diário, conquistas e troca de herói) e com o botão de desistir
    const pvp = !!(this.pvpDados || this.onlineDados);
    $('pausa').classList.toggle('pvp', pvp); $('pausa').classList.toggle('pvpDois', !!this.pvpDados);
    $('pausa').classList.toggle('dois', !!(this.coop && this.jogadores)); this.textoBotaoMouse();
    $('bDesistir').disabled = !!(this.onlineDados && this.onlineDados.morto) || !!(this.pvpDados && this.pvpDados.fim);
    $('bLobbyPausa').textContent = this.onlineDados ? 'Sair da sala (conta como desistência)' : this.ehAnfitriaoOnline() ? 'Encerrar a sessão (salva e volta ao lobby)' : this.ehConvidado() ? 'Sair da sala' : 'Voltar ao lobby';
    $('pausa').classList.toggle('online', !!this.onlineNormal);
    const er = window.__ultimoErro; $('erroPausa').style.display = er ? '' : 'none'; if (er) $('erroPausa').textContent = 'Aconteceu um erro (o jogo continuou). Se puder, manda print disto: ' + er.slice(0, 300);
    $('pausa').classList.add('on');
  },

  textoBotaoMouse(){ $('bMouse').textContent = mouseDesligado() ? 'Mira pelo mouse: desligada (clique para ligar)' : 'Mira pelo mouse: ligada (clique para desligar)'; },

  continuar(){
    if (!this.pausado) return;
    this.pausado = false; som('fechar');
    $('pausa').classList.remove('on', 'controles', 'opcoes', 'heroi');
    // o relógio do jogo continuou andando: a pausa não pode contar como tempo longe do combate
    const pausa = (performance.now() - this.inicioPausa) / 1000;
    if (this.p) { if (!this.onlineNormal) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; } }
    this.input.keyboard.resetKeys();   // evita tecla "presa" se ela foi solta durante a pausa
    if (!this.onlineDados && !this.onlineNormal) this.scene.resume();
  },
};

// ---------- tela cheia ----------
// Quando o navegador não deixa usar a tela cheia de verdade (dentro do app do Claude, ou em alguns celulares),
// o jogo "imita" a tela cheia: ocupa a janela inteira por cima da página (classe telaCheia no body).
export function telaCheiaAtiva(){ return !!document.fullscreenElement || document.body.classList.contains('telaCheia'); }

export function alternarTelaCheia(){
  if (telaCheiaAtiva()) {
    document.body.classList.remove('telaCheia');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    atualizarBotaoTelaCheia(); return;
  }
  const imitar = () => { document.body.classList.add('telaCheia'); atualizarBotaoTelaCheia(); };
  const pedir = $('palco').requestFullscreen;
  if (!pedir || !document.fullscreenEnabled) { imitar(); return; }
  pedir.call($('palco')).then(() => { screen.orientation?.lock?.('landscape').catch(() => {}); }).catch(imitar);   // no celular, tenta deitar a tela
}

// Ícones do botão do lobby: setas para fora (entrar na tela cheia) e setas para dentro (sair)
const SETAS = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONE_ENTRAR = SETAS('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
const ICONE_SAIR = SETAS('M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5');
export function atualizarBotaoTelaCheia(){
  const cheia = telaCheiaAtiva(), t = cheia ? 'Sair da tela cheia' : 'Tela cheia';
  document.querySelectorAll('.bTelaCheia').forEach(b => {
    if (b.classList.contains('bTelaCheiaIcone')) { b.innerHTML = cheia ? ICONE_SAIR : ICONE_ENTRAR; b.title = t; b.setAttribute('aria-label', t); }
    else b.textContent = t;
  });
}
