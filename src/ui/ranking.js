import { $ } from '../util.js';
import { HEROIS } from '../dados/herois.js';
import { lerSaves } from '../sistemas/save.js';
import { totalConquistas, conquistasVisiveis } from '../sistemas/conquistas.js';
import { enviarRanking, lerRanking, usuarioAtual } from '../nuvem/conta.js';

// Ranking (com login) e "Compartilhar progresso" (para todos), no lobby.

// Resumo do progresso deste navegador: conquistas e o save de cada herói.
export function resumoProgresso(){
  const saves = Object.values(lerSaves()), conq = totalConquistas();
  const niveis = saves.reduce((s, x) => s + (x.nivel || 1), 0);
  const melhor = saves.sort((a, b) => (b.nivel || 0) - (a.nivel || 0))[0];
  // por herói: nível e arcos completados (arco 1: o grupo formado depois do festival; arco 2: o Reino dos Cogumelos, fim da temporada 1)
  const porHeroi = {};
  for (const x of saves) if (x.heroi && HEROIS[x.heroi]) porHeroi[x.heroi] = { n: x.nivel || 1, a: arcosCompletos(x) };
  return { pontos: conq*10 + niveis, conquistas: conq, herois: saves.length, melhorNivel: melhor ? melhor.nivel : 0, melhorHeroi: melhor ? HEROIS[melhor.heroi].nome : '', porHeroi };
}
const arcosCompletos = sv => { const f = sv.flags || {}; return (f.grupoSegue || f.arcoCogumelo > 0 || f.fimTemporada1 ? 1 : 0) + (f.fimTemporada1 ? 1 : 0); };
const ORDEM = ['xeno', 'lucas', 'yone', 'gatovei', 'kaiser'];
// fichinhas com a inicial de cada personagem (na cor dele) e quantos arcos ele completou
const fichas = ph => !ph ? '' : '<div class="fichasRank">' + ORDEM.filter(id => ph[id]).map(id => {
  const cor = '#' + HEROIS[id].cor.toString(16).padStart(6, '0');
  return `<em title="${HEROIS[id].nome}: nível ${ph[id].n}, ${ph[id].a} arco(s) completo(s)"><u style="background:${cor}">${HEROIS[id].nome[0]}</u>${ph[id].a} ${ph[id].a === 1 ? 'arco' : 'arcos'}</em>`;
}).join('') + '</div>';

export function atualizarRanking(){ if (usuarioAtual()) enviarRanking(resumoProgresso()); }

export async function mostrarRanking(){
  const el = $('listaRanking');
  if (!usuarioAtual()) { el.innerHTML = '<p class="vazio">Entre com o Google (no alto do lobby) para aparecer no ranking.</p>'; }
  else el.innerHTML = '<p class="vazio">Carregando...</p>';
  atualizarRanking();
  try {
    const L = await lerRanking(20);
    if (!L.length) { if (usuarioAtual()) el.innerHTML = '<p class="vazio">Ninguém no ranking ainda. Seja o primeiro!</p>'; return; }
    el.innerHTML = '<ol>' + L.map(r => `<li class="${r.voce ? 'voce' : ''}"><b>${esc(r.nome)}</b><span>${r.conquistas || 0} conquistas · ${r.melhorHeroi ? esc(r.melhorHeroi) + ' nível ' + r.melhorNivel : ''}</span><i>${r.pontos} pts</i>${fichas(r.porHeroi)}</li>`).join('') + '</ol>'
      + (usuarioAtual() ? '' : '<p class="vazio">Entre com o Google para aparecer aqui.</p>');
  } catch (e) {
    console.warn(e);
    // mesmo sem a nuvem, mostra o seu próprio progresso e o motivo do erro
    const r = resumoProgresso(), cod = (e && e.code) || '';
    const motivo = cod === 'permission-denied' ? 'O ranking online ainda não foi liberado no Firebase (regras do Firestore).'
      : cod === 'unavailable' || !navigator.onLine ? 'Sem conexão com a internet agora.'
      : 'Não deu para carregar o ranking online agora' + (cod ? ` (${cod})` : '') + '.';
    el.innerHTML = `<p class="vazio">${motivo}</p><ol><li class="voce"><b>Você</b><span>${r.conquistas} conquistas${r.melhorHeroi ? ' · ' + esc(r.melhorHeroi) + ' nível ' + r.melhorNivel : ''}</span><i>${r.pontos} pts</i>${fichas(r.porHeroi)}</li></ol>`;
  }
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function compartilharProgresso(){
  const r = resumoProgresso();
  const texto = `Senkai Heroes: ${r.conquistas} de ${conquistasVisiveis().length} conquistas` + (r.melhorHeroi ? `, ${r.melhorHeroi} no nível ${r.melhorNivel}` : '') + ` (${r.pontos} pontos). Jogue também: https://amiug2010.github.io/SenkaiHeroes/`;
  const st = $('msgCompartilhar');
  try {
    if (navigator.share) { await navigator.share({ title: 'Senkai Heroes', text: texto }); st.textContent = 'Compartilhado!'; return; }
    await navigator.clipboard.writeText(texto); st.textContent = 'Texto copiado! Cole onde quiser.';
  } catch (e) { if (e && e.name === 'AbortError') return; st.textContent = texto; }
}
