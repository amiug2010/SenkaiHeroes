import { REGRA } from '../regras.js';
import { $, fmt } from '../util.js';
import { xpParaSubir } from '../sistemas/progresso.js';
import { TECNICAS } from '../sistemas/tecnicas.js';
import { paraToque } from './toque.js';

// Interface: textos flutuantes, faixas de aviso e o painel de vida, Senkai e stamina.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
export const sistemaHud = {
  texto(x, y, msg, cor){
    if (this.modoCelular) msg = paraToque(msg);
    const t = this.add.text(x, y, msg, { fontFamily: 'Chakra Petch, sans-serif', fontSize: '20px', color: cor, stroke: '#0b141a', strokeThickness: 4 }).setOrigin(.5).setDepth(90003);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  },

  // Os cantos da tela piscam: vermelho = dano, branco rápido = concentração falhou, verde = Senkai concentrado.
  piscarTela(cor, tipo = 'unico'){
    const fl = $('flashTela'); fl.style.setProperty('--cor', cor);
    fl.className = ''; void fl.offsetWidth; fl.className = tipo;   // reinicia a animação
  },

  faixa(msg, ms){ if (this.modoCelular) msg = paraToque(msg); const f = $('faixa'); f.textContent = msg; f.style.display = 'block'; clearTimeout(this._fx); this._fx = setTimeout(() => { f.style.display = 'none'; }, ms); },

  // Canto inferior esquerdo: as habilidades já aprendidas e as teclas de cada uma.
  atualizarAtalhos(){
    const T = TECNICAS[this.heroiId], l = [];
    const linha = (tecla, txt) => l.push(`<span><span class="tecla">${tecla}</span>${txt}</span>`);
    if (this.tecnica) linha('Z', `<b>${T.nome}</b> (${T.custo} sk)` + (this.recargaTecnica > 0 ? ` · recarga ${Math.ceil(this.recargaTecnica)} s` : ''));
    if (this.senkai) linha('Espaço', 'Senkai nas mãos (2 sk)');
    if (this.cura) linha('Q', 'segurar: cura de Senkai');
    if (this.dash) linha('Botão dir.', 'dash');
    if (this.dashCortante) linha('Ataque + dash', 'dash cortante (1 sk)');
    if (!this.modoCelular) { linha('R', 'mochila'); linha('M', 'mapa e diário'); }
    const html = l.join('');
    if (html !== this._atalhos) { this._atalhos = html; $('atalhos').innerHTML = html; }
  },

  // Escreve no HTML só quando o valor muda (mexer no HTML a cada quadro pesa, principalmente no celular).
  // tipo: 'w' largura (%), 't' texto, 'd' display, 'c' classe, 'h' html
  hud(id, tipo, v){
    const cache = this._hudCache || (this._hudCache = {}), k = id + tipo;
    if (cache[k] === v) return;
    cache[k] = v;
    const el = (this._hudEl || (this._hudEl = {}))[id] || (this._hudEl[id] = $(id));
    if (tipo === 'w') el.style.width = v + '%'; else if (tipo === 't') el.textContent = v; else if (tipo === 'd') el.style.display = v;
    else if (tipo === 'c') el.className = v; else if (tipo === 'h') el.innerHTML = v;
  },

  atualizarHud(){
    const p = this.p, h = this.h, pct = v => Math.round(Math.max(0, Math.min(100, v))*10)/10, toque = this.modoCelular;
    this.atualizarAtalhos();
    this.hud('bVida', 'w', pct(p.vida / h.vida * 100)); this.hud('tVida', 't', `${Math.ceil(p.vida)} / ${h.vida}`);
    const need = xpParaSubir(this.nivel), travado = this.nivel >= this.nivelMax();
    this.hud('lNivel', 't', `Nível ${this.nivel}`);
    this.hud('tXp', 't', travado && this.xp >= need ? 'máx. da área' : `${this.xp} / ${need} XP`);
    this.hud('bXp', 'w', pct(this.xp/need*100));
    this.hud('hPontos', 't', this.pontos > 0 ? `+${this.pontos} ponto(s): descanse para distribuir` : '');
    this.hud('bSt', 'w', pct(p.st / REGRA.staminaMax * 100)); this.hud('tSt', 't', `${Math.round(p.st)}`);
    this.hud('linhaSk', 'd', this.senkai ? '' : 'none');
    this.hud('linhaSt', 'd', this.dash ? '' : 'none');
    if (this.chefe) this.hud('bChefe', 'w', pct(this.chefe.vida/this.chefe.max*100));
    if (p.reservaAtiva) {
      const max = h.sk*REGRA.reservaPct;
      this.hud('bSk', 'c', 'reserva'); this.hud('lSk', 't', 'Reserva');
      this.hud('bSk', 'w', pct(p.reserva / max * 100)); this.hud('tSk', 't', `${fmt(p.reserva)} / ${fmt(max)} sk`);
    } else {
      this.hud('bSk', 'c', ''); this.hud('lSk', 't', 'Senkai');
      this.hud('bSk', 'w', pct(p.sk / h.sk * 100)); this.hud('tSk', 't', `${fmt(Math.max(0, p.sk))} / ${fmt(h.sk)} sk`);
    }
    let cls = '', txt;
    if (this.estado === 'cena') txt = this.descansandoFogo ? 'Descansando junto à fogueira...' : '';
    else if (this.critico()) {
      cls = 'alerta';
      const volta = p.reservaAtiva && p.vida >= REGRA.vidaCritica ? ` Volta ao normal em ${Math.ceil(REGRA.duracaoCriticoSenkai - (p.tCritSk || 0))} s sem levar dano.` : '';
      txt = (p.reservaAtiva ? 'Estado crítico: Senkai zerado. Você leva o dobro de dano e usar Senkai pode ser fatal.' + volta : 'Estado crítico: vida abaixo de 10.') + (this.senkai ? ' Senkai volta 1 sk a cada 4 s.' : '')
        + (p.descanso !== null ? ` Descansando: ${Math.ceil(REGRA.descansoCampo - p.descanso)} s.` : toque ? ' Use o botão de descanso (10 s) ou vá a uma fogueira.' : ' Aperte F para descansar aqui (10 s) ou vá a uma fogueira.');
    } else {
      const falta = this.faltaRecuperar();
      if (p.veneno > 0) { cls = 'alerta'; txt = `Envenenado: -${p.venenoDps || 2} de vida por segundo (${Math.ceil(p.veneno)} s).`; }
      else if (p.curaT > 0) txt = `Curando com Senkai (+${Math.round(p.curado)} de vida). ${toque ? 'Solte o botão' : 'Solte o Q'} para parar; levar dano interrompe.`;
      else if (p.berserk > 0) txt = `Berserk: dobro de velocidade e de dano por ${Math.ceil(p.berserk)} s.`;
      else if (p.corteRapido > 0) txt = `Corte rápido: alcance maior e acerto garantido por ${Math.ceil(p.corteRapido)} s.`;
      else if (p.refletir > 0) txt = 'Reflexão pronta: o próximo ataque volta para quem atacou.';
      else if (this.barreiraK) txt = `Barreira de pé por ${Math.ceil(this.barreiraK.t)} s.`;
      else if (p.energizado) txt = `Senkai nas mãos por ${Math.ceil(p.tEnergia)} s: o próximo golpe é um soco de Senkai.`;
      else if (p.carga > 0) txt = 'Concentrando o Senkai...';
      else if (p.descanso !== null) txt = `Descansando: ${Math.ceil(REGRA.descansoCampo - p.descanso)} s. Mexer, atacar ou levar dano interrompe.`;
      else txt = !this.senkai ? (this.tutorial === 0 ? 'Explore o mapa.' : '') : p.sk >= h.sk ? 'Senkai cheio' : falta > 0 ? `Senkai volta a recuperar em ${Math.ceil(falta)} s` : 'Recuperando Senkai: +1 sk por segundo';
    }
    this.hud('tEstado', 'c', cls); this.hud('tEstado', 't', txt);
    this.hud('vinheta', 'c', this.critico() && this.estado !== 'cena' ? 'on' : '');
    // escuridão dentro do túnel
    const dentro = this.tile(p.x, p.y) === 5 || this.tile(p.x, p.y) === 6;
    this.noTunel = dentro; this.hud('escuro', 'c', dentro ? 'on' : '');
    if (dentro) {   // o círculo de luz acompanha o herói na tela (contando o afastamento da câmera no celular)
      const cam = this.cameras.main, v = cam.worldView, z = cam.zoom, x = Math.round((p.x - v.x)*z), y = Math.round((p.y - 14 - v.y)*z);
      $('escuro').style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.round(50*z)}px, rgba(4,3,2,.9) ${Math.round(190*z)}px)`;
    }
  }
};
