// Conexão direta (WebRTC) entre o anfitrião e cada convidado do Normal online.
// O Firebase (src/nuvem/online.js) só serve para os dois se acharem: o anfitrião deixa uma "oferta" em
// salas/CODIGO/rtc/ID_DO_CONVIDADO/o e o convidado responde em .../a. Depois disso, a tela, os botões e as
// respostas vão direto de um aparelho para o outro, sem passar pelo servidor: bem menos atraso.
// Se a conexão direta não abrir (algumas redes de celular bloqueiam), tudo continua pelo Firebase, como antes.
import { meuId, sinal } from './online.js';

const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const PEDACO = 16000;          // mensagens grandes vão em pedaços (alguns navegadores não aceitam mensagens muito grandes)
const ESPERA_ICE = 2500;       // ms: tempo máximo juntando os caminhos possíveis (ICE) antes de mandar a oferta/resposta
const DESISTE = 9000;          // ms: se não abrir nesse tempo, fica no Firebase
const temWebRTC = () => typeof RTCPeerConnection !== 'undefined';

// espera o navegador terminar de juntar os caminhos (ou o tempo acabar)
const juntarIce = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') { ok(); return; }
  const t = setTimeout(ok, ESPERA_ICE);
  pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } });
});

// Um canal aberto: manda e recebe objetos (JSON), cortando em pedaços o que for grande.
function canal(dc, aoReceber){
  let pedacos = null;
  dc.onmessage = ev => {
    const s = ev.data;
    if (typeof s !== 'string') return;
    if (s.charCodeAt(0) === 1) {   // \u0001 + "i/n|" + pedaço
      const bar = s.indexOf('|'), [i, n] = s.slice(1, bar).split('/').map(Number);
      if (i === 0) pedacos = [];
      if (!pedacos) return;
      pedacos.push(s.slice(bar + 1));
      if (i === n - 1) { const t = pedacos.join(''); pedacos = null; try { aoReceber(JSON.parse(t)); } catch (e) { console.warn(e); } }
      return;
    }
    try { aoReceber(JSON.parse(s)); } catch (e) { console.warn(e); }
  };
  return {
    // devolve false se não deu para mandar por aqui (aí quem chamou manda pelo Firebase)
    enviar(obj){
      if (dc.readyState !== 'open') return false;
      if (dc.bufferedAmount > 4e6) { try { dc.close(); } catch {} return false; }   // entupiu: volta para o Firebase
      try {
        const s = JSON.stringify(obj);
        if (s.length <= PEDACO) dc.send(s);
        else { const n = Math.ceil(s.length/PEDACO); for (let i = 0; i < n; i++) dc.send('\u0001' + i + '/' + n + '|' + s.slice(i*PEDACO, (i + 1)*PEDACO)); }
        return true;
      } catch { return false; }
    },
  };
}

// ANFITRIÃO: abre (e reabre, se cair) a conexão direta com um convidado.
// aoMudar(aberto) avisa quando o canal abre ou fecha. Devolve { enviar, aberto(), fechar() }.
export function conectarConvidado(cod, id, aoReceber, aoMudar){
  const st = { pc: null, c: null, aberto: false, fim: false, tent: 0, solta: null, timer: null };
  const caminho = `salas/${cod}/rtc/${id}`;
  const limpar = () => {
    if (st.solta) { st.solta(); st.solta = null; }
    clearTimeout(st.timer);
    if (st.pc) { try { st.pc.close(); } catch {} st.pc = null; }
    if (st.aberto) { st.aberto = false; aoMudar(false); }
    st.c = null;
  };
  const tentar = async () => {
    if (st.fim || !temWebRTC() || st.tent >= 3) return;
    st.tent++; limpar();
    const sess = Math.random().toString(36).slice(2, 9);
    const pc = st.pc = new RTCPeerConnection(ICE);
    const dc = pc.createDataChannel('jogo', { ordered: true });
    dc.onopen = () => { if (st.pc !== pc) return; clearTimeout(st.timer); st.c = canal(dc, aoReceber); st.aberto = true; st.tent = 0; aoMudar(true); };
    dc.onclose = () => { if (st.pc !== pc) return; limpar(); if (!st.fim) st.timer = setTimeout(tentar, 4000); };
    pc.onconnectionstatechange = () => { if (st.pc === pc && pc.connectionState === 'failed') dc.onclose(); };
    try {
      await pc.setLocalDescription(await pc.createOffer());
      await juntarIce(pc);
      if (st.pc !== pc) return;
      await sinal.gravar(caminho + '/o', { s: sess, sdp: pc.localDescription.sdp });
      st.solta = sinal.ouvir(caminho + '/a', snap => {
        const v = snap.val();
        if (!v || v.s !== sess || st.pc !== pc || pc.remoteDescription) return;
        pc.setRemoteDescription({ type: 'answer', sdp: v.sdp }).catch(e => console.warn(e));
      });
      st.timer = setTimeout(() => { if (st.pc === pc && !st.aberto) { limpar(); st.timer = setTimeout(tentar, 6000); } }, DESISTE);
    } catch (e) { console.warn(e); }
  };
  tentar();
  return {
    enviar: obj => !!(st.aberto && st.c && st.c.enviar(obj)),
    aberto: () => st.aberto,
    fechar(apagar = true){ st.fim = true; limpar(); if (apagar) sinal.apagar(caminho); },
  };
}

// CONVIDADO: espera a oferta do anfitrião e responde. Uma oferta nova (o anfitrião recomeçou) troca a conexão.
export function esperarAnfitriao(cod, aoReceber, aoMudar){
  const st = { pc: null, c: null, aberto: false, sess: null, fim: false };
  const caminho = `salas/${cod}/rtc/${meuId}`;
  sinal.apagarAoSair(caminho);
  const fecharPc = () => {
    if (st.pc) { try { st.pc.close(); } catch {} st.pc = null; }
    if (st.aberto) { st.aberto = false; aoMudar(false); }
    st.c = null;
  };
  const solta = temWebRTC() ? sinal.ouvir(caminho + '/o', async snap => {
    const v = snap.val();
    if (st.fim || !v || !v.sdp || v.s === st.sess) return;
    st.sess = v.s; fecharPc();
    const pc = st.pc = new RTCPeerConnection(ICE);
    pc.ondatachannel = ev => {
      const dc = ev.channel;
      dc.onopen = () => { if (st.pc !== pc) return; st.c = canal(dc, aoReceber); st.aberto = true; aoMudar(true); };
      dc.onclose = () => { if (st.pc === pc) fecharPc(); };
    };
    pc.onconnectionstatechange = () => { if (st.pc === pc && pc.connectionState === 'failed') fecharPc(); };
    try {
      await pc.setRemoteDescription({ type: 'offer', sdp: v.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await juntarIce(pc);
      if (st.pc !== pc) return;
      await sinal.gravar(caminho + '/a', { s: v.s, sdp: pc.localDescription.sdp });
    } catch (e) { console.warn(e); }
  }) : () => {};
  return {
    enviar: obj => !!(st.aberto && st.c && st.c.enviar(obj)),
    aberto: () => st.aberto,
    fechar(){ st.fim = true; solta(); fecharPc(); },
  };
}
