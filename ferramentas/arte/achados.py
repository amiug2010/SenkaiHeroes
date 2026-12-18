"""Ícones dos objetos das histórias dos moradores (src/sistemas/vila.js: as missões em sequência), 16x16.

rede do Pescador, saquinho de sementes da Lavradora, pipa da Criança, pacote do Mascate,
minério do Armeiro e erva-da-lua da Curandeira.
Saída: public/assets/itens/   (rodado pelo gerar_tudo.py, que deixa tudo em alta definição)
"""
from ambiente import nova, contornar

I = 'public/assets/itens'
MAD, MAD_E = (150, 104, 60), (104, 70, 40)


def redePescador():
    img, d = nova(16, 16)
    corda = (196, 170, 120)
    d.polygon([(1, 3), (14, 2), (13, 14), (2, 13)], fill=(70, 96, 110))
    for i in range(3, 14, 3):
        d.line([(1 + i, 2), (2 + i*.85, 13)], fill=corda)   # fios em pé
        d.line([(1, 2 + i*.85), (14, 2 + i*.85)], fill=corda)   # fios deitados
    d.ellipse([11, 10, 14, 13], fill=(230, 120, 60))   # boia
    return contornar(img)


def sementes():
    img, d = nova(16, 16)
    pano, pano_e = (214, 190, 140), (170, 144, 96)
    d.polygon([(3, 6), (12, 6), (14, 14), (1, 14)], fill=pano); d.line([(1, 14), (14, 14)], fill=pano_e)
    d.rectangle([5, 4, 10, 6], fill=pano_e); d.line([(5, 5), (10, 5)], fill=(150, 60, 50))   # amarra
    for x, y in ((6, 2), (8, 1), (10, 2), (7, 3)): d.point((x, y), fill=(110, 180, 70))   # sementes brotando
    d.line([(4, 9), (11, 9)], fill=pano_e)
    return contornar(img)


def pipa():
    img, d = nova(16, 16)
    d.polygon([(8, 0), (14, 6), (8, 12), (2, 6)], fill=(214, 64, 64))
    d.polygon([(8, 0), (14, 6), (8, 6)], fill=(242, 202, 72)); d.polygon([(2, 6), (8, 12), (8, 6)], fill=(242, 202, 72))
    d.line([(8, 0), (8, 12)], fill=MAD_E); d.line([(2, 6), (14, 6)], fill=MAD_E)
    d.line([(8, 12), (6, 14), (9, 15)], fill=(240, 240, 240))   # rabiola
    return contornar(img)


def pacoteMascate():
    img, d = nova(16, 16)
    d.rectangle([1, 4, 14, 14], fill=(176, 128, 78)); d.polygon([(1, 4), (4, 1), (15, 1), (14, 4)], fill=(206, 158, 104))
    d.line([(7, 1), (7, 14)], fill=(120, 60, 50)); d.line([(1, 9), (14, 9)], fill=(120, 60, 50))
    d.rectangle([6, 8, 8, 10], fill=(200, 70, 60))   # lacre
    return contornar(img)


def minerio():
    img, d = nova(16, 16)
    d.polygon([(1, 13), (3, 5), (8, 2), (14, 5), (15, 13)], fill=(112, 116, 128))
    d.polygon([(3, 5), (8, 2), (9, 6), (4, 8)], fill=(150, 154, 166))
    for p in ([(6, 10), (8, 6), (10, 10)], [(10, 12), (12, 8), (13, 12)], [(3, 12), (4, 9), (6, 12)]):
        d.polygon(p, fill=(90, 190, 240))
    d.point([(8, 7), (12, 9)], fill=(220, 250, 255))
    return contornar(img)


def ervaLua():
    img, d = nova(16, 16)
    d.line([(8, 15), (8, 5)], fill=(70, 120, 80))
    for f in ([(8, 11), (3, 8), (6, 12)], [(8, 9), (13, 6), (11, 11)], [(8, 6), (5, 2), (9, 3)], [(8, 6), (12, 2), (11, 5)]):
        d.polygon(f, fill=(170, 230, 220))
    d.ellipse([6, 3, 10, 7], fill=(236, 246, 200))   # a flor que brilha
    d.point((8, 5), fill=(255, 255, 255))
    return contornar(img)


if __name__ == '__main__':
    for nome, f in (('redePescador', redePescador), ('sementes', sementes), ('pipa', pipa), ('pacoteMascate', pacoteMascate),
                    ('minerio', minerio), ('ervaLua', ervaLua)):
        f().save(f'{I}/{nome}.png')
