"""Gera a pixel art do arco do Reino dos Cogumelos (temporada 1, parte final).

Saída: public/assets/objetos/ (cenário) e public/assets/itens/ (ícones)
  casaCogumelo{V,A,Z,R}.png 128x140 | arvoreCogumelo{V,A}.png 48x72 | posteCogumelo.png 20x64
  barracaCogumelo{1..4}.png 76x70 | banco.png 60x30 | fonteCogumelo.png 80x60
  carroca.png 128x84 | carrocaCogumelo.png 128x84 | carrocaQuebrada.png 128x84
  portaoMuseu.png 192x184 | muroMuseu.png 64x150 | pedestal.png 44x56 | coluna.png 36x130
  vilaQueimada (fogo): chamaGrande.png 40x56
  itens: cogumeloV, cogumeloA, oculosVovo, regadorDourado, flautaCogumelo, espadaLendaria, superballReal, machadoGuerra

Uso: python3 ferramentas/arte/cogumelo.py   (na pasta do projeto)
"""
import math
from PIL import Image
from ambiente import contornar, tom
from vila import nova, barraca

O, I = 'public/assets/objetos', 'public/assets/itens'
BRANCO = (250, 248, 240)


def chapeu(d, cx, cy, rx, ry, cor, pintas=True):
    """Chapéu de cogumelo: cúpula (meia elipse) com a borda de baixo mais escura e pintas."""
    d.ellipse([cx - rx, cy - ry * .22, cx + rx, cy + ry * .28], fill=tom(cor, .68))      # aba (parte de baixo)
    d.chord([cx - rx, cy - ry, cx + rx, cy + ry * .9], 180, 360, fill=cor + (255,))      # cúpula
    d.ellipse([cx - rx, cy - ry * .2, cx + rx, cy + ry * .12], fill=cor + (255,))
    d.arc([cx - rx + 6, cy - ry + 4, cx + rx - 10, cy], 200, 280, fill=tom(cor, 1.35), width=2)
    if pintas:
        for fx, fy, fr in ((-.45, -.5, .16), (.1, -.75, .14), (.5, -.4, .15), (-.1, -.22, .1), (.78, -.12, .08), (-.78, -.15, .08)):
            r = max(2, rx * fr)
            d.ellipse([cx + fx * rx - r, cy + fy * ry - r * .8, cx + fx * rx + r, cy + fy * ry + r * .8], fill=BRANCO + (255,))


def casaCogumelo(cor):
    img, d = nova(128, 140)
    caule, cs = (238, 228, 206), (210, 196, 170)
    d.rounded_rectangle([30, 62, 98, 138], 14, fill=caule + (255,))
    d.rectangle([80, 64, 98, 138], fill=cs + (255,))
    # porta redonda e janelas
    d.ellipse([52, 96, 76, 122], fill=(82, 54, 30, 255)); d.rectangle([52, 108, 76, 138], fill=(82, 54, 30, 255))
    d.ellipse([55, 99, 73, 120], fill=(140, 92, 52, 255)); d.rectangle([55, 110, 73, 138], fill=(140, 92, 52, 255))
    d.point([(69, 120), (70, 120)], fill=(232, 197, 71, 255))
    for wx in (36, 82):
        d.ellipse([wx, 76, wx + 12, 88], fill=(82, 54, 30, 255)); d.ellipse([wx + 2, 78, wx + 10, 86], fill=(159, 211, 230, 255))
    d.rectangle([48, 136, 80, 139], fill=(140, 140, 150, 255))
    chapeu(d, 64, 56, 62, 52, cor)
    return contornar(img)


def arvoreCogumelo(cor):
    img, d = nova(48, 72)
    d.rounded_rectangle([18, 30, 30, 70], 4, fill=(236, 226, 204, 255)); d.rectangle([26, 32, 30, 70], fill=(206, 192, 166, 255))
    d.ellipse([14, 66, 34, 71], fill=(120, 150, 70, 255))
    chapeu(d, 24, 26, 23, 24, cor)
    return contornar(img)


