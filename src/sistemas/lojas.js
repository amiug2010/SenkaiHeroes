import { $ } from '../util.js';
import { ITENS } from './missoes.js';
import { ARMADURAS, MOCHILAS } from './equipamentos.js';
import { som } from '../audio/efeitos.js';

// Lojas da vila. Cada vendedor tem um tema: o Armeiro (armas), a Armadureira (armaduras), o Mascate (mochilas e utilidades)
// e a Lavradora (comidas). Armas e armaduras são caras de propósito. O Carisma dá desconto (3% por ponto).
// Todos compram os itens que têm preço, por 40% do valor. Presentes do Robson e itens da história não são vendidos.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const LOJAS = {
  vendedor:    { titulo: 'Armas do Armeiro', ola: 'Lâmina boa não sai barato, mas salva a vida. Dá uma olhada.',
                 itens: [['espadaAco', 120], ['machadoGuerra', 110], ['lancaAco', 130], ['arco', 90], ['flechas', 10]] },
  armadureira: { titulo: 'Armaduras da Armadureira', ola: 'Tudo batido aqui mesmo, na minha bigorna. Proteção de verdade.',
                 itens: [['elmoCouro', 70], ['gibaoCouro', 90], ['luvasCouro', 60], ['botasCouro', 50], ['elmoFerro', 140], ['cotaMalha', 180], ['manoplasFerro', 150]] },
  mascate:     { titulo: 'Bugigangas do Mascate', ola: 'Andei por muitas terras! Mochila, remédio, tônico... tenho de tudo um pouco.',
                 itens: [['mochilaCouro', 45], ['mochilaViagem', 100], ['bandagem', 4], ['tonico', 12]] },
  lavradora:   { titulo: 'Quitanda da Lavradora', ola: 'Comida fresquinha, feita hoje! Saco vazio não para em pé.',
                 itens: [['pao', 2], ['cookie', 4], ['torta', 7]] },
};
// preço base de cada item (para vender)
const PRECO = {};
for (const l of Object.values(LOJAS)) for (const [id, p] of l.itens) PRECO[id] = p;
PRECO.machadinho = 8; PRECO.machadoPedra = 3;
// peixes e comidas (vendem por 40% disto; preços cortados pela metade em 03/12/2026)
PRECO.arco = 90;
Object.assign(PRECO, { peixe: 7.5, peixeGrande: 15, peixeDourado: 50, peixeAssado: 12.5, sanduichePeixe: 17.5, ensopado: 25, douradoAssado: 60 });
// não se vendem: presentes do Robson e itens da história
const NAO_VENDE = new Set(['flechas', 'espadaLendaria', 'superballReal', 'pedraTeleporte', 'ingressos', 'marretaYone', 'superball', 'adagasDuplas', 'adagaVenenosa', 'espadaEnferrujada', 'lancaFerro', 'duasEspadas', 'pata', 'grimorio', 'grimorioAceso', 'brinquedo']);

const dados = id => ITENS[id] || ARMADURAS[id] || MOCHILAS[id];

