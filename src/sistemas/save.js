import { $ } from '../util.js';
import { T, VC, ROXA, REINO, MUSEU } from '../mundo/constantes.js';
import { ITENS } from './missoes.js';
import { dadosDificuldade } from './mundo.js';
import { marcarAberturaVista } from './cenas.js';
import { enviarSaveNuvem, VERSAO_SAVE } from '../nuvem/conta.js';
import { atualizarRanking } from '../ui/ranking.js';

// Save e checkpoints. O save fica no navegador (localStorage) e, com login, também na nuvem (src/nuvem/conta.js).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// Um save para cada herói (assim dá para zerar o jogo com todos).
// VERSAO_SAVE (src/nuvem/conta.js): mudar esse número reinicia os saves de todo mundo (os antigos são apagados do navegador e os da nuvem
// passam a ser ignorados). Versão 3: reinício geral de dezembro de 2026.
const chave = heroi => `senkaiHeroes.save.v${VERSAO_SAVE}.` + heroi;
const HEROIS_SAVE = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone'];
try {   // apaga os saves de versões anteriores
  for (const k of Object.keys(localStorage)) if (/^senkaiHeroes\.save(Online)?\.v\d/.test(k) && !k.startsWith(`senkaiHeroes.save.v${VERSAO_SAVE}.`) && !k.startsWith(`senkaiHeroes.saveOnline.v${VERSAO_SAVE}.`)) localStorage.removeItem(k);
} catch {}
export const CHECKPOINTS = {
  vila: { nome: 'Vila de Robson', area: 'mundo', x: (VC.x + 2)*T + 16, y: (VC.y + 7)*T + 16 },
  dr:   { nome: 'Entrada da dimensão roxa', area: 'roxa', x: (ROXA.chegada.x + 2)*T + 16, y: ROXA.chegada.y*T + 16 },
  reino: { nome: 'Reino dos Cogumelos', area: 'reino', x: (REINO.chegada.x + 2)*T + 16, y: (REINO.chegada.y + 2)*T + 16 },
  museu: { nome: 'Museu Real (invasão)', area: 'museu', x: (MUSEU.entrada.x + 3)*T, y: MUSEU.entrada.y*T },
};
// o que é salvo da partida (fora isso: herói, posição pelo checkpoint, nível, atributos, ouro e itens)
export const FLAGS = ['senkai', 'dash', 'cura', 'tutorial', 'missaoLobo', 'chefeDerrotado', 'recompensaDada', 'temPata', 'encapuzadoSeguido',
               'temGrimorio', 'bauAberto', 'moribundoVisto', 'drConcluida', 'desabou', 'dashCortante', 'tecnica', 'armasDadas', 'missoesVila', 'abates', 'festival', 'grupoFormado', 'festivalRes', 'festivalPremio', 'festivalTerceiro', 'festRes', 'festPremio', 'festTerceiro', 'grupoSegue', 'livroLido', 'modoAliados', 'arcoCogumelo', 'missoesCogumelo', 'achadosCogumelo', 'fimTemporada1', 'lendariosDados', 'douradoPego', 'raivosoVencido', 'bauVila', 'codigoLab', 'bilhetesLab', 'portaLabAberta', 'peixesPescados', 'machadoPedra', 'robsonConhecido', 't2', 'vantagens', 'noitesCesta', 'eventosVistos', 'recordes', 'desafiosVencidos', 'anciaoVencido'];

