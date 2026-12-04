import { $ } from '../util.js';
import { som } from '../audio/efeitos.js';

// Itens que o jogador pode carregar na barra (slots 1, 2 e 3).
export const ITENS = {
  // arma: vai na mão (barra de itens). machado: derruba árvores. alcance: multiplica a distância do golpe.
  // veneno: envenena o inimigo atingido. multDanoArma: multiplica o dano do golpe.
  machadoPedra: { id: 'machadoPedra', nome: 'Machado de pedra', icone: 'assets/itens/machadoPedra.png', arma: true, machado: true, bonusDano: 2, desc: '+2 de dano. Derruba árvores' },   // presente de um morador, na chegada à vila
  machadinho: { id: 'machadinho', nome: 'Machadinho de ferro', icone: 'assets/itens/machadinho.png', arma: true, machado: true, bonusDano: 5 },
  // adagas duplas (arma do Xeno): (dano + 3) x 2 e golpes 1,2x mais rápidos. velAtaque: multiplica a velocidade dos golpes.
  adagasDuplas:      { id: 'adagasDuplas', nome: 'Adagas duplas', icone: 'assets/itens/adagasDuplas.png', arma: true, bonusDano: 3, multDanoArma: 2, velAtaque: 1.2, mao: 'adagaXeno', duas: true },
  // (adaga venenosa: fica guardada para mais adiante no jogo)
  adagaVenenosa:     { id: 'adagaVenenosa', nome: 'Adaga venenosa', icone: 'assets/itens/adagaVenenosa.png', arma: true, bonusDano: 3, veneno: { s: 6, dps: 5 } },
  espadaEnferrujada: { id: 'espadaEnferrujada', nome: 'Espada enferrujada', icone: 'assets/itens/espadaEnferrujada.png', arma: true, bonusDano: 6 },
  lancaFerro:        { id: 'lancaFerro', nome: 'Lança de ferro', icone: 'assets/itens/lancaFerro.png', arma: true, bonusDano: 4, alcance: 1.5 },
  duasEspadas:       { id: 'duasEspadas', nome: 'Duas espadas', icone: 'assets/itens/duasEspadas.png', arma: true, bonusDano: 2, multDanoArma: 2, mao: 'espadaKaiser', duas: true },
  pata:       { id: 'pata', nome: 'Pata do Lobo Gigante', icone: 'assets/itens/pata.png', prova: true },
  grimorio:      { id: 'grimorio', nome: 'Livro velho', icone: 'assets/itens/grimorio.png' },
  grimorioAceso: { id: 'grimorioAceso', nome: 'Grimório (brilhando)', icone: 'assets/itens/grimorioAceso.png' },
  // frasco de água de Senkai (presente do Robson): beber recupera todo o Senkai, até no estado crítico; enche na fonte da vila
  frasco:      { id: 'frasco', nome: 'Frasco de água de Senkai', icone: 'assets/itens/frasco.png', consumivel: true, senkai: true },
  frascoVazio: { id: 'frascoVazio', nome: 'Frasco vazio', icone: 'assets/itens/frascoVazio.png', consumivel: true, vazio: true },
  cookie:     { id: 'cookie', nome: 'Cookie', icone: 'assets/itens/cookie.png', consumivel: true, cura: 50 },
  // lojas da vila (src/sistemas/lojas.js). preco: moedas, antes do desconto de Carisma
  espadaAco:     { id: 'espadaAco', nome: 'Espada de aço', icone: 'assets/itens/espadaAco.png', arma: true, bonusDano: 10, desc: '+10 de dano' },
  machadoGuerra: { id: 'machadoGuerra', nome: 'Machado de guerra', icone: 'assets/itens/machadoGuerra.png', arma: true, machado: true, bonusDano: 9, desc: '+9 de dano, derruba árvores' },
  lancaAco:      { id: 'lancaAco', nome: 'Lança de aço', icone: 'assets/itens/lancaAco.png', arma: true, bonusDano: 7, alcance: 1.6, desc: '+7 de dano, alcance 60% maior' },
  // pescaria (lago ao sul da vila) e comidas feitas na fogueira (src/sistemas/minigames.js: pescar / cozinhar)
  peixe:          { id: 'peixe', nome: 'Peixe', icone: 'assets/itens/peixe.png', consumivel: true, cura: 10, desc: 'Cru... recupera 10 de vida. Melhor assar na fogueira' },
  peixeGrande:    { id: 'peixeGrande', nome: 'Peixe grande', icone: 'assets/itens/peixeGrande.png', consumivel: true, cura: 18, desc: 'Cru, recupera 18 de vida. Na fogueira vira ensopado' },
  peixeDourado:   { id: 'peixeDourado', nome: 'Peixe dourado', icone: 'assets/itens/peixeDourado.png', consumivel: true, cura: 30, desc: 'Raríssimo! Vale muito na loja, ou vira um prato especial na fogueira' },
  peixeAssado:    { id: 'peixeAssado', nome: 'Peixe assado', icone: 'assets/itens/peixeAssado.png', consumivel: true, cura: 40, desc: 'Recupera 40 de vida' },
  sanduichePeixe: { id: 'sanduichePeixe', nome: 'Sanduíche de peixe', icone: 'assets/itens/sanduichePeixe.png', consumivel: true, cura: 65, desc: 'Recupera 65 de vida' },
  ensopado:       { id: 'ensopado', nome: 'Ensopado de peixe', icone: 'assets/itens/ensopado.png', consumivel: true, cura: 75, antidoto: true, desc: 'Recupera 75 de vida e tira o veneno' },
  douradoAssado:  { id: 'douradoAssado', nome: 'Peixe dourado assado', icone: 'assets/itens/douradoAssado.png', consumivel: true, cura: 999, desc: 'Recupera a vida toda' },
  pao:      { id: 'pao', nome: 'Pão caseiro', icone: 'assets/itens/pao.png', consumivel: true, cura: 25, desc: 'Recupera 25 de vida' },
  torta:    { id: 'torta', nome: 'Torta de frutas', icone: 'assets/itens/torta.png', consumivel: true, cura: 90, desc: 'Recupera 90 de vida' },
  bandagem: { id: 'bandagem', nome: 'Bandagem', icone: 'assets/itens/bandagem.png', consumivel: true, cura: 35, antidoto: true, desc: 'Recupera 35 de vida e tira o veneno' },
  tonico:   { id: 'tonico', nome: 'Tônico de Senkai', icone: 'assets/itens/tonico.png', consumivel: true, meioSenkai: true, desc: 'Recupera metade do Senkai (não tira do crítico)' },
  flechas: { id: 'flechas', nome: 'Flechas (30)', icone: 'assets/itens/flechas.png', pacoteFlechas: 30, desc: 'Pacote com 30 flechas para o arco' },   // (só na loja: vira o contador de flechas)
  arco: { id: 'arco', nome: 'Arco', icone: 'assets/itens/arco.png', arma: true, arcoFlecha: true, bonusDano: 3, desc: '+3 de dano. Atira flechas de longe (compre flechas no Armeiro)' },
  superball: { id: 'superball', nome: 'Superball', icone: 'assets/itens/superball.png', arma: true, bola: true, bonusDano: 4, desc: 'Lance ao atacar: volta como bumerangue e derruba árvores' },
  // prêmios do festival da vila (src/sistemas/festival.js)
  pedraTeleporte: { id: 'pedraTeleporte', nome: 'Pedra de teleporte', icone: 'assets/itens/pedraTeleporte.png', prova: true, desc: 'Guardada para uma situação especial' },
  ingressos:  { id: 'ingressos', nome: '2 ingressos do museu', icone: 'assets/itens/ingressos.png', prova: true, desc: 'Exposição no museu do Reino Toad' },
  marretaYone: { id: 'marretaYone', nome: 'Marreta', icone: 'assets/itens/marretaYone.png', arma: true, machado: true, bonusDano: 10, alcance: 1.5, desc: '+10 de dano, alcança 50% mais longe e derruba árvores' },
  brinquedo: { id: 'brinquedo', nome: 'Pião de madeira', icone: 'assets/itens/brinquedo.png', prova: true },
  // Reino Toad: armas lendárias do museu e objetos perdidos da missão do Carteiro
  espadaLendaria: { id: 'espadaLendaria', nome: 'Espada Enferrujada Lendária', icone: 'assets/itens/espadaLendaria.png', arma: true, bonusDano: 8, desc: '+8 de dano. Só o verdadeiro dono consegue levantar' },
  superballReal: { id: 'superballReal', nome: 'Superball Real', icone: 'assets/itens/superballReal.png', arma: true, bola: true, bonusDano: 6, desc: '+6 de dano. Volta como bumerangue e derruba árvores' },
  oculosVovo: { id: 'oculosVovo', nome: 'Óculos do vovô', icone: 'assets/itens/oculosVovo.png', prova: true },
  regadorDourado: { id: 'regadorDourado', nome: 'Regador dourado', icone: 'assets/itens/regadorDourado.png', prova: true },
  cogumeloDourado: { id: 'cogumeloDourado', nome: 'Cogumelo dourado', icone: 'assets/itens/cogumeloDourado.png', prova: true },
  flautaToad: { id: 'flautaToad', nome: 'Flauta Toad', icone: 'assets/itens/flautaToad.png', prova: true },
};
ITENS.cookie.desc = 'Recupera 50 de vida'; ITENS.frascoVazio.desc = 'Encha na fonte da vila: recupera todo o Senkai';
Object.assign(ITENS.machadinho, { desc: '+5 de dano. Derruba árvores com qualquer golpe' });
Object.assign(ITENS.adagasDuplas, { desc: '+3 de dano e dano em dobro. Golpes 20% mais rápidos' });
Object.assign(ITENS.adagaVenenosa, { desc: '+3 de dano. Envenena: 5 de dano por segundo durante 6 s' });
Object.assign(ITENS.espadaEnferrujada, { desc: '+6 de dano. Enferrujada, mas ainda corta muito bem' });
Object.assign(ITENS.lancaFerro, { desc: '+4 de dano. Alcança 50% mais longe' });
Object.assign(ITENS.duasEspadas, { desc: 'Uma em cada mão: o dobro de dano (+2)' });
Object.assign(ITENS.pata, { desc: 'Prova de que o Lobo Gigante foi derrotado' });
Object.assign(ITENS.grimorio, { desc: 'Um livro muito antigo, achado no laboratório. Segure e ataque para ler', consumivel: true, livro: true });
Object.assign(ITENS.grimorioAceso, { desc: 'O livro brilha com uma energia estranha. Segure e ataque para usar', consumivel: true, livro: true });
Object.assign(ITENS.frasco, { desc: 'Beba para recuperar todo o Senkai, até no estado crítico' });
Object.assign(ITENS.cogumeloDourado, { desc: 'Um cogumelo raríssimo, que brilha como ouro. Alguém no reino deve reconhecer isso...' });
Object.assign(ITENS.brinquedo, { desc: 'O pião que a Criança perdeu' });
// texto da dica de um item (inventário e barra)
export function dicaItem(it){
  if (!it) return '';
  const tipo = it.arma ? 'Arma' : it.consumivel ? 'Consumível' : it.prova ? 'Item especial' : it.parte ? 'Armadura' : '';
  return `<b>${it.nome}</b>${tipo ? `<small>${tipo}</small>` : ''}<span>${it.desc || it.efeito || ''}</span>`;
}

