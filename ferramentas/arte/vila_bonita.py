"""Vila mais bonita (pedido de dez/2026, inspirado num jogo 8-bit que o usuário mandou em fotos).

Desenha direto na resolução final (arte HD: 1,25 pixel da imagem por pixel do mundo) e sobrescreve:
  objetos/casaA.png casaB.png casaC.png 140x138  casas de reboco claro, vigas de madeira e telhado de telhas em escama
  objetos/estalagem.png 200x170                  sobrado comprido com a placa
  objetos/arvore.png, arvoreRoxa.png 80x110      copa de "bolotas" com luz em cima e contorno escuro
  objetos/praca.png 520x440                      calçamento de pedras bege
  mapas/floresChao.png  12 quadros de 40x40      tufos de flores por cima da grama (0-5 grama verde, 6-11 grama roxa)
  mapas/bordaGrama.png   8 quadros de 40x40      franja de grama por cima do chão de terra (cima, baixo, esq., dir.) x 2
Roda no fim do gerar_tudo.py (depois do minimalista.py).   Uso: python3 ferramentas/arte/vila_bonita.py
"""
import os
import random
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(AQUI, '..', '..', 'public', 'assets')

CONT = (34, 24, 30)
REBOCO, REBOCO_S, REBOCO_L = (240, 228, 200), (214, 198, 166), (250, 242, 222)
MAD, MAD_E, MAD_C = (134, 88, 52), (92, 58, 34), (170, 118, 72)
VIDRO, VIDRO_C, CORTINA, CORTINA_E = (206, 224, 236), (236, 244, 250), (52, 110, 206), (34, 76, 160)
OURO = (236, 196, 72)


def nova(w, h):
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def tom(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3])


def contornar(img, cor=CONT):
    """Contorno de 1 pixel em volta de tudo que não é transparente."""
    w, h = img.size; px = img.load(); marcar = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and px[xx, yy][3] > 100: marcar.append((x, y)); break
    for p in marcar: px[p] = cor + (255,)
    return img


def mascara(w, h, forma):
    m = Image.new('L', (w, h), 0); forma(ImageDraw.Draw(m)); return m


def telhas(w, h, cor, sem=1):
    """Telhado inteiro de telhas em escama (fileiras de arquinhos, uma fileira deslocada da outra)."""
    img, d = nova(w, h)
    esc, cl, linha = tom(cor, .72), tom(cor, 1.18), tom(cor, .55)
    d.rectangle([0, 0, w, h], fill=cor + (255,))
    rnd = random.Random(sem)
    for i, y in enumerate(range(0, h, 6)):
        off = 3 if i % 2 else 0
        for x in range(-6 + off, w, 6):
            d.line([(x + 1, y + 5), (x + 4, y + 5)], fill=esc); d.point([(x, y + 4), (x + 5, y + 4)], fill=esc)
            d.point([(x + 2, y + 1)], fill=cl)
            if rnd.random() < .12: d.point([(x + 3, y + 2)], fill=tom(cor, 1.3))
        d.line([(0, y + 6), (w, y + 6)], fill=linha) if False else None
    return img


def colar(base, pedaco, m, x=0, y=0):
    base.paste(pedaco, (x, y), m)


