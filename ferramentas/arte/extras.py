"""Ícones que antes eram desenhados à mão: cookie (16x16), machadinho (22x22) e moeda (12x12).

Saída: public/assets/itens/
"""
from ambiente import nova, contornar

I = 'public/assets/itens'


def cookie():
    img, d = nova(16, 16)
    massa, clara, borda, escura, gota = (222, 166, 92, 255), (244, 204, 140, 255), (204, 142, 70, 255), (170, 110, 52, 255), (84, 48, 30, 255)
    d.ellipse([1, 1, 14, 14], fill=borda); d.ellipse([2, 2, 13, 12], fill=massa)
    d.arc([2, 2, 13, 13], 20, 160, fill=escura)
    d.line([(5, 3), (8, 2)], fill=clara); d.point([(4, 4)], fill=clara)
    for x, y in ((5, 5), (9, 4), (10, 8), (5, 9), (12, 10), (8, 11), (3, 7)):   # gotas de chocolate
        d.ellipse([x, y, x + 1.6, y + 1.6], fill=gota)
    for x, y in ((7, 7), (11, 5), (6, 12)):   # migalhas claras
        d.point([(x, y)], fill=clara)
    return contornar(img)


def machadinho():
    img, d = nova(22, 22)
    cabo, cabo_c, punho = (150, 100, 56, 255), (190, 138, 82, 255), (80, 48, 30, 255)
    aco, aco_c, aco_e, fio = (150, 158, 172, 255), (196, 202, 214, 255), (98, 104, 118, 255), (240, 244, 250, 255)
    d.line([(4, 19), (11, 11)], fill=punho, width=2); d.line([(6, 17), (12, 11)], fill=cabo, width=2)
    d.line([(7, 15), (11, 11)], fill=cabo_c)
    for k in (0, 2): d.point([(4 + k, 18 - k)], fill=cabo_c)   # tiras do punho
    d.polygon([(10, 11), (13, 7), (17, 2), (21, 5), (20, 11), (15, 13)], fill=aco)
    d.polygon([(11, 10), (13, 8), (12, 7), (10, 9)], fill=aco_e)
    d.line([(17, 2), (21, 5), (20, 11)], fill=fio, width=1)
    d.line([(16, 4), (19, 7)], fill=aco_c); d.point([(14, 9)], fill=aco_c)
    d.line([(12, 12), (17, 12)], fill=aco_e)
    return contornar(img)


def moeda():
    img, d = nova(12, 12)
    ouro, claro, escuro, brilho = (232, 180, 40, 255), (250, 214, 90, 255), (200, 140, 20, 255), (255, 250, 210, 255)
    d.ellipse([0, 0, 11, 11], fill=ouro)
    d.ellipse([2, 2, 9, 9], fill=claro); d.arc([2, 2, 9, 9], 0, 180, fill=escuro)
    d.line([(5.5, 3), (5.5, 8)], fill=escuro)   # marca no meio
    d.point([(3, 3)], fill=brilho); d.point([(2, 4)], fill=brilho)
    return contornar(img)


if __name__ == '__main__':
    cookie().save(f'{I}/cookie.png'); machadinho().save(f'{I}/machadinho.png'); moeda().save(f'{I}/moeda.png')


# ---------------------------------------------------------------- peixes e comidas (16x16)
def _peixe(d, cor, clara, escura, x0=2, y0=5, comp=12, alt=6):
    d.ellipse([x0, y0, x0 + comp - 3, y0 + alt], fill=cor)
    d.polygon([(x0 + comp - 4, y0 + alt/2), (x0 + comp, y0), (x0 + comp, y0 + alt)], fill=escura)   # rabo
    d.line([(x0 + 2, y0 + 1), (x0 + comp - 6, y0 + 1)], fill=clara)
    d.line([(x0 + 2, y0 + alt - 1), (x0 + comp - 6, y0 + alt - 1)], fill=escura)
    d.point([(x0 + 2, y0 + 2)], fill=(20, 20, 28, 255))   # olho
    d.polygon([(x0 + 5, y0), (x0 + 7, y0 - 2), (x0 + 8, y0)], fill=escura)   # barbatana


def peixe():
    img, d = nova(16, 16); _peixe(d, (110, 160, 200, 255), (190, 220, 240, 255), (60, 100, 140, 255)); return contornar(img)


def peixeGrande():
    img, d = nova(16, 16); _peixe(d, (120, 140, 90, 255), (190, 205, 150, 255), (70, 85, 50, 255), 1, 4, 15, 8)
    for x in (5, 8): d.point([(x, 8)], fill=(70, 85, 50, 255))
    return contornar(img)


def peixeDourado():
    img, d = nova(16, 16); _peixe(d, (240, 190, 50, 255), (255, 240, 150, 255), (190, 120, 20, 255))
    d.point([(4, 4), (12, 3)], fill=(255, 255, 230, 255))   # brilhos
    return contornar(img)


def _prato(d):
    d.ellipse([1, 9, 14, 14], fill=(230, 226, 214, 255)); d.ellipse([3, 10, 12, 13], fill=(205, 200, 186, 255))


def peixeAssado():
    img, d = nova(16, 16); _prato(d); _peixe(d, (190, 120, 60, 255), (230, 170, 90, 255), (120, 70, 30, 255), 2, 5, 12, 6)
    for x in (5, 7, 9): d.line([(x, 6), (x - 1, 10)], fill=(90, 50, 25, 255))   # marcas da grelha
    return contornar(img)


def douradoAssado():
    img, d = nova(16, 16); _prato(d); _peixe(d, (230, 150, 40, 255), (255, 210, 110, 255), (160, 90, 20, 255), 2, 5, 12, 6)
    for x in (5, 8): d.line([(x, 6), (x - 1, 10)], fill=(120, 60, 15, 255))
    d.point([(3, 3), (13, 4), (8, 2)], fill=(255, 250, 200, 255))
    return contornar(img)


def sanduichePeixe():
    img, d = nova(16, 16)
    d.rounded_rectangle([1, 3, 14, 7], radius=2, fill=(222, 170, 96, 255)); d.line([(3, 4), (11, 4)], fill=(244, 204, 140, 255))   # pão de cima
    d.rectangle([1, 8, 14, 9], fill=(110, 180, 70, 255))                     # alface
    d.rectangle([2, 10, 13, 11], fill=(200, 130, 70, 255))                   # peixe
    d.rounded_rectangle([1, 11, 14, 14], radius=2, fill=(204, 150, 80, 255))  # pão de baixo
    return contornar(img)


def ensopado():
    img, d = nova(16, 16)
    d.ellipse([1, 6, 14, 15], fill=(120, 80, 50, 255)); d.ellipse([2, 6, 13, 10], fill=(200, 120, 60, 255))   # tigela e caldo
    d.point([(5, 8), (9, 7), (11, 9)], fill=(240, 210, 150, 255)); d.point([(7, 9)], fill=(90, 160, 70, 255))
    for x in (5, 8, 11): d.line([(x, 4), (x + 1, 1)], fill=(230, 230, 240, 180))   # vapor
    return contornar(img)


if __name__ == '__main__':
    for n, f in [('peixe', peixe), ('peixeGrande', peixeGrande), ('peixeDourado', peixeDourado), ('peixeAssado', peixeAssado),
                 ('douradoAssado', douradoAssado), ('sanduichePeixe', sanduichePeixe), ('ensopado', ensopado)]:
        f().save(f'{I}/{n}.png')
