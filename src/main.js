import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $ } from './util.js';
import { alternarTelaCheia, atualizarBotaoTelaCheia, telaCheiaAtiva } from './sistemas/pausa.js';
import { lerSave } from './sistemas/save.js';
import { volumeMusica, mudarVolume, tocarMusica } from './audio/musica.js';

montarCartas();
desenharRetratos();

export const jogo = new Phaser.Game({
  type: Phaser.AUTO, parent: 'jogo', backgroundColor: '#0a141a',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [Jogo]
});
function escolher(id){ const c = jogo.scene.getScene('Jogo'); if (c) c.scene.restart({ heroi: id }); }
document.querySelectorAll('.carta').forEach(b => b.addEventListener('click', () => escolher(b.dataset.id)));
$('bDeNovo').addEventListener('click', () => jogo.scene.getScene('Jogo').tentarDeNovo());

$('bContinuarSave').addEventListener('click', () => { const s = lerSave(); if (s) jogo.scene.getScene('Jogo').scene.restart({ heroi: s.heroi, carregar: true, partida: s.partida }); });
$('bPronto').addEventListener('click', () => jogo.scene.getScene('Jogo').fecharAtributos());
$('bTrocar').addEventListener('click', () => jogo.scene.getScene('Jogo').scene.restart({ tela: 'escolha' }));
document.querySelectorAll('#itens .slot').forEach((el, i) => el.addEventListener('click', ev => { ev.stopPropagation(); jogo.scene.getScene('Jogo').selecionarSlot(i); }));
$('dialogo').addEventListener('click', () => { const c = jogo.scene.getScene('Jogo'); if (c.estado === 'dialogo') c.avancarDialogo(); else if (c.estado === 'cena') c.avancarCena(); });

// ---------- pausa (Esc) e tela cheia ----------
const cena = () => jogo.scene.getScene('Jogo');
$('controlesPausa').innerHTML = document.querySelector('.controles:not(#controlesPausa):not(#controlesLobby)').innerHTML;   // a lista de controles também aparece na pausa
window.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || ev.repeat) return;
  const c = cena(); if (!c) return;
  if (c.minigameAberto) c.fecharMinigame();
  else if (c.menuEquip) c.fecharEquipamentos();
  else if (c.menuAtributos) c.fecharAtributos();
  else if (c.pausado) c.continuar();
  else if (c.estado === 'fim') c.scene.restart({ tela: 'escolha' });
  else if (c.estado === 'escolha') c.mostrarTela('lobby');
  else c.pausar();
});
// No modo tela cheia, o navegador usa o Esc para sair dela; quando isso acontece no meio do jogo, abrimos a pausa.
document.addEventListener('fullscreenchange', () => {
  atualizarBotaoTelaCheia();
  const c = cena(); if (c && !telaCheiaAtiva()) c.pausar();
});
document.querySelectorAll('.bTelaCheia').forEach(b => b.addEventListener('click', () => alternarTelaCheia()));
$('bContinuar').addEventListener('click', () => cena().continuar());
$('bEquip').addEventListener('click', () => cena().abrirEquipamentos());
$('bFecharEquip').addEventListener('click', () => cena().fecharEquipamentos());
$('bTrocarPausa').addEventListener('click', () => { const c = cena(); c.continuar(); c.scene.restart({ tela: 'escolha' }); });

// ---------- lobby (tela inicial) ----------
$('bNovoJogo').addEventListener('click', () => cena().mostrarTela('escolha'));
$('bVoltarEscolha').addEventListener('click', () => cena().mostrarTela('lobby'));
$('bOpcoes').addEventListener('click', () => { $('lobby').className = 'camada on opcoes'; });
$('bComoJogar').addEventListener('click', () => { $('lobby').className = 'camada on como'; });
$('bDev').addEventListener('click', () => { $('lobby').className = 'camada on dev'; });
// opções de desenvolvedor: começa direto numa luta ou num minigame (src/sistemas/dev.js)
const testar = extra => cena().scene.restart({ heroi: $('devHeroi').value, dev: { liberar: $('devLiberar').checked, invencivel: $('devInvencivel').checked, ...extra } });
document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => testar({ acao: b.dataset.dev })));
document.querySelectorAll('[data-mg]').forEach(b => b.addEventListener('click', () => testar({ acao: 'minigame', mg: b.dataset.mg })));
document.querySelectorAll('.bVoltarLobby').forEach(b => b.addEventListener('click', () => { $('lobby').className = 'camada on'; }));
$('controlesLobby').innerHTML = document.querySelector('.controles:not(#controlesPausa):not(#controlesLobby)').innerHTML;
// volume da música (no lobby e na pausa)
const mostrarVolume = () => document.querySelectorAll('.volume').forEach(l => { l.querySelector('input').value = Math.round(volumeMusica()*100); l.querySelector('b').textContent = Math.round(volumeMusica()*100) + '%'; });
document.querySelectorAll('.volMusica').forEach(i => i.addEventListener('input', () => { mudarVolume(i.value/100); mostrarVolume(); }));
mostrarVolume();
tocarMusica('lobby');

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