def janela(d, x, y, w=20, h=20):
    """Janela de madeira com vidro claro e cortinas azuis presas dos lados (como nas fotos)."""
    d.rectangle([x - 1, y - 1, x + w + 1, y + h + 1], fill=CONT)
    d.rectangle([x, y, x + w, y + h], fill=MAD)
    d.rectangle([x + 2, y + 2, x + w - 2, y + h - 2], fill=VIDRO)
    d.rectangle([x + 3, y + 3, x + w // 2 - 2, y + 5], fill=VIDRO_C)
    meio = x + w // 2
    d.polygon([(x + 2, y + 2), (meio - 1, y + 2), (x + 4, y + h - 5), (x + 2, y + h - 2)], fill=CORTINA)
    d.polygon([(x + w - 2, y + 2), (meio + 1, y + 2), (x + w - 4, y + h - 5), (x + w - 2, y + h - 2)], fill=CORTINA)
    d.line([(x + 3, y + 3), (x + 3, y + h - 3)], fill=CORTINA_E); d.line([(x + w - 3, y + 3), (x + w - 3, y + h - 3)], fill=CORTINA_E)
    d.rectangle([x - 3, y + h + 1, x + w + 3, y + h + 4], fill=MAD_E); d.line([(x - 3, y + h + 1), (x + w + 3, y + h + 1)], fill=MAD_C)


def janela_redonda(d, cx, cy, r=9):
    d.ellipse([cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], fill=CONT)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=MAD)
    d.ellipse([cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2], fill=CORTINA)
    d.ellipse([cx - r + 3, cy - r + 3, cx - 1, cy - 1], fill=(96, 156, 230))
    d.line([(cx, cy - r + 2), (cx, cy + r - 2)], fill=MAD, width=2); d.line([(cx - r + 2, cy), (cx + r - 2, cy)], fill=MAD, width=2)


def porta(d, cx, base, w=26, h=40, cor=MAD):
    """Porta de madeira em arco, com janelinha azul e maçaneta dourada."""
    x0, x1, y0 = cx - w // 2, cx + w // 2, base - h
    d.rectangle([x0 - 2, y0 + w // 2, x1 + 2, base], fill=CONT); d.ellipse([x0 - 2, y0 - 2, x1 + 2, y0 + w + 2], fill=CONT)
    d.rectangle([x0, y0 + w // 2, x1, base], fill=cor); d.ellipse([x0, y0, x1, y0 + w], fill=cor)
    for x in range(x0 + 5, x1 - 2, 5): d.line([(x, y0 + 4), (x, base)], fill=tom(cor, .78))
    d.rectangle([cx - 5, y0 + 9, cx + 5, y0 + 15], fill=CONT); d.rectangle([cx - 4, y0 + 10, cx + 4, y0 + 14], fill=CORTINA)
    d.point([(cx - 3, y0 + 10), (cx - 2, y0 + 10)], fill=(130, 180, 240))
    d.rectangle([x1 - 6, base - h // 2, x1 - 4, base - h // 2 + 2], fill=OURO)
    d.rectangle([x0 - 5, base - 2, x1 + 5, base], fill=(150, 146, 140))   # degrau


def parede(d, x0, y0, x1, y1):
    """Reboco claro com vigas de madeira nos cantos e um rodapé de pedra."""
    d.rectangle([x0, y0, x1, y1], fill=REBOCO)
    d.rectangle([x0, y0, x1, y0 + 3], fill=REBOCO_S)          # sombra do beiral
    d.rectangle([x1 - (x1 - x0) // 5, y0, x1, y1], fill=tom(REBOCO, .95))
    d.rectangle([x0, y1 - 5, x1, y1], fill=(196, 182, 158)); d.line([(x0, y1 - 5), (x1, y1 - 5)], fill=(170, 156, 134))
    for x in (x0, x1 - 4):
        d.rectangle([x, y0, x + 4, y1], fill=MAD); d.line([(x + 1, y0), (x + 1, y1)], fill=MAD_C); d.line([(x + 4, y0), (x + 4, y1)], fill=MAD_E)
    rnd = random.Random(x0 * 7 + y0)
    for _ in range((x1 - x0) // 9):   # manchinhas do reboco
        x, y = rnd.randrange(x0 + 6, x1 - 6), rnd.randrange(y0 + 6, y1 - 8)
        d.point([(x, y), (x + 1, y)], fill=REBOCO_S)


def chamine(d, x, y):
    d.rectangle([x, y, x + 16, y + 22], fill=REBOCO); d.rectangle([x + 12, y, x + 16, y + 22], fill=REBOCO_S)
    d.rectangle([x - 2, y - 3, x + 18, y + 2], fill=MAD_E); d.rectangle([x + 3, y - 2, x + 13, y], fill=CONT)
    d.rectangle([x + 4, y + 8, x + 10, y + 14], fill=MAD); d.rectangle([x + 5, y + 9, x + 9, y + 12], fill=MAD_E)


def telhado_comprido(img, cor, x0, x1, topo, eave, sem):
    """Telhado de quatro águas visto de frente (um trapézio), com a beirada escura embaixo."""
    w, h = img.size
    m = mascara(w, h, lambda d: d.polygon([(x0, eave), (x0 + 16, topo), (x1 - 16, topo), (x1, eave)], fill=255))
    colar(img, telhas(w, h, cor, sem), m)
    d = ImageDraw.Draw(img)
    d.line([(x0 + 16, topo), (x1 - 16, topo)], fill=tom(cor, 1.25))
    d.polygon([(x0, eave), (x0 + 16, topo), (x0 + 19, topo), (x0 + 4, eave)], fill=tom(cor, .8))   # quina da esquerda
    d.polygon([(x1, eave), (x1 - 16, topo), (x1 - 19, topo), (x1 - 4, eave)], fill=tom(cor, .62))  # quina da direita (sombra)
    d.rectangle([x0, eave - 3, x1, eave + 1], fill=tom(cor, .55))


def telhado_frontao(img, cor, cx, apice, esq, dir_, eave, grossura, sem):
    """Telhado de duas águas com a empena virada para a frente: um "^" grosso de telhas."""
    w, h = img.size
    m = mascara(w, h, lambda d: d.polygon([(cx, apice), (dir_, eave), (dir_ - grossura, eave + 4), (cx, apice + grossura + 4), (esq + grossura, eave + 4), (esq, eave)], fill=255))
    colar(img, telhas(w, h, cor, sem), m)
    d = ImageDraw.Draw(img)
    d.polygon([(cx, apice), (dir_, eave), (dir_ - 4, eave + 2), (cx, apice + 4)], fill=tom(cor, .62))   # água da direita mais escura
    d.line([(cx, apice + grossura + 4), (esq + grossura, eave + 4)], fill=tom(cor, .5), width=2)
    d.line([(cx, apice + grossura + 4), (dir_ - grossura, eave + 4)], fill=tom(cor, .5), width=2)


def casa_comprida(cor, porta_cor=MAD, w=140, h=138, andares=1, placa=False, sem=1):
    img, d = nova(w, h)
    topo_par = 66 if andares == 1 else 60
    parede(d, 10, topo_par, w - 11, h - 1)
    if andares == 2:
        d.rectangle([9, topo_par + 40, w - 10, topo_par + 44], fill=MAD); d.line([(9, topo_par + 40), (w - 10, topo_par + 40)], fill=MAD_C)
        for jx in (24, w // 2 - 10, w - 44):
            janela(d, jx, topo_par + 12, 20, 18)
    jy = h - 50 if andares == 1 else h - 46
    janela(d, 22, jy); janela(d, w - 44, jy)
    porta(d, w // 2, h - 1, cor=porta_cor)
    telhado_comprido(img, cor, 0, w - 1, 12, topo_par + 8, sem)
    d = ImageDraw.Draw(img)
    chamine(d, w - 46, 0)
    if placa:   # placa pendurada da estalagem: caneca e prato
        px = w // 2 + 22
        d.line([(px + 4, topo_par + 10), (px + 4, topo_par + 16)], fill=MAD_E, width=2); d.line([(px + 34, topo_par + 10), (px + 34, topo_par + 16)], fill=MAD_E, width=2)
        d.rectangle([px - 1, topo_par + 15, px + 39, topo_par + 33], fill=CONT); d.rectangle([px, topo_par + 16, px + 38, topo_par + 32], fill=MAD_C)
        d.line([(px, topo_par + 16), (px + 38, topo_par + 16)], fill=(206, 154, 96))
        d.ellipse([px + 8, topo_par + 19, px + 18, topo_par + 29], fill=OURO); d.rectangle([px + 22, topo_par + 20, px + 30, topo_par + 29], fill=(236, 236, 236))
    return contornar(img)


def casa_empena(cor, porta_cor=MAD, w=140, h=138, sem=2):
    """Casa com a empena (o triângulo) virada para a frente e a janela redonda lá em cima."""
    img, d = nova(w, h)
    cx = w // 2
    d.polygon([(cx, 26), (w - 20, 78), (w - 20, h - 1), (19, h - 1), (19, 78)], fill=REBOCO)   # empena e parede
    parede(d, 19, 78, w - 20, h - 1)
    d.polygon([(cx, 26), (w - 20, 78), (w - 20, 82), (cx, 30)], fill=REBOCO_S)
    janela_redonda(d, cx, 58)
    janela(d, 28, h - 48); janela(d, w - 48, h - 48)
    porta(d, cx, h - 1, cor=porta_cor)
    telhado_frontao(img, cor, cx, 4, 1, w - 2, 84, 15, sem)
    d = ImageDraw.Draw(img)
    chamine(d, 22, 30)
    return contornar(img)


def casa_l(cor, porta_cor=MAD, w=140, h=138, sem=3):
    """Casa em L (como a das fotos): um puxadinho de telhado baixo na esquerda e a empena alta no meio."""
    img, d = nova(w, h)
    cx = 78
    # puxadinho da esquerda
    parede(d, 4, 92, 40, h - 1)
    janela(d, 12, h - 34, 16, 16)
    m = mascara(w, h, lambda dd: dd.polygon([(0, 98), (8, 70), (44, 70), (44, 98)], fill=255))
    colar(img, telhas(w, h, cor, sem + 5), m); d = ImageDraw.Draw(img)
    d.rectangle([0, 95, 44, 98], fill=tom(cor, .55)); d.line([(8, 70), (44, 70)], fill=tom(cor, 1.25))
    # corpo principal com a empena
    d.polygon([(cx, 26), (w - 6, 76), (w - 6, h - 1), (40, h - 1), (40, 76)], fill=REBOCO)
    parede(d, 40, 76, w - 6, h - 1)
    d.polygon([(cx, 26), (w - 6, 76), (w - 6, 80), (cx, 30)], fill=REBOCO_S)
    janela_redonda(d, cx, 56)
    janela(d, w - 34, h - 50, 18, 20)
    porta(d, 70, h - 1, cor=porta_cor)
    telhado_frontao(img, cor, cx, 4, 26, w - 1, 82, 14, sem)
    d = ImageDraw.Draw(img)
    chamine(d, w - 40, 18)
    return contornar(img)


def arvore(roxa=False):
    """Árvore das fotos: copa feita de bolotas (sombra embaixo, luz em cima à esquerda), contorno azul-escuro, raízes."""
    W, H = 80, 110
    img, d = nova(W, H)
    linha = (40, 34, 66) if not roxa else (30, 16, 40)
    if not roxa: esc, med, cla, luz = (40, 104, 78), (66, 146, 96), (102, 182, 110), (150, 212, 128)
    else: esc, med, cla, luz = (66, 30, 96), (110, 56, 152), (150, 92, 192), (200, 150, 232)
    tr, tre, trc = ((136, 92, 54), (92, 60, 34), (170, 122, 76)) if not roxa else ((70, 48, 78), (44, 28, 52), (98, 72, 108))
    # tronco e raízes
    d.polygon([(34, 104), (46, 104), (45, 66), (35, 66)], fill=tr)
    d.polygon([(26, 106), (35, 98), (36, 104)], fill=tr); d.polygon([(54, 106), (45, 98), (44, 104)], fill=tr)
    d.polygon([(38, 106), (41, 100), (43, 106)], fill=tre)
    d.line([(42, 68), (42, 102)], fill=tre); d.line([(37, 70), (37, 98)], fill=trc)
    d.line([(44, 80), (50, 74)], fill=tr, width=3)   # galhinho
    # bolotas da copa: (x, y, raio), de trás para a frente
    bolotas = [(40, 50, 28), (15, 52, 13), (65, 52, 13), (20, 36, 16), (60, 36, 16), (40, 26, 19),
               (26, 62, 13), (54, 62, 13), (40, 64, 11), (27, 17, 12), (53, 17, 12), (40, 11, 10)]
    for x, y, r in bolotas:
        d.ellipse([x - r, y - r, x + r, y + r], fill=esc)
    for x, y, r in bolotas:
        d.ellipse([x - r + 1, y - r, x + r - 3, y + r - 4], fill=med)
    for x, y, r in bolotas:
        k = max(3, r // 2)
        d.ellipse([x - r + 3, y - r + 2, x - r + 3 + k * 2, y - r + 2 + k], fill=cla)
    for x, y, r in bolotas:   # contorno escuro entre as bolotas (a parte de baixo de cada uma)
        d.arc([x - r, y - r, x + r, y + r], 55, 125, fill=linha)
    rnd = random.Random(11 if not roxa else 12)
    px = img.load()
    for _ in range(70):   # folhinhas
        x, y = rnd.randrange(4, W - 4), rnd.randrange(3, 72)
        if px[x, y][3] and px[x, y][:3] in (med, cla):
            px[x, y] = (luz if px[x, y][:3] == cla else cla) + (255,)
            if rnd.random() < .5 and px[x + 1, y][3]: px[x + 1, y] = px[x, y]
    for _ in range(26):
        x, y = rnd.randrange(4, W - 4), rnd.randrange(30, 74)
        if px[x, y][3] and px[x, y][:3] == med: px[x, y] = esc + (255,)
    if roxa:   # espinhos saindo da copa
        for x, y, dx, dy in [(8, 46, -4, -2), (72, 46, 4, -2), (40, 2, 0, -3), (20, 16, -3, -3), (60, 16, 3, -3)]:
            d.line([(x, y), (x + dx, y + dy)], fill=linha, width=1)
    return contornar(img, linha)


def praca(w=520, h=440):
    """Calçamento de pedras bege, como o das fotos: pedras arredondadas com o rejunte marrom, numa elipse."""
    img, d = nova(w, h)
    rnd = random.Random(7)
    cx, cy, rx, ry = w / 2, h / 2, w / 2 - 3, h / 2 - 3
    rejunte = (172, 140, 96)
    d.ellipse([0, 0, w - 1, h - 1], fill=rejunte)
    for i, y in enumerate(range(2, h, 12)):
        off = (i % 2) * 8 + rnd.randrange(0, 3)
        x = off - 16
        while x < w:
            lw = rnd.randrange(12, 18)
            if ((x + lw / 2 - cx) / rx) ** 2 + ((y + 5 - cy) / ry) ** 2 < .94:
                c = rnd.choice([(226, 204, 154), (218, 196, 146), (232, 212, 164), (212, 188, 138)])
                d.rounded_rectangle([x + 1, y, x + lw - 1, y + 10], 4, fill=c)
                d.line([(x + 3, y + 10), (x + lw - 3, y + 10)], fill=(186, 158, 112))
                d.point([(x + 3, y + 2), (x + 4, y + 2)], fill=(240, 224, 184))
            x += lw
    d.ellipse([0, 0, w - 1, h - 1], outline=(150, 116, 76), width=3)
    return img


def flor(px, x, y, petala, miolo):
    """Florzinha de 4 pétalas (5x5): pétalas de 2 pixels, miolo de 1 e a sombra da pétala de baixo."""
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1), (0, -2), (-2, 0), (2, 0), (-1, -1), (1, -1)): px[x + dx, y + dy] = petala + (255,)
    px[x - 1, y + 1] = px[x + 1, y + 1] = tom(petala, .78) + (255,); px[x, y + 2] = tom(petala, .7) + (255,)
    px[x, y] = miolo + (255,)


def flores_chao():
    """Tufos de flores por cima da grama (fundo transparente). 0-5: grama verde. 6-11: grama roxa (mortas, roxas, pretas...)."""
    folha = Image.new('RGBA', (12 * 40, 40), (0, 0, 0, 0))
    verdes = [
        [((250, 228, 90), (232, 130, 50))] * 3,                                   # amarelas
        [((248, 248, 240), (240, 200, 70))] * 3,                                  # brancas
        [((232, 76, 70), (250, 220, 120))] * 3,                                   # vermelhas
        [((110, 170, 240), (250, 240, 200))] * 3,                                 # azuis
        [((250, 228, 90), (232, 130, 50)), ((240, 120, 130), (250, 230, 150)), ((248, 248, 240), (240, 200, 70))],   # misturadas
        [((250, 160, 200), (250, 230, 150)), ((250, 228, 90), (232, 130, 50))],  # rosas e amarelas
    ]
    roxas = [
        'mortas',
        [((180, 110, 230), (250, 220, 120))] * 3,                                 # roxas
        [((30, 22, 36), (200, 40, 60))] * 3,                                      # pretas de miolo vermelho
        [((150, 30, 70), (30, 20, 30))] * 3,                                      # vinho
        'mortas2',
        [((180, 110, 230), (250, 220, 120)), ((30, 22, 36), (200, 40, 60)), ((214, 190, 240), (120, 60, 160))],   # misturadas
    ]
    for i, tipo in enumerate(verdes + roxas):
        img = Image.new('RGBA', (40, 40), (0, 0, 0, 0)); px = img.load(); rnd = random.Random(100 + i)
        folha_c = (58, 132, 60) if i < 6 else (70, 40, 90)
        n = rnd.randrange(3, 6)
        pontos = []
        while len(pontos) < n:
            x, y = rnd.randrange(6, 34), rnd.randrange(6, 33)
            if all(abs(x - a) + abs(y - b) > 9 for a, b in pontos): pontos.append((x, y))
        for k, (x, y) in enumerate(pontos):
            if isinstance(tipo, str):   # flor murcha: caule torto, cabeça caída marrom/cinza
                caule = (120, 100, 70) if tipo == 'mortas' else (96, 88, 92)
                cab = rnd.choice([(176, 146, 100), (150, 140, 148), (192, 160, 112)])
                for yy in range(y - 2, y + 5): px[x, yy] = caule + (255,)
                px[x + 1, y - 3] = caule + (255,)
                for dx, dy in ((2, -3), (3, -2), (2, -2), (3, -1), (2, -1), (3, 0), (4, -1)): px[x + dx, y + dy] = cab + (255,)
                px[x + 3, y + 1] = px[x + 2, y + 1] = tom(cab, .7) + (255,)
                px[x - 1, y + 2] = px[x - 2, y + 1] = caule + (255,)
                continue
            petala, miolo = tipo[k % len(tipo)]
            px[x, y + 3] = folha_c + (255,); px[x - 1, y + 4] = px[x - 2, y + 3] = px[x + 1, y + 4] = px[x + 2, y + 3] = folha_c + (255,)
            flor(px, x, y, petala, miolo)
        folha.paste(img, (i * 40, 0))
    return folha


def borda_grama():
    """Franja de grama dentada que invade o chão de terra (como a beira da grama nas fotos).
    Quadro var*4 + lado: 0 = grama em cima, 1 = embaixo, 2 = na esquerda, 3 = na direita."""
    base, esc, cl = (92, 168, 76), (64, 132, 54), (118, 190, 96)
    folha = Image.new('RGBA', (8 * 40, 40), (0, 0, 0, 0))
    for var in range(2):
        rnd = random.Random(40 + var)
        alt = []
        x = 0
        while x < 40:   # dentes de largura 3-5, de 3 a 8 pixels
            lw = rnd.randrange(3, 6); top = rnd.randrange(4, 9)
            for k in range(lw):
                meio = (lw - 1) / 2
                alt.append(max(2, int(top - abs(k - meio) * 1.6)))
            x += lw
        alt = alt[:40]
        q = Image.new('RGBA', (40, 40), (0, 0, 0, 0)); px = q.load()
        for x, a in enumerate(alt):
            for y in range(a): px[x, y] = base + (255,)
            px[x, a] = esc + (255,)
            if a + 1 < 40: px[x, a + 1] = (0, 0, 0, 46)   # sombrinha da grama no chão
            if a > 4 and rnd.random() < .3: px[x, a - 2] = cl + (255,)
        for lado, rot in enumerate((None, Image.Transpose.FLIP_TOP_BOTTOM, Image.Transpose.TRANSPOSE, Image.Transpose.TRANSVERSE)):
            folha.paste(q if rot is None else q.transpose(rot), ((var * 4 + lado) * 40, 0))
    return folha


if __name__ == '__main__':
    o = os.path.join(A, 'objetos')
    casa_comprida((206, 66, 46), sem=1).save(f'{o}/casaA.png')                                    # telhado vermelho
    casa_empena((58, 108, 186), porta_cor=(84, 104, 140), sem=2).save(f'{o}/casaB.png')          # azul
    casa_l((74, 146, 72), porta_cor=(150, 80, 54), sem=3).save(f'{o}/casaC.png')                 # verde (a do Robson)
    casa_comprida((146, 62, 126), w=200, h=170, andares=2, placa=True, sem=4).save(f'{o}/estalagem.png')
    arvore().save(f'{o}/arvore.png'); arvore(True).save(f'{o}/arvoreRoxa.png')
    praca().save(f'{o}/praca.png')
    m = os.path.join(A, 'mapas')
    flores_chao().save(f'{m}/floresChao.png'); borda_grama().save(f'{m}/bordaGrama.png')
    print('ok: vila bonita')
