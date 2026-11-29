import { REGRA } from '../regras.js';
import { $, fmt } from '../util.js';
import { xpParaSubir } from '../sistemas/progresso.js';

// Interface: textos flutuantes, faixas de aviso e o painel de vida, Senkai e stamina.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaHud = {
  texto(x, y, msg, cor){
    const t = this.add.text(x, y, msg, { fontFamily: 'Chakra Petch, sans-serif', fontSize: '20px', color: cor, stroke: '#0b141a', strokeThickness: 4 }).setOrigin(.5).setDepth(90003);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  },

  // Os cantos da tela piscam: vermelho = dano, branco rápido = concentração falhou, verde = Senkai concentrado.
  piscarTela(cor, tipo = 'unico'){
    const fl = $('flashTela'); fl.style.setProperty('--cor', cor);
    fl.className = ''; void fl.offsetWidth; fl.className = tipo;   // reinicia a animação
  },

  faixa(msg, ms){ const f = $('faixa'); f.textContent = msg; f.style.display = 'block'; clearTimeout(this._fx); this._fx = setTimeout(() => { f.style.display = 'none'; }, ms); },

  atualizarHud(){
    const p = this.p, h = this.h;
    $('bVida').style.width = (p.vida / h.vida * 100) + '%'; $('tVida').textContent = `${Math.ceil(p.vida)} / ${h.vida}`;
    const need = xpParaSubir(this.nivel), travado = this.nivel >= this.nivelMax();
    $('lNivel').textContent = `Nível ${this.nivel}`;
    $('tXp').textContent = travado && this.xp >= need ? 'máx. da área' : `${this.xp} / ${need} XP`;
    $('bXp').style.width = Math.min(100, this.xp/need*100) + '%';
    $('hPontos').textContent = this.pontos > 0 ? `+${this.pontos} ponto(s): descanse para distribuir` : '';
    $('bSt').style.width = (p.st / REGRA.staminaMax * 100) + '%'; $('tSt').textContent = `${Math.round(p.st)}`;
    const bSk = $('bSk'), est = $('tEstado');
    $('linhaSk').style.display = this.senkai ? '' : 'none';
    $('linhaSt').style.display = this.dash ? '' : 'none';
    if (this.chefe) $('bChefe').style.width = Math.max(0, this.chefe.vida/this.chefe.max*100) + '%';
    if (p.reservaAtiva) {
      const max = h.sk*REGRA.reservaPct;
      bSk.classList.add('reserva'); $('lSk').textContent = 'Reserva';
      bSk.style.width = Math.max(0, p.reserva / max * 100) + '%'; $('tSk').textContent = `${fmt(p.reserva)} / ${fmt(max)} sk`;
    } else {
      bSk.classList.remove('reserva'); $('lSk').textContent = 'Senkai';
      bSk.style.width = Math.max(0, p.sk / h.sk * 100) + '%'; $('tSk').textContent = `${fmt(Math.max(0, p.sk))} / ${fmt(h.sk)} sk`;
    }
    if (this.estado === 'cena') { est.className = ''; est.textContent = this.descansandoFogo ? 'Descansando junto à fogueira...' : ''; }
    else if (this.critico()) {
      est.className = 'alerta';
      const volta = p.reservaAtiva && p.vida >= REGRA.vidaCritica ? ` Volta ao normal em ${Math.ceil(REGRA.duracaoCriticoSenkai - (p.tCritSk || 0))} s sem levar dano.` : '';
      est.textContent = (p.reservaAtiva ? 'Estado crítico: Senkai zerado. Você leva o dobro de dano e usar Senkai pode ser fatal.' + volta : 'Estado crítico: vida abaixo de 10.') + (this.senkai ? ' Senkai volta 1 sk a cada 4 s.' : '') + (p.descanso !== null ? ` Descansando: ${Math.ceil(REGRA.descansoCampo - p.descanso)} s.` : ' Aperte F para descansar aqui (10 s) ou vá a uma fogueira.');
    } else {
      const falta = this.faltaRecuperar();
      est.className = '';
      if (p.veneno > 0) { est.className = 'alerta'; est.textContent = `Envenenado: -2 de vida por segundo (${Math.ceil(p.veneno)} s).`; }
      else if (p.curaT > 0) est.textContent = `Curando com Senkai (+${Math.round(p.curado)} de vida). Solte o Q para parar; levar dano interrompe.`;
      else if (p.berserk > 0) est.textContent = `Berserk: dobro de velocidade e de dano por ${Math.ceil(p.berserk)} s.`;
      else if (p.corteRapido > 0) est.textContent = `Corte rápido: alcance dobrado e acerto garantido por ${Math.ceil(p.corteRapido)} s.`;
      else if (p.refletir > 0) est.textContent = 'Reflexão pronta: o próximo ataque volta para quem atacou.';
      else if (this.barreiraK) est.textContent = `Barreira de pé por ${Math.ceil(this.barreiraK.t)} s.`;
      else if (p.energizado) est.textContent = `Senkai nas mãos por ${Math.ceil(p.tEnergia)} s: o próximo golpe é um soco de Senkai.`;
      else if (p.carga > 0) est.textContent = 'Concentrando o Senkai...';
      else if (p.descanso !== null) est.textContent = `Descansando: ${Math.ceil(REGRA.descansoCampo - p.descanso)} s. Mexer, atacar ou levar dano interrompe.`;
      else est.textContent = !this.senkai ? (this.tutorial === 0 ? 'Explore o mapa.' : '') : p.sk >= h.sk ? 'Senkai cheio' : falta > 0 ? `Senkai volta a recuperar em ${Math.ceil(falta)} s` : 'Recuperando Senkai: +1 sk por segundo';
    }
    $('vinheta').classList.toggle('on', this.critico() && this.estado !== 'cena');
    // escuridão dentro do túnel
    const dentro = this.tile(p.x, p.y) === 5 || this.tile(p.x, p.y) === 6;
    const esc = $('escuro'); esc.classList.toggle('on', dentro);
    if (dentro) { const v = this.cameras.main.worldView; esc.style.background = `radial-gradient(circle at ${p.x - v.x}px ${p.y - 14 - v.y}px, transparent 50px, rgba(4,3,2,.9) 190px)`; }
  }
};
