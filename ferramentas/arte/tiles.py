"""Gera os blocos da praia em pixel art (32x32 cada), lado a lado em praia.png.

0 grama | 1 grama com flores | 2 areia | 3 água | 4 água (2º quadro da animação)
5 beira-mar (água à esquerda, espuma, areia) | 6 terra | 7 transição areia → grama
"""
import random
from PIL import Image

T = 32
P = {
    'grama': [(90, 166, 74), (82, 156, 68), (98, 176, 80)], 'grama_esc': (62, 132, 52), 'grama_cla': (126, 196, 96),
    'areia': [(232, 211, 154), (226, 204, 146), (238, 218, 162)], 'areia_esc': (205, 179, 115), 'areia_cla': (246, 230, 184),
    'agua': [(43, 134, 181), (40, 128, 174), (47, 140, 188)], 'agua_esc': (30, 104, 150), 'agua_cla': (120, 196, 228),
    'espuma': (244, 241, 230),
    'terra': [(180, 138, 90), (172, 130, 84), (188, 146, 96)], 'terra_esc': (150, 112, 70), 'pedrinha': (205, 170, 120),
    'flores': [(255, 224, 102), (255, 143, 171), (255, 255, 255)],
}


def base(px, rnd, cores, x0=0, x1=T):
    for y in range(T):
        for x in range(x0, x1):
            px[x, y] = rnd.choice(cores) + (255,)


def grama(px, rnd, flores=False):
    base(px, rnd, P['grama'])
    for _ in range(14):  # tufos
        x, y = rnd.randrange(1, T - 2), rnd.randrange(2, T - 1)
        px[x, y] = px[x, y - 1] = P['grama_esc'] + (255,)
        px[x + 1, y] = P['grama_esc'] + (255,)
        px[x + 1, y - 2] = P['grama_cla'] + (255,)
    if flores:
        for _ in range(5):
            x, y = rnd.randrange(2, T - 2), rnd.randrange(2, T - 2)
            c = rnd.choice(P['flores']) + (255,)
            for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                px[x + dx, y + dy] = c if (dx, dy) != (0, 0) else (255, 220, 80, 255)


def areia(px, rnd, x0=0):
    base(px, rnd, P['areia'], x0)
    for _ in range(18):
        x, y = rnd.randrange(x0, T), rnd.randrange(T)
        px[x, y] = rnd.choice([P['areia_esc'], P['areia_cla']]) + (255,)


def agua(px, rnd, fase=0, x1=T):
    base(px, rnd, P['agua'], 0, x1)
    for y in range(3 + fase * 4, T, 8):  # ondinhas
        for k in range(0, x1, 11):
            x = (k + y * 3 + fase * 5) % max(1, x1 - 5)
            for dx in range(4):
                if x + dx < x1:
                    px[x + dx, y] = P['agua_cla'] + (255,)
            if x + 4 < x1 and y + 1 < T:
                px[x + 4, y + 1] = P['agua_esc'] + (255,)


def terra(px, rnd):
    base(px, rnd, P['terra'])
    for _ in range(16):
        x, y = rnd.randrange(T - 1), rnd.randrange(T - 1)
        px[x, y] = rnd.choice([P['terra_esc'], P['pedrinha']]) + (255,)
        if rnd.random() < .3:
            px[x + 1, y] = P['terra_esc'] + (255,)


def gerar():
    folha = Image.new('RGBA', (T * 8, T), (0, 0, 0, 0))
    for i in range(8):
        img = Image.new('RGBA', (T, T)); px = img.load(); rnd = random.Random(100 + i)
        if i == 0: grama(px, rnd)
        elif i == 1: grama(px, rnd, flores=True)
        elif i == 2: areia(px, rnd)
        elif i == 3: agua(px, rnd, 0)
        elif i == 4: agua(px, rnd, 1)
        elif i == 5:
            areia(px, rnd)
            for y in range(T):  # linha da água ondulada + espuma
                borda = 11 + round(2 * __import__('math').sin(y / 4))
                for x in range(borda):
                    px[x, y] = rnd.choice(P['agua']) + (255,)
                px[borda, y] = px[min(T - 1, borda + 1), y] = P['espuma'] + (255,)
                if y % 5 == 0 and borda > 3:
                    px[borda - 3, y] = P['agua_cla'] + (255,)
        elif i == 6: terra(px, rnd)
        elif i == 7:
            areia(px, rnd)
            gr = Image.new('RGBA', (T, T)); gp = gr.load(); grama(gp, random.Random(7))
            for y in range(T):
                borda = 14 + round(3 * __import__('math').sin(y / 5 + 1)) + rnd.choice([0, 0, 1])
                for x in range(borda, T):
                    px[x, y] = gp[x, y]
                px[borda, y] = (159, 184, 96, 255)
        folha.paste(img, (i * T, 0))
    folha.save('praia.png')
    return folha


if __name__ == '__main__':
    gerar()
