import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $ } from './util.js';
import { alternarTelaCheia, atualizarBotaoTelaCheia, telaCheiaAtiva } from './sistemas/pausa.js';
import { lerSaves, ultimoSave, apagarSave } from './sistemas/save.js';
import { volumeMusica, mudarVolume, tocarMusica } from './audio/musica.js';
import { entrar, sair, aoMudarConta, baixarSaveNuvem, enviarSaveNuvem, contaPronta } from './nuvem/conta.js';
import { carregou } from './ui/carregando.js';
import { gravarSaveLocal } from './sistemas/save.js';
import { mostrarContinuarSave, escolherHeroi, modoEscolhaCoop } from './cenas/Jogo.js';
import { atualizarCartasSave } from './ui/cartas.js';
import { esquecerAbertura } from './sistemas/cenas.js';
import { montarToque, celularLigado, ligarCelular } from './ui/toque.js';
import { montarSalaOnline, abrirPainelOnline } from './ui/salaOnline.js';
import { trocarMouse } from './sistemas/coop.js';
import { volumeEfeitos, mudarVolumeEfeitos, som } from './audio/efeitos.js';
import { abrirConquistas, fecharConquistas } from './sistemas/conquistas.js';
import { dificuldade, mudarDificuldade, DIFICULDADES } from './sistemas/mundo.js';
import { mostrarRanking, compartilharProgresso, atualizarRanking } from './ui/ranking.js';

montarCartas();
desenharRetratos();

export const jogo = new Phaser.Game({
  type: Phaser.AUTO, parent: 'jogo', backgroundColor: '#0a141a',
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [Jogo]
});
// clicar numa carta continua o save daquele herói (ou começa um jogo novo); "Recomeçar do zero" apaga o save dele
document.querySelectorAll('.carta').forEach(b => b.addEventListener('click', ev => {
  const c = jogo.scene.getScene('Jogo'); if (!c) return;
  if (ev.target.classList.contains('recomecar')) {
    if (!confirm(`Apagar o save de ${b.querySelector('h3').textContent.replace(/^\d+\.\s*/, '')} e começar do zero?`)) return;
    apagarSave(b.dataset.id); esquecerAbertura(b.dataset.id); escolherHeroi(c, b.dataset.id, true); return;
  }
  escolherHeroi(c, b.dataset.id);
}));
$('bDeNovo').addEventListener('click', () => jogo.scene.getScene('Jogo').tentarDeNovo());

$('bPronto').addEventListener('click', () => jogo.scene.getScene('Jogo').fecharAtributos());
$('bTrocar').addEventListener('click', () => { const c = jogo.scene.getScene('Jogo'); if (c.onlineDados) { c.sairOnline(); return; } if (c.onlineNormal) { c.sairNormalOnline(); return; } c.scene.restart({ tela: c.pvpDados ? 'lobby' : 'escolha' }); });
document.querySelectorAll('#itens .slot').forEach((el, i) => el.addEventListener('click', ev => { ev.stopPropagation(); jogo.scene.getScene('Jogo').selecionarSlot(i); }));
$('dialogo').addEventListener('click', () => { const c = jogo.scene.getScene('Jogo'); if (c.estado === 'dialogo') c.avancarDialogo(); else if (c.estado === 'cena') c.avancarCena(); });

