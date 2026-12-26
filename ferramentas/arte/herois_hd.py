"""Heróis em alta definição, a partir das fichas geradas por IA (ferramentas/arte/fichas_ia/<herói>.png).

Uso (na pasta do projeto):  python3 ferramentas/arte/herois_hd.py

Cada ficha tem 5 linhas (frente, diagonal de frente, lado, diagonal de costas, costas; todas olhando para a direita)
e 6 quadros por linha, com fundo preto. Saídas em public/assets/personagens:
  <herói>.png       corpo, 8 colunas x 5 linhas de quadros 160x240 (4 parado respirando + 4 andando)
  <herói>_maos.png  cópia só das mãos (o corpo continua com elas): o jogo pinta na cor do Senkai quando concentra
  chifreYone.png    o chifre do Yone (2ª temporada), no mesmo molde
e os retratos em public/assets/retratos/<herói>.png (200x240; veja retratos_hd.py).
No jogo um quadro de 160x240 aparece com 32x48 (escala 5; src/entidades/HeroiSprite.js).
Andar: frente, diagonais e costas são montados por partes a partir do quadro parado (a caminhada da IA manca);
de lado usa a caminhada da própria ficha.
"""
import os
import sys
import numpy as np
import cv2
from PIL import Image, ImageDraw

FW, FH, ESC = 160, 240, 3


# ------------------------------------------------------------ recorte da ficha
def sem_fundo(rgb):
    # o fundo da IA é preto quase puro (soma 0 a 3); acima disso já é o personagem (cabelo, manto escuro)
    escuro = (rgb.astype(int).sum(2) <= 6).astype(np.uint8)
    n, rot = cv2.connectedComponents(escuro, connectivity=4)
    borda = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]]))) - {0}
    fundo = np.isin(rot, list(borda)) & (escuro > 0)
    a = np.where(fundo, 0, 255).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return np.dstack([rgb, a])


def trechos(v, minlen=20):
    r = []; i = 0
    while i < len(v):
        if v[i]:
            j = i
            while j < len(v) and v[j]: j += 1
            if j - i >= minlen: r.append((i, j))
            i = j
        else: i += 1
    return r


def finalizar(tela):
    t = cv2.resize(tela.astype(np.uint8), (FW, FH), interpolation=cv2.INTER_AREA)
    a = np.where(t[..., 3] > 120, 255, 0).astype(np.uint8)
    im = Image.fromarray(t[..., :3]).quantize(48, method=Image.Quantize.MEDIANCUT).convert('RGB')
    o = np.dstack([np.array(im), a]); o[a == 0] = 0
    return o


