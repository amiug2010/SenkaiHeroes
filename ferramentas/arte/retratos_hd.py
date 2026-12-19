"""Retratos dos heróis (200x240) a partir dos retratos gerados por IA (ferramentas/arte/fichas_ia/retrato_<herói>.png).
Usado por herois_hd.py. Retoques leves para diferenciar os cinco (a IA fez todos com o mesmo molde de rosto):

Cada retoque é uma deformação suave (olhos maiores/menores, queixo, maxilar, cantos da boca),
aplicada na imagem grande (1122x1402); depois sai também a versão do jogo (200x240).
"""
import numpy as np
import cv2
from PIL import Image

H, W = 1402, 1122
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# pontos do molde (iguais nos cinco retratos)
OLHO_E, OLHO_D = (460, 683), (737, 655)
BOCA, CANTO_E, CANTO_D = (607, 876), (568, 878), (650, 873)
QUEIXO, CX = (622, 1008), 612


def peso(c, rx, ry):
    return np.exp(-(((xx - c[0]) / rx) ** 2 + ((yy - c[1]) / ry) ** 2))


class Deformacao:
    """Acumula deslocamentos de origem (para cada pixel final, de onde ele vem)."""
    def __init__(self): self.dx = np.zeros((H, W), np.float32); self.dy = np.zeros((H, W), np.float32)

    def olho(self, c, s=1.0, sy=1.0, inclina=0.0, rx=95, ry=60):
        """s: tamanho; sy: altura (menor = pálpebra mais fechada); inclina: graus (+ = canto de fora sobe)."""
        w = peso(c, rx, ry)
        px, py = xx - c[0], yy - c[1]
        sx_, sy_ = s, s * sy
        ox = px / sx_ - px; oy = py / sy_ - py
        if inclina:
            a = np.radians(inclina) * (1 if c[0] > CX else -1)
            ca, sa = np.cos(a), np.sin(a)
            rx_, ry_ = px * ca + py * sa - px, -px * sa + py * ca - py
            ox += rx_; oy += ry_
        self.dx += ox * w; self.dy += oy * w

    def mover(self, c, d, r=28):
        w = peso(c, r, r)
        self.dx -= d[0] * w; self.dy -= d[1] * w

    def maxilar(self, s, chin=0):
        """s > 1 alarga o rosto de baixo (das bochechas ao queixo); chin desce (+) ou sobe (-) a ponta do queixo."""
        wy = np.clip((yy - 760) / 240, 0, 1) * np.clip((1120 - yy) / 110, 0, 1)
        wx = np.exp(-((xx - CX) / 330) ** 2)
        self.dx += ((xx - CX) / s - (xx - CX)) * wy * wx
        if chin:
            w = peso(QUEIXO, 170, 90)
            self.dy -= chin * w

    def aplicar(self, img):
        return cv2.remap(img, xx + self.dx, yy + self.dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def sem_fundo(rgb, limiar=24):
    """Fundo preto ligado à borda vira transparente. Nos retratos dos NPCs o limiar é bem baixo (só o preto puro do
    fundo): capuzes e mantos escuros encostam na borda de baixo e o fundo "vazaria" para dentro deles."""
    escuro = (rgb.astype(int).sum(2) < limiar).astype(np.uint8)
    n, rot = cv2.connectedComponents(escuro, connectivity=4)
    if limiar < 24:   # o busto encosta na borda de baixo (e nos lados, embaixo): o fundo começa só por cima e pelos lados no alto
        alto = int(rot.shape[0]*.45)
        borda = set(np.unique(np.concatenate([rot[0], rot[:alto, 0], rot[:alto, -1]]))) - {0}
    else:
        borda = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]]))) - {0}
    fundo = np.isin(rot, list(borda)) & (escuro > 0)
    if limiar < 24:   # sujeirinhas soltas no fundo (ruído do JPG): tira as manchas pequenas
        k, r2, est, _ = cv2.connectedComponentsWithStats((~fundo).astype(np.uint8), connectivity=8)
        if k > 2:
            maior = est[1:, cv2.CC_STAT_AREA].max()
            fundo |= np.isin(r2, [i for i in range(1, k) if est[i, cv2.CC_STAT_AREA] < .01*maior])
    return np.dstack([rgb, np.where(fundo, 0, 255).astype(np.uint8)])


def para_jogo(bgr, limiar=24):
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    rgb = rgb[:round(W * 240 / 200)]                        # 200x240 (corta um pouco embaixo)
    rgba = sem_fundo(rgb, limiar)
    p = cv2.resize(rgba, (200, 240), interpolation=cv2.INTER_AREA)
    a = np.where(p[..., 3] > 120, 255, 0).astype(np.uint8)
    im = Image.fromarray(p[..., :3]).quantize(64, method=Image.Quantize.MEDIANCUT).convert('RGB')
    o = np.dstack([np.array(im), a]); o[a == 0] = 0
    return Image.fromarray(o)