def posteCogumelo():
    img, d = nova(20, 64)
    d.rectangle([8, 18, 11, 62], fill=(236, 226, 204, 255)); d.rectangle([10, 18, 11, 62], fill=(206, 192, 166, 255))
    d.rectangle([5, 60, 14, 63], fill=(140, 140, 150, 255))
    d.ellipse([1, 2, 18, 20], fill=(255, 226, 120, 255)); d.ellipse([4, 4, 15, 14], fill=(255, 246, 190, 255))
    d.rectangle([1, 14, 18, 20], fill=(0, 0, 0, 0)); d.ellipse([1, 10, 18, 18], fill=(230, 180, 70, 255))
    return contornar(img)


def barracaCogumelo(cor, cor2, merc):
    """Barraca com teto de cogumelo."""
    base = barraca(cor, cor2, merc).resize((72, 64))
    img, d = nova(76, 70)
    img.paste(base, (2, 6), base)
    d.rectangle([2, 0, 74, 24], fill=(0, 0, 0, 0))
    chapeu(d, 38, 22, 37, 22, cor)
    return contornar(img)


def banco():
    """Banco comprido da praça (100x30): cabem os três trigêmeos sentados lado a lado."""
    img, d = nova(100, 30)
    madeira, esc, claro = (150, 100, 56, 255), (100, 64, 34, 255), (178, 124, 72, 255)
    d.rectangle([4, 7, 96, 10], fill=madeira); d.rectangle([4, 11, 96, 14], fill=madeira); d.line([(4, 10), (96, 10)], fill=esc)   # encosto (2 ripas)
    d.line([(4, 7), (96, 7)], fill=claro); d.rectangle([4, 14, 96, 15], fill=esc)
    d.rectangle([2, 17, 98, 20], fill=madeira); d.rectangle([2, 21, 98, 22], fill=madeira); d.line([(2, 20), (98, 20)], fill=esc)  # assento (2 ripas)
    d.line([(2, 17), (98, 17)], fill=claro); d.rectangle([2, 23, 98, 24], fill=esc)
    for x in (6, 47, 90):
        d.rectangle([x, 24, x + 4, 29], fill=esc); d.rectangle([x, 4, x + 3, 17], fill=esc); d.point([(x + 1, 5)], fill=claro)
    for x in (20, 34, 62, 76):   # veios da madeira
        d.line([(x, 12), (x + 4, 12)], fill=esc); d.line([(x + 2, 19), (x + 6, 19)], fill=esc)
    return contornar(img)


def fonteCogumelo():
    img, d = nova(80, 60)
    d.ellipse([2, 24, 78, 58], fill=(150, 150, 160, 255)); d.ellipse([8, 28, 72, 54], fill=(80, 150, 200, 255))
    d.ellipse([14, 32, 66, 50], fill=(110, 180, 230, 255))
    d.rectangle([36, 14, 44, 40], fill=(236, 226, 204, 255))
    chapeu(d, 40, 16, 16, 14, (214, 52, 52))
    return contornar(img)


def carroca(lona=(232, 224, 200), tipo='normal'):
    img, d = nova(128, 84)
    madeira, esc, cl = (130, 86, 46, 255), (88, 56, 30, 255), (168, 118, 68, 255)
    quebrada = tipo == 'quebrada'
    # caixa da carroça
    d.rectangle([14, 40, 112, 62], fill=madeira); d.rectangle([14, 58, 112, 62], fill=esc)
    for x in range(20, 110, 14):
        d.line([(x, 41), (x, 57)], fill=esc)
    # cobertura (lona ou chapéu de cogumelo)
    if tipo == 'reino':
        chapeu(d, 63, 40, 52, 34, (214, 52, 52))
    elif not quebrada:
        d.chord([16, 6, 110, 70], 180, 360, fill=lona + (255,))
        for x in (36, 63, 90):
            d.line([(x, 8), (x, 40)], fill=tom(lona, .8))
        d.rectangle([52, 22, 74, 40], fill=(40, 30, 26, 255))   # "janela" (abertura da lona)
    else:  # lona rasgada e tábuas soltas
        d.polygon([(18, 40), (30, 14), (44, 30), (58, 10), (70, 34), (86, 18), (104, 40)], fill=tom(lona, .75))
        d.line([(30, 64), (54, 74)], fill=esc, width=3); d.line([(80, 70), (104, 62)], fill=esc, width=3)
    # rodas
    for wx in (28, 98):
        if quebrada and wx == 98:
            d.arc([wx - 13, 52, wx + 13, 78], 200, 360, fill=esc, width=4); continue
        d.ellipse([wx - 13, 52, wx + 13, 78], fill=esc); d.ellipse([wx - 9, 56, wx + 9, 74], fill=cl)
        d.ellipse([wx - 3, 62, wx + 3, 68], fill=esc)
        for a in range(0, 360, 60):
            r = math.radians(a); d.line([(wx, 65), (wx + math.cos(r) * 9, 65 + math.sin(r) * 9)], fill=esc)
    # lança (onde vai o cavalo / quem puxa)
    d.rectangle([112, 52, 126, 55], fill=esc)
    return contornar(img)


