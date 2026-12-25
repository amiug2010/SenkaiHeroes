import Phaser from 'phaser';
import { REGRA } from '../regras.js';
import { $, hex } from '../util.js';
import { toque } from '../ui/toque.js';
import { som } from '../audio/efeitos.js';

// Herói: movimento, dash, agachar, descanso, dano recebido e game over.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const FERIDA = { chance: .03, abaixoDe: .1, lentidao: .6 };   // ferida grave

export const sistemaJogador = {
  mirar(){
    const ptr = this.input.activePointer, w = this.cameraDoJogador().getWorldPoint(ptr.x, ptr.y);
    this.p.ang = Math.atan2(w.y - (this.p.y - 12), w.x - this.p.x);
  },

  // Movimento, agachar, dash, descanso e os botões de ação do herói.
  atualizarJogador(dt){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    const p = this.p;
    if (p.saiuCasa && this.area === 'casa') return;
    if (p.preso) { p.kx = p.ky = 0; return; }   // 2ª temporada: amarrado na árvore ou dentro do caldeirão (src/sistemas/aldeia.js)   // 2ª temporada: já saiu da casa e espera os outros (src/sistemas/temporada2.js)
    let mx = (k.D.isDown || k.RIGHT.isDown) - (k.A.isDown || k.LEFT.isDown);
    let my = (k.S.isDown || k.DOWN.isDown) - (k.W.isDown || k.UP.isDown);
    if (this.toqueDaqui() && (toque.mx || toque.my)) { mx = toque.mx; my = toque.my; }   // joystick do celular (só para quem segura o celular: os aliados e os convidados têm os botões deles)
    const anda = mx || my;
    if (anda) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    if (p.descanso !== null && (anda || k.J.isDown || k.SPACE.isDown)) { p.descanso = null; this.texto(p.x, p.y - 56, 'Descanso interrompido', '#9fb8bf'); }
    if (Phaser.Input.Keyboard.JustDown(k.SHIFT)) this.alternarAgachar();   // agachar: aperta uma vez abaixa, outra vez levanta
    p.agachado = !!p.agachadoLig && p.dashT <= 0;
    p.tSt += dt; if (p.tSt >= REGRA.esperaStamina) p.st = Math.min(REGRA.staminaMax, p.st + REGRA.recStamina*(2 - this.fatorVelocidade())*dt);   // Velocidade alta: stamina volta mais rápido
    p.dashCd -= dt;
    // celular: logo depois de um ataque mirado (joystick de ataque), o herói continua virado para a mira, mesmo andando
    const travaMira = this.agora - (p.miraFixa ?? -9) < .35 || (this.jogadorRemoto && this.jogadorRemoto() && this.entradaRemota('mf'));
    if (this.usaMouse()) this.mirar(); else if (anda && !travaMira) p.ang = Math.atan2(my, mx);
    this._anda = false;
    if (p.empurrao) {                                   // arremessado: voa até bater em algo ou o empurrão acabar
      const e = p.empurrao, ax0 = p.x, ay0 = p.y;
      this.mover(p, e.vx*dt, e.vy*dt); e.t -= dt;
      const bateu = Math.hypot(p.x - ax0, p.y - ay0) < Math.hypot(e.vx, e.vy)*dt*.3;
      if (bateu) { som('impacto'); if (!this.ehBot()) this.cameras.main.shake(250, .012); this.particulas.setParticleTint(0xb8a890); this.particulas.explode(14, p.x, p.y - 10); }
      if (bateu || e.t <= 0) { p.empurrao = null; this.atordoarHeroi(REGRA.atordoaHeroi, bateu); }
    } else if (p.tAtordoado > 0) {
      p.tAtordoado -= dt;
    } else if (p.dashT > 0) {
      p.dashT -= dt;
      const nx = p.x + p.dvx*dt, ny = p.y + p.dvy*dt;
      if (p.cortante) { this.mover(p, p.dvx*dt, p.dvy*dt); this.cortarNoCaminho(); }   // dash cortante atravessa os inimigos
      else if (this.inimigos.some(e => e.s.visible && Math.hypot(nx - e.x, ny - e.y) < p.r + e.r)) p.dashT = 0; // inimigo no caminho para o dash
      else this.mover(p, p.dvx*dt, p.dvy*dt);
      if (p.dashT <= 0) { if (p.cortante) this.socoFinal(); p.cortante = null; }   // (uma tentativa de dash cortante por dash)
      const fant = this.add.image(p.x, p.y + 2, this.heroiId, this.boneco.corpo.frame.name).setOrigin(.5, 1)
        .setFlipX(this.boneco.corpo.flipX).setAlpha(.4).setTint(p.cortante ? 0xfff1a8 : this.corSenkai).setDepth(p.y - 2);
      this.tweens.add({ targets: fant, alpha: 0, duration: 220, onComplete: () => fant.destroy() });
    } else if (p.descanso === null) {
      const vel = this.velocidadeHeroi() * (p.golpe > 0 ? .5 : 1) * (p.agachado ? REGRA.multAgachado : 1);
      const ax0 = p.x, ay0 = p.y;
      this.mover(p, (mx*vel + p.kx)*dt, (my*vel + p.ky)*dt);
      this._anda = anda && Math.hypot(p.x - ax0, p.y - ay0) > .2; this._vel = vel;
    }
    p.kx *= .82; p.ky *= .82;
    p.recarga -= dt; p.golpe -= dt; p.invul -= dt;
    if (p.descanso !== null) {
      p.descanso += dt;
      if (p.descanso >= REGRA.descansoCampo) {
        p.descanso = null; p.sk = this.h.sk; p.reservaAtiva = false; p.reserva = 0;
        p.vida = Math.max(p.vida, this.h.vida*REGRA.vidaDescansoCampo); this.texto(p.x, p.y - 56, 'Descansou', '#ffd34d');
        this.salvar(); this.abrirAtributos();   // pontos de atributo só se distribuem descansando
      }
    }
    if (J(k.SPACE)) this.apertarEspaco();   // Espaço: block (segurando), perfect block (na hora do golpe) e soco de Senkai (junto com o ataque)
    if (!this.heroiPreso()) {
      if (J(k.J) || (k.ATK && J(k.ATK))) this.atacar();
      if (J(k.Q)) this.iniciarCura();
    }
    p.bloqueando = !!(k.SPACE && k.SPACE.isDown) || !!(this.toqueDaqui() && toque.espaco);
    if (p.atkPendente !== null && p.atkPendente !== undefined && this.agora - p.atkPendente > REGRA.janelaSocoSenkai) { p.atkPendente = null; this.golpear('normal'); }   // não veio o Espaço: golpe normal
    this.atualizarCura(dt);
    this.atualizarVeneno(dt);

  },

  alternarAgachar(){ const p = this.p; p.agachadoLig = !p.agachadoLig; som(p.agachadoLig ? 'agachar' : 'levantar'); this.texto(p.x, p.y - 56, p.agachadoLig ? 'Agachado' : 'De pé', '#c9d4d8'); },

  // Velocidade de andar agora (sem contar o golpe e o agachar). O Normal online manda esse número para o convidado.
  velocidadeHeroi(){
    const p = this.p;
    return REGRA.velocidade(this.h.V) * (this.h.multVel || 1) * this.multVelEquip() * (p.berserk > 0 ? 2 : 1) * (this.critico() ? .75 : 1) * (p.carga > 0 ? .4 : 1) * (p.curaT > 0 ? .5 : 1) * (p.ferida ? FERIDA.lentidao : 1) * (p.carregando ? .8 : 1) * (p.pressaBot || 1);   // carregando alguém nas costas: 20% mais devagar; pressaBot: aliado do computador apertando o passo na fila
  },

  // Veneno (ratos e aranhas): tira 2 de vida por segundo enquanto durar. Novas mordidas renovam o tempo.
  envenenar(s, dps = 2){
    const p = this.p;
    const ativo = p.veneno > 0;
    if (!ativo) { p.tVeneno = 0; this.texto(p.x, p.y - 74, 'Envenenado!', '#8dff6a'); }
    p.venenoDps = ativo ? Math.max(p.venenoDps || 2, dps) : dps;   // vale o veneno mais forte
    p.veneno = Math.max(p.veneno || 0, s);
  },

  atualizarVeneno(dt){
    const p = this.p; if (!(p.veneno > 0)) return;
    p.veneno -= dt; p.tVeneno += dt;
    if (p.tVeneno >= 1) {
      const dps = p.venenoDps || 2;
      p.tVeneno -= 1; if (!this.devInvencivel) p.vida -= dps; p.tCritSk = 0; p.ultimoCombate = this.agora; p.ultimoDano = this.agora;
      if (this.semMorte) p.vida = Math.max(1, p.vida);   // depois que o skinwalker vira quimera, o herói não morre
      this.texto(p.x, p.y - 44, '-' + dps, '#8dff6a');
      if (p.vida <= 0) { p.vida = 0; this.fimDeJogo('Você desmaiou: o veneno foi mais forte.'); }
    }
  },

  // Preso: arremessado ou atordoado. Nesse tempo o herói não anda, não ataca, não dá dash nem usa Senkai.
  heroiPreso(){ const p = this.p; return !!p.empurrao || p.tAtordoado > 0; },

  arremessarHeroi(ang, vel, dur){
    const p = this.p;
    p.empurrao = { vx: Math.cos(ang)*vel, vy: Math.sin(ang)*vel, t: dur };
    p.dashT = 0; p.cortante = null; p.carga = 0; p.descanso = null; p.kx = p.ky = 0;
    this.interromperCura();
    p.invul = Math.max(p.invul, dur + REGRA.atordoaHeroi);   // não apanha de novo enquanto está caído
  },

  atordoarHeroi(s, naParede){
    const p = this.p; p.tAtordoado = s; som('atordoado');
    this.texto(p.x, p.y - 60, naParede ? 'Bateu na parede! Atordoado!' : 'Atordoado!', '#ffd34d');
  },

  // Botão direito do mouse: dash na direção do cursor. Gasta só stamina (o dash cortante é que gasta 1 sk).
  iniciarDash(){
    const p = this.p;
    if (this.heroiPreso()) return;
    if (!this.dash) { this.texto(p.x, p.y - 48, 'Você ainda não sabe fazer isso', '#9fb8bf'); return; }
    if (p.dashT > 0 || p.dashCd > 0 || p.descanso !== null || p.carga > 0 || p.curaT > 0) return;
    const custo = this.custoDash();
    if (p.st < custo) { this.texto(p.x, p.y - 48, 'Sem stamina', '#9fb8bf'); return; }
    if (this.usaMouse()) this.mirar();   // sem mouse, vale a direção em que o herói está virado
    const a = p.ang;
    p.dvx = Math.cos(a)*REGRA.velDash; p.dvy = Math.sin(a)*REGRA.velDash;
    som('dash'); p.dashT = REGRA.duracaoDash; p.dashCd = .35; p.st -= custo; p.tSt = 0; p.invul = Math.max(p.invul, REGRA.duracaoDash);
    p.tentouCortante = false; p.cortante = null; p.tInicioDash = this.agora; p.dashIni = { x: p.x, y: p.y }; p.dashDir = a;
    // dash cortante: ataque até 0,3 s antes do dash (o outro jeito, ataque até 0,1 s depois, fica em atacar())
    if (this.agora - (p.tAtaqueInput ?? -9) <= REGRA.janelaDashCortante) this.tentarDashCortante();
    else if (this.jogandoNoCelular() && this.agora - (p.tEspaco ?? -9) <= REGRA.janelaSocoSenkaiToque) { if (this.tentarDashCortante()) p.tEspaco = -9; }   // celular: Senkai e depois Dash = dash cortante de Senkai
  },

  // Dash + ataque juntos: 50% de chance (75% com o Senkai nas mãos) de cortar tudo pelo caminho e dar um soco no fim.
  // Quem é atingido não consegue revidar e fica atordoado por 1 segundo. Custa 1 sk, só quando dá certo.
  tentarDashCortante(){
    const p = this.p;
    if (p.tentouCortante || !this.dashCortante || this.noBoxe()) return false;   // o dash cortante é aprendido num minigame com o Robson
    p.tentouCortante = true;
    if (p.ferida) return false;   // ferida grave: sem Senkai
    if (!this.senkai || !this.podeUsar(REGRA.custoDashSk)) { this.texto(p.x, p.y - 60, 'Senkai insuficiente para o dash cortante', '#8fa7ad'); return false; }
    // Espaço junto (três botões: Espaço + ataque + dash): dash cortante de Senkai. 40% erra, 30% normal (2 sk), 30% com Senkai (3 sk)
    const tres = this.agora - (p.tEspaco ?? -9) <= (this.jogandoNoCelular() ? REGRA.janelaSocoSenkaiToque : REGRA.janelaSocoSenkai + .05), item = this.itemEquipado(), arma = !!(item && item.arma);
    let senkai = false;
    if (tres) {
      if (!this.podeUsar(REGRA.custoDashSkSenkai)) { this.texto(p.x, p.y - 60, 'Senkai insuficiente para o dash cortante de Senkai', '#8fa7ad'); return false; }
      const r = Math.random();
      if (r < REGRA.chanceDashSkErro) { this.texto(p.x, p.y - 60, 'O dash cortante de Senkai não encaixou', '#8fa7ad'); som('falhou'); p.atkPendente = null; return false; }
      senkai = r >= REGRA.chanceDashSkErro + REGRA.chanceDashSkNormal;
      this.gastarSenkai(senkai ? REGRA.custoDashSkSenkai : REGRA.custoDashSkNormal); if (this.estado !== 'jogando') return false;
    } else {
      // chance: 75% segurando uma arma (como o machadinho); 50% de mãos vazias
      const chance = arma ? REGRA.chanceDashCortanteArma : REGRA.chanceDashCortante;
      if (Math.random() >= chance) { this.texto(p.x, p.y - 60, 'O golpe não encaixou no dash', '#8fa7ad'); p.atkPendente = null; return false; }
      this.gastarSenkai(REGRA.custoDashSk); if (this.estado !== 'jogando') return false;   // o dash cortante gasta 1 sk
    }
    p.atkPendente = null;   // o ataque que estava esperando o Espaço virou o dash cortante
    // o dash cortante vai 50% mais longe que o dash normal (contando desde o começo do dash)
    p.dashT = Math.max(REGRA.duracaoDash*.7, REGRA.duracaoDash*REGRA.multDistCortante - (this.agora - (p.tInicioDash ?? this.agora)));
    p.cortante = { senkai, atingidos: new Set() };
    p.invul = Math.max(p.invul, p.dashT + .3); p.golpe = .18; p.recarga = Math.max(p.recarga, .3); p.ultimoCombate = this.agora;
    this.texto(p.x, p.y - 60, senkai ? 'Dash cortante de Senkai!' : 'Dash cortante!', senkai ? hex(this.corSenkai) : '#fff1a8');
    this.cortarNoCaminho();
    return true;
  },

  // Área do dash cortante, parte 1: o corredor entre onde o dash começou e onde o herói está agora.
  cortarNoCaminho(){
    const p = this.p, c = p.cortante; if (!c) return;
    if (!p.dashIni) p.dashIni = { x: p.x, y: p.y };
    const a = p.dashIni, bx = p.x - a.x, by = p.y - a.y, L2 = bx*bx + by*by || 1;
    for (const e of this.inimigos) {
      const t = Math.max(0, Math.min(1, ((e.x - a.x)*bx + (e.y - a.y)*by)/L2));
      const qx = a.x + bx*t, qy = a.y + by*t;
      if (Math.hypot(e.x - qx, e.y - qy) <= REGRA.larguraCorte + e.r && this.visao(qx, qy, e.x, e.y, null)) this.golpeDoCorte(e);   // não corta através de muros
    }
    if (this.dourado) this.cortarDourado(a, bx, by, L2, c.atingidos);   // o cogumelo dourado do Reino dos Cogumelos (src/sistemas/cogumeloRaivoso.js)
    // árvores no corredor ou logo à frente caem (assim o dash segue em frente)
    const fx = p.x + Math.cos(p.dashDir)*20, fy = p.y + Math.sin(p.dashDir)*20;
    for (const o of this.obstaculos) {
      if (!(o.arvore || o.roxa) || o.ativo === false) continue;
      const t = Math.max(0, Math.min(1, ((o.x - a.x)*bx + (o.y - a.y)*by)/L2));
      if (Math.hypot(o.x - (a.x + bx*t), o.y - (a.y + by*t)) <= REGRA.larguraCorte + o.r || Math.hypot(o.x - fx, o.y - fy) <= p.r + o.r + 4)
        this.derrubarArvore(o, o.x - p.x);
    }
  },

  // Área do dash cortante, parte 2: o soco no fim do dash, à frente do herói.
  socoFinal(){
    const p = this.p, c = p.cortante; if (!c) return;
    const cx = p.x + Math.cos(p.dashDir)*34, cy = p.y + Math.sin(p.dashDir)*34;
    for (const e of this.inimigos) if (Math.hypot(e.x - cx, e.y - cy) <= REGRA.alcanceSocoFinal + e.r && this.visao(p.x, p.y, e.x, e.y, null)) this.golpeDoCorte(e);
    for (const o of this.obstaculos) if ((o.arvore || o.roxa) && o.ativo !== false && Math.hypot(o.x - cx, o.y - cy) <= REGRA.alcanceSocoFinal + o.r) this.derrubarArvore(o, o.x - p.x);   // o soco final também derruba árvores
    // rastro do corte (corredor + soco), some em 0,3 s
    const g = this.add.graphics().setDepth(p.y + 1), cor = c.senkai ? this.corSenkai : 0xfff1a8;
    g.lineStyle(REGRA.larguraCorte*2, cor, .28).lineBetween(p.dashIni.x, p.dashIni.y - 12, p.x, p.y - 12);
    g.fillStyle(cor, .35).fillCircle(cx, cy - 12, REGRA.alcanceSocoFinal);
    this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
    this.particulas.setParticleTint(cor); this.particulas.explode(12, cx, cy - 12);
  },

  // Um acerto do dash cortante (cada inimigo só leva um por dash).
  golpeDoCorte(e){
    const p = this.p, c = p.cortante;
    if (!e.s.visible || c.atingidos.has(e) || e.fase === 'pulando') return;
    c.atingidos.add(e);
    const base = this.danoGolpe(c.senkai);
    const critico = Math.random() < REGRA.chanceCritico, dano = critico ? Math.round(base*REGRA.multCritico) : base;
    const cor = critico ? '#ffd34d' : c.senkai ? hex(this.corSenkai) : '#fff1a8';
    this.particulas.setParticleTint(c.senkai ? this.corSenkai : 0xfff1a8); this.particulas.explode(10, e.x, e.y - 16);
    const arma = this.itemEquipado(), armado = !!(arma && arma.arma);
    this.ferirInimigo(e, dano, (critico ? 'CRÍTICO! ' : '') + dano + (armado && arma.multDanoArma ? ' (x2)' : ''), cor, false);   // duas espadas: dano em dobro também no dash
    if (armado && arma.veneno && e.vida > 0 && e.s.visible) this.envenenarInimigo(e, arma.veneno.s, arma.veneno.dps);   // adaga venenosa também no dash
    if (e.vida > 0) this.atordoar(e, REGRA.atordoaDashCortante);
  },

  // Posição e animação do herói, seta de mira, arco do golpe e anel de descanso.
  desenharJogador(dt){
    const p = this.p;
    this.boneco.c.setPosition(p.x, p.y).setDepth(p.y).setAlpha(p.invul > 0 && p.dashT <= 0 && Math.floor(p.invul*12) % 2 ? .4 : 1);
    this.boneco.vestir(this.vestido);   // armaduras vestidas aparecem no corpo (src/entidades/HeroiSprite.js)
    this.boneco.atualizar(dt, { anda: this._anda, vel: this._vel, ang: p.ang, golpe: p.golpe > 0 ? 1 - p.golpe/.18 : p.refletir > 0 ? .5 : -1,   // na reflexão, o Xeno fica com a mão estendida
      agachado: p.agachado || p.descanso !== null, carregando: p.carga > 0, curando: p.curaT > 0, envenenado: p.veneno > 0, arma: this.bolaFora ? null : this.itemEquipado(), armaBrilho: p.corteRapido > 0 || p.preciso > 0, aura: p.berserk > 0,
      energizado: (p.energizado && (p.tEnergia > 1 || Math.floor(p.tEnergia*10) % 2 === 0)) || p.refletir > 0 || p.corteRapido > 0 });
    this.seta.setPosition(p.x + Math.cos(p.ang)*26, p.y - 16 + Math.sin(p.ang)*22).setRotation(p.ang).setDepth(p.y + 1);
    this.arco.clear();
    if (p.descanso !== null) {
      const f = p.descanso / REGRA.descansoCampo;
      this.arco.lineStyle(5, 0x0b141a, .8).strokeCircle(p.x, p.y - 56, 11);
      this.arco.lineStyle(4, 0xffd34d, 1).beginPath().arc(p.x, p.y - 56, 11, -Math.PI/2, -Math.PI/2 + f*Math.PI*2).strokePath();
    }
    if (p.tAtordoado > 0) for (let i = 0; i < 3; i++) {
      const a = this.agora*6 + i*2.09;
      this.arco.fillStyle(0xffd34d, 1).fillCircle(p.x + Math.cos(a)*14, p.y - 58 + Math.sin(a)*4, 3);
    }
    if (p.golpe > 0) {
      const a = 1 - p.golpe/.18;
      this.arco.fillStyle(p.revestido ? 0x7fe7ff : 0xffffff, .55*(1 - a*.6));
      this.arco.slice(p.x, p.y - 12, this.alcanceGolpe() + 2, p.ang - 1.15, p.ang - 1.15 + 2.3*Math.min(1, a*1.6 + .2), false); this.arco.fillPath();
    }
    this.barraVidaOnline();
  },

  // Normal online: barrinha de vida em cima da cabeça de cada pessoa do grupo (como a dos aliados do computador).
  // Cada um vê a dos companheiros, mas não a própria: a do convidado vai no desenho dele (que a tela dele não copia)
  // e a do anfitrião vai num desenho à parte, que a câmera do anfitrião não mostra.
  barraVidaOnline(){
    const online = !!(this.onlineNormal && !(this.ehConvidado && this.ehConvidado()) && this.jogadores && this.jogadores.length > 1);
    const anfitriao = this.jogAtivo === 0 || !this.jogadores;
    if (anfitriao && this.gVidaHost && this.gVidaHost.scene) this.gVidaHost.clear();
    if (!online || this.ehBot()) return;
    let g = this.arco;
    if (anfitriao) {
      if (!this.gVidaHost || !this.gVidaHost.scene) { this.gVidaHost = this.add.graphics().setDepth(90000); this.cameras.main.ignore(this.gVidaHost); }
      g = this.gVidaHost;
    }
    const p = this.p, f = Math.max(0, p.vida/this.h.vida), by = p.y - 62;
    g.fillStyle(0x0b141a, .85).fillRect(p.x - 17, by, 34, 6);
    g.fillStyle(this.critico() ? 0xff4646 : 0x8dff9a, 1).fillRect(p.x - 16, by + 1, 32*f, 4);
    g.fillStyle(this.corSenkai || 0xffffff, 1).fillRect(p.x - 17, by - 2, 34, 2);   // faixinha com a cor do herói
  },

  // Espaço apertado: marca a hora (block perfeito e soco de Senkai). Se um golpe chegou há pouquíssimo tempo, vira perfect block.
  apertarEspaco(){
    const p = this.p; p.tEspaco = this.agora;
    // anti-spam: apertar de novo antes de REGRA.esperaPerfect não arma o perfect block (e conta o tempo de novo).
    // Assim, quem fica martelando o Espaço nunca acerta o perfect; só o block normal (segurando) continua valendo.
    const spam = this.agora - (p.tUltEspaco ?? -9) < REGRA.esperaPerfect; p.tUltEspaco = this.agora;
    p.nSpam = spam ? (p.nSpam || 0) + 1 : 0;
    if (spam) { p.tPerfect = -9; if (p.nSpam >= 3 && !(this.agora - (p.tAvisoSpam ?? -9) < 2) && !p.morto) { p.tAvisoSpam = this.agora; this.texto(p.x, p.y - 66, 'Calma! Espaço demais', '#9fb8bf'); } }
    else p.tPerfect = this.agora;
    if (this.jogandoNoCelular() && this.senkai && !p.morto) this.texto(p.x, p.y - 66, 'Senkai pronto! Ataque ou dash', '#8ff0ff');   // celular: arma o próximo golpe
    const g = p.ultimoGolpeRecebido;
    if (g && !g.perfeito && !spam && this.agora - g.t <= REGRA.janelaPerfect && !p.morto) {   // apertou logo depois do golpe: devolve a diferença
      const certo = Math.round(g.semBlock*(1 - REGRA.reducaoPerfect)); g.perfeito = true;
      p.vida = Math.min(this.h.vida, p.vida + Math.max(0, g.dano - certo)); this.avisoBlock(true);
    }
    // ataque apertado há até 0,1 s esperando o Espaço: vira soco de Senkai
    if (p.atkPendente !== null && p.atkPendente !== undefined && this.agora - p.atkPendente <= REGRA.janelaSocoSenkai) { p.atkPendente = null; this.golpear('senkai'); }
  },

  avisoBlock(perfeito){
    const p = this.p;
    this.texto(p.x, p.y - 74, perfeito ? 'PERFECT BLOCK!' : 'Block!', perfeito ? '#7fffd4' : '#c9d4d8');
    som(perfeito ? 'perfectBlock' : 'block');
    if (perfeito) { this.particulas.setParticleTint(0x7fffd4); this.particulas.explode(14, p.x, p.y - 24); }
  },

  tomarDano(bruto, de){
    if (de && this.inimigos.includes(de)) { de.hostil = this.agora; (de.atacou || (de.atacou = {}))[this.jogAtivo || 0] = this.agora; }   // quem atacou quem (modos dos aliados, src/sistemas/bots.js)   // esse bicho atacou alguém do grupo: os aliados (src/sistemas/bots.js) revidam
    const p = this.p; if (p.invul > 0 || this.devInvencivel || p.conversando) return false;   // (conversando: Normal online, o jogo não para enquanto alguém lê)
    if (this.refletirAtaque(de, bruto)) return false;   // reflexão do Xeno: o golpe volta para quem atacou
    p.tCritSk = 0;   // o crítico por falta de Senkai só acaba depois de 10 s SEM levar dano
    // no estado crítico por falta de Senkai, o herói leva o dobro de dano
    const mult = p.reservaAtiva ? REGRA.multDanoCritico : 1;
    let dano = Math.max(1, Math.round(bruto * mult * ((de && de.multGrupo) || 1) * this.multDanoRecebido(de) * (1 - this.resistencia()*REGRA.reducaoPorR)));   // dificuldade e noite (src/sistemas/mundo.js)
    // block: Espaço na hora do golpe = perfect block (-80%); segurando Espaço = block (-30%)
    const semBlock = dano, perfeito = this.agora - (p.tPerfect ?? -9) <= REGRA.janelaPerfect;
    if (perfeito) { dano = Math.max(0, Math.round(dano*(1 - REGRA.reducaoPerfect))); this.avisoBlock(true); }
    else if (p.bloqueando) { dano = Math.max(1, Math.round(dano*(1 - REGRA.reducaoBlock))); this.avisoBlock(false); }
    p.ultimoGolpeRecebido = { t: this.agora, dano, semBlock, perfeito };   // (Espaço logo depois do golpe também vale perfect block)
    if (this.semMorte || this.noBoxe() || p.comoCogumelo) dano = Math.min(dano, p.vida - 1);   // (o Cogumelo 1, no lugar do Yone, também não cai)   // no boxe ninguém morre: com 1 de vida, perdeu a rodada   // depois que o skinwalker vira quimera, o herói fica com 1 de vida, no mínimo
    if (p.descanso !== null) { p.descanso = null; this.texto(p.x, p.y - 70, 'Descanso interrompido!', '#ff8fa3'); }
    if (p.carga > 0) { p.carga = 0; this.texto(p.x, p.y - 70, 'Concentração interrompida', '#8fa7ad'); }
    this.interromperCura();
    if (dano > 0) this.desafioDano();   // desafio Intocável (src/sistemas/desafios.js)
    som('dano'); p.vida -= dano; p.invul = .8; p.ultimoCombate = this.agora; p.ultimoDano = this.agora; p.acumulo = 0;
    const dx = p.x - de.x, dy = p.y - de.y, d = Math.hypot(dx, dy) || 1; p.kx = dx/d*280; p.ky = dy/d*280;
    this.texto(p.x, p.y - 44, '-' + dano + (mult > 1 ? ' (x2)' : ''), mult > 1 ? '#ff2a3a' : '#ff6b6b'); if (!this.ehBot()) this.cameras.main.shake(120, .006); this.piscarTela('#ff2a3a');
    if (this.noBoxe() && p.vida <= 1) this.fimRodadaBoxe(false);
    if (p.vida <= 0 && this.salvarYoneAldeia && this.salvarYoneAldeia(p)) return true;   // (a aldeia: o Yone cai e o Erik toma conta)
    if (p.vida <= 0) { p.vida = 0; this.fimDeJogo('Você desmaiou: a vida chegou a zero.'); }
    else this.testarFerida();
    return true;
  },

  // Ferida grave: ao cair abaixo de 10% da vida, 3% de chance. Lento, sem cura e sem Senkai até a curandeira tratar.
  testarFerida(){
    const p = this.p; if (p.ferida || this.noBoxe() || this.semMorte || this.modoPvp) return;
    if (p.vida >= this.h.vida*FERIDA.abaixoDe) { p.testouFerida = false; return; }
    if (p.testouFerida) return;   // um teste por vez que a vida cai abaixo de 10%
    p.testouFerida = true;
    if (Math.random() >= FERIDA.chance) return;
    p.ferida = true; p.energizado = false; this.interromperCura('Ferida grave!');
    this.texto(p.x, p.y - 80, 'FERIDA GRAVE!', '#ff4646'); this.piscarTela('#ff2a3a'); som('falhou');
    this.faixa(`${this.h.nome} sofreu uma ferida grave: fica lento e não consegue usar Senkai nem se curar. Só a curandeira da vila trata (de graça).`, 6000);
  },
  feridaImpede(){ const p = this.p; if (p.comoCogumelo) return true; if (!p.ferida) return false; if (!(this.agora - (p.tAvisoFerida || -9) < 1.5)) { p.tAvisoFerida = this.agora; this.texto(p.x, p.y - 56, 'Ferida grave: procure a curandeira', '#ff8f8f'); } return true; },

  // Descanso na fogueira (cerca de 5 s): o herói se senta virado para o fogo, a câmera se aproxima,
  // brasas sobem, "z z z" saem da cabeça dele, a noite passa (tela escura e quente) e ele acorda recuperado.
  descansar(fogo){
    const p = this.p, cam = this.cameras.main, idx = this.jogAtivo, boneco = this.boneco, seta = this.seta;
    const remoto = this.jogadorRemoto && this.jogadorRemoto();   // Normal online: quem descansa é um convidado (a câmera daqui não vai até ele)
    const noContexto = fn => this.comJogador(idx, fn);
    this.interromperCura('Cura interrompida pelo descanso');
    this.estado = 'cena'; this.descansandoFogo = true; p.descanso = null; p.carga = 0; p.energizado = false; p.dashT = 0; p.cortante = null;
    this.hud('aviso', 'd', 'none');
    const fx = fogo ? fogo.x : p.x, fy = fogo ? fogo.y : p.y;
    // senta virado para o fogo
    p.ang = Math.atan2(fy - p.y, fx - p.x);
    boneco.atualizar(0, { anda: false, ang: p.ang, golpe: -1, agachado: true });
    boneco.c.setPosition(p.x, p.y).setDepth(p.y).setAlpha(1);
    seta.setVisible(false); this.arco.clear();
    // câmera chega perto
    if (!remoto) {
      cam.stopFollow();
      cam.pan((p.x + fx)/2, (p.y + fy)/2 - 10, 900, 'Sine.easeInOut');
      cam.zoomTo(1.7*this.zoomBase, 900, 'Sine.easeInOut');
    }
    // o fogo cresce e brasas sobem
    const brasas = this.add.particles(fx, fy - 8, 'faisca', {
      speedY: { min: -70, max: -30 }, speedX: { min: -18, max: 18 }, lifespan: 1500, frequency: 60,
      scale: { start: .55, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffb347, 0xff6a1f, 0xffd34d]
    }).setDepth(fy + 3);
    if (fogo && fogo.luz) this.tweens.add({ targets: fogo.luz, scale: 1.75, alpha: .9, duration: 900, yoyo: true, hold: 2600 });
    // "z z z" saindo da cabeça
    const zs = this.time.addEvent({ delay: 650, repeat: 5, startAt: 200, callback: () => {
      const z = this.add.text(p.x + 6, p.y - 52, 'z', { fontFamily: 'Chakra Petch, sans-serif', fontSize: '16px', color: '#e8f4ff', stroke: '#0b141a', strokeThickness: 3 }).setDepth(90003);
      this.tweens.add({ targets: z, x: z.x + 16, y: z.y - 34, alpha: 0, scale: 1.6, duration: 1400, onComplete: () => z.destroy() });
    } });
    // a noite passa
    this.time.delayedCall(2200, () => {
      cam.fadeOut(900, 26, 12, 4);
      this.faixa('A noite passa junto à fogueira...', 1800); som('noite');
    });
    this.time.delayedCall(3500, () => noContexto(() => {
      // recuperado (durante a tela escura)
      p.vida = this.h.vida; p.sk = this.h.sk; p.reservaAtiva = false; p.reserva = 0; p.tCritSk = 0; p.st = REGRA.staminaMax; p.descanso = null; p.veneno = 0;
      this.amanhecer();   // a noite passou junto à fogueira
      this.repovoarMonstros();   // durante a noite, os monstros voltam
      if (this.jogadores) this.descansarParceiro(fx, fy);   // 2 jogadores: quem estiver perto da fogueira também descansa
      cam.fadeIn(1000, 26, 12, 4); som('manha');
      if (!remoto) { cam.zoomTo(this.zoomBase, 1000, 'Sine.easeInOut'); cam.pan(p.x, p.y, 1000, 'Sine.easeInOut'); }
    }));
    this.time.delayedCall(4600, () => {
      brasas.stop(); this.time.delayedCall(1600, () => brasas.destroy());
      zs.remove();
      if (!remoto) cam.startFollow(boneco.c, true, .12, .12);
      seta.setVisible(true);
      this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(18, p.x, p.y - 20);
      this.texto(p.x, p.y - 56, 'Descansou! Vida e Senkai cheios', '#ffd34d');
      this.estado = 'jogando'; this.descansandoFogo = false;
      noContexto(() => { this.salvar(); this.abrirAtributos(); this.verificarDiaFestival(); });   // a noite passou: o festival pode começar
    });
  },

  fimDeJogo(motivo){
    if (this.estado === 'fim') return;
    if (this.onlineDados) { this.morriOnline(); return; }   // PvP online: vira espectador (src/sistemas/online.js)
    if (this.pvpDados) { this.fimPvp(); return; }   // PvP: quem caiu perdeu (src/sistemas/pvp.js)
    if (this.invasao && this.kaiserCaiuNaInvasao && this.kaiserCaiuNaInvasao()) return;   // museu: o Kaiser caiu e o Yone (jogador) assume
    // 2 jogadores: se o outro ainda está de pé, este vira um túmulo (src/sistemas/coop.js)
    if (this.jogadores && (!this.invasao || this.ehBot()) && this.heroisVivos().filter(i => i !== this.jogAtivo).length) { this.cairJogador(motivo); return; }   // na invasão do museu, qualquer jogador que cair faz a invasão recomeçar
    if (this.lutaRaivoso && !this.lutaRaivoso.fim) { this.raivosoPerdeu(); return; }
    if (this.ultimoDePePorto && this.ultimoDePePorto()) return;   // luta do Linus, depois da barreira: o último a cair continua vivo (src/sistemas/porto.js)   // arena do Cogumelo Raivoso: todos voltam para o reino
    if (this.jogadores) this.usar(0);
    $('fimTitulo').textContent = 'Game over'; $('bDeNovo').textContent = 'Tentar de novo (R)'; $('bTrocar').textContent = 'Trocar herói (Enter)'; $('bDeNovo').disabled = false;
    this.estado = 'fim'; $('fimMotivo').textContent = motivo; $('fimDica').textContent = this.dicaDerrota(); $('fim').classList.add('on'); som('morte'); this.conquistar('morrer');
    const perda = this.punirMorte();   // as moedas vão para um túmulo e, às vezes, perde um item (src/sistemas/save.js)
    if (perda) $('fimMotivo').textContent = motivo + ' ' + perda;
    if (this.modoDev) {   // teste de desenvolvedor: depois do game over, volta ao lobby sozinho
      $('fimMotivo').textContent = motivo + ' Voltando ao lobby...';
      const tok = this.cenaToken; setTimeout(() => { if (this.cenaToken === tok && this.estado === 'fim') this.scene.restart({ tela: 'lobby' }); }, 2500);
    }
    this.tweens.add({ targets: this.boneco.c, angle: 90, alpha: .5, duration: 400 });
  }
};
