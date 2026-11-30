"""Gera a pixel art do arco do Reino Toad (temporada 1, parte final).

Saída: public/assets/objetos/ (cenário) e public/assets/itens/ (ícones)
  casaCogumelo{V,A,Z,R}.png 128x140 | arvoreCogumelo{V,A}.png 48x72 | posteCogumelo.png 20x64
  barracaToad{1..4}.png 76x70 | banco.png 60x30 | fonteToad.png 80x60
  carroca.png 128x84 | carrocaToad.png 128x84 | carrocaQuebrada.png 128x84
  portaoMuseu.png 192x184 | muroMuseu.png 64x150 | pedestal.png 44x56 | coluna.png 36x130
  vilaQueimada (fogo): chamaGrande.png 40x56
  itens: cogumeloV, cogumeloA, oculosVovo, regadorDourado, flautaToad, espadaLendaria, superballReal, machadoGuerra

Uso: python3 ferramentas/arte/toad.py   (na pasta do projeto)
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


def barracaToad(cor, cor2, merc):
    """Barraca com teto de cogumelo."""
    base = barraca(cor, cor2, merc).resize((72, 64))
    img, d = nova(76, 70)
    img.paste(base, (2, 6), base)
    d.rectangle([2, 0, 74, 24], fill=(0, 0, 0, 0))
    chapeu(d, 38, 22, 37, 22, cor)
    return contornar(img)


def banco():
    img, d = nova(60, 30)
    madeira, esc = (150, 100, 56, 255), (100, 64, 34, 255)
    d.rectangle([4, 8, 56, 13], fill=madeira); d.rectangle([4, 13, 56, 15], fill=esc)   # encosto
    d.rectangle([2, 17, 58, 22], fill=madeira); d.rectangle([2, 22, 58, 24], fill=esc)  # assento
    for x in (6, 50):
        d.rectangle([x, 24, x + 4, 29], fill=esc); d.rectangle([x, 4, x + 3, 17], fill=esc)
    return contornar(img)


def fonteToad():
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
    if tipo == 'toad':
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
    barracaToad((200, 50, 50), (240, 230, 220), [(170, 176, 190), (140, 146, 160), (190, 196, 210), (160, 110, 60)]).save(f'{O}/barracaToad1.png')
    barracaToad((70, 90, 150), (220, 220, 230), [(150, 156, 168), (150, 96, 52), (120, 126, 138), (150, 96, 52)]).save(f'{O}/barracaToad2.png')
    barracaToad((140, 60, 150), (240, 200, 80), [(150, 96, 52), (240, 236, 224), (150, 110, 255), (80, 110, 70)]).save(f'{O}/barracaToad3.png')
    barracaToad((232, 170, 50), (245, 235, 200), [(204, 140, 70), (180, 40, 60), (226, 170, 96), (240, 200, 60)]).save(f'{O}/barracaToad4.png')
    banco().save(f'{O}/banco.png'); fonteToad().save(f'{O}/fonteToad.png')
    carroca().save(f'{O}/carroca.png'); carroca(tipo='toad').save(f'{O}/carrocaToad.png'); carroca(tipo='quebrada').save(f'{O}/carrocaQuebrada.png')
    portaoMuseu().save(f'{O}/portaoMuseu.png'); muroMuseu().save(f'{O}/muroMuseu.png')
    coluna().save(f'{O}/coluna.png'); chamaGrande().save(f'{O}/chamaGrande.png')
    cogumeloIcone((214, 52, 52)).save(f'{I}/cogumeloV.png'); cogumeloIcone((60, 110, 200)).save(f'{I}/cogumeloA.png')
    oculos().save(f'{I}/oculosVovo.png'); regador().save(f'{I}/regadorDourado.png'); flauta().save(f'{I}/flautaToad.png')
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
    pedestal('espadaLendaria').save(f'{O}/pedestalEspada.png'); pedestal('superballReal').save(f'{O}/pedestalBola.png'); pedestal().save(f'{O}/pedestal.png')
