import { som } from '../audio/efeitos.js';

// Coisas que conversam entre si (deixam o jogo mais rico sem botões novos):
//   - combo de grupo: bater num monstro logo depois de OUTRO herói bater dá +25% ("Combo!");
//     bater num monstro atordoado dá +30% ("Crítico!");
//   - empurrão forte: o monstro que voa contra uma árvore, pedra ou parede fica tonto e se machuca;
//     se voar contra outro monstro, os dois se machucam ("Trombada!");
//   - bananas dos macacos também acertam os monstros que passam na frente;
//   - anel de impacto no ponto do golpe.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const INTER = {
  combo: { janela: 1.5, mult: 1.25 },        // segundos entre golpes de heróis diferentes; bônus
  critico: { mult: 1.3 },                    // monstro atordoado
  empurrao: { minimo: 150, tonto: .8, dano: 4, trombada: 5, espera: 2.5 },   // velocidade do empurrão que conta; segundos tonto; danos; espera até poder bater de novo (sem prender o monstro tonto para sempre)
  banana: { dano: 6 },
};

// monstros comuns (os chefes e as lutas especiais têm regras próprias)
const ESPECIAIS = new Set(['chefe', 'skinwalker', 'boxeador', 'invasor', 'cogumeloGigante', 'miniCogumelo', 'pvpAlvo']);
export const monstroComum = e => !ESPECIAIS.has(e.tipo);

export const sistemaInteracoes = {
  // Chamado em ferirInimigo antes de tirar a vida. Devolve o dano (talvez com bônus) e mostra o aviso.
  bonusGolpe(e, dano){
    const id = this.heroiId, agora = this.agora;
    let mult = 1, aviso = null, cor = '#ffd34d';
    const tonto = e.tStun > 0 || e.fase === 'atordoado';
    if (e.ultHeroi && e.ultHeroi !== id && agora - e.tUltHeroi < INTER.combo.janela) {
      e.combo = (e.combo || 1) + 1; mult *= INTER.combo.mult; aviso = e.combo > 2 ? `Combo x${e.combo}!` : 'Combo!';
    } else if (e.ultHeroi !== id || agora - e.tUltHeroi >= INTER.combo.janela) e.combo = 1;
    if (tonto) { mult *= INTER.critico.mult; aviso = aviso ? aviso + ' Crítico!' : 'Crítico!'; cor = '#ff9a4a'; }
    e.ultHeroi = id; e.tUltHeroi = agora; e.ultJog = this.jogAtivo || 0;
    if (aviso) this.texto(e.x, e.y - e.r*2 - 26, aviso, cor);
    return mult === 1 ? dano : Math.max(1, Math.round(dano*mult));
  },

  // Anel branco que abre no ponto do golpe (entre o herói e o monstro) e some rápido.
  anelImpacto(e, forte){
    const p = this.p, a = Math.atan2(e.y - p.y, e.x - p.x);
    const x = e.x - Math.cos(a)*e.r*.6, y = e.y - 16 - Math.sin(a)*e.r*.4;
    const g = this.add.graphics().setDepth(e.y + 40);
    const t = { r: 4 }, rMax = forte ? 26 : 16;
    this.tweens.add({ targets: t, r: rMax, duration: forte ? 170 : 120, ease: 'Quad.easeOut',
      onUpdate: () => { g.clear(); g.lineStyle(forte ? 3 : 2, 0xffffff, 1 - t.r/rMax*.85).strokeCircle(x, y, t.r); },
      onComplete: () => g.destroy() });
  },

  // Depois do monstro se mover: se estava voando de um empurrão forte, pode bater em algo.
  interacoesEmpurrao(e, ax0, ay0, dt){
    if (!monstroComum(e) || e.vida <= 0) return;
    const v = Math.hypot(e.kx, e.ky);
    if (v < INTER.empurrao.minimo) return;
    if (this.agora < (e.tBateu ?? -9)) return;
    const queria = v*dt, andou = Math.hypot(e.x - ax0, e.y - ay0);
    // trombada com outro monstro
    for (const o of this.inimigos) {
      if (o === e || !o.s.visible || o.vida <= 0 || !monstroComum(o)) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) > e.r + o.r + 2) continue;
      e.tBateu = o.tBateu = this.agora + INTER.empurrao.espera;
      o.kx = e.kx*.7; o.ky = e.ky*.7; e.kx *= .2; e.ky *= .2;
      this.texto((e.x + o.x)/2, Math.min(e.y, o.y) - 40, 'Trombada!', '#ffd34d'); som('impacto');
      this.cameras.main.shake(90, .003);
      this.machucarPorEmpurrao(e, INTER.empurrao.trombada); this.machucarPorEmpurrao(o, INTER.empurrao.trombada);
      o.tStun = Math.max(o.tStun || 0, INTER.empurrao.tonto*.6);
      return;
    }
    // bateu numa árvore, pedra ou parede (quase não andou do tanto que devia)
    if (queria > 3 && andou < queria*.35) {
      e.tBateu = this.agora + INTER.empurrao.espera; e.kx = e.ky = 0;
      e.tStun = Math.max(e.tStun || 0, INTER.empurrao.tonto);
      this.texto(e.x, e.y - e.r*2 - 10, 'Bateu!', '#ffd34d'); som('impacto');
      this.cameras.main.shake(80, .0025);
      this.machucarPorEmpurrao(e, INTER.empurrao.dano);
    }
  },

  // Dano que vem do cenário: conta para quem deu o último golpe (XP e moedas vão para ele).
  machucarPorEmpurrao(e, dano){
    if (e.vida <= 0) return;
    e.vida -= dano; e.flash = .12;
    this.achatar && this.achatar(e, .2);
    if (e.vida <= 0) { const k = e.ultJog || 0; if (this.jogadores) this.comJogador(k, () => this.matar(e)); else this.matar(e); }
  },

  // Banana voando passou por um monstro: acerta ele (os macacos não escolhem muito o alvo).
  bananaNoMonstro(b){
    for (const e of this.inimigos) {
      if (!e.s.visible || e.vida <= 0 || !monstroComum(e) || e.fase === 'dormindo') continue;
      if (Math.hypot(b.x - e.x, b.y - (e.y - 14)) > e.r + 8) continue;
      e.vida -= INTER.banana.dano; e.flash = .12; e.kx += b.vx*.4; e.ky += b.vy*.4;
      this.texto(e.x, e.y - e.r*2 - 8, 'Banana!', '#ffe066');
      if (e.vida <= 0) { const k = e.ultJog || 0; if (this.jogadores) this.comJogador(k, () => this.matar(e)); else this.matar(e); }
      return true;
    }
    return false;
  },

  // Os moradores comentam o que aconteceu de importante (uma vez por acontecimento, na primeira conversa depois dele).
  comentarioDoMomento(npc){
    const V = this.eventosVistos || {};
    const marcos = [
      ['douradoVencido', V.douradoVencido, ['Ouvi dizer que você pegou o lobo dourado! Ninguém nunca tinha conseguido.', 'Lobo dourado? Você? Que sorte, hein!', 'Dizem que o pelo do lobo dourado dá sorte. Você deve estar rico!']],
      ['estrelas', V.estrelas, ['Viu a chuva de estrelas? Dizem que o pó delas enche a gente de energia.', 'Eu fiz um pedido na chuva de estrelas. Não conto qual!', 'Choveu estrela ontem à noite! Achou alguma?']],
      ['sombrios', V.sombrios, ['Depois que o Lobo Gigante caiu, uns lobos sombrios andam aparecendo à noite. Cuidado.', 'À noite eu tranco a porta: tem lobo de olho azul rondando.', 'Os lobos sombrios só saem no escuro. De dia, nem sinal deles.']],
      ['dourado', V.dourado, ['Alguém viu um lobo dourado correndo na floresta! Ele foge de todo mundo.', 'Um lobo dourado? Se pegar, divide comigo!']],
      ['festival', this.festivalRes, ['Que festival, hein! Ainda tô falando daquelas lutas.', 'Nunca vi a praça tão cheia quanto no festival!', 'Vi você no festival. Que coragem!']],
      ['lobo', this.chefeDerrotado, ['Vocês derrotaram o Lobo Gigante! Agora dá pra dormir sem ouvir uivo.', 'Ouvi dizer que foi você que venceu o Lobo Gigante. Obrigado!', 'Desde que o Lobo caiu, as crianças voltaram a brincar lá fora.']],
    ];
    for (const [id, feito, frases] of marcos) {
      if (!feito) continue;
      const vistos = npc._comentou || (npc._comentou = new Set());
      if (vistos.has(id)) return null;   // (o mais recente já foi comentado)
      vistos.add(id);
      let h = 0; for (const ch of npc.id) h = (h*31 + ch.charCodeAt(0)) % 997;
      return frases[h % frases.length];
    }
    return null;
  },

  // Uma fala/dica diferente a cada derrota (não repete a anterior).
  dicaDerrota(){
    let i; do { i = Math.floor(Math.random()*DICAS_DERROTA.length); } while (i === this._ultDica && DICAS_DERROTA.length > 1);
    this._ultDica = i; return DICAS_DERROTA[i];
  },
};

