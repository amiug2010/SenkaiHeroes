"""Gera a pixel art do ambiente e dos monstros do Senkai Heroes.

Saída (na pasta indicada):
  chao.png        8 colunas (tipo de solo) x 3 linhas (variações), blocos de 32x32.
                  Colunas: 0 água, 1 areia, 2 grama, 3 grama escura, 4 montanha, 5 túnel, 6 escombros, 7 terra.
  arvore.png 64x88 | pedra.png 36x28 | casa.png 112x110 | poco.png 56x52 | lenha.png 38x20 | chama.png 22x28
  espantalho.png 52x70 | pico.png 100x88 | barreira.png 32x40 (pedras que fecham a arena do chefe)
  lobo.png e loboAlfa.png 48x34 | golem.png 56x58
  loboGigante.png  folha de 9 quadros de 72x88 (todos olhando para a direita):
                   0-1 parado, 2-5 andando, 6 preparando, 7 pulo, 8 garra
"""
import math
import random
from PIL import Image, ImageDraw

CONT = (26, 20, 32, 255)


def rgba(c, a=255):
    return tuple(c[:3]) + (a,)


def tom(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c[:3]) + (255,)


def contornar(img, cor=CONT):
    px = img.load(); w, h = img.size; alvo = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] > 0 and px[nx, ny] != cor:
                        alvo.append((x, y)); break
    for p in alvo:
        px[p] = cor
    return img


def nova(w, h):
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


# ------------------------------------------------------------------ SOLO
def solo():
    T = 32
    folha = Image.new('RGBA', (T * 8, T * 3))
    pal = {
        0: [(43, 134, 181), (40, 128, 174), (47, 140, 188)],
        1: [(232, 211, 154), (226, 204, 146), (238, 218, 162)],
        2: [(90, 166, 74), (84, 158, 69), (96, 172, 78)],
        3: [(75, 148, 64), (70, 140, 60), (80, 154, 68)],
        4: [(125, 107, 87), (117, 100, 79), (131, 113, 92)],
        5: [(43, 36, 32), (39, 33, 29), (47, 40, 35)],
        6: [(43, 36, 32), (39, 33, 29), (47, 40, 35)],
        7: [(180, 138, 90), (172, 130, 84), (188, 146, 96)],
    }
    for tipo in range(8):
        for var in range(3):
            rnd = random.Random(tipo * 31 + var * 7)
            img = Image.new('RGBA', (T, T)); px = img.load(); d = ImageDraw.Draw(img)
            for y in range(T):
                for x in range(T):
                    px[x, y] = rgba(rnd.choice(pal[tipo]))
            if tipo == 0:  # ondinhas
                for k in range(3):
                    x, y = rnd.randrange(2, 22), rnd.randrange(3, 29)
                    d.line([(x, y), (x + 5, y)], fill=(120, 196, 228, 255)); d.point([(x + 6, y + 1)], fill=(30, 104, 150, 255))
            elif tipo == 1:
                for _ in range(20):
                    px[rnd.randrange(T), rnd.randrange(T)] = rgba(rnd.choice([(205, 179, 115), (246, 230, 184)]))
                if var == 2:  # conchinha
                    x, y = rnd.randrange(4, 26), rnd.randrange(4, 26)
                    d.ellipse([x, y, x + 3, y + 2], fill=(250, 228, 220, 255)); d.point([(x + 1, y + 1)], fill=(220, 170, 160, 255))
            elif tipo in (2, 3):
                esc, cla = tom(pal[tipo][0], .72), tom(pal[tipo][0], 1.3)
                for _ in range(16):
                    x, y = rnd.randrange(1, T - 2), rnd.randrange(3, T)
                    px[x, y] = px[x, y - 1] = esc; px[x + 1, y] = esc; px[x + 1, y - 2] = cla
                if var == 2 and tipo == 2:
                    for _ in range(3):
                        x, y = rnd.randrange(2, 29), rnd.randrange(2, 29); c = rgba(rnd.choice([(255, 224, 102), (255, 143, 171), (255, 255, 255)]))
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): px[x + dx, y + dy] = c
                        px[x, y] = (255, 210, 80, 255)
            elif tipo == 4:  # rocha da montanha com rachaduras
                for _ in range(5):
                    x, y = rnd.randrange(2, 28), rnd.randrange(2, 28)
                    d.line([(x, y), (x + rnd.randint(-4, 4), y + rnd.randint(2, 5))], fill=(88, 74, 60, 255))
                for _ in range(10):
                    px[rnd.randrange(T), rnd.randrange(T)] = rgba(rnd.choice([(156, 140, 118), (96, 81, 66)]))
            elif tipo in (5, 6):
                for _ in range(14):
                    px[rnd.randrange(T), rnd.randrange(T)] = rgba(rnd.choice([(62, 52, 44), (30, 25, 22)]))
                if tipo == 6:  # cascalho
                    for _ in range(6):
                        x, y = rnd.randrange(2, 27), rnd.randrange(2, 27)
                        d.ellipse([x, y, x + 4, y + 3], fill=(96, 98, 108, 255)); d.point([(x + 1, y + 1)], fill=(150, 152, 160, 255))
            elif tipo == 7:
                for _ in range(16):
                    x, y = rnd.randrange(T - 1), rnd.randrange(T - 1)
                    px[x, y] = rgba(rnd.choice([(150, 112, 70), (205, 170, 120)]))
            folha.paste(img, (tipo * T, var * T))
    return folha


