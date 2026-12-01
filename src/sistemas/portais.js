import Phaser from 'phaser';
import { $ } from '../util.js';
import { T, BA, ROXA, PORTAL_NORTE, VC } from '../mundo/constantes.js';
import { FALAS_TREINO } from '../dados/npcs.js';
import { TECNICAS } from './tecnicas.js';
import { ITENS } from './missoes.js';
import { ARMADURAS } from './equipamentos.js';
import { som } from '../audio/efeitos.js';

// Depois do skinwalker: o portal permanente entre a vila e o mundo roxo, os pilares que chamam os chefes de novo
// (revanche sem XP), os presentes do Robson e os treinos com ele (minigames).
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

// O que o Robson dá para cada herói depois da luta contra o skinwalker.
// O Robson só dá arma ao Lucas e ao Gatovei. O Xeno, o Kaiser e o Yone ganham a deles como prêmio do festival (src/sistemas/festival.js).
export const PRESENTE_DO_ROBSON = { lucas: 'espadaEnferrujada', gatovei: 'superball' };
export const PREMIO_FESTIVAL = { xeno: 'adagaVenenosa', kaiser: 'duasEspadas', yone: 'marretaYone' };
export const ARMA_DO_HEROI = { ...PRESENTE_DO_ROBSON, ...PREMIO_FESTIVAL };   // a arma de cada herói (PvP, modo dev, cópias do skinwalker)

export const PRECO_TECNICA = 10;   // moedas para aprender a técnica especial com o Robson
const PORTAL_VOLTA = { x: ROXA.chegada.x - 2, y: ROXA.chegada.y };   // no mundo roxo, logo atrás de onde se chega

export const NIVEL_TECNICA = 5;   // nível mínimo para aprender a técnica especial

