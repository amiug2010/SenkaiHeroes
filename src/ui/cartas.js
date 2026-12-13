import { HEROIS, ORDEM, COR_SENKAI, SENKAI_DE, VISUAL } from '../dados/herois.js';
import { $, fmt, hex } from '../util.js';
import { lerSave, CHECKPOINTS } from '../sistemas/save.js';
import { HEROIS_HD } from '../entidades/HeroiSprite.js';

// Monta as cartas da tela de escolha de herói.
export function montarCartas(){
const linha = (rot, v, max) => `<div class="st"><span>${rot}</span><div class="t"><i style="width:${Math.min(100, v/max*100)}%"></i></div><b>${fmt(v)}</b></div>`;
$('cartas').innerHTML = ORDEM.map((id, i) => { const h = HEROIS[id]; return `
  <button class="carta" data-id="${id}" style="--c:${hex(h.cor)}">
    <canvas class="retrato" data-id="${id}" width="40" height="60"></canvas><h3>${i+1}. ${h.nome}</h3>
    ${linha('F', h.F, 8)}${linha('I', h.I, 8)}${linha('V', h.V, 8)}${linha('C', h.C, 8)}${linha('R', h.R, 20)}
    <div class="extra"><span>Vida <b>${h.vida}</b></span><span>Senkai <b>${fmt(h.sk)} sk</b></span></div>
    <div class="saveInfo" data-save="${id}"></div>
    <div class="extra"><span>Cor do Senkai</span><span><i class="pinta" style="background:${hex(COR_SENKAI[SENKAI_DE[id]])}"></i> <b>${SENKAI_DE[id]}</b></span></div>
  </button>`; }).join('');
}

// Retrato de cada carta: primeiro quadro da folha de sprites, com as mãos pintadas na cor da pele.
function carregar(src){ return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = src; }); }
export async function desenharRetratos(){
  for (const cv of document.querySelectorAll('canvas.retrato')) {
    const id = cv.dataset.id, ctx = cv.getContext('2d');
    if (HEROIS_HD.includes(id)) {   // arte nova: quadro de 160x240, com as mãos já desenhadas
      const corpo = await carregar(`assets/personagens/${id}.png`);
      cv.width = 160; cv.height = 240; cv.style.imageRendering = 'auto';
      cv.getContext('2d').drawImage(corpo, 0, 0, 160, 240, 0, 0, 160, 240);
      continue;
    }
    const [corpo, maos] = await Promise.all([carregar(`assets/personagens/${id}.png`), carregar(`assets/personagens/${id}_maos.png`)]);
    ctx.drawImage(corpo, 0, 0, 40, 60, 0, 0, 40, 60);
    const tmp = document.createElement('canvas'); tmp.width = 40; tmp.height = 60;
    const t = tmp.getContext('2d');
    t.drawImage(maos, 0, 0, 40, 60, 0, 0, 40, 60);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = hex(VISUAL[id].pele); t.fillRect(0, 0, 40, 60);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(maos, 0, 0, 40, 60, 0, 0, 40, 60);
    ctx.drawImage(tmp, 0, 0);
  }
}


// Mostra em cada carta se o herói já tem um save (nível e lugar) e o link para recomeçar do zero.
export function atualizarCartasSave(){
  document.querySelectorAll('.saveInfo').forEach(el => {
    const s = lerSave(el.dataset.save);
    el.innerHTML = s ? `<b>Save: nível ${s.nivel}</b><span>${CHECKPOINTS[s.checkpoint] ? CHECKPOINTS[s.checkpoint].nome : ''}</span><span class="link recomecar" data-id="${el.dataset.save}">Recomeçar do zero</span>` : '<span>Sem save: jogo novo</span>';
  });
}
