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


def heroi(id_, espelha, col=0):
    """Quadro parado 'de lado' do herói (arte nova: linha 2 da folha de 160x240; col 0 a 3 = respirando),
    reduzido para o tamanho do lobby (40x60 na imagem de verdade = 32x48 no desenho). As mãos já estão no corpo."""
    try:
        import hd; abrir = hd._abrir   # (o Image.open de verdade, mesmo com a arte HD ligada)
    except ImportError:
        abrir = Image.open
    import numpy as np
    q = abrir(f'public/assets/personagens/{id_}.png').convert('RGBA').crop((col * 160, 480, col * 160 + 160, 720))
    q = q.resize((40, 60), Image.LANCZOS)
    a = np.array(q); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); a[a[..., 3] == 0] = 0
    q = Image.fromarray(a)
    return q.transpose(Image.FLIP_LEFT_RIGHT) if espelha else q


def quadro(tempo=0.0, DUR=8.0):
    """Uma imagem do fundo. tempo (segundos, volta a cada DUR): céu mudando de cor, estrelas piscando, fogo e respiração."""
    global rnd
    rnd = random.Random(7)
    fase = math.sin(2 * math.pi * tempo / DUR)   # -1..1
    img = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(img)
    # céu: noite em cima, pôr do sol laranja e rosa perto do horizonte (em faixas, como pixel art)
    paradas = [(0, (10, 18, 38)), (.35, (38, 34, 78)), (.6, (150, 70, 110)), (.75, (240, 130, 90)), (.82, (255, 190, 120))]
    outra = [(0, (14, 14, 46)), (.35, (52, 30, 92)), (.6, (170, 64, 120)), (.75, (250, 120, 100)), (.82, (255, 176, 130))]
    k_ = (fase + 1) / 2 * .8
    paradas = [(a[0], mistura(a[1], b[1], k_)) for a, b in zip(paradas, outra)]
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
        pisca, cruz = rnd.random() < .25, rnd.random() < .12   # (sorteia tudo antes: o resto do cenário não pode mudar de um quadro para outro)
        if pisca and math.sin(tempo * 2.4 + x * .7 + y) > .3: continue
        d.point((x, y), fill=c)
        if cruz: d.point((x + 1, y), fill=c); d.point((x - 1, y), fill=c); d.point((x, y + 1), fill=c); d.point((x, y - 1), fill=c)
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
    tremor = [0, 2, -1, 3, 1, -2, 2, 0][int(tempo * 6) % 8]; lado = [0, 1, -1, 1, 0, -1][int(tempo * 5) % 6]
    d.polygon([(fx - 9, fy), (fx + lado, fy - 22 - tremor), (fx + 9, fy)], fill=(255, 120, 40))
    d.polygon([(fx - 6, fy), (fx + 1 - lado, fy - 15 - tremor // 2), (fx + 6, fy)], fill=(255, 190, 70))
    d.polygon([(fx - 3, fy), (fx, fy - 8 - (tremor > 1)), (fx + 3, fy)], fill=(255, 240, 170))
    for _ in range(14):   # brasas subindo
        x, y = fx + rnd.randint(-14, 14), fy - rnd.randint(24, 70)
        y = fy - 24 - ((fy - 24 - y) + tempo * 9) % 46; x += round(math.sin(tempo * 1.7 + y * .2) * 2)
        d.point((x, y), fill=rnd.choice([(255, 190, 90), (255, 140, 60)]))
    # os cinco heróis em volta do fogo (esquerda olhando para a direita, direita espelhados)
    lugares = [('xeno', 150, False), ('gatovei', 178, False), ('kaiser', 205, False), ('lucas', 275, True), ('yone', 304, True)]
    for k, (id_, x, esp) in enumerate(lugares):
        s = heroi(id_, esp, (0, 1, 2, 1)[int((tempo * 3 + k * .37 * 4) % 4)])   # respirando (cada um no seu ritmo)
        sombra = Image.new('RGBA', (24, 6)); ImageDraw.Draw(sombra).ellipse([0, 0, 23, 5], fill=(0, 0, 0, 90))
        img.alpha_composite(sombra, (x - 12, 253))
        img.alpha_composite(s, (x - 16, 210))
    return img


def gerar():
    quadro(0).save('public/assets/lobby.png')


if __name__ == '__main__':
    gerar()
