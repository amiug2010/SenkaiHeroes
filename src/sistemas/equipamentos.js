import { som } from '../audio/efeitos.js';
import { $ } from '../util.js';
import { REGRA } from '../regras.js';
import { ITENS, dicaItem } from './missoes.js';

// Equipamentos: armas (vão na barra de itens), armaduras (vestidas pelo menu de pausa) e a mochila,
// onde fica o que não cabe na barra. Também mora aqui o cálculo do golpe com arma (dano, alcance e veneno).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// parte: onde a armadura é vestida. multVel: velocidade. descontoDash: stamina a menos no dash. R: resistência extra.
// dano: dano extra nos golpes. preco: nas lojas (src/sistemas/lojas.js).
export const ARMADURAS = {
  elmoCouro:   { id: 'elmoCouro', nome: 'Elmo de couro', icone: 'assets/itens/elmoCouro.png', parte: 'cabeca', R: 2, efeito: '+2 de resistência' },
  elmoFerro:   { id: 'elmoFerro', nome: 'Elmo de ferro', icone: 'assets/itens/elmoFerro.png', parte: 'cabeca', R: 4, efeito: '+4 de resistência' },
  gibaoCouro:  { id: 'gibaoCouro', nome: 'Gibão de couro', icone: 'assets/itens/gibaoCouro.png', parte: 'corpo', R: 3, efeito: '+3 de resistência' },
  cotaMalha:   { id: 'cotaMalha', nome: 'Cota de malha', icone: 'assets/itens/cotaMalha.png', parte: 'corpo', R: 7, multVel: .92, efeito: '+7 de resistência, 8% mais lento' },
  peitoralCogumelo: { id: 'peitoralCogumelo', nome: 'Peitoral de cogumelo reforçado', icone: 'assets/itens/peitoralCogumelo.png', parte: 'corpo', R: 9, efeito: '+9 de resistência (presente do Cogumelo Raivoso)' },
  luvasCouro:  { id: 'luvasCouro', nome: 'Luvas de couro', icone: 'assets/itens/luvasCouro.png', parte: 'maos', R: 1, dano: 1, efeito: '+1 de dano, +1 de resistência' },
  manoplasFerro: { id: 'manoplasFerro', nome: 'Manoplas de ferro', icone: 'assets/itens/manoplasFerro.png', parte: 'maos', R: 2, dano: 3, efeito: '+3 de dano, +2 de resistência' },
  // 2ª temporada: a máscara do cacique, que saiu do rosto do Yone e não volta mais (fica guardada, mas não dá para vestir)
  mascaraCacique: { id: 'mascaraCacique', nome: 'Máscara do cacique', icone: 'assets/itens/mascaraCacique.png', parte: 'cabeca', R: 0, naoVeste: true,
    efeito: 'Saiu do rosto do Yone sozinha. Não dá para vestir de novo.' },
  botasCouro:  { id: 'botasCouro', nome: 'Botas de couro', icone: 'assets/itens/botasCouro.png', parte: 'pes', R: 1, multVel: 1.06, efeito: '+6% de velocidade, +1 de resistência' },
};
const PARTES = { cabeca: 'Cabeça', corpo: 'Corpo', maos: 'Mãos', pes: 'Pés' };
// mochilas: quantos itens cabem nela (fora a barra e o que está vestido)
export const MOCHILAS = {
  bolsa:         { id: 'bolsa', nome: 'Bolsa simples', cap: 3 },
  mochilaCouro:  { id: 'mochilaCouro', nome: 'Mochila de couro', icone: 'assets/itens/mochilaCouro.png', cap: 5 },
  mochilaViagem: { id: 'mochilaViagem', nome: 'Mochila de viagem', icone: 'assets/itens/mochilaViagem.png', cap: 8 },
};

