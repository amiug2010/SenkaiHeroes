"""Gera a pixel art da nova Vila de Robson e do festival.

Saída: public/assets/objetos/
  casaA.png casaB.png casaC.png 112x110 (telhados vermelho, azul e verde) | estalagem.png 160x136
  barraca_armas, barraca_armaduras, barraca_mascate, barraca_quitanda: 72x64 (toldos coloridos)
  lampiao.png 14x50 | canteiro.png 48x18 | cerca.png 34x22 | caixote.png 22x20 | praca.png 416x352 (calçamento)
  bandeirolas.png 160x30 | mesaBebidas.png 72x44 | alvoTiro.png 50x64 | marteloForca.png 40x120 | placaFestival.png 70x60

Uso: python3 ferramentas/arte/vila.py   (na pasta do projeto)
"""
import math
import random
from ambiente import nova, contornar, tom

MADEIRA, MADEIRA_ESC, MADEIRA_CL = (122, 82, 44), (82, 54, 30), (160, 112, 64)


def casa(telha, porta=(120, 80, 44), parede=(214, 190, 150), w=112, h=110, andares=1, placa=None):
    img, d = nova(w, h)
    topo = 50 if andares == 1 else 46
    parede_s, tabua = tom(parede, .86), tom(parede, .92)
    d.rectangle([10, topo, w - 11, h - 3], fill=parede)
    for y in range(topo + 4, h - 4, 6):
        d.line([(10, y), (w - 11, y)], fill=tabua)
    d.rectangle([w - 34, topo, w - 11, h - 3], fill=parede_s)
    for x in (10, w - 11):
        d.rectangle([x - 1, topo, x + 2, h - 3], fill=MADEIRA_ESC)
    if andares == 2:   # viga entre os andares
        d.rectangle([9, topo + 30, w - 10, topo + 33], fill=MADEIRA_ESC)
    # porta no meio (é por ela que os moradores entram à noite)
    pw, ph = 22, 34
    px0 = w // 2 - pw // 2
    d.rectangle([px0, h - 3 - ph, px0 + pw, h - 3], fill=MADEIRA_ESC); d.rectangle([px0 + 2, h - 1 - ph, px0 + pw - 2, h - 3], fill=porta)
    d.line([(w // 2, h - 1 - ph), (w // 2, h - 3)], fill=tom(porta, .7)); d.point([(px0 + pw - 5, h - 18), (px0 + pw - 4, h - 18)], fill=(232, 197, 71))
    d.rectangle([px0 - 3, h - 3, px0 + pw + 3, h - 1], fill=(130, 130, 140))   # degrau
    # janelas com floreira
    jy = h - 46 if andares == 1 else h - 40
    for wx in (18, w - 30):
        d.rectangle([wx, jy, wx + 14, jy + 14], fill=MADEIRA_ESC); d.rectangle([wx + 2, jy + 2, wx + 12, jy + 12], fill=(159, 211, 230))
        d.line([(wx + 7, jy + 2), (wx + 7, jy + 12)], fill=MADEIRA_ESC); d.line([(wx + 2, jy + 7), (wx + 12, jy + 7)], fill=MADEIRA_ESC)
        d.rectangle([wx - 1, jy + 14, wx + 15, jy + 16], fill=MADEIRA_ESC)
        for fx in range(wx, wx + 15, 3):
            d.point([(fx, jy + 17)], fill=random.choice([(255, 143, 171), (255, 220, 90), (180, 140, 255)])); d.point([(fx + 1, jy + 17)], fill=(79, 163, 106))
    if andares == 2:
        for wx in (22, w // 2 - 7, w - 34):
            d.rectangle([wx, topo + 8, wx + 12, topo + 22], fill=MADEIRA_ESC); d.rectangle([wx + 2, topo + 10, wx + 10, topo + 20], fill=(159, 211, 230))
    # chaminé
    d.rectangle([w - 38, 6, w - 28, 30], fill=(130, 110, 100)); d.rectangle([w - 40, 4, w - 26, 8], fill=(100, 84, 76))
    # telhado
    telha_s, telha_l = tom(telha, .74), tom(telha, 1.2)
    d.polygon([(0, topo + 8), (16, 12), (w - 16, 12), (w, topo + 8)], fill=telha)
    for i, y in enumerate(range(18, topo + 8, 7)):
        esq = 16 - (y - 12) * 16 / (topo - 4); dir_ = w - 16 + (y - 12) * 16 / (topo - 4)
        d.line([(esq, y), (dir_, y)], fill=telha_s)
        for x in range(int(esq) + (i % 2) * 4, int(dir_), 8):
            d.line([(x, y - 6), (x, y)], fill=telha_s)
    d.line([(16, 13), (w - 16, 13)], fill=telha_l)
    d.rectangle([0, topo + 6, w, topo + 10], fill=tom(telha, .6))
    if placa:   # placa pendurada (estalagem)
        d.line([(w // 2 + 16, topo + 12), (w // 2 + 16, topo + 16)], fill=MADEIRA_ESC); d.line([(w // 2 + 40, topo + 12), (w // 2 + 40, topo + 16)], fill=MADEIRA_ESC)
        d.rectangle([w // 2 + 12, topo + 16, w // 2 + 44, topo + 28], fill=MADEIRA_CL); d.rectangle([w // 2 + 12, topo + 16, w // 2 + 44, topo + 17], fill=(200, 150, 90))
        d.ellipse([w // 2 + 22, topo + 19, w // 2 + 28, topo + 26], fill=(232, 197, 71)); d.rectangle([w // 2 + 30, topo + 19, w // 2 + 34, topo + 26], fill=(230, 230, 230))   # caneca e prato
    return contornar(img)


def barraca(toldo, toldo2, mercadoria):
    img, d = nova(72, 64)
    # postes
    for x in (6, 63):
        d.rectangle([x, 14, x + 3, 62], fill=MADEIRA_ESC)
    # balcão
    d.rectangle([2, 40, 69, 62], fill=MADEIRA); d.rectangle([2, 40, 69, 44], fill=MADEIRA_CL)
    for x in range(8, 66, 10):
        d.line([(x, 46), (x, 61)], fill=MADEIRA_ESC)
    # mercadoria em cima do balcão
    for i, cor in enumerate(mercadoria):
        x = 10 + i * 13
        d.rectangle([x, 33, x + 9, 40], fill=cor); d.rectangle([x, 33, x + 9, 34], fill=tom(cor, 1.3))
    # toldo listrado com babado
    for i in range(8):
        cor = toldo if i % 2 == 0 else toldo2
        d.polygon([(i * 9, 4), (i * 9 + 9, 4), (i * 9 + 9, 18), (i * 9, 18)], fill=cor)
    d.rectangle([0, 2, 71, 5], fill=tom(toldo, .7))
    for i in range(8):
        cor = toldo if i % 2 == 0 else toldo2
        d.pieslice([i * 9, 12, i * 9 + 9, 24], 0, 180, fill=cor)
    return contornar(img)


def lampiao():
    img, d = nova(14, 50)
    d.rectangle([6, 14, 8, 48], fill=(50, 50, 60)); d.rectangle([4, 46, 10, 49], fill=(40, 40, 48))
    d.rectangle([2, 4, 12, 15], fill=(40, 40, 48)); d.rectangle([4, 6, 10, 13], fill=(255, 214, 120))
    d.point([(6, 8), (7, 8)], fill=(255, 250, 220)); d.polygon([(1, 4), (7, 0), (13, 4)], fill=(40, 40, 48))
    return contornar(img)


def canteiro():
    img, d = nova(48, 18)
    d.rectangle([1, 8, 46, 17], fill=MADEIRA); d.rectangle([3, 8, 44, 10], fill=(92, 64, 40))
    for x in range(4, 44, 4):
        h = random.randint(1, 5)
        d.line([(x, 8), (x, 8 - h)], fill=(70, 140, 70))
        d.ellipse([x - 2, 4 - h, x + 2, 8 - h], fill=random.choice([(255, 120, 150), (255, 220, 90), (190, 140, 255), (255, 255, 255)]))
    return contornar(img)


def cerca():
    img, d = nova(34, 22)
    for x in (2, 15, 28):
        d.rectangle([x, 2, x + 3, 21], fill=MADEIRA_CL); d.polygon([(x, 2), (x + 1.5, 0), (x + 3, 2)], fill=MADEIRA_CL)
    d.rectangle([0, 6, 33, 8], fill=MADEIRA); d.rectangle([0, 14, 33, 16], fill=MADEIRA)
    return contornar(img)


def caixote():
    img, d = nova(22, 20)
    d.rectangle([1, 2, 20, 19], fill=MADEIRA); d.rectangle([1, 2, 20, 4], fill=MADEIRA_CL)
    d.line([(1, 2), (20, 19)], fill=MADEIRA_ESC); d.line([(20, 2), (1, 19)], fill=MADEIRA_ESC)
    d.rectangle([1, 2, 20, 19], outline=MADEIRA_ESC)
    return contornar(img)


def praca(w=416, h=352):
    """Calçamento de pedras em elipse, com borda, para o centro da vila."""
    img, d = nova(w, h)
    random.seed(7)
    cx, cy, rx, ry = w / 2, h / 2, w / 2 - 2, h / 2 - 2
    d.ellipse([0, 0, w - 1, h - 1], fill=(150, 146, 136))
    for y in range(4, h, 10):
        off = (y // 10) % 2 * 8
        for x in range(off, w, 16):
            if ((x + 7 - cx) / rx) ** 2 + ((y + 4 - cy) / ry) ** 2 > .92:
                continue
            c = random.choice([(176, 170, 158), (166, 160, 150), (186, 180, 168), (158, 152, 142)])
            d.rounded_rectangle([x + 1, y, x + 14, y + 8], 3, fill=c)
            d.line([(x + 2, y + 8), (x + 13, y + 8)], fill=(130, 126, 118))
    d.ellipse([0, 0, w - 1, h - 1], outline=(110, 104, 96), width=4)
    return img


def bandeirolas():
    img, d = nova(160, 30)
    pts = [(x, 4 + 10 * math.sin(math.pi * x / 160)) for x in range(0, 161, 4)]
    d.line(pts, fill=(80, 60, 40), width=1)
    cores = [(230, 70, 70), (250, 200, 60), (80, 170, 230), (110, 200, 100), (200, 110, 230)]
    for i, x in enumerate(range(8, 156, 12)):
        y = 4 + 10 * math.sin(math.pi * x / 160)
        d.polygon([(x - 4, y), (x + 4, y), (x, y + 10)], fill=cores[i % len(cores)])
    return img


def mesaBebidas():
    img, d = nova(72, 44)
    d.rectangle([2, 14, 69, 22], fill=MADEIRA_CL); d.rectangle([2, 20, 69, 22], fill=MADEIRA)
    for x in (6, 62):
        d.rectangle([x, 22, x + 4, 43], fill=MADEIRA_ESC)
    for x in range(8, 64, 11):   # canecas
        d.rectangle([x, 4, x + 7, 14], fill=(200, 160, 90)); d.rectangle([x, 4, x + 7, 6], fill=(250, 245, 230))
        d.rectangle([x + 7, 7, x + 9, 11], outline=(150, 110, 60))
    d.ellipse([28, 24, 44, 40], fill=(150, 100, 50)); d.ellipse([30, 26, 42, 38], fill=(120, 80, 40))   # barril embaixo
    return contornar(img)


def alvoTiro():
    img, d = nova(50, 64)
    d.rectangle([22, 40, 27, 63], fill=MADEIRA_ESC); d.polygon([(12, 63), (25, 50), (38, 63)], fill=MADEIRA)
    for r, cor in ((22, (240, 240, 240)), (17, (220, 50, 50)), (12, (240, 240, 240)), (7, (220, 50, 50)), (3, (250, 210, 60))):
        d.ellipse([25 - r, 22 - r, 25 + r, 22 + r], fill=cor)
    return contornar(img)


def marteloForca():
    """Martelo de força (brinquedo de parque): torre com escala colorida e o sino no alto."""
    img, d = nova(40, 120)
    d.rectangle([16, 10, 23, 108], fill=(240, 236, 224))
    faixas = [(80, 200, 90), (150, 220, 80), (240, 220, 60), (250, 160, 50), (240, 70, 60)]
    for i, c in enumerate(faixas):
        y0 = 100 - (i + 1) * 18
        d.rectangle([17, y0, 22, y0 + 17], fill=c)
    d.ellipse([12, 0, 27, 13], fill=(232, 197, 71)); d.ellipse([15, 3, 22, 9], fill=(255, 240, 150))   # sino
    d.rectangle([4, 106, 35, 116], fill=(150, 60, 60)); d.rectangle([10, 102, 29, 107], fill=(90, 90, 100))   # base e alvo
    d.rectangle([16, 84, 23, 90], fill=(60, 60, 70))   # o "puck"
    return contornar(img)


def placaFestival():
    img, d = nova(70, 60)
    for x in (10, 56):
        d.rectangle([x, 26, x + 4, 59], fill=MADEIRA_ESC)
    d.rectangle([2, 4, 67, 30], fill=MADEIRA_CL); d.rectangle([2, 4, 67, 6], fill=(200, 150, 90))
    for i, c in enumerate([(230, 70, 70), (250, 200, 60), (80, 170, 230), (110, 200, 100)]):
        d.ellipse([10 + i * 14, 12, 18 + i * 14, 20], fill=c)
    return contornar(img)


def setaJogador():
    """Seta em forma de chevron (como um ^) que aponta para o outro jogador na tela dividida.
    Branca com contorno preto: o jogo pinta de azul (vivo), vermelho (crítico) ou preto (túmulo)."""
    img, d = nova(30, 22)
    d.polygon([(15, 1), (22, 7), (28, 13), (29, 19), (27, 20), (22, 15), (17, 10), (15, 8), (13, 10), (8, 15), (3, 20), (1, 19), (2, 13), (8, 7)], fill=(255, 255, 255))
    return contornar(img)


if __name__ == '__main__':
    random.seed(3)
    o = 'public/assets/objetos'
    casa((176, 72, 54)).save(f'{o}/casaA.png')
    casa((60, 104, 170), porta=(70, 100, 140), parede=(226, 214, 186)).save(f'{o}/casaB.png')
    casa((80, 140, 70), porta=(140, 70, 50), parede=(206, 176, 140)).save(f'{o}/casaC.png')
    casa((140, 60, 120), w=160, h=136, andares=2, placa=True, parede=(220, 196, 156)).save(f'{o}/estalagem.png')
    barraca((200, 50, 50), (240, 230, 220), [(170, 176, 190), (140, 146, 160), (190, 196, 210), (160, 110, 60)]).save(f'{o}/barraca_armas.png')
    barraca((70, 90, 150), (220, 220, 230), [(150, 156, 168), (150, 96, 52), (120, 126, 138), (150, 96, 52)]).save(f'{o}/barraca_armaduras.png')
    barraca((140, 60, 150), (240, 200, 80), [(150, 96, 52), (240, 236, 224), (150, 110, 255), (80, 110, 70)]).save(f'{o}/barraca_mascate.png')
    barraca((70, 150, 70), (245, 235, 200), [(204, 140, 70), (180, 40, 60), (226, 170, 96), (240, 200, 60)]).save(f'{o}/barraca_quitanda.png')
    lampiao().save(f'{o}/lampiao.png'); canteiro().save(f'{o}/canteiro.png'); cerca().save(f'{o}/cerca.png'); caixote().save(f'{o}/caixote.png')
    praca().save(f'{o}/praca.png'); bandeirolas().save(f'{o}/bandeirolas.png')
    mesaBebidas().save(f'{o}/mesaBebidas.png'); alvoTiro().save(f'{o}/alvoTiro.png'); marteloForca().save(f'{o}/marteloForca.png')
    placaFestival().save(f'{o}/placaFestival.png')
    setaJogador().save(f'{o}/setaJogador.png')