def poses_da_linha(ficha, r):
    """Os desenhos da linha r da ficha, cada um recortado justo, já sem o fundo."""
    m = ficha.astype(int).sum(2) > 40
    linhas = trechos(m.any(1))
    assert len(linhas) == 5, f'esperava 5 linhas na ficha, achei {len(linhas)}'
    y0, y1 = linhas[r]
    poses = []
    for x0, x1 in trechos(m[y0:y1].any(0)):
        p = sem_fundo(ficha[max(0, y0 - 6):y1 + 6, max(0, x0 - 8):x1 + 8])
        ys, xs = np.where(p[..., 3] > 0)
        poses.append(p[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return poses


def centro_tronco(p):
    """x do meio da cabeça e do tronco (os 45% de cima): é por ele que os quadros se alinham, não pela largura
    total, que muda quando a perna avança ou quando há rabo, arma ou mochila de um lado só."""
    topo = p[:max(1, int(p.shape[0] * .45)), :, 3] > 0
    xs = np.where(topo)[1]
    return float(xs.mean()) if len(xs) else p.shape[1] / 2


def linha_inteira(ficha, r):
    """Todos os quadros da linha r da ficha, em 160x240: altura do quadro parado (coluna 0) = 226 px,
    pés no chão e o tronco no meio do quadro. Quem é largo (martelo, rabo) encolhe até caber."""
    poses = poses_da_linha(ficha, r)
    k_altura = 226 * ESC / poses[0].shape[0]
    meia = max(max(c, p.shape[1] - c) for p, c in ((p, centro_tronco(p)) for p in poses))
    # encolhe até 15% para caber o que sai do corpo (rabo, martelo); passando disso, a ponta fica cortada
    k = max(min(k_altura, (FW * ESC / 2 - 2) / meia), .85 * k_altura)
    out = []
    for p in poses:
        c = centro_tronco(p) * k
        p = cv2.resize(p, (max(1, round(p.shape[1] * k)), max(1, round(p.shape[0] * k))), interpolation=cv2.INTER_AREA)
        tela = np.zeros((FH * ESC, FW * ESC, 4), np.uint8)
        x = round(FW * ESC / 2 - c); y = FH * ESC - 3 * ESC - p.shape[0]
        x0 = max(0, x); xs0 = x0 - x; w = min(p.shape[1] - xs0, FW * ESC - x0)
        y0 = max(0, y); ys0 = y0 - y
        tela[y0:y + p.shape[0], x0:x0 + w] = p[ys0:, xs0:xs0 + w]
        out.append(finalizar(tela))
    return out


def parados(ficha):
    """O quadro parado (coluna 0) de cada uma das 5 direções, já em 160x240."""
    return [linha_inteira(ficha, r)[0] for r in range(5)]


# ------------------------------------------------------------ partes do corpo
def larguras(a):
    return np.array([(np.ptp(np.where(r)[0]) + 1) if r.any() else 0 for r in a])


def quadril(fr):
    """Subindo dos pés: a primeira linha em que a silhueta alarga de repente (fim das pernas)."""
    a = fr[..., 3] > 0
    w = larguras(a)
    for y in range(FH - 30, 120, -1):
        if w[y] >= w[y + 4] + 9 and w[y] >= w[y + 8] + 9: return y + 1
    return 180


def colunas_pernas(fr):
    a = fr[..., 3] > 0
    cols = np.where(a[FH - 28:FH - 4].any(0))[0]
    return cols.min(), cols.max()


def recorta(fr, m):
    o = np.zeros_like(fr); o[m] = fr[m]; return o


def tapar(corpo, buraco):
    a = corpo[..., 3] > 0
    dentro = np.zeros_like(buraco)
    for y in np.where(buraco.any(1))[0]:
        xs = np.where(a[y])[0]
        if len(xs): dentro[y, xs.min():xs.max() + 1] = buraco[y, xs.min():xs.max() + 1]
    rgb = cv2.inpaint(np.ascontiguousarray(corpo[..., :3]), (buraco & ~a).astype(np.uint8) * 255, 3, cv2.INPAINT_TELEA)
    o = corpo.copy(); o[dentro, :3] = rgb[dentro]; o[dentro, 3] = 255
    return o


def cor_pele(fr_frente):
    """Pele do rosto (a parte mais clara e quente do meio da cabeça)."""
    reg = fr_frente[70:125, 55:105]
    px = reg[reg[..., 3] > 0][:, :3].astype(int)
    quentes = px[(px[:, 0] > px[:, 2] + 20) & (px[:, 0] >= px[:, 1])]
    if not len(quentes): return np.array([220, 170, 140])
    s = quentes.sum(1)
    return np.median(quentes[s >= np.percentile(s, 60)], axis=0)


def mascara_mao_lado(fr, yq, pele):
    c = fr[..., :3].astype(int); a = fr[..., 3] > 0
    perto = np.abs(c - pele).sum(2) < 75
    branco = (c.mean(2) > 170) & ((c.max(2) - c.min(2)) < 50)
    ys = np.arange(FH)[:, None]
    m = a & (perto | branco) & (ys > yq - 38) & (ys < yq + 6)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    if n < 2: return m
    i = 1 + int(np.argmax(st[1:, 4]))
    m = lab == i
    return cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & a


def colar(tela, img, dx=0, dy=0):
    m = img[..., 3] > 0
    ys, xs = np.where(m)
    ys2, xs2 = ys + dy, xs + dx
    ok = (ys2 >= 0) & (ys2 < FH) & (xs2 >= 0) & (xs2 < FW)
    tela[ys2[ok], xs2[ok]] = img[ys[ok], xs[ok]]


def esticar(img, y0, delta):
    if not delta: return img
    o = np.zeros_like(img)
    parte = img[y0:]
    nh = max(4, FH - y0 + delta)
    r = cv2.resize(parte, (FW, nh), interpolation=cv2.INTER_NEAREST)
    hh = min(nh, FH - y0); o[y0:y0 + hh] = r[:hh]
    return o


def escurecer(img, f):
    o = img.copy(); o[..., :3] = (o[..., :3].astype(float) * f).astype(np.uint8); return o


def girar(img, ang, px, py):
    M = cv2.getRotationMatrix2D((float(px), float(py)), ang, 1)
    return cv2.warpAffine(img, M, (FW, FH), flags=cv2.INTER_NEAREST)


# ------------------------------------------------------------ quadros
def andar_frontal(fr, fase, costas=False):
    a = fr[..., 3] > 0
    yq = quadril(fr); lx0, lx1 = colunas_pernas(fr)
    ys = np.arange(FH)[:, None]; xs = np.arange(FW)[None, :]
    perna_m = a & (ys >= yq) & (xs >= lx0) & (xs <= lx1)
    mao_m = a & (ys >= yq - 34) & (ys < yq + 2) & ((xs < lx0 - 1) | (xs > lx1 + 1))
    corpo = tapar(recorta(fr, a & ~perna_m & ~mao_m), mao_m)
    perna, mao = recorta(fr, perna_m), recorta(fr, mao_m)
    cx = (lx0 + lx1) // 2
    pa = perna.copy(); pa[:, cx:] = 0
    pb = perna.copy(); pb[:, :cx] = 0
    ma = mao.copy(); ma[:, cx:] = 0
    mb = mao.copy(); mb[:, :cx] = 0
    tela = np.zeros_like(fr)
    passando = fase in (1, 3)
    bob = -1 if passando else 0
    if passando:
        for p in (pa, pb): colar(tela, esticar(p, yq, 1), 0, bob)
        colar(tela, corpo, 0, bob); colar(tela, ma, 0, bob); colar(tela, mb, 0, bob)
        return tela
    A_frente = (fase == 0) != costas
    f_, t_ = (pa, pb) if A_frente else (pb, pa)
    colar(tela, esticar(t_, yq, -6)); colar(tela, esticar(f_, yq, 3))
    colar(tela, corpo)
    mf, mt = (mb, ma) if A_frente else (ma, mb)
    colar(tela, mt, 0, -2); colar(tela, mf, 0, 2)
    return tela


def andar_lado(fr, fase, pele):
    """Lado: as pernas são separadas em perna de trás (metade esquerda) e da frente (direita) e giram no quadril."""
    a = fr[..., 3] > 0
    yq = quadril(fr)
    mao_m = mascara_mao_lado(fr, yq, pele)
    ys = np.arange(FH)[:, None]; xs = np.arange(FW)[None, :]
    perna_m = a & (ys >= yq) & ~mao_m
    corpo = tapar(recorta(fr, a & ~perna_m & ~mao_m), mao_m)
    mao = recorta(fr, mao_m)
    piv = yq - 18
    pes = np.where(perna_m[FH - 20:FH - 4].any(0))[0]
    meio = (pes.min() + pes.max()) // 2
    pernas = []
    for lado in ('tras', 'frente'):
        m = perna_m & ((xs < meio) if lado == 'tras' else (xs >= meio))
        p = recorta(fr, m)
        cols = np.where(m[yq:yq + 10].any(0))[0]
        if len(cols) == 0: cols = np.where(m.any(0))[0]
        amostra = fr[yq + 2:yq + 14][m[yq + 2:yq + 14]]
        cor = np.median(amostra[:, :3], axis=0).astype(np.uint8) if len(amostra) else np.array([40, 40, 50], np.uint8)
        coxa = np.zeros_like(p); coxa[piv:yq + 2, cols.min():cols.max() + 1, :3] = cor; coxa[piv:yq + 2, cols.min():cols.max() + 1, 3] = 255
        coxa[m] = p[m]
        pernas.append((coxa, (cols.min() + cols.max()) / 2))
    (tras, xt), (frente, xf) = pernas
    tras = escurecer(tras, .8)
    tela = np.zeros_like(fr)
    if fase in (1, 3):            # passando: a de trás vem dobrada (pé no ar), a da frente reta
        colar(tela, esticar(tras, piv, -6), 2, -1)
        colar(tela, frente, -2, -1)
    else:
        # fase 0: a perna da frente vai à frente; fase 2: a de trás vai à frente
        ang = 20 if fase == 0 else -20
        # as duas pernas saem do mesmo ponto do quadril (senão se cruzam no passo com a de trás à frente)
        colar(tela, girar(tras, -ang, xt, piv), int(round((meio - xt) * .6)), 0)
        colar(tela, girar(frente, ang, xf, piv), int(round((meio - xf) * .6)), 0)
    colar(tela, corpo, 0, -1 if fase in (1, 3) else 0)
    colar(tela, mao, {0: -5, 1: 0, 2: 5, 3: 0}[fase], -1 if fase in (1, 3) else 0)
    return tela


def pescoco(fr):
    """Linha mais estreita entre a cabeça e o tronco."""
    w = larguras(fr[..., 3] > 0)
    faixa = w[95:150]
    return 95 + int(np.argmin(np.where(faixa > 8, faixa, 999)))


def respirar(fr, nivel):
    """Parado: o tronco desce 1 px e a cabeça acompanha (nível 2: a cabeça desce mais 1)."""
    if nivel == 0: return fr
    a = fr[..., 3] > 0
    yq, yp = quadril(fr), pescoco(fr)
    ys = np.arange(FH)[:, None]
    tela = np.zeros_like(fr)
    colar(tela, recorta(fr, a & (ys >= yq)))
    colar(tela, recorta(fr, a & (ys >= yp) & (ys < yq)), 0, 1)
    colar(tela, recorta(fr, a & (ys < yp)), 0, nivel)
    return tela




# ------------------------------------------------------------ mãos separadas
def separar_maos(fr, yq, pele, lado=False):
    """Tira as mãos do corpo: pixels da cor da pele perto da cintura, nas laterais do corpo (de lado: a maior mancha),
    junto com o que está grudado nelas (faixas e punhos brancos, contorno escuro)."""
    c = fr[..., :3].astype(int); a = fr[..., 3] > 0
    ys = np.arange(FH)[:, None]; xs = np.arange(FW)[None, :]
    faixa = (ys > yq - 46) & (ys < yq + 16)
    if lado: perm = np.ones((FH, FW), bool)
    else:
        lx0, lx1 = colunas_pernas(fr)
        perm = (xs < lx0 + 4) | (xs > lx1 - 4)
    pele_m = a & faixa & perm & (np.abs(c - pele).sum(2) < 60)
    n, lab, st, _ = cv2.connectedComponentsWithStats(pele_m.astype(np.uint8))
    nucleo = np.zeros_like(pele_m)
    grandes = [i for i in range(1, n) if st[i, 4] >= 10]
    if lado and grandes: grandes = [max(grandes, key=lambda i: st[i, 4])]
    for i in grandes: nucleo |= lab == i
    perto = cv2.dilate(nucleo.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
    branco = (c.mean(2) > 165) & ((c.max(2) - c.min(2)) < 70)
    escuro = c.sum(2) < 230
    m = nucleo | (a & faixa & perm & perto & (branco | escuro))
    maos = recorta(fr, m)
    corpo = tapar(recorta(fr, a & ~m), m)
    return corpo, maos


# ------------------------------------------------------------ chifre do Yone
def chifre(fr, direcao):
    """Um chifre só, do lado direito da cabeça (de frente aparece à esquerda da tela), saindo do cabelo."""
    o = Image.new('RGBA', (FW, FH), (0, 0, 0, 0)); d = ImageDraw.Draw(o)
    a = fr[..., 3] > 0
    yp = pescoco(fr)
    ys, xs = np.where(a[:yp])
    x0, x1, y0 = xs.min(), xs.max(), ys.min()
    w, h = x1 - x0, yp - y0
    fx, lado = {'frente': (.2, -1), 'diag_frente': (.26, -1), 'lado': (.34, -1), 'diag_costas': (.72, 1), 'costas': (.78, 1)}[direcao]
    bx, by = x0 + w * fx, y0 + h * .3
    L = min(h * .34, by - 3)
    esc, cla, cont = (150, 30, 38, 255), (232, 116, 108, 255), (36, 12, 16, 255)
    pts = [(bx - 9, by + 5), (bx + 9, by + 4), (bx + lado * 9, by - L * .5), (bx + lado * 14, by - L), (bx + lado * 1, by - L * .45)]
    d.polygon(pts, fill=esc, outline=cont)
    d.line([(bx + lado * 6, by - L * .4), (bx + lado * 12, by - L * .9)], fill=cla, width=2)
    return np.array(o)


DIRS = ['frente', 'diag_frente', 'lado', 'diag_costas', 'costas']
COLS = 8   # 4 parado (respirando) + 4 andando
CAPUZ = {'encapuzado'}   # quem tem o rosto escondido no capuz (preto puro como o fundo da ficha)
# ficha em que uma linha veio errada da IA: direção -> linha da ficha que vai no lugar (ex.: diagonal de costas saiu de lado)
LINHA_TROCADA = {'boxeador3': {3: 4}}


def costurar(q):
    """Fecha as frestas finas (até 3 px) que ficam entre as partes que se mexem, com a cor do vizinho."""
    a = (q[..., 3] > 0).astype(np.uint8)
    fecha = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 1), np.uint8)) | cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((1, 5), np.uint8))
    novo = (fecha > 0) & (a == 0)
    if not novo.any(): return q
    rgb = cv2.inpaint(np.ascontiguousarray(q[..., :3]), novo.astype(np.uint8) * 255, 2, cv2.INPAINT_TELEA)
    o = q.copy(); o[novo, :3] = rgb[novo]; o[novo, 3] = 255
    return o


