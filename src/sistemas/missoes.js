import { $ } from '../util.js';

// Itens que o jogador pode carregar na barra (slots 1, 2 e 3).
export const ITENS = {
  // arma: vai na mão (barra de itens). machado: derruba árvores. alcance: multiplica a distância do golpe.
  // veneno: envenena o inimigo atingido. multDanoArma: multiplica o dano do golpe.
  machadinho: { id: 'machadinho', nome: 'Machadinho de ferro', icone: 'assets/itens/machadinho.png', arma: true, machado: true, bonusDano: 5 },
  adagaVenenosa:     { id: 'adagaVenenosa', nome: 'Adaga venenosa', icone: 'assets/itens/adagaVenenosa.png', arma: true, bonusDano: 3, veneno: { s: 6, dps: 5 } },
  espadaEnferrujada: { id: 'espadaEnferrujada', nome: 'Espada enferrujada', icone: 'assets/itens/espadaEnferrujada.png', arma: true, bonusDano: 6 },
  lancaFerro:        { id: 'lancaFerro', nome: 'Lança de ferro', icone: 'assets/itens/lancaFerro.png', arma: true, bonusDano: 4, alcance: 1.5 },
  duasEspadas:       { id: 'duasEspadas', nome: 'Duas espadas', icone: 'assets/itens/duasEspadas.png', arma: true, bonusDano: 2, multDanoArma: 2, mao: 'espadaKaiser', duas: true },
  pata:       { id: 'pata', nome: 'Pata do Lobo Gigante', icone: 'assets/itens/pata.png', prova: true },
  grimorio:      { id: 'grimorio', nome: 'Livro velho', icone: 'assets/itens/grimorio.png' },
  grimorioAceso: { id: 'grimorioAceso', nome: 'Grimório (brilhando)', icone: 'assets/itens/grimorioAceso.png' },
  // frasco de água de Senkai (presente do Erik): beber recupera todo o Senkai, até no estado crítico; enche na fonte da vila
  frasco:      { id: 'frasco', nome: 'Frasco de água de Senkai', icone: 'assets/itens/frasco.png', consumivel: true, senkai: true },
  frascoVazio: { id: 'frascoVazio', nome: 'Frasco vazio', icone: 'assets/itens/frascoVazio.png', consumivel: true, vazio: true },
  cookie:     { id: 'cookie', nome: 'Cookie', icone: 'assets/itens/cookie.png', consumivel: true, cura: 50 },
};