// ---------- pausa (Esc) e tela cheia ----------
const cena = () => jogo.scene.getScene('Jogo');
$('controlesPausa').innerHTML = document.querySelector('.fonteControles').innerHTML;   // a lista de controles também aparece na pausa
window.addEventListener('keydown', ev => {
  if (['r', 'R', 'l', 'L'].includes(ev.key) && !ev.repeat) { const c = cena(); if (c && c.menuEquip && c.equipDireto && (/r/i.test(ev.key) || c.coop)) c.fecharEquipamentos(); return; }   // R (ou L, do Jogador 2) fecha a mochila
  if (['m', 'M', 'b', 'B'].includes(ev.key) && !ev.repeat) { const c = cena(); if (c && c.diarioAberto && (/m/i.test(ev.key) ? !c.coop : c.coop)) c.fecharDiario(); return; }   // M (com 2 jogadores, B) fecha o diário
  // Enter faz tudo o que o Esc faz (pausar, fechar menus): no navegador, o Esc também tira da tela cheia
  const enter = ev.key === 'Enter' && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test((ev.target && ev.target.tagName) || '');
  if ((ev.key !== 'Escape' && !enter) || ev.repeat) return;
  const c = cena(); if (!c) return;
  if (enter && c.estado === 'escolha' && $('lobby').classList.contains('on') && !$('conquistas').classList.contains('on')) { alternarTelaCheia(); return; }   // Enter no lobby: tela cheia (liga e desliga)
  if ($('conquistas').classList.contains('on')) fecharConquistas();
  else if (c.minigameAberto) { if (!enter) c.fecharMinigame(); }   // no minigame, o Enter é do próprio minigame (começar, continuar)
  else if (c.lojaAberta) c.fecharLoja();
  else if (c.diarioAberto) c.fecharDiario();
  else if (c.menuEquip) c.fecharEquipamentos();
  else if ($('pausa').classList.contains('controles')) $('pausa').classList.remove('controles');
  else if (c.menuAtributos) c.fecharAtributos();
  else if (c.pausado) c.continuar();
  else if (c.estado === 'fim') { if (c.onlineDados) c.sairOnline(); else if (c.onlineNormal) c.sairNormalOnline(); else c.scene.restart({ tela: c.pvpDados ? 'lobby' : 'escolha' }); }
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
// botão clicado perde o foco (senão o Enter apertaria o botão de novo em vez de pausar)
document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b) { b.blur(); if (b.closest('#lobby, #pausa, #fim, #escolha')) som('clique'); } });   // (clique dos botões dos menus)
$('bEquip').addEventListener('click', () => cena().abrirEquipamentos());
$('mgFechar').addEventListener('click', () => { const c = cena(); if (c.fecharMinigame) c.fecharMinigame(); });
$('bControles').addEventListener('click', () => $('pausa').classList.add('controles'));
$('bFecharControles').addEventListener('click', () => $('pausa').classList.remove('controles'));
$('bLobbyPausa').addEventListener('click', () => { const c = cena(); c.continuar(); if (c.onlineDados) { c.sairOnline(true); return; } if (c.onlineNormal) { c.sairNormalOnline(); return; } c.scene.restart({ tela: 'lobby' }); });
// PvP: desistir (online: vira espectador; presencial: quem desiste perde a rodada)
$('bMouse').addEventListener('click', () => { trocarMouse(); cena().textoBotaoMouse(); });
$('bDesistir').addEventListener('click', () => { const c = cena(); c.continuar(); if (c.onlineDados) c.desistirOnline(); });
$('bDesistirJ1').addEventListener('click', () => { const c = cena(); c.continuar(); if (c.pvpDados && !c.pvpDados.fim) c.comJogador(0, () => c.fimPvp()); });
$('bDesistirJ2').addEventListener('click', () => { const c = cena(); c.continuar(); if (c.pvpDados && !c.pvpDados.fim) c.comJogador(1, () => c.fimPvp()); });
$('bFecharEquip').addEventListener('click', () => cena().fecharEquipamentos());
// lojas, diário e conquistas
$('bFecharLoja').addEventListener('click', () => cena().fecharLoja());
document.querySelectorAll('#lojaAbas button').forEach(b => b.addEventListener('click', () => { const c = cena(); if (c.lojaAberta) { c.lojaAberta.aba = b.dataset.aba; c.desenharLoja(); } }));
$('bDiario').addEventListener('click', () => { const c = cena(); c.continuar(); c.abrirDiario('mapa'); });
$('bFecharDiario').addEventListener('click', () => cena().fecharDiario());
document.querySelectorAll('#diarioAbas button').forEach(b => b.addEventListener('click', () => cena().abaDiario(b.dataset.aba)));
$('minimapa').addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); cena().abrirDiario('mapa'); });
document.querySelectorAll('.bAbrirConquistas').forEach(b => b.addEventListener('click', () => abrirConquistas()));
$('bFecharConquistas').addEventListener('click', () => fecharConquistas());
$('bTrocarPausa').addEventListener('click', () => { const c = cena(); c.continuar(); c.scene.restart({ tela: 'escolha' }); });

