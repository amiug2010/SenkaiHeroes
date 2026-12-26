import { som } from '../audio/efeitos.js';
import Phaser from 'phaser';
import { NPCS, FALAS_HEROI } from '../dados/npcs.js';
import { HEROIS, VISUAL } from '../dados/herois.js';
import { $, recorteReal } from '../util.js';
import { ARTE_HD } from '../entidades/HeroiSprite.js';
import { paraToque } from '../ui/toque.js';
import { LOJAS } from './lojas.js';
import { NPCS_COGUMELO } from './reinoCogumelos.js';

// Diálogos e NPCs: conversas, falas em sequência e o aviso de interação.
// Estes métodos são juntados à cena principal (src/cenas/Jogo.js); por isso usam `this` como a cena.
// nome de quem fala -> sprite do retrato
export const RETRATO = { Encapuzado: 'encapuzado', Cientista: 'cientista', 'Homem ferido': 'cientista', 'Vendedor': 'vendedor' };
for (const n of NPCS) RETRATO[n.nome] = n.id;
for (const n of NPCS_COGUMELO) RETRATO[n.nome] = n.sprite || n.id;
Object.assign(RETRATO, { 'Gordão': 'boxeador1', 'Vovó Cogumelo': 'cogumeloIdosa', 'Mestre dos Punhos': 'invasorPunho', 'Espadachim da Katana': 'invasorKatana', 'Arqueiro Encapuzado': 'invasorArqueiro', 'Mago Encapuzado': 'encapuzado', 'Aquele Cara Lá': 'encapuzado', 'Homem encapuzado': 'encapuzado', Erik: 'erikSemCapuz', Cacique: 'cacique', Canibal: 'canibal', Litch: 'litch',
  Contrabandista: 'contrabandista1', 'Guarda do porto': 'guardaPorto', 'Médico': 'medico', Linus: 'linus', 'Criança': 'linus' });
for (const [id, h] of Object.entries(HEROIS)) RETRATO[h.nome] = id;

