"""Gera a pixel art dos equipamentos que o Erik entrega e do pilar dos chefes.

Saída:
  public/assets/itens/   adagaVenenosa.png 18x18 | adagaXeno.png 18x18 (cada mão do Xeno segura uma) | adagasDuplas.png 18x18 (ícone) | espadaEnferrujada.png 24x24 | lancaFerro.png 30x30
                         duasEspadas.png 24x24 (ícone) | espadaKaiser.png 24x24 (cada mão segura uma)
                         botasAgilidade.png 20x20
  public/assets/objetos/ pilar.png 34x60 (pilar de pedra com runas, no meio das arenas)
As armas ficam na diagonal, com o cabo embaixo à esquerda (como o machadinho), para o herói segurar pelo cabo.

Uso: python3 ferramentas/arte/equipamentos.py   (na pasta do projeto)
"""
from ambiente import nova, contornar, tom

AÇO, AÇO_CLARO, AÇO_ESCURO = (176, 184, 196), (226, 232, 240), (110, 118, 132)
MADEIRA, MADEIRA_ESCURA = (122, 82, 44), (80, 50, 28)


def lamina_diagonal(d, x0, y0, comp, larg, cor, claro, escuro):
    """Lâmina reta na diagonal (subindo para a direita), começando em (x0, y0): miolo, borda clara em cima e escura embaixo."""
    for i in range(comp):
        x, y = x0 + i, y0 - i
        d.point((x, y), fill=cor); d.point((x + 1, y), fill=cor)
        for k in range(1, larg + 1):
            d.point((x, y - k), fill=claro); d.point((x + 1 + k, y), fill=escuro)
    d.point((x0 + comp, y0 - comp), fill=claro)


def espada(ferrugem=False, cor_cabo=MADEIRA, guarda=(200, 170, 60), tam=24):
    img, d = nova(tam, tam)
    base = (150, 146, 140) if ferrugem else AÇO
    claro = (196, 190, 180) if ferrugem else AÇO_CLARO
    escuro = (100, 92, 86) if ferrugem else AÇO_ESCURO
    comp = tam - 10
    lamina_diagonal(d, 7, tam - 8, comp, 1, base, claro, escuro)
    if ferrugem:   # manchas de ferrugem na lâmina
        for x, y in ((9, tam - 10), (12, tam - 13), (13, tam - 13), (16, tam - 17), (19, tam - 20), (20, tam - 20)):
            d.point((x, y), fill=(178, 92, 40)); d.point((x, y - 1), fill=(140, 70, 34))
    # guarda (cruzada) e cabo
    for k in range(-3, 4):
        d.point((6 + k, tam - 7 + k), fill=guarda); d.point((7 + k, tam - 7 + k), fill=tom(guarda, .75))
    for i in range(4):
        d.point((5 - i, tam - 5 + i), fill=cor_cabo); d.point((6 - i, tam - 5 + i), fill=tom(cor_cabo, .7))
    d.point((1, tam - 1), fill=guarda); d.point((2, tam - 2), fill=guarda)   # pomo
    return contornar(img)


def adagaVenenosa():
    img, d = nova(18, 18)
    lamina_diagonal(d, 6, 11, 9, 1, (120, 200, 90), (190, 250, 150), (60, 130, 50))   # lâmina esverdeada
    d.point((9, 9), fill=(40, 90, 30)); d.point((12, 6), fill=(40, 90, 30))          # gotas de veneno
    for k in range(-2, 3):
        d.point((5 + k, 12 + k), fill=(90, 60, 120))
    for i in range(3):
        d.point((4 - i, 13 + i), fill=(60, 40, 70)); d.point((5 - i, 13 + i), fill=(40, 26, 50))
    d.point((1, 16), fill=(120, 230, 90))   # pedra verde no pomo
    return contornar(img)


def adagaXeno():
    """Uma das adagas duplas do Xeno (cada mão segura uma): lâmina de aço azulado, cabo enrolado em couro escuro."""
    img, d = nova(18, 18)
    lamina_diagonal(d, 6, 11, 9, 1, (168, 182, 206), (228, 236, 250), (96, 108, 136))   # aço azulado
    d.line([(8, 9), (13, 4)], fill=(120, 150, 220))                                       # sulco azul (cor do Senkai do Xeno)
    for k in range(-2, 3):                                                                # guarda curta, prateada
        d.point((5 + k, 12 + k), fill=(200, 206, 220))
    d.point((3, 10), fill=(140, 146, 164)); d.point((7, 14), fill=(140, 146, 164))
    for i in range(3):                                                                    # cabo de couro com faixas
        d.point((4 - i, 13 + i), fill=(70, 50, 40) if i % 2 == 0 else (110, 80, 60)); d.point((5 - i, 13 + i), fill=(48, 34, 28))
    d.point((1, 16), fill=(90, 140, 230)); d.point((2, 16), fill=(60, 100, 190))         # pomo com pedrinha azul
    return contornar(img)


def adagasDuplas():
    """Ícone: duas adagas cruzadas."""
    a = adagaXeno()
    img, _ = nova(18, 18)
    img.alpha_composite(a)
    img.alpha_composite(a.transpose(0))
    return img


