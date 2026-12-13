"""Armaduras vestidas no corpo dos heróis + ícones novos das armaduras.

Os 5 heróis usam o mesmo molde de corpo (32x48 no jogo, 40x60 na arte HD), então dá para "vestir" cada peça
em cima da folha de sprites de cada um, quadro por quadro:
  - corpo (gibão, cota de malha, peitoral de cogumelo): a jaqueta do herói é repintada com as cores da peça,
    mantendo as sombras e os detalhes do desenho original (as mangas e os braços vão junto);
  - cabeça (elmos): um capacete arredondado por cima do cabelo (as pontas do cabelo podem escapar por cima);
  - pés (botas): canela e pés repintados como bota (cano, corpo e sola).
As luvas e as manoplas não precisam de folha: o jogo só troca a cor das mãos (src/entidades/HeroiSprite.js).

Saída:
  public/assets/personagens/arm_<peça>_<herói>.png  (mesmo tamanho e mesma ordem de quadros da folha do herói)
  public/assets/itens/<peça>.png                    (ícones 25x25 de todas as armaduras)

Uso (na pasta do projeto, DEPOIS do gerar_tudo.py, que refaz as folhas dos heróis):
  python3 ferramentas/arte/armaduras.py
"""
import math
import os
from PIL import Image

A = 'public/assets'
HEROIS = ['xeno', 'gatovei', 'kaiser', 'lucas', 'yone']
QL, QA, COLS, LINHAS = 40, 60, 6, 5          # quadro (arte HD), colunas e linhas da folha
# linhas da folha: 0 frente, 1 diagonal de frente, 2 lado, 3 diagonal de costas, 4 costas (todas olhando para a direita)

# cor principal da jaqueta de cada herói (serve para achar a faixa do tronco em cada quadro e de base para o brilho)
JAQUETA = {
    'xeno': [(0x2f, 0x52, 0xa0), (0x21, 0x39, 0x70)],
    'gatovei': [(0x34, 0x96, 0x60), (0x24, 0x69, 0x43)],
    'kaiser': [(0x7c, 0x50, 0xb4), (0x57, 0x38, 0x7e)],
    'lucas': [(0xc9, 0x40, 0x40), (0x8d, 0x2d, 0x2d)],
    'yone': [(0x46, 0x4a, 0x56), (0x31, 0x34, 0x3c)],
}

# rampas: [contorno, sombra, base, luz, brilho]
COURO = [(48, 28, 16), (98, 60, 32), (138, 88, 48), (176, 120, 70), (206, 154, 100)]
COURO_ESC = [(34, 20, 12), (70, 42, 22), (96, 60, 32), (124, 80, 44), (150, 104, 62)]
FERRO = [(44, 48, 58), (96, 102, 116), (142, 148, 162), (186, 192, 204), (226, 232, 242)]
COGU = [(70, 16, 18), (140, 30, 32), (190, 46, 46), (226, 82, 72), (246, 132, 116)]
CREME = (244, 234, 210)
CREME_ESC = (206, 188, 150)
OURO = (232, 190, 80)
AZUL = [(18, 32, 62), (34, 72, 138), (54, 112, 196), (98, 160, 236), (170, 210, 252)]
BRANCO = (240, 246, 255)


def lum(c):
    return .299*c[0] + .587*c[1] + .114*c[2]


def dist(a, b):
    return math.sqrt(sum((a[i] - b[i])**2 for i in range(3)))


def quadros(folha):
    for lin in range(LINHAS):
        for col in range(COLS):
            yield lin, col, folha.crop((col*QL, lin*QA, col*QL + QL, lin*QA + QA))


def opaco(px, x, y):
    return 0 <= x < QL and 0 <= y < QA and px[x, y][3] > 0


def pele_do_heroi(folha):
    """Cores da pele: o miolo do rosto no quadro de frente (sem olhos: os olhos são escuros ou azulados)."""
    q = folha.crop((0, 0, QL, QA)); px = q.load(); cores = set()
    for y in range(24, 31):
        for x in range(12, 28):
            r, g, b, a = px[x, y]
            if a and r > b + 20 and lum((r, g, b)) > 50:
                cores.add((r, g, b))
    return cores


def eh_pele(c, pele):
    return any(dist(c, p) < 26 for p in pele)


def faixa_jaqueta(px, cores):
    ys = [y for y in range(QA) for x in range(QL) if px[x, y][3] and px[x, y][:3] in cores]
    return (min(ys), max(ys)) if ys else (32, 45)


