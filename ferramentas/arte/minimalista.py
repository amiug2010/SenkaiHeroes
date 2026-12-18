"""Chão e muros mais limpos (pedido de dez/2026: a grama e o piso do laboratório estavam poluídos demais).

Roda no fim do gerar_tudo.py e reescreve, já na resolução final (blocos de 40x40 = 32 no mundo):
  mapas/chao.png   colunas 2 e 3 (grama clara e escura), 8 e 9 (grama roxa) e 11 (piso do laboratório)
  objetos/muroLab.png    80x50: pedaço de muro visto de frente (muros horizontais), emenda sem costura com o vizinho
  objetos/muroLabV.png   40x50: topo do muro vertical (emenda sem costura em cima e embaixo)
  objetos/muroLabPe.png  40x50: ponta de baixo do muro vertical (topo + a frente do muro)
Uso: python3 minimalista.py
"""
import os
import random
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(AQUI, '..', '..', 'public', 'assets')
B = 40   # bloco na imagem (32 no mundo, arte em 1,25x)


def grama(base, fio, fio_claro, n, semente, flores=0, cor_flor=(250, 236, 140)):
    """Grama calma, mas viva: manchinhas suaves de 2x2 num tom vizinho, tufos em "V" e, às vezes, florzinhas.
    (o ruído de pixel em pixel de antes cansava a vista; liso demais ficava seco)"""
    img = Image.new('RGBA', (B, B), base + (255,)); px = img.load(); rnd = random.Random(semente)
    perto = tuple(max(0, min(255, c + d)) for c, d in zip(base, (-8, -10, -7)))
    claro = tuple(min(255, c + 8) for c in base)
    for _ in range(26):   # manchinhas (emendam com o bloco do lado: usam o bloco inteiro)
        x, y = rnd.randrange(0, B - 1), rnd.randrange(0, B - 1); cor = perto if rnd.random() < .65 else claro
        for dx in (0, 1):
            for dy in (0, 1): px[x + dx, y + dy] = cor + (255,)
    for _ in range(n):   # tufos
        x, y = rnd.randrange(2, B - 4), rnd.randrange(4, B - 1)
        for xx, yy in ((x, y), (x, y - 1), (x - 1, y - 2), (x + 2, y), (x + 2, y - 1), (x + 3, y - 2), (x + 1, y), (x + 1, y - 1), (x + 1, y - 2), (x + 1, y - 3)):
            px[xx, yy] = fio + (255,)
        px[x + 1, y - 3] = px[x - 1, y - 2] = fio_claro + (255,)
    for _ in range(flores):
        x, y = rnd.randrange(4, B - 4), rnd.randrange(4, B - 4)
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)): px[x + dx, y + dy] = cor_flor + (255,)
        px[x, y] = (236, 150, 70, 255)
    return img


def piso_lab(var):
    """Placas de concreto lisas, com a emenda bem discreta só na borda de baixo e da direita (vira uma grade suave)."""
    base, emenda, luz = (156, 162, 164), (138, 144, 146), (166, 172, 174)
    img = Image.new('RGBA', (B, B), base + (255,)); d = ImageDraw.Draw(img)
    d.line([(0, B - 1), (B - 1, B - 1)], fill=emenda + (255,)); d.line([(B - 1, 0), (B - 1, B - 1)], fill=emenda + (255,))
    d.line([(0, 0), (B - 2, 0)], fill=luz + (255,)); d.line([(0, 0), (0, B - 2)], fill=luz + (255,))
    if var == 1:   # um parafuso no canto, de vez em quando
        d.point([(5, 5), (B - 6, B - 6)], fill=emenda + (255,))
    return img


def chao():
    caminho = os.path.join(A, 'mapas', 'chao.png')
    folha = Image.open(caminho).convert('RGBA')
    tipos = {
        2: ((92, 168, 76), (70, 140, 58), (118, 190, 96), (5, 6, 6)),     # grama
        3: ((88, 164, 73), (67, 136, 56), (114, 186, 93), (5, 5, 6)),     # grama escura (bem perto da clara: sem manchas quadradas)
        8: ((112, 66, 150), (88, 46, 122), (138, 92, 176), (5, 6, 6)),    # grama roxa
        9: ((108, 63, 145), (85, 44, 118), (134, 88, 170), (5, 5, 6)),    # grama roxa escura
    }
    for t, (base, fio, claro, ns) in tipos.items():
        for var in range(3):
            flor = (2 if t in (2, 8) else 1) if var == 2 else 0   # a variação 2 é rara no mapa: uma florzinha de vez em quando
            folha.paste(grama(base, fio, claro, ns[var], t*31 + var*7, flor, (250, 236, 140) if t in (2, 3) else (220, 200, 255)), (t*B, var*B))
    for var in range(3):
        folha.paste(piso_lab(var), (11*B, var*B))
    folha.save(caminho)


# cores do concreto dos muros
TOPO, TOPO_L, FRENTE, FRENTE_S, SOMBRA, LINHA = (176, 182, 178), (192, 198, 194), (132, 138, 134), (118, 124, 120), (92, 98, 95), (58, 62, 60)


def muro_frente():
    """80x50: topo reto (faixa clara) e frente lisa; sem contorno nos lados, para emendar com o vizinho."""
    img = Image.new('RGBA', (80, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.rectangle([0, 8, 79, 49], fill=FRENTE + (255,))
    d.rectangle([0, 8, 79, 19], fill=TOPO + (255,)); d.line([(0, 9), (79, 9)], fill=TOPO_L + (255,))
    d.line([(0, 8), (79, 8)], fill=LINHA + (255,)); d.line([(0, 20), (79, 20)], fill=SOMBRA + (255,))
    d.rectangle([0, 44, 79, 49], fill=SOMBRA + (255,))
    d.line([(39, 21), (39, 43)], fill=FRENTE_S + (255,))   # emenda das placas
    return img


def muro_vertical(pe):
    """40x50: o topo do muro visto de cima (faixa clara com as bordas escuras); pe=True: ponta de baixo, com a frente."""
    img = Image.new('RGBA', (40, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    fim = 49 if not pe else 22
    d.rectangle([4, 0, 35, fim], fill=TOPO + (255,)); d.line([(6, 0), (6, fim)], fill=TOPO_L + (255,))
    d.line([(4, 0), (4, fim)], fill=LINHA + (255,)); d.line([(35, 0), (35, fim)], fill=LINHA + (255,))
    if pe:
        d.line([(4, 22), (35, 22)], fill=SOMBRA + (255,))
        d.rectangle([4, 23, 35, 49], fill=FRENTE + (255,)); d.rectangle([4, 44, 35, 49], fill=SOMBRA + (255,))
        d.line([(4, 23), (4, 49)], fill=LINHA + (255,)); d.line([(35, 23), (35, 49)], fill=LINHA + (255,))
    return img


if __name__ == '__main__':
    chao()
    o = os.path.join(A, 'objetos')
    muro_frente().save(f'{o}/muroLab.png')
    muro_vertical(False).save(f'{o}/muroLabV.png')
    muro_vertical(True).save(f'{o}/muroLabPe.png')
    print('ok: chão e muros')