// Normal online: 3 espaços de save só do online (o anfitrião escolhe um ao criar a sala; o lobby, em Opções, gerencia)
export const ESPACOS_ONLINE = 3;
const chaveOnline = n => `senkaiHeroes.saveOnline.v${VERSAO_SAVE}.${n}`;
export function lerSaveOnline(n){ try { return JSON.parse(localStorage.getItem(chaveOnline(n))); } catch { return null; } }
export function apagarSaveOnline(n){ try { localStorage.removeItem(chaveOnline(n)); } catch {} }
function gravarSaveOnline(n, d){ try { localStorage.setItem(chaveOnline(n), JSON.stringify(d)); return true; } catch { return false; } }
// resumo para as listas: "Gatovei, nível 4 — 3/12 14:20 (+2 no grupo)"
export function resumoSave(d){
  if (!d) return 'Vazio';
  const quando = d.quando ? new Date(d.quando).toLocaleString('pt-BR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const grupo = d.grupo ? Object.keys(d.grupo).length : 0;
  return `${(HEROIS_NOMES[d.heroi] || d.heroi)}, nível ${d.nivel || 1}${grupo ? ` (+${grupo} no grupo)` : ''}${quando ? ' — ' + quando : ''}`;
}
const HEROIS_NOMES = { xeno: 'Xeno', gatovei: 'Gatovei', kaiser: 'Kaiser', lucas: 'Lucas', yone: 'Yone' };
export function lerSave(heroi){ try { return JSON.parse(localStorage.getItem(chave(heroi))); } catch { return null; } }
// todos os saves: { xeno: {...}, lucas: {...} } (só os heróis que têm save)
export function lerSaves(){ const t = {}; for (const h of HEROIS_SAVE) { const s = lerSave(h); if (s) t[h] = s; } return t; }
export function apagarSave(heroi){ try { localStorage.removeItem(chave(heroi)); } catch {} }
export function gravarSaveLocal(d){ if (d && d.heroi) try { localStorage.setItem(chave(d.heroi), JSON.stringify(d)); } catch {} }

// Itens que nunca se perdem ao morrer: os presentes do Robson e os itens da história.
const NUNCA_PERDE = new Set(['espadaLendaria', 'superballReal', 'pedraTeleporte', 'ingressos', 'marretaYone', 'superball', 'brinquedo', 'adagasDuplas', 'adagaVenenosa', 'espadaEnferrujada', 'lancaFerro', 'duasEspadas', 'pata', 'grimorio', 'grimorioAceso', 'cogumeloDourado']);

export const sistemaSave = {
  // Punição por morrer: todas as moedas ficam num túmulo (dá para buscar) e, com uma chance que depende da dificuldade,
  // perde um item aleatório (menos os do Robson e os da história).
  // Vale para o save (é dele que o herói volta), por isso muda o save guardado. Devolve o texto do que foi perdido.
  // o save desta partida (no Normal online, o espaço escolhido pelo anfitrião)
  lerMeuSave(){ return this.slotOnline ? lerSaveOnline(this.slotOnline) : lerSave(this.heroiId); },
  gravarMeuSave(d){ if (this.slotOnline) gravarSaveOnline(this.slotOnline, d); else { gravarSaveLocal(d); enviarSaveNuvem(lerSaves()); } },

  punirMorte(){
    const s = this.lerMeuSave();
    if (!s || s.partida !== this.idPartida || this.modoDev) return '';
    const perdas = [], tumulo = this.enterrarMoedas(s);   // todas as moedas vão para um túmulo (src/sistemas/tumulo.js)
    // vários jogadores (o grupo todo caiu): cada pessoa deixa o próprio túmulo, guardado com o herói dela no save
    const outros = [];
    if (this.jogadores) for (const i of this.humanos()) if (i !== 0) this.comJogador(i, () => {
      const g = s.grupo && s.grupo[this.heroiId]; if (!g) return;
      const n = Math.max(0, this.ouro || 0); this.enterrarMoedas(g);
      if (n) outros.push(`${this.h.nome} deixou ${n} moeda${n > 1 ? 's' : ''} no túmulo dele.`);
    });
    if (Math.random() < dadosDificuldade().chanceItem) {
      const opcoes = [...s.itens.map((id, i) => ({ id, onde: 'itens', i })), ...(s.mochila || []).map((id, i) => ({ id, onde: 'mochila', i }))]
        .filter(o => o.id && !NUNCA_PERDE.has(o.id));
      if (opcoes.length) {
        const o = opcoes[Math.floor(Math.random()*opcoes.length)];
        if (o.onde === 'itens') s.itens[o.i] = null; else s.mochila.splice(o.i, 1);
        perdas.push(ITENS[o.id] ? ITENS[o.id].nome : o.id);
      }
    }
    this.gravarMeuSave(s);
    return [tumulo, ...outros, perdas.length ? 'Você perdeu: ' + perdas.join(' e ') + '.' : ''].filter(Boolean).join(' ');
  },

  // Salva o progresso. Com um checkpoint, ele passa a ser o ponto de volta.
  // Não salva no meio da luta contra o skinwalker nem depois do game over.
  salvar(checkpoint){
    if (this.onlineNormal && this.onlineNormal.convidado) return;   // Normal online: o save é do anfitrião
    if (this.jogadores && this.jogAtivo !== 0) { this.comJogador(0, () => this.salvar(checkpoint)); return; }   // o save é do Jogador 1
    if (checkpoint) this.checkpoint = checkpoint;
    if (!this.checkpoint || this.lutaSW || this.estado === 'fim' || this.modoDev || this.modoPvp) return;   // no modo desenvolvedor não salva
    const h = this.h, dados = {
      v: 1, quando: Date.now(), partida: this.idPartida, heroi: this.heroiId, checkpoint: this.checkpoint,
      nivel: this.nivel, xp: this.xp, pontos: this.pontos, biomas: this.biomas,
      atrib: { F: h.F, I: h.I, V: h.V, C: h.C }, skMax: h.sk, ouro: this.ouro, flechas: this.flechas || 0,
      itens: this.itens.map(it => it && it.id), mochila: this.mochila, tipoMochila: this.tipoMochila, armaduras: this.armaduras, vestido: this.vestido,
      flags: Object.fromEntries(FLAGS.map(k => [k, this[k]])), ferida: !!this.p.ferida,
      segredos: this.segredosAchados,   // segredos do mapa já achados (src/sistemas/segredos.js)
      tumulo: this.tumulo ? { x: this.tumulo.x, y: this.tumulo.y, moedas: this.tumulo.moedas } : null,   // moedas deixadas ao desmaiar
    };
    // 2 jogadores: o Jogador 2 fica guardado dentro do save, por herói (dá para trocar de herói na próxima vez)
    const antigo = this.lerMeuSave(), j2 = this.dadosSaveJ2 ? this.dadosSaveJ2() : null;
    dados.grupo = { ...((antigo && antigo.partida === this.idPartida && antigo.grupo) || (this.dadosSave && this.dadosSave.grupo) || {}) };
    if (j2) dados.grupo[j2.heroi] = j2.dados;
    if (this.onlineNormal) for (const g of this.dadosSaveGrupo()) dados.grupo[g.heroi] = g.dados;   // Normal online: cada convidado, por herói
    if (this.slotOnline) { if (!gravarSaveOnline(this.slotOnline, dados)) return; }   // Normal online: no espaço escolhido
    else {
      try { localStorage.setItem(chave(this.heroiId), JSON.stringify(dados)); } catch { return; }
      enviarSaveNuvem(lerSaves());   // com login, uma cópia de todos os saves vai para a nuvem
    }
    atualizarRanking();
    const t = $('salvo'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  },

  // Aplica um save numa partida recém-criada (o mundo já está montado).
  carregarSave(d){
    marcarAberturaVista(this.heroiId);   // quem já tem save já viu a abertura
    const h = this.h, p = this.p;
    this.idPartida = d.partida; this.checkpoint = d.checkpoint;
    Object.assign(h, d.atrib); h.sk = d.skMax;
    this.nivel = d.nivel; this.xp = d.xp; this.pontos = d.pontos; this.biomas = d.biomas;
    this.ouro = d.ouro; this.flechas = d.flechas || 0;
    this.mostrarTumulo(d.tumulo);
    this.segredosAchados = { ...(d.segredos || {}) };   // as moedas da última vez que desmaiou (src/sistemas/tumulo.js)
    for (const k of FLAGS) if (d.flags[k] !== undefined) this[k] = d.flags[k];
    if (d.flags.livroLido === undefined && d.flags.drConcluida) this.livroLido = true;   // saves antigos: o Senkai do livro já foi contado
    if (this.tutorial > 0) this.machadoPedra = this.robsonConhecido = true;   // (saves de antes do encontro na porta)
    else if (this.machadoPedra && !this.robsonConhecido) $('missao').textContent = 'Bata na porta da casa verde, na entrada da vila';
    if (this.modoAliados === 'parado') this.modoAliados = 'normal';   // a posição de espera não fica salva
    p.ferida = !!d.ferida;   // ferida grave só sara com a curandeira
    // Xeno: a adaga venenosa foi trocada pelas adagas duplas (a venenosa volta mais adiante no jogo)
    const troca = id => this.heroiId === 'xeno' && id === 'adagaVenenosa' ? 'adagasDuplas' : id;
    this.itens = d.itens.map(id => id && ITENS[troca(id)] ? ITENS[troca(id)] : null);   // (itens que saíram do jogo, como o frasco de água de Senkai, somem)
    this.mochila = (d.mochila || []).map(troca).filter(id => ITENS[id]); this.tipoMochila = d.tipoMochila || 'bolsa'; this.armaduras = d.armaduras || []; this.vestido = d.vestido || {};
    if (this.recompensaDada) { this.itens = this.itens.map(it => it && it.id === 'pata' ? null : it); this.mochila = this.mochila.filter(id => id !== 'pata'); this.temPata = false; }   // (saves com a pata que ficou para trás)
    this.ajustarMissoesVila(); this.abates = this.abates || {};
    this.vantagens = { ...(this.vantagens || {}) };
    this.recolocarBuscas();   // objetos perdidos das missões aceitas voltam para o mapa
    this.atualizarTextoVila();
    if (this.ouro > 0) $('linhaOuro').style.display = '';
    if (this.itens.some(Boolean)) $('itens').classList.add('on');
    this.desenharItens();
    // vida e Senkai cheios ao voltar do checkpoint
    p.vida = h.vida; p.sk = h.sk; p.invul = 2;   // 2 s de proteção ao reaparecer
    if (this.desabou) this.desabar(true);
    if (this.chefeDerrotado) { this.removerChefeDormindo(); this.fecharTunel(); }
    if (this.chefeDerrotado && !this.encapuzadoSeguido) this.surgirEncapuzado();
    if (this.chefeDerrotado) this.erguerPilar('lobo');
    if (this.drConcluida) { this.abrirPortaisFixos(false); this.erguerPilar('sw'); }
    this.ajustarLabDoSave();
    if (this.bauAberto) { this.bau.setFrame(1); this.interativos = this.interativos.filter(i => i.tipo !== 'bau'); }
    // texto da missão
    $('missao').textContent = this.temPata ? 'Leve a pata do lobisomem ao Robson'
      : this.missaoLobo === 'aceita' && !this.chefeDerrotado ? 'Missão: derrote o Lobo Gigante (clareira a leste)' : '';
    // posição: no checkpoint
    const cp = CHECKPOINTS[this.checkpoint] || CHECKPOINTS.vila;   // (checkpoint desconhecido: volta para a vila)
    this.area = cp.area; this.ajustarCamera();
    p.x = cp.x; p.y = cp.y; this.boneco.c.setPosition(p.x, p.y);
    this.ajustarReinoCogumelos(); this.textoMissaoCogumelo();   // Reino dos Cogumelos (src/sistemas/reinoCogumelos.js)
    if (this.arcoCogumelo > 0 && this.arcoCogumelo < 1) this.arcoCogumelo = 0;   // a viagem de carroça não fica pela metade
    if (this.checkpoint === 'museu') this.time.delayedCall(80, () => this.iniciarInvasao(true));   // morreu na invasão: ela recomeça
    this.cameras.main.centerOn(p.x, p.y);
    this.faixa(`Jogo carregado: ${cp.nome}`, 2500);
    if (this.drConcluida && !this.armasDadas && this.area === 'mundo') this.depoisDoSW();
    this.perderArmasMuseu();   // (saves de antes: a superball e a marreta ficaram no museu)   // saves de antes dos presentes do Robson
  },

  // Entrar perto da vila (depois do túnel) marca o checkpoint da vila.
  verificarCheckpoints(){
    if (this.area !== 'mundo' || !this.desabou) return;
    const p = this.p, dentro = Math.hypot(p.x/T - VC.x, p.y/T - VC.y) < 7;
    if (dentro && !this.naVila) { this.salvar('vila'); this.conquistar('vila'); }
    this.naVila = dentro;
  },
};
