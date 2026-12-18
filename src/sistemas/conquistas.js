import { $ } from '../util.js';
import { som } from '../audio/efeitos.js';
import { VERSAO_CONQUISTAS } from '../nuvem/conta.js';

// Conquistas em forma de teia (como no Minecraft): cada conquista sai de outra, ligadas por linhas.
// Elas valem para o jogo todo (não para um save): ficam no navegador e somam os cinco heróis.
// O quadro aparece no lobby e no menu de pausa. Durante os testes de desenvolvedor nada é conquistado.

// (com o sufixo da versão: mudar VERSAO_CONQUISTAS em src/nuvem/conta.js zera as conquistas)
const V = VERSAO_CONQUISTAS > 2 ? '.v' + VERSAO_CONQUISTAS : '';
const CHAVE = 'senkaiHeroes.conquistas' + V, CHAVE_HEROIS = 'senkaiHeroes.heroisJogados' + V, CHAVE_FINAIS = 'senkaiHeroes.capituloPor' + V;
try { for (const k of Object.keys(localStorage)) if (/^senkaiHeroes\.(conquistas|heroisJogados|capituloPor)/.test(k) && ![CHAVE, CHAVE_HEROIS, CHAVE_FINAIS].includes(k)) localStorage.removeItem(k); } catch {}

