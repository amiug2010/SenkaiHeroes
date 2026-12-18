"""Gera a pixel art dos itens das lojas da vila (armas, armaduras, mochilas, comidas e utilidades) e do brinquedo perdido.

Saída: public/assets/itens/<id>.png
  armas (na diagonal, cabo embaixo à esquerda): espadaAco 24x24 | machadoGuerra 24x24 | machadoPedra 24x24 | lancaAco 30x30
  armaduras 20x20: elmoCouro, elmoFerro, gibaoCouro, cotaMalha, luvasCouro, manoplasFerro, botasCouro
  mochilas 20x20: mochilaCouro, mochilaViagem
  comidas e utilidades 18x18: pao, torta, bandagem, tonico | brinquedo (pião de madeira) 16x16

Uso: python3 ferramentas/arte/loja.py   (na pasta do projeto)
"""
from ambiente import nova, contornar, tom
from equipamentos import espada, lamina_diagonal, AÇO, AÇO_CLARO, AÇO_ESCURO, MADEIRA, MADEIRA_ESCURA

COURO, COURO_CLARO, COURO_ESCURO = (150, 96, 52), (196, 136, 80), (100, 62, 34)
FERRO, FERRO_CLARO, FERRO_ESCURO = (150, 156, 168), (210, 216, 226), (96, 102, 116)


def espadaAco():
    return espada(cor_cabo=(60, 60, 80), guarda=(170, 190, 220))


def machadoGuerra():
    img, d = nova(24, 24)
    for i in range(18):   # cabo
        d.point((3 + i, 21 - i), fill=MADEIRA); d.point((4 + i, 21 - i), fill=MADEIRA_ESCURA)
    # lâmina dupla perto da ponta
    d.polygon([(14, 3), (21, 1), (23, 8), (18, 12)], fill=FERRO)
    d.polygon([(14, 3), (21, 1), (20, 3)], fill=FERRO_CLARO)
    d.polygon([(11, 9), (6, 7), (8, 14)], fill=FERRO_ESCURO)
    d.line([(21, 1), (23, 8)], fill=FERRO_CLARO)
    return contornar(img)


def machadoPedra():
    """Machado de pedra (24x24): cabo de galho, pedra lascada amarrada com tiras de couro."""
    img, d = nova(24, 24)
    for i in range(18):   # cabo (um galho meio torto)
        d.point((3 + i, 21 - i), fill=MADEIRA); d.point((4 + i, 21 - i), fill=MADEIRA_ESCURA)
    d.point((9, 14), fill=MADEIRA_ESCURA); d.point((15, 7), fill=MADEIRA)
    # pedra lascada (cinza, com uma face clara)
    PEDRA, PEDRA_CLARA, PEDRA_ESCURA = (128, 124, 116), (176, 170, 158), (82, 78, 72)
    d.polygon([(13, 4), (19, 0), (23, 5), (21, 11), (16, 12), (12, 8)], fill=PEDRA)
    d.polygon([(19, 0), (23, 5), (20, 5), (17, 2)], fill=PEDRA_CLARA)
    d.polygon([(12, 8), (16, 12), (14, 12)], fill=PEDRA_ESCURA)
    d.point((18, 7), fill=PEDRA_ESCURA); d.point((20, 9), fill=PEDRA_ESCURA)
    # tiras de couro amarrando a pedra no cabo
    for (x, y) in [(15, 6), (16, 7), (14, 7), (15, 8), (17, 5)]:
        d.point((x, y), fill=COURO_ESCURO)
    d.point((16, 6), fill=COURO_CLARO)
    return contornar(img)


