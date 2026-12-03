import { $ } from '../util.js';
import { HEROIS } from '../dados/herois.js';
import { usuarioAtual } from '../nuvem/conta.js';
import { lerSave } from '../sistemas/save.js';
import { meuId, criarSala, entrarSala, sairSala, mudarEu, mudarInfo, ouvirInfo, ouvirJogadores, anfitriao, nomeRepetido, MAX_SALA } from '../nuvem/online.js';

// Tela da sala online (no lobby, painel "Multijogador" -> Online -> PvP): criar sala, entrar com código,
// escolher o herói e, para quem criou (o anfitrião), começar a luta. Quando a luta começa, todos entram juntos.
// Fica viva entre as partidas (é um módulo), por isso também cuida de voltar para a sala depois de cada rodada.

const S = { cod: null, info: null, jogadores: {}, solta: [], rodadaJogando: 0, cena: null, modo: 'pvp' };   // modo: 'pvp' ou 'normal'
export const salaAtual = () => S;
const msg = (t, erro) => { const el = $('onMsg'); el.textContent = t || ''; el.classList.toggle('erro', !!erro); };

const meuNome = () => { const u = usuarioAtual(); return ($('onNome').value.trim() || (u && u.displayName && u.displayName.split(' ')[0]) || 'Jogador').slice(0, 14); };
const meuHeroi = () => $('onHeroi').value;