// ---------- lobby (tela inicial) ----------
$('bNovoJogo').addEventListener('click', () => { modoEscolhaCoop(false); cena().mostrarTela('escolha'); });
$('bMulti').addEventListener('click', () => { $('avisoMulti').textContent = ''; $('lobby').className = 'camada on multi'; });
// presencial: precisa de teclado (no celular não há como dividir os controles)
const presencial = modo => {
  if (celularLigado()) { $('avisoMulti').textContent = 'O modo presencial precisa de teclado: desligue a versão para celular nas opções.'; return; }
  $('lobby').className = 'camada on'; modoEscolhaCoop(modo); cena().mostrarTela('escolha');
};
$('bPresNormal').addEventListener('click', () => presencial(true));
$('bPresPvp').addEventListener('click', () => presencial('pvp'));
// online: salas no Firebase (src/ui/salaOnline.js)
montarSalaOnline(() => cena());
$('bOnPvp').addEventListener('click', () => abrirPainelOnline('pvp'));
$('bOnNormal').addEventListener('click', () => abrirPainelOnline('normal'));
$('bVoltarEscolha').addEventListener('click', () => { modoEscolhaCoop(false); cena().mostrarTela('lobby'); });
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
  // o jogo acompanha o tamanho da área (inclusive ao entrar e sair da tela cheia); de novo um instante depois, quando o layout assenta
  const ajustar = () => {   // o Phaser só se redimensiona sozinho quando a janela muda; aqui ele acompanha a área do jogo
    window.dispatchEvent(new Event('resize'));
    const w = jogo.scale.width, h = jogo.scale.height;
    if (jogo.renderer && (jogo.renderer.width !== w || jogo.renderer.height !== h)) jogo.renderer.resize(w, h);
  };
  ajustar(); clearTimeout(window._refreshJogo); window._refreshJogo = setTimeout(ajustar, 120);
  const h = $('palco').clientHeight, w = $('palco').clientWidth, base = Math.min(h/620, w/1000);
  $('palco').style.setProperty('--esc', Math.max(.5, Math.min(1, base)).toFixed(3));
  $('palco').style.setProperty('--escToque', Math.max(.62, Math.min(1, Math.min(h/520, w/860))).toFixed(3));
}).observe($('palco'));
$('bDev').addEventListener('click', () => { $('lobby').className = 'camada on dev'; });
$('bRanking').addEventListener('click', () => { $('lobby').className = 'camada on rank'; $('msgCompartilhar').textContent = ''; mostrarRanking(); });
$('bCompartilhar').addEventListener('click', () => compartilharProgresso());
// dificuldade (vale para todos os saves; muda o dano recebido e a punição ao morrer)
const mostrarDificuldade = () => {
  const d = dificuldade(), D = DIFICULDADES[d];
  document.querySelectorAll('#abasDificuldade button').forEach(b => b.classList.toggle('sel', b.dataset.dif === d));
  $('textoDificuldade').textContent = `Dano recebido: ${Math.round(D.danoRecebido*100)}% · ao desmaiar, perde ${Math.round(D.perdaMoedas*100)}% das moedas e tem ${Math.round(D.chanceItem*100)}% de chance de perder um item`;
};
document.querySelectorAll('#abasDificuldade button').forEach(b => b.addEventListener('click', () => { mudarDificuldade(b.dataset.dif); mostrarDificuldade(); }));
mostrarDificuldade();
// opções de desenvolvedor: começa direto numa luta ou num minigame (src/sistemas/dev.js)
const testar = extra => cena().scene.restart({ heroi: $('devHeroi').value, dev: { liberar: $('devLiberar').checked, invencivel: $('devInvencivel').checked, bots: $('devBots').checked, ...extra } });
document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.dev === 'boxe') $('devHeroi').value = 'lucas';   // o boxe é a atração do Lucas
  testar({ acao: b.dataset.dev });
}));
document.querySelectorAll('[data-mg]').forEach(b => b.addEventListener('click', () => testar({ acao: 'minigame', mg: b.dataset.mg })));
document.querySelectorAll('.bVoltarLobby').forEach(b => b.addEventListener('click', () => { $('lobby').className = 'camada on'; }));
$('controlesLobby').innerHTML = document.querySelector('.fonteControles').innerHTML;
// volume da música (no lobby e na pausa)
const mostrarVolume = () => document.querySelectorAll('.volMusica').forEach(i => { i.value = Math.round(volumeMusica()*100); i.nextElementSibling.textContent = Math.round(volumeMusica()*100) + '%'; });
document.querySelectorAll('.volMusica').forEach(i => i.addEventListener('input', () => { mudarVolume(i.value/100); mostrarVolume(); }));
mostrarVolume();
// volume dos efeitos sonoros
const mostrarEfeitos = () => document.querySelectorAll('.volEfeitos').forEach(i => { i.value = Math.round(volumeEfeitos()*100); i.nextElementSibling.textContent = Math.round(volumeEfeitos()*100) + '%'; });
document.querySelectorAll('.volEfeitos').forEach(i => { i.addEventListener('input', () => { mudarVolumeEfeitos(i.value/100); mostrarEfeitos(); }); i.addEventListener('change', () => som('moeda')); });
mostrarEfeitos();
tocarMusica('lobby');
// o aviso de som some no primeiro clique ou toque (é quando o navegador libera o áudio)
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { $('avisoSom').style.display = 'none'; }, { once: true });

