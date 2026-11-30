import { $ } from '../util.js';
import { REGRA } from '../regras.js';
import { ITENS } from './missoes.js';

// Equipamentos: armas (vão na barra de itens), armaduras (vestidas pelo menu de pausa) e a mochila,
// onde fica o que não cabe na barra. Também mora aqui o cálculo do golpe com arma (dano, alcance e veneno).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// parte: onde a armadura é vestida. multVel: velocidade. descontoDash: stamina a menos no dash. R: resistência extra.
export const ARMADURAS = {
  botasAgilidade: { id: 'botasAgilidade', nome: 'Botas de agilidade', icone: 'assets/itens/botasAgilidade.png', parte: 'pes',
                    multVel: 1.25, descontoDash: .3, R: 2, efeito: '+25% de velocidade, dash gasta 30% menos stamina, +2 de resistência' },
};
const PARTES = { pes: 'Pés' };

export const sistemaEquipamentos = {
  iniciarEquipamentos(){
    this.mochila = []; this.armaduras = []; this.vestido = {};   // vestido: { pes: 'botasAgilidade' }
    this.menuEquip = false;
  },

  // Põe o item na barra; se ela estiver cheia, vai para a mochila.
  receberItem(id){
    if (this.adicionarItem(id)) return 'barra';
    this.mochila.push(id); return 'mochila';
  },

  ganharArmadura(id){ if (!this.armaduras.includes(id)) this.armaduras.push(id); },

  // ---------- efeitos ----------
  armadurasVestidas(){ return Object.values(this.vestido).filter(Boolean).map(id => ARMADURAS[id]); },
  multVelEquip(){ return this.armadurasVestidas().reduce((m, a) => m*(a.multVel || 1), 1); },
  custoDash(){ return REGRA.custoDash*this.armadurasVestidas().reduce((m, a) => m*(1 - (a.descontoDash || 0)), 1); },
  resistencia(){ return this.h.R + this.armadurasVestidas().reduce((s, a) => s + (a.R || 0), 0); },

  // Dano de um golpe (normal, de Senkai ou do dash cortante), com a arma da mão e o berserk do Yone.
  danoGolpe(senkai){
    const arma = this.itemEquipado(), bonus = arma && arma.bonusDano ? arma.bonusDano : 0;
    return Math.round((REGRA.danoBase(this.h.F) + bonus) * (this.h.multDano || 1) * (senkai ? REGRA.multRevestido : 1)
      * (arma && arma.multDanoArma ? arma.multDanoArma : 1) * (this.p.berserk > 0 ? 2 : 1) * (arma && arma.arma && this.p.corteRapido > 0 ? .6 : 1));   // corte rápido: acerta sempre, mas com 40% menos dano
  },

  // Distância do golpe: a lança alcança 50% mais longe; o corte rápido do Lucas aumenta o alcance das armas em 50%.
  alcanceGolpe(){
    const arma = this.itemEquipado(), armado = !!(arma && arma.arma);
    return 52 * (armado && arma.alcance ? arma.alcance : 1) * (armado && this.p.corteRapido > 0 ? 1.5 : 1);
  },

  // ---------- veneno nos inimigos (adaga venenosa) ----------
  envenenarInimigo(e, s, dps){
    if (!(e.veneno > 0)) { e.tVeneno = 0; this.texto(e.x, e.y - e.r*2 - 24, 'Envenenado!', '#8dff6a'); }
    e.veneno = Math.max(e.veneno || 0, s); e.venenoDps = dps;
  },

  atualizarVenenoInimigo(e, dt){
    if (!(e.veneno > 0)) return;
    e.veneno -= dt; e.tVeneno += dt;
    if (e.veneno <= 0) e.s.clearTint();
    if (e.tVeneno >= 1) { e.tVeneno -= 1; this.ferirInimigo(e, e.venenoDps, '-' + e.venenoDps, '#8dff6a', false); }
  },

  // ---------- menu de equipamentos (dentro da pausa) ----------
  abrirEquipamentos(){ this.menuEquip = true; this.desenharEquipamentos(); $('equipamentos').classList.add('on'); },
  fecharEquipamentos(){ this.menuEquip = false; $('equipamentos').classList.remove('on'); this.salvar(); },

  desenharEquipamentos(){
    const icone = it => `<img src="${it.icone}" alt="">`;
    // armaduras
    const partes = Object.entries(PARTES).map(([parte, nome]) => {
      const vest = this.vestido[parte] ? ARMADURAS[this.vestido[parte]] : null;
      const opcoes = this.armaduras.map(id => ARMADURAS[id]).filter(a => a.parte === parte);
      return `<div class="equipParte"><b>${nome}</b>
        ${opcoes.length ? opcoes.map(a => `<button class="equipItem ${vest === a ? 'vestido' : ''}" data-armadura="${a.id}">${icone(a)}<span>${a.nome}<small>${a.efeito}</small></span><i>${vest === a ? 'Tirar' : 'Vestir'}</i></button>`).join('')
          : '<span class="vazio">Nenhuma armadura para esta parte</span>'}</div>`;
    }).join('');
    // barra e mochila
    const barra = this.itens.map((it, i) => `<button class="equipSlot" data-slot="${i}" title="${it ? it.nome + ' (clique para guardar na mochila)' : 'Vazio'}"><small>${i + 1}</small>${it ? icone(it) : ''}</button>`).join('');
    const mochila = this.mochila.length ? this.mochila.map((id, i) => `<button class="equipSlot" data-mochila="${i}" title="${ITENS[id].nome} (clique para pôr na barra)">${icone(ITENS[id])}</button>`).join('')
      : '<span class="vazio">Vazia</span>';
    $('equipConteudo').innerHTML = `<h3>Armadura</h3>${partes}<h3>Barra de itens <small>(clique para guardar)</small></h3><div class="equipLinha">${barra}</div>
      <h3>Mochila <small>(clique para pôr na barra)</small></h3><div class="equipLinha">${mochila}</div>`;
    document.querySelectorAll('#equipConteudo [data-armadura]').forEach(b => b.addEventListener('click', () => {
      const a = ARMADURAS[b.dataset.armadura];
      this.vestido[a.parte] = this.vestido[a.parte] === a.id ? null : a.id; this.desenharEquipamentos();
    }));
    document.querySelectorAll('#equipConteudo [data-slot]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.slot, it = this.itens[i]; if (!it) return;
      this.mochila.push(it.id); this.itens[i] = null; if (this.slot === i) this.slot = null;
      this.desenharItens(); this.desenharEquipamentos();
    }));
    document.querySelectorAll('#equipConteudo [data-mochila]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.mochila, livre = this.itens.indexOf(null);
      if (livre < 0) { b.classList.add('cheio'); setTimeout(() => b.classList.remove('cheio'), 400); return; }   // barra cheia
      this.itens[livre] = ITENS[this.mochila[i]]; this.mochila.splice(i, 1);
      $('itens').classList.add('on'); this.desenharItens(); this.desenharEquipamentos();
    }));
  },
};