def arco():
    """Arco de madeira (24x24): curva de madeira com corda clara, na diagonal."""
    img, d = nova(24, 24)
    import math
    # madeira curvada (arco de círculo entre as pontas)
    for i in range(0, 41):
        t = i/40
        x = 4 + t*16; y = 20 - t*16
        dx, dy = -0.7, -0.7   # empurra o meio para fora da corda
        bojo = math.sin(t*math.pi)*5
        px, py = round(x + dx*bojo), round(y + dy*bojo)
        d.point((px, py), fill=MADEIRA); d.point((px + 1, py), fill=MADEIRA_ESCURA)
    d.point((4, 20), fill=MADEIRA_ESCURA); d.point((20, 4), fill=MADEIRA_ESCURA)
    # empunhadura de couro no meio
    for (x, y) in [(8, 9), (9, 9), (8, 10), (9, 8)]:
        d.point((x, y), fill=COURO_ESCURO)
    # corda
    d.line([(5, 19), (19, 5)], fill=(232, 226, 206))
    return contornar(img)


def flechas():
    """Pacote de flechas (24x24): três flechas amarradas."""
    img, d = nova(24, 24)
    for k, off in enumerate((-3, 0, 3)):
        x0, y0 = 4 + off, 21
        d.line([(x0, y0), (x0 + 14, y0 - 14)], fill=MADEIRA)
        tx, ty = x0 + 14, y0 - 14
        d.polygon([(tx - 1, ty + 2), (tx + 3, ty - 3), (tx - 2, ty - 1)], fill=FERRO_CLARO)
        d.point((x0, y0 - 1), fill=(242, 234, 210)); d.point((x0 + 1, y0), fill=(242, 234, 210)); d.point((x0 - 1, y0 + 1), fill=(220, 90, 70))
    d.line([(9, 13), (12, 16)], fill=COURO_ESCURO); d.line([(10, 12), (13, 15)], fill=COURO)
    return contornar(img)


def lancaAco():
    img, d = nova(30, 30)
    for i in range(22):
        d.point((3 + i, 26 - i), fill=(70, 70, 86)); d.point((4 + i, 26 - i), fill=(44, 44, 58))
    lamina_diagonal(d, 22, 8, 7, 2, AÇO, AÇO_CLARO, AÇO_ESCURO)
    d.rectangle([20, 8, 22, 10], fill=(200, 170, 60))
    return contornar(img)


def elmo(cor, claro, escuro, ferro=False):
    img, d = nova(20, 20)
    d.chord([2, 2, 17, 22], 180, 360, fill=cor)
    d.rectangle([2, 11, 17, 15], fill=cor)
    d.arc([2, 2, 17, 22], 200, 260, fill=claro)
    d.rectangle([2, 14, 17, 15], fill=escuro)
    if ferro:
        d.rectangle([9, 3, 10, 15], fill=claro)               # crista
        d.rectangle([5, 9, 14, 10], fill=(30, 30, 40))        # viseira
    else:
        for x in (5, 9, 13):
            d.point((x, 8), fill=escuro)                       # costuras
    return contornar(img)