export const sistemaPortais = {
  iniciarPortais(){ this.portaisFixos = []; this.pilares = {}; this.armasDadas = false; this.frascoDado = false; this.montarFonte(); },

  // ---------- fonte de Senkai (o poço no meio da vila) ----------
  montarFonte(){
    const x = VC.x*T, y = VC.y*T + 16;
    const luz = this.add.image(x, y - 12, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0x50dcff).setDepth(y + 1).setScale(.55).setAlpha(.45);
    this.tweens.add({ targets: luz, alpha: .2, scale: .65, duration: 1400, yoyo: true, repeat: -1 });
    this.add.particles(x, y - 18, 'faisca', { speedY: { min: -40, max: -15 }, speedX: { min: -8, max: 8 }, lifespan: 1200, frequency: 260,
      scale: { start: .35, end: 0 }, alpha: { start: .9, end: 0 }, tint: [0x50dcff, 0xb8f4ff] }).setDepth(y + 2);
    this.interativos.push({ tipo: 'fonte', x, y, raio: 62 });
  },

  // onde está o frasco (barra ou mochila): { lugar, i, id }
  acharFrasco(){
    // um frasco vazio tem preferência (é o que dá para encher)
    for (const alvo of ['frascoVazio', 'frasco']) {
      let i = this.itens.findIndex(it => it && it.id === alvo);
      if (i >= 0) return { lugar: 'barra', i, id: alvo };
      i = this.mochila.indexOf(alvo);
      if (i >= 0) return { lugar: 'mochila', i, id: alvo };
    }
    return null;
  },

  textoFonte(){
    const f = this.acharFrasco();
    return !f ? 'olhar a fonte de Senkai' : f.id === 'frascoVazio' ? 'encher o frasco na fonte' : 'fonte de Senkai (seu frasco está cheio)';
  },

  usarFonte(){
    const p = this.p, f = this.acharFrasco();
    if (!f) { this.texto(p.x, p.y - 60, 'A água da fonte brilha com Senkai...', '#8ff0ff'); return; }
    // enche todos os frascos vazios (dá para comprar mais com o Mascate)
    let n = 0;
    this.itens.forEach((it, i) => { if (it && it.id === 'frascoVazio') { this.itens[i] = ITENS.frasco; n++; } });
    this.mochila.forEach((id, i) => { if (id === 'frascoVazio') { this.mochila[i] = 'frasco'; n++; } });
    if (!n) { this.texto(p.x, p.y - 60, 'Seu frasco já está cheio', '#9fb8bf'); return; }
    this.desenharItens(); som('beber');
    this.particulas.setParticleTint(0x50dcff); this.particulas.explode(18, p.x, p.y - 20);
    this.texto(p.x, p.y - 60, 'Frasco cheio de água de Senkai!', '#8ff0ff');
    this.salvar();
  },

  // Robson entrega o frasco e explica a fonte (também para quem já tinha ganhado a arma antes do frasco existir).
  async falasFrasco(c){
    await c.fala('Robson', 'Mais uma coisa: está vendo a fonte no meio da vila? Dela sai água de Senkai.');
    await c.fala('Robson', 'Tome este frasco, já cheio. Beba quando o Senkai acabar: ele volta inteiro, até no estado crítico.');
    await c.fala('Robson', 'Quando esvaziar, é só voltar à vila e encher de novo na fonte.');
    const onde = this.receberItem('frasco', true); this.frascoDado = true;
    this.particulas.setParticleTint(0x50dcff); this.particulas.explode(18, this.p.x, this.p.y - 26);
    this.faixa(onde === 'mochila' ? 'Você recebeu um Frasco de água de Senkai! (está na mochila: tecla R)' : 'Você recebeu um Frasco de água de Senkai! Selecione e ataque para beber.', 5000);
  },

  // ---------- portal permanente ----------
  abrirPortaisFixos(animado){
    if (this.portaisFixos.length) return;
    const lugares = [[PORTAL_NORTE, 'roxa'], [PORTAL_VOLTA, 'mundo']];
    for (const [L, destino] of lugares) {
      const x = L.x*T + 16, y = L.y*T + 16, spr = this.criarPortal(x, y);
      if (!animado) spr.setScale(1);
      const luz = this.add.image(x, y - 30, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xb080ff).setDepth(y - 1).setScale(.9).setAlpha(.6);
      this.tweens.add({ targets: luz, alpha: .25, duration: 1100, yoyo: true, repeat: -1 });
      const it = { tipo: 'portal', x, y, raio: 56, destino, spr };
      this.interativos.push(it); this.portaisFixos.push(it);
      this.obstaculos.push({ x, y: y - 6, r: 10 });
    }
  },

  viajarPortal(it){
    const p = this.p, cam = this.cameras.main;
    this.rodarCena(async c => {
      await c.andarHeroi(it.x, it.y - 2, 90);
      this.tweens.add({ targets: this.boneco.c, scale: 0, duration: 400 }); som('portal');
      cam.fadeOut(600, 0, 0, 0);
      await c.espera(750);
      const roxa = it.destino === 'roxa', L = roxa ? ROXA.chegada : PORTAL_NORTE;
      this.area = it.destino; this.ajustarCamera();
      if (roxa) this.biomas = Math.max(this.biomas, 2);
      p.x = L.x*T + 16; p.y = (L.y + (roxa ? 0 : 2))*T + 16; p.kx = p.ky = 0;   // na vila, aparece logo abaixo do portal
      this.boneco.c.setScale(1).setPosition(p.x, p.y);
      cam.centerOn(p.x, p.y); cam.fadeIn(700, 0, 0, 0);
      await c.espera(400);
      this.salvar(roxa ? 'dr' : 'vila');
      if (!roxa && !this.armasDadas) this.depoisDoSW();
      if (roxa) this.fecharFestival(true);   // enquanto ele está na outra dimensão, a vila desmonta o festival
    });
  },

  // ---------- pilares das arenas ----------
  // qual: 'lobo' (clareira do Lobo Gigante) ou 'sw' (salão leste do laboratório)
  erguerPilar(qual){
    if (this.pilares[qual]) return;
    const L = qual === 'lobo' ? { x: BA.x, y: BA.y } : ROXA.sw.centro, x = L.x*T + 16, y = L.y*T + 16;
    const luz = this.add.image(x, y - 30, 'luz').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff6a4d).setDepth(y - 1).setScale(.6).setAlpha(.5);
    this.tweens.add({ targets: luz, alpha: .15, duration: 1300, yoyo: true, repeat: -1 });
    const spr = this.add.image(x, y, 'pilar').setOrigin(.5, .92).setDepth(y);
    const obst = { x, y: y - 2, r: 14 }, inter = { tipo: 'pilar', qual, x, y, raio: 58 };
    this.obstaculos.push(obst); this.interativos.push(inter);
    this.pilares[qual] = { x, y, spr, luz, obst, inter, ativo: true };
  },

  // O pilar afunda no chão durante a revanche e volta quando ela acaba.
  baixarPilar(qual){
    const P = this.pilares[qual]; if (!P || !P.ativo) return;
    P.ativo = false; P.obst.ativo = false; this.interativos = this.interativos.filter(i => i !== P.inter);
    this.tweens.add({ targets: [P.spr, P.luz], y: '+=40', alpha: 0, duration: 600, ease: 'Quad.easeIn' });
    this.cameras.main.shake(500, .008); som('impacto');
  },

  subirPilar(qual){
    const P = this.pilares[qual]; if (!P || P.ativo) return;
    P.ativo = true; P.obst.ativo = true; this.interativos.push(P.inter);
    P.spr.setY(P.y + 40); P.luz.setY(P.y - 30 + 40);
    this.tweens.add({ targets: P.spr, y: P.y, alpha: 1, duration: 800, ease: 'Back.easeOut' });
    this.tweens.add({ targets: P.luz, y: P.y - 30, alpha: .5, duration: 800 });
  },

  usarPilar(it){
    const lobo = it.qual === 'lobo';
    this.rodarCena(async c => {
      const r = await c.escolha('Pilar de pedra', `As runas brilham. Chamar ${lobo ? 'o Lobo Gigante' : 'o Skinwalker'} para uma revanche? (A revanche não dá XP.)`, ['Chamar', 'Deixar quieto']);
      if (r !== 0) return;
      this.baixarPilar(it.qual);
      await c.espera(700);
      if (lobo) this.revancheLobo(); else await this.revancheSW(c);
    });
  },

  revancheLobo(){
    const p = this.p;
    p.x = BA.x*T + 16; p.y = (BA.y + 4)*T + 16; this.boneco.c.setPosition(p.x, p.y);
    this.criarChefe();
    const e = this.chefe; e.revanche = true;
    this.acordarChefe(e);
    $('nomeChefe').textContent = 'Lobo Gigante (revanche)';
  },

  async revancheSW(c){
    const S = ROXA.sw, p = this.p;
    this.fecharPortaSW(); this.lutaSW = true; this.semMorte = false;
    const e = this.criarSkinwalker((S.centro.x + 3)*T, S.centro.y*T + 16);
    e.revanche = true;
    p.ang = Math.atan2(e.y - p.y, e.x - p.x); this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
    await c.espera(500);
    await c.fala('???', 'Você de novo...? Dessa vez o seu amigo da marreta não vem.');
    e.fase = null; e.tForma = 6; this.chefe = e; this.ondaDeChoque(e);
    $('nomeChefe').textContent = 'Skinwalker (revanche)'; $('chefe').classList.remove('furia'); $('chefe').classList.add('on');
    this.faixa('Revanche contra o Skinwalker! Agora ele pode ser derrotado de verdade.', 3500);
  },

  // Fim de uma revanche (vitória): o pilar volta.
  fimRevanche(qual){
    this.faixa('Você venceu a revanche! (sem XP)', 3500); this.conquistar('revanche');
    this.time.delayedCall(1500, () => this.subirPilar(qual));
  },

  // ---------- presentes do Robson (logo depois da luta contra o skinwalker) ----------
  cenaPresenteRobson(){
    const rb = this.npcs.find(n => n.id === 'robson'); if (!rb || this.armasDadas) return;
    const p = this.p, nome = this.h.nome, id = PRESENTE_DO_ROBSON[this.heroiId];
    this.rodarCena(async c => {
      rb.fixo = true; rb.dentro = false; rb.b.c.setVisible(true);
      await c.andarNpc(rb, p.x + 50, p.y + 4, 110);
      rb.ang = Math.atan2(p.y - rb.y, p.x - rb.x); p.ang = rb.ang + Math.PI;
      this.boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1 });
      await c.fala('Robson', 'Encarar um skinwalker de mãos vazias... você é corajoso ou maluco, garoto.');
      await c.fala('Robson', 'Do jeito que as coisas andam, você vai precisar de equipamento de verdade.');
      if (this.heroiId === 'lucas') {
        await c.fala('Robson', 'Deixa eu ver o que eu tenho no depósito pra você... uma lança, um machado, talvez...');
        // a espada sai voando de trás do Robson e para na mão do Lucas
        const esp = this.add.image(rb.x + 160, rb.y - 120, 'espadaEnferrujada').setDepth(90002).setScale(1.6);
        this.tweens.add({ targets: esp, x: p.x + 8, y: p.y - 16, angle: -1080, duration: 750, ease: 'Quad.easeIn' });
        await c.espera(780);
        esp.destroy(); this.cameras.main.shake(250, .01); som('equipar');
        this.particulas.setParticleTint(0xc98a5a); this.particulas.explode(14, p.x + 8, p.y - 16);
        await c.fala(nome, 'Eita! Essa espada veio voando direto pra minha mão!');
        await c.fala('Robson', 'Eu nem tinha escolhido ainda... Parece que ela escolheu você. Não se discute com uma espada dessas.');
        await c.fala('Robson', 'É uma espada enferrujada, mas ainda corta muito bem. Fica com ela.');
      } else if (this.heroiId === 'gatovei') {
        const fala = 'Pra você, uma bola vermelha. Ela volta pra mão como um bumerangue e é dura o bastante pra derrubar árvore.';
        const icone = this.add.image(rb.x, rb.y - 30, id).setDepth(90002).setScale(1.4);
        this.tweens.add({ targets: icone, x: p.x, y: p.y - 30, duration: 500, ease: 'Sine.easeInOut' });
        await c.fala('Robson', fala);
        icone.destroy();
      } else {   // Xeno, Kaiser e Yone: o depósito do Robson não tem nada pra eles
        await c.fala('Robson', 'Deixa eu ver o depósito... hmm. Não sobrou nada que sirva pra você, infelizmente.');
        await c.fala('Robson', 'Mas o festival da vila está chegando, e os prêmios de lá são de primeira. Vá bem nas provas e você sai de lá armado.');
      }
      // entrega
      this.armasDadas = true;
      if (id) {
        let onde;
        if (ARMADURAS[id]) { this.ganharArmadura(id); onde = 'armadura'; } else onde = this.receberItem(id, true);
        const nomeItem = (ITENS[id] || ARMADURAS[id]).nome;
        this.particulas.setParticleTint(0xffe066); this.particulas.explode(18, p.x, p.y - 26);
        this.faixa(onde === 'mochila' ? `Você recebeu: ${nomeItem}! A barra estava cheia: está na mochila (tecla R).`
          : `Você recebeu: ${nomeItem}! Aperte o número do slot para segurar.`, 5000);
      }
      if (!this.frascoDado) await this.falasFrasco(c);
      // os outros viajantes
      await c.fala('Robson', 'Ah, quase esqueci: hoje cedo chegou mais gente pelo túnel da montanha. Quatro pessoas.');
      await c.fala('Robson', 'Estão perdidas como você estava. Vai lá falar com eles, perto da estalagem.');
      rb.fixo = false; rb.cx = rb.x; rb.cy = rb.y;
      this.surgirGrupo();
      this.salvar();
    });
  },

  // ---------- conversa com o Robson: tutorial, treinos, missões, grupo e festival ----------
  // Treinos: o dash cortante (depois do dash) e a técnica especial do herói (depois de derrotar o Lobo Gigante).
  treinosDisponiveis(){
    const T = TECNICAS[this.heroiId], lista = [];
    if (this.dash && !this.dashCortante) lista.push({ tipo: 'dash', nome: 'Treinar o dash cortante' });
    if (this.chefeDerrotado && !this.temPata && !this.tecnica) lista.push({ tipo: T.id, nome: `Aprender: ${T.nome} (${PRECO_TECNICA} moedas${this.nivel < NIVEL_TECNICA ? `, nível ${NIVEL_TECNICA}` : ''})` });
    return lista;
  },

  conversarRobson(npc){
    if (this.podeViajarToad()) { this.cenaConviteToad(); return; }   // arco do Reino Toad (src/sistemas/reinoToad.js)
    // tutorial (Senkai, dash e cura)
    if (this.tutorial < 3) {
      let falas = FALAS_TREINO[this.tutorial], aoFim = null;
      if (this.tutorial === 0) { falas = [...npc.falas, ...falas]; aoFim = () => this.liberarSenkai(); }
      if (this.tutorial === 2) aoFim = () => this.liberarCura();
      this.falar(npc, falas, aoFim); return;
    }
    if (this.armasDadas && !this.frascoDado) { this.rodarCena(async c => { await this.falasFrasco(c); this.salvar(); }); return; }
    const conversa = () => { const r = this.falasRobson(npc); this.falar(npc, r.falas, r.aoFim); };
    if (this.temPata) { conversa(); return; }   // primeiro o Robson recebe a prova da missão; só depois vêm os treinos
    const lista = this.treinosDisponiveis();
    if (!lista.length) { conversa(); return; }
    let depois = null;
    this.rodarCena(async c => {
      const r = await c.escolha('Robson', 'E aí, garoto? Quer treinar alguma coisa?', [...lista.map(l => l.nome), 'Só conversar', 'Agora não']);
      if (r === lista.length) { depois = conversa; return; }
      if (r > lista.length) return;
      const t = lista[r], T = TECNICAS[this.heroiId];
      if (t.tipo !== 'dash' && this.nivel < NIVEL_TECNICA) {   // a primeira técnica só a partir do nível 5
        await c.fala('Robson', `Calma, garoto. Essa técnica pede mais experiência: volte quando chegar no nível ${NIVEL_TECNICA}. Você está no ${this.nivel}.`);
        return;
      }
      if (t.tipo !== 'dash' && this.ouro < PRECO_TECNICA) {   // a técnica custa moedas (o dash cortante é de graça)
        await c.fala('Robson', `Ensinar uma técnica dá trabalho, garoto: são ${PRECO_TECNICA} moedas. Você tem ${this.ouro}. Volte quando juntar o resto.`);
        return;
      }
      await c.fala('Robson', t.tipo === 'dash'
        ? 'O dash cortante é tudo questão de tempo: o golpe tem que sair no meio do dash. Mostre o que sabe.'
        : `Essa é a sua técnica: ${T.nome}. ${T.desc} Vamos ver se você pega o jeito.`);
      const venceu = await this.abrirMinigame(t.tipo);
      if (!venceu) { await c.fala('Robson', 'Não desanime. Volte quando quiser tentar de novo.'); return; }
      if (t.tipo === 'dash') {
        this.dashCortante = true; this.conquistar('dashCortante');
        this.faixa('Dash cortante aprendido! Ataque até 0,3 s antes do dash (ou até 0,1 s depois): 50% de chance (75% com arma ou Senkai nas mãos). Gasta 1 sk.', 6000);
      } else {
        this.tecnica = true; this.conquistar('tecnica'); this.ouro -= PRECO_TECNICA; this.desenharItens();   // paga só quando aprende
        this.faixa(`Técnica aprendida: ${T.nome}! Aperte Z para usar. ${T.desc}`, 7000);
      }
      this.particulas.setParticleTint(this.corSenkai); this.particulas.explode(30, this.p.x, this.p.y - 20);
      await c.fala('Robson', 'Isso aí! Agora é com você.');
      this.salvar();
    }).then(() => { if (depois) depois(); });
  },
};