def portaoMuseu():
    img, d = nova(192, 184)
    pedra, ps, pl = (176, 168, 156, 255), (130, 122, 112, 255), (206, 198, 186, 255)
    for x0 in (0, 152):   # torres
        d.rectangle([x0, 20, x0 + 40, 183], fill=pedra); d.rectangle([x0 + 30, 20, x0 + 40, 183], fill=ps)
        for y in range(28, 180, 14):
            d.line([(x0, y), (x0 + 40, y)], fill=ps)
        for x in range(x0, x0 + 40, 10):
            d.rectangle([x, 8, x + 6, 20], fill=pedra)
    d.rectangle([40, 40, 152, 60], fill=pedra); d.rectangle([40, 56, 152, 60], fill=ps)    # arco de cima
    d.rectangle([60, 44, 132, 56], fill=(120, 40, 50, 255))                                 # placa
    for x in range(66, 128, 8):
        d.rectangle([x, 48, x + 4, 52], fill=(232, 197, 71, 255))
    # grade de ferro (portão alto)
    d.rectangle([40, 60, 152, 183], fill=(30, 26, 34, 120))
    for x in range(44, 150, 10):
        d.rectangle([x, 60, x + 3, 183], fill=(60, 60, 70, 255)); d.polygon([(x - 1, 64), (x + 1, 58), (x + 4, 64)], fill=(232, 197, 71, 255))
    for y in (90, 140):
        d.rectangle([40, y, 152, y + 3], fill=(60, 60, 70, 255))
    return contornar(img)


