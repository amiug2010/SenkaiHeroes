import Phaser from 'phaser';
import { Jogo } from './cenas/Jogo.js';
import { montarCartas, desenharRetratos } from './ui/cartas.js';
import { $, tela, recorteReal, reduzirTexturaHD } from './util.js';
import { alternarTelaCheia, atualizarBotaoTelaCheia, telaCheiaAtiva } from './sistemas/pausa.js';
import { lerSaves, apagarSave, lerSaveOnline, apagarSaveOnline, resumoSave, ESPACOS_ONLINE } from './sistemas/save.js';
import { volumeMusica, mudarVolume, tocarMusica } from './audio/musica.js';
import { entrar, sair, aoMudarConta, baixarSaveNuvem, enviarSaveNuvem, contaPronta } from './nuvem/conta.js';
import { carregou } from './ui/carregando.js';
import { gravarSaveLocal } from './sistemas/save.js';
import { mostrarContinuarSave, escolherHeroi, modoEscolhaCoop } from './cenas/Jogo.js';
import { atualizarCartasSave } from './ui/cartas.js';
import { esquecerAbertura } from './sistemas/cenas.js';
import { montarToque, celularLigado, ligarCelular, editarBotoes } from './ui/toque.js';
import { montarSalaOnline, abrirPainelOnline } from './ui/salaOnline.js';
import { trocarMouse } from './sistemas/coop.js';
import { volumeEfeitos, mudarVolumeEfeitos, som } from './audio/efeitos.js';
import { abrirConquistas, fecharConquistas } from './sistemas/conquistas.js';
import { dificuldade, mudarDificuldade, DIFICULDADES } from './sistemas/mundo.js';
import { mostrarRanking, compartilharProgresso, atualizarRanking } from './ui/ranking.js';

montarCartas();
desenharRetratos();

// ---------- arte em alta definição ----------
// A arte tem 1,25x mais pixels (ARTE_HD) mas aparece do mesmo tamanho: as texturas ficam "encolhidas" (util.js)
// e o canvas é desenhado com mais pixels que a página (tela.escala), para os detalhes aparecerem.
// (no celular, no máximo 1,5: telas de celular têm muitos pixels e o desempenho vem primeiro)
tela.escala = Math.min(matchMedia('(pointer: coarse)').matches ? 1.5 : 2, Math.max(1.25, window.devicePixelRatio || 1));
// TileSprite: o padrão repetido usa a arte inteira (o Phaser usaria o recorte reduzido)
const _tile = Phaser.GameObjects.TileSprite.prototype.updateTileTexture;
Phaser.GameObjects.TileSprite.prototype.updateTileTexture = function(){
  if (!this.dirty || !this.renderer) return;
  const f = this.displayFrame, R = recorteReal(f);
  if (!f.real || !this.renderer.gl || f.source.isRenderTexture || f.source.isGLTexture) return _tile.call(this);
  const pot = n => Math.pow(2, Math.ceil(Math.log2(Math.max(1, n))));
  const fw = this.potWidth = pot(R.w), fh = this.potHeight = pot(R.h), c = this.fillCanvas, ctx = this.fillContext;
  c.width = fw; c.height = fh; ctx.clearRect(0, 0, fw, fh); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(f.source.image, R.x, R.y, R.w, R.h, 0, 0, fw, fh);
  this.fillPattern = this.renderer.canvasToTexture(c, this.fillPattern);
  this.updateCanvas(); this.dirty = false;
};
// Texturas desenhadas por código (Graphics.generateTexture): feitas com o dobro de pixels e reduzidas como a arte
const _gerar = Phaser.GameObjects.Graphics.prototype.generateTexture;
Phaser.GameObjects.Graphics.prototype.generateTexture = function(key, w, h){
  if (typeof key !== 'string' || w === undefined || this.scene.sys.textures.exists(key)) return _gerar.call(this, key, w, h);
  const sx = this.scaleX, sy = this.scaleY; this.setScale(sx*2, sy*2);
  _gerar.call(this, key, Math.ceil(w*2), Math.ceil(h*2)); this.setScale(sx, sy);
  reduzirTexturaHD(this.scene.sys.textures.get(key), 2);
  return this;
};
// Textos: desenhados na resolução da tela (senão ficariam borrados)
const _texto = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function(x, y, t, estilo){ return _texto.call(this, x, y, t, { resolution: tela.escala, ...(estilo || {}) }); };

