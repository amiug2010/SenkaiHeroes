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
