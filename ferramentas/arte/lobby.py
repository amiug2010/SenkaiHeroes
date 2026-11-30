"""Fundo do lobby (tela inicial): os cinco heróis em volta de uma fogueira, ao anoitecer,
com as montanhas ao fundo e o brilho roxo da outra dimensão no céu.

Saída: public/assets/lobby.png (480x270, pixel art; o CSS amplia sem borrar).
Uso: python3 ferramentas/arte/lobby.py   (na pasta do projeto)
"""
import math
import random
from PIL import Image, ImageDraw

W, H = 480, 270
PELE = {'xeno': (241, 201, 160), 'gatovei': (236, 190, 150), 'kaiser': (243, 210, 176), 'lucas': (150, 98, 64), 'yone': (201, 150, 110)}
rnd = random.Random(7)


def mistura(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def heroi(id_, espelha):
    """Primeiro quadro 'de lado' do herói (linha 2 da folha), com as mãos na cor da pele."""
    corpo = Image.open(f'public/assets/personagens/{id_}.png').convert('RGBA').crop((0, 96, 32, 144))
    maos = Image.open(f'public/assets/personagens/{id_}_maos.png').convert('RGBA').crop((0, 96, 32, 144))
    px = maos.load()
    for y in range(48):
        for x in range(32):
            r, g, b, a = px[x, y]
            if a:
                p = PELE[id_]; px[x, y] = (r * p[0] // 255, g * p[1] // 255, b * p[2] // 255, a)
    corpo.alpha_composite(maos)
    return corpo.transpose(Image.FLIP_LEFT_RIGHT) if espelha else corpo


def gerar():
    img = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(img)
    # céu: noite em cima, pôr do sol laranja e rosa perto do horizonte (em faixas, como pixel art)
    paradas = [(0, (10, 18, 38)), (.35, (38, 34, 78)), (.6, (150, 70, 110)), (.75, (240, 130, 90)), (.82, (255, 190, 120))]
    for y in range(H):
        t = y / (H * .82)
        for i in range(len(paradas) - 1):
            if paradas[i][0] <= t <= paradas[i + 1][0] or t > paradas[-1][0]:
                a, b = paradas[min(i, len(paradas) - 2)], paradas[min(i + 1, len(paradas) - 1)]
                k = 0 if b[0] == a[0] else min(1, (t - a[0]) / (b[0] - a[0]))
                k = round(k * 6) / 6   # degraus de cor
                d.line([(0, y), (W, y)], fill=mistura(a[1], b[1], k)); break
    # estrelas
    for _ in range(70):
        x, y = rnd.randrange(W), rnd.randrange(int(H * .35))
        c = rnd.choice([(255, 255, 255), (200, 220, 255), (255, 240, 200)])
        d.point((x, y), fill=c)
        if rnd.random() < .12: d.point((x + 1, y), fill=c); d.point((x - 1, y), fill=c); d.point((x, y + 1), fill=c); d.point((x, y - 1), fill=c)
    # o rasgo roxo da outra dimensão, no céu à direita
    cx, cy = 392, 52
    for r in range(34, 0, -2):
        c = mistura((70, 30, 110), (230, 170, 255), 1 - r / 34)
        d.ellipse([cx - r * 1.5, cy - r * .55, cx + r * 1.5, cy + r * .55], fill=c)
    d.ellipse([cx - 16, cy - 4, cx + 16, cy + 4], fill=(20, 8, 30))
    # sol se pondo
    d.ellipse([110, 168, 170, 228], fill=(255, 214, 140)); d.ellipse([118, 176, 162, 220], fill=(255, 236, 180))
    # montanhas ao fundo (duas camadas)
    def serra(base, alt, cor, seed, passo):
        r = random.Random(seed); pts = [(0, H)]
        x = 0
        while x <= W + passo:
            pts.append((x, base - r.randint(alt // 3, alt))); x += passo
        pts.append((W, H)); d.polygon(pts, fill=cor)
    serra(200, 70, (70, 48, 92), 3, 38)
    serra(214, 46, (44, 34, 66), 5, 26)
    # floresta escura (pinheiros) e o chão
    for x in range(-10, W + 10, 9):
        h = rnd.randint(18, 34); b = 228 + rnd.randint(-3, 3)
        d.polygon([(x, b), (x + 7, b - h), (x + 14, b)], fill=(22, 34, 38))
    d.rectangle([0, 226, W, H], fill=(28, 46, 40))
    for y in range(226, H, 3):
        d.line([(0, y), (W, y)], fill=mistura((28, 46, 40), (18, 30, 28), (y - 226) / 44))
    # brilho da fogueira no chão
    fx, fy = 240, 250
    for r in range(70, 0, -6):
        c = mistura((28, 46, 40), (150, 90, 40), (1 - r / 70) * .8)
        d.ellipse([fx - r * 1.6, fy - r * .45, fx + r * 1.6, fy + r * .45], fill=c)
    # fogueira: lenha e chamas
    d.line([(fx - 12, fy + 4), (fx + 12, fy - 1)], fill=(96, 60, 34), width=3); d.line([(fx - 12, fy - 1), (fx + 12, fy + 4)], fill=(120, 76, 40), width=3)
    d.polygon([(fx - 9, fy), (fx, fy - 22), (fx + 9, fy)], fill=(255, 120, 40))
    d.polygon([(fx - 6, fy), (fx + 1, fy - 15), (fx + 6, fy)], fill=(255, 190, 70))
    d.polygon([(fx - 3, fy), (fx, fy - 8), (fx + 3, fy)], fill=(255, 240, 170))
    for _ in range(14):   # brasas subindo
        x, y = fx + rnd.randint(-14, 14), fy - rnd.randint(24, 70)
        d.point((x, y), fill=rnd.choice([(255, 190, 90), (255, 140, 60)]))
    # os cinco heróis em volta do fogo (esquerda olhando para a direita, direita espelhados)
    lugares = [('xeno', 150, False), ('gatovei', 178, False), ('kaiser', 205, False), ('lucas', 275, True), ('yone', 304, True)]
    for id_, x, esp in lugares:
        s = heroi(id_, esp)
        sombra = Image.new('RGBA', (24, 6)); ImageDraw.Draw(sombra).ellipse([0, 0, 23, 5], fill=(0, 0, 0, 90))
        img.alpha_composite(sombra, (x - 12, 253))
        img.alpha_composite(s, (x - 16, 210))
    img.save('public/assets/lobby.png')


if __name__ == '__main__':
    gerar()
