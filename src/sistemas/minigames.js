import { som } from '../audio/efeitos.js';
import { $, hex } from '../util.js';
import { tocarMusica } from '../audio/musica.js';
import { paraToque } from '../ui/toque.js';
import { ITENS } from './missoes.js';

// Minigames de treino com o Robson: é assim que o herói aprende o dash cortante e a técnica especial dele (tecla Z).
// A Inteligência deixa cada desafio mais fácil (janelas maiores, coisas mais lentas, mais tempo).
// O jogo fica pausado enquanto o minigame roda numa tela por cima dele (#minigame, no index.html).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const W = 640, H = 360;
// facilidade de 0 (Inteligência 1) a 1 (Inteligência 10)
const facilidade = I => Math.max(0, Math.min(1, (I - 1)/9));

// Cada jogo: titulo, instrucoes, e criar(f, cor) que devolve { atualizar(dt), desenhar(ctx), tecla(k), clique(x, y), placar() }
// e marca .fim = 'venceu' | 'perdeu'.
const PESCA_FOGE = .75;   // pescaria: 75% das tentativas o peixe foge antes de morder
export const JOGOS = {
  dash: {
    titulo: 'Treino: dash cortante',
    instrucoes: 'O marcador corre pela barra. Aperte Espaço (ou clique) quando ele estiver na faixa dourada: é o instante exato de atacar no meio do dash. Acerte 5 vezes; 3 erros e o treino acaba.',
    criar(f){
      const j = { pos: 0, dir: 1, acertos: 0, erros: 0, flash: 0, corFlash: '' };
      const novaFaixa = () => { j.larg = .09 + .13*f; j.centro = j.larg/2 + Math.random()*(1 - j.larg); };
      novaFaixa();
      j.vel = () => .85 + .22*j.acertos - .3*f;
      j.atualizar = dt => { j.pos += j.dir*j.vel()*dt; if (j.pos > 1) { j.pos = 1; j.dir = -1; } if (j.pos < 0) { j.pos = 0; j.dir = 1; } j.flash -= dt; };
      j.tecla = k => {
        if (k !== ' ' && k !== 'j' && k !== 'clique') return;
        const dentro = Math.abs(j.pos - j.centro) <= j.larg/2;
        if (dentro) { j.acertos++; j.corFlash = '#4dff7c'; novaFaixa(); } else { j.erros++; j.corFlash = '#ff4d6d'; }
        j.flash = .25;
        if (j.acertos >= 5) j.fim = 'venceu'; else if (j.erros >= 3) j.fim = 'perdeu';
      };
      j.clique = () => j.tecla('clique');
      j.desenhar = ctx => {
        const x0 = 60, L = 520, y = 190;
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(x0, y - 18, L, 36);
        ctx.fillStyle = '#ffd34d'; ctx.fillRect(x0 + (j.centro - j.larg/2)*L, y - 18, j.larg*L, 36);
        ctx.fillStyle = '#fff'; ctx.fillRect(x0 + j.pos*L - 3, y - 28, 6, 56);
        if (j.flash > 0) { ctx.strokeStyle = j.corFlash; ctx.lineWidth = 4; ctx.strokeRect(x0 - 4, y - 22, L + 8, 44); }
        ctx.fillStyle = '#c9d4d8'; ctx.font = '16px Nunito, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Ataque!  →  Dash!', W/2, 120);
      };
      j.placar = () => `Acertos ${j.acertos}/5 · Erros ${j.erros}/3`;
      return j;
    },
  },

  refletir: {
    titulo: 'Treino: reflexão de ataques',
    instrucoes: 'Esferas de energia vêm de todos os lados. Aperte Z quando uma delas estiver dentro do anel azul para devolvê-la. Apertar fora da hora deixa você 1 s atordoado. Reflita 8; se levar 3, o treino acaba.',
    criar(f, cor){
      const j = { tiros: [], t: .8, refletidos: 0, vidas: 3, flash: 0, espera: 0, anelIn: 40, anelOut: 40 + 14 + 8*f };   // anel fino
      j.atualizar = dt => {
        j.t -= dt; j.flash -= dt; j.espera -= dt;
        if (j.t <= 0) { j.t = 1.35 - .4*f - .03*j.refletidos; const a = Math.random()*Math.PI*2; j.tiros.push({ a, r: 340, vel: (150 - 45*f)*(1 + .05*j.refletidos), volta: false }); }
        for (let i = j.tiros.length - 1; i >= 0; i--) {
          const s = j.tiros[i]; s.r += (s.volta ? 1.6 : -1)*s.vel*dt;
          if (!s.volta && s.r < 22) { j.tiros.splice(i, 1); j.vidas--; j.flash = .3; if (j.vidas <= 0) j.fim = 'perdeu'; }
          else if (s.volta && s.r > 360) j.tiros.splice(i, 1);
        }
      };
      j.tecla = k => {
        if (k !== 'z' || j.espera > 0) return;
        // a esfera mais perto do centro que estiver dentro do anel
        const s = j.tiros.filter(s => !s.volta && s.r >= j.anelIn - 6 && s.r <= j.anelOut + 6).sort((a, b) => a.r - b.r)[0];
        if (s) { s.volta = true; j.refletidos++; if (j.refletidos >= 8) j.fim = 'venceu'; }
        else j.espera = 1;   // apertou fora da hora: fica 1 s atordoado, sem conseguir refletir (não dá para ficar apertando sem parar)
      };
      j.clique = () => j.tecla('z');   // no celular: tocar na tela = Z
      j.desenhar = ctx => {
        const cx = W/2, cy = H/2 + 10;
        const meio = (j.anelIn + j.anelOut)/2, largura = j.anelOut - j.anelIn, PI2 = Math.PI*2;
        ctx.strokeStyle = hex(cor) + (j.espera > 0 ? '22' : '55'); ctx.lineWidth = largura; ctx.beginPath(); ctx.arc(cx, cy, meio, 0, PI2); ctx.stroke();
        ctx.strokeStyle = hex(cor); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, j.anelOut, 0, PI2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, j.anelIn, 0, PI2); ctx.stroke();
        ctx.fillStyle = j.flash > 0 ? '#ff4d6d' : '#e8f4ff'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, 7); ctx.fill();
        for (const s of j.tiros) { ctx.fillStyle = s.volta ? hex(cor) : '#ff7a4d'; ctx.beginPath(); ctx.arc(cx + Math.cos(s.a)*s.r, cy + Math.sin(s.a)*s.r, 8, 0, 7); ctx.fill(); }
        if (j.espera > 0) { ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 18px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`Atordoado! ${j.espera.toFixed(1)} s`, cx, cy - 34); }
      };
      j.placar = () => `Refletidos ${j.refletidos}/8 · Vidas ${j.vidas}`;
      return j;
    },
  },

  barreira: {
    titulo: 'Treino: barreira',
    instrucoes: 'Monte a parede de tijolos de Senkai. A fileira de cima corre de um lado para o outro: aperte Espaço (ou clique) para assentá-la. O que sobrar para fora cai. Monte 9 fileiras.',
    criar(f, cor){
      const j = { filas: [{ x: W/2 - 90, w: 180 }], x: 0, dir: 1, perfeito: 0 };
      const nova = () => { const a = j.filas[j.filas.length - 1]; j.w = a.w; j.x = Math.random() < .5 ? 20 : W - 20 - a.w; j.dir = j.x < W/2 ? 1 : -1; };
      nova();
      j.vel = () => 200 + 38*(j.filas.length - 1) - 50*f;
      j.atualizar = dt => { j.x += j.dir*j.vel()*dt; if (j.x < 10) { j.x = 10; j.dir = 1; } if (j.x + j.w > W - 10) { j.x = W - 10 - j.w; j.dir = -1; } j.perfeito -= dt; };
      j.tecla = k => {
        if (k !== ' ' && k !== 'clique') return;
        const a = j.filas[j.filas.length - 1];
        if (Math.abs(j.x - a.x) <= 3 + 5*f) { j.x = a.x; j.perfeito = .5; }          // quase em cima: encaixa certinho
        const x1 = Math.max(a.x, j.x), x2 = Math.min(a.x + a.w, j.x + j.w);
        if (x2 - x1 < 10) { j.fim = 'perdeu'; return; }
        j.filas.push({ x: x1, w: x2 - x1 });
        if (j.filas.length >= 10) j.fim = 'venceu'; else nova();
      };
      j.clique = () => j.tecla('clique');
      const tijolos = (ctx, x, y, w, alfa) => {
        ctx.fillStyle = hex(cor) + alfa; ctx.fillRect(x, y, w, 24);
        ctx.strokeStyle = '#00000055'; ctx.lineWidth = 2;
        for (let bx = x + ((y/24) % 2 ? 14 : 0); bx < x + w; bx += 28) ctx.strokeRect(Math.max(x, bx), y, Math.min(28, x + w - bx), 24);
      };
      j.desenhar = ctx => {
        const base = H - 40;
        j.filas.forEach((r, i) => tijolos(ctx, r.x, base - i*24, r.w, 'dd'));
        if (!j.fim) tijolos(ctx, j.x, base - j.filas.length*24, j.w, 'ff');
        if (j.perfeito > 0) { ctx.fillStyle = '#fff'; ctx.font = '700 18px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Perfeito!', W/2, 70); }
      };
      j.placar = () => `Fileiras ${j.filas.length - 1}/9`;
      return j;
    },
  },

  arremessoPreciso: {
    titulo: 'Treino: arremesso preciso',
    instrucoes: 'Clique onde quer arremessar a bola: ela estoura lá e acerta todos os alvos em volta. Acerte 7 alvos com 8 bolas.',
    criar(f, cor){
      const j = { alvos: [], bolas: 8, voando: null, explosoes: [], destruidos: 0 };
      const raioAlvo = 11 + 5*f, raioExp = 24 + 14*f, vel = 175 - 50*f;
      const novoAlvo = () => { const a = Math.random()*Math.PI*2; j.alvos.push({ x: 80 + Math.random()*480, y: 50 + Math.random()*180, vx: Math.cos(a)*vel, vy: Math.sin(a)*vel }); };
      for (let i = 0; i < 4; i++) novoAlvo();
      const explodir = (x, y) => {
        j.explosoes.push({ x, y, t: .35 });
        const antes = j.alvos.length; j.alvos = j.alvos.filter(a => Math.hypot(a.x - x, a.y - y) > raioExp + raioAlvo*.5);
        const n = antes - j.alvos.length; j.destruidos += n; for (let i = 0; i < n; i++) novoAlvo();
        if (j.destruidos >= 7) j.fim = 'venceu'; else if (j.bolas <= 0) j.fim = 'perdeu';
      };
      j.atualizar = dt => {
        for (const a of j.alvos) { a.x += a.vx*dt; a.y += a.vy*dt; if (a.x < 30 || a.x > W - 30) a.vx *= -1; if (a.y < 30 || a.y > 260) a.vy *= -1; }
        const b = j.voando;
        if (b) {
          const dx = b.ax - b.x, dy = b.ay - b.y, d = Math.hypot(dx, dy), passo = 560*dt;
          if (d <= passo) { j.voando = null; explodir(b.ax, b.ay); } else { b.x += dx/d*passo; b.y += dy/d*passo; }
        }
        for (const e of j.explosoes) e.t -= dt; j.explosoes = j.explosoes.filter(e => e.t > 0);
      };
      j.clique = (x, y) => { if (j.voando || j.bolas <= 0) return; j.bolas--; j.voando = { x: W/2, y: H - 20, ax: x, ay: y }; };
      j.tecla = () => {};
      j.desenhar = ctx => {
        for (const a of j.alvos) { ctx.fillStyle = '#ff7a4d'; ctx.beginPath(); ctx.arc(a.x, a.y, raioAlvo, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(a.x, a.y, raioAlvo*.4, 0, 7); ctx.fill(); }
        if (j.voando) { ctx.fillStyle = hex(cor); ctx.beginPath(); ctx.arc(j.voando.x, j.voando.y, 9, 0, 7); ctx.fill(); }
        for (const e of j.explosoes) { ctx.fillStyle = hex(cor) + '66'; ctx.beginPath(); ctx.arc(e.x, e.y, raioExp*(1 - e.t/.35*.5), 0, 7); ctx.fill(); }
        ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(W/2, H - 14, 12, 0, 7); ctx.fill();
      };
      j.placar = () => `Alvos ${j.destruidos}/7 · Bolas ${j.bolas}`;
      return j;
    },
  },

  corteRapido: {
    titulo: 'Treino: corte rápido',
    instrucoes: 'Golpes rápidos! Aperte a tecla que aparecer (W, A, S, D ou J; o J também vale com o botão esquerdo do mouse) antes que o tempo acabe. Acerte 12 em sequência; 3 erros e o treino acaba.',
    criar(f, cor){
      const teclas = ['w', 'a', 's', 'd', 'j'], j = { acertos: 0, erros: 0, flash: 0, corFlash: '' };
      const nova = () => { let k; do k = teclas[Math.floor(Math.random()*5)]; while (k === j.atual); j.atual = k; j.max = j.t = Math.max(.45, .8 + .9*f - .02*j.acertos); };
      nova();
      const errar = () => { j.erros++; j.corFlash = '#ff4d6d'; j.flash = .25; if (j.erros >= 3) j.fim = 'perdeu'; else nova(); };
      j.atualizar = dt => { j.t -= dt; j.flash -= dt; if (j.t <= 0) errar(); };
      j.tecla = k => {
        if (!teclas.includes(k)) return;
        if (k === j.atual) { j.acertos++; j.corFlash = hex(cor); j.flash = .15; if (j.acertos >= 12) j.fim = 'venceu'; else nova(); } else errar();
      };
      // no celular: as cinco teclas aparecem embaixo da tela, para tocar
      const caixa = i => ({ x: W/2 - 190 + i*80, y: H - 70, w: 60, h: 50 });
      // clique (ou toque) numa das caixas = aquela tecla; clique em qualquer outro lugar = J (botão esquerdo do mouse ataca, como no jogo)
      j.clique = (x, y) => {
        const i = teclas.findIndex((k, n) => { const b = caixa(n); return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h; });
        j.tecla(i >= 0 ? teclas[i] : 'j');
      };
      j.desenhar = ctx => {
        teclas.forEach((k, i) => { const b = caixa(i); ctx.fillStyle = '#16303d'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#c9d4d8'; ctx.font = '700 20px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k.toUpperCase(), b.x + b.w/2, b.y + 33); });
        ctx.fillStyle = j.flash > 0 ? j.corFlash : '#16303d'; ctx.fillRect(W/2 - 60, 50, 120, 120);
        ctx.fillStyle = '#fff'; ctx.font = '700 72px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(j.atual.toUpperCase(), W/2, 136);
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(W/2 - 120, 184, 240, 12);
        ctx.fillStyle = hex(cor); ctx.fillRect(W/2 - 120, 184, 240*Math.max(0, j.t/j.max), 12);
      };
      j.placar = () => `Acertos ${j.acertos}/12 · Erros ${j.erros}/3`;
      return j;
    },
  },

  berserk: {
    titulo: 'Treino: berserk',
    instrucoes: 'Deixe a fúria tomar conta! Aperte A e D alternando, o mais rápido que puder, para encher a barra de fúria antes que o tempo acabe. Ela esvazia sozinha se você parar.',
    criar(f, cor){
      const j = { furia: 0, t: 10, ultima: '' };
      j.atualizar = dt => { j.t -= dt; j.furia = Math.max(0, j.furia - (.3 - .15*f)*dt); if (j.t <= 0) j.fim = 'perdeu'; };
      j.tecla = k => {
        if ((k === 'a' || k === 'd') && k !== j.ultima) { j.ultima = k; j.furia += .065 + .015*f; if (j.furia >= 1) { j.furia = 1; j.fim = 'venceu'; } }
      };
      j.clique = () => j.tecla(j.ultima === 'a' ? 'd' : 'a');   // no celular: cada toque conta como a próxima tecla
      j.desenhar = ctx => {
        const tremor = j.furia*4*(Math.random() - .5);
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(120 + tremor, 170, 400, 34);
        ctx.fillStyle = hex(cor); ctx.fillRect(120 + tremor, 170, 400*j.furia, 34);
        ctx.fillStyle = '#fff'; ctx.font = '700 40px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(j.ultima === 'a' ? 'D!' : 'A!', W/2 + tremor, 130);
      };
      j.placar = () => `Fúria ${Math.round(j.furia*100)}% · Tempo ${Math.ceil(Math.max(0, j.t))} s`;
      return j;
    },
  },
  // ---------- pescaria no lago (src/sistemas/minigames.js: pescar) ----------
  // (PESCA_FOGE: chance de o peixe fugir antes de morder)
  // 1) espere a boia afundar e aperte na hora; 2) segure Espaço para subir a faixa verde e mantenha o peixe dentro dela até a barra encher.
  pesca: {
    titulo: 'Pescaria no lago',
    instrucoes: 'Espere a boia afundar e aperte Espaço (ou toque) na hora! (Muitas vezes o peixe só belisca a isca e foge: paciência.) Depois, segure Espaço para subir a faixa verde e solte para ela descer: mantenha o peixe dentro da faixa até a barra encher.',
    criar(f){
      const sorte = this.temVantagem('anzol'), sorteio = Math.random(), tipo = sorteio < (sorte ? .16 : .07) ? 'peixeDourado' : sorteio < (sorte ? .5 : .35) ? 'peixeGrande' : 'peixe';   // Anzol da sorte (Pescador)
      const forca = { peixe: 1, peixeGrande: 1.45, peixeDourado: 2.1 }[tipo];
      JOGOS.pesca.ultimo = tipo;
      // 75% das vezes o peixe só belisca a isca e foge (não dá para puxar); nas outras 25%, ele morde de verdade
      const j = { fase: 'espera', t: 1.6 + Math.random()*3, foge: Math.random() < PESCA_FOGE, peixeY: .5, alvo: .5, tAlvo: 0, caixa: .45, vCaixa: 0, alt: .26 + .08*f, prog: .3, segura: false, msg: '' };
      j.atualizar = dt => {
        if (j.fase === 'espera') { j.t -= dt; if (j.t <= 0) { if (j.foge) { j.msg = 'O peixe beliscou a isca e fugiu...'; j.fim = 'perdeu'; som('agua'); } else { j.fase = 'mordeu'; j.t = .75; som('pulo'); } } return; }
        if (j.fase === 'mordeu') { j.t -= dt; if (j.t <= 0) { j.msg = 'O peixe escapou...'; j.fim = 'perdeu'; } return; }
        // puxando: o peixe nada para cima e para baixo; a faixa sobe enquanto segura e cai quando solta
        j.tAlvo -= dt; if (j.tAlvo <= 0) { j.alvo = Math.random(); j.tAlvo = (.6 + Math.random()*1.2)/forca; }
        j.peixeY += (j.alvo - j.peixeY)*Math.min(1, dt*1.6*forca);
        j.vCaixa += (j.segura ? -2.6 : 2.2)*dt; j.vCaixa *= Math.pow(.25, dt); j.caixa += j.vCaixa*dt;
        if (j.caixa < 0) { j.caixa = 0; j.vCaixa = 0; } if (j.caixa > 1 - j.alt) { j.caixa = 1 - j.alt; j.vCaixa = 0; }
        const dentro = j.peixeY >= j.caixa && j.peixeY <= j.caixa + j.alt;
        j.prog += (dentro ? .32 : -.22/(1 + f))*dt;
        if (j.prog >= 1) j.fim = 'venceu'; else if (j.prog <= 0) { j.msg = 'A linha arrebentou!'; j.fim = 'perdeu'; }
      };
      j.tecla = (k, solta) => {
        if (k !== ' ' && k !== 'clique') return;
        if (j.fase === 'espera' && !solta) { j.msg = 'Cedo demais! O peixe fugiu.'; j.fim = 'perdeu'; return; }
        if (j.fase === 'mordeu' && !solta) { j.fase = 'puxando'; j.segura = true; som('acerto'); return; }
        if (j.fase === 'puxando') j.segura = !solta;
      };
      j.solta = k => j.tecla(k, true);
      j.clique = () => j.tecla('clique');
      j.cliqueSolto = () => j.tecla('clique', true);
      j.desenhar = ctx => {
        // lago com a boia
        ctx.fillStyle = '#1d5f86'; ctx.fillRect(40, 60, 360, 300);
        ctx.fillStyle = '#2b7aa8'; for (let i = 0; i < 6; i++) ctx.fillRect(60 + ((i*67 + performance.now()/30) % 320), 90 + i*44, 26, 3);
        const ond = Math.sin(performance.now()/300)*3, afunda = j.fase === 'mordeu' ? 10 : 0;
        ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(40, 60); ctx.lineTo(220, 200 + ond + afunda); ctx.stroke();
        ctx.fillStyle = '#f04646'; ctx.beginPath(); ctx.arc(220, 200 + ond + afunda, 9, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(220, 200 + ond + afunda, 9, 0, Math.PI); ctx.fill();
        if (j.fase === 'mordeu') { ctx.fillStyle = '#ffd34d'; ctx.font = '700 46px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 220, 160); }
        if (j.fase === 'espera') { ctx.fillStyle = '#c9d4d8'; ctx.font = '16px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Esperando o peixe morder...', 220, 330); }
        // barra de puxar
        const bx = 470, by = 50, bh = 300;
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(bx, by, 50, bh);
        if (j.fase === 'puxando') {
          ctx.fillStyle = '#4dff7c66'; ctx.fillRect(bx + 3, by + j.caixa*bh, 44, j.alt*bh);
          const iy = by + j.peixeY*bh; ctx.fillStyle = tipo === 'peixeDourado' ? '#ffd34d' : tipo === 'peixeGrande' ? '#9db86a' : '#7fb4dc';
          ctx.beginPath(); ctx.ellipse(bx + 25, iy, 14, 7, 0, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx + 37, iy); ctx.lineTo(bx + 46, iy - 6); ctx.lineTo(bx + 46, iy + 6); ctx.fill();
        }
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(bx + 60, by, 12, bh); ctx.fillStyle = '#ffd34d'; ctx.fillRect(bx + 60, by + bh*(1 - Math.max(0, j.prog)), 12, bh*Math.max(0, j.prog));
        if (j.fim === 'perdeu' && j.msg) { ctx.fillStyle = '#ff8f8f'; ctx.font = '700 20px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(j.msg, 220, 40); }
      };
      j.placar = () => j.fase === 'puxando' ? 'Puxe! Segure Espaço para subir a faixa' : j.fase === 'mordeu' ? 'AGORA!' : 'Paciência...';
      return j;
    },
  },
  // ---------- festival da vila (3 rodadas; r = rodada, de 1 a 3) ----------
  bebida: {
    titulo: 'Festival: competição de bebidas',
    instrucoes: 'Beba sem cair! O copo balança cada vez mais: segure o marcador dentro da faixa verde com A e D (ou tocando nos lados da tela) até o tempo acabar.',
    criar(f, cor, r = 1){
      const j = { pos: .5, vel: 0, t: 6 + r*2, fora: 0, limiteFora: 3 - r*.4, larg: .42 - r*.05, empurra: 0, tEmp: 0, esq: false, dir: false };
      j.atualizar = dt => {
        j.t -= dt; j.tEmp -= dt;
        if (j.tEmp <= 0) { j.tEmp = .5 + Math.random()*.6; j.empurra = (Math.random() - .5)*(.7 + r*.35); }   // o "porre" empurra para um lado
        const controle = (j.dir ? 1 : 0) - (j.esq ? 1 : 0);
        j.vel += (j.empurra + controle*1.75)*dt;   // controle mais leve: um pouco mais difícil
        j.vel *= Math.pow(.15, dt); j.pos += j.vel*dt;
        if (j.pos < 0) { j.pos = 0; j.vel = 0; } if (j.pos > 1) { j.pos = 1; j.vel = 0; }
        if (Math.abs(j.pos - .5) > j.larg/2) { j.fora += dt; if (j.fora >= j.limiteFora) j.fim = 'perdeu'; }
        else j.fora = Math.max(0, j.fora - dt*.6);   // dentro da faixa, a tontura passa devagar
        if (j.t <= 0 && !j.fim) j.fim = 'venceu';
      };
      j.tecla = (k, solta) => { if (k === 'a' || k === 'ArrowLeft') j.esq = !solta; if (k === 'd' || k === 'ArrowRight') j.dir = !solta; };
      j.solta = k => j.tecla(k, true);
      j.clique = x => { if (x < W/2) { j.esq = true; j.dir = false; } else { j.dir = true; j.esq = false; } setTimeout(() => { j.esq = j.dir = false; }, 160); };
      j.desenhar = ctx => {
        const x0 = 70, L = 500, y = 200, balanco = Math.sin(performance.now()/200)*r*2;
        ctx.save(); ctx.translate(W/2, y); ctx.rotate((j.pos - .5)*.25); ctx.translate(-W/2, -y);
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(x0, y - 16, L, 32);
        ctx.fillStyle = '#4dff7c55'; ctx.fillRect(x0 + (.5 - j.larg/2)*L, y - 16, j.larg*L, 32);
        ctx.restore();
        // caneca no marcador
        const mx = x0 + j.pos*L;
        ctx.fillStyle = '#d9a25c'; ctx.fillRect(mx - 14, y - 60 + balanco, 28, 34); ctx.fillStyle = '#fff8e8'; ctx.fillRect(mx - 14, y - 64 + balanco, 28, 8);
        ctx.strokeStyle = '#b07a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(mx + 16, y - 44 + balanco, 8, -1.4, 1.4); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, y - 24, 4, 48);
        ctx.fillStyle = '#0a1a21'; ctx.fillRect(x0, y + 40, L, 8); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x0, y + 40, L*Math.min(1, j.fora/j.limiteFora), 8);
        ctx.fillStyle = '#c9d4d8'; ctx.font = '14px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('tontura', W/2, y + 66);
      };
      j.placar = () => `Rodada ${r} de 3 · Tempo ${Math.ceil(Math.max(0, j.t))} s`;
      return j;
    },
  },

  tiro: {
    titulo: 'Festival: tiro ao alvo',
    instrucoes: 'Um alvo aparece na tela: clique (ou toque) nele o mais rápido que puder, antes que ele suma. Errar o clique ou deixar o alvo sumir conta como erro; 3 erros e você perde.',
    criar(f, cor, r = 1){
      const meta = 6 + r*2, vida = 1.25 - r*.22, raio = 30 - r*5;
      const j = { acertos: 0, erros: 0, alvo: null, espera: .5, flash: 0, corFlash: '' };
      const novo = () => { j.alvo = { x: 60 + Math.random()*(W - 120), y: 60 + Math.random()*(H - 120), t: vida }; };
      const errar = () => { j.erros++; j.flash = .25; j.corFlash = '#ff4d6d'; if (j.erros >= 3) j.fim = 'perdeu'; };
      j.atualizar = dt => {
        j.flash -= dt;
        if (!j.alvo) { j.espera -= dt; if (j.espera <= 0) novo(); return; }
        j.alvo.t -= dt;
        if (j.alvo.t <= 0) { j.alvo = null; j.espera = .3; errar(); }
      };
      j.clique = (x, y) => {
        if (!j.alvo) return;
        if (Math.hypot(x - j.alvo.x, y - j.alvo.y) <= raio) {
          j.acertos++; j.alvo = null; j.espera = .15 + Math.random()*.35; j.flash = .12; j.corFlash = '#4dff7c';
          if (j.acertos >= meta) j.fim = 'venceu';
        } else errar();
      };
      j.tecla = () => {};
      j.desenhar = ctx => {
        if (j.flash > 0) { ctx.strokeStyle = j.corFlash; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6); }
        const a = j.alvo; if (!a) return;
        const k = Math.max(.35, a.t/vida);
        for (const [rr, c] of [[1, '#f0f0f0'], [.72, '#dc3232'], [.46, '#f0f0f0'], [.22, '#dc3232']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(a.x, a.y, raio*rr, 0, Math.PI*2); ctx.fill(); }
        ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(a.x, a.y, raio + 6, -Math.PI/2, -Math.PI/2 + Math.PI*2*k); ctx.stroke();
      };
      j.placar = () => `Rodada ${r} de 3 · Acertos ${j.acertos}/${meta} · Erros ${j.erros}/3`;
      return j;
    },
  },

  // 2ª temporada: jogar a água do balde nas chamas da casa (src/sistemas/temporada2.js)
  apagarFogo: {
    titulo: 'Apagar o incêndio',
    instrucoes: 'As chamas aparecem nas janelas e no telhado. Clique (ou toque) nelas para jogar água. Apague 8 chamas; se 3 crescerem demais, o fogo se espalha e você tenta de novo.',
    criar(f){
      const meta = 8, vida = 1.6 + f*.6, raio = 26 + f*6;
      const pontos = [[170, 150], [250, 150], [390, 150], [470, 150], [215, 240], [425, 240], [320, 95], [250, 72], [390, 72], [320, 175]];
      const j = { apagadas: 0, erros: 0, chamas: [], espera: .4, respingos: [], flash: 0 };
      const nova = () => { const livres = pontos.filter(([x, y]) => !j.chamas.some(c => c.x === x && c.y === y)); const [x, y] = livres[Math.floor(Math.random()*livres.length)]; j.chamas.push({ x, y, t: vida, cresce: 0 }); };
      j.atualizar = dt => {
        j.flash -= dt; j.espera -= dt;
        if (j.espera <= 0 && j.chamas.length < 3) { nova(); j.espera = .55 + Math.random()*.5; }
        for (const c of j.chamas) { c.t -= dt; c.cresce = 1 - c.t/vida; }
        const perdidas = j.chamas.filter(c => c.t <= 0); j.chamas = j.chamas.filter(c => c.t > 0);
        for (const _ of perdidas) { j.erros++; j.flash = .25; if (j.erros >= 3) j.fim = 'perdeu'; }
        for (const r of j.respingos) r.t -= dt; j.respingos = j.respingos.filter(r => r.t > 0);
      };
      j.clique = (x, y) => {
        j.respingos.push({ x, y, t: .35 });
        const c = j.chamas.find(o => Math.hypot(x - o.x, y - o.y) <= raio*(1 + o.cresce*.5));
        if (!c) return;
        j.chamas = j.chamas.filter(o => o !== c); j.apagadas++;
        if (j.apagadas >= meta) j.fim = 'venceu';
      };
      j.tecla = () => {};
      j.desenhar = ctx => {
        ctx.fillStyle = '#2a1410'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#6a3a24'; ctx.fillRect(130, 120, 380, 200);                                         // parede
        ctx.fillStyle = '#4a2416'; ctx.beginPath(); ctx.moveTo(110, 125); ctx.lineTo(320, 40); ctx.lineTo(530, 125); ctx.fill();   // telhado
        ctx.fillStyle = '#1a0e0a'; for (const [x, y] of [[170, 150], [250, 150], [390, 150], [470, 150]]) ctx.fillRect(x - 24, y - 22, 48, 44);   // janelas
        ctx.fillRect(295, 230, 50, 90);                                                                     // porta
        for (const c of j.chamas) {
          const k = 1 + c.cresce*.8, r = raio*k, osc = Math.sin(performance.now()/90 + c.x)*3;
          ctx.fillStyle = '#ff5a1a'; ctx.beginPath(); ctx.moveTo(c.x - r*.8, c.y + r*.5); ctx.quadraticCurveTo(c.x, c.y - r*1.6 + osc, c.x + r*.8, c.y + r*.5); ctx.fill();
          ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(c.x - r*.4, c.y + r*.5); ctx.quadraticCurveTo(c.x, c.y - r*.7 + osc, c.x + r*.4, c.y + r*.5); ctx.fill();
          ctx.strokeStyle = c.cresce > .65 ? '#ff4d6d' : '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, r + 8, -Math.PI/2, -Math.PI/2 + Math.PI*2*(1 - c.cresce)); ctx.stroke();
        }
        for (const r of j.respingos) { ctx.fillStyle = `rgba(110,190,255,${r.t/.35})`; for (let k = 0; k < 7; k++) { const a = k*0.9; ctx.beginPath(); ctx.arc(r.x + Math.cos(a)*(1 - r.t/.35)*26, r.y + Math.sin(a)*(1 - r.t/.35)*26, 4, 0, Math.PI*2); ctx.fill(); } }
        if (j.flash > 0) { ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6); }
      };
      j.placar = () => `Apagadas ${j.apagadas}/${meta} · O fogo se espalhou ${j.erros}/3`;
      return j;
    },
  },

  martelo: {
    titulo: 'Festival: martelo de força',
    instrucoes: 'O ponteiro corre pelo arco colorido. Aperte Espaço (ou clique) quando ele estiver no meio, na faixa verde: a pancada manda o peso até o sino. Acerte 2 de 3 marteladas.',
    criar(f, cor, r = 1){
      const larg = .23 - r*.025, vel = .9 + r*.27;   // faixa verde mais estreita e ponteiro mais rápido a cada rodada (já facilitado duas vezes: era .13 - r*.025 e 1.45 + r*.5, depois .2 - r*.025 e 1 + r*.3)
      const j = { ang: 0, dir: 1, batidas: 0, acertos: 0, subida: 0, alvoSub: 0, mostra: 0, msg: '' };
      j.atualizar = dt => {
        j.ang += j.dir*vel*dt; if (j.ang > 1) { j.ang = 1; j.dir = -1; } if (j.ang < 0) { j.ang = 0; j.dir = 1; }
        j.subida += (j.alvoSub - j.subida)*Math.min(1, dt*6); j.mostra -= dt;
        if (j.mostra <= 0) j.alvoSub = 0;
      };
      j.tecla = k => {
        if ((k !== ' ' && k !== 'clique') || j.mostra > 0) return;
        const erro = Math.abs(j.ang - .5);
        const forca = Math.max(.1, 1 - erro*2.2);
        j.batidas++; j.alvoSub = erro <= larg/2 ? 1 : forca*.8; j.mostra = .9;
        som('martelada'); if (erro <= larg/2) { j.acertos++; j.msg = 'DING!'; setTimeout(() => som('sino'), 250); } else j.msg = erro < .2 ? 'Quase!' : 'Fraco...';
        if (j.acertos >= 2) setTimeout(() => { j.fim = 'venceu'; }, 700);
        else if (j.batidas - j.acertos >= 2) setTimeout(() => { j.fim = 'perdeu'; }, 700);
      };
      j.clique = () => j.tecla('clique');
      j.desenhar = ctx => {
        // torre com o peso subindo até o sino
        const tx = 90, base = 330, topo = 60;
        ctx.fillStyle = '#f0ece0'; ctx.fillRect(tx - 6, topo, 12, base - topo);
        ['#4dc85a', '#96dc50', '#f0dc3c', '#fa9a32', '#f04646'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(tx - 4, base - (i + 1)*(base - topo)/5, 8, (base - topo)/5 - 2); });
        ctx.fillStyle = j.subida > .97 ? '#fff6a0' : '#e8c547'; ctx.beginPath(); ctx.arc(tx, topo - 10, 14, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#3c3c46'; ctx.fillRect(tx - 10, base - 10 - j.subida*(base - topo - 10), 20, 12);
        // arco colorido (semicírculo) com o ponteiro
        const cx = 390, cy = 270, R = 150;
        const faixas = [[0, .3, '#f04646'], [.3, .5 - larg/2, '#f0dc3c'], [.5 - larg/2, .5 + larg/2, '#4dc85a'], [.5 + larg/2, .7, '#f0dc3c'], [.7, 1, '#f04646']];
        for (const [a0, a1, c] of faixas) { ctx.strokeStyle = c; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI + a0*Math.PI, Math.PI + a1*Math.PI); ctx.stroke(); }
        const a = Math.PI + j.ang*Math.PI;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a)*(R + 22), cy + Math.sin(a)*(R + 22)); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI*2); ctx.fill();
        if (j.mostra > 0) { ctx.fillStyle = j.msg === 'DING!' ? '#4dff7c' : '#ffd34d'; ctx.font = '700 30px "Chakra Petch", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(j.msg, cx, cy - R - 30); }
      };
      j.placar = () => `Rodada ${r} de 3 · Acertos ${j.acertos}/2 · Marteladas ${j.batidas}/3`;
      return j;
    },
  },
};

