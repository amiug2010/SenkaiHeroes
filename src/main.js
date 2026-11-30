import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $ } from './util.js';
import { alternarTelaCheia, atualizarBotaoTelaCheia, telaCheiaAtiva } from './sistemas/pausa.js';
import { lerSave } from './sistemas/save.js';
import { volumeMusica, mudarVolume, tocarMusica } from './audio/musica.js';
import { entrar, sair, aoMudarConta, baixarSaveNuvem, enviarSaveNuvem } from './nuvem/conta.js';
import { gravarSaveLocal } from './sistemas/save.js';
import { mostrarContinuarSave } from './cenas/Jogo.js';
import { montarToque, celularLigado, ligarCelular } from './ui/toque.js';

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
$('controlesPausa').innerHTML = document.querySelector('.fonteControles').innerHTML;   // a lista de controles também aparece na pausa
window.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || ev.repeat) return;
  const c = cena(); if (!c) return;
  if (c.minigameAberto) c.fecharMinigame();
  else if (c.menuEquip) c.fecharEquipamentos();
  else if ($('pausa').classList.contains('controles')) $('pausa').classList.remove('controles');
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
$('mgFechar').addEventListener('click', () => { const c = cena(); if (c.fecharMinigame) c.fecharMinigame(); });
$('bControles').addEventListener('click', () => $('pausa').classList.add('controles'));
$('bFecharControles').addEventListener('click', () => $('pausa').classList.remove('controles'));
$('bLobbyPausa').addEventListener('click', () => { const c = cena(); c.continuar(); c.scene.restart({ tela: 'lobby' }); });
$('bFecharEquip').addEventListener('click', () => cena().fecharEquipamentos());
$('bTrocarPausa').addEventListener('click', () => { const c = cena(); c.continuar(); c.scene.restart({ tela: 'escolha' }); });

// ---------- lobby (tela inicial) ----------
$('bNovoJogo').addEventListener('click', () => cena().mostrarTela('escolha'));
$('bVoltarEscolha').addEventListener('click', () => cena().mostrarTela('lobby'));
$('bOpcoes').addEventListener('click', () => { $('lobby').className = 'camada on opcoes'; });
$('bComoJogar').addEventListener('click', () => { $('lobby').className = 'camada on como'; });
// versão para celular (joystick e botões na tela)
const textoCelular = () => { $('bCelular').textContent = `Versão para celular: ${celularLigado() ? 'ligada' : 'desligada'}`; };
$('bCelular').addEventListener('click', () => { ligarCelular(!celularLigado()); textoCelular(); document.body.classList.toggle('celular', celularLigado()); });
textoCelular();
montarToque(() => cena());
document.body.classList.toggle('celular', celularLigado());
// Escala da interface: em telas pequenas (celular), menus, textos e botões diminuem junto com o jogo.
new ResizeObserver(() => {
  const h = $('palco').clientHeight, w = $('palco').clientWidth, base = Math.min(h/620, w/1000);
  $('palco').style.setProperty('--esc', Math.max(.5, Math.min(1, base)).toFixed(3));
  $('palco').style.setProperty('--escToque', Math.max(.62, Math.min(1, Math.min(h/520, w/860))).toFixed(3));
}).observe($('palco'));
$('bDev').addEventListener('click', () => { $('lobby').className = 'camada on dev'; });
// opções de desenvolvedor: começa direto numa luta ou num minigame (src/sistemas/dev.js)
const testar = extra => cena().scene.restart({ heroi: $('devHeroi').value, dev: { liberar: $('devLiberar').checked, invencivel: $('devInvencivel').checked, ...extra } });
document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => testar({ acao: b.dataset.dev })));
document.querySelectorAll('[data-mg]').forEach(b => b.addEventListener('click', () => testar({ acao: 'minigame', mg: b.dataset.mg })));
document.querySelectorAll('.bVoltarLobby').forEach(b => b.addEventListener('click', () => { $('lobby').className = 'camada on'; }));
$('controlesLobby').innerHTML = document.querySelector('.fonteControles').innerHTML;
// volume da música (no lobby e na pausa)
const mostrarVolume = () => document.querySelectorAll('.volume').forEach(l => { l.querySelector('input').value = Math.round(volumeMusica()*100); l.querySelector('b').textContent = Math.round(volumeMusica()*100) + '%'; });
document.querySelectorAll('.volMusica').forEach(i => i.addEventListener('input', () => { mudarVolume(i.value/100); mostrarVolume(); }));
mostrarVolume();
tocarMusica('lobby');
// o aviso de som some no primeiro clique ou toque (é quando o navegador libera o áudio)
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { $('avisoSom').style.display = 'none'; }, { once: true });

// ---------- conta (login com Google) e save na nuvem ----------
// Ao entrar: fica valendo o save mais recente entre o deste navegador e o da nuvem.
async function sincronizarSave(){
  const st = $('contaStatus');
  try {
    st.textContent = 'Sincronizando o save...';
    const nuvem = await baixarSaveNuvem(), local = lerSave();
    if (nuvem && (!local || (nuvem.quando || 0) > (local.quando || 0))) { gravarSaveLocal(nuvem); st.textContent = 'Save da nuvem carregado.'; }
    else if (local) { enviarSaveNuvem(local); st.textContent = 'Save guardado na nuvem.'; }
    else st.textContent = 'Seu progresso vai ser salvo na nuvem.';
    mostrarContinuarSave();
  } catch (e) { st.textContent = 'Não deu para acessar a nuvem agora. O save continua neste navegador.'; console.warn(e); }
}
aoMudarConta(u => {
  $('conta').classList.toggle('logado', !!u);
  if (u) { $('contaNome').textContent = `Olá, ${(u.displayName || u.email || 'jogador').split(' ')[0]}!`; sincronizarSave(); }
  else $('contaStatus').textContent = 'Entre para guardar o save na nuvem e jogar em qualquer computador.';
});
$('bEntrar').addEventListener('click', async () => {
  try { await entrar(); }
  catch (e) { $('contaStatus').textContent = e.code === 'auth/popup-closed-by-user' ? 'Login cancelado.' : 'Não deu para entrar agora. Tente de novo.'; console.warn(e); }
});
$('bSair').addEventListener('click', () => sair());

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