# ------------------------------------------------------------------ OBJETOS
def arvore():
    img, d = nova(64, 88)
    tr, trs, trl = (107, 68, 35), (74, 46, 23), (140, 92, 52)
    d.polygon([(27, 86), (37, 86), (36, 56), (28, 56)], fill=tr)
    d.polygon([(24, 86), (28, 82), (28, 86)], fill=trs); d.polygon([(40, 86), (36, 82), (36, 86)], fill=trs)  # raízes
    d.line([(33, 58), (33, 84)], fill=trs); d.line([(30, 62), (30, 80)], fill=trl)
    esc, med, cla, brilho = (23, 72, 44), (46, 125, 79), (79, 163, 106), (134, 204, 140)
    for (x, y, r, c) in [(32, 40, 26, esc), (18, 44, 13, esc), (46, 44, 13, esc), (25, 32, 19, med), (41, 34, 18, med), (32, 22, 14, med),
                         (22, 26, 9, cla), (36, 18, 7, cla), (44, 30, 6, cla)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    rnd = random.Random(5)
    for _ in range(40):  # textura de folhas
        x, y = rnd.randrange(8, 56), rnd.randrange(6, 62)
        if img.getpixel((x, y))[3]:
            img.putpixel((x, y), rgba(rnd.choice([esc, med, cla, brilho])))
    for x, y in [(20, 22), (21, 22), (34, 15), (24, 30)]:
        img.putpixel((x, y), rgba(brilho))
    return contornar(img)


def pedra():
    img, d = nova(36, 28)
    d.polygon([(3, 26), (5, 11), (14, 3), (27, 5), (33, 16), (31, 26)], fill=(93, 99, 112))
    d.polygon([(7, 12), (14, 5), (25, 7), (21, 14), (10, 15)], fill=(150, 156, 168))
    d.polygon([(22, 15), (30, 16), (30, 25), (21, 25)], fill=(70, 75, 88))
    d.line([(12, 18), (17, 22)], fill=(70, 75, 88)); d.point([(12, 8), (13, 8)], fill=(200, 204, 214))
    d.ellipse([4, 21, 9, 25], fill=(79, 163, 106))  # musgo
    return contornar(img)


def casa():
    img, d = nova(112, 110)
    parede, parede_s, tabua = (205, 179, 140), (176, 150, 112), (186, 160, 122)
    d.rectangle([10, 50, 101, 107], fill=parede)
    for y in range(54, 106, 6):
        d.line([(10, y), (101, y)], fill=tabua)
    d.rectangle([78, 50, 101, 107], fill=parede_s)
    for x in (10, 101):
        d.rectangle([x - 1, 50, x + 2, 107], fill=(120, 84, 52))  # vigas de canto
    d.rectangle([44, 72, 66, 107], fill=(90, 58, 30)); d.rectangle([46, 74, 64, 107], fill=(120, 80, 44))
    d.line([(55, 74), (55, 107)], fill=(90, 58, 30)); d.point([(61, 90), (62, 90)], fill=(232, 197, 71))
    for wx in (18, 80):
        d.rectangle([wx, 64, wx + 17, 80], fill=(120, 84, 52)); d.rectangle([wx + 2, 66, wx + 15, 78], fill=(159, 211, 230))
        d.line([(wx + 8, 66), (wx + 8, 78)], fill=(120, 84, 52)); d.line([(wx + 2, 72), (wx + 15, 72)], fill=(120, 84, 52))
        d.point([(wx + 4, 68), (wx + 5, 68), (wx + 4, 69)], fill=(230, 245, 250))
        d.rectangle([wx - 1, 80, wx + 18, 82], fill=(120, 84, 52))
        for fx in range(wx + 1, wx + 17, 4):
            d.point([(fx, 83)], fill=(255, 143, 171)); d.point([(fx + 1, 83)], fill=(79, 163, 106))
    d.rectangle([74, 6, 84, 30], fill=(130, 110, 100)); d.rectangle([72, 4, 86, 8], fill=(100, 84, 76))  # chaminé
    telha, telha_s, telha_l = (176, 72, 54), (130, 50, 38), (212, 104, 80)
    d.polygon([(0, 58), (16, 12), (96, 12), (112, 58)], fill=telha)
    for i, y in enumerate(range(18, 58, 7)):
        esq = 16 - (y - 12) * 16 / 46; dir_ = 96 + (y - 12) * 16 / 46
        d.line([(esq, y), (dir_, y)], fill=telha_s)
        for x in range(int(esq) + (i % 2) * 4, int(dir_), 8):
            d.line([(x, y - 6), (x, y)], fill=telha_s)
    d.line([(16, 13), (96, 13)], fill=telha_l)
    d.rectangle([0, 56, 112, 60], fill=(110, 40, 30))
    return contornar(img)


def poco():
    img, d = nova(56, 52)
    d.ellipse([2, 22, 54, 50], fill=(110, 116, 130)); d.ellipse([4, 20, 52, 44], fill=(140, 146, 160))
    for a in range(0, 360, 30):  # pedras do anel
        x, y = 28 + 22 * math.cos(math.radians(a)), 32 + 10 * math.sin(math.radians(a))
        d.line([(x, y - 2), (x, y + 2)], fill=(96, 100, 114))
    d.ellipse([12, 25, 44, 38], fill=(30, 104, 150)); d.ellipse([16, 27, 34, 33], fill=(60, 150, 200))
    d.rectangle([5, 4, 9, 34], fill=(107, 68, 35)); d.rectangle([47, 4, 51, 34], fill=(107, 68, 35))
    d.polygon([(0, 8), (28, 0), (56, 8), (52, 11), (28, 4), (4, 11)], fill=(150, 60, 44))
    d.line([(9, 14), (47, 14)], fill=(90, 58, 30)); d.line([(28, 14), (28, 22)], fill=(200, 190, 170))
    d.rectangle([25, 22, 31, 27], fill=(120, 84, 52)); d.line([(25, 23), (31, 23)], fill=(90, 58, 30))  # balde
    return contornar(img)


def lenha():
    img, d = nova(38, 20)
    for x0, y0 in ((2, 10), (22, 10)):
        d.ellipse([x0, y0, x0 + 13, y0 + 8], fill=(120, 124, 136))
    d.polygon([(3, 14), (6, 8), (35, 12), (33, 17)], fill=(107, 68, 35))
    d.polygon([(4, 6), (8, 12), (35, 5), (31, 1)], fill=(130, 84, 44))
    d.line([(8, 11), (30, 14)], fill=(74, 46, 23)); d.ellipse([31, 1, 36, 6], fill=(200, 160, 100))
    return contornar(img)


def chama():
    img, d = nova(22, 28)
    d.polygon([(2, 20), (5, 9), (8, 13), (11, 0), (15, 11), (18, 6), (20, 20)], fill=(232, 80, 30))
    d.ellipse([2, 13, 20, 27], fill=(232, 80, 30))
    d.polygon([(6, 22), (9, 12), (11, 16), (14, 10), (16, 22)], fill=(255, 150, 40))
    d.ellipse([6, 16, 16, 26], fill=(255, 150, 40))
    d.ellipse([8, 19, 14, 25], fill=(255, 230, 120))
    return img


def espantalho():
    img, d = nova(52, 70)
    d.rectangle([24, 22, 28, 69], fill=(107, 68, 35)); d.rectangle([3, 30, 49, 34], fill=(107, 68, 35))
    d.polygon([(12, 28), (40, 28), (37, 54), (15, 54)], fill=(166, 69, 58))
    d.rectangle([18, 38, 24, 44], fill=(123, 143, 58)); d.rectangle([30, 46, 35, 50], fill=(90, 120, 170))  # remendos
    d.line([(18, 38), (24, 44)], fill=(90, 100, 40))
    for x in (4, 48):
        d.polygon([(x, 30), (x - 3 if x < 20 else x + 3, 38), (x + 4 if x < 20 else x - 4, 36)], fill=(232, 197, 71))
    d.ellipse([16, 8, 36, 28], fill=(222, 190, 100)); d.line([(18, 16), (34, 16)], fill=(190, 150, 70))
    d.ellipse([10, 6, 42, 13], fill=(107, 68, 35)); d.rectangle([18, 0, 34, 9], fill=(107, 68, 35))
    d.rectangle([18, 6, 34, 8], fill=(168, 66, 58))
    d.rectangle([21, 17, 23, 19], fill=CONT); d.rectangle([29, 17, 31, 19], fill=CONT)
    d.line([(22, 23), (30, 23)], fill=CONT); [d.point([(x, 24)], fill=CONT) for x in (23, 25, 27, 29)]
    return contornar(img)


def pico():
    img, d = nova(100, 88)
    d.polygon([(0, 87), (50, 2), (100, 87)], fill=(84, 69, 56))
    d.polygon([(0, 87), (50, 2), (56, 87)], fill=(134, 114, 92))
    d.polygon([(18, 56), (50, 2), (38, 60)], fill=(168, 147, 122))
    d.polygon([(50, 2), (62, 30), (56, 34)], fill=(110, 92, 74))
    rnd = random.Random(9)
    for _ in range(14):
        x, y = rnd.randrange(20, 80), rnd.randrange(30, 84)
        if img.getpixel((x, y))[3]:
            d.line([(x, y), (x + rnd.randint(-3, 3), y + 3)], fill=(70, 58, 46))
    d.polygon([(44, 12), (50, 2), (56, 12), (52, 10), (49, 14)], fill=(236, 236, 240))  # neve no topo
    return contornar(img)


def barreira():
    img, d = nova(32, 40)
    d.polygon([(4, 39), (9, 8), (14, 2), (19, 12), (24, 6), (28, 39)], fill=(96, 92, 110))
    d.polygon([(9, 10), (14, 2), (15, 30), (8, 36)], fill=(140, 136, 156))
    d.line([(19, 14), (21, 30)], fill=(70, 66, 84))
    d.line([(14, 6), (13, 22)], fill=(150, 110, 230)); d.point([(13, 23)], fill=(190, 160, 255))  # veio de Senkai
    return contornar(img)


# ------------------------------------------------------------------ MONSTROS
def slime():
    img, d = nova(36, 30)
    d.ellipse([3, 6, 33, 29], fill=(110, 70, 200)); d.ellipse([4, 5, 32, 25], fill=(138, 92, 240))
    d.ellipse([8, 7, 16, 12], fill=(201, 179, 255)); d.point([(9, 8)], fill=(255, 255, 255))
    for ex in (12, 22):
        d.ellipse([ex - 3, 13, ex + 3, 19], fill=(255, 255, 255)); d.rectangle([ex, 15, ex + 1, 18], fill=CONT)
    d.line([(15, 21), (19, 21)], fill=(80, 40, 140))
    return contornar(img)


def lobo(alfa=False):
    """Lobo comum (pelagem cinza clara, olhos âmbar) ou lobo alfa (pelagem escura, olhos vermelhos)."""
    img, d = nova(48, 34)
    if alfa: pelo, pelo_s, pelo_l, olho = (74, 78, 92), (52, 55, 66), (109, 115, 133), (255, 80, 80)
    else:    pelo, pelo_s, pelo_l, olho = (176, 180, 188), (138, 142, 152), (218, 221, 226), (240, 176, 48)
    for x0 in (10, 14, 28, 32):  # patas
        d.rectangle([x0, 24, x0 + 3, 32], fill=pelo_s if x0 in (14, 32) else pelo)
    d.ellipse([6, 12, 38, 28], fill=pelo); d.ellipse([10, 13, 34, 19], fill=pelo_l)
    d.polygon([(8, 18), (0, 10), (3, 18), (8, 22)], fill=pelo)  # cauda
    d.ellipse([28, 6, 44, 20], fill=pelo)
    d.polygon([(40, 11), (47, 14), (46, 17), (39, 17)], fill=pelo_l)  # focinho
    d.point([(47, 14)], fill=CONT)
    d.polygon([(30, 8), (32, 0), (35, 7)], fill=pelo); d.polygon([(36, 7), (39, 0), (40, 9)], fill=pelo_s)
    d.rectangle([38, 10, 39, 11], fill=olho); d.line([(41, 17), (45, 17)], fill=(240, 240, 240))
    if alfa:  # juba eriçada nas costas
        for x0 in (16, 21, 26): d.polygon([(x0, 14), (x0 + 2, 8), (x0 + 4, 14)], fill=pelo_s)
    else:     # peito claro
        d.ellipse([30, 16, 38, 24], fill=pelo_l)
    return contornar(img)


def loboAlfa():
    return lobo(alfa=True)


def golem():
    img, d = nova(56, 58)
    pedra, pedra_s, pedra_l, musgo = (110, 116, 128), (80, 85, 96), (148, 154, 166), (91, 154, 74)
    d.rectangle([14, 46, 24, 57], fill=pedra_s); d.rectangle([32, 46, 42, 57], fill=pedra_s)
    d.rounded_rectangle([8, 16, 48, 50], radius=8, fill=pedra)
    d.rounded_rectangle([12, 18, 30, 30], radius=4, fill=pedra_l)
    d.line([(20, 34), (26, 44)], fill=pedra_s); d.line([(36, 22), (40, 30)], fill=pedra_s)
    for x0 in (0, 46):
        d.ellipse([x0, 22, x0 + 10, 34], fill=pedra); d.rounded_rectangle([x0 + 1, 32, x0 + 9, 46], radius=3, fill=pedra_s)
    d.ellipse([18, 13, 40, 22], fill=musgo); d.ellipse([40, 22, 46, 28], fill=musgo); d.point([(22, 15), (30, 14)], fill=(140, 200, 110))
    d.rounded_rectangle([18, 28, 25, 32], radius=1, fill=(127, 231, 255)); d.rounded_rectangle([31, 28, 38, 32], radius=1, fill=(127, 231, 255))
    d.point([(19, 29), (32, 29)], fill=(230, 255, 255))
    return contornar(img)


def lobisomem(pose, furia=False):
    """Lobo Gigante humanoide (anda em duas patas), olhando para a direita, quadro 72x88.
    furia=True: modo descontrolado, pelagem avermelhada, olhos acesos, sobrancelha franzida e dentes sempre à mostra."""
    img, d = nova(72, 88)
    pelo, pelo_s, pelo_l, juba = (46, 49, 64), (30, 32, 43), (80, 86, 106), (64, 70, 92)
    if furia: pelo, pelo_s, pelo_l, juba = (104, 38, 42), (66, 20, 26), (152, 70, 66), (132, 46, 44)
    garra = (235, 230, 220)
    bob = {'parado1': 1}.get(pose, 0)
    # (perna trás dx, perna frente dx, braço frente: ângulo, agachado, no ar)
    cfg = {
        'parado0': (0, 0, 'baixo', 0, 0), 'parado1': (0, 0, 'baixo', 0, 0),
        'andando0': (-5, 5, 'tras', 0, 0), 'andando1': (0, 0, 'baixo', 2, 0), 'andando2': (5, -5, 'frente', 0, 0), 'andando3': (0, 0, 'baixo', 2, 0),
        'preparando': (-3, 4, 'tras', 9, 0), 'pulo': (-6, 2, 'cima', 0, 1), 'garra': (-6, 6, 'estocada', 3, 0),
    }[pose]
    pt, pf, bf, agach, ar = cfg
    y0 = bob + agach  # o corpo desce quando agacha
    # cauda
    d.polygon([(16, 50 + y0), (2, 42 + y0), (6, 56 + y0), (18, 58 + y0)], fill=pelo_s)
    # pernas digitígradas (joelho para trás)
    def perna(dx, cor, encolhe=0):
        qx, qy = 30 + dx, 58 + y0
        jx, jy = qx - 4, qy + 12 - encolhe
        px_, py_ = jx + 6, 84 - encolhe * 2
        d.polygon([(qx - 5, qy), (qx + 5, qy), (jx + 3, jy), (jx - 3, jy)], fill=cor)
        d.polygon([(jx - 3, jy), (jx + 3, jy), (px_ + 2, py_ - 2), (px_ - 2, py_)], fill=cor)
        d.polygon([(px_ - 3, py_ - 3), (px_ + 8, py_ - 2), (px_ + 8, py_ + 1), (px_ - 3, py_ + 1)], fill=cor)
        d.point([(px_ + 9, py_), (px_ + 9, py_ - 2)], fill=garra)
    perna(pt, pelo_s, 8 if ar else 0); perna(pf, pelo, 8 if ar else 0)
    # braço de trás
    d.polygon([(28, 30 + y0), (34, 30 + y0), (30, 52 + y0), (24, 50 + y0)], fill=pelo_s)
    # tronco curvado
    d.ellipse([18, 26 + y0, 50, 64 + y0], fill=pelo)
    d.ellipse([30, 34 + y0, 48, 60 + y0], fill=pelo_l)  # peito/barriga
    d.ellipse([14, 20 + y0, 44, 44 + y0], fill=juba)    # juba nos ombros
    rnd = random.Random(1)
    for _ in range(10):
        x, y = rnd.randrange(16, 42), rnd.randrange(22 + y0, 42 + y0)
        d.line([(x, y), (x - 2, y + 3)], fill=pelo_s)
    # cabeça de lobo
    hx, hy = 44, 14 + y0
    d.ellipse([hx - 10, hy - 2, hx + 10, hy + 18], fill=pelo)
    d.polygon([(hx + 4, hy + 4), (hx + 22, hy + 9), (hx + 22, hy + 14), (hx + 4, hy + 16)], fill=pelo_l)  # focinho
    d.point([(hx + 22, hy + 9), (hx + 23, hy + 10)], fill=CONT)
    d.polygon([(hx - 8, hy + 2), (hx - 6, hy - 12), (hx - 1, hy)], fill=pelo); d.polygon([(hx - 1, hy), (hx + 3, hy - 11), (hx + 6, hy + 3)], fill=pelo_s)
    d.point([(hx - 5, hy - 6), (hx - 5, hy - 5)], fill=(150, 90, 100))
    boca = furia or pose in ('preparando', 'garra', 'pulo')
    if boca:
        d.polygon([(hx + 8, hy + 14), (hx + 21, hy + 14), (hx + 18, hy + 18), (hx + 8, hy + 17)], fill=(120, 30, 40))
        for x in (hx + 10, hx + 14, hx + 18):
            d.polygon([(x, hy + 14), (x + 2, hy + 14), (x + 1, hy + 16)], fill=garra)
    else:
        d.line([(hx + 8, hy + 15), (hx + 20, hy + 14)], fill=pelo_s)
        d.point([(hx + 12, hy + 16)], fill=garra)
    if furia:
        d.rectangle([hx + 1, hy + 5, hx + 5, hy + 8], fill=(255, 214, 60)); d.rectangle([hx + 2, hy + 6, hx + 4, hy + 7], fill=(255, 250, 200))
        d.line([(hx - 1, hy + 2), (hx + 7, hy + 5)], fill=CONT, width=2)                  # sobrancelha franzida
        d.line([(hx + 6, hy + 10), (hx + 9, hy + 9)], fill=pelo_s)                           # focinho enrugado
        for x in (18, 24, 30):                                                               # pelos eriçados nas costas
            d.polygon([(x, 24 + y0), (x - 3, 14 + y0), (x + 3, 22 + y0)], fill=juba)
    else:
        d.rectangle([hx + 2, hy + 6, hx + 4, hy + 7], fill=(255, 59, 59)); d.point([(hx + 4, hy + 6)], fill=(255, 200, 200))
    # braço da frente
    ombro = (36, 32 + y0)
    alvo = {'baixo': (40, 58 + y0), 'tras': (26, 56 + y0), 'frente': (50, 54 + y0), 'cima': (50, 6 + y0), 'estocada': (68, 38 + y0)}[bf]
    ax, ay = alvo
    d.line([ombro, (ax, ay)], fill=CONT, width=9)
    d.line([ombro, (ax, ay)], fill=juba, width=6)
    d.ellipse([ax - 5, ay - 4, ax + 5, ay + 5], fill=CONT); d.ellipse([ax - 4, ay - 3, ax + 4, ay + 4], fill=pelo_l)
    for k in (-3, 0, 3):  # garras
        if bf == 'estocada':
            d.line([(ax + 4, ay + k), (ax + 9, ay + k)], fill=garra)
        else:
            d.line([(ax + k, ay + 4), (ax + k + 1, ay + 9)], fill=garra)
    return contornar(img)


def lobisomem_folha(furia=False):
    poses = ['parado0', 'parado1', 'andando0', 'andando1', 'andando2', 'andando3', 'preparando', 'pulo', 'garra']
    folha = Image.new('RGBA', (72 * len(poses), 88))
    for i, p in enumerate(poses):
        q = lobisomem(p, furia); folha.paste(q, (i * 72, 0), q)
    return folha


def macaco_quadro(arremessando=False):
    """Macaco sentado no alto da árvore (28x28). No quadro de arremesso, o braço sobe com a banana."""
    img, d = nova(28, 28)
    pelo, pelo_s, cara = (122, 80, 44), (88, 56, 30), (226, 186, 138)
    d.arc([16, 12, 27, 26], 200, 80, fill=pelo_s, width=2)                 # cauda enrolada
    d.ellipse([7, 13, 21, 26], fill=pelo); d.ellipse([10, 17, 18, 25], fill=cara)   # corpo e barriga
    d.ellipse([7, 2, 21, 15], fill=pelo)                                     # cabeça
    d.ellipse([4, 6, 9, 11], fill=pelo); d.ellipse([19, 6, 24, 11], fill=pelo)       # orelhas
    d.ellipse([5, 7, 8, 10], fill=cara); d.ellipse([20, 7, 23, 10], fill=cara)
    d.ellipse([9, 6, 19, 14], fill=cara)                                     # rosto
    d.rectangle([11, 8, 12, 9], fill=(30, 20, 14)); d.rectangle([16, 8, 17, 9], fill=(30, 20, 14))  # olhos
    d.line([(12, 12), (16, 12)], fill=(150, 90, 60))                         # sorriso travesso
    d.ellipse([8, 23, 12, 27], fill=pelo_s); d.ellipse([16, 23, 20, 27], fill=pelo_s)  # pés
    if arremessando:
        d.line([(19, 17), (24, 9)], fill=pelo, width=3)                      # braço para cima
        d.arc([20, 1, 27, 9], 150, 330, fill=(250, 214, 60), width=2)        # banana na mão
    else:
        d.line([(9, 17), (7, 22)], fill=pelo, width=3); d.line([(19, 17), (21, 22)], fill=pelo, width=3)
    return contornar(img)


def macaco_folha():
    folha = Image.new('RGBA', (56, 28), (0, 0, 0, 0))
    for i, a in enumerate((False, True)):
        q = macaco_quadro(a); folha.paste(q, (i * 28, 0), q)
    return folha


def banana():
    img, d = nova(14, 10)
    d.arc([1, -6, 13, 8], 20, 160, fill=(250, 214, 60), width=3)
    d.point([(2, 2), (12, 2)], fill=(90, 60, 20))
    d.arc([2, -5, 12, 7], 60, 120, fill=(255, 240, 150), width=1)
    return contornar(img)


def cobra_quadro(fase=0):
    """Cobra rastejando para a direita (44x22). fase 0/1 alterna a ondulação; fase 2 = bote (esticada, boca aberta)."""
    img, d = nova(44, 22)
    corpo, sombra, barriga, mancha = (92, 150, 62), (62, 108, 42), (196, 206, 120), (52, 84, 34)
    if fase == 2:
        pts = [(2 + i * 2.4, 15 - i * .5) for i in range(12)]
    else:
        pts = [(2 + i * 2.6, 14 + math.sin(i * .9 + fase * math.pi) * 3) for i in range(12)]
    for i, (x, y) in enumerate(pts):                     # corpo em gomos, afinando na cauda
        r = 1.5 + min(i, 8) * .3
        d.ellipse([x - r, y - r, x + r, y + r], fill=corpo)
    for i, (x, y) in enumerate(pts[2:10:2]):
        d.point([(round(x), round(y) - 1)], fill=mancha)
    hx, hy = pts[-1][0] + 4, pts[-1][1] - 1
    d.ellipse([hx - 5, hy - 4, hx + 5, hy + 4], fill=corpo)                       # cabeça
    d.line([(hx - 4, hy + 3), (hx + 4, hy + 3)], fill=barriga)
    d.rectangle([hx + 1, hy - 2, hx + 2, hy - 1], fill=(255, 220, 60)); d.point([(hx + 2, hy - 2)], fill=(30, 20, 10))
    if fase == 2:
        d.polygon([(hx + 4, hy), (hx + 10, hy - 3), (hx + 10, hy + 4)], fill=(150, 40, 50))   # boca aberta
        d.point([(hx + 6, hy - 1), (hx + 6, hy + 2)], fill=(250, 250, 250))
    else:
        d.line([(hx + 5, hy + 1), (hx + 8, hy + 1)], fill=(220, 50, 60)); d.point([(hx + 9, hy), (hx + 9, hy + 2)], fill=(220, 50, 60))  # língua
    return contornar(img)


def cobra_folha():
    folha = Image.new('RGBA', (44 * 3, 22), (0, 0, 0, 0))
    for i in range(3):
        q = cobra_quadro(i); folha.paste(q, (i * 44, 0), q)
    return folha


def gerar(pasta='.'):
    solo().save(f'{pasta}/chao.png')
    for nome, f in [('arvore', arvore), ('pedra', pedra), ('casa', casa), ('poco', poco), ('lenha', lenha), ('chama', chama),
                    ('espantalho', espantalho), ('pico', pico), ('barreira', barreira),
                    ('lobo', lobo), ('loboAlfa', loboAlfa), ('golem', golem)]:
        f().save(f'{pasta}/{nome}.png')
    lobisomem_folha().save(f'{pasta}/loboGigante.png')
    lobisomem_folha(furia=True).save(f'{pasta}/loboGiganteFuria.png')
    cobra_folha().save(f'{pasta}/cobra.png')
    macaco_folha().save(f'{pasta}/macaco.png')
    banana().save(f'{pasta}/banana.png')


if __name__ == '__main__':
    gerar()
