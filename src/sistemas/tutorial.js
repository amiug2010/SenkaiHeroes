import { FALAS_TREINO, NPCS } from '../dados/npcs.js';
import { ITENS } from './missoes.js';
import { som } from '../audio/efeitos.js';
import { $ } from '../util.js';

// Moradores que podem dar o machado de pedra (qualquer um da vila, menos o Robson, que ainda está em casa).
const MORADORES = new Set(NPCS.map(n => n.id).filter(id => id !== 'robson'));
// O que cada um diz ao entregar o machado (quem não está aqui usa o 'padrao').
const FALAS_MACHADO = {
  padrao: ['Ei, você! Não é daqui, né? Tá com cara de quem atravessou a floresta de mãos vazias.',
           'Lá tem lobo, macaco, coisa pior... Toma, leva esse machado de pedra. Não é grande coisa, mas é melhor que nada.'],
  crianca: ['Você é novo aqui? Olha o que eu achei no mato: um machado de pedra!',
            'Minha mãe não deixa eu brincar com ele. Pode ficar! Na floresta você vai precisar mais que eu.'],
  vendedor: ['Forasteiro! Antes de olhar as armas boas, leva isso aqui de presente.',
             'Um machado de pedra. Ninguém compra, mas pra andar na floresta já ajuda. Volte quando tiver moedas!'],
  curandeira: ['Rosto novo... e nenhum arranhão ainda. Vamos manter assim.',
               'Leva esse machado de pedra. Melhor você bater nos bichos do que os bichos baterem em você.'],
};