def espadaEnferrujada():
    return espada(ferrugem=True, cor_cabo=(90, 60, 40), guarda=(140, 110, 70))


def espadaKaiser():
    return espada(cor_cabo=(110, 60, 150), guarda=(232, 197, 71))


def duasEspadas():
    """Ícone: duas espadas cruzadas."""
    a = espadaKaiser()
    img, _ = nova(24, 24)
    img.alpha_composite(a)
    img.alpha_composite(a.transpose(0))   # espelhada (FLIP_LEFT_RIGHT)
    return img


def lancaFerro():
    img, d = nova(30, 30)
    for i in range(22):   # haste comprida
        d.point((3 + i, 26 - i), fill=MADEIRA); d.point((4 + i, 26 - i), fill=MADEIRA_ESCURA)
    # ponta de ferro em forma de folha
    for i, larg in enumerate((2, 3, 3, 2, 2, 1, 1)):
        x, y = 23 + i, 7 - i
        for k in range(-larg, larg + 1):
            c = AÇO_CLARO if k < 0 else AÇO_ESCURO if k > 0 else AÇO
            d.point((x + k // 2, y + (k + 1) // 2), fill=c)
    d.point((29, 0), fill=AÇO_CLARO)
    d.rectangle([21, 8, 23, 10], fill=(90, 94, 100))   # anel que prende a ponta
    return contornar(img)


def botasAgilidade():
    img, d = nova(22, 20)
    couro, claro, escuro = (60, 140, 200), (130, 200, 240), (34, 84, 130)
    for dx in (0, 11):
        d.rectangle([1 + dx, 4, 5 + dx, 13], fill=couro); d.rectangle([1 + dx, 4, 2 + dx, 13], fill=claro)
        d.rectangle([1 + dx, 13, 9 + dx, 16], fill=escuro); d.rectangle([1 + dx, 17, 9 + dx, 18], fill=(30, 30, 40))
        d.polygon([(5 + dx, 5), (8 + dx, 1), (7 + dx, 8)], fill=(240, 240, 255))   # asinha
    return contornar(img)


def frasco(cheio=True):
    """Frasco de água de Senkai (16x18): vidro com rolha; cheio, o líquido brilha em ciano."""
    img, d = nova(16, 18)
    vidro, borda = (200, 230, 240, 120), (150, 190, 210)
    d.rectangle([6, 1, 9, 4], fill=(150, 104, 60)); d.rectangle([6, 1, 9, 1], fill=(190, 140, 90))      # rolha
    d.rectangle([5, 5, 10, 7], fill=vidro)                                                               # gargalo
    d.ellipse([1, 6, 14, 17], fill=vidro)                                                                # corpo
    if cheio:
        d.chord([2, 7, 13, 16], 0, 180, fill=(80, 220, 255)); d.rectangle([2, 11, 13, 12], fill=(80, 220, 255))
        d.point((5, 13), fill=(220, 255, 255)); d.point((9, 14), fill=(220, 255, 255)); d.point((7, 12), fill=(255, 255, 255))
    d.line([(3, 9), (3, 13)], fill=(255, 255, 255, 200))                                                 # reflexo
    d.arc([1, 6, 14, 17], 0, 360, fill=borda)
    return contornar(img)


def pilar():
    """Pilar de pedra com runas brilhantes (34x60). Tocar nele chama o chefe de novo."""
    img, d = nova(34, 60)
    pedra, claro, escuro = (128, 128, 140), (168, 168, 180), (88, 88, 100)
    d.rectangle([3, 52, 30, 59], fill=escuro); d.rectangle([3, 52, 30, 53], fill=pedra)      # base
    d.rectangle([7, 8, 26, 52], fill=pedra); d.rectangle([7, 8, 10, 52], fill=claro); d.rectangle([23, 8, 26, 52], fill=escuro)
    d.rectangle([4, 2, 29, 8], fill=pedra); d.rectangle([4, 2, 29, 3], fill=claro)             # topo
    for y in (18, 30, 42):   # runas
        d.line([(13, y), (20, y - 4)], fill=(255, 120, 90)); d.line([(13, y - 4), (20, y)], fill=(255, 120, 90))
        d.point((16, y - 2), fill=(255, 220, 170))
    d.line([(9, 36), (12, 40), (10, 44)], fill=escuro)   # rachadura
    return contornar(img)


if __name__ == '__main__':
    itens = 'public/assets/itens'
    for nome, f in [('adagaVenenosa', adagaVenenosa), ('adagaXeno', adagaXeno), ('adagasDuplas', adagasDuplas), ('espadaEnferrujada', espadaEnferrujada), ('espadaKaiser', espadaKaiser),
                    ('duasEspadas', duasEspadas), ('lancaFerro', lancaFerro), ('botasAgilidade', botasAgilidade),
                    ('frasco', frasco), ('frascoVazio', lambda: frasco(False))]:
        f().save(f'{itens}/{nome}.png')
    pilar().save('public/assets/objetos/pilar.png')
