import { $ } from '../util.js';
import { HEROIS } from '../dados/herois.js';
import { lerSaves } from '../sistemas/save.js';
import { totalConquistas, CONQUISTAS } from '../sistemas/conquistas.js';
import { enviarRanking, lerRanking, usuarioAtual } from '../nuvem/conta.js';

// Ranking (com login) e "Compartilhar progresso" (para todos), no lobby.

// Resumo do progresso deste navegador: conquistas e o save de cada herói.
export function resumoProgresso(){
  const saves = Object.values(lerSaves()), conq = totalConquistas();
  const niveis = saves.reduce((s, x) => s + (x.nivel || 1), 0);
  const melhor = saves.sort((a, b) => (b.nivel || 0) - (a.nivel || 0))[0];
  return { pontos: conq*10 + niveis, conquistas: conq, herois: saves.length, melhorNivel: melhor ? melhor.nivel : 0, melhorHeroi: melhor ? HEROIS[melhor.heroi].nome : '' };
}

export function atualizarRanking(){ if (usuarioAtual()) enviarRanking(resumoProgresso()); }

export async function mostrarRanking(){
  const el = $('listaRanking');
  if (!usuarioAtual()) { el.innerHTML = '<p class="vazio">Entre com o Google (no alto do lobby) para aparecer no ranking.</p>'; }
  else el.innerHTML = '<p class="vazio">Carregando...</p>';
  atualizarRanking();
  try {
    const L = await lerRanking(20);
    if (!L.length) { if (usuarioAtual()) el.innerHTML = '<p class="vazio">Ninguém no ranking ainda. Seja o primeiro!</p>'; return; }
    el.innerHTML = '<ol>' + L.map(r => `<li class="${r.voce ? 'voce' : ''}"><b>${esc(r.nome)}</b><span>${r.conquistas || 0} conquistas · ${r.melhorHeroi ? esc(r.melhorHeroi) + ' nível ' + r.melhorNivel : ''}</span><i>${r.pontos} pts</i></li>`).join('') + '</ol>'
      + (usuarioAtual() ? '' : '<p class="vazio">Entre com o Google para aparecer aqui.</p>');
  } catch (e) { console.warn(e); el.innerHTML = '<p class="vazio">Não deu para carregar o ranking agora.</p>'; }
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function compartilharProgresso(){
  const r = resumoProgresso();
  const texto = `Senkai Heroes: ${r.conquistas} de ${CONQUISTAS.length} conquistas` + (r.melhorHeroi ? `, ${r.melhorHeroi} no nível ${r.melhorNivel}` : '') + ` (${r.pontos} pontos). Jogue também: https://amiug2010.github.io/SenkaiHeroes/`;
  const st = $('msgCompartilhar');
  try {
    if (navigator.share) { await navigator.share({ title: 'Senkai Heroes', text: texto }); st.textContent = 'Compartilhado!'; return; }
    await navigator.clipboard.writeText(texto); st.textContent = 'Texto copiado! Cole onde quiser.';
  } catch (e) { if (e && e.name === 'AbortError') return; st.textContent = texto; }
}