// Tutorial com o Robson: libera o Senkai, o dash e a cura de Senkai.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaTutorial = {
  // ---------- chegada na vila: o machado de pedra e o encontro com o Robson ----------
  // Até o encontro (bater na porta de uma casa), o Robson fica dentro de casa.
  robsonEscondido(){ return !this.robsonConhecido && !(this.tutorial > 0) && !this.modoPvp && !(this.ehConvidado && this.ehConvidado()); },
  precisaMachado(npc){ return !!npc && !this.machadoPedra && this.robsonEscondido() && MORADORES.has(npc.id); },
  podeBaterNaPorta(){ return !!this.machadoPedra && this.robsonEscondido(); },

  // O primeiro morador com quem o herói conversa entrega o machado de pedra.
  conversaMachado(npc){
    const nome = this.h.nome, falas = [...(FALAS_MACHADO[npc.id] || FALAS_MACHADO.padrao), { quem: nome, texto: 'Valeu! Vou cuidar bem dele.' }];
    this.falar(npc, falas, () => this.ganharMachadoPedra());
  },

  ganharMachadoPedra(){
    this.machadoPedra = true;
    this.receberItem('machadoPedra', true); this.desenharItens(); som('equipar');
    this.faixa('Você recebeu um Machado de pedra! (aperte 1 para segurar; ele derruba árvores)', 4500);
    const nome = this.h.nome;
    this.rodarCena(async c => {
      await c.espera(600);
      await c.fala(nome, 'Um machado... e nenhuma moeda no bolso.');
      await c.fala(nome, 'Sem dinheiro eu não duro nem uma semana aqui. Comida, roupa, um lugar pra dormir... tudo custa.');
      await c.fala(nome, 'Hmm... e aquela casa verde, logo na entrada da vila? Quem mora lá deve ter umas moedas guardadas.');
      await c.fala(nome, 'É só bater na porta. Se ninguém atender... melhor ainda.');
      $('missao').textContent = 'Bata na porta da casa verde, na entrada da vila';
      this.salvar && this.salvar();
    });
  },

  // A porta abre... e quem aparece é o Robson.
  baterNaPorta(alvo){
    const rb = this.npcs.find(n => n.id === 'robson'), casa = this.casas[alvo.casa];
    if (!rb || !casa) return;
    const p = this.p, b = this.boneco, nome = this.h.nome, cam = this.cameras.main, arma = ITENS.machadoPedra;
    const porta = casa.porta, hx = porta.x, hy = porta.y + 46;
    const pose = (ang, golpe = -1, extra = {}) => { p.ang = ang; b.atualizar(0, { anda: false, ang, golpe, arma, ...extra }); };
    const poseRb = (ang, golpe = -1) => { rb.ang = ang; rb.b.atualizar(0, { anda: false, vel: 0, ang, golpe }); };
    const animar = (dur, fn) => new Promise(ok => { const o = { t: 0 }; this.tweens.add({ targets: o, t: 1, duration: dur, onUpdate: () => fn(o.t), onComplete: () => { fn(1); ok(); } }); });
    this.robsonConhecido = true;   // (só vai para o save no fim da cena)
    rb.emCena = true; rb.alvo = null;   // (o loop dos moradores não mexe nele durante a cena)
    this.rodarCena(async c => {
      await this.andarAte(b, p, hx, hy, 90);
      pose(-Math.PI/2);
      // toc toc toc
      for (let k = 0; k < 3; k++) { this.texto(porta.x + (k - 1)*12, porta.y - 30, 'toc', '#e8d2b0'); som('passo'); await c.espera(260); }
      await c.espera(900);
      // a porta abre: é o Robson, de armadura
      rb.dentro = false; rb.voltando = false; rb.x = porta.x; rb.y = porta.y + 6; rb.b.c.setPosition(rb.x, rb.y).setDepth(rb.y).setVisible(true).setAlpha(0);
      poseRb(Math.PI/2); this.tweens.add({ targets: rb.b.c, alpha: 1, duration: 300 });
      await c.espera(500);
      await c.fala('Robson', 'Hm? Ei, garoto. Você é novo aqui, né?');
      await c.fala('Robson', 'Eu conheço todo mundo nessa vila, e essa cara eu nunca vi.');
      await c.fala(nome, 'S-sou sim! Acabei de chegar. Eu só... estava passando.');
      await c.fala('Robson', 'Passando e batendo na minha porta? Hm. E o que você quer?');
      await c.fala(nome, 'Eu... é que... OLHA! Tem um passarinho atrás de você!');
      await c.fala('Robson', 'Um passarinho? Onde?');
      // o Robson vira de costas...
      poseRb(-Math.PI/2); await c.espera(700);
      // ...e o herói tenta acertar o machado no pescoço dele
      await this.andarAte(b, p, hx, rb.y + 26, 140); pose(-Math.PI/2);
      await animar(260, t => pose(-Math.PI/2, t*.5, { arma }));
      som('bloqueado'); cam.shake(160, .004);
      this.particulas.setParticleTint(0xb8b0a0); this.particulas.explode(10, rb.x, rb.y - 34);
      this.texto(rb.x, rb.y - 60, 'TINC!', '#e8f4ff');
      pose(-Math.PI/2, .5);   // o machado fica parado no pescoço dele
      await c.espera(900);
      await c.fala(nome, '...!');
      await c.fala(nome, '(O machado parou na pele dele. Nem um arranhão?!)');
      // o Robson vira devagar
      await c.espera(400); poseRb(Math.PI/2); await c.espera(500);
      await c.fala('Robson', 'O que você está fazendo com esse machado no meu pescoço?');
      // o herói treme
      const treme = this.tweens.add({ targets: b.c, x: b.c.x + 2, duration: 45, yoyo: true, repeat: -1 });
      pose(-Math.PI/2);
      await c.fala(nome, 'E-eu?! N-nada! Eu só tava... soltando esse músculo aí! Ele parece t-tão duro...');
      await c.fala('Robson', 'Ah, sim. Entendi.');
      await c.fala('Robson', 'E eu estou vendo uma mosca no seu rosto.');
      treme.stop(); b.c.setPosition(p.x, p.y);
      // o soco
      await animar(200, t => poseRb(Math.PI/2, t*.5));
      som('soco'); som('impacto'); cam.shake(450, .02); cam.flash(120, 255, 255, 255);
      this.particulas.setParticleTint(0xffffff); this.particulas.explode(22, p.x, p.y - 30);
      this.texto(p.x, p.y - 70, 'POW!', '#ffd34d');
      const destY = p.y + 150;
      await new Promise(ok => this.tweens.add({ targets: p, y: destY, duration: 650, ease: 'Quad.easeOut',
        onUpdate: () => b.c.setPosition(p.x, p.y).setDepth(p.y), onComplete: ok }));
      this.tweens.add({ targets: b.c, angle: -90, duration: 300 });
      poseRb(Math.PI/2);
      await c.espera(900);
      await c.fala('Robson', 'Eu sou o Robson, o protetor desta vila. E ninguém passa a perna em mim.');
      await c.fala(nome, 'Ai... d-desculpa... eu só tava tentando sobreviver...');
      await this.andarAte(rb.b, rb, p.x, p.y - 50, 70); poseRb(Math.PI/2);
      await c.fala('Robson', 'Sobreviver, é? Com essa pancadinha de mosquito, você não dura nem uma noite na floresta.');
      this.tweens.add({ targets: b.c, angle: 0, duration: 500, ease: 'Back.easeOut' }); await c.espera(600);
      await c.fala('Robson', 'Hm. Você vai precisar aprender a se defender de verdade. Vem comigo.');
      // os dois vão até o espantalho
      const E = this.esp;
      await Promise.all([this.andarAte(rb.b, rb, E.x + 44, E.y + 26, 75), this.andarAte(b, p, E.x - 6, E.y + 62, 75)]);
      pose(-Math.PI/2); poseRb(Math.atan2(E.y - rb.y, E.x - rb.x));
      await c.fala('Robson', 'E larga esse machado. Senkai se usa de mãos vazias.');
      await c.fala('Robson', FALAS_TREINO[0][1]);
      await c.fala('Robson', FALAS_TREINO[0][2]);
      rb.emCena = false; b.c.setAngle(0).setPosition(p.x, p.y); p.ang = -Math.PI/2;
      $('missao').textContent = '';
      this.liberarSenkai();
      this.salvar && this.salvar();
    });
  },

  liberarSenkai(){
    this.senkai = true; this.tutorial = 1; this.p.sk = this.h.sk; this.conquistar('senkai');
    const it = this.itemEquipado && this.itemEquipado();
    if (it && (it.arma || it.bola)) { this.slot = null; this.desenharItens(); }   // o soco de Senkai é de mãos vazias: guarda a arma
    this.faixa('Senkai desbloqueado! Soco de Senkai: aperte Espaço e o ataque juntos (até 0,1 s de diferença). Segurar Espaço defende (block).', 6500);
  },

  concluirTutorial(){
    this.tutorial = 2;
    this.particulas.setParticleTint(0x7fe7ff); this.particulas.explode(24, this.esp.x, this.esp.y - 30);
    const robson = this.npcs.find(n => n.id === 'robson');
    this.time.delayedCall(700, () => { if (this.estado === 'jogando') this.falar(robson, FALAS_TREINO.fim, () => this.liberarDash()); });
  },

  liberarDash(){
    this.dash = true; this.conquistar('dash');
    this.faixa('Dash desbloqueado! Botão direito: dash na direção do cursor (gasta stamina). O dash cortante se aprende num treino com o Robson.', 5000);
  },

  liberarCura(){
    this.cura = true; this.tutorial = 3; this.conquistar('cura');
    this.faixa('Cura de Senkai desbloqueada! Segure Q: cada 1 sk vira 5 de vida (1 sk por segundo). Funciona até com o Senkai zerado.', 5000);
  }
};
