import { $ } from '../util.js';
import { HEROIS } from '../dados/herois.js';
import { usuarioAtual } from '../nuvem/conta.js';
import { meuId, criarSala, entrarSala, sairSala, mudarEu, mudarInfo, ouvirInfo, ouvirJogadores, anfitriao, nomeRepetido, MAX_SALA } from '../nuvem/online.js';

// Tela da sala online (no lobby, painel "Multijogador" -> Online -> PvP): criar sala, entrar com código,
// escolher o herói e, para quem criou (o anfitrião), começar a luta. Quando a luta começa, todos entram juntos.
// Fica viva entre as partidas (é um módulo), por isso também cuida de voltar para a sala depois de cada rodada.

const S = { cod: null, info: null, jogadores: {}, solta: [], rodadaJogando: 0, cena: null };
export const salaAtual = () => S;
const msg = (t, erro) => { const el = $('onMsg'); el.textContent = t || ''; el.classList.toggle('erro', !!erro); };

const meuNome = () => { const u = usuarioAtual(); return ($('onNome').value.trim() || (u && u.displayName && u.displayName.split(' ')[0]) || 'Jogador').slice(0, 14); };
const meuHeroi = () => $('onHeroi').value;

export function montarSalaOnline(cena){
  S.cena = cena;
  const sel = $('onHeroi');
  sel.innerHTML = Object.entries(HEROIS).filter(([id]) => ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'].includes(id)).map(([id, h]) => `<option value="${id}">${h.nome}</option>`).join('');
  try { sel.value = localStorage.onlineHeroi || 'xeno'; $('onNome').value = localStorage.onlineNome || ''; } catch {}
  sel.addEventListener('change', () => { try { localStorage.onlineHeroi = sel.value; } catch {} if (S.cod) mudarEu(S.cod, { heroi: sel.value }); });
  $('onNome').addEventListener('change', () => {
    if (S.cod && nomeRepetido(S.jogadores, meuNome())) {   // na sala, não dá para trocar para um nome que alguém já usa
      msg(`Já tem alguém chamado "${meuNome()}" na sala. Escolha outro nome.`, true);
      $('onNome').value = (S.jogadores[meuId] && S.jogadores[meuId].nome) || ''; return;
    }
    msg(''); try { localStorage.onlineNome = $('onNome').value.trim(); } catch {}
    if (S.cod) mudarEu(S.cod, { nome: meuNome() });
  });
  $('bCriarSala').addEventListener('click', async () => {
    msg('Criando a sala...');
    try { const cod = await criarSala('pvp', { nome: meuNome(), heroi: meuHeroi() }); entrar(cod, 0); }
    catch (e) { console.warn(e); msg('Não deu para criar a sala. Verifique a internet.', true); }
  });
  $('bEntrarSala').addEventListener('click', async () => {
    const cod = $('onCodigo').value.trim().toUpperCase(); if (cod.length !== 4) { msg('O código tem 4 letras.', true); return; }
    msg('Entrando...');
    try { const r = await entrarSala(cod, { nome: meuNome(), heroi: meuHeroi() }); entrar(r.cod, r.info.rodada || 0); }
    catch (e) { console.warn(e); msg(e.message || 'Não deu para entrar.', true); }
  });
  $('onCodigo').addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') $('bEntrarSala').click(); });
  $('onNome').addEventListener('keydown', ev => ev.stopPropagation());
  $('bSairSala').addEventListener('click', () => sair());
  $('bComecarLuta').addEventListener('click', () => {
    if (!souAnfitriao() || Object.keys(S.jogadores).length < 2) return;
    mudarInfo(S.cod, { estado: 'luta', rodada: (S.info && S.info.rodada || 0) + 1, vencedor: null, desconectou: null });
  });
}

export const souAnfitriao = () => anfitriao(S.jogadores) === meuId;

// abre o painel online no lobby (na sala, se já estiver numa)
export function abrirPainelOnline(){
  $('lobby').className = 'camada on online';
  $('onInicio').style.display = S.cod ? 'none' : ''; $('onSala').style.display = S.cod ? '' : 'none';
  if (S.cod) desenharSala(); else msg('');
}

// rodadaAgora: a rodada que a sala já tinha quando entramos. Só uma rodada NOVA (começada pelo anfitrião) leva para a luta;
// quem entra com uma luta em andamento espera a próxima.
function entrar(cod, rodadaAgora){
  S.cod = cod; S.rodadaJogando = rodadaAgora || 0; msg('');
  S.solta.forEach(f => f()); S.solta = [];
  S.solta.push(ouvirJogadores(cod, j => { S.jogadores = j; desenharSala(); const c = S.cena(); if (c && c.onlineDados) c.jogadoresOnlineMudaram(j); }));
  S.solta.push(ouvirInfo(cod, info => aoMudarInfo(info)));
  abrirPainelOnline();
}

async function sair(){
  const cod = S.cod; S.solta.forEach(f => f()); S.solta = []; S.cod = null; S.info = null; S.jogadores = {};
  await sairSala(cod);
  const c = S.cena(); if (c && c.onlineDados) c.scene.restart({ tela: 'lobby' });
  abrirPainelOnline();
}
export const sairDaSalaOnline = () => sair();

function aoMudarInfo(info){
  if (!info) { msg('A sala foi fechada.', true); sair(); return; }
  S.info = info; desenharSala();
  const c = S.cena();
  if (info.estado === 'luta' && info.rodada > S.rodadaJogando) {   // uma rodada nova começou: todos entram na arena
    S.rodadaJogando = info.rodada;
    const jog = { ...S.jogadores };
    if (!jog[meuId]) return;
    c.scene.restart({ heroi: jog[meuId].heroi, online: { cod: S.cod, rodada: info.rodada, jogadores: jog } });
    return;
  }
  if (info.estado === 'fim' && c && c.onlineDados && c.onlineDados.rodada === info.rodada) c.fimRodadaOnline(info);
  if (info.estado === 'espera' && c && c.onlineDados) { c.scene.restart({ tela: 'lobby' }); setTimeout(abrirPainelOnline, 300); }
}

function desenharSala(){
  if (!S.cod) return;
  $('onCodigoSala').textContent = S.cod;
  const ids = Object.keys(S.jogadores), anf = anfitriao(S.jogadores);
  ids.sort((a, b) => (S.jogadores[a].entrou || 0) - (S.jogadores[b].entrou || 0));
  $('onLista').innerHTML = ids.map(id => {
    const j = S.jogadores[id], h = HEROIS[j.heroi];
    return `<li class="${id === meuId ? 'voce' : ''}"><b>${esc(j.nome)}</b>${id === anf ? ' <small>(anfitrião)</small>' : ''}<span>${h ? h.nome : '?'}</span><i>${j.vitorias || 0} vitória(s)</i></li>`;
  }).join('') + (ids.length < MAX_SALA ? `<li class="vaga">${MAX_SALA - ids.length} vaga(s)</li>` : '');
  const anfitriaoSou = anf === meuId, luta = S.info && S.info.estado === 'luta';
  $('bComecarLuta').style.display = anfitriaoSou ? '' : 'none';
  $('bComecarLuta').disabled = ids.length < 2;
  $('onEspera').textContent = luta ? 'Uma luta está em andamento: você entra na próxima rodada.'
    : anfitriaoSou ? (ids.length < 2 ? 'Passe o código para os amigos. Precisa de pelo menos 2 pessoas.' : 'Todo mundo pronto? Comece a luta!')
    : 'Esperando o anfitrião começar a luta...';
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
