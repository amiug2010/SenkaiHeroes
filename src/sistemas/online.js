import { $ } from '../util.js';
import { T, ARENA_COGUMELO as A } from '../mundo/constantes.js';
import { som } from '../audio/efeitos.js';
import { HEROIS, COR_SENKAI, SENKAI_DE } from '../dados/herois.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';
import { ITENS } from './missoes.js';
import { ARMADURAS } from './equipamentos.js';
import { ARMA_DO_HEROI } from './portais.js';
import { meuId, ouvirPos, ouvirDano, enviarPos, enviarDano, limparDano, mudarInfo, ganhouRodada } from '../nuvem/online.js';
import { souAnfitriao, sairDaSalaOnline } from '../ui/salaOnline.js';

// PvP online (até 5 pessoas, todos contra todos) na arena do porão das raízes.
// Cada computador controla só o próprio herói e manda a posição ~10 vezes por segundo (src/nuvem/online.js).
// Os outros aparecem como "fantasmas" (boneco + alvo invisível do tipo 'pvpAlvo', como no PvP presencial):
// quando um golpe acerta o alvo de alguém, o dano é enviado para essa pessoa, e é ela quem desconta da própria vida.
// Quem cai assiste ao resto; quando sobra um, o anfitrião declara o vencedor e pode começar outra rodada.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

const ENVIO = .1;   // segundos entre um envio de posição e outro

// quem está na sala há mais tempo (o anfitrião) e o primeiro que ainda está conectado
const anfitriaoOnline = O => { const j = O.jogadoresAgora || O.jogadores; return Object.keys(j).sort((a, b) => (j[a].entrou || 0) - (j[b].entrou || 0))[0]; };
const primeiroAtivo = O => { const j = O.jogadoresAgora || O.jogadores; return Object.keys(j).filter(id => id === meuId || (O.remotos[id] && !O.remotos[id].saiu)).sort((a, b) => (j[a].entrou || 0) - (j[b].entrou || 0))[0]; };