// c: coluna, l: linha no quadro. pai: de qual conquista ela sai.
export const CONQUISTAS = [
  { id: 'acordar',     c: 0, l: 3, icone: '🌊', nome: 'Náufrago', desc: 'Acorde na praia.' },
  { id: 'macaco',      c: 1, l: 0, pai: 'acordar', icone: '🐒', nome: 'Macaco no chão', desc: 'Derrube uma árvore com um macaco em cima.' },
  { id: 'cincoHerois', c: 1, l: 1, pai: 'acordar', icone: '👥', nome: 'Todos juntos', desc: 'Jogue com os cinco heróis.' },
  { id: 'senkai',      c: 1, l: 3, pai: 'acordar', icone: '✨', nome: 'Primeira faísca', desc: 'Desperte o seu Senkai.' },
  { id: 'morrer',      c: 1, l: 6, pai: 'acordar', icone: '💫', nome: 'Faz parte', desc: 'Desmaie pela primeira vez.' },
  { id: 'nivel5',      c: 1, l: 7, pai: 'acordar', icone: '⭐', nome: 'Experiente', desc: 'Chegue ao nível 5.' },
  { id: 'segredo1',    c: 2, l: 7, pai: 'nivel5', icone: '🗝️', nome: 'Curioso', desc: 'Ache o primeiro segredo do mapa.' },
  { id: 'segredos',    c: 3, l: 7, pai: 'segredo1', icone: '🏆', nome: 'Caçador de segredos', desc: 'Ache todos os segredos do mapa.' },
  { id: 'dash',        c: 2, l: 2, pai: 'senkai', icone: '💨', nome: 'Pés ligeiros', desc: 'Aprenda o dash.' },
  { id: 'cura',        c: 2, l: 3, pai: 'senkai', icone: '💚', nome: 'Feridas fechadas', desc: 'Aprenda a cura de Senkai.' },
  { id: 'vila',        c: 2, l: 4, pai: 'senkai', icone: '🏘️', nome: 'Vila de Robson', desc: 'Chegue à Vila de Robson.' },
  { id: 'dashCortante',c: 3, l: 1, pai: 'dash', icone: '🗡️', nome: 'Corte no vento', desc: 'Aprenda o dash cortante.' },
  { id: 'missaoVila',  c: 3, l: 4, pai: 'vila', icone: '🤝', nome: 'Mão amiga', desc: 'Conclua uma missão da vila.' },
  { id: 'compra',      c: 3, l: 6, pai: 'vila', icone: '🪙', nome: 'Freguês', desc: 'Compre algo numa loja.' },
  { id: 'vantagem1',   c: 4, l: 3, pai: 'missaoVila', icone: '🎁', nome: 'De confiança', desc: 'Termine a história de um morador da vila.' },
  { id: 'vantagens',   c: 5, l: 3, pai: 'vantagem1', icone: '🏡', nome: 'Da família', desc: 'Termine as histórias de todos os moradores da vila.' },
  { id: 'dourado',     c: 5, l: 5, pai: 'vilaToda', icone: '✨', nome: 'Pelo de ouro', desc: 'Pegue um lobo dourado.' },
  { id: 'trofeu1',     c: 5, l: 6, pai: 'dourado', icone: '🏆', nome: 'Colecionador', desc: 'Ganhe um troféu do bestiário.' },
  { id: 'trofeus',     c: 6, l: 6, pai: 'trofeu1', icone: '📖', nome: 'Bestiário completo', desc: 'Ganhe todos os troféus do bestiário.' },
  { id: 'desafio1',    c: 5, l: 7, pai: 'rico', icone: '⏱️', nome: 'Desafiante', desc: 'Vença um desafio do quadro da vila.' },
  { id: 'desafios',    c: 6, l: 7, pai: 'desafio1', icone: '🎖️', nome: 'Sem medo', desc: 'Vença os três desafios do quadro da vila.' },
  { id: 'anciao',      c: 7, l: 7, pai: 'desafios', secreta: true, icone: '🗿', nome: 'Pedra mais antiga', desc: 'Derrote o Golem Ancião.' },
  { id: 'vilaToda',    c: 4, l: 4, pai: 'missaoVila', icone: '🏅', nome: 'Herói da vila', desc: 'Ajude o Pescador, a Lavradora e a Criança.' },
  { id: 'armadura',    c: 4, l: 5, pai: 'compra', icone: '🛡️', nome: 'Bem protegido', desc: 'Compre uma armadura.' },
  { id: 'mochila',     c: 4, l: 6, pai: 'compra', icone: '🎒', nome: 'Espaço de sobra', desc: 'Compre uma mochila maior.' },
  { id: 'rico',        c: 4, l: 7, pai: 'compra', icone: '💰', nome: 'Cofrinho', desc: 'Junte 50 moedas.' },
  { id: 'lobisomem',   c: 5, l: 4, pai: 'vilaToda', icone: '🐺', nome: 'Caçador', desc: 'Derrote o Lobo Gigante.' },
  { id: 'tecnica',     c: 6, l: 2, pai: 'lobisomem', icone: '🔥', nome: 'Técnica secreta', desc: 'Aprenda a técnica especial do seu herói.' },
  { id: 'capitulo1',   c: 6, l: 3, pai: 'lobisomem', icone: '📜', nome: 'Fim do capítulo 1', desc: 'Entregue a prova ao Robson.' },
  { id: 'portal',      c: 6, l: 5, pai: 'lobisomem', icone: '🌀', nome: 'Do outro lado', desc: 'Atravesse o portal para o mundo roxo.' },
  { id: 'lenda',       c: 7, l: 3, pai: 'capitulo1', icone: '👑', nome: 'Lenda da vila', desc: 'Termine o capítulo 1 com os cinco heróis.' },
  { id: 'grimorio',    c: 7, l: 6, pai: 'portal', icone: '📕', nome: 'Livro velho', desc: 'Encontre o grimório no laboratório.' },
  { id: 'skinwalker',  c: 7, l: 5, pai: 'portal', icone: '👁️', nome: 'Pele trocada', desc: 'Derrote o Skinwalker.' },
  { id: 'revanche',    c: 8, l: 5, pai: 'skinwalker', icone: '⚔️', nome: 'Revanche', desc: 'Vença um chefe de novo, no pilar.' },
  { id: 'grupo',       c: 8, l: 6, pai: 'skinwalker', icone: '🤜', nome: 'Somos um grupo', desc: 'Conheça os outros viajantes na vila.' },
  // secreta: não aparece no quadro (nem como "?") até ser conquistada, como o "How Did We Get Here?" do Minecraft
  { id: 'raivoso',     c: 9, l: 7, pai: 'grupo', secreta: true, icone: '🍄', nome: 'Raiva enterrada', desc: 'Derrote o Cogumelo Raivoso no porão das raízes.' },
  { id: 'festival',    c: 9, l: 6, pai: 'grupo', icone: '🎪', nome: 'Campeão do festival', desc: 'Fique em primeiro lugar na sua atração do festival.' },
];
const POR_ID = Object.fromEntries(CONQUISTAS.map(c => [c.id, c]));