// Rede de segurança: quando um quadro dá erro, o Phaser para o laço do jogo e a tela congela (só a música continua).
// Aqui o erro é anotado e o jogo segue no quadro seguinte. O último erro aparece no menu de pausa (para dar para avisar).
const _passo = Phaser.Game.prototype.step;
let _nErros = 0;
Phaser.Game.prototype.step = function(t, d){
  try { _passo.call(this, t, d); }
  catch (e) {
    _nErros++; console.error(e);
    if (_nErros <= 3 || _nErros % 300 === 0) window.__ultimoErro = `${e && e.message} @ ${((e && e.stack) || '').split('\n').slice(1, 3).map(s => s.trim().replace(/\(?https?:\/\/[^/]+\//, '(')).join(' | ')}`;
  }
};
export const jogo = new Phaser.Game({
  type: Phaser.WEBGL, parent: 'jogo', backgroundColor: '#0a141a',
  scale: { mode: Phaser.Scale.NONE, width: Math.round(innerWidth*tela.escala), height: Math.round(innerHeight*tela.escala), zoom: 1/tela.escala },
  render: { pixelArt: true, antialias: false, roundPixels: false },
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
// (pointerdown e não click: no celular, o "click" não acontece se outro dedo estiver na tela, como no joystick)
document.querySelectorAll('#itens .slot').forEach((el, i) => el.addEventListener('pointerdown', ev => {
  if (ev.button > 0) return;
  ev.preventDefault(); ev.stopPropagation(); jogo.scene.getScene('Jogo').selecionarSlot(i);
}));
$('dialogo').addEventListener('click', ev => { const c = jogo.scene.getScene('Jogo');
  if (c.ehConvidado && c.ehConvidado() && c.onlineNormal.fala) { c.passarFala(); return; }   // Normal online: a conversa do convidado é dele
  if (c.ehConvidado && c.ehConvidado()) {   // Normal online: o diálogo do convidado é uma cópia; o toque vira um botão mandado ao anfitrião
    const b = ev.target && ev.target.closest && ev.target.closest('#dEscolhas button');
    c.botaoConvidado(b ? ['um', 'dois', 'tres', 'quatro'][[...b.parentNode.children].indexOf(b)] || 'e' : 'e'); return;
  }
  if (c.emConversaAqui()) c.avancarDialogo(); else if (c.estado === 'cena') c.avancarCena(); });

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
  else if ($('pausa').classList.contains('controles')) $('pausa').classList.remove('controles');   // Controles -> Opções
  else if ($('pausa').classList.contains('opcoes') || $('pausa').classList.contains('heroi')) $('pausa').classList.remove('opcoes', 'heroi');
  else if (c.menuAtributos) c.fecharAtributos();
  else if (c.pausado) c.continuar();
  else if (c.estado === 'fim') { if (c.onlineDados) c.sairOnline(); else if (c.onlineNormal) c.sairNormalOnline(); else c.scene.restart({ tela: c.pvpDados ? 'lobby' : 'escolha' }); }
  else if (c.estado === 'escolha') c.mostrarTela('lobby');
  else c.pausar();
});
// No modo tela cheia, o navegador usa o Esc para sair dela; quando isso acontece no meio do jogo, abrimos a pausa.
document.addEventListener('fullscreenchange', () => {
  atualizarBotaoTelaCheia(); for (const t of [60, 250, 600]) setTimeout(() => window.dispatchEvent(new Event('ajustarJogo')), t);
  const c = cena(); if (c && !telaCheiaAtiva()) c.pausar();
});
document.querySelectorAll('.bTelaCheia').forEach(b => b.addEventListener('click', () => alternarTelaCheia()));
atualizarBotaoTelaCheia();   // (desenha o ícone do botão do lobby)
$('bContinuar').addEventListener('click', () => cena().continuar());
// botão clicado perde o foco (senão o Enter apertaria o botão de novo em vez de pausar)
document.addEventListener('click', ev => { const b = ev.target && ev.target.closest && ev.target.closest('button'); if (b) { b.blur(); if (b.closest('#lobby, #pausa, #fim, #escolha')) som('clique'); } });   // (clique dos botões dos menus)
$('bEquip').addEventListener('click', () => cena().abrirEquipamentos());
$('mgFechar').addEventListener('click', () => { const c = cena(); if (c.fecharMinigame) c.fecharMinigame(); });
$('bControles').addEventListener('click', () => $('pausa').classList.add('controles'));
// Posição dos botões (versão para celular): o menu some, os botões ficam arrastáveis e o "Pronto" volta ao menu
$('bPosBotoes').addEventListener('click', () => {
  $('pausa').classList.remove('on'); $('toque').classList.remove('parado');
  editarBotoes(true, () => { if (cena().pausado) $('pausa').classList.add('on'); });
});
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
// pausa: submenus Opções (controles, posição dos botões, volumes) e Herói (equipamentos, mapa e diário, conquistas)
$('bOpcoesPausa').addEventListener('click', () => $('pausa').classList.add('opcoes'));
$('bHeroiPausa').addEventListener('click', () => $('pausa').classList.add('heroi'));
document.querySelectorAll('.bVoltarPausa').forEach(b => b.addEventListener('click', () => $('pausa').classList.remove('opcoes', 'heroi')));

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
  const ajustar = () => {   // o jogo acompanha a área (o canvas tem tela.escala vezes mais pixels que a página)
    const K = tela.escala, w = Math.max(1, Math.round($('jogo').clientWidth*K)), h = Math.max(1, Math.round($('jogo').clientHeight*K));
    if (jogo.scale.width !== w || jogo.scale.height !== h) { jogo.scale.resize(w, h); jogo.scale.setZoom(1/K); }
    // o desenho (WebGL) nem sempre acompanha sozinho; sem isso, ao sair da tela cheia o jogo ficava só num pedaço da tela
    if (jogo.renderer && (jogo.renderer.width !== w || jogo.renderer.height !== h)) jogo.renderer.resize(w, h);
  };
  ajustar(); clearTimeout(window._refreshJogo); window._refreshJogo = setTimeout(ajustar, 120);
  window._ajustarJogo = ajustar;
  const h = $('palco').clientHeight, w = $('palco').clientWidth, base = Math.min(h/620, w/1000);
  $('palco').style.setProperty('--esc', Math.max(.5, Math.min(1, base)).toFixed(3));
  $('palco').style.setProperty('--escToque', Math.max(.62, Math.min(1, Math.min(h/520, w/860))).toFixed(3));
}).observe($('palco'));
window.addEventListener('ajustarJogo', () => window._ajustarJogo && window._ajustarJogo());
$('bDev').addEventListener('click', () => { $('lobby').className = 'camada on dev'; });
$('bRanking').addEventListener('click', () => { $('lobby').className = 'camada on rank'; $('msgCompartilhar').textContent = ''; mostrarRanking(); });
$('bCompartilhar').addEventListener('click', () => compartilharProgresso());
// dificuldade (vale para todos os saves; muda o dano recebido e a punição ao morrer)
const mostrarDificuldade = () => {
  const d = dificuldade(), D = DIFICULDADES[d];
  document.querySelectorAll('#abasDificuldade button').forEach(b => b.classList.toggle('sel', b.dataset.dif === d));
  $('textoDificuldade').textContent = `Dano recebido: ${Math.round(D.danoRecebido*100)}% · ao desmaiar, as moedas ficam num túmulo (bata nele para recuperar) e há ${Math.round(D.chanceItem*100)}% de chance de perder um item`;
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
  if (!navigator.onLine) { $('contaStatus').textContent = 'Sem internet: dá para jogar o modo solo; o save vai para a nuvem quando a internet voltar e você entrar.'; return; }
  try { await entrar(); }
  catch (e) { $('contaStatus').textContent = e.code === 'auth/popup-closed-by-user' ? 'Login cancelado.' : 'Não deu para entrar agora. Tente de novo.'; console.warn(e); }
});
$('bSair').addEventListener('click', () => sair());

