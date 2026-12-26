import { REGRA , reservaMax } from '../regras.js';
import { $, fmt , tela } from '../util.js';
import { xpParaSubir } from '../sistemas/progresso.js';
import { TECNICAS } from '../sistemas/tecnicas.js';

const NOME_CURTO = { refletir: 'Reflexão', barreira: 'Barreira', arremessoPreciso: 'Arremesso', corteRapido: 'Corte rápido', berserk: 'Berserk' };
const ICONE_TECNICA = { refletir: '⟲', barreira: '⛨', arremessoPreciso: '◎', corteRapido: '⚔', berserk: '✊' };
import { paraToque } from './toque.js';
import { MODOS_ALIADOS } from '../sistemas/bots.js';

// teclas mostradas nos botões de habilidade (técnica, Senkai, cura, dash)
const ROTULOS_J1 = { tec: 'Z', sk: 'Espaço', atk: 'C', cura: 'Q', dash: 'V', soco: 'Esp+C' };
const ROTULOS_J2 = { tec: 'N', sk: ',', atk: 'O', cura: 'Y', dash: 'P', soco: ', + O' };

// Interface: textos flutuantes, faixas de aviso e o painel de vida, Senkai e stamina.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
// nome do chefe (como aparece na barra) -> moldura decorada da barra de vida
const TEMAS_CHEFE = [['Lobo Gigante', 'lobo'], ['Skinwalker', 'skinwalker'], ['Cogumelo Raivoso', 'raivoso'], ['Cacique', 'cacique'], ['Golem Ancião', 'golem'], ['Linus', 'linus']];
export const sistemaHud = {
  texto(x, y, msg, cor){
    if (this.modoCelular) msg = paraToque(msg);
    // (os textos são reaproveitados: em vez de criar e destruir um a cada golpe, voltam para uma piscina)
    const pool = this._poolTexto && this._poolTexto.cena === this.cenaToken ? this._poolTexto : (this._poolTexto = Object.assign([], { cena: this.cenaToken }));
    let t = null; while (pool.length && !(t && t.active)) t = pool.pop();
    if (t && t.active) t.setText(msg).setColor(cor).setPosition(x, y).setAlpha(1).setVisible(true);
    else t = this.add.text(x, y, msg, { fontFamily: 'Chakra Petch, sans-serif', fontSize: '20px', color: cor, stroke: '#0b141a', strokeThickness: 4 }).setOrigin(.5).setDepth(90003);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 900, onComplete: () => { t.setVisible(false); if (pool.length < 40) pool.push(t); else t.destroy(); } });
  },

  // Os cantos da tela piscam: vermelho = dano, branco rápido = concentração falhou, verde = Senkai concentrado.
  piscarTela(cor, tipo = 'unico'){
    if (this.ehBot && this.ehBot()) return;   // a tela só pisca pelo que acontece com quem joga (não com os aliados do computador)
    if (this.eventoDoRemoto && this.eventoDoRemoto(['fl', cor, tipo])) return;   // Normal online: pisca na tela do convidado
    const fl = $('flashTela'); fl.style.setProperty('--cor', cor);
    fl.className = ''; void fl.offsetWidth; fl.className = tipo;   // reinicia a animação
  },

  faixa(msg, ms){ const f = $('faixa'); f.dataset.pc = msg;   // (o original: no Normal online, cada convidado vê a versão do aparelho dele)
    if (this.modoCelular) msg = paraToque(msg); f.textContent = msg; f.style.display = 'block'; clearTimeout(this._fx); this._fx = setTimeout(() => { f.style.display = 'none'; }, ms); },

  // Canto inferior esquerdo: atalhos que não são botões de habilidade (mochila, mapa, dash cortante).
  atualizarAtalhos(){
    const l = [];
    const linha = (tecla, txt) => l.push(`<span><span class="tecla">${tecla}</span>${txt}</span>`);
    this.atualizarHabilidades();
    const dois = this.coop && this.jogadores;   // 2 jogadores no mesmo teclado: os atalhos do Jogador 1
    const par = (a, ta, b, tb) => l.push(`<span><span class="tecla">${a}</span>${ta} · <span class="tecla">${b}</span>${tb}</span>`);
    if (dois) { l.push('<b class="atalhoJ">Jogador 1</b>'); par('C', 'ataque', 'V', 'dash'); }
    if (this.dashCortante) linha('Ataque + dash', 'dash cortante (1 sk)');
    if (!this.modoCelular) linha(dois ? 'Espaço' : 'Segurar Espaço', 'block');
    if (this.jogadores && this.jogadores.some(j => j.bot) && !this.modoCelular) linha("'", `aliados: <b>${MODOS_ALIADOS[this.modoAliados || 'normal'].nome}</b>`);
    if (!this.modoCelular) { if (dois) par('R', 'mochila', 'B', 'mapa'); else { linha('R', 'mochila'); linha('M', 'mapa e diário'); } }
    const html = l.join('');
    if (html !== this._atalhos) { this._atalhos = html; $('atalhos').innerHTML = html; }
  },

  // 2 jogadores: botões de habilidade e atalhos do Jogador 2 (do lado direito da tela)
  atualizarAtalhosJ2(){
    if (!this.coop || !this.jogadores || !this.jogadores[1] || this.jogadores[1].bot) return;
    this.comJogador(1, () => {
      this.atualizarHabilidades('habilidades2', ROTULOS_J2, 'hab2_', '_habChave2');
      const l = ['<b class="atalhoJ">Jogador 2</b>'], linha = (tecla, txt) => l.push(`<span><span class="tecla">${tecla}</span>${txt}</span>`);
      const par = (a, ta, b, tb) => l.push(`<span><span class="tecla">${a}</span>${ta} · <span class="tecla">${b}</span>${tb}</span>`);
      linha('U H J K', 'andar'); par('O', 'ataque', 'P', 'dash');
      if (this.dashCortante) linha('Ataque + dash', 'dash cortante (1 sk)');
      par('I', 'interagir', 'T', 'descansar'); par('L', 'mochila', '8 9 0', 'itens'); linha('.', 'agachar');
      const html = l.join('');
      if (html !== this._atalhos2) { this._atalhos2 = html; $('atalhos2').innerHTML = html; }
    });
  },

  // Canto inferior direito (estilo Blox Fruits): um botão por habilidade aprendida, com a tecla, o custo,
  // a recarga (sombra girando + número grande no meio) e o tempo que a técnica ainda fica ativa.
  atualizarHabilidades(caixa = 'habilidades', rot = ROTULOS_J1, pre = 'hab_', cache = '_habChave'){
    const p = this.p, T = TECNICAS[this.heroiId], cor = '#' + (this.corSenkai ?? 0x4da3ff).toString(16).padStart(6, '0');
    const sk = p.reservaAtiva ? p.reserva : p.sk, lista = [];
    if (this.tecnica) {
      const ativo = { refletir: p.refletir, barreira: this.barreiraK ? 1 : 0, corteRapido: p.corteRapido, berserk: p.berserk, arremessoPreciso: p.preciso > 0 ? p.tPreciso : 0 }[T.id] || 0;
      lista.push({ id: 'tec', tecla: rot.tec, nome: NOME_CURTO[T.id] || T.nome, icone: ICONE_TECNICA[T.id] || '✦', custo: `${T.custo} sk`,
        recarga: this.recargaTecnica, total: this.recargaDaTecnica(), ativo, falta: sk < T.custo, destaque: true });
    }
    if (this.senkai) lista.push({ id: 'sk', tecla: rot.soco, nome: 'Soco', icone: '✋', custo: '1-2 sk', falta: sk < 1, ativo: p.bloqueando ? 1 : 0 });
    if (this.cura) lista.push({ id: 'cura', tecla: rot.cura, nome: 'Cura', icone: '✚', custo: '', falta: sk <= .1, ativo: p.curaT > 0 ? 1 : 0 });
    if (this.dash) lista.push({ id: 'dash', tecla: rot.dash, nome: 'Dash', icone: '»', custo: `${this.custoDash()} st`,
      recarga: p.dashCd > 0 ? p.dashCd : 0, total: .35, falta: p.st < this.custoDash() });
    const chave = lista.map(h => h.id).join(',') + cor;
    const box = $(caixa);
    if (chave !== this[cache]) {
      this[cache] = chave;
      box.innerHTML = lista.map(h => `<div class="hab ${h.destaque ? 'grande' : ''}" id="${pre}${h.id}" style="--cor:${cor}">
        <span class="habIcone">${h.icone}</span><span class="habTecla">${h.tecla}</span>${h.destaque ? `<span class="habCusto">${h.custo}</span>` : ''}
        <span class="habNome">${h.destaque ? h.nome : h.nome + (h.custo ? ` <i>${h.custo}</i>` : '')}</span><span class="habSombra"></span><span class="habNum"></span></div>`).join('');
    }
    for (const h of lista) {
      const el = $(pre + h.id); if (!el) continue;
      const rec = h.recarga > 0, frac = rec ? Math.min(1, h.recarga/h.total) : 0;
      const estado = (rec ? 'recarga ' : '') + (h.ativo ? 'ativo ' : '') + (h.falta && !rec && !h.ativo ? 'falta' : '');
      if (el._e !== estado) { el._e = estado; el.className = `hab ${h.destaque ? 'grande' : ''} ${estado}`; }
      const sombra = rec ? `conic-gradient(#000b ${frac*360}deg, transparent 0)` : '';
      if (el._s !== sombra) { el._s = sombra; el.querySelector('.habSombra').style.background = sombra; }
      const num = h.ativo && h.ativo !== 1 ? Math.ceil(h.ativo) + 's' : rec ? (h.recarga < 1 ? h.recarga.toFixed(1) : Math.ceil(h.recarga)) : '';   // ativa: tempo que falta; recarregando: segundos
      if (el._n !== num) { el._n = num; el.querySelector('.habNum').textContent = num; }
    }
  },

  // Escreve no HTML só quando o valor muda (mexer no HTML a cada quadro pesa, principalmente no celular).
  // tipo: 'w' largura (%), 't' texto, 'd' display, 'c' classe, 'h' html
  hud(id, tipo, v){
    const cache = this._hudCache || (this._hudCache = {}), k = id + tipo;
    if (cache[k] === v) return;
    cache[k] = v;
    const el = (this._hudEl || (this._hudEl = {}))[id] || (this._hudEl[id] = $(id));
    if (tipo === 'w') el.style.width = v + '%'; else if (tipo === 't') el.textContent = v; else if (tipo === 'd') el.style.display = v;
    else if (tipo === 'c') el.className = v; else if (tipo === 'h') el.innerHTML = v; else if (tipo === 'tema') el.dataset.tema = v;
  },

  atualizarHud(){
    const p = this.p, h = this.h, pct = v => Math.round(Math.max(0, Math.min(100, v))*10)/10, toque = this.modoCelular;
    this.atualizarAtalhos();
    // Senkai carregado nas mãos: degradê na cor do Senkai no alto da tela
    const aura = p.energizado ? '#' + (this.corSenkai ?? 0x4da3ff).toString(16).padStart(6, '0') : '';
    if (this._aura !== aura) { this._aura = aura; const el = $('auraSenkai'); if (aura) el.style.setProperty('--cor', aura); el.classList.toggle('on', !!aura); }
    this.hud('bVida', 'w', pct(p.vida / h.vida * 100)); this.hud('tVida', 't', `${Math.ceil(p.vida)} / ${h.vida}`);
    const need = xpParaSubir(this.nivel), travado = this.nivel >= this.nivelMax();
    this.hud('lNivel', 't', `Nível ${this.nivel}`);
    this.hud('tXp', 't', travado && this.xp >= need ? 'máx. da área' : `${this.xp} / ${need} XP`);
    this.hud('bXp', 'w', pct(this.xp/need*100));
    this.hud('hPontos', 't', this.pontos > 0 ? `+${this.pontos} ponto(s): descanse para distribuir` : '');
    this.hud('bSt', 'w', pct(p.st / REGRA.staminaMax * 100)); this.hud('tSt', 't', `${Math.round(p.st)}`);
    this.hud('linhaSk', 'd', this.senkai ? '' : 'none');
    this.hud('linhaSt', 'd', this.dash ? '' : 'none');
    const ch = this.chefeHud || this.chefe;   // chefeHud: o Cogumelo Raivoso (src/sistemas/cogumeloRaivoso.js)
    if (ch) {
      this.hud('bChefe', 'w', pct(ch.vida/ch.max*100));
      const nome = this.hudNomeChefe || (this.hudNomeChefe = $('nomeChefe')), tema = TEMAS_CHEFE.find(([n]) => nome.textContent.startsWith(n));
      this.hud('chefe', 'tema', tema ? tema[1] : '');   // a moldura decorada de cada chefe (index.html: #chefe[data-tema])
    }
    if (p.reservaAtiva) {
      const max = reservaMax(h);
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
      if (p.ferida) { cls = 'alerta'; txt = 'Ferida grave: lento, sem Senkai e sem cura. Procure a curandeira na Vila de Robson.'; }
      else if (p.veneno > 0) { cls = 'alerta'; txt = `Envenenado: -${p.venenoDps || 2} de vida por segundo (${Math.ceil(p.veneno)} s).`; }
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
    if (this.modoCelular) this.hud('bt_agachar', 'c', p.agachadoLig ? 'bt bAgachar lig' : 'bt bAgachar');
    this.hud('vinheta', 'c', this.critico() && this.estado !== 'cena' ? 'on' : '');
    // escuridão dentro do túnel
    const dentro = this.tile(p.x, p.y) === 5 || this.tile(p.x, p.y) === 6;
    this.noTunel = dentro; this.hud('escuro', 'c', dentro ? 'on' : '');
    if (dentro) {   // o círculo de luz acompanha o herói na tela (contando o afastamento da câmera no celular)
      const cam = this.cameras.main, v = cam.worldView, z = cam.zoom/tela.escala, x = Math.round((p.x - v.x)*z), y = Math.round((p.y - 14 - v.y)*z);   // (em pixels da página)
      $('escuro').style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.round(50*z)}px, rgba(4,3,2,.9) ${Math.round(190*z)}px)`;
    }
  }
};