// Missão do Robson (derrotar o Lobo Gigante), ouro e barra de itens.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const sistemaMissoes = {
  iniciarMissoes(){
    this.ouro = 0; this.itens = [null, null, null]; this.slot = null;
    this.missaoLobo = 'nenhuma';           // 'nenhuma' → 'aceita' → 'concluida'
    this.chefeDerrotado = false; this.recompensaDada = false;
    $('linhaOuro').style.display = 'none'; $('itens').classList.remove('on'); $('missao').textContent = '';
    this.desenharItens();
  },

  // Decide o que o Robson fala, conforme o andamento da missão.
  falasRobson(npc){
    if (this.recompensaDada) return { falas: ['Graças a você a floresta está mais tranquila. Volte sempre, herói!'] };
    const entrega = { quem: this.h.nome, texto: '(Você entrega a pata do Lobo Gigante.)' };
    const premio = 'Tome essas moedas e meu machadinho de ferro. E leve um cookie, que a Lavradora assou hoje.';
    if (this.temPata) return {
      falas: this.missaoLobo === 'aceita'
        ? ['Você voltou! E então, e o lobisomem?', 'Palavra não basta, viu? Me mostre uma prova.', entrega, 'Por todos os... é a pata dele mesmo! Você conseguiu!', 'Promessa é promessa. ' + premio]
        : ['Que pata enorme é essa aí?!', entrega, 'É a pata do lobisomem da clareira! Você derrotou ele sem eu nem pedir?', 'Você merece uma recompensa. ' + premio],
      aoFim: () => this.darRecompensa(),
    };
    if (this.missaoLobo === 'nenhuma') return {
      falas: [...npc.falas,
        'Olha, tem um lobisomem enorme vivendo na clareira a leste da vila. Ele já atacou nossos lenhadores.',
        'Eu iria lá eu mesmo, mas não posso deixar a vila desprotegida. Derrote ele e me traga uma prova, que eu te pago bem. Combinado?'],
      aoFim: () => this.aceitarMissao(),
    };
    return { falas: ['O lobisomem fica na clareira a leste. Cuidado: quando ele acorda, não tem como fugir da luta.', 'E não volte sem uma prova, hein!'] };
  },

  aceitarMissao(){
    this.missaoLobo = 'aceita';
    $('missao').textContent = 'Missão: derrote o Lobo Gigante (clareira a leste)';
    this.faixa('Nova missão: derrote o Lobo Gigante', 3500);
  },

  aoDerrotarChefe(){
    this.chefeDerrotado = true;
    // (o texto da missão é atualizado no fim da cutscene da pata)
  },

  darRecompensa(){
    this.recompensaDada = true; this.missaoLobo = 'concluida'; $('missao').textContent = '';
    this.ouro += 5;
    const i = this.itens.findIndex(it => it && it.id === 'pata');   // a pata fica com o Robson
    if (i >= 0) { this.itens[i] = null; if (this.slot === i) this.slot = null; } this.temPata = false;
    this.adicionarItem('machadinho'); this.adicionarItem('cookie');
    $('linhaOuro').style.display = ''; $('itens').classList.add('on');
    this.salvar();
    this.faixa('Você recebeu 5 moedas de ouro, um Machadinho de ferro e um Cookie! (1 e 2 selecionam; com o cookie na mão, clique para comer)', 5000);
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
  },

  adicionarItem(id){
    const i = this.itens.indexOf(null); if (i < 0) return false;
    this.itens[i] = ITENS[id]; $('itens').classList.add('on'); this.desenharItens(); return true;   // a barra aparece com o primeiro item
  },

  tirarItem(id){
    const i = this.itens.findIndex(it => it && it.id === id); if (i < 0) return;
    this.itens[i] = null; if (this.slot === i) this.slot = null; this.desenharItens();
  },

  // Aperta 1, 2 ou 3 (ou clica no slot): equipa; apertar de novo guarda o item.
  // Itens consumíveis (como o cookie) também são selecionados; com eles na mão, o botão de ataque usa o item.
  selecionarSlot(i){
    if (this.estado !== 'jogando' || !this.itens.some(Boolean)) return;
    const it = this.itens[i], p = this.p;
    if (it && it.arma && this.slot !== i && (p.energizado || p.carga > 0)) { this.texto(p.x, p.y - 56, 'Suas mãos estão com Senkai', '#9fb8bf'); return; }
    this.slot = this.slot === i ? null : i;
    const item = this.itemEquipado();
    if (item) this.texto(this.p.x, this.p.y - 56, item.consumivel ? `${item.nome} (clique ou J para usar)` : item.nome, '#ffe9a8');
    this.desenharItens();
  },

  usarItem(i){
    const it = this.itens[i], p = this.p;
    if (it.vazio) { this.texto(p.x, p.y - 56, 'O frasco está vazio. Encha na fonte da vila.', '#9fb8bf'); return false; }
    if (it.senkai) {   // água de Senkai: o Senkai volta inteiro, mesmo no estado crítico; o frasco fica vazio
      if (!p.reservaAtiva && p.sk >= this.h.sk - 1e-6) { this.texto(p.x, p.y - 56, 'Senkai cheio', '#9fb8bf'); return false; }
      p.reservaAtiva = false; p.reserva = 0; p.tCritSk = 0; p.sk = this.h.sk;
      this.texto(p.x, p.y - 60, 'Senkai totalmente recuperado!', '#8ff0ff');
      this.particulas.setParticleTint(0x50dcff); this.particulas.explode(24, p.x, p.y - 20); this.piscarTela('#50dcff');
      this.itens[i] = ITENS.frascoVazio; this.desenharItens(); return true;
    }
    if (it.cura) {
      if (p.vida >= this.h.vida) { this.texto(p.x, p.y - 56, 'Vida cheia', '#9fb8bf'); return false; }
      const ganho = Math.min(it.cura, this.h.vida - p.vida); p.vida += ganho;
      this.texto(p.x, p.y - 60, `${it.nome}: +${Math.round(ganho)} de vida`, '#8dff9a');
      this.particulas.setParticleTint(0xd9a25c); this.particulas.explode(10, p.x, p.y - 20);
    }
    this.itens[i] = null; if (this.slot === i) this.slot = null;
    this.desenharItens(); return true;
  },

  itemEquipado(){ return this.slot === null ? null : this.itens[this.slot]; },

  desenharItens(){
    document.querySelectorAll('#itens .slot').forEach((el, i) => {
      const it = this.itens[i];
      el.classList.toggle('sel', this.slot === i && !!it);
      el.querySelector('img').src = it ? it.icone : '';
      el.querySelector('img').style.visibility = it ? 'visible' : 'hidden';
      el.title = it ? it.nome : 'Vazio';
    });
    $('tOuro').textContent = this.ouro;
  },
};