// ---------- conta (login com Google) e save na nuvem ----------
// Ao entrar: fica valendo o save mais recente entre o deste navegador e o da nuvem.
async function sincronizarSave(){
  const st = $('contaStatus');
  try {
    st.textContent = 'Sincronizando o save...';
    // herói por herói, vale o save mais recente (o da nuvem ou o deste navegador)
    const nuvem = (await baixarSaveNuvem()) || {}, local = lerSaves();
    let baixou = 0, sobe = false;
    for (const h of new Set([...Object.keys(nuvem), ...Object.keys(local)])) {
      const n = nuvem[h], l = local[h];
      if (n && (!l || (n.quando || 0) > (l.quando || 0))) { gravarSaveLocal(n); baixou++; } else if (l) sobe = true;
    }
    if (sobe) enviarSaveNuvem(lerSaves());
    atualizarRanking();
    st.textContent = baixou ? 'Saves da nuvem carregados.' : Object.keys(local).length ? 'Saves guardados na nuvem.' : 'Seu progresso vai ser salvo na nuvem.';
    atualizarCartasSave();
    mostrarContinuarSave();
  } catch (e) { st.textContent = 'Não deu para acessar a nuvem agora. O save continua neste navegador.'; console.warn(e); }
}
let sincronizando = null;
aoMudarConta(u => {
  $('conta').classList.toggle('logado', !!u);
  if (u) { $('contaNome').textContent = `Olá, ${(u.displayName || u.email || 'jogador').split(' ')[0]}!`; sincronizando = sincronizarSave(); }
  else $('contaStatus').textContent = 'Entre para guardar o save na nuvem e jogar em qualquer computador.';
});
// tela de carregamento: espera o Google responder e, com login, o save da nuvem sincronizar
contaPronta.then(() => sincronizando).finally(() => carregou('conta'));
$('bEntrar').addEventListener('click', async () => {
  try { await entrar(); }
  catch (e) { $('contaStatus').textContent = e.code === 'auth/popup-closed-by-user' ? 'Login cancelado.' : 'Não deu para entrar agora. Tente de novo.'; console.warn(e); }
});
$('bSair').addEventListener('click', () => sair());

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