const ler = (k, padrao) => { try { return JSON.parse(localStorage.getItem(k)) || padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const conquistasFeitas = () => ler(CHAVE, {});
export const totalConquistas = () => Object.keys(conquistasFeitas()).filter(id => POR_ID[id]).length;
// quantas o quadro mostra: as normais e as secretas já feitas
export const conquistasVisiveis = () => { const f = conquistasFeitas(); return CONQUISTAS.filter(c => !c.secreta || f[c.id]); };

// mostra o aviso "Conquista!" no canto da tela (uma de cada vez)
let fila = [], mostrando = false;
function avisar(c){
  fila.push(c); if (mostrando) return;
  const proxima = () => {
    const x = fila.shift(); if (!x) { mostrando = false; return; }
    mostrando = true; som('conquista');
    const el = $('conquistaAviso'); el.innerHTML = `<i>${x.icone}</i><div><small>${x.secreta ? 'Conquista secreta!' : 'Conquista!'}</small><b>${x.nome}</b></div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    setTimeout(proxima, 3200);
  };
  proxima();
}

// libera uma conquista (sem efeito se já tiver); devolve true quando é nova
export function liberarConquista(id, heroi){
  if (!POR_ID[id]) return false;
  const f = conquistasFeitas(); if (f[id]) return false;
  f[id] = { quando: Date.now(), heroi: heroi || null }; gravar(CHAVE, f);
  avisar(POR_ID[id]);
  return true;
}

export const sistemaConquistas = {
  conquistar(id){ if (this.modoDev || !this.heroiId) return; liberarConquista(id, this.heroiId); },

  // ao começar uma partida: guarda que o herói foi jogado
  registrarHeroiJogado(){
    if (this.modoDev) return;
    const L = ler(CHAVE_HEROIS, []); if (!L.includes(this.heroiId)) { L.push(this.heroiId); gravar(CHAVE_HEROIS, L); }
    if (L.length >= 5) this.conquistar('cincoHerois');
  },

  // fim do capítulo 1: conta para a "Lenda da vila"
  registrarFimCapitulo(){
    if (this.modoDev) return;
    const L = ler(CHAVE_FINAIS, []); if (!L.includes(this.heroiId)) { L.push(this.heroiId); gravar(CHAVE_FINAIS, L); }
    if (L.length >= 5) this.conquistar('lenda');
  },

  verificarMoedas(){ if (this.ouro >= 50) this.conquistar('rico'); },
};

// ---------- quadro de conquistas (lobby e pausa) ----------
const LARG = 114, ALT = 76, NO_L = 98, NO_A = 62;
export function desenharConquistas(){
  const f = conquistasFeitas(), LISTA = conquistasVisiveis(), cols = Math.max(...LISTA.map(c => c.c)) + 1, lins = Math.max(...LISTA.map(c => c.l)) + 1;
  const W = cols*LARG, H = lins*ALT, cx = c => c.c*LARG + LARG/2, cy = c => c.l*ALT + ALT/2;
  // linhas em cotovelo, do pai para a filha
  const linhas = LISTA.filter(c => c.pai).map(c => {
    const p = POR_ID[c.pai], x1 = cx(p) + NO_L/2, y1 = cy(p), x2 = cx(c) - NO_L/2, y2 = cy(c), xm = (x1 + x2)/2;
    const feita = f[c.id] && f[p.id];
    return `<path d="M${x1} ${y1} H${xm} V${y2} H${x2}" class="${feita ? 'feita' : ''}"/>`;
  }).join('');
  const nos = LISTA.map(c => {
    const feita = !!f[c.id], visivel = feita || !c.pai || f[c.pai];   // as que saem de uma conquista ainda trancada ficam como "?"
    return `<div class="noConq ${feita ? 'feita' : ''} ${visivel ? '' : 'oculta'}" style="left:${cx(c) - NO_L/2}px;top:${cy(c) - NO_A/2}px"
      title="${visivel ? c.desc : 'Conquiste a anterior para ver'}"><i>${visivel ? c.icone : '?'}</i><b>${visivel ? c.nome : '???'}</b><small>${visivel ? c.desc : ''}</small></div>`;
  }).join('');
  $('teiaConquistas').innerHTML = `<div class="teia" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${linhas}</svg>${nos}</div>`;
  $('contaConquistas').textContent = `${totalConquistas()} de ${LISTA.length}`;
}
export function abrirConquistas(){ desenharConquistas(); $('conquistas').classList.add('on'); }
export function fecharConquistas(){ $('conquistas').classList.remove('on'); }
