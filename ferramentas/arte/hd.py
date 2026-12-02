"""Arte em alta definição: roda os geradores de pixel art com 1,25x mais pixels.

Os scripts continuam desenhando nas coordenadas de sempre (um boneco de 32x48), mas cada desenho
(retângulo, elipse, polígono, linha...) é rasterizado direto na imagem maior (40x60). Assim as
curvas e diagonais ganham pixels de verdade, e os contornos e detalhes finos ficam com 1 pixel da
imagem nova (mais finos que antes). Detalhes que só existem na resolução nova são desenhados com
`fino(d)`, que devolve o ImageDraw da imagem grande e a escala.

Uso: python3 ferramentas/arte/gerar_tudo.py   (na pasta do projeto)
"""
import math
import os
import sys
from PIL import Image, ImageDraw

S = 1.25                      # mesma escala de ARTE_HD (src/util.js)
_novo, _abrir, _desenho = Image.new, Image.open, ImageDraw.Draw
PASTA = os.path.dirname(os.path.abspath(__file__))


def R(v):
    """Coordenada lógica (borda de pixel) → pixel da imagem grande (arredonda como o Math.round do jogo)."""
    return math.floor(v * S + 0.5)


def bloco(x, y):
    return R(x), R(y), R(x + 1) - 1, R(y + 1) - 1


class Pix:
    """img.load() em coordenadas lógicas: ler pega o pixel do bloco, escrever pinta o bloco inteiro."""
    def __init__(self, t): self.t = t; self.px = t.real.load()

    def __getitem__(self, p):
        x, y = p
        return self.px[min(R(x), self.t.real.width - 1), min(R(y), self.t.real.height - 1)]

    def __setitem__(self, p, c):
        x, y = p
        x0, y0, x1, y1 = bloco(x, y)
        c = c if isinstance(c, tuple) else (c,) * 4
        if len(c) == 3: c = c + (255,)
        for yy in range(y0, min(y1, self.t.real.height - 1) + 1):
            for xx in range(x0, min(x1, self.t.real.width - 1) + 1):
                self.px[xx, yy] = c


class Tela:
    """Imagem grande que se comporta como a pequena (tamanho e coordenadas lógicas)."""
    def __init__(self, real, lw=None, lh=None):
        self.real = real
        self.lw = lw if lw is not None else round(real.width / S)
        self.lh = lh if lh is not None else round(real.height / S)
        self.mode = real.mode

    size = property(lambda s: (s.lw, s.lh))
    width = property(lambda s: s.lw)
    height = property(lambda s: s.lh)

    def load(self): return Pix(self)
    def getpixel(self, p): return Pix(self)[p]
    def putpixel(self, p, c): Pix(self)[p] = c
    def copy(self): return Tela(self.real.copy(), self.lw, self.lh)
    def convert(self, modo): return Tela(self.real.convert(modo), self.lw, self.lh)
    def transpose(self, m): return Tela(self.real.transpose(m), self.lw, self.lh)
    def crop(self, b): return Tela(self.real.crop(tuple(R(v) for v in b)), b[2] - b[0], b[3] - b[1])
    def getbbox(self): return self.real.getbbox()

    def resize(self, tam, metodo=Image.NEAREST):
        return Tela(self.real.resize((R(tam[0]), R(tam[1])), metodo), tam[0], tam[1])

    def paste(self, im, caixa=(0, 0), mascara=None):
        if isinstance(caixa, tuple) and len(caixa) == 4 and not isinstance(im, Tela):   # cor numa área
            self.real.paste(im, (R(caixa[0]), R(caixa[1]), R(caixa[2]), R(caixa[3]))); return
        real = im.real if isinstance(im, Tela) else im
        m = mascara.real if isinstance(mascara, Tela) else mascara
        self.real.paste(real, (R(caixa[0]), R(caixa[1])), m)

    def alpha_composite(self, im, dest=(0, 0), source=(0, 0)):
        self.real.alpha_composite(im.real if isinstance(im, Tela) else im, (R(dest[0]), R(dest[1])))

    def save(self, caminho, *a, **k):
        self.real.save(caminho, *a, **k)


def _pontos(xy):
    """Lista de pontos (aceita [(x, y), ...] ou [x0, y0, x1, y1, ...])."""
    xy = list(xy)
    if xy and not isinstance(xy[0], (tuple, list)):
        xy = [(xy[i], xy[i + 1]) for i in range(0, len(xy), 2)]
    return [tuple(p) for p in xy]


def _caixa(xy):
    p = _pontos(xy)
    (x0, y0), (x1, y1) = p[0], p[1]
    x0, x1 = min(x0, x1), max(x0, x1); y0, y1 = min(y0, y1), max(y0, y1)
    return [R(x0), R(y0), max(R(x0), R(x1 + 1) - 1), max(R(y0), R(y1 + 1) - 1)]