def fechar_capuz(q):
    """Preenche de preto a abertura do capuz (o rosto na sombra), só na altura da cabeça."""
    a = (q[..., 3] > 0).astype(np.uint8)
    fecha = cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (51, 51)))
    vazio = (fecha == 0).astype(np.uint8)                 # e tudo o que ficou cercado (não chega à borda do quadro)
    n, rot = cv2.connectedComponents(vazio, connectivity=4)
    borda = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]])))
    fecha = (~np.isin(rot, list(borda)) | (fecha > 0)).astype(np.uint8)
    ys = np.where(a.any(1))[0]
    if not len(ys): return q
    cabeca = np.zeros_like(a); cabeca[ys.min():ys.min() + int((ys.max() - ys.min()) * .45)] = 1
    novo = (fecha > 0) & (a == 0) & (cabeca > 0)
    o = q.copy(); o[novo] = (6, 5, 9, 255)
    return o


def reduzir_metade(rgba):
    """Folha dos NPCs pela metade (quadros de 80x120; no mundo continuam 32x48). Cada folha cheia ocupa ~6 MB de memória
    de vídeo e são 80 folhas de NPC: pela metade, o jogo gasta 4x menos (e no mundo, de 32x48, não dá para ver a diferença).
    Os heróis ficam inteiros (aparecem grandes na escolha de herói). Reduz com a cor pré-multiplicada pela transparência,
    para a borda não escurecer."""
    f = rgba.astype(np.float32); a = f[..., 3:4] / 255
    f[..., :3] *= a
    h, w = rgba.shape[:2]
    r = cv2.resize(f, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    al = r[..., 3:4] / 255
    r[..., :3] = np.where(al > 0, r[..., :3] / np.maximum(al, 1e-6), 0)
    return np.clip(np.rint(r), 0, 255).astype(np.uint8)


def gerar(nome, ficha_png, pasta):
    ficha = cv2.cvtColor(cv2.imread(ficha_png), cv2.COLOR_BGR2RGB)
    troca = LINHA_TROCADA.get(nome, {})
    linhas = [linha_inteira(ficha, troca.get(r, r)) for r in range(5)]
    base = [l[0] for l in linhas]
    pele = cor_pele(base[0])
    corpo = np.zeros((FH * 5, FW * COLS, 4), np.uint8); maos = np.zeros_like(corpo); chif = np.zeros_like(corpo)
    for r, fr in enumerate(base):
        quadros = [respirar(fr, n) for n in (0, 1, 2, 1)]
        # caminhada: os 4 quadros de andar da própria ficha (colunas 3 a 6); se a linha vier com menos, monta por partes
        anda = linhas[r][2:6]
        quadros += anda if len(anda) == 4 else [andar_frontal(fr, f, costas=r in (3, 4)) for f in range(4)]
        yq = quadril(fr)
        for c, q in enumerate(quadros):
            q = costurar(fechar_capuz(q) if nome in CAPUZ else q)
            cp, mp = separar_maos(q, yq, pele, lado=r == 2)
            sl = (slice(r * FH, (r + 1) * FH), slice(c * FW, (c + 1) * FW))
            corpo[sl] = q; maos[sl] = mp   # o corpo fica inteiro; as mãos separadas servem só para o brilho do Senkai
            if nome == 'yone': chif[sl] = chifre(q, DIRS[r])
    if nome not in HEROIS + YONE_CHIFRE:   # NPCs: folha com metade da resolução (veja reduzir_metade)
        corpo, maos = reduzir_metade(corpo), reduzir_metade(maos)
    Image.fromarray(corpo).save(f'{pasta}/{nome}.png')
    Image.fromarray(maos).save(f'{pasta}/{nome}_maos.png')
    if nome == 'yone': Image.fromarray(chif).save(f'{pasta}/chifreYone.png')


# NPCs com arte nova: toda ficha em fichas_ia/npcs/<id>.png (mesmo formato dos heróis), menos as de FICHAS_FORA
# (as que não são uma ficha de 5 direções, ou que ainda não entram no jogo).
FICHAS_FORA = {'cientista_deitado', 'erikRosto'}   # erikRosto: Erik de capuz com o rosto à mostra (sem uso por enquanto)
_PASTA_NPCS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fichas_ia', 'npcs')
NPCS_HD = sorted(f[:-4] for f in os.listdir(_PASTA_NPCS)
                 if f.endswith('.png') and not f.startswith('retrato_') and f[:-4] not in FICHAS_FORA)
HEROIS = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone']
# o Yone com o chifre (2ª temporada), folhas inteiras como as dos heróis. O chifre não é simétrico: yoneChifre olhando
# para a direita e yoneChifreB para quando o jogo espelha o boneco (src/entidades/HeroiSprite.js, porChifre)
YONE_CHIFRE = ['yoneChifre', 'yoneChifreB']


def cientista_deitado(origem, destino):
    """O homem ferido do laboratório, caído no chão: 3 quadros (parado, erguendo o punho, erguendo a mão)."""
    img = cv2.cvtColor(cv2.imread(origem), cv2.COLOR_BGR2RGB)
    rgba = sem_fundo(img)
    m = rgba[..., 3] > 0
    cols = trechos(m.any(0), 40)
    quadros = []
    for x0, x1 in cols:
        ys, xs = np.where(m[:, x0:x1])
        quadros.append((x0 + xs.min(), ys.min(), x0 + xs.max() + 1, ys.max() + 1))
    W0 = max(q[2] - q[0] for q in quadros); H0 = max(q[3] for q in quadros) - min(q[1] for q in quadros)
    y0 = min(q[1] for q in quadros)
    k = 300 / W0                                     # 300 px de largura = 60 no mundo (escala 5)
    QW, QH = 320, int(round(H0 * k)) + 8
    folha = np.zeros((QH, QW * len(quadros), 4), np.uint8)
    for i, (a, b, c, d) in enumerate(quadros):
        pedaco = rgba[y0:y0 + H0, a:a + W0]
        r = cv2.resize(pedaco, (round(W0 * k), round(H0 * k)), interpolation=cv2.INTER_AREA)
        al = np.where(r[..., 3] > 120, 255, 0).astype(np.uint8); r[..., 3] = al; r[al == 0] = 0
        folha[4:4 + r.shape[0], i * QW + 10:i * QW + 10 + r.shape[1]] = r
    Image.fromarray(folha).save(destino)
    return QW, QH


def escrever_lista():
    """src/dados/arteHD.json: quem tem arte nova e quem tem retrato grande. O jogo (HeroiSprite.js) e o atlas.py leem daqui."""
    import json
    raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    pers = os.path.join(raiz, 'public', 'assets', 'personagens'); ret = os.path.join(raiz, 'public', 'assets', 'retratos')
    npcs = [n for n in NPCS_HD if os.path.exists(os.path.join(pers, n + '.png'))]
    retratos = sorted(f[:-4] for f in os.listdir(ret) if f.endswith('.png')) if os.path.isdir(ret) else []
    with open(os.path.join(raiz, 'src', 'dados', 'arteHD.json'), 'w') as f:
        json.dump({'herois': HEROIS, 'npcs': npcs, 'retratos': retratos}, f, indent=1)


if __name__ == '__main__':
    AQUI = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, AQUI)
    import retratos_hd
    for h in (sys.argv[1:] or HEROIS + YONE_CHIFRE + NPCS_HD + ['cientistaDeitado']):
        if h == 'cientistaDeitado':
            print('cientista deitado:', cientista_deitado(f'{AQUI}/fichas_ia/npcs/cientista_deitado.png', 'public/assets/personagens/cientistaDeitado.png'))
            continue
        ficha = f'{AQUI}/fichas_ia/{h}.png' if h in HEROIS + YONE_CHIFRE else f'{AQUI}/fichas_ia/npcs/{h}.png'
        gerar(h, ficha, 'public/assets/personagens')
        ret = f'{AQUI}/fichas_ia/retrato_{h}.png' if h in HEROIS + YONE_CHIFRE else f'{AQUI}/fichas_ia/npcs/retrato_{h}.png'
        if os.path.exists(ret): retratos_hd.gerar(h, ret, 'public/assets/retratos')
        print('ok:', h)
    escrever_lista()