export const sistemaLojas = {
  descontoCarisma(){ return Math.min(.3, .03*(this.h.C || 0)) + (this.temVantagem('fregues') ? .1 : 0); },   // Freguês da casa (Mascate): mais 10%
  precoCompra(base){ return Math.max(1, Math.ceil(base*(1 - this.descontoCarisma()))); },
  precoVenda(id){ return PRECO[id] && !NAO_VENDE.has(id) ? Math.max(1, Math.floor(PRECO[id]*.4)) : 0; },

  abrirLoja(npc){
    const L = LOJAS[npc.id]; if (!L) return;
    if (this.jogadorRemoto && this.jogadorRemoto()) { this.avisarConvidado('loja', { npc: npc.id }); return; }   // Normal online: a loja abre na tela do convidado
    this.lojaAberta = { npc, L, aba: 'comprar' }; this.inicioMenu = performance.now();
    if (!this.onlineNormal) this.scene.pause(); $('loja').classList.add('on'); som('menu');   // (no Normal online o jogo não para para os outros)
    this.desenharLoja();
  },

  fecharLoja(){
    if (!this.lojaAberta) return;
    this.lojaAberta = null; $('loja').classList.remove('on');
    const pausa = (performance.now() - this.inicioMenu)/1000;
    if (!this.onlineNormal) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; }
    this.input.keyboard.resetKeys(); this.scene.resume(); this.salvar();
  },

  // Já tem? (armaduras e mochilas só se compram uma vez)
  jaTem(id){
    if (ARMADURAS[id]) return this.armaduras.includes(id);
    if (MOCHILAS[id]) return MOCHILAS[id].cap <= this.capMochila();
    return false;
  },

  comprar(id, base){
    const preco = this.precoCompra(base);
    if (this.jaTem(id)) return 'Você já tem.';
    if (this.ouro < preco) return `Faltam ${preco - this.ouro} moeda${preco - this.ouro > 1 ? 's' : ''}.`;
    if (ITENS[id] && ITENS[id].pacoteFlechas) this.flechas = (this.flechas || 0) + ITENS[id].pacoteFlechas;   // flechas: vão para o contador do arco
    else if (ITENS[id]) { if (this.receberItem(id) === 'cheia') return 'A barra e a mochila estão cheias.'; }
    else if (ARMADURAS[id]) { this.ganharArmadura(id); this.conquistar('armadura'); }
    else if (MOCHILAS[id]) { this.tipoMochila = id; this.conquistar('mochila'); }
    this.ouro -= preco; this.desenharItens(); this.conquistar('compra'); som('compra');
    return '';
  },

  vender(lugar, i){
    const id = lugar === 'barra' ? this.itens[i] && this.itens[i].id : this.mochila[i], valor = this.precoVenda(id);
    if (!valor) return;
    if (lugar === 'barra') { this.itens[i] = null; if (this.slot === i) this.slot = null; } else this.mochila.splice(i, 1);
    this.ouro += valor; $('linhaOuro').style.display = ''; this.desenharItens(); som('moeda');
  },

  // ---------- baú da vila (ao lado da fogueira): guarda itens que não estão sendo usados ----------
  // Usa a mesma janela da loja, com as abas "Pegar" e "Guardar". O que fica no baú vai no save (flag bauVila).
  abrirBauVila(){
    if (this.jogadorRemoto && this.jogadorRemoto()) { this.avisarConvidado('bau', { B: this.bauVila || [] }); return; }   // Normal online: o baú abre na tela do convidado
    this.bauVila = this.bauVila || [];
    this.lojaAberta = { bau: true, aba: 'comprar' }; this.inicioMenu = performance.now();
    if (!this.onlineNormal) this.scene.pause(); $('loja').classList.add('on'); som('bau');
    this.desenharLoja();
  },

  desenharBauVila(msg = ''){
    const aba = this.lojaAberta.aba, B = this.bauVila;
    $('lojaTitulo').textContent = 'Baú da vila';
    $('lojaOla').textContent = 'Guarde aqui o que você não está usando. O baú não tem fundo... mas também não tem fechadura.';
    $('lojaOuro').innerHTML = `${B.length} ite${B.length === 1 ? 'm' : 'ns'} guardado${B.length === 1 ? '' : 's'}`;
    const abas = document.querySelectorAll('#lojaAbas button'); abas[0].textContent = 'Pegar'; abas[1].textContent = 'Guardar';
    abas.forEach(b => b.classList.toggle('sel', b.dataset.aba === aba));
    let html;
    if (aba === 'comprar') {
      html = B.length ? B.map((id, i) => { const it = ITENS[id]; return it ? `<button class="equipItem" data-pegar="${i}"><img src="${it.icone}" alt=""><span>${it.nome}<small>${it.desc || it.efeito || ''}</small></span><i>Pegar</i></button>` : ''; }).join('')
        : '<span class="vazio">O baú está vazio.</span>';
    } else {
      const lista = [...this.itens.map((it, i) => it && { id: it.id, lugar: 'barra', i }), ...this.mochila.map((id, i) => ({ id, lugar: 'mochila', i }))].filter(Boolean);
      html = lista.length ? lista.map(o => { const it = ITENS[o.id]; return `<button class="equipItem" data-guardar="${o.lugar}" data-i="${o.i}"><img src="${it.icone}" alt=""><span>${it.nome}<small>${o.lugar === 'barra' ? 'Na barra' : 'Na mochila'}</small></span><i>Guardar</i></button>`; }).join('')
        : '<span class="vazio">Você não tem itens para guardar.</span>';
    }
    $('lojaLista').innerHTML = html; $('lojaMsg').textContent = msg;
    document.querySelectorAll('#lojaLista [data-pegar]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.pegar; this.pegarDoBau(i, B[i]); }));
    document.querySelectorAll('#lojaLista [data-guardar]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.i, lugar = b.dataset.guardar;
      this.guardarNoBau(lugar, i, lugar === 'barra' ? this.itens[i] && this.itens[i].id : this.mochila[i]);
    }));
  },

  // (no Normal online, o convidado faz isto na tela dele e o anfitrião repete no herói dele)
  pegarDoBau(i, id){
    const B = this.bauVila = this.bauVila || [];
    if (B[i] !== id) i = B.indexOf(id);
    if (!id || i < 0) return;
    const onde = this.receberItem(id);
    if (onde === 'cheia') { this.desenharLoja('Sua barra e a mochila estão cheias.'); return; }
    B.splice(i, 1); this.desenharItens(); if (!this._opRemota) som('menu'); this.desenharLoja(`Pegou: ${ITENS[id].nome}.`);
  },
  guardarNoBau(lugar, i, id){
    const atual = lugar === 'barra' ? this.itens[i] && this.itens[i].id : this.mochila[i];
    if (!atual || atual !== id) return;
    if (lugar === 'barra') { this.itens[i] = null; if (this.slot === i) this.slot = null; } else this.mochila.splice(i, 1);
    (this.bauVila = this.bauVila || []).push(id); this.desenharItens(); if (!this._opRemota) som('menu'); this.desenharLoja(`Guardou: ${ITENS[id].nome}.`);
  },

  desenharLoja(msg = ''){
    if (this._opRemota || !this.lojaAberta) return;
    if (this.lojaAberta.bau) { this.desenharBauVila(msg); return; }
    { const abas = document.querySelectorAll('#lojaAbas button'); abas[0].textContent = 'Comprar'; abas[1].textContent = 'Vender'; }
    const { npc, L, aba } = this.lojaAberta, desc = Math.round(this.descontoCarisma()*100);
    $('lojaTitulo').textContent = L.titulo;
    $('lojaOla').textContent = `${npc.nome}: “${L.ola}”`;
    $('lojaOuro').innerHTML = `<b>${this.ouro}</b> moedas` + (desc ? ` · <span title="Carisma">desconto de ${desc}%</span>` : '');
    document.querySelectorAll('#lojaAbas button').forEach(b => b.classList.toggle('sel', b.dataset.aba === aba));
    let html = '';
    if (aba === 'comprar') {
      html = L.itens.map(([id, base]) => {
        const it = dados(id), preco = this.precoCompra(base), tem = this.jaTem(id);
        const info = it.desc || it.efeito || (it.cap ? `Leva ${it.cap} itens na mochila` : '');
        return `<button class="equipItem ${tem ? 'vestido' : ''}" data-comprar="${id}" data-base="${base}" ${tem ? 'disabled' : ''}>
          <img src="${it.icone}" alt=""><span>${it.nome}<small>${info}</small></span><i class="${!tem && this.ouro < preco ? 'caro' : ''}">${tem ? 'Já tem' : (preco < base ? `<s class="precoAntigo">${base}</s> ` : '') + preco + ' 🪙'}</i></button>`;   // com desconto: o preço original riscado, em vermelho, do lado
      }).join('');
    } else {
      const lista = [...this.itens.map((it, i) => it && { id: it.id, lugar: 'barra', i }), ...this.mochila.map((id, i) => ({ id, lugar: 'mochila', i }))].filter(Boolean);
      html = lista.length ? lista.map(o => {
        const it = ITENS[o.id], v = this.precoVenda(o.id);
        return `<button class="equipItem" data-vender="${o.lugar}" data-i="${o.i}" ${v ? '' : 'disabled'}><img src="${it.icone}" alt=""><span>${it.nome}<small>${o.lugar === 'barra' ? 'Na barra' : 'Na mochila'}</small></span><i>${v ? '+' + v + ' 🪙' : 'Não vende'}</i></button>`;
      }).join('') : '<span class="vazio">Você não tem itens para vender.</span>';
    }
    $('lojaLista').innerHTML = html;
    $('lojaMsg').textContent = msg;
    document.querySelectorAll('#lojaLista [data-comprar]').forEach(b => b.addEventListener('click', () => {
      const erro = this.comprar(b.dataset.comprar, +b.dataset.base);
      this.desenharLoja(erro || `Comprado: ${dados(b.dataset.comprar).nome}!` + (ARMADURAS[b.dataset.comprar] ? ' Vista pela mochila (tecla R).' : ''));
    }));
    document.querySelectorAll('#lojaLista [data-vender]').forEach(b => b.addEventListener('click', () => { this.vender(b.dataset.vender, +b.dataset.i); this.desenharLoja('Vendido!'); }));
  },
};