// Falas e dicas na tela de derrota (uma diferente a cada vez). Ensinam o jogo e dão vontade de tentar de novo.
export const DICAS_DERROTA = [
  'Robson: "Cair faz parte. Levantar é o treino."',
  'Robson: "Até eu já apanhei de um lobo. Uma vez. Não conta pra ninguém."',
  'Robson: "Respira. Olha o que te pegou. Agora volta lá."',
  'Robson: "Músculo nenhum ganha de quem não desiste."',
  'Robson: "Ninguém nasce forte. A gente vai ficando."',
  'Dica: defender no instante exato do golpe faz uma defesa perfeita.',
  'Dica: suas moedas ficam num túmulo perto de onde você caiu. Bata nele para recuperar, mas cuidado: se cair de novo antes, elas somem.',
  'Robson: "Volta lá e pega o que é seu. As moedas não andam sozinhas."',
  'Dica: bater num monstro logo depois de um aliado dá Combo (+25%).',
  'Dica: monstro tonto leva Crítico (+30%). Empurre ele contra uma árvore!',
  'Dica: jogar um monstro contra outro machuca os dois.',
  'Dica: as bananas dos macacos também acertam os monstros. Use isso.',
  'Dica: agachado, os monstros demoram mais para te notar.',
  'Dica: segure Cura para trocar Senkai por vida (fora do veneno).',
  'Dica: o dash deixa você intocável por um instante.',
  'Dica: descansar na fogueira recupera tudo e salva o jogo.',
];
