import { $ } from '../util.js';
import { T, MUNDO_W } from '../mundo/constantes.js';

// Dificuldade (escolhida no lobby) e o ciclo de dia e noite do mundo normal.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// ---------- dificuldade ----------
const CHAVE_DIF = 'senkaiHeroes.dificuldade';
export const DIFICULDADES = {
  facil:   { nome: 'Fácil',   danoRecebido: .65, perdaMoedas: .1, chanceItem: .3 },
  normal:  { nome: 'Normal',  danoRecebido: 1,   perdaMoedas: .2, chanceItem: .5 },
  dificil: { nome: 'Difícil', danoRecebido: 1.35, perdaMoedas: .3, chanceItem: .7 },
};
export function dificuldade(){ try { const d = localStorage.getItem(CHAVE_DIF); return DIFICULDADES[d] ? d : 'normal'; } catch { return 'normal'; } }
export function mudarDificuldade(d){ try { localStorage.setItem(CHAVE_DIF, d); } catch {} }
export const dadosDificuldade = () => DIFICULDADES[dificuldade()];

// ---------- dia e noite ----------
// Um dia inteiro dura 8 minutos de jogo. hora vai de 0 a 1: 0,25 amanhece, 0,75 anoitece.
const DURACAO_DIA = 480;
export const NOITE = { multDano: 1.25 };   // à noite, os monstros batem 25% mais forte

export const sistemaMundo = {
  iniciarMundo(){ this.hora = .3; this._noiteAlfa = -1; },

  // Escuridão de 0 (dia) a 1 (meia-noite), com entardecer e amanhecer suaves.
  escuridao(){
    const h = this.hora;
    if (h >= .27 && h <= .73) return 0;
    if (h > .73 && h < .83) return (h - .73)/.1;
    if (h >= .83 || h <= .17) return 1;
    return 1 - (h - .17)/.1;   // amanhecer
  },
  // Noite "de verdade" (monstros mais fortes): só no mundo normal, ao ar livre
  ehNoite(){ return this.area === 'mundo' && this.escuridao() > .5; },

  multDanoRecebido(de){
    let m = dadosDificuldade().danoRecebido;
    if (de && de.M && this.ehNoite()) m *= NOITE.multDano;
    return m;
  },

  // A fogueira faz a noite passar: o herói acorda de manhã.
  amanhecer(){ this.hora = .28; },

  atualizarMundo(dt){
    const antes = this.ehNoite();
    this.hora = (this.hora + dt/DURACAO_DIA) % 1;
    const noite = this.ehNoite();
    if (noite !== antes && this.estado === 'jogando') this.faixa(noite ? 'Anoiteceu. Os monstros ficam mais fortes à noite.' : 'Amanheceu!', 3000);
    this.desenharNoite(); this.acenderLampioes(); this.acenderLuzesToad();
  },

  // Uma camada azul por cima do jogo (não pega o HUD). No mundo roxo e no túnel não há ciclo.
  desenharNoite(){
    const fora = ((this.area === 'mundo' && this.p && this.p.x < MUNDO_W*T && !this.noTunel) || this.area === 'toad' || this.area === 'estrada');
    const a = this.noiteForcada ? .55 : fora ? this.escuridao()*.55 : 0, v = Math.round(a*100)/100;   // noiteForcada: viagem de carroça
    if (v === this._noiteAlfa) return;
    this._noiteAlfa = v;
    const el = $('noite'); el.style.opacity = v; el.classList.toggle('on', v > 0);
  },

  textoHora(){
    const e = this.escuridao();
    return this.area !== 'mundo' && this.area !== 'toad' ? '' : e > .5 ? '🌙 Noite' : e > 0 ? (this.hora > .5 ? '🌇 Entardecer' : '🌅 Amanhecer') : '☀️ Dia';
  },
};