// Receitas da fogueira (a primeira que der certo aparece no menu da fogueira)
export const RECEITAS = [
  { faz: 'douradoAssado', usa: ['peixeDourado'] },
  { faz: 'sanduichePeixe', usa: ['peixe', 'pao'] },
  { faz: 'ensopado', usa: ['peixeGrande'] },
  { faz: 'peixeAssado', usa: ['peixe'] },
];

export const sistemaMinigames = {
  // Abre o minigame e devolve uma Promise: true se o herói aprendeu, false se desistiu.
  // opcoes.rodada: festival (1 a 3). Aí não tem "tentar de novo": devolve true (venceu), false (perdeu) ou null (desistiu antes de jogar).
  abrirMinigame(tipo, opcoes = {}){
    const remoto = this.pedirAoConvidado && this.pedirAoConvidado('mg', { tipo, opcoes });   // Normal online: o treino abre na tela do convidado
    if (remoto) return remoto;
    const def = JOGOS[tipo], I = this.h.I, f = facilidade(I), cor = this.corSenkai, rodada = opcoes.rodada;
    const cv = $('mgCanvas'), ctx = cv.getContext('2d');
    this.minigameAberto = true; this.inicioMenu = performance.now();
    if (!this.onlineNormal) this.scene.pause();   // (no Normal online o jogo não para para os outros)
    $('mgTitulo').textContent = def.titulo;
    $('mgTexto').textContent = this.modoCelular ? paraToque(def.instrucoes) : def.instrucoes;
    $('mgInt').textContent = tipo === 'pesca' ? `Pescados até agora: ${this.peixesPescados || 0}` : rodada ? `Rodada ${rodada} de 3` : `Inteligência ${I}: ${f >= .7 ? 'treino fácil' : f >= .4 ? 'treino médio' : 'treino difícil'}`;
    $('minigame').classList.add('on'); tocarMusica('treino');
    $('mgFechar').textContent = rodada ? 'Desistir' : tipo === 'pesca' ? 'Parar de pescar' : 'Sair do treino';
    return new Promise(ok => {
      let jogo = null, ultimo = 0, raf = 0, resultado = null;
      const mostrar = (titulo, botoes) => {
        $('mgMsg').innerHTML = `<b>${titulo}</b>`; $('mgBotoes').innerHTML = '';
        for (const [txt, fn] of botoes) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = txt; b.onclick = fn; $('mgBotoes').appendChild(b); }
        $('mgPainel').classList.add('on');
      };
      let jogou = false;
      const comecar = () => { $('mgPainel').classList.remove('on'); jogo = def.criar(f, cor, rodada); ultimo = performance.now(); resultado = null; jogou = true; };
      const fechar = venceu => {
        cancelAnimationFrame(raf); if (this.transmitirMinigame) this.transmitirMinigame(null); window.removeEventListener('keydown', teclado, true); window.removeEventListener('keyup', soltar, true); cv.onpointerdown = null; cv.onpointerup = null;
        $('minigame').classList.remove('on'); this.minigameAberto = false; this.fecharMinigame = null;
        const pausa = (performance.now() - this.inicioMenu)/1000;
        if (!this.onlineNormal) { this.p.ultimoCombate += pausa; this.p.ultimoDano += pausa; }
        this.input.keyboard.resetKeys(); this.scene.resume();
        ok(rodada && !jogou ? null : venceu && tipo === 'pesca' ? (JOGOS.pesca.ultimo || 'peixe') : venceu);   // pescaria: devolve o peixe (no online, vem da tela do convidado)
      };
      this.fecharMinigame = () => fechar(false);
      const soltar = ev => { if (jogo && jogo.solta && !jogo.fim) { const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; jogo.solta(k); } };
      const teclado = ev => {
        if (ev.key === 'Escape') return;   // o Esc é tratado pela página (main.js) e fecha o minigame
        ev.preventDefault(); ev.stopPropagation();
        const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
        if (jogo && jogo.fim === 'venceu') { if (k === ' ' || k === 'Enter') fechar(true); return; }
        if (jogo && jogo.fim && rodada) { if (k === ' ' || k === 'Enter') fechar(jogo.fim === 'venceu'); return; }   // festival: segue para a próxima rodada
        if (!jogo || jogo.fim === 'perdeu') { if (k === ' ' || k === 'Enter') comecar(); return; }   // começar, ou tentar de novo
        if (!ev.repeat && !jogo.fim) jogo.tecla(k);
      };
      window.addEventListener('keydown', teclado, true); window.addEventListener('keyup', soltar, true);
      cv.onpointerup = () => { if (jogo && !jogo.fim && jogo.cliqueSolto) jogo.cliqueSolto(); };
      cv.onpointerdown = ev => {
        if (!jogo || jogo.fim || ev.button === 2) return;   // (o botão direito não conta)
        const r = cv.getBoundingClientRect(); jogo.clique((ev.clientX - r.left)/r.width*W, (ev.clientY - r.top)/r.height*H);
      };
      const quadro = agora => {
        raf = requestAnimationFrame(quadro);
        ctx.fillStyle = '#0d1b23'; ctx.fillRect(0, 0, W, H);
        if (!jogo) return;
        const dt = Math.min(.05, (agora - ultimo)/1000); ultimo = agora;
        if (!jogo.fim) jogo.atualizar(dt);
        jogo.desenhar(ctx);
        ctx.fillStyle = '#e8f4ff'; ctx.font = '700 16px "Chakra Petch", sans-serif'; ctx.textAlign = 'left'; ctx.fillText(jogo.placar(), 14, 24);
        if (this.transmitirMinigame) this.transmitirMinigame(cv, def.titulo, agora);   // Normal online: os outros assistem
        if (jogo.fim && !resultado) {
          resultado = jogo.fim; som(resultado === 'venceu' ? 'certo' : 'falhou');
          if (rodada) mostrar(resultado === 'venceu' ? `Rodada ${rodada} vencida!` : `Você perdeu na rodada ${rodada}.`, [['Continuar (Espaço)', () => fechar(resultado === 'venceu')]]);
          else if (resultado === 'venceu') mostrar('Você conseguiu!', [['Continuar', () => fechar(true)]]);
          else mostrar('Não foi dessa vez...', [['Tentar de novo (Espaço)', comecar], ['Sair', () => fechar(false)]]);
          jogo.fim = resultado;
        }
      };
      // tela inicial: instruções e botão de começar
      mostrar('Pronto?', [['Começar (Espaço)', comecar], ['Sair', () => fechar(false)]]);
      raf = requestAnimationFrame(quadro);
    });
  },

  // ---------- pescaria e comidas ----------
  async pescar(){
    if (!this.sabePescar()) { this.texto(this.p.x, this.p.y - 60, 'Você não sabe pescar... o Pescador pode te ensinar', '#9fb8bf'); return; }   // (aprende na missão dos lobos)
    if (this.mochila.length >= this.capMochila() && !this.itens.some(i => !i)) { this.faixa('Sua barra e a mochila estão cheias. Guarde algo no baú da vila.', 3500); return; }
    const idx = this.jogAtivo;   // (com vários jogadores, o peixe vai para quem pescou, mesmo que outro esteja ativo quando o minigame acabar)
    const peixe = await this.abrirMinigame('pesca');
    if (!peixe) return;
    const id = ITENS[peixe] ? peixe : 'peixe';
    if (this.jogadores && idx != null && this.jogAtivo !== idx) { this.comJogador(idx, () => this.pescou(id)); return; }
    this.pescou(id);
  },

  pescou(id){
    const it = ITENS[id];
    this.receberItem(id, true); this.desenharItens();
    this.peixesPescados = (this.peixesPescados || 0) + 1;
    this.texto(this.p.x, this.p.y - 60, `Pescou: ${it.nome}!`, id === 'peixeDourado' ? '#ffd34d' : '#9fe0ff'); som(id === 'peixeDourado' ? 'conquista' : 'moeda');
    if (id === 'peixeDourado') this.faixa('Um peixe dourado! Vale uma fortuna... ou um prato especial na fogueira.', 4000);
    this.salvar && this.salvar();
  },

  // Fogueira: descansar ou cozinhar (quando há o que cozinhar).
  menuFogueira(alvo){
    const receitas = this.receitasPossiveis();
    if (!receitas.length) { this.descansar(alvo); return; }
    const ops = ['Descansar', ...receitas.map(r => `Cozinhar: ${ITENS[r.faz].nome} (${r.usa.map(u => ITENS[u].nome).join(' + ')})`), 'Nada'];
    // Normal online: o menu de um convidado abre na tela DELE; aqui só se espera a resposta
    const remoto = this.pedirAoConvidado && this.pedirAoConvidado('esc', { quem: 'Fogueira', texto: 'O que você quer fazer?', opcoes: ops });
    if (remoto) {
      const idx = this.jogAtivo;
      remoto.then(i => this.comJogador(idx, () => {
        if (i === 0) this.descansar(alvo);
        else if (receitas[i - 1]) this.cozinhar(receitas[i - 1], alvo);
      }));
      return;
    }
    this.rodarCena(async c => {
      const i = await c.escolha('Fogueira', 'O que você quer fazer?', ops);
      if (i === 0) { this.estado = 'jogando'; this.time.delayedCall(30, () => this.descansar(alvo)); return; }
      const r = receitas[i - 1]; if (!r) return;
      this.cozinhar(r, alvo);
      await c.espera(400);
    });
  },

  cozinhar(r, alvo){
    if (!this.receitasPossiveis().includes(r)) return;   // (os ingredientes podem ter sumido enquanto o menu estava aberto)
    for (const u of r.usa) this.tirarItem(u);
    this.receberItem(r.faz, true); this.desenharItens(); som('fogo');
    this.particulas.setParticleTint(0xffa040); this.particulas.explode(16, alvo.x, alvo.y - 20);
    this.texto(this.p.x, this.p.y - 60, `${ITENS[r.faz].nome}!`, '#ffd08a');
    this.salvar && this.salvar();
  },

  receitasPossiveis(){
    const tem = id => this.temItem(id), conta = id => this.itens.filter(i => i && i.id === id).length + this.mochila.filter(m => m === id).length;
    return RECEITAS.filter(r => r.usa.every(u => conta(u) >= r.usa.filter(x => x === u).length) && tem(r.usa[0]));
  },

};