export function montarSalaOnline(cena){
  S.cena = cena;
  const sel = $('onHeroi');
  sel.innerHTML = Object.entries(HEROIS).filter(([id]) => ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'].includes(id)).map(([id, h]) => `<option value="${id}">${h.nome}</option>`).join('');
  try { sel.value = localStorage.onlineHeroi || 'xeno'; $('onNome').value = localStorage.onlineNome || ''; } catch {}
  sel.addEventListener('change', () => {
    if (S.cod && S.modo === 'normal' && heroiOcupado(sel.value)) {   // Normal online: cada herói só uma vez
      msg(`Alguém já está com o ${HEROIS[sel.value].nome}. Escolha outro herói.`, true); sel.value = (S.jogadores[meuId] && S.jogadores[meuId].heroi) || sel.value; return;
    }
    msg(''); try { localStorage.onlineHeroi = sel.value; } catch {} if (S.cod) mudarEu(S.cod, { heroi: sel.value }); desenharSala();
  });
  $('onNome').addEventListener('change', () => {
    if (S.cod && nomeRepetido(S.jogadores, meuNome())) {   // na sala, não dá para trocar para um nome que alguém já usa
      msg(`Já tem alguém chamado "${meuNome()}" na sala. Escolha outro nome.`, true);
      $('onNome').value = (S.jogadores[meuId] && S.jogadores[meuId].nome) || ''; return;
    }
    msg(''); try { localStorage.onlineNome = $('onNome').value.trim(); } catch {}
    if (S.cod) mudarEu(S.cod, { nome: meuNome() });
  });
  $('bCriarSala').addEventListener('click', async () => {
    if (!navigator.onLine) { msg('Sem internet: o online precisa de conexão. O modo solo funciona sem internet.', true); return; }
    msg('Criando a sala...');
    try { const cod = await criarSala(S.modo, { nome: meuNome(), heroi: meuHeroi() }); entrar(cod, 0, S.modo); }
    catch (e) { console.warn(e); msg('Não deu para criar a sala. Verifique a internet.', true); }
  });
  $('bEntrarSala').addEventListener('click', async () => {
    const cod = $('onCodigo').value.trim().toUpperCase(); if (cod.length !== 4) { msg('O código tem 4 letras.', true); return; }
    if (!navigator.onLine) { msg('Sem internet: o online precisa de conexão. O modo solo funciona sem internet.', true); return; }
    msg('Entrando...');
    try {
      const r = await entrarSala(cod, { nome: meuNome(), heroi: meuHeroi(), normal: S.modo === 'normal' });
      entrar(r.cod, r.info.rodada || 0, r.info.modo || 'pvp');
      if (r.info.modo === 'normal' && r.info.estado === 'jogo') setTimeout(() => entrarNoJogoNormal(), 600);   // a aventura já começou: entra direto
    }
    catch (e) { console.warn(e); msg(e.message || 'Não deu para entrar.', true); }
  });
  $('onCodigo').addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') $('bEntrarSala').click(); });
  $('onNome').addEventListener('keydown', ev => ev.stopPropagation());
  $('bSairSala').addEventListener('click', () => sair());
  $('bComecarLuta').addEventListener('click', () => {
    if (!souAnfitriao()) return;
    if (S.modo === 'normal') { S.carregarSave = false; comecarNormal(); return; }
    if (Object.keys(S.jogadores).length < 2) return;
    mudarInfo(S.cod, { estado: 'luta', rodada: (S.info && S.info.rodada || 0) + 1, vencedor: null, desconectou: null });
  });
  $('bContinuarNormal').addEventListener('click', () => { if (!souAnfitriao()) return; S.carregarSave = true; comecarNormal(); });
}

export const souAnfitriao = () => anfitriao(S.jogadores) === meuId;

const heroiOcupado = h => Object.entries(S.jogadores).some(([id, j]) => id !== meuId && j.heroi === h);
const comecarNormal = () => mudarInfo(S.cod, { estado: 'jogo', rodada: (S.info && S.info.rodada || 0) + 1 });

// abre o painel online no lobby (na sala, se já estiver numa). modo: 'pvp' ou 'normal' (fora de uma sala)
export function abrirPainelOnline(modo){
  if (!S.cod && modo) S.modo = modo;
  $('tituloOnline').textContent = S.modo === 'normal' ? 'Normal online' : 'PvP online';
  $('lobby').className = 'camada on online';
  $('onInicio').style.display = S.cod ? 'none' : ''; $('onSala').style.display = S.cod ? '' : 'none';
  if (S.cod) desenharSala(); else msg('');
}

// rodadaAgora: a rodada que a sala já tinha quando entramos. Só uma rodada NOVA (começada pelo anfitrião) leva para a luta;
// quem entra com uma luta em andamento espera a próxima.
function entrar(cod, rodadaAgora, modo){
  S.cod = cod; S.rodadaJogando = rodadaAgora || 0; msg(''); if (modo) S.modo = modo;
  S.solta.forEach(f => f()); S.solta = [];
  S.solta.push(ouvirJogadores(cod, j => {
    S.jogadores = j; desenharSala(); const c = S.cena();
    if (c && c.onlineDados) c.jogadoresOnlineMudaram(j);
    if (c && c.onlineNormal) c.salaNormalMudou(j);
  }));
  S.solta.push(ouvirInfo(cod, info => aoMudarInfo(info)));
  abrirPainelOnline();
}

async function sair(){
  const cod = S.cod; S.solta.forEach(f => f()); S.solta = []; S.cod = null; S.info = null; S.jogadores = {};
  await sairSala(cod);
  const c = S.cena(); if (c && (c.onlineDados || c.onlineNormal)) c.scene.restart({ tela: 'lobby' });
  setTimeout(() => abrirPainelOnline(), 300);
}
export const sairDaSalaOnline = () => sair();

function aoMudarInfo(info){
  if (!info) { msg('A sala foi fechada.', true); sair(); return; }
  S.info = info; desenharSala();
  const c = S.cena();
  if (S.modo === 'normal') {
    if (info.estado === 'jogo' && info.rodada > S.rodadaJogando) entrarNoJogoNormal();
    if (info.estado === 'espera' && c && c.onlineNormal) { c.scene.restart({ tela: 'lobby' }); setTimeout(() => abrirPainelOnline(), 300); }
    return;
  }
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

// Normal online: todos entram no jogo. O anfitrião roda o jogo (com o save dele, ou um novo); os outros são convidados.
function entrarNoJogoNormal(){
  const c = S.cena(), info = S.info || {}; if (!c || !S.jogadores[meuId]) return;
  S.rodadaJogando = info.rodada || 0;
  const jog = { ...S.jogadores }, anf = anfitriao(jog), eu = jog[meuId];
  if (anf === meuId) {
    const save = S.carregarSave ? lerSave(eu.heroi) : null;
    c.scene.restart({ heroi: eu.heroi, carregar: !!save, onlineNormal: { cod: S.cod, anfitriao: true, jogadores: jog } });
  } else c.scene.restart({ heroi: eu.heroi, onlineNormal: { cod: S.cod, convidado: true, anfitriaoId: anf } });
}

function desenharSala(){
  if (!S.cod) return;
  $('onCodigoSala').textContent = S.cod;
  const ids = Object.keys(S.jogadores), anf = anfitriao(S.jogadores);
  ids.sort((a, b) => (S.jogadores[a].entrou || 0) - (S.jogadores[b].entrou || 0));
  $('onLista').innerHTML = ids.map(id => {
    const j = S.jogadores[id], h = HEROIS[j.heroi];
    return `<li class="${id === meuId ? 'voce' : ''}"><b>${esc(j.nome)}</b>${id === anf ? ' <small>(anfitrião)</small>' : ''}<span>${h ? h.nome : '?'}</span>${S.modo === 'normal' ? '' : `<i>${j.vitorias || 0} vitória(s)</i>`}</li>`;
  }).join('') + (ids.length < MAX_SALA ? `<li class="vaga">${MAX_SALA - ids.length} vaga(s)</li>` : '');
  const anfitriaoSou = anf === meuId, luta = S.info && S.info.estado === 'luta', normal = S.modo === 'normal';
  $('tituloOnline').textContent = normal ? 'Normal online' : 'PvP online';
  $('bComecarLuta').style.display = anfitriaoSou ? '' : 'none';
  $('bComecarLuta').textContent = normal ? 'Começar aventura nova' : 'Começar luta';
  $('bComecarLuta').disabled = !normal && ids.length < 2;
  const meuSave = normal && anfitriaoSou && S.jogadores[meuId] && lerSave(S.jogadores[meuId].heroi);
  $('bContinuarNormal').style.display = meuSave ? '' : 'none';
  if (meuSave) $('bContinuarNormal').textContent = `Continuar o save do ${HEROIS[meuSave.heroi].nome} (nível ${meuSave.nivel})`;
  if (normal) {   // heróis que já têm dono aparecem desligados
    for (const op of $('onHeroi').options) op.disabled = heroiOcupado(op.value);
    $('onEspera').textContent = anfitriaoSou ? 'O jogo e o save são seus: os amigos entram como o grupo. Cada um com um herói diferente.' : 'Esperando o anfitrião começar a aventura...';
    return;
  }
  for (const op of $('onHeroi').options) op.disabled = false;
  $('onEspera').textContent = luta ? 'Uma luta está em andamento: você entra na próxima rodada.'
    : anfitriaoSou ? (ids.length < 2 ? 'Passe o código para os amigos. Precisa de pelo menos 2 pessoas.' : 'Todo mundo pronto? Comece a luta!')
    : 'Esperando o anfitrião começar a luta...';
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