def borda(mask, x, y):
    return any((x + dx, y + dy) not in mask for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))


# ---------------------------------------------------------------- corpo
def corpo(heroi, folha, peca):
    pele = pele_do_heroi(folha)
    base_l = lum(JAQUETA[heroi][0])
    saida = Image.new('RGBA', folha.size, (0, 0, 0, 0))
    for lin, col, q in quadros(folha):
        px = q.load(); jt, jb = faixa_jaqueta(px, JAQUETA[heroi])
        mask = {(x, y) for y in range(jt, jb + 1) for x in range(QL) if px[x, y][3] and not eh_pele(px[x, y][:3], pele)}
        if not mask:
            continue
        xs = [x for x, _ in mask]; cx = (min(xs) + max(xs))/2
        frente = lin in (0, 1)
        out = Image.new('RGBA', (QL, QA), (0, 0, 0, 0)); po = out.load()
        rampa = {'gibaoCouro': COURO, 'cotaMalha': FERRO, 'peitoralCogumelo': COGU}[peca]
        for (x, y) in mask:
            c = px[x, y][:3]
            if borda(mask, x, y) and lum(c) < base_l*.75:
                i = 0
            else:
                r = lum(c)/max(1, base_l)
                i = 0 if r < .5 else 1 if r < .86 else 2 if r < 1.15 else 3 if r < 1.5 else 4
                if peca == 'cotaMalha' and 1 <= i <= 3:   # malha: anéis alternados
                    if (x + (y//2)) % 2 == 0: i = min(4, i + 1)
                    elif y % 2 == 0: i = max(1, i - 1)
            po[x, y] = rampa[i] + (255,)
        # detalhes
        cintura = [y for y in (jb - 3, jb - 2)]
        if peca in ('gibaoCouro', 'cotaMalha'):   # cinto de couro escuro (fivela dourada de frente)
            for (x, y) in mask:
                if y in cintura and not borda(mask, x, y):
                    po[x, y] = COURO_ESC[1 if y == cintura[0] else 2] + (255,)
            if frente:
                bx = round(cx + (2 if lin == 1 else 0))
                for (x, y) in ((bx, cintura[0]), (bx, cintura[1]), (bx - 1, cintura[0]), (bx - 1, cintura[1])):
                    if (x, y) in mask: po[x, y] = OURO + (255,)
        if peca == 'gibaoCouro' and frente:   # cordão do gibão
            lx = round(cx + (2 if lin == 1 else 0))
            for y in range(jt + 3, cintura[0] - 1, 2):
                if (lx, y) in mask and not borda(mask, lx, y): po[lx, y] = COURO_ESC[0] + (255,)
        if peca == 'cotaMalha':   # gola de couro
            for (x, y) in mask:
                if y == jt + (1 if lin != 4 else 0) and not borda(mask, x, y): po[x, y] = COURO[2] + (255,)
        if peca == 'peitoralCogumelo':
            # bolinhas creme do chapéu de cogumelo (posições fixas no tronco) e barra creme embaixo
            meio = jt + (jb - jt)//2 - 2
            pintas = [(-6, jt + 3), (4, jt + 4), (-1, meio), (7, meio + 2), (-8, meio + 3), (2, jb - 5)]
            if lin == 2: pintas = [(-3, jt + 3), (3, meio - 1), (-1, jb - 5)]
            for dx, y in pintas:
                x0 = round(cx + dx)
                for (x, yy) in ((x0, y), (x0 + 1, y), (x0, y + 1), (x0 + 1, y + 1)):
                    if (x, yy) in mask and not borda(mask, x, yy): po[x, yy] = CREME + (255,)
            for (x, y) in mask:
                if y >= jb - 1 and not borda(mask, x, y): po[x, y] = (CREME if y == jb - 1 else CREME_ESC) + (255,)
                if y == jt and not borda(mask, x, y) and lin != 4: po[x, y] = CREME_ESC + (255,)
        saida.alpha_composite(out, (col*QL, lin*QA))
    return saida


# ---------------------------------------------------------------- cabeça
def cabeca(heroi, folha, peca):
    """Devolve (capacete, corpo sem o cabelo que ficaria para fora do capacete)."""
    saida = Image.new('RGBA', folha.size, (0, 0, 0, 0))
    careca = folha.copy(); pc = careca.load()
    ferro = peca == 'elmoFerro'
    R = FERRO if ferro else COURO
    for lin, col, q in quadros(folha):
        px = q.load(); jt, _ = faixa_jaqueta(px, JAQUETA[heroi])
        off = jt - 32
        yf = 23 + off                                   # testa (onde o rosto começa)
        ytop = yf - 13                                  # o capacete tem o tamanho da cabeça (o cabelo fica preso dentro)
        xs = [x for x in range(QL) if px[x, yf + 7][3]]   # centro da cabeça: pelo queixo (abaixo do cabelo)
        if not xs:
            continue
        hw = 11.5; cx = (min(xs) + max(xs))/2
        costas = lin in (3, 4)
        baixo = yf + (3 if costas else 1)
        mask = set()
        for y in range(ytop, baixo + 1):
            t = min(1, (y - ytop)/max(1, yf - ytop))
            w = hw*math.sqrt(max(0, 1 - (1 - t)**2*.9)) + .5
            x0, x1 = round(cx - w), round(cx + w)
            if y > yf:   # abaixo da testa: só atrás (nuca) ou tudo nas costas
                if not costas:
                    if lin == 2: x1 = round(cx - hw*.2)          # de lado: aba da nuca (o rosto fica livre)
                    elif lin == 1: x1 = round(cx - hw*.55)
                    else: continue
            for x in range(x0, x1 + 1):
                mask.add((x, y))
        # abas de orelha do elmo de couro (de frente)
        if not ferro and lin == 0:
            for y in range(yf, yf + 4):
                for x in (round(cx - hw), round(cx - hw) + 1, round(cx + hw) - 1, round(cx + hw)):
                    mask.add((x, y))
        # o cabelo que sobraria para fora do capacete some do corpo (fica "preso" dentro dele)
        x0c, y0c = col*QL, lin*QA
        for y in range(0, QA):
            for x in range(QL):
                if (x, y) in mask or not pc[x0c + x, y0c + y][3]: continue
                if y < yf or (costas and y <= baixo) or (y < yf + 7 and abs(x - cx) > hw + 1.5):
                    pc[x0c + x, y0c + y] = (0, 0, 0, 0)
        out = Image.new('RGBA', (QL, QA), (0, 0, 0, 0)); po = out.load()
        for (x, y) in mask:
            if not (0 <= x < QL and 0 <= y < QA): continue
            if borda(mask, x, y): i = 0
            else:
                # luz de cima e da esquerda
                fx = (x - cx)/max(1, hw); fy = (y - ytop)/max(1, baixo - ytop)
                v = -fx*.6 - fy*.8 + .35
                i = 4 if v > .55 else 3 if v > .15 else 2 if v > -.35 else 1
            po[x, y] = R[i] + (255,)
        # faixa de baixo (aro) e detalhes
        for (x, y) in mask:
            if not (0 <= x < QL and 0 <= y < QA) or borda(mask, x, y): continue
            aro = y in (yf - 1, yf) if not costas else y in (baixo - 1, baixo)
            if aro: po[x, y] = (R[1] if y == (yf if not costas else baixo) else R[3]) + (255,)
        if ferro:
            for (x, y) in mask:   # rebites no aro
                if 0 <= x < QL and not borda(mask, x, y) and y == (yf - 1 if not costas else baixo - 1) and round(x - cx) % 4 == 0:
                    po[x, y] = R[4] + (255,)
            if lin in (0, 4):     # crista no meio
                for y in range(ytop + 1, (yf - 1) if lin == 0 else baixo - 1):
                    if (round(cx), y) in mask: po[round(cx), y] = R[4 if y < ytop + 5 else 3] + (255,)
            nx = {0: round(cx), 1: round(cx + hw*.45), 2: round(cx + hw) - 1}.get(lin)
            if nx is not None:    # protetor de nariz
                for y in range(yf - 1, yf + 5):
                    po[nx, y] = R[3 if y < yf + 4 else 1] + (255,)
                    if lin == 0: po[nx + 1, y] = R[1] + (255,)
                po[nx, yf + 5] = R[0] + (255,)
        else:
            for (x, y) in mask:   # costura no meio do gorro
                if 0 <= x < QL and not borda(mask, x, y) and y == ytop + (yf - ytop)//2 and (x + y) % 2 == 0:
                    po[x, y] = COURO_ESC[0] + (255,)
        saida.alpha_composite(out, (col*QL, lin*QA))
    return saida, careca


# ---------------------------------------------------------------- pés
def pes(heroi, folha, peca):
    saida = Image.new('RGBA', folha.size, (0, 0, 0, 0))
    agil = peca == 'botasAgilidade'
    R = AZUL if agil else COURO
    for lin, col, q in quadros(folha):
        px = q.load()
        mask = {(x, y) for y in range(50, QA) for x in range(QL) if px[x, y][3]}
        if not mask:
            continue
        fundo = max(y for _, y in mask)
        out = Image.new('RGBA', (QL, QA), (0, 0, 0, 0)); po = out.load()
        # cada perna separada (para a luz de cada uma)
        for (x, y) in mask:
            if borda(mask, x, y): i = 0
            elif y == fundo or y == fundo - 1 and not (x, y + 1) in mask: i = 0
            elif y in (50, 51): i = 4 if y == 50 else 3        # cano (dobra de cima)
            else:
                esq = (x - 1, y) not in mask or (x - 2, y) not in mask
                i = 3 if esq else 2
                if y == fundo - 1: i = 1                         # sola
            c = R[i]
            if agil and y in (50, 51) and i >= 3: c = BRANCO      # botas de agilidade: cano branco
            po[x, y] = c + (255,)
        if agil:   # asinha branca do lado de fora de cada bota (de lado e de frente)
            colunas = sorted({x for x, y in mask if y == 52})
            if colunas:
                for x0 in (colunas[0], colunas[-1]):
                    lado = -1 if x0 == colunas[0] else 1
                    for (x, y) in ((x0 + lado, 51), (x0 + lado, 52), (x0 + 2*lado, 50)):
                        if 0 <= x < QL: po[x, y] = BRANCO + (255,)
        saida.alpha_composite(out, (col*QL, lin*QA))
    return saida


# ---------------------------------------------------------------- ícones 25x25
def icone(desenho):
    im = Image.new('RGBA', (25, 25), (0, 0, 0, 0)); px = im.load()
    desenho(px)
    # contorno escuro de 1 pixel
    alvo = []
    for y in range(25):
        for x in range(25):
            if px[x, y][3] == 0 and any(0 <= x + dx < 25 and 0 <= y + dy < 25 and px[x + dx, y + dy][3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                alvo.append((x, y))
    for p in alvo: px[p] = (24, 18, 22, 255)
    return im


def pinta(px, x, y, c):
    if 0 <= x < 25 and 0 <= y < 25: px[x, y] = c + (255,)


def icone_elmo(R, ferro):
    def d(px):
        cx, cy, r = 12, 14, 9.5
        for y in range(3, 19):
            for x in range(2, 23):
                if (x - cx)**2/(r*r) + (y - cy)**2/((r + 1.5)**2) <= 1 and y <= 18:
                    fx, fy = (x - cx)/r, (y - 4)/14
                    v = -fx*.6 - fy*.7 + .4
                    pinta(px, x, y, R[4 if v > .6 else 3 if v > .2 else 2 if v > -.3 else 1])
        for x in range(3, 22):   # aro
            pinta(px, x, 17, R[3]); pinta(px, x, 18, R[1])
        if ferro:
            for x in range(5, 21, 4): pinta(px, x, 17, R[4])
            for y in range(5, 17): pinta(px, 12, y, R[4] if y < 9 else R[3])
            for y in range(17, 22): pinta(px, 12, y, R[3]); pinta(px, 13, y, R[1])
            for x in range(6, 19):   # viseira
                if x not in (12, 13): pinta(px, x, 13, R[0])
        else:
            for y in range(18, 22): pinta(px, 3, y, R[2]); pinta(px, 4, y, R[1]); pinta(px, 20, y, R[2]); pinta(px, 21, y, R[1])
            for x in range(5, 20, 2): pinta(px, x, 11, COURO_ESC[0])
            pinta(px, 12, 3, R[4]); pinta(px, 12, 2, R[3])
    return icone(d)


def icone_tronco(peca):
    R = {'gibaoCouro': COURO, 'cotaMalha': FERRO, 'peitoralCogumelo': COGU}[peca]
    def d(px):
        for y in range(3, 23):
            for x in range(2, 23):
                ombro = y < 9 and (x < 2 + (9 - y)//2 + 0 or x > 22 - (9 - y)//2)
                manga = (x < 6 or x > 18) and y > 14
                gola = 9 <= x <= 15 and y < 6 and abs(x - 12) < 6 - y + 3
                if ombro or manga or gola: continue
                v = -(x - 12)/10*.6 - (y - 3)/20*.6 + .35
                i = 4 if v > .6 else 3 if v > .2 else 2 if v > -.3 else 1
                if peca == 'cotaMalha' and 1 <= i <= 3:
                    if (x + y//2) % 2 == 0: i = min(4, i + 1)
                    elif y % 2 == 0: i = max(1, i - 1)
                pinta(px, x, y, R[i])
        if peca in ('gibaoCouro', 'cotaMalha'):
            for x in range(6, 19): pinta(px, x, 18, COURO_ESC[1]); pinta(px, x, 19, COURO_ESC[2])
            pinta(px, 12, 18, OURO); pinta(px, 12, 19, OURO); pinta(px, 13, 18, OURO); pinta(px, 13, 19, OURO)
        if peca == 'gibaoCouro':
            for y in range(7, 17, 2): pinta(px, 12, y, COURO_ESC[0])
        if peca == 'cotaMalha':
            for x in range(8, 17): pinta(px, x, 6, COURO[2])
        if peca == 'peitoralCogumelo':
            for (x, y) in ((7, 8), (15, 9), (11, 12), (17, 14), (6, 15), (12, 17)):
                for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)): pinta(px, x + dx, y + dy, CREME)
            for x in range(6, 19): pinta(px, x, 20, CREME); pinta(px, x, 21, CREME_ESC)
            for x in range(9, 16): pinta(px, x, 5, CREME_ESC)
    return icone(d)


def icone_luvas(R, ferro):
    def d(px):
        for lado, x0 in ((-1, 3), (1, 13)):
            for y in range(5, 21):
                for x in range(x0, x0 + 9):
                    if y < 9 and (x - x0) % 3 == 2: continue        # dedos
                    if y > 15 and (x < x0 + 1 or x > x0 + 7): continue
                    v = -(x - x0 - 4)/5*.6 - (y - 5)/16*.6 + .3
                    pinta(px, x, y, R[4 if v > .6 else 3 if v > .2 else 2 if v > -.3 else 1])
            for x in range(x0 + 1, x0 + 8): pinta(px, x, 17, R[1]); pinta(px, x, 18, R[3] if ferro else COURO_ESC[2])
            if ferro:
                for y in (9, 12, 15):
                    for x in range(x0, x0 + 9): pinta(px, x, y, R[1])
    return icone(d)


def icone_botas(R, agil):
    def d(px):
        for x0 in (3, 13):
            for y in range(4, 22):
                for x in range(x0, x0 + 6 if y < 16 else x0 + 9):
                    i = 2
                    if x == x0: i = 3
                    if y < 6: i = 4
                    if y >= 20: i = 0
                    c = R[i]
                    if agil and y < 7: c = BRANCO
                    pinta(px, x, y, c)
            if agil:
                for (x, y) in ((x0 - 1, 9), (x0 - 2, 8), (x0 - 2, 10), (x0 - 3, 9)): pinta(px, x, y, BRANCO)
    return icone(d)


def main(vestidas=False):
    # as peças vestidas eram desenhadas sobre os heróis do molde antigo (40x60); a arte nova dos heróis (herois_hd.py)
    # ainda não tem armaduras por cima, então por padrão só saem os ícones
    for h in (HEROIS if vestidas else ()):
        folha = Image.open(f'{A}/personagens/{h}.png').convert('RGBA')
        for peca, f in (('gibaoCouro', corpo), ('cotaMalha', corpo), ('peitoralCogumelo', corpo), ('botasCouro', pes)):
            f(h, folha, peca).save(f'{A}/personagens/arm_{peca}_{h}.png')
        for peca in ('elmoCouro', 'elmoFerro'):   # capacete + o corpo do herói sem o cabelo de fora (usado com o capacete)
            capacete, careca = cabeca(h, folha, peca)
            capacete.save(f'{A}/personagens/arm_{peca}_{h}.png'); careca.save(f'{A}/personagens/arm_semCabelo_{peca}_{h}.png')
    I = f'{A}/itens'
    icone_elmo(COURO, False).save(f'{I}/elmoCouro.png'); icone_elmo(FERRO, True).save(f'{I}/elmoFerro.png')
    for p in ('gibaoCouro', 'cotaMalha', 'peitoralCogumelo'): icone_tronco(p).save(f'{I}/{p}.png')
    icone_luvas(COURO, False).save(f'{I}/luvasCouro.png'); icone_luvas(FERRO, True).save(f'{I}/manoplasFerro.png')
    icone_botas(COURO, False).save(f'{I}/botasCouro.png')
    print('ok: armaduras vestidas e ícones')


if __name__ == '__main__':
    main()
