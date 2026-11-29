import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $ } from './util.js';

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

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
