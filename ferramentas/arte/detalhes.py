"""Retoques que só existem na resolução nova (arte HD, veja hd.py).

Rodam na imagem grande, logo antes do contorno de cada desenho:
  - volume: cada área de cor ganha uma luz fina em cima/à esquerda e uma sombra fina embaixo/à direita
    (só em áreas com pelo menos 3 pixels de espessura: olhos, pintas e linhas finas ficam como estão);
  - contorno colorido: o contorno puxa um pouco a cor do que ele contorna (fica menos "carimbado");
  - textura: áreas grandes de uma cor só ganham um pontilhado bem leve.
E o chão (blocos 40x40) ganha grãos e tufos na resolução nova.
"""
import random
import hd


def _tom(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c[:3]) + (c[3],)


def _mistura(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)


def volume(real, contorno, forca=1.0):
    px = real.load(); w, h = real.size
    orig = real.copy().load()
    def cor(x, y):
        if 0 <= x < w and 0 <= y < h: return orig[x, y]
        return (0, 0, 0, 0)
    def igual(a, b): return a[3] > 0 and b[3] > 0 and a[:3] == b[:3]
    for y in range(h):
        for x in range(w):
            c = orig[x, y]
            if c[3] < 200 or c[:3] == contorno[:3]: continue
            cima, baixo, esq, dir_ = cor(x, y - 1), cor(x, y + 1), cor(x - 1, y), cor(x + 1, y)
            f = 1.0
            if not igual(cima, c) and igual(baixo, c) and igual(cor(x, y + 2), c): f *= 1 + .13 * forca
            elif not igual(baixo, c) and igual(cima, c) and igual(cor(x, y - 2), c): f *= 1 - .14 * forca
            if not igual(esq, c) and igual(dir_, c) and igual(cor(x + 2, y), c): f *= 1 + .06 * forca
            elif not igual(dir_, c) and igual(esq, c) and igual(cor(x - 2, y), c): f *= 1 - .07 * forca
            if f != 1.0: px[x, y] = _tom(c, f)


def textura(real, contorno, semente=0):
    """Pontilhado leve no miolo de áreas grandes (tecido, madeira, pedra)."""
    px = real.load(); w, h = real.size; rnd = random.Random(semente)
    orig = real.copy().load()
    for y in range(2, h - 2):
        for x in range(2, w - 2):
            c = orig[x, y]
            if c[3] < 255 or c[:3] == contorno[:3]: continue
            if all(orig[x + dx, y + dy][:3] == c[:3] and orig[x + dx, y + dy][3] == 255 for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, -1))):
                r = rnd.random()
                if (x + y * 3) % 7 == 0 and r < .5: px[x, y] = _tom(c, .95)
                elif r < .025: px[x, y] = _tom(c, 1.05)


def contorno_colorido(real, contorno):
    px = real.load(); w, h = real.size
    orig = real.copy().load()
    for y in range(h):
        for x in range(w):
            if orig[x, y][3] == 0 or orig[x, y][:3] != contorno[:3]: continue
            viz = [orig[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                   if 0 <= x + dx < w and 0 <= y + dy < h and orig[x + dx, y + dy][3] > 0 and orig[x + dx, y + dy][:3] != contorno[:3]]
            if not viz: continue
            base = tuple(sum(v[i] for v in viz) // len(viz) for i in range(3))
            # em cima o contorno fica mais claro (luz de cima); embaixo, quase preto
            t = .30 if not (y + 1 < h and orig[x, y + 1][3] and orig[x, y + 1][:3] != contorno[:3]) else .16
            px[x, y] = _mistura(contorno, _tom(base + (255,), .55), t)


def retocar(img, contorno, semente=0):
    real = img.real if isinstance(img, hd.Tela) else img
    volume(real, contorno)
    if real.width * real.height > 1600: textura(real, contorno, semente)
    hd.contorno_hd(img, contorno)
    contorno_colorido(real, contorno)
    return img


def instalar():
    """Troca o contorno dos geradores pelo contorno com retoques."""
    import ambiente
    cont = ambiente.CONT
    ambiente.contornar = lambda img, cor=cont: retocar(img, cor)