def muroMuseu():
    img, d = nova(64, 150)
    pedra, ps = (176, 168, 156, 255), (130, 122, 112, 255)
    d.rectangle([0, 18, 63, 149], fill=pedra)
    for y in range(26, 148, 14):
        d.line([(0, y), (63, y)], fill=ps)
        off = 0 if (y // 14) % 2 else 16
        for x in range(off, 64, 32):
            d.line([(x, y - 14), (x, y)], fill=ps)
    for x in range(0, 64, 16):
        d.rectangle([x, 6, x + 10, 18], fill=pedra)
    return contornar(img)


def pedestal(conteudo=None):
    img, d = nova(44, 56)
    d.rectangle([6, 30, 37, 55], fill=(210, 204, 196, 255)); d.rectangle([30, 30, 37, 55], fill=(170, 164, 156, 255))
    d.rectangle([2, 26, 41, 31], fill=(232, 228, 220, 255)); d.rectangle([2, 51, 41, 55], fill=(232, 228, 220, 255))
    d.rectangle([4, 0, 39, 27], fill=(180, 220, 240, 70))   # vitrine de vidro
    d.line([(4, 0), (4, 27)], fill=(220, 240, 255, 200)); d.line([(39, 0), (39, 27)], fill=(220, 240, 255, 200)); d.line([(4, 0), (39, 0)], fill=(220, 240, 255, 200))
    if conteudo:
        c = Image.open(f'{I}/{conteudo}.png').convert('RGBA')
        c = c.resize((c.width, c.height), Image.NEAREST)
        img.paste(c, (22 - c.width // 2, 24 - c.height), c)
    return contornar(img)


def coluna():
    img, d = nova(36, 130)
    d.rectangle([2, 0, 33, 10], fill=(232, 228, 220, 255)); d.rectangle([6, 10, 29, 120], fill=(214, 208, 198, 255))
    for x in (11, 17, 23):
        d.line([(x, 12), (x, 118)], fill=(180, 174, 164, 255))
    d.rectangle([2, 120, 33, 129], fill=(232, 228, 220, 255))
    return contornar(img)


def chamaGrande():
    img, d = nova(40, 56)
    for cor, k in (((214, 60, 30), 1), ((250, 140, 40), .72), ((255, 220, 110), .42)):
        w, h = 18 * k, 52 * k
        d.polygon([(20 - w, 55), (20 - w * .6, 55 - h * .55), (20 - w * .2, 55 - h * .75), (20, 55 - h), (20 + w * .35, 55 - h * .7), (20 + w * .7, 55 - h * .5), (20 + w, 55)], fill=cor + (255,))
    return img


def paredeMuseu():
    """Parede interna do museu (64 x 112): pedra clara com rodapé de madeira e uma faixa dourada."""
    img, d = nova(64, 112)
    d.rectangle([0, 0, 63, 111], fill=(196, 186, 170, 255))
    for y in range(8, 80, 16):
        off = 0 if (y // 16) % 2 else 16
        d.line([(0, y), (63, y)], fill=(170, 160, 146, 255))
        for x in range(off, 64, 32): d.line([(x, y), (x, y + 16)], fill=(170, 160, 146, 255))
    d.rectangle([0, 80, 63, 85], fill=(200, 160, 60, 255))
    d.rectangle([0, 86, 63, 111], fill=(110, 70, 40, 255))
    for x in range(0, 64, 16): d.line([(x, 86), (x, 111)], fill=(86, 52, 28, 255))
    d.rectangle([0, 0, 63, 3], fill=(150, 140, 126, 255))
    return img


def pisoMuseu():
    """Piso de mármore do museu (64 x 64, repete): quadrados claros e beges, com rejunte."""
    img, d = nova(64, 64)
    for i, (x, y) in enumerate(((0, 0), (32, 0), (0, 32), (32, 32))):
        cor = (226, 220, 206) if i in (0, 3) else (204, 196, 180)
        d.rectangle([x, y, x + 31, y + 31], fill=cor + (255,))
        d.line([(x + 4, y + 8), (x + 14, y + 18)], fill=tom(cor, .93)); d.line([(x + 18, y + 6), (x + 26, y + 12)], fill=tom(cor, .95))
        d.line([(x, y), (x + 31, y)], fill=(170, 162, 148, 255)); d.line([(x, y), (x, y + 31)], fill=(170, 162, 148, 255))
    return img


def quadro(cores):
    img, d = nova(44, 36)
    d.rectangle([0, 0, 43, 35], fill=(200, 160, 60, 255)); d.rectangle([3, 3, 40, 32], fill=(150, 110, 40, 255))
    d.rectangle([5, 5, 38, 30], fill=cores[0] + (255,))
    d.polygon([(5, 30), (16, 14), (24, 24), (30, 17), (38, 30)], fill=cores[1] + (255,))
    d.ellipse([28, 8, 34, 14], fill=cores[2] + (255,))
    return contornar(img)


def estatuaCogumelo():
    img, d = nova(56, 96)
    pedra, ps, pl = (186, 186, 194), (150, 150, 160), (214, 214, 222)
    d.rectangle([8, 78, 47, 95], fill=ps + (255,)); d.rectangle([4, 74, 51, 80], fill=pl + (255,))
    d.rectangle([20, 44, 36, 74], fill=pedra + (255,)); d.rectangle([32, 44, 36, 74], fill=ps + (255,))
    d.ellipse([18, 30, 38, 50], fill=pl + (255,))
    chapeu(d, 28, 28, 24, 22, pedra, pintas=False)
    for fx in (-12, 6, -2):
        d.ellipse([28 + fx - 3, 14, 28 + fx + 3, 20], fill=pl + (255,))
    d.line([(36, 50), (48, 34)], fill=ps + (255,), width=3); d.polygon([(46, 30), (52, 22), (50, 34)], fill=pl + (255,))   # espada erguida
    return contornar(img)


def vasoPlanta():
    img, d = nova(30, 46)
    d.polygon([(6, 28), (24, 28), (21, 45), (9, 45)], fill=(170, 90, 50, 255)); d.rectangle([5, 26, 25, 30], fill=(190, 110, 64, 255))
    for x, h, c in ((10, 16, (70, 150, 80)), (15, 22, (60, 130, 70)), (20, 14, (80, 160, 90))):
        d.line([(x, 27), (x, 27 - h)], fill=c + (255,), width=3)
    chapeu(d, 15, 7, 8, 7, (214, 52, 52))
    return contornar(img)


def fossil():
    img, d = nova(120, 70)
    d.rectangle([4, 52, 115, 69], fill=(120, 80, 50, 255)); d.rectangle([0, 48, 119, 54], fill=(150, 104, 66, 255))
    osso = (236, 228, 206, 255)
    d.line([(20, 30), (96, 30)], fill=osso, width=4)                       # espinha
    for x in range(30, 92, 8): d.arc([x - 6, 22, x + 6, 46], 200, 340, fill=osso, width=2)   # costelas
    d.ellipse([92, 18, 112, 34], fill=osso); d.ellipse([104, 22, 108, 26], fill=(40, 30, 26, 255))   # crânio
    for x in (36, 80): d.line([(x, 32), (x - 4, 48)], fill=osso, width=3); d.line([(x + 6, 32), (x + 8, 48)], fill=osso, width=3)
    d.line([(20, 30), (6, 38)], fill=osso, width=3)                          # cauda
    return contornar(img)


def armaduraExposta():
    img, d = nova(36, 64)
    d.rectangle([16, 48, 19, 60], fill=(110, 70, 40, 255)); d.rectangle([8, 58, 27, 63], fill=(110, 70, 40, 255))
    aco, as_ = (176, 182, 196, 255), (130, 136, 150, 255)
    d.rectangle([9, 18, 26, 44], fill=aco); d.rectangle([22, 18, 26, 44], fill=as_)
    d.ellipse([4, 14, 13, 24], fill=aco); d.ellipse([22, 14, 31, 24], fill=aco)
    d.ellipse([11, 2, 24, 17], fill=aco); d.rectangle([13, 8, 22, 10], fill=(40, 40, 50, 255))
    d.rectangle([9, 42, 26, 48], fill=(200, 160, 60, 255))
    return contornar(img)


def corda():
    img, d = nova(70, 30)
    for x in (4, 62):
        d.rectangle([x, 8, x + 3, 28], fill=(200, 160, 60, 255)); d.ellipse([x - 2, 4, x + 5, 11], fill=(232, 197, 71, 255)); d.rectangle([x - 2, 26, x + 5, 29], fill=(170, 130, 40, 255))
    d.arc([6, 2, 64, 26], 20, 160, fill=(170, 30, 40, 255), width=3)
    return contornar(img)


def bancoMuseu():
    img, d = nova(64, 22)
    d.rectangle([2, 4, 61, 12], fill=(120, 30, 40, 255)); d.rectangle([2, 12, 61, 15], fill=(80, 20, 28, 255))
    for x in (6, 54): d.rectangle([x, 15, x + 4, 21], fill=(200, 160, 60, 255))
    return contornar(img)


def cavalo():
    """Cavalo de lado, olhando para a direita: folha de 4 quadros de 72 x 56 (andando/trotando)."""
    folha = Image.new('RGBA', (72 * 4, 56), (0, 0, 0, 0))
    pelo, ps, crina = (150, 96, 56), (112, 70, 40), (60, 40, 28)
    for q in range(4):
        img, d = nova(72, 56)
        sobe = (0, -1, 0, 1)[q]
        # pernas (alternando)
        passos = [(4, -4), (0, 0), (-4, 4), (0, 0)][q]
        for (bx, off, cor) in ((16, passos[0], ps), (22, passos[1], pelo), (44, passos[1], ps), (50, passos[0], pelo)):
            d.line([(bx, 34 + sobe), (bx + off, 50)], fill=cor + (255,), width=4)
            d.rectangle([bx + off - 2, 50, bx + off + 2, 53], fill=(40, 30, 26, 255))
        d.ellipse([10, 18 + sobe, 58, 40 + sobe], fill=pelo + (255,))                               # corpo
        d.polygon([(50, 26 + sobe), (56, 8 + sobe), (64, 8 + sobe), (60, 30 + sobe)], fill=pelo + (255,))   # pescoço
        d.ellipse([56, 4 + sobe, 71, 16 + sobe], fill=pelo + (255,))                               # cabeça
        d.ellipse([64, 9 + sobe, 71, 16 + sobe], fill=tom(pelo, 1.2))                              # focinho
        d.point([(63, 8 + sobe)], fill=(20, 16, 14, 255))                                           # olho
        d.polygon([(57, 3 + sobe), (59, -1 + sobe if sobe > 0 else 0), (61, 4 + sobe)], fill=pelo + (255,))   # orelha
        d.polygon([(50, 22 + sobe), (54, 6 + sobe), (57, 7 + sobe), (54, 24 + sobe)], fill=crina + (255,))    # crina
        d.polygon([(11, 22 + sobe), (2, 30 + sobe + (q % 2)), (6, 38 + sobe), (12, 28 + sobe)], fill=crina + (255,))   # rabo
        d.rectangle([30, 20 + sobe, 34, 38 + sobe], fill=(120, 30, 40, 255))                       # arreio
        d.line([(58, 14 + sobe), (40, 22 + sobe)], fill=(80, 50, 30, 255))                          # rédea
        contornar(img); folha.paste(img, (q * 72, 0), img)
    return folha


def portaoLado():
    """Portão do museu visto de lado (o muro corre de cima a baixo): duas torres e as folhas de ferro abertas para fora."""
    img, d = nova(150, 300)
    pedra, ps, pl = (176, 168, 156, 255), (130, 122, 112, 255), (206, 198, 186, 255)
    def torre(y0, y1):
        d.rectangle([96, y0, 140, y1], fill=pedra); d.rectangle([130, y0, 140, y1], fill=ps)
        for y in range(y0 + 8, y1, 14): d.line([(96, y), (140, y)], fill=ps)
        for x in range(96, 141, 11): d.rectangle([x, y0 - 10, x + 6, y0], fill=pl)
        d.rectangle([104, y0 + 20, 114, y0 + 34], fill=(40, 34, 30, 255))   # seteira
    torre(10, 110); torre(190, 299)
    ferro, fs = (60, 60, 70, 255), (232, 197, 71, 255)
    # folha de cima aberta para fora (para a esquerda), em perspectiva
    for (yA, yB) in ((96, 112), (276, 292)):
        topo = [(96, yA - 70), (22, yA - 40)]; base = [(96, yB), (22, yB + 8)]
        d.polygon([topo[0], topo[1], base[1], base[0]], fill=(30, 26, 34, 90))
        for k in range(0, 9):
            f = k / 8; xa = 96 + (22 - 96) * f
            d.line([(xa, yA - 70 + 30 * f), (xa, yB + 8 * f)], fill=ferro, width=2)
            d.polygon([(xa - 2, yA - 72 + 30 * f), (xa, yA - 78 + 30 * f), (xa + 2, yA - 72 + 30 * f)], fill=fs)
        for t in (0.35, 0.8):
            d.line([(96, yA - 70 + (yB - yA + 70) * t), (22, yA - 40 + (yB + 8 - yA + 40) * t)], fill=ferro, width=2)
    return contornar(img)


def fachadaMuseu():
    img, d = nova(240, 190)
    pedra, ps, pl = (222, 214, 198, 255), (180, 172, 156, 255), (240, 234, 222, 255)
    d.rectangle([10, 60, 229, 170], fill=pedra)
    d.polygon([(0, 62), (120, 8), (239, 62)], fill=pl); d.polygon([(14, 58), (120, 18), (225, 58)], fill=pedra)
    d.rectangle([84, 32, 156, 46], fill=(120, 40, 50, 255))
    for x in range(92, 150, 8): d.rectangle([x, 37, x + 4, 41], fill=(232, 197, 71, 255))
    for x in (30, 70, 160, 200):
        d.rectangle([x, 64, x + 14, 160], fill=pl); d.rectangle([x + 10, 64, x + 14, 160], fill=ps)
        d.rectangle([x - 3, 60, x + 17, 66], fill=pl); d.rectangle([x - 3, 158, x + 17, 164], fill=pl)
    d.rectangle([100, 90, 140, 160], fill=(70, 46, 30, 255)); d.ellipse([100, 76, 140, 104], fill=(70, 46, 30, 255))
    d.rectangle([104, 94, 136, 160], fill=(110, 70, 40, 255))
    for i, y in enumerate((162, 170, 178)):
        d.rectangle([20 - i * 8, y, 219 + i * 8, y + 8], fill=ps if i % 2 else pl)
    return contornar(img)


# ---------- ícones ----------
def icone(w, h):
    return nova(w, h)


def cogumeloIcone(cor):
    img, d = icone(18, 18)
    d.rectangle([7, 9, 11, 17], fill=(238, 228, 206, 255))
    chapeu(d, 9, 9, 8, 8, cor)
    return contornar(img)


def oculos():
    img, d = icone(20, 12)
    for x in (1, 11):
        d.ellipse([x, 2, x + 8, 10], fill=(60, 50, 40, 255)); d.ellipse([x + 2, 4, x + 6, 8], fill=(180, 220, 240, 255))
    d.line([(9, 5), (11, 5)], fill=(60, 50, 40, 255))
    return contornar(img)


def regador():
    img, d = icone(22, 18)
    ouro, os_ = (232, 197, 71, 255), (190, 150, 40, 255)
    d.rectangle([4, 6, 15, 16], fill=ouro); d.rectangle([12, 6, 15, 16], fill=os_)
    d.line([(15, 9), (20, 4)], fill=ouro, width=2); d.rectangle([18, 2, 21, 5], fill=os_)
    d.arc([3, 1, 11, 9], 180, 360, fill=os_, width=2)
    return contornar(img)


def flauta():
    img, d = icone(22, 10)
    d.rectangle([1, 3, 20, 6], fill=(150, 100, 56, 255)); d.rectangle([1, 5, 20, 6], fill=(110, 70, 36, 255))
    for x in (6, 10, 14, 18):
        d.point([(x, 4)], fill=(40, 26, 16, 255))
    return contornar(img)


def recolorir(origem, destino, mapa):
    """Troca cores aproximadas de um ícone (para fazer as versões lendárias)."""
    im = Image.open(f'{I}/{origem}.png').convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            px[x, y] = mapa(r, g, b) + (a,)
    im.save(f'{I}/{destino}.png')


def machadoGuerra():
    img, d = icone(24, 24)
    d.line([(4, 22), (18, 4)], fill=(120, 80, 44, 255), width=3)
    d.polygon([(14, 2), (22, 2), (23, 12), (16, 10)], fill=(176, 182, 196, 255)); d.polygon([(15, 3), (12, 11), (17, 10)], fill=(140, 146, 160, 255))
    return contornar(img)


if __name__ == '__main__':
    for k, c in (('V', (214, 52, 52)), ('A', (60, 110, 200)), ('Z', (232, 186, 50)), ('R', (150, 80, 180))):
        casaCogumelo(c).save(f'{O}/casaCogumelo{k}.png')
    arvoreCogumelo((214, 52, 52)).save(f'{O}/arvoreCogumeloV.png'); arvoreCogumelo((60, 110, 200)).save(f'{O}/arvoreCogumeloA.png')
    posteCogumelo().save(f'{O}/posteCogumelo.png')
    barracaCogumelo((200, 50, 50), (240, 230, 220), [(170, 176, 190), (140, 146, 160), (190, 196, 210), (160, 110, 60)]).save(f'{O}/barracaCogumelo1.png')
    barracaCogumelo((70, 90, 150), (220, 220, 230), [(150, 156, 168), (150, 96, 52), (120, 126, 138), (150, 96, 52)]).save(f'{O}/barracaCogumelo2.png')
    barracaCogumelo((140, 60, 150), (240, 200, 80), [(150, 96, 52), (240, 236, 224), (150, 110, 255), (80, 110, 70)]).save(f'{O}/barracaCogumelo3.png')
    barracaCogumelo((232, 170, 50), (245, 235, 200), [(204, 140, 70), (180, 40, 60), (226, 170, 96), (240, 200, 60)]).save(f'{O}/barracaCogumelo4.png')
    banco().save(f'{O}/banco.png'); fonteCogumelo().save(f'{O}/fonteCogumelo.png')
    carroca().save(f'{O}/carroca.png'); carroca(tipo='reino').save(f'{O}/carrocaCogumelo.png'); carroca(tipo='quebrada').save(f'{O}/carrocaQuebrada.png')
    portaoMuseu().save(f'{O}/portaoMuseu.png'); muroMuseu().save(f'{O}/muroMuseu.png')
    coluna().save(f'{O}/coluna.png'); chamaGrande().save(f'{O}/chamaGrande.png')
    cogumeloIcone((214, 52, 52)).save(f'{I}/cogumeloV.png'); cogumeloIcone((60, 110, 200)).save(f'{I}/cogumeloA.png')
    oculos().save(f'{I}/oculosVovo.png'); regador().save(f'{I}/regadorDourado.png'); flauta().save(f'{I}/flautaCogumelo.png')
    # espada lendária: a enferrujada, mas brilhando (aço claro e dourado)
    recolorir('espadaEnferrujada', 'espadaLendaria', lambda r, g, b: (lambda l: (min(255, int(l * 1.25 + 60)), min(255, int(l * 1.1 + 45)), min(255, int(l * .55 + 10))) if r > g + 25 else (min(255, int(l * .9 + 90)), min(255, int(l * .95 + 95)), min(255, int(l + 110))))((r + g + b) // 3))   # lâmina prateada e guarda dourada
    # superball real: dourada com brilho
    # superball real: continua vermelha, com uma faixa dourada e uma estrelinha (para diferenciar da comum)
    bola = Image.open(f'{I}/superball.png').convert('RGBA'); px = bola.load()
    for x in range(bola.width):
        for y in (7, 8):
            if px[x, y][3]: px[x, y] = (232, 197, 71, 255)
    for x, y in ((4, 4), (3, 4), (5, 4), (4, 3), (4, 5)):
        if px[x, y][3]: px[x, y] = (255, 246, 190, 255)
    bola.save(f'{I}/superballReal.png')
    cavalo().save(f'{O}/cavalo.png'); portaoLado().save(f'{O}/portaoLado.png'); fachadaMuseu().save(f'{O}/fachadaMuseu.png')
    paredeMuseu().save(f'{O}/paredeMuseu.png'); pisoMuseu().save(f'{O}/pisoMuseu.png'); estatuaCogumelo().save(f'{O}/estatuaCogumelo.png'); vasoPlanta().save(f'{O}/vasoPlanta.png')
    quadro(((120, 170, 220), (70, 130, 70), (250, 230, 120))).save(f'{O}/quadro1.png'); quadro(((40, 30, 70), (120, 60, 140), (250, 250, 230))).save(f'{O}/quadro2.png')
    quadro(((230, 170, 110), (180, 60, 50), (255, 240, 200))).save(f'{O}/quadro3.png')
    fossil().save(f'{O}/fossil.png'); armaduraExposta().save(f'{O}/armaduraExposta.png'); corda().save(f'{O}/corda.png'); bancoMuseu().save(f'{O}/bancoMuseu.png')
    pedestal('espadaLendaria').save(f'{O}/pedestalEspada.png'); pedestal('superballReal').save(f'{O}/pedestalBola.png'); pedestal().save(f'{O}/pedestal.png')
