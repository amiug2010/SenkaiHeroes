import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $ } from './util.js';
import { alternarTelaCheia, atualizarBotaoTelaCheia, telaCheiaAtiva } from './sistemas/pausa.js';

montarCartas();
desenharRetratos();

export const jogo = new Phaser.Game({
  type: Phaser.AUTO, parent: 'jogo', backgroundColor: '#0a141a',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [Jogo]
});
function escolher(id){ const c = jogo.scene.getScene('Jogo'); if (c) c.scene.restart({ heroi: id }); }
document.querySelectorAll('.carta').forEach(b => b.addEventListener('click', () => escolher(b.dataset.id)));
$('bDeNovo').addEventListener('click', () => { const c = jogo.scene.getScene('Jogo'); c.scene.restart({ heroi: c.heroiId }); });
$('bTrocar').addEventListener('click', () => jogo.scene.getScene('Jogo').scene.restart({}));
document.querySelectorAll('#itens .slot').forEach((el, i) => el.addEventListener('click', ev => { ev.stopPropagation(); jogo.scene.getScene('Jogo').selecionarSlot(i); }));
$('dialogo').addEventListener('click', () => { const c = jogo.scene.getScene('Jogo'); if (c.estado === 'dialogo') c.avancarDialogo(); });

// ---------- pausa (Esc) e tela cheia ----------
const cena = () => jogo.scene.getScene('Jogo');
$('controlesPausa').innerHTML = document.querySelector('.controles:not(#controlesPausa)').innerHTML;   // a lista de controles também aparece na pausa
window.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || ev.repeat) return;
  const c = cena(); if (!c) return;
  if (c.pausado) c.continuar();
  else if (c.estado === 'fim') c.scene.restart({});
  else c.pausar();
});
// No modo tela cheia, o navegador usa o Esc para sair dela; quando isso acontece no meio do jogo, abrimos a pausa.
document.addEventListener('fullscreenchange', () => {
  atualizarBotaoTelaCheia();
  const c = cena(); if (c && !telaCheiaAtiva()) c.pausar();
});
document.querySelectorAll('.bTelaCheia').forEach(b => b.addEventListener('click', () => alternarTelaCheia()));
$('bContinuar').addEventListener('click', () => cena().continuar());
$('bTrocarPausa').addEventListener('click', () => { const c = cena(); c.continuar(); c.scene.restart({}); });

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