// Só durante o desenvolvimento: deixa o jogo acessível no console do navegador (F12) para testes.
if (import.meta.env.DEV) window.jogo = jogo;
else { try { if (localStorage.testeJogo === '1') window.jogo = jogo; } catch {} }   // (testes automáticos da versão montada)

// ---------- aplicativo (PWA) ----------
// O service worker (dist/sw.js, feito pelo vite.config.js) guarda o jogo no aparelho: ele abre sem internet
// e o modo solo funciona offline. O botão "Instalar como aplicativo" (Opções) põe o ícone na tela inicial.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Sem modo offline:', e)));
  // Atualizações: o lobby compara a versão desta página com a publicada (versao.json); se mudou, aparece o
  // botão "Baixar atualizações novas". No meio de uma partida, só um aviso; o botão espera a volta ao lobby.
  const minhaVersao = (document.querySelector('meta[name=versao-jogo]') || {}).content;
  let avisouPartida = false;
  const verificarAtualizacao = async () => {
    if (!navigator.onLine || !minhaVersao || minhaVersao.startsWith('__')) return;
    try {
      const r = await fetch('./versao.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const { versao } = await r.json(); if (!versao || versao === minhaVersao) return;
      $('bAtualizar').style.display = '';
      const c = cena();
      if (c && c.heroiId && c.estado !== 'escolha' && !avisouPartida && c.faixa) { avisouPartida = true; c.faixa('Saiu uma atualização do jogo! Baixe pelo botão no lobby.', 5000); }
    } catch {}
  };
  addEventListener('load', () => setTimeout(verificarAtualizacao, 3000));
  setInterval(verificarAtualizacao, 3*60*1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verificarAtualizacao(); });
  navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.tipo === 'novaVersao') verificarAtualizacao(); });
  $('bAtualizar').addEventListener('click', async () => {
    const b = $('bAtualizar'); b.disabled = true; b.textContent = 'Baixando...';
    try {   // pede ao service worker a versão nova e espera ele terminar de guardar (no máximo 10 s)
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await Promise.race([reg.update().then(() => new Promise(ok => { const w = reg.installing || reg.waiting; if (!w) return ok(); w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') ok(); }); })), new Promise(ok => setTimeout(ok, 10000))]);
    } catch {}
    location.reload();
  });
}
let pedidoInstalar = null;
const instalado = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
const textoInstalar = () => {
  const b = $('bInstalar'), dica = $('dicaInstalar'), ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (instalado()) { b.style.display = 'none'; dica.textContent = 'Você está jogando pelo aplicativo. O modo solo funciona sem internet.'; return; }
  b.style.display = pedidoInstalar ? '' : 'none';
  dica.textContent = pedidoInstalar ? 'Cria um ícone na tela inicial; o modo solo funciona sem internet.'
    : ios ? 'Para instalar no iPhone: toque em Compartilhar (o quadrado com a seta) e depois em "Adicionar à Tela de Início".'
    : 'Para instalar: abra o menu do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".';
};
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); pedidoInstalar = ev; textoInstalar(); });
addEventListener('appinstalled', () => { pedidoInstalar = null; textoInstalar(); });
$('bInstalar').addEventListener('click', async () => {
  if (!pedidoInstalar) return;
  pedidoInstalar.prompt(); try { await pedidoInstalar.userChoice; } catch {}
  pedidoInstalar = null; textoInstalar();
});
textoInstalar();

// ---------- Opções do lobby > Saves do online (3 espaços; apagar pede confirmação) ----------
function desenharSavesOnline(){
  $('listaSavesLobby').innerHTML = Array.from({ length: ESPACOS_ONLINE }, (_, i) => {
    const n = i + 1, d = lerSaveOnline(n);
    return `<div class="saveEspaco ${d ? '' : 'vazio'}"><b>Save ${n}</b><span>${resumoSave(d)}</span>${d ? `<button class="btn perigo" data-apagar="${n}">Apagar</button>` : ''}</div>`;
  }).join('');
  document.querySelectorAll('#listaSavesLobby [data-apagar]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.confirma !== '1') { b.dataset.confirma = '1'; b.textContent = 'Apagar mesmo?'; return; }
    apagarSaveOnline(+b.dataset.apagar); desenharSavesOnline();
  }));
}
$('bSavesOnline').addEventListener('click', () => { desenharSavesOnline(); $('lobby').className = 'camada on saves'; });
document.querySelectorAll('.bVoltarOpcoes').forEach(b => b.addEventListener('click', () => { $('lobby').className = 'camada on opcoes'; }));