RETOQUES = {
    # calmo e inteligente: olhos um pouco mais redondos, leve ar de sorriso
    'xeno': lambda d: (d.olho(OLHO_E, 1.04, 1.08), d.olho(OLHO_D, 1.04, 1.08)),
    # esperto e brincalhão: olhos maiores e mais abertos, rosto mais redondo e curto
    'gatovei': lambda d: (d.olho(OLHO_E, 1.1, 1.08), d.olho(OLHO_D, 1.1, 1.08),
                          d.maxilar(1.05, chin=-14)),
    # nobre e confiante: pálpebras mais baixas, rosto mais fino, queixo mais longo, meio sorriso de lado
    'kaiser': lambda d: (d.olho(OLHO_E, 1.0, .86, inclina=3), d.olho(OLHO_D, 1.0, .86, inclina=3),
                         d.maxilar(.95, chin=10)),
    # determinado e animado: olhar firme (canto de fora sobe), maxilar mais largo, sorriso confiante
    'lucas': lambda d: (d.olho(OLHO_E, .98, .92, inclina=6), d.olho(OLHO_D, .98, .92, inclina=6),
                        d.maxilar(1.06)),
    # sério, calmo e robusto: olhos menores e mais pesados, maxilar largo e quadrado
    'yone': lambda d: (d.olho(OLHO_E, .95, .84), d.olho(OLHO_D, .95, .84),
                       d.maxilar(1.1, chin=4)),
}

# boca nova: (sobe a ponta esquerda, sobe a ponta direita, quanto o meio afunda, largura)
BOCAS = {
    'xeno':    (4, 4, 3, 1.0),      # quase neutra, com um ar leve de sorriso
    'gatovei': (6, 10, 10, 1.05),     # sorriso esperto
    'kaiser':  (-1, 10, 5, .95),      # meio sorriso de lado
    'lucas':   (7, 8, 6, 1.05),     # sorriso confiante
    'yone':    (-1, -1, 0, .9),     # reta, séria
}


def nova_boca(img, h):
    """Apaga a boca do molde (linha escura entre o nariz e o queixo) e desenha outra curva."""
    reg = img[835:930, 500:770].astype(int)
    pele = np.median(reg.reshape(-1, 3), axis=0)
    escuro = (reg.sum(2) < pele.sum() - 70)
    n, lab, st, cen = cv2.connectedComponentsWithStats(escuro.astype(np.uint8))
    if n < 2: return img
    i = 1 + int(np.argmax(st[1:, 2]))          # a mais comprida na horizontal
    m = np.zeros_like(escuro)
    for j in range(1, n):   # junta os pedaços da mesma linha (a boca da IA tem trechos mais claros)
        if abs(cen[j][1] - cen[i][1]) < 14 and st[j, 4] > 6 and st[j, 3] < 30: m |= lab == j
    ys, xs = np.where(m)
    tons = reg[m].sum(1); cor = tuple(int(v) for v in np.median(reg[m][tons <= np.percentile(tons, 35)], axis=0))
    esp = 4
    x0, x1 = xs.min() + 500, xs.max() + 500
    yl = int(np.median(ys[xs <= xs.min() + 6])) + 835; yr = int(np.median(ys[xs >= xs.max() - 6])) + 835
    mascara = np.zeros(img.shape[:2], np.uint8); mascara[835:930, 500:770] = cv2.dilate(m.astype(np.uint8) * 255, np.ones((7, 7), np.uint8))
    o = cv2.inpaint(img, mascara, 6, cv2.INPAINT_TELEA)
    se, sd, fundo, larg = BOCAS[h]
    cx = (x0 + x1) / 2; meia = (x1 - x0) / 2 * larg
    a = (cx - meia, yl - se); b = (cx + meia, yr - sd)
    meio = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + fundo * 2)   # ponto de controle da curva
    pts = []
    for t in np.linspace(0, 1, 40):
        x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * meio[0] + t * t * b[0]
        y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * meio[1] + t * t * b[1]
        pts.append((x, y))
    for k in range(len(pts) - 1):
        t = k / (len(pts) - 2)
        e = max(2, round(esp * (0.55 + 0.45 * np.sin(np.pi * t))))   # mais fina nas pontas
        p0 = (np.array(pts[k]) * 8).astype(int); p1 = (np.array(pts[k + 1]) * 8).astype(int)
        cv2.line(o, tuple(int(v) for v in p0), tuple(int(v) for v in p1), cor, e, cv2.LINE_AA, shift=3)
    return o


def gerar(h, origem, pasta):
    import os
    os.makedirs(pasta, exist_ok=True)
    img = cv2.imread(origem)
    if h not in RETOQUES:   # (só os heróis têm retoques: vieram todos do mesmo molde de rosto)
        if img.shape[:2] != (H, W): img = cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA)
        para_jogo(img, 9).save(f'{pasta}/{h}.png'); return
    d = Deformacao(); RETOQUES[h](d)
    para_jogo(nova_boca(d.aplicar(img), h)).save(f'{pasta}/{h}.png')
