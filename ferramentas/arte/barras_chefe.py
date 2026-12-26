# Molduras das barras de vida dos chefes (uma por chefe), em pixel art.
# Cada moldura tem um buraco no meio (transparente): ali aparece a barra de vida, desenhada pelo HTML (#chefe em index.html).
# Desenhadas numa grade pequena (L x A) e ampliadas ESC vezes, sem suavizar.
# Uso: python3 ferramentas/arte/barras_chefe.py   ->   public/assets/hud/chefe_<tema>.png
import os, math
from PIL import Image, ImageDraw

L, A, ESC = 220, 56, 4
# o buraco da barra (em pixels da grade): x0, y0, x1, y1 (inclusivos). index.html usa as mesmas proporções.
BX0, BY0, BX1, BY1 = 34, 31, 185, 38
SAIDA = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'hud')
CONTORNO = (14, 10, 16, 255)

def cor(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

class Tela:
    def __init__(s):
        s.im = Image.new('RGBA', (L, A), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def px(s, x, y, c):
        if 0 <= x < L and 0 <= y < A: s.im.putpixel((int(x), int(y)), c)
    def ret(s, x0, y0, x1, y1, c): s.d.rectangle([x0, y0, x1, y1], fill=c)
    def poli(s, pts, c, contorno=True):
        s.d.polygon(pts, fill=c, outline=CONTORNO if contorno else None)
    def elipse(s, x0, y0, x1, y1, c, contorno=True): s.d.ellipse([x0, y0, x1, y1], fill=c, outline=CONTORNO if contorno else None)
    def linha(s, pts, c, w=1): s.d.line(pts, fill=c, width=w)
    # contorno escuro em volta de tudo o que já foi desenhado (estilo do jogo)
    def contornar(s):
        src = s.im.copy(); W, H = src.size; p = src.load(); q = s.im.load()
        for y in range(H):
            for x in range(W):
                if p[x, y][3] == 0 and any(0 <= x + dx < W and 0 <= y + dy < H and p[x + dx, y + dy][3] > 0 and p[x + dx, y + dy][:3] != CONTORNO[:3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    q[x, y] = CONTORNO
    def furar(s):   # o buraco da barra
        for y in range(BY0, BY1 + 1):
            for x in range(BX0, BX1 + 1): s.im.putpixel((x, y), (0, 0, 0, 0))
    def salvar(s, nome):
        os.makedirs(SAIDA, exist_ok=True)
        s.im.resize((L*ESC, A*ESC), Image.NEAREST).save(os.path.join(SAIDA, f'chefe_{nome}.png'))

# a faixa de metal em volta da barra, com pontas; cores: escura, média, clara
def faixa(t, esc, med, cla, pontas='losango'):
    t.ret(BX0 - 4, BY0 - 4, BX1 + 4, BY1 + 4, esc)
    t.ret(BX0 - 3, BY0 - 3, BX1 + 3, BY0 - 2, cla); t.ret(BX0 - 3, BY1 + 2, BX1 + 3, BY1 + 3, med)
    t.ret(BX0 - 3, BY0 - 1, BX0 - 1, BY1 + 1, med); t.ret(BX1 + 1, BY0 - 1, BX1 + 3, BY1 + 1, med)
    cy = (BY0 + BY1)//2
    for lado in (-1, 1):
        x = BX0 - 5 if lado < 0 else BX1 + 5
        if pontas == 'losango':
            t.poli([(x, cy - 8), (x + 11*lado, cy), (x, cy + 8), (x - 3*lado, cy)], med)
            t.poli([(x + 1*lado, cy - 4), (x + 6*lado, cy), (x + 1*lado, cy + 4)], cla, False)
        elif pontas == 'espinho':
            t.poli([(x, cy - 7), (x + 22*lado, cy - 1), (x + 14*lado, cy + 1), (x + 20*lado, cy + 6), (x, cy + 6)], med)
            t.poli([(x + 2*lado, cy - 4), (x + 14*lado, cy - 1), (x + 2*lado, cy + 1)], cla, False)
        elif pontas == 'bloco':
            t.poli([(x, cy - 9), (x + 12*lado, cy - 9), (x + 12*lado, cy + 9), (x, cy + 9)], med)
            t.ret(min(x + 2*lado, x + 9*lado), cy - 6, max(x + 2*lado, x + 9*lado), cy - 4, cla)
        elif pontas == 'raio':
            t.poli([(x, cy - 6), (x + 10*lado, cy - 10), (x + 6*lado, cy - 1), (x + 16*lado, cy - 3), (x + 4*lado, cy + 9), (x + 7*lado, cy + 2), (x, cy + 5)], med)
        elif pontas == 'folha':
            t.poli([(x, cy - 3), (x + 8*lado, cy - 9), (x + 18*lado, cy - 6), (x + 12*lado, cy + 2), (x, cy + 4)], med)
            t.linha([(x + 2*lado, cy), (x + 14*lado, cy - 5)], esc)
        elif pontas == 'pena':
            for k, dy in enumerate((-8, 0, 8)):
                t.poli([(x, cy + dy//2 - 2), (x + 16*lado, cy + dy - 3), (x + 18*lado, cy + dy), (x, cy + dy//2 + 2)], med if k != 1 else cla)

# estandarte pendurado numa ponta
def estandarte(t, x, c, c2, simbolo=None):
    t.poli([(x - 6, BY1 + 4), (x + 6, BY1 + 4), (x + 6, A - 6), (x, A - 2), (x - 6, A - 6)], c)
    t.ret(x - 4, BY1 + 6, x + 4, BY1 + 6, c2)
    if simbolo: simbolo(t, x, BY1 + 12)

def gravar(t, x, y, c, padrao):   # desenhinho de pixels (lista de strings, 'x' = pixel)
    for j, linha in enumerate(padrao):
        for i, ch in enumerate(linha):
            if ch == 'x': t.px(x + i, y + j, c)

# ---------------- os chefes ----------------
def lobo():
    t = Tela(); esc, med, cla = cor('3a2418'), cor('6b4a32'), cor('a07a52')
    # garras arranhando por cima da faixa
    for k in range(5):
        x = 46 + k*30 + (k % 2)*6
        t.poli([(x, BY0 - 4), (x + 3, BY0 - 12 - (k % 2)*3), (x + 6, BY0 - 4)], cor('d8d0c0'))
    faixa(t, esc, med, cla, 'espinho')
    estandarte(t, 22, cor('7a1420'), cor('c03040'), lambda t, x, y: gravar(t, x - 3, y, cor('e8d8c0'), ['x...x', 'xx.xx', '.xxx.', '.x.x.']))
    estandarte(t, L - 23, cor('7a1420'), cor('c03040'), lambda t, x, y: gravar(t, x - 3, y, cor('e8d8c0'), ['x...x', 'xx.xx', '.xxx.', '.x.x.']))
    # cabeça de lobo
    cx = L//2; pelo, pelo2 = cor('7a6a5e'), cor('a8988a')
    t.poli([(cx - 15, 4), (cx - 7, 12), (cx - 12, 20), (cx - 13, 9)], pelo)    # orelhas
    t.poli([(cx + 15, 4), (cx + 7, 12), (cx + 12, 20), (cx + 13, 9)], pelo)
    t.poli([(cx - 13, 10), (cx + 13, 10), (cx + 15, 20), (cx + 6, 28), (cx, 32), (cx - 6, 28), (cx - 15, 20)], pelo)
    t.poli([(cx - 6, 20), (cx + 6, 20), (cx + 4, 29), (cx, 32), (cx - 4, 29)], pelo2, False)
    t.ret(cx - 2, 28, cx + 1, 30, CONTORNO)    # focinho
    for s in (-1, 1): t.ret(cx + 4*s - (1 if s < 0 else 0), 16, cx + 4*s + (0 if s < 0 else 1), 17, cor('ff3030'))   # olhos
    t.contornar(); t.furar(); t.salvar('lobo')

def skinwalker():
    t = Tela(); esc, med, cla = cor('1a1020'), cor('3c2a48'), cor('6a5480')
    faixa(t, esc, med, cla, 'espinho')
    osso = cor('d8d0bc')
    for s in (-1, 1):   # ossos atravessados nas pontas
        x = 20 if s < 0 else L - 21
        t.linha([(x - 6, BY0 - 8), (x + 6, BY1 + 8)], osso, 3); t.linha([(x + 6, BY0 - 8), (x - 6, BY1 + 8)], osso, 3)
    cx = L//2
    for s in (-1, 1):   # chifres de cervo
        t.linha([(cx + 6*s, 10), (cx + 14*s, 2), (cx + 22*s, 0)], osso, 2)
        t.linha([(cx + 11*s, 5), (cx + 12*s, -2)], osso, 2); t.linha([(cx + 17*s, 1), (cx + 20*s, 6)], osso, 2)
    t.elipse(cx - 11, 6, cx + 11, 26, osso)   # crânio
    t.ret(cx - 6, 24, cx + 6, 31, osso); t.d.rectangle([cx - 6, 24, cx + 6, 31], outline=CONTORNO)
    for s in (-1, 1): t.elipse(cx + 5*s - 3, 13, cx + 5*s + 3, 19, cor('2a0a30'), False); t.px(cx + 5*s, 16, cor('c060ff'))
    for k in range(-4, 5, 2): t.linha([(cx + k, 27), (cx + k, 31)], CONTORNO)
    t.contornar(); t.furar(); t.salvar('skinwalker')

def raivoso():
    t = Tela(); esc, med, cla = cor('3a1a0e'), cor('8a3a1a'), cor('d06a30')
    faixa(t, esc, med, cla, 'folha')
    for k in range(7):   # cogumelinhos na faixa
        x = 44 + k*22
        t.elipse(x - 4, BY0 - 10, x + 4, BY0 - 4, cor('d02a2a')); t.ret(x - 1, BY0 - 5, x + 1, BY0 - 3, cor('f0e0c8')); t.px(x - 1, BY0 - 8, cor('ffffff'))
    cx = L//2
    t.elipse(cx - 20, 0, cx + 20, 22, cor('d42828'))   # chapéu
    for (dx, dy, r) in ((-10, 6, 3), (6, 4, 3), (12, 12, 2), (-3, 14, 2), (-15, 13, 2)): t.elipse(cx + dx - r, dy - r, cx + dx + r, dy + r, cor('f8f0e0'), False)
    t.ret(cx - 9, 18, cx + 9, 31, cor('f0dcb8')); t.d.rectangle([cx - 9, 18, cx + 9, 31], outline=CONTORNO)
    for s in (-1, 1): t.linha([(cx + 2*s, 21), (cx + 7*s, 23)], CONTORNO, 1); t.ret(cx + 4*s - (1 if s < 0 else 0), 24, cx + 4*s + (0 if s < 0 else 1), 25, cor('c01010'))   # olhos bravos
    t.linha([(cx - 4, 29), (cx - 1, 27), (cx + 1, 27), (cx + 4, 29)], CONTORNO)
    t.contornar(); t.furar(); t.salvar('raivoso')

def cacique():
    t = Tela(); esc, med, cla = cor('2e1a0c'), cor('6a4220'), cor('a8743c')
    faixa(t, esc, med, cla, 'pena')
    for k in range(10):   # desenhos tribais na faixa
        x = BX0 + 6 + k*15; t.poli([(x, BY1 + 2), (x + 3, BY1 + 4), (x + 6, BY1 + 2)], cor('e8c060'), False)
    estandarte(t, 22, cor('8a2a10'), cor('e8c060'), lambda t, x, y: gravar(t, x - 2, y, cor('e8c060'), ['..x..', '.xxx.', 'xxxxx', '.x.x.']))
    estandarte(t, L - 23, cor('8a2a10'), cor('e8c060'), lambda t, x, y: gravar(t, x - 2, y, cor('e8c060'), ['..x..', '.xxx.', 'xxxxx', '.x.x.']))
    cx = L//2
    for k in range(-3, 4):   # cocar de penas
        a = k*.32; x1, y1 = cx + math.sin(a)*24, 22 - math.cos(a)*22
        t.poli([(cx + k*2 - 2, 14), (x1 - 2, y1), (x1 + 2, y1 - 1), (cx + k*2 + 2, 14)], cor('f0f0e0') if k % 2 else cor('d83a20'))
    t.poli([(cx - 10, 10), (cx + 10, 10), (cx + 11, 26), (cx, 32), (cx - 11, 26)], cor('8a5a2a'))   # máscara de madeira
    t.ret(cx - 10, 14, cx + 10, 15, cor('e8c060'))
    for s in (-1, 1): t.poli([(cx + 2*s, 18), (cx + 8*s, 17), (cx + 7*s, 21), (cx + 3*s, 21)], CONTORNO, False)
    t.ret(cx - 4, 25, cx + 4, 27, CONTORNO); t.ret(cx - 3, 26, cx + 3, 26, cor('f0f0e0'))
    t.contornar(); t.furar(); t.salvar('cacique')

def golem():
    t = Tela(); esc, med, cla = cor('2a2a2e'), cor('5a5a62'), cor('8e8e96')
    faixa(t, esc, med, cla, 'bloco')
    musgo = cor('4f8a3a')
    for k in range(9):   # pedras e musgo em cima
        x = 40 + k*18 + (k % 3)*2
        t.poli([(x, BY0 - 4), (x + 2, BY0 - 9 - (k % 2)*2), (x + 9, BY0 - 10), (x + 11, BY0 - 4)], med)
        if k % 2: t.ret(x + 3, BY0 - 5, x + 8, BY0 - 4, musgo)
    cx = L//2
    t.poli([(cx - 15, 3), (cx + 15, 3), (cx + 17, 16), (cx + 13, 31), (cx - 13, 31), (cx - 17, 16)], cor('6e6e78'))   # cabeça de pedra
    t.linha([(cx - 15, 12), (cx - 6, 10), (cx - 2, 14)], cor('4a4a52')); t.linha([(cx + 4, 6), (cx + 9, 13)], cor('4a4a52'))
    t.ret(cx - 13, 3, cx + 13, 5, musgo); t.ret(cx - 15, 6, cx - 10, 7, musgo)
    for s in (-1, 1): t.ret(cx + 6*s - 3, 15, cx + 6*s + 3, 19, cor('2a1a0a')); t.ret(cx + 6*s - 2, 16, cx + 6*s + 2, 18, cor('ffb030'))   # olhos de fogo
    t.ret(cx - 7, 25, cx + 7, 27, cor('2a1a0a')); t.ret(cx - 5, 26, cx + 5, 26, cor('ff8a20'))
    t.contornar(); t.furar(); t.salvar('golem')

def linus():
    t = Tela(); esc, med, cla = cor('2a2008'), cor('7a5a14'), cor('e0b830')
    faixa(t, esc, med, cla, 'raio')
    for k in range(18):   # tabuleiro de xadrez na faixa de baixo
        x = BX0 - 2 + k*8.5; t.ret(int(x), BY1 + 2, int(x) + 3, BY1 + 3, cor('f8f0d0') if k % 2 else esc)
    for k in range(6):   # faíscas
        x = 48 + k*25; gravar(t, x, BY0 - 11 + (k % 2)*3, cor('fff04a'), ['..x', '.x.', 'xxx', '.x.', 'x..'])
    estandarte(t, 22, cor('3a2a60'), cor('fff04a'), lambda t, x, y: gravar(t, x - 2, y, cor('fff04a'), ['xxxxx', '.xxx.', '..x..', '.xxx.', 'xxxxx']))
    estandarte(t, L - 23, cor('3a2a60'), cor('fff04a'), lambda t, x, y: gravar(t, x - 2, y, cor('fff04a'), ['xxxxx', '.xxx.', '..x..', '.xxx.', 'xxxxx']))
    cx = L//2
    t.elipse(cx - 15, 2, cx + 15, 32, cor('3a2a60'))   # orbe
    t.poli([(cx - 8, 6), (cx + 8, 6), (cx + 1, 17), (cx + 8, 28), (cx - 8, 28), (cx - 1, 17)], cor('fff04a'))   # ampulheta de luz
    t.ret(cx - 10, 4, cx + 10, 6, cla); t.ret(cx - 10, 28, cx + 10, 30, cla)
    for s in (-1, 1): t.poli([(cx + 16*s, 8), (cx + 22*s, 4), (cx + 19*s, 13), (cx + 25*s, 11), (cx + 17*s, 22), (cx + 19*s, 15)], cor('fff04a'))
    t.contornar(); t.furar(); t.salvar('linus')

if __name__ == '__main__':
    for f in (lobo, skinwalker, raivoso, cacique, golem, linus): f()
    print('ok', SAIDA)
