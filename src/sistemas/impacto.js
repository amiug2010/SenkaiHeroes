// Pacote de golpes ("sensação" de cada pancada):
//   - congelamento no impacto (hitstop): o jogo para por uns milésimos quando o golpe acerta; mais tempo nos golpes fortes;
//   - tremor da câmera proporcional ao golpe (golpe fraco quase nada, golpe final forte);
//   - o monstro achata e estica um instante quando apanha;
//   - câmera lenta rápida quando um chefe cai.
// No online o jogo não congela nem fica lento (seria para todo mundo); o tremor e o achatar continuam.
// Juntado à cena principal (src/cenas/Jogo.js), por isso usa `this` como a cena.

export const IMPACTO = {
  leve:  { para: .035, tremor: [70, .0018] },
  medio: { para: .06,  tremor: [120, .0045] },
  forte: { para: .1,   tremor: [220, .009] },
  lento: { dur: .7, escala: .3 },   // chefe derrotado: 0,7 s a 30% da velocidade
};

export const sistemaImpacto = {
  iniciarImpacto(){ this.tCongelado = 0; this.tLento = 0; this.definirEscalaTempo(1); },

  podeMexerNoTempo(){ return !this.onlineNormal && !this.modoPvp && !this.online; },

  // Chamado quando um golpe do herói acerta um monstro (combate.js: ferirInimigo).
  impactoGolpe(e, dano, matou){
    const forte = matou || dano >= 25 || e.tipo === 'chefe' && dano >= 15, medio = !forte && dano >= 12;
    const I = IMPACTO[forte ? 'forte' : medio ? 'medio' : 'leve'];
    if (this.podeMexerNoTempo()) this.tCongelado = Math.max(this.tCongelado || 0, I.para);
    const cam = this.cameras.main;
    if (!cam.shakeEffect.isRunning || forte) cam.shake(I.tremor[0], I.tremor[1]);
    this.achatar(e, forte ? .26 : medio ? .18 : .12);
    if (this.anelImpacto) this.anelImpacto(e, forte);   // anel no ponto do golpe (src/sistemas/interacoes.js)
  },

  // O monstro achata (mais largo e mais baixo) e volta ao normal, como se a pancada amassasse.
  achatar(e, q){
    const s = e.s; if (!s || !s.active || e.fase === 'transformando') return;
    if (e._tweenImp) { e._tweenImp.stop(); s.setScale(e._escImp[0], e._escImp[1]); }   // (volta ao tamanho de antes da pancada anterior)
    const bx = s.scaleX, by = s.scaleY; e._escImp = [bx, by];
    s.setScale(bx*(1 + q), by*(1 - q*.8));
    e._tweenImp = this.tweens.add({ targets: s, scaleX: bx, scaleY: by, duration: 160, ease: 'Back.easeOut', onComplete: () => { e._tweenImp = null; } });
  },

  // Chefe derrotado: câmera lenta rápida.
  camaraLenta(){
    if (!this.podeMexerNoTempo()) return;
    this.tLento = IMPACTO.lento.dur; this.definirEscalaTempo(IMPACTO.lento.escala);
  },

  definirEscalaTempo(k){
    this.escalaTempo = k;
    if (this.tweens) this.tweens.timeScale = k;
    if (this.time) this.time.timeScale = k;
    if (this.anims) this.anims.globalTimeScale = k;
  },

  // Chamado no começo de cada quadro com o tempo real (s). Devolve [congelado, dt do jogo].
  passarTempoImpacto(dt){
    if (this.tCongelado > 0) { this.tCongelado -= dt; return [true, 0]; }
    if (this.tLento > 0) {
      this.tLento -= dt;
      if (this.tLento <= 0) { this.definirEscalaTempo(1); return [false, dt]; }
      return [false, dt*IMPACTO.lento.escala];
    }
    return [false, dt];
  },
};
