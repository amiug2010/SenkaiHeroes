"""Pixel art do segredo do Reino dos Cogumelos: cogumelos amarelos, o cogumelo dourado e a arena do Cogumelo Raivoso.

Saída:
  public/assets/objetos/: arvoreCogumeloY.png e arvoreCogumeloD.png 48x72 (o dourado é quase igual ao amarelo: ele se disfarça)
                          cogumeloMarrom.png 22x20 (o que os mini cogumelos atiram) | pisoArenaCogumelo.png 64x64 (chão da arena, repete)
                          cogumeloGigante.png 96x150 (as paredes da arena)
  public/assets/itens/:   cogumeloY.png, cogumeloDourado.png, peitoralCogumelo.png

Os bonecos do Cogumelo Raivoso e do mini cogumelo são gerados por personagens.py (cogumeloRaivoso, miniCogumelo).
Uso: python3 ferramentas/arte/cogumeloRaivoso.py   (na pasta do projeto; só gera estes arquivos)
"""
import random
from ambiente import nova, contornar, tom
from cogumelo import chapeu, arvoreCogumelo, cogumeloIcone, BRANCO

O, I = 'public/assets/objetos', 'public/assets/itens'
AMARELO, DOURADO = (240, 200, 60), (236, 194, 56)   # quase a mesma cor: só um olho bem atento percebe


def arvoreDourada():
    img = arvoreCogumelo(DOURADO)
    px = img.load()
    for x, y in ((14, 14), (31, 9), (36, 20)):   # três pintinhas um tiquinho mais amarelas (o brilho vem no jogo)
        if px[x, y][3]: px[x, y] = (255, 236, 150, 255)
    return img


def cogumeloMarrom():
    img, d = nova(22, 20)
    d.rectangle([9, 10, 13, 19], fill=(226, 212, 186, 255))
    chapeu(d, 11, 10, 10, 9, (130, 82, 44), pintas=False)
    d.ellipse([6, 4, 9, 7], fill=(200, 150, 100, 255)); d.ellipse([13, 3, 15, 5], fill=(200, 150, 100, 255))
    return contornar(img)


def pisoArena():
    """Chão da arena: terra escura de cogumeleira, com esporos e raizinhas."""
    random.seed(7)
    img, d = nova(64, 64)
    d.rectangle([0, 0, 63, 63], fill=(92, 64, 52, 255))
    for _ in range(70):
        x, y = random.randrange(64), random.randrange(64)
        d.point([(x, y)], fill=tom((92, 64, 52), random.choice((.8, 1.15, 1.25))))
    for _ in range(6):
        x, y = random.randrange(4, 60), random.randrange(4, 60)
        d.line([(x, y), (x + random.randint(-5, 5), y + random.randint(2, 6))], fill=(70, 46, 38, 255))
    for _ in range(5):
        x, y = random.randrange(4, 60), random.randrange(4, 60)
        d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(190, 170, 130, 255))
    return img


def cogumeloGigante(cor):
    img, d = nova(96, 150)
    d.rounded_rectangle([34, 56, 62, 148], 8, fill=(236, 226, 204, 255)); d.rectangle([54, 58, 62, 148], fill=(206, 192, 166, 255))
    d.ellipse([26, 140, 70, 149], fill=(70, 50, 40, 255))
    chapeu(d, 48, 52, 47, 48, cor)
    return contornar(img)


def iconeDourado():
    img = cogumeloIcone((236, 190, 40))
    px = img.load()
    for x, y in ((5, 4), (6, 4), (5, 5)):
        if px[x, y][3]: px[x, y] = (255, 250, 210, 255)
    return img


def peitoral():
    img, d = nova(22, 22)
    couro, cs = (150, 96, 60), (110, 68, 40)
    d.polygon([(3, 4), (8, 2), (14, 2), (19, 4), (18, 20), (4, 20)], fill=couro + (255,))
    d.rectangle([4, 16, 18, 20], fill=cs + (255,))
    chapeu(d, 11, 11, 9, 7, (214, 52, 52))         # um chapéu de cogumelo vermelho no peito, como escudo
    d.line([(3, 4), (8, 2)], fill=(232, 197, 71, 255)); d.line([(14, 2), (19, 4)], fill=(232, 197, 71, 255))
    return contornar(img)


if __name__ == '__main__':
    arvoreCogumelo(AMARELO).save(f'{O}/arvoreCogumeloY.png'); arvoreDourada().save(f'{O}/arvoreCogumeloD.png')
    cogumeloMarrom().save(f'{O}/cogumeloMarrom.png'); pisoArena().save(f'{O}/pisoArenaCogumelo.png')
    cogumeloGigante((214, 52, 52)).save(f'{O}/cogumeloGiganteV.png'); cogumeloGigante((130, 82, 44)).save(f'{O}/cogumeloGiganteM.png')
    cogumeloGigante((240, 200, 60)).save(f'{O}/cogumeloGiganteY.png')
    cogumeloIcone(AMARELO).save(f'{I}/cogumeloY.png'); iconeDourado().save(f'{I}/cogumeloDourado.png'); peitoral().save(f'{I}/peitoralCogumelo.png')