export const sistemaEquipamentos = {
  iniciarEquipamentos(){
    this.mochila = []; this.armaduras = []; this.vestido = {};   // vestido: { pes: 'botasCouro' }
    this.tipoMochila = 'bolsa';
    this.menuEquip = false;
  },

  capMochila(){ return (MOCHILAS[this.tipoMochila] || MOCHILAS.bolsa).cap; },
  // Põe o item na barra; se ela estiver cheia, vai para a mochila. Sem espaço: 'cheia' (o item não entra),
  // a não ser com forcar (presentes da história, que nunca podem se perder).
  receberItem(id, forcar){
    if (this.adicionarItem(id)) return 'barra';
    if (this.mochila.length >= this.capMochila() && !forcar) return 'cheia';
    this.mochila.push(id); return 'mochila';
  },

  ganharArmadura(id){ if (!this.armaduras.includes(id)) this.armaduras.push(id); },

  // ---------- efeitos ----------
  armadurasVestidas(){ return Object.values(this.vestido).filter(Boolean).map(id => ARMADURAS[id]); },
  multVelEquip(){ return this.armadurasVestidas().reduce((m, a) => m*(a.multVel || 1), 1); },
  // Velocidade: cada ponto acima de 5 deixa o dash 4% mais barato (abaixo de 5, mais caro) e a stamina volta 4% mais rápido.
  fatorVelocidade(){ return Math.max(.6, Math.min(1.4, 1 - ((this.h.V || 5) - 5)*.04)); },
  custoDash(){ return Math.round(REGRA.custoDash*this.fatorVelocidade()*this.armadurasVestidas().reduce((m, a) => m*(1 - (a.descontoDash || 0)), 1)); },
  resistencia(){ return this.h.R + (this.temVantagem('seda') ? 1 : 0) + this.armadurasVestidas().reduce((s, a) => s + (a.R || 0), 0); },
  danoArmadura(){ return this.armadurasVestidas().reduce((s, a) => s + (a.dano || 0), 0); },

  // Dano de um golpe (normal, de Senkai ou do dash cortante), com a arma da mão e o berserk do Yone.
  danoGolpe(senkai){
    const arma = this.itemEquipado(), bonus = arma && arma.bonusDano ? arma.bonusDano + (arma.arma && this.temVantagem('forja') ? 2 : 0) : 0;   // Fio da forja (Armeiro): +2 em qualquer arma
    return Math.round((REGRA.danoBase(this.h.F) + bonus + this.danoArmadura()) * (this.h.multDano || 1) * (senkai ? REGRA.multRevestido : 1)
      * (arma && arma.multDanoArma ? arma.multDanoArma : 1) * (this.p.berserk > 0 ? 2 : 1) * (arma && arma.arma && this.p.corteRapido > 0 ? .6 : 1));   // corte rápido: acerta sempre, mas com 40% menos dano
  },

  // Distância do golpe: a lança e a marreta alcançam 50% mais longe; o corte rápido do Lucas aumenta o alcance das armas em 50%.
  alcanceGolpe(){
    const arma = this.itemEquipado(), armado = !!(arma && arma.arma);
    return 52 * (armado && arma.alcance ? arma.alcance : 1) * (armado && this.p.corteRapido > 0 ? 1.5 : 1);
  },

  // ---------- veneno nos inimigos (adaga venenosa) ----------
  envenenarInimigo(e, s, dps){
    if (e.tipo === 'pvpAlvo') { this.envenenarPvp(e, s, dps); return; }   // PvP: o veneno vai para o outro herói (src/sistemas/pvp.js)
    if (!(e.veneno > 0)) { e.tVeneno = 0; this.texto(e.x, e.y - e.r*2 - 24, 'Envenenado!', '#8dff6a'); }
    e.veneno = Math.max(e.veneno || 0, s); e.venenoDps = dps;
  },

  atualizarVenenoInimigo(e, dt){
    if (!(e.veneno > 0)) return;
    e.veneno -= dt; e.tVeneno += dt;
    if (e.veneno <= 0) { e.s.clearTint(); if (e.tint) e.s.setTint(e.tint); }
    if (e.tVeneno >= 1) { e.tVeneno -= 1; this.ferirInimigo(e, e.venenoDps, '-' + e.venenoDps, '#8dff6a', false, true); }
  },

  // ---------- menu de equipamentos (dentro da pausa) ----------
  abrirEquipamentos(){ if (this.bloquearMenuRemoto && this.bloquearMenuRemoto()) return; this.menuEquip = true; this.desenharEquipamentos(); $('equipamentos').classList.add('on'); },
  fecharEquipamentos(){
    this.menuEquip = false; $('equipamentos').classList.remove('on'); $('dicaItem').classList.remove('on'); this.salvar();
    if (this.equipDireto) { this.equipDireto = false; this.continuar(); }   // aberto pela tecla R: volta direto ao jogo
  },
  // Tecla R: abre a mochila e os equipamentos sem passar pelo menu de pausa.
  abrirInventario(){
    if (this.bloquearMenuRemoto && this.bloquearMenuRemoto()) return;
    if (this.estado !== 'jogando' || this.pausado) return;
    this.pausar(); $('pausa').classList.remove('on'); this.equipDireto = true; this.abrirEquipamentos(); som('menu');
  },

  desenharEquipamentos(){
    if (this._opRemota) return;   // (mudança feita pelo convidado do Normal online: o menu dele é na tela dele)
    $('dicaItem').classList.remove('on');
    const icone = it => `<img src="${it.icone}" alt="">`;
    // armaduras
    const partes = Object.entries(PARTES).map(([parte, nome]) => {
      const vest = this.vestido[parte] ? ARMADURAS[this.vestido[parte]] : null;
      const opcoes = this.armaduras.map(id => ARMADURAS[id]).filter(a => a.parte === parte);
      return `<div class="equipParte"><b>${nome}</b>
        ${opcoes.length ? opcoes.map(a => `<button class="equipItem ${vest === a ? 'vestido' : ''}" data-armadura="${a.id}">${icone(a)}<span>${a.nome}<small>${a.efeito}</small></span><i>${a.naoVeste ? 'Presa' : vest === a ? 'Tirar' : 'Vestir'}</i></button>`).join('')
          : '<span class="vazio">Nenhuma armadura para esta parte</span>'}</div>`;
    }).join('');
    // barra e mochila
    const barra = this.itens.map((it, i) => `<button class="equipSlot" data-slot="${i}" title="${it ? it.nome + ' (clique para guardar na mochila)' : 'Vazio'}"><small>${i + 1}</small>${it ? icone(it) : ''}</button>`).join('');
    const cap = this.capMochila(), M = MOCHILAS[this.tipoMochila] || MOCHILAS.bolsa;
    const mochila = this.mochila.map((id, i) => `<button class="equipSlot" data-mochila="${i}" title="${ITENS[id].nome} (clique para pôr na barra)">${icone(ITENS[id])}</button>`).join('')
      + Array.from({ length: Math.max(0, cap - this.mochila.length) }, () => '<span class="equipSlot livre" data-mochilavazia="1"></span>').join('');
    $('equipConteudo').innerHTML = `<h3>Armadura</h3>${partes}<h3>Barra de itens <small>(clique para guardar · arraste para mudar de lugar)</small></h3><div class="equipLinha">${barra}</div>
      <h3>${M.nome} <small>${this.mochila.length}/${cap} · clique para pôr na barra · arraste para organizar</small></h3><div class="equipLinha">${mochila}</div>`;
    // dica com o nome e a descrição do item, ao passar o mouse
    const dica = $('dicaItem');
    const itemDe = el => el.dataset.slot !== undefined ? this.itens[+el.dataset.slot] : el.dataset.mochila !== undefined ? ITENS[this.mochila[+el.dataset.mochila]] : ARMADURAS[el.dataset.armadura];
    document.querySelectorAll('#equipConteudo [data-slot], #equipConteudo [data-mochila], #equipConteudo [data-armadura]').forEach(el => {
      el.removeAttribute('title');
      el.addEventListener('mouseenter', () => { const it = itemDe(el); if (!it) return; dica.innerHTML = dicaItem(it); dica.classList.add('on'); });
      el.addEventListener('mousemove', ev => { const r = $('palco').getBoundingClientRect(), z = parseFloat(getComputedStyle($('palco')).getPropertyValue('--esc')) || 1;
        dica.style.left = (ev.clientX - r.left)/z + 14 + 'px'; dica.style.top = (ev.clientY - r.top)/z + 14 + 'px'; });
      el.addEventListener('mouseleave', () => dica.classList.remove('on'));
    });
    document.querySelectorAll('#equipConteudo [data-armadura]').forEach(b => b.addEventListener('click', () => this.vestirArmadura(b.dataset.armadura)));
    this.ativarArrastar();
    document.querySelectorAll('#equipConteudo [data-slot]').forEach(b => b.addEventListener('click', () => {
      if (this._arrastou) return;
      if (this.guardarNaMochila(+b.dataset.slot) === false) { b.classList.add('cheio'); setTimeout(() => b.classList.remove('cheio'), 400); this.faixa('A mochila está cheia.', 1800); }
    }));
    document.querySelectorAll('#equipConteudo [data-mochila]').forEach(b => b.addEventListener('click', () => {
      if (this._arrastou) return;
      if (this.tirarDaMochila(+b.dataset.mochila) === false) { b.classList.add('cheio'); setTimeout(() => b.classList.remove('cheio'), 400); }   // barra cheia
    }));
  },

  // (as mudanças da mochila são métodos para o Normal online repetir no jogo do anfitrião: src/sistemas/onlineNormal.js)
  vestirArmadura(id){
    const a = ARMADURAS[id]; if (!a || !this.armaduras.includes(id)) return;
    if (a.naoVeste) { this.faixa('A máscara não encaixa mais no rosto... é como se ela não quisesse.', 3000); return; }
    this.vestido[a.parte] = this.vestido[a.parte] === a.id ? null : a.id; this.desenharEquipamentos();
  },
  guardarNaMochila(i){
    const it = this.itens[i]; if (!it) return;
    if (this.mochila.length >= this.capMochila()) return false;
    this.mochila.push(it.id); this.itens[i] = null; if (this.slot === i) this.slot = null;
    this.desenharItens(); this.desenharEquipamentos();
  },
  tirarDaMochila(i){
    const livre = this.itens.indexOf(null); if (livre < 0) return false;
    if (!this.mochila[i]) return;
    this.itens[livre] = ITENS[this.mochila[i]]; this.mochila.splice(i, 1);
    $('itens').classList.add('on'); this.desenharItens(); this.desenharEquipamentos();
  },

  // Arrastar itens: entre os espaços da barra, dentro da mochila e de uma para a outra.
  // Soltar em cima de outro item troca os dois de lugar.
  ativarArrastar(){
    const lugarDe = el => !el ? null : el.dataset.slot !== undefined ? { tipo: 'barra', i: +el.dataset.slot }
      : el.dataset.mochila !== undefined ? { tipo: 'mochila', i: +el.dataset.mochila } : el.dataset.mochilavazia ? { tipo: 'mochila', i: this.mochila.length } : null;
    const itemEm = l => l.tipo === 'barra' ? this.itens[l.i] : (this.mochila[l.i] ? ITENS[this.mochila[l.i]] : null);
    document.querySelectorAll('#equipConteudo [data-slot], #equipConteudo [data-mochila]').forEach(el => el.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      const de = lugarDe(el), it = itemEm(de); if (!it) return;
      const x0 = ev.clientX, y0 = ev.clientY; let fantasma = null, alvoEl = null;
      this._arrastou = false;
      const mover = e => {
        if (!fantasma && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
        if (!fantasma) {
          this._arrastou = true; el.classList.add('arrastando'); $('dicaItem').classList.remove('on');
          fantasma = document.createElement('img'); fantasma.src = it.icone; fantasma.className = 'itemFantasma'; document.body.appendChild(fantasma);
        }
        fantasma.style.left = e.clientX + 'px'; fantasma.style.top = e.clientY + 'px';
        const sob = document.elementFromPoint(e.clientX, e.clientY), novo = sob && sob.closest('#equipConteudo [data-slot], #equipConteudo [data-mochila], #equipConteudo [data-mochilavazia]');
        if (novo !== alvoEl) { if (alvoEl) alvoEl.classList.remove('alvoSoltar'); alvoEl = novo; if (alvoEl && alvoEl !== el) alvoEl.classList.add('alvoSoltar'); }
      };
      const soltar = () => {
        window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
        el.classList.remove('arrastando'); if (alvoEl) alvoEl.classList.remove('alvoSoltar');
        if (fantasma) { fantasma.remove(); const para = lugarDe(alvoEl); if (para) this.moverItem(de, para); }
        setTimeout(() => { this._arrastou = false; }, 0);   // o clique que vem logo depois do arrasto é ignorado
      };
      window.addEventListener('pointermove', mover); window.addEventListener('pointerup', soltar);
    }));
  },

  moverItem(de, para){
    if (de.tipo === para.tipo && de.i === para.i) return;
    const pegar = l => l.tipo === 'barra' ? (this.itens[l.i] ? this.itens[l.i].id : null) : (this.mochila[l.i] ?? null);
    const a = pegar(de), b = pegar(para); if (!a) return;
    const equipado = this.slot !== null ? this.itens[this.slot] : null;
    // mochila sem espaço livre não recebe item da barra sem dar outro em troca
    if (de.tipo === 'barra' && para.tipo === 'mochila' && !b && this.mochila.length >= this.capMochila()) { this.faixa('A mochila está cheia.', 1800); return; }
    const por = (l, id) => {
      if (l.tipo === 'barra') this.itens[l.i] = id ? ITENS[id] : null;
      else if (id) { if (l.i >= this.mochila.length) this.mochila.push(id); else this.mochila[l.i] = id; }
      else this.mochila[l.i] = undefined;
    };
    if (de.tipo === 'mochila' && para.tipo === 'mochila' && !b) { this.mochila.splice(de.i, 1); this.mochila.push(a); }   // para o fim da mochila
    else { por(para, a); por(de, b); }
    this.mochila = this.mochila.filter(id => id);
    // o item que estava na mão continua na mão, mesmo mudando de espaço
    const novo = equipado ? this.itens.indexOf(equipado) : -1;
    this.slot = novo >= 0 ? novo : null;
    som('equipar'); this.desenharItens(); this.desenharEquipamentos();
  },
};