def tronco(cor, claro, escuro, malha=False):
    img, d = nova(20, 20)
    d.polygon([(4, 2), (16, 2), (18, 6), (16, 18), (4, 18), (2, 6)], fill=cor)
    d.rectangle([0, 3, 3, 9], fill=cor); d.rectangle([16, 3, 19, 9], fill=cor)   # mangas
    d.line([(4, 2), (2, 6)], fill=claro); d.line([(7, 2), (10, 6), (13, 2)], fill=escuro)   # gola
    if malha:
        for y in range(7, 18, 2):
            for x in range(4 + (y // 2) % 2, 16, 2):
                d.point((x, y), fill=escuro)
    else:
        d.rectangle([4, 12, 16, 13], fill=escuro); d.point((10, 12), fill=(220, 190, 90))   # cinto
    return contornar(img)


def luvas(cor, claro, escuro, ferro=False):
    img, d = nova(20, 20)
    for dx in (0, 10):
        d.rectangle([1 + dx, 6, 7 + dx, 15], fill=cor); d.rectangle([1 + dx, 6, 2 + dx, 15], fill=claro)
        d.rectangle([7 + dx, 9, 8 + dx, 12], fill=cor)   # polegar
        d.rectangle([1 + dx, 15, 7 + dx, 18], fill=escuro)
        if ferro:
            for y in (7, 10, 13):
                d.line([(1 + dx, y), (7 + dx, y)], fill=escuro)
    return contornar(img)


def botasCouro():
    img, d = nova(22, 20)
    for dx in (0, 11):
        d.rectangle([1 + dx, 4, 5 + dx, 13], fill=COURO); d.rectangle([1 + dx, 4, 2 + dx, 13], fill=COURO_CLARO)
        d.rectangle([1 + dx, 13, 9 + dx, 16], fill=COURO_ESCURO); d.rectangle([1 + dx, 17, 9 + dx, 18], fill=(40, 30, 24))
    return contornar(img)


def mochila(cor, claro, escuro, grande=False):
    img, d = nova(20, 20)
    y0 = 2 if grande else 4
    d.rounded_rectangle([3, y0, 16, 18], 3, fill=cor)
    d.rectangle([3, y0 + 1, 4, 17], fill=claro)
    d.rounded_rectangle([5, y0 + 5, 14, y0 + 10], 2, fill=escuro)   # bolso
    d.point((9, y0 + 7), fill=(230, 200, 90)); d.point((10, y0 + 7), fill=(230, 200, 90))
    d.arc([6, y0 - 3, 13, y0 + 3], 180, 360, fill=escuro)          # alça
    if grande:
        d.rectangle([2, 15, 17, 17], fill=(120, 140, 90))           # cobertor enrolado embaixo
        d.line([(2, 16), (17, 16)], fill=(90, 110, 70))
    return contornar(img)


def pao():
    img, d = nova(18, 18)
    d.ellipse([1, 5, 16, 15], fill=(204, 140, 70)); d.ellipse([2, 5, 15, 11], fill=(226, 170, 96))
    for x in (5, 9, 13):
        d.line([(x - 1, 8), (x + 1, 6)], fill=(170, 108, 52))
    return contornar(img)


def torta():
    img, d = nova(18, 18)
    d.ellipse([1, 6, 16, 16], fill=(200, 140, 80)); d.ellipse([2, 6, 15, 12], fill=(180, 40, 60))
    for x in range(3, 15, 3):
        d.line([(x, 7), (x + 2, 11)], fill=(230, 180, 110))
    d.arc([1, 6, 16, 16], 0, 180, fill=(150, 100, 56))
    return contornar(img)


def bandagem():
    img, d = nova(18, 18)
    d.ellipse([2, 4, 15, 15], fill=(240, 236, 224)); d.ellipse([6, 7, 11, 12], fill=(200, 194, 180))
    d.rectangle([11, 10, 17, 13], fill=(240, 236, 224))
    d.rectangle([7, 1, 10, 6], fill=(210, 50, 50)); d.rectangle([5, 3, 12, 4], fill=(210, 50, 50))   # cruz
    return contornar(img)


def tonico():
    img, d = nova(18, 18)
    vidro = (200, 230, 240, 120)
    d.rectangle([7, 1, 10, 4], fill=(150, 104, 60))
    d.rectangle([6, 5, 11, 7], fill=vidro)
    d.polygon([(6, 7), (11, 7), (15, 16), (2, 16)], fill=vidro)
    d.polygon([(5, 11), (12, 11), (15, 16), (2, 16)], fill=(150, 110, 255))
    d.point((7, 13), fill=(230, 220, 255)); d.point((10, 14), fill=(230, 220, 255))
    return contornar(img)


def superball():
    """Bola vermelha do Gatovei (16x16): volta como bumerangue."""
    img, d = nova(16, 16)
    d.ellipse([1, 1, 14, 14], fill=(210, 40, 46)); d.ellipse([3, 3, 9, 8], fill=(240, 90, 90))
    d.point((5, 4), fill=(255, 220, 220)); d.point((6, 4), fill=(255, 220, 220)); d.point((5, 5), fill=(255, 220, 220))
    d.arc([1, 1, 14, 14], 20, 160, fill=(140, 20, 28))
    return contornar(img)


def pedraTeleporte():
    """Pedra de teleporte do Xeno (prêmio do festival): cristal roxo que brilha."""
    img, d = nova(16, 18)
    d.polygon([(8, 0), (14, 6), (12, 16), (4, 16), (2, 6)], fill=(140, 80, 220))
    d.polygon([(8, 0), (14, 6), (8, 8)], fill=(200, 160, 255)); d.polygon([(2, 6), (8, 8), (4, 16)], fill=(100, 50, 170))
    d.point((7, 4), fill=(255, 255, 255)); d.point((8, 3), fill=(255, 255, 255))
    return contornar(img)


def ingressos():
    """Dois ingressos para a exposição do museu do Reino dos Cogumelos (prêmio do Lucas)."""
    img, d = nova(22, 18)
    for dx, dy, cor in ((0, 4, (232, 197, 71)), (5, 0, (250, 220, 120))):
        d.rectangle([dx, dy, dx + 15, dy + 11], fill=cor)
        d.line([(dx + 11, dy), (dx + 11, dy + 11)], fill=(180, 140, 50))
        d.rectangle([dx + 2, dy + 3, dx + 8, dy + 4], fill=(150, 90, 40)); d.rectangle([dx + 2, dy + 6, dx + 6, dy + 7], fill=(150, 90, 40))
    return contornar(img)


def marretaYone():
    """Marreta do Yone (prêmio do festival): metade do tamanho da do Robson, cabo na diagonal."""
    img, d = nova(26, 26)
    for i in range(17):
        d.point((3 + i, 22 - i), fill=MADEIRA); d.point((4 + i, 22 - i), fill=MADEIRA_ESCURA)
    d.polygon([(14, 2), (20, -1 + 0), (25, 8), (19, 11)], fill=(120, 124, 136))
    d.polygon([(14, 2), (20, 0), (21, 2), (15, 4)], fill=(170, 176, 190))
    d.line([(19, 11), (25, 8)], fill=(80, 84, 96))
    return contornar(img)


def brinquedo():
    """Pião de madeira pintado (16x16), o brinquedo que a criança perdeu."""
    img, d = nova(16, 16)
    d.polygon([(2, 6), (13, 6), (8, 15)], fill=(200, 60, 60))
    d.rectangle([2, 6, 13, 8], fill=(232, 197, 71))
    d.ellipse([2, 3, 13, 9], fill=(63, 111, 176))
    d.rectangle([7, 0, 8, 4], fill=MADEIRA)
    return contornar(img)


if __name__ == '__main__':
    p = 'public/assets/itens'
    feitos = {
        'espadaAco': espadaAco(), 'machadoGuerra': machadoGuerra(), 'machadoPedra': machadoPedra(), 'arco': arco(), 'flechas': flechas(), 'lancaAco': lancaAco(),
        'elmoCouro': elmo(COURO, COURO_CLARO, COURO_ESCURO), 'elmoFerro': elmo(FERRO, FERRO_CLARO, FERRO_ESCURO, True),
        'gibaoCouro': tronco(COURO, COURO_CLARO, COURO_ESCURO), 'cotaMalha': tronco(FERRO, FERRO_CLARO, FERRO_ESCURO, True),
        'luvasCouro': luvas(COURO, COURO_CLARO, COURO_ESCURO), 'manoplasFerro': luvas(FERRO, FERRO_CLARO, FERRO_ESCURO, True),
        'botasCouro': botasCouro(),
        'mochilaCouro': mochila(COURO, COURO_CLARO, COURO_ESCURO), 'mochilaViagem': mochila((80, 110, 70), (120, 150, 100), (50, 72, 44), True),
        'pao': pao(), 'torta': torta(), 'bandagem': bandagem(), 'tonico': tonico(), 'brinquedo': brinquedo(), 'superball': superball(), 'pedraTeleporte': pedraTeleporte(), 'ingressos': ingressos(), 'marretaYone': marretaYone(),
    }
    for nome, img in feitos.items():
        img.save(f'{p}/{nome}.png')