export const sistemaDialogo = {
  // Retrato de quem fala, na caixa de diálogo: a cabeça e os ombros do sprite, olhando para a frente.
  desenharRetrato(quem){
    const cv = $('dRetrato'), id = RETRATO[quem];
    if (!cv) return;
    if (!id || !this.textures.exists(id)) { cv.style.display = 'none'; return; }
    cv.style.display = '';
    const rid = id === 'yone' && this.t2 && this.t2.chifre && this.textures.exists('retrato_yoneChifre') ? 'yoneChifre' : id;   // o Yone com o chifre (2ª temporada)
    if (cv.dataset.id === rid) return;
    cv.dataset.id = rid;
    // heróis com arte nova: retrato grande próprio (public/assets/retratos), desenhado na caixa maior
    const ret = this.textures.exists('retrato_' + rid) && this.textures.get('retrato_' + rid).getSourceImage();
    cv.classList.toggle('hd', !!ret);
    if (ret) {
      cv.width = ret.width; cv.height = ret.height;
      const c2 = cv.getContext('2d'); c2.clearRect(0, 0, cv.width, cv.height); c2.drawImage(ret, 0, 0);
      return;
    }
    if (cv.width !== 64) { cv.width = 64; cv.height = 60; }
    const ctx = cv.getContext('2d'), fr = this.textures.getFrame(id, 0);
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false;
    if (!fr) return;
    if (ARTE_HD.includes(id)) {   // arte nova (quadro de 160x240): a cabeça, reduzida para o retrato pequeno, com as mãos já no desenho
      const R = recorteReal(fr), k = R.w/160; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';   // (k: os NPCs têm a folha pela metade)
      ctx.drawImage(fr.source.image, R.x + 12*k, R.y + 6*k, 136*k, 128*k, 0, 0, cv.width, cv.height);
      return;
    }
    // a parte de cima do quadro (32 x 30) ampliada para caber no retrato
    const R = recorteReal(fr), cw = 40, ch = 38, esc = cv.width/cw;
    ctx.drawImage(fr.source.image, R.x, R.y + 2, cw, ch, 0, 0, cw*esc, ch*esc);
    const m = this.textures.exists(id + '_maos') && this.textures.getFrame(id + '_maos', 0), v = VISUAL[id];
    if (m && v) { const M = recorteReal(m);   // mãos na cor da pele (aparecem quando estão na altura do rosto)
      const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height;
      const t = tmp.getContext('2d'); t.imageSmoothingEnabled = false;
      t.drawImage(m.source.image, M.x, M.y + 2, cw, ch, 0, 0, cw*esc, ch*esc);
      t.globalCompositeOperation = 'multiply'; t.fillStyle = '#' + (v.mao ?? v.pele).toString(16).padStart(6, '0'); t.fillRect(0, 0, tmp.width, tmp.height);
      t.globalCompositeOperation = 'destination-in'; t.drawImage(m.source.image, M.x, M.y + 2, cw, ch, 0, 0, cw*esc, ch*esc);
      ctx.drawImage(tmp, 0, 0);
    }
  },

  // Curandeira: trata a ferida grave de todo o grupo, de graça.
  conversarCurandeira(npc){
    const feridos = (this.jogadores ? this.jogadores.map((_, i) => this.dadosJogador(i)) : [{ p: this.p, h: this.h }]).filter(d => d.p.ferida && !d.p.morto);
    if (!feridos.length) {   // sem ferido: a história dela (src/sistemas/vila.js), ou as falas de sempre
      const m = !this.t2 && this.falasMissaoVila(npc);
      if (m) this.falar(npc, m.falas, m.aoFim); else this.falar(npc, npc.falas);
      return;
    }
    const nomes = feridos.map(d => d.h.nome).join(' e ');
    this.falar(npc, [`Minha nossa, ${nomes}... que ferida feia. Senta aqui que eu cuido disso.`, '(A curandeira limpa a ferida, passa um unguento e enfaixa com cuidado.)', 'Pronto. Pode voltar a usar o Senkai, mas vai com calma. E não precisa pagar nada!'], () => {
      for (const d of feridos) { d.p.ferida = false; d.p.testouFerida = false; d.p.vida = d.h.vida; }
      this.particulas.setParticleTint(0x8dff9a); this.particulas.explode(24, this.p.x, this.p.y - 20); som('cura');
      this.faixa('Ferida grave tratada!', 3000); this.salvar();
    });
  },

  // a fala sobre o herói, só na primeira conversa com esse morador (em cada partida)
  falaDoHeroi(npc){
    const f = FALAS_HEROI[npc.id] && FALAS_HEROI[npc.id][this.heroiId], vistos = npc._sobreHeroi || (npc._sobreHeroi = new Set());
    if (!f || vistos.has(this.heroiId)) return [];
    vistos.add(this.heroiId); return [f];
  },

  falar(npc, falas, aoFim = null){
    if (!falas && this.precisaMachado(npc)) { this.conversaMachado(npc); return; }   // o primeiro morador dá o machado de pedra
    if (!falas && npc.id === 'robson') { this.conversarRobson(npc); return; }
    if (!falas && npc.falasT2 && this.t2) falas = npc.falasT2;   // 2ª temporada: os moradores depois do incêndio
    if (npc.atracao && !falas) { this.conversarAtracao(npc); return; }   // festival (src/sistemas/festival.js)
    if (npc.heroiGrupo && !falas) { this.conversarGrupo(npc); return; }   // os outros viajantes
    if (npc.id === 'encapuzado') { this.conversarEncapuzado(npc); return; }
    if (npc.id === 'curandeira' && !falas) { this.conversarCurandeira(npc); return; }
    if (npc.doReino && !falas) { this.conversarCogumelo(npc); return; }   // Reino dos Cogumelos (src/sistemas/reinoCogumelos.js)
    if (!falas) {   // missões da vila (src/sistemas/vila.js) e lojas (src/sistemas/lojas.js)
      const m = this.falasMissaoVila(npc), loja = LOJAS[npc.id];
      if (m) { falas = m.falas; aoFim = m.aoFim || (loja ? () => this.abrirLoja(npc) : null); }
      else if (loja) { this.abrirLoja(npc); return; }
    }
    if (!falas && !npc.doReino && npc.falas) { const cm = this.comentarioDoMomento(npc); if (cm) falas = [cm, ...npc.falas]; }
    if (!falas && npc.falas && !this.t2) falas = [...this.falaDoHeroi(npc), ...npc.falas];   // comentário sobre o herói (dados/npcs.js: FALAS_HEROI)
    else if (falas && falas === npc.falas && !this.t2) falas = [...this.falaDoHeroi(npc), ...falas];   // o morador comenta o que aconteceu (src/sistemas/interacoes.js)
    falas = falas || npc.falas;
    if (this.conversaParticular()) {
      // Normal online com amigos na sala: a conversa com um morador é só de quem falou; o jogo segue para os outros
      if (this.jogadorRemoto()) {   // um convidado: a conversa abre na tela dele (src/sistemas/onlineNormal.js)
        const idx = this.jogAtivo, quem = this.dadosJogador(idx).p;
        quem.conversando = true; npc.conversas = (npc.conversas || 0) + 1;
        const L = falas.map(f => typeof f === 'string' ? [npc.nome, f] : [f.quem, f.texto]);
        this.pedirAoConvidado('fala', { L }).then(v => {
          quem.conversando = false; npc.conversas = Math.max(0, (npc.conversas || 1) - 1);
          if (v !== null && aoFim) aoFim();   // (null: ele saiu da sala no meio da conversa)
        });
        return;
      }
      this.conversa = { npc, falas, i: 0, aoFim, particular: true };
      this.dadosJogador(0).p.conversando = true;
      $('dialogo').classList.add('on'); this.hud('aviso', 'd', 'none'); this.mostrarFala();
      return;
    }
    this.estado = 'dialogo'; this.conversa = { npc, falas, i: 0, aoFim };
    $('dialogo').classList.add('on'); this.hud('aviso', 'd', 'none'); this.mostrarFala();
  },
  // Normal online, anfitrião com convidados na sala: conversas com os moradores não param o jogo de ninguém
  conversaParticular(){ const O = this.onlineNormal; return !!(O && O.anfitriao && this.jogadores && Object.keys(O.remotos || {}).length); },
  // uma conversa está aberta nesta tela (para passar a fala com E, Espaço, clique ou toque)
  emConversaAqui(){
    if (this.onlineNormal && this.onlineNormal.convidado) return !!this.onlineNormal.fala;
    return this.estado === 'dialogo' || !!(this.conversa && this.conversa.particular);
  },
  passarFala(){ if (this.onlineNormal && this.onlineNormal.convidado) this.avancarFalaConvidado(); else this.avancarDialogo(); },

  // Uma fala pode ser um texto (quem fala é o NPC) ou { quem, texto } (outra pessoa, como o herói).
  mostrarFala(){
    const c = this.conversa, f = c.falas[c.i];
    const txt = typeof f === 'string' ? f : f.texto;
    $('dQuem').textContent = typeof f === 'string' ? c.npc.nome : f.quem; this.desenharRetrato(typeof f === 'string' ? c.npc.nome : f.quem); this.textoFala(txt);
    $('dDica').textContent = this.modoCelular ? 'Toque para continuar' : 'E, Espaço ou clique para continuar';
    $('dEscolhas').innerHTML = ''; $('dDica').style.display = '';
  },

  // o texto da fala na caixa (no celular, com os nomes dos botões de toque). data-pc guarda o original:
  // no Normal online, cada convidado vê a versão do aparelho dele (src/sistemas/onlineNormal.js)
  // As letras aparecem uma a uma, rápido (como em Hollow Knight). Só dá para passar a fala depois que ela termina.
  textoFala(txt){
    const el = $('dFala'), dica = $('dDica'); el.dataset.pc = txt;
    const final = this.modoCelular ? paraToque(txt) : txt;
    clearInterval(this._digita); el.textContent = ''; this.falaDigitando = true; this.falaRapida = false; dica.style.visibility = 'hidden';
    let n = 0; const passo = Math.max(1, Math.round(final.length/90));   // (falas longas andam um pouco mais rápido)
    this._digita = setInterval(() => {
      n = Math.min(final.length, n + passo*(this.falaRapida ? 6 : 1)); el.textContent = final.slice(0, n);   // (apertar para passar: as letras correm 6x mais rápido)
      if (n >= final.length) { clearInterval(this._digita); this.falaDigitando = false; dica.style.visibility = ''; }
    }, 16);
  },

  avancarDialogo(){
    const c = this.conversa; if (!c) return;
    if (this.falaDigitando) { this.falaRapida = true; return; }   // ainda aparecendo: acelera (só passa depois que a fala acabar)
    c.i++; som('fala');
    if (c.i >= c.falas.length) {
      $('dialogo').classList.remove('on'); this.conversa = null;
      if (c.particular) { if (this.jogadores) this.dadosJogador(0).p.conversando = false; } else this.estado = 'jogando';
      if (c.aoFim) { if (c.particular && this.jogadores) this.comJogador(0, c.aoFim); else c.aoFim(); }
    }
    else this.mostrarFala();
  },

  atualizarNpcs(dt){
    for (const n of this.npcs) {
      if (n.emCena) continue;   // uma cutscene está mexendo nele
      if (this.cuidarCasa(n, dt)) continue;   // à noite, os moradores entram em casa (src/sistemas/vilaMapa.js)
      const falando = (this.conversa && this.conversa.npc === n) || n.conversas > 0, perto = Math.hypot(this.p.x - n.x, this.p.y - n.y) < 70;
      if (!falando && !perto && !n.fixo) {
        n.tAlvo -= dt;
        if (n.tAlvo <= 0) { n.alvo = Math.random() < .5 ? null : { x: n.cx + (Math.random() - .5)*70, y: n.cy + (Math.random() - .5)*50 }; n.tAlvo = 1.5 + Math.random()*2.5; }
      }
      let anda = false;
      if (!falando && !perto && !n.fixo && n.alvo) { const ax = n.alvo.x - n.x, ay = n.alvo.y - n.y, d = Math.hypot(ax, ay); if (d > 3) { this.mover(n, ax/d*28*dt, ay/d*28*dt); n.ang = Math.atan2(ay, ax); anda = true; } }
      if ((perto || falando) && !n._anda) n.ang = Math.atan2(this.p.y - n.y, this.p.x - n.x);
      else if (n.sentado) n.ang = Math.PI/2;   // sentado no banco: olha para a frente
      n.b.c.setPosition(n.x, n.y).setDepth(n.y);
      n.b.atualizar(dt, { anda: anda || !!n._anda, vel: 28, ang: n.ang, golpe: -1, falando, agachado: !!n.sentado && !n._anda });
    }
  },

  // Mostra o aviso "E: conversar/descansar" e age quando o jogador aperta E.
  atualizarInteracao(idx = 0){
    const k = this.teclas, J = Phaser.Input.Keyboard.JustDown;
    const p = this.p;
    let alvo = null, melhor = Infinity;
    for (const it of this.interativos) {
      if (it.npc && (it.npc.dentro || it.npc.voltando || !it.npc.b.c.visible)) continue;   // morador dentro de casa
      if (it.tipo === 'porta' && !this.podeBaterNaPorta()) continue;
      if (it.ativo && !it.ativo()) continue;   // interativos que só valem em certos momentos (2ª temporada: src/sistemas/temporada2.js)   // as portas só valem antes de conhecer o Robson (src/sistemas/tutorial.js)
      const ix = it.npc ? it.npc.x : it.x, iy = it.npc ? it.npc.y : it.y, d = Math.hypot(p.x - ix, p.y - iy);
      if (d < it.raio && d < melhor) { melhor = d; alvo = it; }
    }
    if (this.noBoxe()) alvo = null;   // no ringue não dá para interagir com nada
    // em cima do túmulo de um amigo, o botão de interagir serve para reviver (segurando); no celular, o botão precisa aparecer
    const tumba = !p.morto && !!(this.tumulos && this.tumulos.some(t => Math.hypot(t.x - p.x, t.y - p.y) < 34));
    if (tumba) alvo = null;
    const acao = { fogo: 'descansar na fogueira', bau: 'abrir o baú', bauVila: 'abrir o baú da vila', pesca: 'pescar', painelLab: 'usar o painel da porta', bilhete: 'pegar o papel', portal: 'entrar no portal', pilar: 'tocar no pilar', achado: 'pegar o objeto perdido', exposicao: 'ver a exposição', porta: 'bater na porta' };
    const txt = tumba ? 'segurar para reviver' : alvo && alvo.rotulo ? (typeof alvo.rotulo === 'function' ? alvo.rotulo() : alvo.rotulo) : alvo ? (alvo.tipo === 'fogo' && this.receitasPossiveis().length ? 'cozinhar ou descansar' : acao[alvo.tipo] || ((LOJAS[alvo.npc.id] && !this.falasMissaoVila(alvo.npc) && !(alvo.npc.doReino && this.falasMissaoCogumelo(alvo.npc))) ? 'ver a loja de ' : 'conversar com ') + alvo.npc.nome) : '';
    if (this.onlineNormal && this.jogadores) {   // Normal online: cada convidado recebe o aviso dele; aqui aparece só o do anfitrião
      (this._avisosOn = this._avisosOn || [])[idx] = txt;
      if (idx === 0) { this.hud('aviso', 'h', txt ? '<span class="tecla">E</span> ' + txt : ''); this.hud('aviso', 'd', txt && !this.modoCelular ? 'block' : 'none'); }
    } else if (this.jogadores) {   // 2 jogadores: um aviso para cada um (J1 aperta E; J2 aperta U)
      (this._avisos = this._avisos || [])[idx] = txt ? `<span class="tecla">${idx ? 'U' : 'E'}</span> ${idx ? 'J2' : 'J1'}: ${txt}` : '';
      if (idx === 1) { const t = this._avisos.filter(Boolean).join(' &nbsp; '); this.hud('aviso', 'h', t); this.hud('aviso', 'd', t ? 'block' : 'none'); }
      else if (this.dadosJogador(1).p.morto) { this.hud('aviso', 'h', this._avisos[0]); this.hud('aviso', 'd', this._avisos[0] ? 'block' : 'none'); }
    } else { this.hud('aviso', 'h', txt ? '<span class="tecla">E</span> ' + txt : ''); this.hud('aviso', 'd', txt && !this.modoCelular ? 'block' : 'none'); }
    if (!(this.onlineNormal && idx)) this.atualizarBotoesToque(txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : null);
    const tocou = this.toqueInteragir; this.toqueInteragir = false;
    const apertou = J(k.E);   // (lê sempre, para o aperto não ficar guardado para depois)
    if (alvo && (apertou || tocou) && !p.conversando) {   // (conversando: Normal online, a conversa dele ainda está aberta na tela dele)
      if (this.jogadores) this.contextoPadrao = idx;   // quem abriu a conversa é quem passa as falas
      if (alvo.acao) alvo.acao(alvo);
      else if (alvo.tipo === 'fogo') this.menuFogueira(alvo); else if (alvo.tipo === 'bau') this.abrirBau(alvo);
      else if (alvo.tipo === 'bauVila') this.abrirBauVila(); else if (alvo.tipo === 'pesca') this.pescar(); else if (alvo.tipo === 'painelLab') this.usarPainelLab(); else if (alvo.tipo === 'bilhete') this.pegarBilhete(alvo);
      else if (alvo.tipo === 'portal') this.viajarPortal(alvo); else if (alvo.tipo === 'pilar') this.usarPilar(alvo);
      else if (alvo.tipo === 'achado') this.pegarAchado(alvo); else if (alvo.tipo === 'exposicao') this.verExposicao();
      else if (alvo.tipo === 'porta') this.baterNaPorta(alvo);
      else this.falar(alvo.npc);
    }
  }
};
