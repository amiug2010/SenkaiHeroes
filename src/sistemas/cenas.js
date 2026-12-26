import { $ } from '../util.js';
import { T, PORTAL_SUL, ROXA, ROXA_X0, ROXA_X1, MUNDO_W, MH, MH_ARCO, REINO, MUSEU, ESTRADA, ARENA_COGUMELO, CASA_INT, ALDEIA, PORTO, PORAO, BARREIRA } from '../mundo/constantes.js';
import { HeroiSprite } from '../entidades/HeroiSprite.js';

// Cutscenes: sequências de falas, movimentos de câmera e animações em que o jogador não controla o herói.
// Cada cena é uma função async; os passos esperam o tempo passar (espera) ou o jogador avançar a fala (fala).
// Também moram aqui o encapuzado (que leva o herói ao portal) e a viagem para o mundo roxo.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// A abertura (acordar na praia) passa na primeira vez de cada herói. Fica guardado no navegador;
// "Recomeçar do zero" apaga o save e faz a abertura passar de novo.
const chaveAbertura = h => 'senkaiHeroes.abertura.' + h;
export function marcarAberturaVista(h){ try { localStorage.setItem(chaveAbertura(h), '1'); } catch {} }
export function esquecerAbertura(h){ try { localStorage.removeItem(chaveAbertura(h)); } catch {} }

// falas da abertura em grupo, com o jeito de cada herói
const ACORDAR = {
  xeno: 'Hm... areia, maré subindo... Fiquei desacordado por horas.',
  gatovei: 'Aaai... Alguém anotou a placa do que me atropelou?',
  kaiser: 'Que indignidade... acordar jogado na areia desse jeito.',
  lucas: 'Ugh! Quem me bateu? Aparece aqui!',
  yone: '...',
};
const APRESENTAR = {
  xeno: 'Xeno. E antes que pergunte: não, também não lembro de nada além do meu nome.',
  gatovei: 'Gatovei! Prazer! Não lembro de nada, mas tô morrendo de fome, isso eu sei.',
  kaiser: 'Kaiser. Só o nome me restou... o que é um absurdo.',
  lucas: 'Lucas! Não lembro de nada, mas se tiver briga, pode contar comigo.',
  yone: 'Yone. ...Não lembro de mais nada.',
};
const QUANTOS = {
  2: 'Dois desconhecidos sem memória na mesma praia... isso não é coincidência.',
  3: 'Três de nós, e ninguém lembra de nada? Isso é muito estranho.',
  4: 'Quatro pessoas, a mesma praia, a mesma amnésia... alguém fez isso com a gente.',
  5: 'Cinco! Somos cinco e ninguém sabe de nada. Tá ficando assustador.',
};
const FECHAR = {
  xeno: 'Concordo. Em grupo, as chances são maiores.',
  gatovei: 'Bora! E se acharem comida, me avisem.',
  kaiser: 'Que seja. Mas eu vou na frente.',
  lucas: 'Agora sim! Vamos nessa!',
  yone: '...Vamos.',
};