// Missão do Robson (derrotar o Lobo Gigante), ouro e barra de itens.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.
export const sistemaMissoes = {
  iniciarMissoes(){
    this.ouro = 0; this.flechas = 0; this.itens = [null, null, null]; this.slot = null;
    this.missaoLobo = 'nenhuma';           // 'nenhuma' → 'aceita' → 'concluida'
    this.chefeDerrotado = false; this.recompensaDada = false;
    $('linhaOuro').style.display = 'none'; $('itens').classList.remove('on'); $('missao').textContent = '';
    this.desenharItens();
  },

  // Decide o que o Robson fala, conforme o andamento da missão.
  falasRobson(npc){
    if (this.recompensaDada) {
      if (this.armasDadas && !this.grupoFormado) return { falas: ['Já falou com os viajantes que chegaram? Ninguém sabe de onde vieram. Eles estão perto da estalagem.'] };
      if (this.festival === 'preparando') return { falas: ['O festival começa amanhã! Descanse na fogueira e aproveite.'] };
      if (this.festival === 'ativo' || this.festival === 'fim') return { falas: [this.festivalRes ? 'Mandou bem no festival! A vila inteira está falando de você.' : 'Aproveite o festival! Cada um tem a sua atração: vá lá tentar a sua.'] };
      return { falas: ['Graças a você a floresta está mais tranquila. Volte sempre, herói!'] };
    }
    const entrega = { quem: this.h.nome, texto: '(Você entrega a pata do Lobo Gigante.)' };
    const premio = this.jogadores && this.humanos().length > 1 ? 'Tomem essas moedas. E um cookie pra cada um, que a Lavradora assou hoje.' : 'Tome essas moedas. E leve um cookie, que a Lavradora assou hoje.';
    const temGatovei = (this.jogadores ? this.humanos().map(i => this.dadosJogador(i).heroiId) : [this.heroiId]).includes('gatovei');
    const arco = temGatovei ? ['E pro Gatovei, esse arco velho meu. Tenho a impressão de que você leva jeito pra isso. Mas flecha você compra no Armeiro, hein!'] : [];
    const tecnica = this.tecnica ? [] : ['E agora que você provou do que é capaz, eu posso te ensinar a sua técnica especial. Fale comigo quando quiser treinar.'];
    if (this.temPata) return {
      falas: this.missaoLobo === 'aceita'
        ? ['Você voltou! E então, e o lobisomem?', 'Palavra não basta, viu? Me mostre uma prova.', entrega, 'Por todos os... é a pata dele mesmo! Você conseguiu!', 'Promessa é promessa. ' + premio, ...arco, ...tecnica]
        : ['Que pata enorme é essa aí?!', entrega, 'É a pata do lobisomem da clareira! Você derrotou ele sem eu nem pedir?', 'Você merece uma recompensa. ' + premio, ...arco, ...tecnica],
      aoFim: () => this.darRecompensa(),
    };
    if (this.missaoLobo === 'nenhuma' && !this.vilaConcluida()) {   // o lobisomem é a última missão do capítulo
      const feitas = this.missoesVilaFeitas();
      return { falas: [
        feitas ? `Você já ajudou ${feitas} de 3 moradores. Continue assim!` : 'Você parece forte. A vila anda precisando de uma mão, sabia?',
        'O Pescador, a Lavradora e a Criança estão com problemas. Ajude os três primeiro.',
        'Depois a gente conversa sobre um assunto mais perigoso... lá da clareira a leste. Não chegue perto de lá ainda: as pedras bloqueiam o caminho.'] };
    }
    if (this.missaoLobo === 'nenhuma') return {
      falas: [
        'Olha, tem um lobisomem enorme vivendo na clareira a leste da vila. Ele já atacou nossos lenhadores.',
        'Eu iria lá eu mesmo, mas não posso deixar a vila desprotegida. Derrote ele e me traga uma prova, que eu te pago bem. Combinado?',
        'Vou mandar baixar as pedras da clareira. Quando ele acordar, não tem volta.'],
      aoFim: () => this.aceitarMissao(),
    };
    return { falas: ['O lobisomem fica na clareira a leste. Cuidado: quando ele acorda, não tem como fugir da luta.', 'E não volte sem uma prova, hein!'] };
  },

  aceitarMissao(){
    this.missaoLobo = 'aceita'; this.atualizarTrancaArena();
    this.time.delayedCall(600, () => this.faixa('As pedras da clareira a leste baixaram. O Lobo Gigante espera por você.', 4000));
    $('missao').textContent = 'Missão: derrote o Lobo Gigante (clareira a leste)';
    this.faixa('Nova missão: derrote o Lobo Gigante', 3500);
  },

  aoDerrotarChefe(){
    this.chefeDerrotado = true;
    // (o texto da missão é atualizado no fim da cutscene da pata)
  },

  darRecompensa(){
    this.recompensaDada = true; this.missaoLobo = 'concluida'; $('missao').textContent = '';
    this.ganharOuro(15); this.conquistar('capitulo1'); this.registrarFimCapitulo();
    // um cookie para CADA herói do grupo (as moedas já vão para todos em ganharOuro)
    const grupo = this.jogadores ? this.humanos() : null;
    // a pata fica com o Robson: sai da barra e da mochila de todo mundo (no grupo, ela pode estar com outro herói)
    const entregarPata = () => { while (this.temItem('pata')) this.tirarItem('pata'); this.temPata = false; };
    entregarPata();
    if (this.jogadores) for (let k = 0; k < this.jogadores.length; k++) this.comJogador(k, entregarPata);
    // e um arco (sem flechas) para o Gatovei: a técnica dele (arremesso preciso) também vale para as flechas
    const arcoGatovei = () => { if (this.heroiId === 'gatovei' && !this.temItem('arco')) { this.receberItem('arco', true); this.faixa('O Gatovei ganhou um Arco! As flechas se compram no Armeiro.', 4500); } };
    if (grupo) for (const k of grupo) this.comJogador(k, () => { this.receberItem('cookie', true); arcoGatovei(); this.desenharItens(); });
    else { this.receberItem('cookie', true); arcoGatovei(); }
    if (this.desenharItensJ2) this.desenharItensJ2();
    $('linhaOuro').style.display = ''; $('itens').classList.add('on');
    this.salvar();
    this.faixa(grupo && grupo.length > 1 ? 'Cada um recebeu 15 moedas de ouro e um Cookie! (com o cookie na mão, clique para comer)' : 'Você recebeu 15 moedas de ouro e um Cookie! (com o cookie na mão, clique para comer)', 5000);
    this.particulas.setParticleTint(0xffd34d); this.particulas.explode(20, this.p.x, this.p.y - 30);
  },

  adicionarItem(id){
    const i = this.itens.indexOf(null); if (i < 0) return false;
    this.itens[i] = ITENS[id]; $('itens').classList.add('on'); this.desenharItens(); return true;   // a barra aparece com o primeiro item
  },

  tirarItem(id){
    const i = this.itens.findIndex(it => it && it.id === id);
    if (i < 0) { const m = this.mochila.indexOf(id); if (m >= 0) this.mochila.splice(m, 1); return; }   // também procura na mochila
    this.itens[i] = null; if (this.slot === i) this.slot = null; this.desenharItens();
  },

  // Aperta 1, 2 ou 3 (ou clica no slot): equipa; apertar de novo guarda o item.
  // Itens consumíveis (como o cookie) também são selecionados; com eles na mão, o botão de ataque usa o item.
  selecionarSlot(i){
    if (this.estado !== 'jogando' || !this.itens.some(Boolean)) return;
    const it = this.itens[i], p = this.p;
    if (it && it.arma && this.slot !== i && (p.energizado || p.carga > 0)) { this.texto(p.x, p.y - 56, 'Suas mãos estão com Senkai', '#9fb8bf'); return; }
    this.slot = this.slot === i ? null : i; som('equipar');
    const item = this.itemEquipado();
    if (item) this.texto(this.p.x, this.p.y - 56, item.consumivel ? `${item.nome} (clique ou J para usar)` : item.nome, '#ffe9a8');
    this.desenharItens();
  },

  // Roda do mouse: passa para o próximo item da barra (pula os espaços vazios).
  // Passando do último (ou de antes do primeiro), a mão fica vazia.
  trocarSlotRoda(dir){
    if (this.estado !== 'jogando' || !this.itens.some(Boolean)) return;
    let i = this.slot === null ? (dir > 0 ? -1 : this.itens.length) : this.slot;
    do { i += dir; } while (i >= 0 && i < this.itens.length && !this.itens[i]);
    if (i < 0 || i >= this.itens.length) { if (this.slot !== null) this.selecionarSlot(this.slot); return; }   // mão vazia
    if (i !== this.slot) this.selecionarSlot(i);
  },

  usarItem(i){
    const it = this.itens[i], p = this.p;
    if (it.livro) { this.lerLivro(i); return true; }   // grimório (src/sistemas/skinwalker.js)
    if (it.vazio) { this.texto(p.x, p.y - 56, 'O frasco está vazio. Encha na fonte da vila.', '#9fb8bf'); return false; }
    if (it.senkai) {   // água de Senkai: o Senkai volta inteiro, mesmo no estado crítico; o frasco fica vazio
      if (!p.reservaAtiva && p.sk >= this.h.sk - 1e-6) { this.texto(p.x, p.y - 56, 'Senkai cheio', '#9fb8bf'); return false; }
      p.reservaAtiva = false; p.reserva = 0; p.tCritSk = 0; p.sk = this.h.sk;
      this.texto(p.x, p.y - 60, 'Senkai totalmente recuperado!', '#8ff0ff'); som('beber'); this.conquistar('frasco');
      this.particulas.setParticleTint(0x50dcff); this.particulas.explode(24, p.x, p.y - 20); this.piscarTela('#50dcff');
      this.itens[i] = ITENS.frascoVazio; this.desenharItens(); return true;
    }
    if (it.meioSenkai) {
      if (p.reservaAtiva) { this.texto(p.x, p.y - 56, 'No estado crítico o tônico não faz efeito', '#9fb8bf'); return false; }
      if (p.sk >= this.h.sk - 1e-6) { this.texto(p.x, p.y - 56, 'Senkai cheio', '#9fb8bf'); return false; }
      p.sk = Math.min(this.h.sk, p.sk + this.h.sk*.5); this.texto(p.x, p.y - 60, 'Tônico: +50% de Senkai', '#c7b6ff');
      this.particulas.setParticleTint(0x9a6eff); this.particulas.explode(14, p.x, p.y - 20);
    }
    if (it.cura) {
      const veneno = it.antidoto && p.veneno > 0;
      if (p.vida >= this.h.vida && !veneno) { this.texto(p.x, p.y - 56, 'Vida cheia', '#9fb8bf'); return false; }
      if (!veneno && this.venenoImpedeCura()) { this.avisoVenenoCura(); return false; }   // envenenado: comida não cura (só o antídoto, ou em estado crítico)
      if (veneno) { p.veneno = 0; this.texto(p.x, p.y - 80, 'Veneno curado', '#8dff6a'); }
      const ganho = Math.min(it.cura, this.h.vida - p.vida); p.vida += ganho;
      this.texto(p.x, p.y - 60, `${it.nome}: +${Math.round(ganho)} de vida`, '#8dff9a'); som('cura');
      this.particulas.setParticleTint(0xd9a25c); this.particulas.explode(10, p.x, p.y - 20);
    }
    this.itens[i] = null; if (this.slot === i) this.slot = null;
    this.desenharItens(); return true;
  },

  itemEquipado(){ return this.slot === null || this.boxe ? null : this.itens[this.slot]; },   // no boxe, só os punhos

  desenharItens(){
    if (this.jogadores && this.jogAtivo !== 0) { if (this.coop && this.jogAtivo === 1) this.desenharItensJ2(); return; }   // Jogador 2: painel dele; aliados do computador: nada   // 2 jogadores: a barra do Jogador 2 fica no painel dele
    document.querySelectorAll('#itens .slot').forEach((el, i) => {
      const it = this.itens[i];
      el.classList.toggle('sel', this.slot === i && !!it);
      el.querySelector('img').src = it ? it.icone : '';
      el.querySelector('img').style.visibility = it ? 'visible' : 'hidden';
      el.title = it ? it.nome + (it.desc ? ' — ' + it.desc : '') : 'Vazio';
      let n = el.querySelector('.qtd'); if (!n) { n = document.createElement('b'); n.className = 'qtd'; el.appendChild(n); }
      n.textContent = it && it.arcoFlecha ? String(this.flechas || 0) : '';   // flechas que sobraram (arco)
    });
    $('tOuro').textContent = this.ouro;
  },
};