export const sistemaOnline = {
  iniciarOnline(){
    const O = this.onlineDados; O.remotos = {}; O.morto = false; O.t = 0; O.tEnvio = 0; O.fim = false; O.solta = [];
    this.modoPvp = true; $('palco').classList.add('pvp'); this.tutorial = 3; this.senkai = this.dash = this.cura = true; this.tecnica = true; this.dashCortante = true;
    this.desabar(true);
    for (const e of [...this.inimigos]) { if (e.boneco) e.boneco.destruir(); e.s.destroy(); e.sb.destroy(); }
    this.inimigos = [];
    $('missao').textContent = ''; this.hud('missaoVila', 't', '');
    const id = ARMA_DO_HEROI[this.heroiId];
    if (ARMADURAS[id]) { this.ganharArmadura(id); this.vestido[ARMADURAS[id].parte] = id; } else if (id && ITENS[id]) this.receberItem(id, true);
    if (this.heroiId === 'gatovei' && !this.temItem('superball')) this.receberItem('superball', true);
    this.receberItem('cookie', true); this.desenharItens();
    this.p.vida = this.h.vida; this.p.sk = this.h.sk;
    // arena: cada um num ponto do círculo
    const C = A.centro, ids = Object.keys(O.jogadores).sort(), n = ids.length;
    this.irParaArea('arenaCogumelo', C.x*T, C.y*T); this.montarArenaCogumelo();
    const lugar = i => { const a = i/n*Math.PI*2 + Math.PI; return [C.x*T + 16 + Math.cos(a)*7*T, C.y*T + 16 + Math.sin(a)*6*T]; };
    ids.forEach((jid, i) => {
      const [x, y] = lugar(i), j = O.jogadores[jid];
      if (jid === meuId) { this.p.x = x; this.p.y = y; this.p.ang = Math.atan2(C.y*T - y, C.x*T - x); this.boneco.c.setPosition(x, y); return; }
      const heroi = HEROIS[j.heroi] ? j.heroi : 'xeno';
      const b = new HeroiSprite(this, heroi, x, y, COR_SENKAI[SENKAI_DE[heroi]]);
      const e = this.adicionarInimigo('pvpAlvo', 'arenaCogumelo', x, y);
      e.s.setAlpha(0); e.sb.setVisible(false); e.semContato = true; e.semRespawn = true; e.semXp = true; e.onlineId = jid;
      const nome = this.add.text(x, y - 62, j.nome, { fontFamily: 'sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#ffe9a8', stroke: '#0b141a', strokeThickness: 3 }).setOrigin(.5).setDepth(95000);
      O.remotos[jid] = { id: jid, heroi, b, e, nome, x, y, alvoX: x, alvoY: y, ang: 0, anda: 0, golpe: 0, vida: HEROIS[heroi].vida, max: HEROIS[heroi].vida, morto: false, visto: this.agora || 0, bola: null };
    });
    this.gOnline = this.add.graphics().setDepth(90001);
    this.cameras.main.startFollow(this.boneco.c, true, .12, .12);
    // rede: posições dos outros e golpes recebidos
    O.solta.push(ouvirPos(O.cod, pos => this.posOnline(pos)));
    limparDano(O.cod).then(() => O.solta.push(ouvirDano(O.cod, ev => this.danoOnline(ev))));
    // aba em segundo plano: o jogo para de desenhar, mas a posição continua indo (uma vez por segundo), para ninguém achar que você saiu
    O.intervalo = setInterval(() => { if ((document.hidden || this.pausado) && this.onlineDados === O) this.enviarEstadoOnline(); }, 1000);
    // aba em segundo plano: o navegador para de desenhar o jogo, então um "relógio" num Web Worker (que não é congelado) continua rodando a luta
    try {
      O.relogio = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })));
      O.relogio.onmessage = () => { if (document.hidden && this.onlineDados === O && this.sys.isActive()) this.game.loop.tick(); };
    } catch {}
    this.events.once('shutdown', () => { clearInterval(O.intervalo); if (O.relogio) O.relogio.terminate(); O.solta.forEach(f => { try { f(); } catch {} }); O.solta = []; });
    // contagem: todos parados por 3 segundos
    this.p.tAtordoado = 3.4; this.p.invul = 3.4;
    this.faixa(`PvP online, rodada ${O.rodada}: ${n} jogadores, todos contra todos! Quem ficar de pé vence.`, 4000);
    ['3', '2', '1'].forEach((t, i) => this.time.delayedCall(300 + i*1000, () => { this.textoGrande(t); som('aviso'); }));
    this.time.delayedCall(3300, () => { this.textoGrande('LUTEM!'); som('rugido'); });
  },

  // posições recebidas
  posOnline(pos){
    const O = this.onlineDados; if (!O || !O.remotos) return;
    for (const [jid, s] of Object.entries(pos)) {
      const R = O.remotos[jid]; if (!R || !s || s.r !== O.rodada) continue;
      R.alvoX = s.x; R.alvoY = s.y; R.ang = s.a; R.anda = s.m; R.golpe = s.g; R.vida = s.v; R.max = s.mx || R.max; R.arma = s.w || null;
      R.bola = s.b || null; R.barreira = s.bk || null; R.visto = this.agora; R.recebeu = true;
      if (s.k && !R.morto) { R.morto = true; this.texto(R.x, R.y - 70, `${O.jogadores[jid] ? O.jogadores[jid].nome : 'Alguém'} caiu!`, '#ff8f8f'); som('tumulo'); }
    }
  },

  // um golpe nosso acertou o alvo de outra pessoa: manda o dano para ela
  golpeOnline(e, dano, txt, cor){
    const O = this.onlineDados, R = O && O.remotos[e.onlineId];
    if (!R || R.morto || O.fim) return;
    this.texto(e.x, e.y - 48, txt, cor); som('acerto');
    enviarDano(O.cod, e.onlineId, dano);
  },

  // levamos um golpe de alguém
  danoOnline(ev){
    const O = this.onlineDados; if (!O || O.morto || O.fim || this.p.morto) return;
    const R = O.remotos[ev.de];
    if (R && R.saiu) return;   // quem desconectou já foi eliminado
    if (ev.veneno) { this.envenenar(ev.veneno, ev.dps || 2); if (!(ev.d > 0)) return; }   // adaga venenosa de outro jogador
    this.tomarDano(Math.max(1, Math.round(ev.d)), R ? R.e : null);
  },

  // a nossa vida acabou: vira espectador
  morriOnline(desistiu){
    const O = this.onlineDados; if (O.morto) return;
    O.morto = true; this.p.morto = true; this.p.vida = 0;
    this.tweens.add({ targets: this.boneco.c, angle: 90, alpha: .55, duration: 400 });
    som('morte'); this.cameras.main.shake(300, .01);
    this.faixa(desistiu ? 'Você desistiu. Assistindo ao resto da luta...' : 'Você caiu! Assistindo ao resto da luta...', 4000);
    this.enviarEstadoOnline();
  },
  desistirOnline(){ const O = this.onlineDados; if (!O || O.morto || O.fim) return; this.morriOnline(true); },

  enviarEstadoOnline(){
    const O = this.onlineDados, p = this.p, item = this.itemEquipado(), b = this.bolaFora;
    enviarPos(O.cod, { r: O.rodada, x: Math.round(p.x), y: Math.round(p.y), a: Math.round(p.ang*100)/100, m: this._anda ? 1 : 0, g: p.golpe > 0 ? 1 : 0,
      v: Math.max(0, Math.round(p.vida)), mx: this.h.vida, k: O.morto ? 1 : 0, w: item && item.arma ? item.id : 0, b: b && b.x !== undefined ? [Math.round(b.x), Math.round(b.y)] : 0, bk: this.barreiraK ? [Math.round(this.barreiraK.x), Math.round(this.barreiraK.y), Math.round(this.barreiraK.t*10)/10] : 0 });
  },

  // a cada quadro (também durante a contagem)
  atualizarOnline(dt){
    const O = this.onlineDados; if (!O || !O.remotos) return;
    O.t += dt; O.tEnvio -= dt;
    if (O.tEnvio <= 0) { O.tEnvio = ENVIO; this.enviarEstadoOnline(); }
    const g = this.gOnline; g.clear();
    for (const R of Object.values(O.remotos)) {
      // some quem saiu da sala ou parou de mandar posição
      const sumiu = this.agora - R.visto > (R.recebeu ? 8 : 20) && O.t > 8;   // sem notícias há muito tempo: a internet ou o site dele caiu
      if (sumiu && !R.morto) { R.morto = true; R.saiu = true; this.desconectouOnline(R.id); }
      R.x += (R.alvoX - R.x)*Math.min(1, dt*12); R.y += (R.alvoY - R.y)*Math.min(1, dt*12);
      R.b.c.setPosition(R.x, R.y).setDepth(R.y).setVisible(!R.saiu);
      if (R.morto) { R.b.c.setAngle(90).setAlpha(.55); R.e.s.setVisible(false); R.nome.setVisible(!R.saiu).setPosition(R.x, R.y - 40); }
      else {
        R.b.atualizar(dt, { anda: !!R.anda, vel: 120, ang: R.ang, golpe: R.golpe ? .5 : -1, arma: R.arma ? ITENS[R.arma] : null });
        R.e.x = R.x; R.e.y = R.y; R.e.vida = R.e.max = 9999; R.e.kx = R.e.ky = 0; R.e.tStun = 0; R.e.veneno = 0; R.e.s.setVisible(true);
        R.nome.setPosition(R.x, R.y - 62);
        const f = Math.max(0, R.vida/(R.max || 100)), by = R.y - 54;
        g.fillStyle(0x0b141a, .85).fillRect(R.x - 17, by, 34, 6).fillStyle(f > .35 ? 0x6bd66b : 0xff6b6b, 1).fillRect(R.x - 16, by + 1, 32*f, 4);
      }
      // barreira de um Kaiser de outro jogador: encostar nela prende o nosso herói até ela sumir
      if (R.barreira && !R.morto && !O.morto && !this.p.morto && Math.hypot(this.p.x - R.barreira[0], (this.p.y - R.barreira[1])/.8) < 78 + this.p.r) {
        if (!(this.p.tAtordoado > 0)) { this.texto(this.p.x, this.p.y - 60, 'Preso!', '#4dff7c'); som('bloqueado'); }
        this.p.tAtordoado = Math.max(this.p.tAtordoado || 0, Math.min(.3, R.barreira[2] || .3)); this.p.dashT = 0; this.p.kx = this.p.ky = 0;
      }
      if (R.barreira && !R.morto) g.lineStyle(7, 0x4dff7c, .55).strokeEllipse(R.barreira[0], R.barreira[1], 156, 125).lineStyle(2, 0xffffff, .6).strokeEllipse(R.barreira[0], R.barreira[1], 156, 125);   // barreira do Kaiser de outro jogador
      if (R.bola && !R.morto) g.fillStyle(0xd63434, 1).fillCircle(R.bola[0], R.bola[1], 7).lineStyle(2, 0x2a0a0a, 1).strokeCircle(R.bola[0], R.bola[1], 7);
    }
    // espectador: a câmera acompanha alguém ainda de pé
    if (O.morto && !O.fim) {
      const vivo = Object.values(O.remotos).find(R => !R.morto);
      if (vivo && O.seguindo !== vivo.id) { O.seguindo = vivo.id; this.cameras.main.startFollow(vivo.b.c, true, .08, .08); }
    }
    // o anfitrião declara o fim da rodada quando sobra um (ou ninguém)
    // (se o anfitrião sumiu sem sair da sala, quem chegou primeiro entre os que sobraram faz esse papel)
    const anfSumiu = Object.values(O.remotos).some(R => R.saiu && R.id === anfitriaoOnline(O)) ;
    if (!O.fim && !O.fimPedido && O.t > 5 && (souAnfitriao() || anfitriaoOnline(O) === meuId || (anfSumiu && primeiroAtivo(O) === meuId))) {
      const vivos = Object.values(O.remotos).filter(R => !R.morto).map(R => R.id);
      if (!O.morto) vivos.push(meuId);
      if (vivos.length <= 1) {
        O.fimPedido = true;
        const venc = vivos[0] || null;
        if (venc) ganhouRodada(O.cod, venc);
        mudarInfo(O.cod, { estado: 'fim', vencedor: venc });
      }
    }
  },

  // a lista de jogadores da sala mudou (alguém saiu no meio da luta)
  jogadoresOnlineMudaram(jog){
    const O = this.onlineDados; if (!O || !O.remotos) return;
    for (const R of Object.values(O.remotos)) if (!jog[R.id] && !R.saiu) {
      const desistiu = R.morto;   // quem desiste avisa antes de sair (já chega como caído); quem some de repente desconectou
      R.morto = true; R.saiu = true;
      if (desistiu) this.faixa(`${O.jogadores[R.id] ? O.jogadores[R.id].nome : 'Alguém'} desistiu e saiu da sala.`, 2500);
      else this.desconectouOnline(R.id);
    }
    O.jogadoresAgora = jog;
  },

  // alguém caiu da internet (ou fechou o site) no meio da luta: essa pessoa morre; se sobrar só um de pé, ele vence
  desconectouOnline(jid){
    const O = this.onlineDados; if (!O || O.fim) return;
    const R = O.remotos[jid]; if (R) { R.morto = true; R.saiu = true; }
    const nome = (O.jogadores[jid] || {}).nome || 'Alguém';
    this.faixa(`${nome} desconectou e foi eliminado!`, 3000); som('aviso');
  },

  // fim da rodada (o anfitrião avisou quem venceu)
  fimRodadaOnline(info){
    const O = this.onlineDados; if (!O || O.fim) return;
    O.fim = true;
    const venc = info.vencedor, eu = venc === meuId, jog = O.jogadoresAgora || O.jogadores;
    const nome = venc ? (eu ? 'Você' : (jog[venc] || O.jogadores[venc] || {}).nome || 'Alguém') : 'Ninguém';
    if (info.desconectou) { this.faixa(`${info.desconectou} desconectou. A luta acabou!`, 3000); som('aviso'); }
    if (eu) { som('vitoria'); this.particulas.setParticleTint(0xffd34d); this.particulas.explode(30, this.p.x, this.p.y - 30); this.texto(this.p.x, this.p.y - 80, 'VENCEU!', '#ffd34d'); }
    this.time.delayedCall(1500, () => {
      $('fimTitulo').textContent = info.desconectou ? `${info.desconectou} desconectou. A luta acabou!` : venc ? `${nome} venceu a rodada ${O.rodada}!` : 'Empate!';
      const lista = Object.entries(jog).map(([id, j]) => `${j.nome}: ${j.vitorias || 0}`).join(' · ');
      $('fimDica').textContent = ''; $('fimMotivo').textContent = `Vitórias: ${lista}`;
      const anf = souAnfitriao();
      $('bDeNovo').textContent = anf ? 'Nova rodada' : 'Esperando o anfitrião...'; $('bDeNovo').disabled = !anf;
      $('bTrocar').textContent = 'Sair da sala';
      $('fim').classList.add('on');
    });
  },

  // botões da tela de fim, no online
  novaRodadaOnline(){ const O = this.onlineDados; if (!souAnfitriao()) return; $('bDeNovo').disabled = false; mudarInfo(O.cod, { estado: 'luta', rodada: O.rodada + 1, vencedor: null, desconectou: null }); },
  // sair da sala (pelo lobby ou pela tela de fim). No meio da luta, conta como desistência: os outros veem você sair e, se sobrar um, a rodada acaba.
  sairOnline(){ $('bDeNovo').disabled = false; const O = this.onlineDados; if (O && !O.morto && !O.fim) { O.morto = true; this.enviarEstadoOnline(); } sairDaSalaOnline(); },
};