def _centro(p):
    return ((p[0] + .5) * S - .5, (p[1] + .5) * S - .5)


def _larg(w):
    return max(1, round((w or 1) * S)) if (w or 1) > 1 else 1


class DesenhoHD:
    """ImageDraw que recebe coordenadas lógicas e desenha na imagem grande."""
    def __init__(self, tela):
        self.tela = tela; self.d = _desenho(tela.real)

    def rectangle(self, xy, fill=None, outline=None, width=1):
        c = _caixa(xy)
        if fill is not None: self.d.rectangle(c, fill=fill)
        if outline is not None:   # borda com a espessura de um bloco lógico (como antes)
            p = _pontos(xy); (x0, y0), (x1, y1) = p[0], p[1]
            for k in range(width or 1):
                self.rectangle([x0 + k, y0 + k, x1 - k, y0 + k], fill=outline); self.rectangle([x0 + k, y1 - k, x1 - k, y1 - k], fill=outline)
                self.rectangle([x0 + k, y0 + k, x0 + k, y1 - k], fill=outline); self.rectangle([x1 - k, y0 + k, x1 - k, y1 - k], fill=outline)

    def rounded_rectangle(self, xy, radius=0, fill=None, outline=None, width=1, **k):
        self.d.rounded_rectangle(_caixa(xy), radius=radius * S, fill=fill, outline=outline, width=_larg(width))

    def ellipse(self, xy, fill=None, outline=None, width=1):
        self.d.ellipse(_caixa(xy), fill=fill, outline=outline, width=_larg(width))

    def arc(self, xy, start, end, fill=None, width=1):
        self.d.arc(_caixa(xy), start, end, fill=fill, width=_larg(width))

    def chord(self, xy, start, end, fill=None, outline=None, width=1):
        self.d.chord(_caixa(xy), start, end, fill=fill, outline=outline, width=_larg(width))

    def pieslice(self, xy, start, end, fill=None, outline=None, width=1):
        self.d.pieslice(_caixa(xy), start, end, fill=fill, outline=outline, width=_larg(width))

    def polygon(self, xy, fill=None, outline=None, width=1):
        p = _pontos(xy)
        if len(p) < 2: return
        self.d.polygon([_centro(q) for q in p], fill=fill, outline=outline)

    def point(self, xy, fill=None):
        for x, y in _pontos(xy):
            self.d.rectangle(bloco(round(x), round(y)), fill=fill)

    def line(self, xy, fill=None, width=1, joint=None):
        p = _pontos(xy)
        if len(p) == 1: self.point(p, fill); return
        for a, b in zip(p, p[1:]):
            if a[0] == b[0] or a[1] == b[1]:   # reta horizontal ou vertical: blocos inteiros (encaixa com o resto)
                w = (width or 1) - 1; h0, h1 = -(w // 2), w - w // 2
                if a[1] == b[1]: self.rectangle([min(a[0], b[0]), a[1] + h0, max(a[0], b[0]), a[1] + h1], fill=fill)
                else: self.rectangle([a[0] + h0, min(a[1], b[1]), a[0] + h1, max(a[1], b[1])], fill=fill)
            else:
                self.d.line([_centro(a), _centro(b)], fill=fill, width=_larg(width))


def fino(d):
    """Para detalhes na resolução nova: (ImageDraw da imagem grande, escala). Sem HD: (d, 1)."""
    return (d.d, S) if isinstance(d, DesenhoHD) else (d, 1)


def _chamador_e_arte():
    f = sys._getframe(2)
    return os.path.abspath(f.f_code.co_filename).startswith(PASTA)


def _novo_hd(modo, tam, cor=0):
    if not _chamador_e_arte(): return _novo(modo, tam, cor)
    return Tela(_novo(modo, (R(tam[0]), R(tam[1])), cor), tam[0], tam[1])


def _abrir_hd(caminho, *a, **k):
    im = _abrir(caminho, *a, **k)
    return Tela(im.convert('RGBA')) if _chamador_e_arte() else im


def _desenho_hd(im, modo=None):
    return DesenhoHD(im) if isinstance(im, Tela) else _desenho(im, modo)


def contorno_hd(img, cor):
    """Contorno de 1 pixel da imagem grande (mais fino e caprichado que o de 1 bloco)."""
    real = img.real if isinstance(img, Tela) else img
    px = real.load(); w, h = real.size; alvo = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 0 and px[nx, ny][:3] != cor[:3]:
                        alvo.append((x, y)); break
    for p in alvo:
        px[p] = cor
    return img


def ativar():
    Image.new, Image.open, ImageDraw.Draw = _novo_hd, _abrir_hd, _desenho_hd