export const sistemaCenas = {
  // ---------- motor das cutscenes ----------
  // As cutscenes entram numa fila: se uma começar enquanto outra roda, ela espera a primeira acabar.
  rodarCena(roteiro){
    // Uma cena espera a anterior acabar. Mas se a anterior "travou" (o jogo já voltou a rodar e ela nunca terminou),
    // a nova começa na hora, para o jogo não ficar preso (ex.: a vitória contra o Cogumelo Raivoso).
    const anterior = this.filaCenas || Promise.resolve();
    const travada = this.cenaEmCurso && this.estado !== 'cena' && this.estado !== 'fim';
    if (travada) this.cenaEmCurso = null;
    const espera = travada ? Promise.resolve() : anterior;
    this.filaCenas = espera.catch(() => {}).then(() => this.executarCena(roteiro)).catch(err => { console.error('cena', err); if (this.estado === 'cena') this.estado = 'jogando'; });
    return this.filaCenas;
  },

  executarCena(roteiro){
    if (this.estado === 'fim') return Promise.resolve();
    const tok = this.cenaToken;   // se a cena do Phaser reiniciar no meio, a cutscene antiga para
    const vivo = () => tok === this.cenaToken;
    const c = {
      espera: ms => new Promise((ok, falha) => this.time.delayedCall(ms, () => vivo() ? ok() : falha('cena antiga'))),
      fala: (quem, texto) => new Promise((ok, falha) => {
        if (!vivo()) return falha('cena antiga');
        $('dQuem').textContent = quem; this.desenharRetrato(quem); this.textoFala(texto); $('dEscolhas').innerHTML = '';
        $('dDica').style.display = ''; $('dDica').textContent = this.modoCelular ? 'Toque para continuar' : 'E, Espaço ou clique para continuar'; $('dialogo').classList.add('on');
        this.cenaAvancar = () => { this.cenaAvancar = null; $('dialogo').classList.remove('on'); ok(); };
      }),
      escolha: (quem, texto, opcoes) => new Promise(ok => {
        $('dQuem').textContent = quem; this.desenharRetrato(quem); $('dFala').textContent = texto; $('dDica').style.display = 'none';
        const box = $('dEscolhas'); box.innerHTML = '';
        const escolher = i => { this.cenaEscolher = null; box.innerHTML = ''; $('dialogo').classList.remove('on'); ok(i); };
        opcoes.forEach((o, i) => {
          const b = document.createElement('button'); b.className = 'btn'; b.textContent = `${i + 1}. ${o}`;
          b.addEventListener('click', ev => { ev.stopPropagation(); escolher(i); });
          box.appendChild(b);
        });
        this.cenaEscolher = escolher; $('dialogo').classList.add('on');
      }),
      andarHeroi: (x, y, vel = 90) => this.andarAte(this.boneco, this.p, x, y, vel),
      andarNpc: (npc, x, y, vel = 70) => this.andarAte(npc.b, npc, x, y, vel),
    };
    if (this.conversa && this.conversa.particular) {   // (Normal online) uma cena começou no meio da conversa do anfitrião: a conversa termina
      const cv = this.conversa; this.conversa = null; $('dialogo').classList.remove('on'); if (this.jogadores) this.dadosJogador(0).p.conversando = false;
      if (cv.aoFim) this.time.delayedCall(0, () => { if (this.jogadores) this.comJogador(0, cv.aoFim); else cv.aoFim(); });
    }
    const marca = {}; this.cenaEmCurso = marca;
    this.estado = 'cena'; this.hud('aviso', 'd', 'none');
    if (this.jogadores) { if (this.telaDividida) this.dividirTela(false); if (this.jogAtivo === 0) this.juntarJogadores(true); }   // 2 jogadores: o outro vem junto para a cena
    if (this.boneco) this.boneco.c.setAlpha(1);   // o herói podia estar no meio do pisca-pisca de invulnerável
    return roteiro(c).catch(() => {}).finally(() => {
      if (this.cenaEmCurso === marca) this.cenaEmCurso = null;
      if (!vivo()) return;
      this.cenaAvancar = null; this.cenaEscolher = null; $('dialogo').classList.remove('on');
      if (this.estado === 'cena') this.estado = 'jogando';
    });
  },

  // Chamado pelo teclado (E, Espaço, J), pelo clique ou pelas teclas 1/2 nas escolhas.
  avancarCena(){ if (this.falaDigitando) { this.falaRapida = true; return; } if (this.cenaAvancar) this.cenaAvancar(); },   // (fala ainda aparecendo: acelera; só passa depois que ela acabar)

  // Anda em linha reta até (x, y), animando o sprite. `alvo` é o objeto com x/y (o herói ou um NPC).
  andarAte(spr, alvo, x, y, vel){
    const d = Math.hypot(x - alvo.x, y - alvo.y);
    if (d < 2) return Promise.resolve();
    const ang = Math.atan2(y - alvo.y, x - alvo.x);
    alvo.ang = ang; alvo._anda = true;
    return new Promise(ok => this.tweens.add({
      targets: alvo, x, y, duration: d/vel*1000,
      onUpdate: () => { spr.c.setPosition(alvo.x, alvo.y).setDepth(alvo.y); spr.atualizar(1/60, { anda: true, vel, ang, golpe: -1 }); },
      onComplete: () => { alvo._anda = false; spr.atualizar(0, { anda: false, vel, ang, golpe: -1 }); ok(); }
    }));
  },

  // ---------- abertura: o herói acorda na praia, sem memória ----------
  cenaAbertura(){
    // A abertura passa sempre que o herói começa sem save (o jogo só chama esta cena nesse caso).
    // Só não passa de novo no "Tentar de novo" de uma partida que ainda não salvou.
    if (this.retentativa) return;
    const p = this.p, b = this.boneco, cam = this.cameras.main, nome = this.h.nome;
    this.rodarCena(async c => {
      b.c.setAngle(-90).setPosition(p.x, p.y);           // deitado na areia
      b.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 });
      cam.fadeIn(2600, 0, 0, 0);
      await c.espera(2400);
      await c.fala(nome, '...');
      await c.fala(nome, 'Ugh... minha cabeça...');
      this.tweens.add({ targets: b.c, angle: 0, duration: 700, ease: 'Back.easeOut' });   // levanta
      await c.espera(800);
      b.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 }); await c.espera(500);       // olha em volta
      b.atualizar(0, { anda: false, ang: 0, golpe: -1 }); await c.espera(500);
      await c.fala(nome, 'Uma praia? Onde... onde eu estou?');
      await c.fala(nome, 'Não consigo lembrar de nada. Nem de como vim parar aqui.');
      await c.fala(nome, 'Só sei o meu nome. O resto... é um vazio.');
      await c.fala(nome, 'Não adianta ficar parado. Preciso encontrar alguém.');
      this.faixa('Explore o mapa.', 3000);
    });
  },

  // ---------- abertura em grupo (2 ou mais jogadores): todos acordam juntos na praia ----------
  // A conversa muda conforme quem está no grupo e quantos são (de 2 a 5; o online usa os mesmos textos).
  cenaAberturaGrupo(){
    const g = this.jogadores ? this.humanos().map(i => { const d = this.dadosJogador(i); return { id: d.heroiId, nome: d.h.nome, b: d.boneco, p: d.p }; }) : [];
    if (g.length < 2) { this.cenaAbertura(); return; }
    if (this.retentativa) return;
    const cam = this.cameras.main, n = g.length, [lider, ...outros] = g;
    this.rodarCena(async c => {
      for (const h of g) { h.b.c.setAngle(-90).setPosition(h.p.x, h.p.y); h.b.atualizar(0, { anda: false, ang: Math.PI/2, golpe: -1 }); }   // todos deitados
      cam.fadeIn(2600, 0, 0, 0);
      await c.espera(2400);
      const levantar = async h => { this.tweens.add({ targets: h.b.c, angle: 0, duration: 700, ease: 'Back.easeOut' }); await c.espera(750); };
      await c.fala(lider.nome, 'Ugh... minha cabeça...');
      await levantar(lider);
      lider.b.atualizar(0, { anda: false, ang: Math.PI, golpe: -1 }); await c.espera(400);
      lider.b.atualizar(0, { anda: false, ang: 0, golpe: -1 }); await c.espera(400);
      await c.fala(lider.nome, n === 2 ? 'Tem mais alguém aqui!' : 'Tem mais gente aqui... Ei! Acordem!');
      for (const h of outros) { await c.fala(h.nome, ACORDAR[h.id]); await levantar(h); h.b.atualizar(0, { anda: false, ang: Math.atan2(lider.p.y - h.p.y, lider.p.x - h.p.x), golpe: -1 }); }
      await c.fala(lider.nome, n === 2 ? 'Quem é você? E que praia é essa?' : 'Quem são vocês? E que praia é essa?');
      for (const h of outros) await c.fala(h.nome, APRESENTAR[h.id]);
      await c.fala(lider.nome, APRESENTAR[lider.id]);
      await c.fala(outros[outros.length - 1].nome, QUANTOS[n]);
      await c.fala(lider.nome, n === 2 ? 'Não adianta ficar parado. Vamos procurar alguém... juntos.' : 'Não adianta ficar parado. Vamos procurar alguém... todos juntos.');
      await c.fala(outros[0].nome, FECHAR[outros[0].id]);
      this.faixa('Explore o mapa.', 3000);
    });
  },

  // ---------- derrota do lobisomem: o herói arranca a pata como prova ----------
  cenaPata(e){
    const p = this.p, nome = this.h.nome;
    const corpo = this.add.sprite(e.x, e.y, e.s.texture.key, 6).setOrigin(.5, .88).setScale(1.35).setAngle(e.x < p.x ? -88 : 88).setTint(0x9098a8).setDepth(e.y);
    this.rodarCena(async c => {
      await c.espera(900);
      const lado = p.x < e.x ? -1 : 1;
      await c.andarHeroi(e.x + lado*56, e.y + 6, 95);
      p.ang = Math.atan2(e.y - p.y, e.x - p.x); this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
      await c.fala(nome, 'Acabou... Ele não se mexe mais.');
      await c.fala(nome, 'O Robson não vai acreditar só na minha palavra. Preciso levar uma prova.');
      this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1, agachado: true });
      await c.espera(500);
      this.cameras.main.shake(300, .012);
      this.particulas.setParticleTint(0xb3123a); this.particulas.explode(20, e.x - lado*10, e.y - 20);
      this.texto(p.x, p.y - 60, 'Você arrancou a pata do Lobo Gigante!', '#ffd34d');
      this.receberItem('pata', true); this.temPata = true;
      await c.espera(900);
      this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
      await c.fala(nome, 'Pronto. Isso deve servir de prova.');
      this.tweens.add({ targets: corpo, alpha: 0, duration: 1200, onComplete: () => corpo.destroy() });
      this.faixa('Leve a pata ao Robson, na vila.', 3500);
      this.fecharTunel();   // o caminho de volta pela montanha some de vez
      this.erguerPilar('lobo');   // pilar no meio da clareira: chama o Lobo Gigante para uma revanche
      this.salvar();
      $('missao').textContent = this.missaoLobo === 'aceita' ? 'Missão: leve a pata ao Robson' : 'Leve a pata do lobisomem à vila';
      this.surgirEncapuzado();
    });
  },

  // ---------- o encapuzado ----------
  surgirEncapuzado(){
    if (this.npcs.some(n => n.id === 'encapuzado')) return;
    const x = 84*T + 16, y = 29*T + 16;
    const o = { id: 'encapuzado', nome: 'Encapuzado', x, y, cx: x, cy: y, r: 12, fixo: true, ang: Math.PI/2, tAlvo: 0,
      b: new HeroiSprite(this, 'encapuzado', x, y, 0x8a5cf0) };
    o.inter = { tipo: 'npc', npc: o, raio: 58 };
    this.npcs.push(o); this.interativos.push(o.inter);
  },

  conversarEncapuzado(npc){
    this.rodarCena(async c => {
      await c.fala(npc.nome, 'Ei jovem, gostaria de aprender sobre Senkai? Se sim, me siga.');
      const r = await c.escolha(this.h.nome, 'O que fazer?', ['Seguir o encapuzado', 'Não seguir']);
      if (r === 1) { await c.fala(npc.nome, 'Hm. Quando estiver pronto, estarei aqui.'); return; }
      await c.fala(npc.nome, 'Então venha. E não fique para trás.');
      // abre o portal na floresta ao sul e começa a guiar
      this.encapuzadoSeguido = true;
      { const _i = this.interativos.indexOf(npc.inter); if (_i >= 0) this.interativos.splice(_i, 1); }
      this.portal = this.criarPortal(PORTAL_SUL.x*T + 16, PORTAL_SUL.y*T + 16);
      this.guia = { npc, pontos: [[85, 31], [85, 40], [PORTAL_SUL.x - 1.2, PORTAL_SUL.y]].map(([x, y]) => ({ x: x*T + 16, y: y*T + 16 })), i: 0, fim: 'portalSul' };
      this.faixa('Siga o encapuzado.', 3000);
      $('missao').textContent = 'Siga o encapuzado';
    });
  },

  criarPortal(x, y){
    const s = this.add.image(x, y, 'portal').setOrigin(.5, .9).setDepth(y).setScale(0);
    this.tweens.add({ targets: s, scale: 1, duration: 700, ease: 'Back.easeOut' });
    this.tweens.add({ targets: s, angle: { from: -3, to: 3 }, duration: 900, yoyo: true, repeat: -1 });
    return s;
  },

  fecharPortal(s){
    if (!s) return;
    this.tweens.add({ targets: s, scale: 0, alpha: 0, duration: 700, ease: 'Back.easeIn', onComplete: () => s.destroy() });
  },

  // O encapuzado anda pelos pontos do caminho; espera quando o herói fica para trás.
  atualizarGuia(dt){
    const g = this.guia; if (!g) return;
    const n = g.npc, p = this.p;
    if (g.i < g.pontos.length) {
      const alvo = g.pontos[g.i], longe = Math.hypot(p.x - n.x, p.y - n.y) > 260;
      const dx = alvo.x - n.x, dy = alvo.y - n.y, d = Math.hypot(dx, dy);
      if (d < 3) g.i++;
      else if (!longe) { const v = Math.min(d, 78*dt); n.x += dx/d*v; n.y += dy/d*v; n.ang = Math.atan2(dy, dx); n._anda = true; }
      else { n._anda = false; n.ang = Math.atan2(p.y - n.y, p.x - n.x); }
    } else { n._anda = false; n.ang = Math.atan2(p.y - n.y, p.x - n.x); }
    // chegou ao destino e o herói está perto
    if (g.i >= g.pontos.length && Math.hypot(p.x - n.x, p.y - n.y) < 110) {
      this.guia = null;
      if (g.fim === 'portalSul') this.cenaPortal(n);
      else if (g.fim === 'saida') this.cenaSaidaEncapuzado(n);
    }
  },

  // ---------- viagem pelo portal até o mundo roxo ----------
  cenaPortal(npc){
    this.conquistar('portal');
    const p = this.p, cam = this.cameras.main, px = this.portal.x, py = this.portal.y;
    this.rodarCena(async c => {
      await c.andarNpc(npc, px, py - 4, 70);
      this.tweens.add({ targets: npc.b.c, scale: 0, alpha: 0, duration: 500 });
      await c.espera(400);
      await c.andarHeroi(px, py - 4, 80);
      this.tweens.add({ targets: this.boneco.c, scale: 0, duration: 500 });
      cam.fadeOut(900, 0, 0, 0);
      await c.espera(1400);
      // do outro lado
      this.portal.destroy(); this.portal = null;
      const C = ROXA.chegada;
      this.area = 'roxa'; this.ajustarCamera(); this.biomas = Math.max(this.biomas, 2);   // novo bioma: libera mais 5 níveis
      p.x = C.x*T + 16; p.y = C.y*T + 16; p.kx = p.ky = 0;
      npc.x = p.x + 40; npc.y = p.y - 6; npc.b.c.setPosition(npc.x, npc.y).setScale(1).setAlpha(1);
      this.boneco.c.setScale(1).setPosition(p.x, p.y);
      const volta = this.criarPortal(p.x - 30, p.y - 4); volta.setScale(1);
      cam.centerOn(p.x, p.y); cam.fadeIn(1400, 0, 0, 0);
      await c.espera(1500);
      this.fecharPortal(volta);
      await c.espera(800);
      await c.fala(this.h.nome, 'Que lugar é esse...? Tudo é roxo. E o portal sumiu!');
      await c.fala(npc.nome, 'Cuidado com as árvores daqui. Elas não gostam de ser tocadas. Venha.');
      this.guia = { npc, pontos: [{ x: ROXA.saidaNpc.x*T, y: ROXA.saidaNpc.y*T + 16 }], i: 0, fim: 'saida' };
      $('missao').textContent = 'Siga o encapuzado';
      this.salvar('dr');
    });
  },

  cenaSaidaEncapuzado(npc){
    this.rodarCena(async c => {
      npc.ang = Math.atan2(this.p.y - npc.y, this.p.x - npc.x);
      await c.fala(npc.nome, 'Aquele é o laboratório. É lá que você vai começar a entender o Senkai.');
      await c.fala(npc.nome, 'Sobreviva. Nos vemos em breve.');
      const s = this.criarPortal(npc.x + 34, npc.y);
      await c.espera(800);
      await c.andarNpc(npc, npc.x + 34, npc.y - 2, 60);
      this.tweens.add({ targets: npc.b.c, scale: 0, alpha: 0, duration: 500 });
      await c.espera(600);
      this.fecharPortal(s);
      npc.b.destruir(); { const _i = this.npcs.indexOf(npc); if (_i >= 0) this.npcs.splice(_i, 1); }
      await c.espera(800);
      await c.fala(this.h.nome, 'Ei! Espera! ...Ele me deixou aqui sozinho.');
      this.faixa('Você está sozinho. Explore o laboratório abandonado.', 4000);
      $('missao').textContent = 'Explore o laboratório abandonado';
    });
  },

  // Câmera presa à área atual (o mundo normal ou o mundo roxo).
  ajustarCamera(){
    const cam = this.cameras.main;
    const faixa = { roxa: [ROXA_X0, ROXA_X1], reino: [REINO.x0, REINO.x1 + 3], museu: [MUSEU.x0 - 1, MUSEU.x1 + 2], estrada: [ESTRADA.x0, ESTRADA.x1 + 1], arenaCogumelo: [ARENA_COGUMELO.x0, ARENA_COGUMELO.x1 + 1], casa: [CASA_INT.x0 - 1, CASA_INT.x1 + 2], aldeia: [ALDEIA.x0, ALDEIA.x1 + 1], porto: [PORTO.x0, PORTO.x1 + 1], porao: [PORAO.x0 - 2, PORAO.x1 + 3], barreira: [BARREIRA.x0 - 3, BARREIRA.x1 + 4] }[this.area] || [0, MUNDO_W];
    const alto = this.area === 'museu' ? [MUSEU.y0 - 4, MUSEU.y1 + 2] : this.area === 'casa' ? [CASA_INT.y0 - 3, CASA_INT.y1 + 3] : this.area === 'aldeia' ? [ALDEIA.y0, ALDEIA.y1 + 1] : this.area === 'porao' ? [PORAO.y0 - 4, PORAO.y1 + 4] : this.area === 'barreira' ? [BARREIRA.y0 - 3, BARREIRA.y1 + 4] : [0, this.area === 'mundo' ? MH : MH_ARCO];   // museu: só o salão (com as paredes); só o mundo normal desce até o fim
    if (this.area === 'mundo' && this.mapaEncolhido) faixa[0] = this.bordaEsquerda;   // a praia e a montanha sumiram (src/sistemas/mapa.js: encolherMapa)
    cam.setBounds(faixa[0]*T, alto[0]*T, (faixa[1] - faixa[0])*T, (alto[1] - alto[0])*T);
  },

  // No mundo roxo, encostar numa árvore machuca.
  atualizarMundoRoxo(){
    if (this.area !== 'roxa') return;
    const p = this.p;
    this.atualizarLaboratorio(); if (this.estado !== 'jogando') return;
    for (const o of this.arvoresRoxas)
      if (o.ativo !== false && Math.hypot(o.x - p.x, o.y - p.y) < o.r + p.r + 4) { if (this.tomarDano(4, o)) this.texto(p.x, p.y - 70, 'A árvore espinhou você!', '#d896ff'); break; }
  },
};
