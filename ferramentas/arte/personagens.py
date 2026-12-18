"""Gera as folhas de sprites dos 5 heróis em pixel art (quadros de 32x48).

Linhas (direções): 0 frente, 1 diagonal de frente, 2 lado, 3 diagonal de costas, 4 costas.
Todas olham para a DIREITA; o jogo espelha para a esquerda.
Colunas: 0-1 parado (respirando), 2-5 andando.
Para cada herói saem dois arquivos: <id>.png (corpo, sem mãos) e <id>_maos.png (mãos em cinza, o jogo pinta).
"""
from PIL import Image, ImageDraw
try:
    from hd import _novo as _NOVO   # imagem comum, mesmo com a arte HD ligada (veja hd.py)
except ImportError:
    _NOVO = Image.new

W, H = 32, 48
DIRECOES = ['frente', 'diag_frente', 'lado', 'diag_costas', 'costas']
QUADROS = [('parado', 0), ('parado', 1)] + [('andando', i) for i in range(4)]
CONTORNO = (26, 20, 32, 255)
MAO, MAO_S = (245, 245, 245, 255), (200, 200, 200, 255)


def tom(c, f):
    """Clareia (f > 1) ou escurece (f < 1) uma cor."""
    return tuple(max(0, min(255, round(v * f))) for v in c[:3]) + (255,)


HEROIS = {
    'xeno': dict(pele=(241, 201, 160), cabelo=(110, 68, 40), cab='franja',
                 roupa=(47, 82, 160), detalhe=(220, 232, 255), calca=(58, 58, 70), sapato=(30, 30, 40)),
    'gatovei': dict(pele=(236, 190, 150), cabelo=(120, 78, 44), cab='volumoso',
                    roupa=(52, 150, 96), detalhe=(250, 236, 150), calca=(60, 52, 80), sapato=(40, 32, 30)),
    'kaiser': dict(pele=(243, 210, 176), cabelo=(196, 152, 100), cab='espetado',
                   roupa=(124, 80, 180), detalhe=(232, 197, 71), calca=(46, 42, 68), sapato=(90, 58, 30)),
    'lucas': dict(pele=(150, 98, 64), cabelo=(24, 20, 22), cab='espetado',
                  roupa=(201, 64, 64), detalhe=(240, 224, 208), calca=(52, 64, 90), sapato=(42, 29, 23)),
    'yone': dict(pele=(201, 150, 110), cabelo=(30, 22, 20), cab='enrolado', largo=True,
                 roupa=(70, 74, 86), detalhe=(196, 60, 60), calca=(40, 42, 50), sapato=(24, 22, 26)),
}


MORADORES = {
    'robson': dict(pele=(201, 140, 96), cabelo=(58, 42, 30), cab='careca', largo=3, armadura=True, oy=-5, th=15,   # alto, forte e careca
                   roupa=(150, 158, 172), detalhe=(170, 40, 40), calca=(92, 98, 112), sapato=(60, 62, 72)),
    'erik': dict(pele=(241, 201, 160), cabelo=(107, 68, 35), cab='capuz', capuz=(63, 107, 42), barba=True, arco=True,
                 roupa=(82, 128, 52), detalhe=(138, 90, 43), calca=(74, 58, 40), sapato=(58, 42, 30)),
    'pescador': dict(pele=(224, 176, 136), cabelo=(154, 154, 154), cab='chapeu', barba=True,
                     roupa=(63, 127, 160), detalhe=(232, 224, 200), calca=(107, 90, 64), sapato=(58, 42, 30)),
    'lavradora': dict(pele=(241, 201, 160), cabelo=(107, 59, 31), cab='coque', vestido=True,
                      roupa=(192, 96, 58), detalhe=(246, 231, 200), calca=(150, 72, 44), sapato=(90, 58, 30)),
    'crianca': dict(pele=(241, 201, 160), cabelo=(74, 46, 23), cab='curto', oy=6, th=7,
                    roupa=(232, 197, 71), detalhe=(255, 255, 255), calca=(63, 111, 176), sapato=(42, 29, 23)),
    # encapuzado misterioso: manto e capuz pretos, rosto sempre na sombra (sem olhos nem boca)
    'encapuzado': dict(pele=(22, 18, 26), cabelo=(20, 18, 24), cab='capuz', capuz=(30, 27, 36), vestido=True, sem_rosto=True,
                       roupa=(34, 31, 40), detalhe=(58, 50, 70), calca=(26, 24, 30), sapato=(16, 14, 18)),
    # cientista do laboratório (o homem quase morto): jaleco branco rasgado, cabelo grisalho
    'cientista': dict(pele=(214, 180, 150), cabelo=(150, 150, 156), cab='curto', barba=True,
                      roupa=(226, 228, 224), detalhe=(150, 40, 40), calca=(60, 64, 76), sapato=(34, 30, 30)),
    'vendedor': dict(pele=(232, 185, 143), cabelo=(42, 29, 23), cab='bone', bone_cor=(138, 79, 156),
                     roupa=(106, 143, 60), detalhe=(232, 224, 200), calca=(58, 63, 79), sapato=(42, 29, 23)),
    # lojas da vila: a armadureira (avental de ferreiro) e o mascate (viajante com chapéu)
    'armadureira': dict(pele=(201, 150, 110), cabelo=(160, 60, 40), cab='coque', vestido=True,
                        roupa=(90, 90, 104), detalhe=(120, 80, 50), calca=(70, 60, 56), sapato=(42, 29, 23)),
    'mascate': dict(pele=(224, 176, 136), cabelo=(60, 44, 30), cab='chapeu', barba=True,
                    roupa=(150, 60, 90), detalhe=(232, 197, 71), calca=(70, 64, 58), sapato=(58, 42, 30)),
    # curandeira da vila: trata ferida grave (de graça)
    'curandeira': dict(pele=(224, 176, 136), cabelo=(200, 200, 206), cab='coque', vestido=True,
                       roupa=(240, 240, 232), detalhe=(70, 160, 110), calca=(90, 150, 110), sapato=(60, 50, 44)),
    # ----- arco 2: Reino dos Cogumelos -----
    # os trigêmeos Cogumelo (iguais: chapéu vermelho de pintas brancas; muda só o colete)
    'cogumelo1': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(214, 52, 52), oy=3, th=9,
                  roupa=(60, 110, 200), detalhe=(232, 197, 71), calca=(240, 236, 224), sapato=(120, 72, 40)),
    'cogumelo2': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(214, 52, 52), oy=3, th=9,
                  roupa=(60, 160, 90), detalhe=(232, 197, 71), calca=(240, 236, 224), sapato=(120, 72, 40)),
    'cogumelo3': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(214, 52, 52), oy=3, th=9,
                  roupa=(232, 170, 50), detalhe=(60, 110, 200), calca=(240, 236, 224), sapato=(120, 72, 40)),
    'cogumeloCurandeiro': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(70, 170, 110), oy=3, th=9,
                           roupa=(240, 240, 232), detalhe=(214, 52, 52), calca=(200, 200, 200), sapato=(90, 70, 60)),
    'cogumeloArmeiro': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(90, 90, 104), pinta=(200, 200, 210), oy=3, th=9,
                        roupa=(120, 80, 50), detalhe=(232, 197, 71), calca=(70, 60, 56), sapato=(42, 29, 23)),
    'cogumeloArmadureira': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(160, 60, 40), oy=3, th=9, vestido=True,
                            roupa=(90, 90, 104), detalhe=(232, 197, 71), calca=(70, 60, 56), sapato=(42, 29, 23)),
    'cogumeloMascate': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(150, 60, 150), oy=3, th=9,
                        roupa=(150, 60, 90), detalhe=(232, 197, 71), calca=(70, 64, 58), sapato=(58, 42, 30)),
    'cogumeloQuitandeira': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(240, 170, 40), oy=3, th=9, vestido=True,
                            roupa=(192, 96, 58), detalhe=(246, 231, 200), calca=(150, 72, 44), sapato=(90, 58, 30)),
    'cogumeloIdosa': dict(pele=(240, 214, 186), cabelo=(240, 214, 186), cab='cogumelo', cap=(130, 90, 170), oy=4, th=8, vestido=True,
                      roupa=(110, 80, 120), detalhe=(220, 210, 190), calca=(80, 60, 90), sapato=(60, 50, 44)),
    'cogumeloCidadao1': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(60, 110, 200), oy=3, th=9,
                         roupa=(214, 120, 60), detalhe=(250, 240, 220), calca=(240, 236, 224), sapato=(120, 72, 40)),
    'cogumeloCidadao2': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(240, 200, 60), pinta=(214, 52, 52), oy=3, th=9, vestido=True,
                         roupa=(200, 90, 140), detalhe=(250, 240, 220), calca=(240, 236, 224), sapato=(120, 72, 40)),
    # segredo do reino: o Cogumelo Raivoso (de peitoral de cogumelo reforçado) e os mini cogumelos que ele chama
    'cogumeloRaivoso': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(120, 60, 40), pinta=(232, 197, 71), oy=3, th=9, olho=(200, 30, 30),
                        roupa=(150, 96, 60), detalhe=(214, 52, 52), calca=(90, 60, 44), sapato=(52, 36, 28)),
    'miniCogumelo': dict(pele=(250, 226, 196), cabelo=(250, 226, 196), cab='cogumelo', cap=(130, 82, 44), oy=3, th=9, olho=(200, 30, 30),
                     roupa=(110, 70, 44), detalhe=(232, 197, 71), calca=(90, 60, 44), sapato=(52, 36, 28)),
    # guardas do museu: híbridos de humano com puma e com lobo
    'guardaPuma': dict(pele=(40, 36, 44), cabelo=(40, 36, 44), cab='puma', focinho=(70, 64, 74), olho=(230, 200, 60),
                       roupa=(60, 70, 110), detalhe=(232, 197, 71), calca=(40, 44, 64), sapato=(30, 30, 40), vestido=True),
    'guardaLobo': dict(pele=(176, 180, 190), cabelo=(176, 180, 190), cab='lobo', capuz=(22, 18, 26), focinho=(236, 236, 240), olho=(220, 40, 50),
                       roupa=(30, 26, 36), detalhe=(160, 30, 40), calca=(26, 24, 30), sapato=(16, 14, 18), largo=1),
    # invasores do museu (encapuzados como "Aquele Cara Lá")
    'invasorPunho': dict(pele=(30, 26, 34), cabelo=(20, 18, 24), cab='capuz', capuz=(24, 20, 28), sem_rosto=True, largo=1,
                         roupa=(30, 26, 34), detalhe=(170, 40, 40), calca=(40, 30, 32), sapato=(20, 16, 18)),
    'invasorKatana': dict(pele=(30, 26, 34), cabelo=(20, 18, 24), cab='capuz', capuz=(24, 20, 28), sem_rosto=True,
                          roupa=(30, 26, 34), detalhe=(70, 100, 190), calca=(24, 26, 40), sapato=(16, 14, 18)),
    'invasorArqueiro': dict(pele=(30, 26, 34), cabelo=(20, 18, 24), cab='capuz', capuz=(24, 20, 28), sem_rosto=True, arco=True,
                            roupa=(30, 26, 34), detalhe=(60, 140, 70), calca=(30, 36, 28), sapato=(20, 18, 16)),
    # festival da vila: quem cuida de cada atração
    'taverneiro': dict(pele=(224, 176, 136), cabelo=(90, 60, 40), cab='curto', barba=True, largo=True,
                       roupa=(240, 236, 224), detalhe=(150, 96, 52), calca=(80, 60, 44), sapato=(42, 29, 23)),
    'atiradora': dict(pele=(241, 201, 160), cabelo=(220, 170, 70), cab='coque',
                      roupa=(60, 120, 80), detalhe=(232, 197, 71), calca=(70, 64, 58), sapato=(42, 29, 23)),
    'marreteiro': dict(pele=(201, 140, 96), cabelo=(40, 30, 24), cab='faixa', largo=True,
                       roupa=(200, 80, 60), detalhe=(240, 236, 224), calca=(60, 64, 76), sapato=(42, 29, 23)),
    'juiz': dict(pele=(150, 98, 64), cabelo=(30, 24, 22), cab='bone', bone_cor=(30, 30, 30),
                 roupa=(240, 240, 240), detalhe=(30, 30, 30), calca=(30, 30, 36), sapato=(20, 20, 24)),
    # lutadores de boxe (adversários do Lucas no festival)
    # Villager Gordão: lutador de sumô (sem camisa, faixa "mawashi" na cintura, coque no alto da cabeça)
    'boxeador1': dict(pele=(224, 176, 136), cabelo=(24, 20, 22), cab='coque', largo=3, th=13, oy=-1, regata=True,
                      roupa=(224, 176, 136), detalhe=(240, 236, 224), calca=(240, 236, 224), sapato=(224, 176, 136)),
    'boxeador2': dict(pele=(201, 150, 110), cabelo=(24, 20, 22), cab='espetado', largo=True,
                      roupa=(220, 60, 60), detalhe=(250, 220, 90), calca=(220, 60, 60), sapato=(30, 30, 30)),
    'boxeador3': dict(pele=(150, 98, 64), cabelo=(20, 18, 18), cab='faixa', largo=2, th=13, oy=-2,
                      roupa=(30, 30, 36), detalhe=(232, 197, 71), calca=(30, 30, 36), sapato=(232, 197, 71)),
    # ----- 2ª temporada -----
    # Erik, o arqueiro, agora sem o capuz (mesma capa escura com detalhes verdes, cabelo castanho e barba)
    'erikSemCapuz': dict(pele=(232, 190, 150), cabelo=(86, 56, 34), cab='curto', barba=True, arco=True,
                         roupa=(40, 36, 44), detalhe=(60, 140, 70), calca=(34, 40, 30), sapato=(24, 20, 18)),
    # canibais da aldeia: sem camisa, pintura vermelha, tanga e cabelo em cuia; o cacique usa cocar e a máscara branca
    'canibal': dict(pele=(168, 108, 70), cabelo=(22, 18, 18), cab='tigela', regata=True, tanga=(96, 62, 30),
                    roupa=(168, 108, 70), detalhe=(196, 40, 40), calca=(168, 108, 70), sapato=(150, 96, 62)),
    'cacique': dict(pele=(160, 102, 66), cabelo=(22, 18, 18), cab='cocar', regata=True, tanga=(120, 40, 40), mascara=True, sem_rosto=True, largo=1,
                    roupa=(160, 102, 66), detalhe=(196, 40, 40), calca=(160, 102, 66), sapato=(140, 90, 58)),
    # o Yone depois do acordo com o Litch: um chifre no lado direito da cabeça (só serve para gerar a peça
    # personagens/chifreYone.png: a diferença entre esta folha e a do Yone; veja gerar_chifre no fim do arquivo)
    'yoneChifre': dict(pele=(201, 150, 110), cabelo=(30, 22, 20), cab='enrolado', largo=True, chifre=True,
                       roupa=(70, 74, 86), detalhe=(196, 60, 60), calca=(40, 42, 50), sapato=(24, 22, 26)),
    # Litch: a entidade demoníaca (pele vermelha escura, chifres grandes, manto preto, olhos amarelos)
    'litch': dict(pele=(120, 24, 32), cabelo=(34, 12, 16), cab='litch', vestido=True, largo=2, th=13, oy=-2, olho=(255, 210, 60),
                  roupa=(26, 16, 22), detalhe=(210, 40, 40), calca=(22, 12, 16), sapato=(14, 8, 10)),
}
TODOS = {**HEROIS, **MORADORES}


def contornar(img):
    px = img.load(); alvo = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < W and 0 <= ny < H and px[nx, ny][3] > 0 and px[nx, ny] != CONTORNO:
                        alvo.append((x, y)); break
    for p in alvo:
        px[p] = CONTORNO
    return img


def cabelo(d, v, direcao, topo):
    """Desenha o cabelo por cima da cabeça. Cada estilo tem um contorno próprio no topo."""
    c, cl, ce = v['cabelo'] + (255,), tom(v['cabelo'], 1.45), tom(v['cabelo'], .7)
    costas = direcao in ('costas', 'diag_costas')
    gira = {'frente': 0, 'diag_frente': 1, 'lado': 2, 'diag_costas': 1, 'costas': 0}[direcao]
    # touca de cabelo (base comum)
    if v['cab'] == 'capuz':
        c = cl = ce = v.get('capuz', v['roupa']) + (255,)
    if v['cab'] == 'careca':   # sem cabelo: a cabeça redonda aparece, com brilho no alto, sombra na nuca e sobrancelhas grossas
        d.arc([7, topo + 1, 24, topo + 19], 200, 330, fill=tom(v['pele'], 1.12))
        d.line([(11, topo + 3), (15, topo + 2)], fill=tom(v['pele'], 1.3)); d.point([(10, topo + 4)], fill=tom(v['pele'], 1.2))
        if costas: d.arc([7, topo + 1, 24, topo + 19], 30, 150, fill=tom(v['pele'], .82))
        elif direcao == 'frente': d.line([(10, topo + 10), (13, topo + 10)], fill=c); d.line([(18, topo + 10), (21, topo + 10)], fill=c)
        elif direcao == 'diag_frente': d.line([(13, topo + 10), (16, topo + 10)], fill=c); d.line([(20, topo + 10), (22, topo + 10)], fill=c)
        elif direcao == 'lado': d.line([(19, topo + 10), (22, topo + 10)], fill=c)
        return
    d.ellipse([6, topo, 25, topo + 12], fill=c)
    if v['cab'] == 'capuz':
        pass
    elif direcao == 'costas':
        d.ellipse([7, topo + 2, 24, topo + 18], fill=c)
    elif direcao == 'diag_costas':
        d.ellipse([7, topo + 2, 22, topo + 18], fill=c)
    elif direcao == 'lado':
        d.rectangle([7, topo + 6, 14, topo + 16], fill=c)
    elif direcao == 'diag_frente':
        d.rectangle([7, topo + 6, 9, topo + 14], fill=c)
    e = v['cab']
    if e == 'espetado':
        pts = [(5, topo + 9), (6, topo - 1), (10, topo + 3), (12, topo - 4), (16, topo + 1), (19, topo - 3), (22, topo + 3), (26, topo), (26, topo + 9)]
        d.polygon([(x + (gira if x > 15 else 0), y) for x, y in pts], fill=c)
        d.line([(10, topo + 2), (14, topo)], fill=cl)
        if not costas and direcao != 'lado':
            d.polygon([(8 + gira, topo + 7), (10 + gira, topo + 12), (13 + gira, topo + 7)], fill=c)
            d.polygon([(17 + gira, topo + 7), (20 + gira, topo + 11), (22 + gira, topo + 7)], fill=c)
    elif e == 'volumoso':  # cabelo grande e rebelde, pontas para cima e para os lados
        pts = [(3, topo + 12), (1, topo + 4), (6, topo + 3), (4, topo - 5), (10, topo - 1), (11, topo - 8), (16, topo - 3),
               (20, topo - 9), (22, topo - 2), (28, topo - 5), (26, topo + 3), (30, topo + 5), (27, topo + 11)]
        d.polygon(pts, fill=c)
        d.line([(9, topo - 1), (13, topo - 4)], fill=cl); d.line([(19, topo - 4), (21, topo - 1)], fill=cl)
        if not costas and direcao != 'lado':
            d.polygon([(9 + gira, topo + 7), (12 + gira, topo + 12), (15 + gira, topo + 7)], fill=c)
            d.polygon([(16 + gira, topo + 7), (18 + gira, topo + 10), (21 + gira, topo + 7)], fill=c)
    elif e == 'franja':  # franja de anime cobrindo a testa, mechas descendo nas laterais
        d.ellipse([5, topo - 1, 26, topo + 11], fill=c)
        d.line([(9, topo + 1), (15, topo - 1)], fill=cl)
        if not costas:
            base = 7 + gira
            mechas = [(base, 4), (base + 4, 6), (base + 8, 5), (base + 12, 6)] if direcao != 'lado' else [(15, 5), (19, 6)]
            for x, comp in mechas:
                d.polygon([(x, topo + 8), (x + 5, topo + 8), (x + 2, topo + 8 + comp)], fill=c)
            if direcao != 'lado':
                d.rectangle([6, topo + 6, 8, topo + 17], fill=c)       # mecha lateral esquerda
            d.rectangle([23 if direcao == 'frente' else 24, topo + 6, 25, topo + 15], fill=ce if direcao != 'frente' else c)
        else:
            d.rectangle([7, topo + 14, 24, topo + 19], fill=c)  # nuca
    elif e == 'curto':
        if not costas and direcao != 'lado':
            d.polygon([(8 + gira, topo + 6), (11 + gira, topo + 10), (14 + gira, topo + 6)], fill=c)
            d.polygon([(15 + gira, topo + 6), (18 + gira, topo + 9), (22 + gira, topo + 6)], fill=c)
        d.line([(10, topo + 2), (14, topo + 1)], fill=cl)
    elif e == 'coque':
        d.ellipse([11, topo - 7, 20, topo + 2], fill=c); d.point([(14, topo - 5)], fill=cl)
        if not costas and direcao != 'lado':
            d.rectangle([6, topo + 6, 8, topo + 15], fill=c)
            d.polygon([(9 + gira, topo + 6), (16 + gira, topo + 6), (11 + gira, topo + 9)], fill=c)
        if costas:
            d.rectangle([8, topo + 14, 23, topo + 17], fill=c)
    elif e == 'faixa':
        if not costas and direcao != 'lado':
            d.polygon([(9 + gira, topo + 6), (12 + gira, topo + 9), (15 + gira, topo + 6)], fill=c)
        faixa = v.get('faixa_cor', (217, 74, 58)) + (255,)
        d.rectangle([6, topo + 5, 25, topo + 7], fill=faixa)
        if costas or direcao == 'lado':
            d.polygon([(8, topo + 6), (4, topo + 12), (7, topo + 12)], fill=faixa)
    elif e == 'bone':
        bone = v.get('bone_cor', (138, 79, 156)) + (255,)
        d.ellipse([6, topo - 1, 25, topo + 9], fill=bone)
        d.line([(11, topo + 1), (16, topo)], fill=tom(bone, 1.3))
        aba = {'frente': [8, topo + 6, 23, topo + 9], 'diag_frente': [13, topo + 6, 27, topo + 9], 'lado': [19, topo + 6, 30, topo + 8]}.get(direcao)
        if aba: d.ellipse(aba, fill=tom(bone, .75))
    elif e == 'chapeu':
        palha, palha_s = (217, 180, 90, 255), (176, 140, 64, 255)
        d.ellipse([1, topo + 2, 30, topo + 10], fill=palha)
        d.ellipse([1, topo + 6, 30, topo + 10], fill=palha_s) if costas else None
        d.rectangle([8, topo - 4, 23, topo + 5], fill=palha)
        d.ellipse([8, topo - 6, 23, topo - 1], fill=palha)
        d.rectangle([8, topo + 2, 23, topo + 4], fill=(168, 66, 58, 255))
        d.line([(10, topo - 3), (14, topo - 4)], fill=(240, 214, 140, 255))
    elif e == 'capuz':
        capuz = v.get('capuz', v['roupa']); cap, cap_s = capuz + (255,), tom(capuz, .72)
        d.ellipse([5, topo - 1, 26, topo + 20], fill=cap)
        d.polygon([(8, topo + 2), (2, topo - 6), (12, topo)], fill=cap)          # ponta do capuz
        if direcao == 'frente':
            d.ellipse([9, topo + 6, 22, topo + 20], fill=v['pele'] + (255,))
        elif direcao == 'diag_frente':
            d.ellipse([12, topo + 6, 24, topo + 20], fill=v['pele'] + (255,))
        elif direcao == 'lado':
            d.ellipse([16, topo + 6, 25, topo + 20], fill=v['pele'] + (255,))
        d.arc([5, topo - 1, 26, topo + 20], 200, 340, fill=cap_s)
        if not v.get('sem_rosto'):  # pena (só o Erik; o encapuzado não tem enfeite)
            d.polygon([(22, topo + 2), (27, topo - 7), (24, topo + 4)], fill=(217, 74, 58, 255))
    elif e == 'cogumelo':  # Cogumelo: chapéu de cogumelo grande, com pintas
        cap = v.get('cap', (214, 52, 52)) + (255,); cs_ = tom(v.get('cap', (214, 52, 52)), .72); pinta = v.get('pinta', (250, 248, 240)) + (255,)
        d.ellipse([1, topo - 7, 30, topo + 12], fill=cap)
        d.arc([1, topo - 7, 30, topo + 12], 20, 160, fill=cs_)
        sh = {'frente': 0, 'diag_frente': 2, 'lado': 4, 'diag_costas': -2, 'costas': 0}[direcao]
        for x, y, r in ((9 + sh, -2, 3), (19 + sh, -3, 3), (14 + sh, 4, 2), (4 + sh, 4, 2), (25 + sh, 3, 2)):
            if 2 <= x <= 29: d.ellipse([x - r, topo + y - r, x + r, topo + y + r], fill=pinta)
    elif e in ('puma', 'lobo'):  # cabeça de animal (guardas híbridos): orelhas, pelo e focinho
        pelo, pl, pe_ = v['pele'] + (255,), tom(v['pele'], 1.2), tom(v['pele'], .7)
        if e == 'lobo':  # orelhas pontudas e capuz negro (estilo "a Morte")
            capa = v.get('capuz', (26, 22, 30)) + (255,)
            d.ellipse([3, topo - 2, 28, topo + 22], fill=capa)
            for ox in (6, 18):   # orelhas de lobo: base larga, ponta inclinada para fora
                tip = ox + (1 if ox < 15 else 6)
                d.polygon([(ox, topo + 5), (tip, topo - 6), (ox + 7, topo + 5)], fill=pelo)
                d.polygon([(ox + 2, topo + 4), (tip, topo - 3), (ox + 5, topo + 4)], fill=pe_)
            if not costas:
                d.ellipse([8, topo + 2, 23, topo + 18], fill=pelo)
        else:            # puma: orelhas triangulares com ponta escura, cabeça mais estreita
            for ox in (7, 18):
                d.polygon([(ox, topo + 4), (ox + 3, topo - 5), (ox + 6, topo + 4)], fill=pelo)
                d.polygon([(ox + 2, topo - 2), (ox + 3, topo - 5), (ox + 4, topo - 2)], fill=tom(v['pele'], .45))
            d.ellipse([7, topo, 24, topo + 18], fill=pelo)
            if not costas: d.ellipse([9, topo + 4, 22, topo + 12], fill=pl)
        if not costas:  # focinho mais claro
            fx = {'frente': 12, 'diag_frente': 15, 'lado': 19}.get(direcao, 12)
            d.ellipse([fx, topo + 12, fx + 8 + (2 if e == 'lobo' else 0), topo + 19], fill=v.get('focinho', (236, 228, 214)) + (255,))
            d.point([(fx + 4 + (1 if e == 'lobo' else 0), topo + 13)], fill=CONTORNO)
            olho = v.get('olho', (30, 30, 30)) + (255,)   # olhos por cima do pelo
            for ex in {'frente': (11, 18), 'diag_frente': (14, 20), 'lado': (20,)}.get(direcao, ()):
                d.rectangle([ex, topo + 8, ex + 1, topo + 10], fill=olho); d.point([(ex, topo + 8)], fill=(255, 255, 255, 255))
            if e == 'puma':
                for ex in {'frente': (11, 18), 'diag_frente': (14, 20), 'lado': (20,)}.get(direcao, ()):
                    d.line([(ex, topo + 11), (ex, topo + 13)], fill=tom(v['pele'], .5))   # "lágrima" escura do puma
    elif e in ('tigela', 'cocar'):  # cabelo em cuia (franja reta); o cocar põe penas por cima
        d.ellipse([5, topo - 1, 26, topo + 10], fill=c)
        if not costas and direcao != 'lado':
            d.rectangle([7, topo + 5, 24, topo + 8], fill=c)
        elif direcao == 'lado':
            d.rectangle([6, topo + 4, 15, topo + 14], fill=c); d.rectangle([16, topo + 5, 25, topo + 7], fill=c)
        else:
            d.rectangle([6, topo + 6, 25, topo + 15], fill=c)
        d.line([(10, topo + 1), (15, topo)], fill=cl)
        if e == 'cocar':
            penas = [(196, 40, 40), (240, 200, 60), (240, 240, 232), (196, 40, 40), (60, 120, 200), (240, 200, 60), (196, 40, 40)]
            for k, cor in enumerate(penas):
                a = -1.2 + k * .4; bx = 15.5 + k * 2.6 - 8
                tx, ty = 15.5 + (bx - 15.5) * 1.9, topo - 10 - (3 - abs(k - 3)) * 1.5
                d.polygon([(bx - 1.5, topo + 2), (tx, ty), (bx + 1.5, topo + 2)], fill=cor + (255,))
            d.rectangle([5, topo + 1, 26, topo + 3], fill=(232, 197, 71, 255))
    elif e == 'litch':  # cabelo escuro e dois chifres grandes, curvos
        d.ellipse([6, topo - 1, 25, topo + 9], fill=c)
        osso, osso_s = (226, 214, 190, 255), (150, 136, 116, 255)
        for lado in (-1, 1):
            bx = 9 if lado < 0 else 22
            pts = [(bx - 2, topo + 3), (bx + 2, topo + 2), (bx + lado * 3, topo - 5), (bx + lado * 8, topo - 12), (bx + lado * 5, topo - 4)]
            d.polygon(pts, fill=osso); d.line([(bx + lado * 3, topo - 5), (bx + lado * 8, topo - 12)], fill=osso_s)
    elif e == 'enrolado':  # cachos: vários círculos pequenos
        for x, y in [(6, 2), (10, -1), (15, -2), (20, -1), (24, 2), (5, 7), (25, 7), (8, 3), (13, 2), (18, 2), (22, 4)]:
            d.ellipse([x - 3, topo + y - 3, x + 3, topo + y + 3], fill=c)
        for x, y in [(9, -1), (15, -3), (21, 0)]:
            d.point([(x, topo + y)], fill=cl); d.point([(x + 1, topo + y)], fill=cl)
        if costas:
            for x, y in [(7, 12), (12, 15), (18, 15), (23, 12), (10, 9), (20, 9)]:
                d.ellipse([x - 3, topo + y - 3, x + 3, topo + y + 3], fill=c)
        elif direcao == 'lado':
            for x, y in [(8, 11), (11, 14), (13, 9)]:
                d.ellipse([x - 3, topo + y - 3, x + 3, topo + y + 3], fill=c)
        else:
            for x, y in [(7 + gira, 8), (11 + gira, 7), (16 + gira, 7), (21 + gira, 8)]:
                d.ellipse([x - 2, topo + y - 2, x + 2, topo + y + 2], fill=c)


def rosto(d, v, direcao, topo):
    pele, ps = v['pele'] + (255,), tom(v['pele'], .82)
    olho, br = (v['olho'] + (255,)) if v.get('olho') else CONTORNO, (255, 255, 255, 255)
    if direcao == 'frente':
        d.point([(22, topo + 15), (23, topo + 15)], fill=ps)
        for ex in (11, 18):
            d.rectangle([ex, topo + 11, ex + 1, topo + 13], fill=olho); d.point([(ex, topo + 11)], fill=br)
        d.line([(15, topo + 16), (16, topo + 16)], fill=tom(v['pele'], .7))
    elif direcao == 'diag_frente':
        d.line([(8, topo + 13), (8, topo + 16)], fill=ps)
        for ex in (14, 20):
            d.rectangle([ex, topo + 11, ex + 1, topo + 13], fill=olho); d.point([(ex, topo + 11)], fill=br)
        d.line([(18, topo + 16), (19, topo + 16)], fill=tom(v['pele'], .7))
        d.point([(24, topo + 13)], fill=pele)
    elif direcao == 'lado':
        d.rectangle([20, topo + 11, 21, topo + 13], fill=olho); d.point([(20, topo + 11)], fill=br)
        d.point([(25, topo + 13)], fill=pele)
        d.rectangle([14, topo + 12, 15, topo + 14], fill=ps)  # orelha
        d.line([(22, topo + 16), (23, topo + 16)], fill=tom(v['pele'], .7))
    elif direcao == 'diag_costas':
        d.rectangle([22, topo + 11, 23, topo + 14], fill=ps)  # orelha aparecendo


def quadro(v, direcao, anim, i):
    corpo = Image.new('RGBA', (W, H), (0, 0, 0, 0)); maos = corpo.copy()
    d, m = ImageDraw.Draw(corpo), ImageDraw.Draw(maos)
    if anim == 'parado':
        bob, pe_e, pe_d, braco = (0, 0, 0, 0) if i == 0 else (1, 0, 0, 0)
    else:
        bob, pe_e, pe_d, braco = [(0, 2, 0, 1), (1, 0, 0, 0), (0, 0, 2, -1), (1, 0, 0, 0)][i]
    largo = int(v.get('largo', 0))
    oy, th = v.get('oy', 0), v.get('th', 11)          # oy: desce o corpo (criança); th: altura do tronco
    pe_topo = 25 + oy + th + 1
    roupa, rs, rl = v['roupa'] + (255,), tom(v['roupa'], .7), tom(v['roupa'], 1.25)
    det, calca, cs, sap = v['detalhe'] + (255,), v['calca'] + (255,), tom(v['calca'], .7), v['sapato'] + (255,)
    pele, ps = v['pele'] + (255,), tom(v['pele'], .82)
    topo, t = 6 + bob + oy, 25 + bob + oy
    braco_cor = pele if v.get('regata') else None

    # ---------- pernas ----------
    if direcao == 'lado':
        passo = [(3, -3), (0, 0), (-3, 3), (0, 0)][i] if anim == 'andando' else (0, 0)
        for dx, cor in ((passo[1], cs), (passo[0], calca)):
            d.rectangle([14 + dx, pe_topo, 17 + dx + largo, 42], fill=cor)
            d.rectangle([14 + dx, 43, 19 + dx + largo, 44], fill=sap)   # (o pé acompanha a perna larga)
    else:
        diag = direcao in ('diag_frente', 'diag_costas')
        for x0, lev, lado in ((11 + diag, pe_e, -1), (17 + diag, pe_d, 1)):
            d.rectangle([x0 - largo * (lado < 0), pe_topo, x0 + 3 + largo * (lado > 0), 42 - lev], fill=calca)
            d.rectangle([x0 + 2, pe_topo, x0 + 3, 42 - lev], fill=cs)
            bico = 1 if (diag and direcao == 'diag_frente') else 0
            d.rectangle([x0 - (lado < 0), 43 - lev, x0 + 3 + (lado > 0) + bico, 44 - lev], fill=sap)

    # ---------- tronco e braços ----------
    x0, x1 = 10 - largo, 21 + largo
    def mao(x, y):
        k = min(largo, 2)
        m.rectangle([x, y, x + 2 + k, y + 2 + k], fill=MAO); m.point([(x + 2 + k, y + 2 + k)], fill=MAO_S)
    if direcao == 'lado':
        d.rectangle([12 - largo, t, 20 + largo, t + th], fill=roupa)
        d.rectangle([12 - largo, t, 13 - largo, t + th], fill=rs)
        d.rectangle([18 + largo, t + 1, 20 + largo, t + 6], fill=det)
        d.rectangle([12 - largo, t + th - 2, 20 + largo, t + th - 1], fill=rs)
        d.rectangle([13 - braco, t + 2, 15 - braco + largo, t + 8], fill=braco_cor and ps or rs)   # braço de trás
        d.rectangle([13 - braco, t + 9, 15 - braco, t + 10], fill=ps)
        d.rectangle([15 + braco, t + 2, 17 + braco + largo, t + 8], fill=braco_cor or rl)  # braço da frente
        if v.get('armadura'):   # de lado, com armadura (Robson): tabardo na frente, cinto, ombreira e braço de aço por cima
            aco_l, aco_s = tom(v['roupa'], 1.25), tom(v['roupa'], .7)
            d.rectangle([18 + largo, t + 1, 20 + largo, t + 6], fill=roupa)                    # (tira o quadrado solto da gola)
            d.rectangle([19 + largo, t + 2, 20 + largo, t + th + 1], fill=det)                 # tabardo descendo na frente
            d.rectangle([12 - largo, t + 1, 20 + largo, t + 1], fill=aco_l)                    # borda do peitoral
            d.rectangle([12 - largo, t + th - 3, 18 + largo, t + th - 2], fill=(107, 68, 35, 255))   # cinto de couro
            d.rectangle([13 - braco, t + 9, 15 - braco, t + 10], fill=aco_s)                   # (luva de aço, não pele)
            bx = 14 + braco
            d.rectangle([bx, t + 2, bx + 3 + largo, t + 9], fill=rl)                          # braço da frente, grosso
            d.line([(bx, t + 6), (bx + 3 + largo, t + 6)], fill=aco_s)
            d.ellipse([bx - 1, t - 2, bx + 5 + largo, t + 5], fill=aco_l)                     # ombreira
            d.line([(bx, t + 2), (bx + 4 + largo, t + 2)], fill=aco_s)
            mao(bx + 1, t + 9)
        else:
            mao(15 + braco, t + 9)
    else:
        d.rectangle([x0, t, x1, t + th], fill=roupa)
        if v.get('vestido'):  # saia abrindo embaixo
            d.polygon([(x0, t + th - 3), (x1, t + th - 3), (x1 + 2, 41), (x0 - 2, 41)], fill=roupa)
            d.line([(x0 - 2, 41), (x1 + 2, 41)], fill=rs)
        if v.get('regata'):  # ombros de fora
            d.rectangle([x0, t, x0 + 1, t + 3], fill=pele); d.rectangle([x1 - 1, t, x1, t + 3], fill=pele)
        if direcao == 'frente':
            d.rectangle([x1 - 2, t, x1, t + 11], fill=rs)
            d.polygon([(13, t), (18, t), (15.5, t + 5)], fill=det)
            d.rectangle([15, t + 5, 16, t + 10], fill=rs)
        elif direcao == 'diag_frente':
            d.rectangle([x0, t, x0 + 2, t + 11], fill=rs)
            d.polygon([(16, t), (21, t), (19, t + 5)], fill=det)
            d.rectangle([18, t + 5, 19, t + 10], fill=rs)
        elif direcao == 'diag_costas':
            d.rectangle([x1 - 3, t, x1, t + 11], fill=rs)
        else:
            d.rectangle([x1 - 2, t, x1, t + 11], fill=rs)
            d.line([(15, t + 2), (16, t + 2)], fill=rs)
        if not v.get('vestido'):
            d.rectangle([x0, t + th - 2, x1, t + th - 1], fill=rs)
            d.rectangle([x0, t + th - 2, x1, t + th - 2], fill=det if direcao in ('frente', 'diag_frente') else rs)  # cinto
        gb = 1 + (largo > 1)                     # grossura extra do braço (Robson)
        esq, dir_ = x0 - 3 - (gb - 1), x1 + 1
        if direcao in ('diag_frente', 'diag_costas'):
            esq += 1
        if v.get('regata') and largo > 1:   # braços musculosos (Robson)
            for bx, off, cor in ((esq - 1, braco, pele), (dir_, -braco, ps)):
                d.ellipse([bx, t - 1 + off, bx + 5, t + 6 + off], fill=cor)        # ombro e bíceps
                d.rectangle([bx + 1, t + 5 + off, bx + 4, t + 9 + off], fill=cor)  # antebraço
            if direcao in ('frente', 'diag_frente'):
                d.line([(15, t + 3), (15, t + 7)], fill=(210, 210, 210, 255))        # peitoral marcado na regata
                d.line([(12, t + 3), (14, t + 4)], fill=(210, 210, 210, 255)); d.line([(17, t + 4), (19, t + 3)], fill=(210, 210, 210, 255))
        else:
            d.rectangle([esq, t + 1 + braco, esq + 1 + gb, t + 8 + braco], fill=braco_cor or roupa)
            d.rectangle([dir_, t + 1 - braco, dir_ + 1 + gb, t + 8 - braco], fill=(braco_cor and ps) or rs)
        if v.get('arco') and direcao in ('costas', 'diag_costas'):   # arco e aljava nas costas
            d.arc([x0 - 2, t - 6, x1 - 4, t + 14], 300, 60, fill=(122, 74, 34, 255), width=2)
            d.rectangle([x1 - 5, t - 3, x1 - 3, t + 8], fill=(107, 68, 35, 255))
            d.line([(x1 - 5, t - 4), (x1 - 3, t - 6)], fill=(217, 74, 58, 255))
        elif v.get('arco'):
            d.line([(x0 + 1, t), (x1 - 1, t + th - 3)], fill=(122, 74, 34, 255), width=2)  # alça
        if v.get('armadura'):
            aco_l, aco_s = tom(v['roupa'], 1.25), tom(v['roupa'], .7)
            if direcao in ('frente', 'diag_frente'):
                cx_ = 15 if direcao == 'frente' else 18
                d.rectangle([x0 + 1, t + 1, x1 - 1, t + 2], fill=aco_l)                 # borda do peitoral
                d.rectangle([cx_ - 2, t + 3, cx_ + 2, t + th], fill=det)                 # tabardo
                d.line([(cx_ - 2, t + th), (cx_, t + th + 2), (cx_ + 2, t + th)], fill=det)
                for ry in (t + 4, t + 8):
                    d.point([(x0 + 2, ry), (x1 - 2, ry)], fill=aco_l)                   # rebites
            else:
                d.line([(15, t + 2), (15, t + th - 2)], fill=aco_s)
            d.rectangle([x0, t + th - 3, x1, t + th - 2], fill=(107, 68, 35, 255))      # cinto de couro
            d.point([(15, t + th - 3)], fill=(232, 197, 71, 255))
            for bx, cor in ((esq - 2, aco_l), (dir_ - 1, roupa)):                         # ombreiras
                d.ellipse([bx, t - 2, bx + 7, t + 5], fill=cor)
                d.line([(bx + 1, t + 2), (bx + 6, t + 2)], fill=aco_s)
        mao(esq, t + 9 + braco); mao(dir_, t + 9 - braco)

    # ---------- cabeça ----------
    d.ellipse([7, topo + 1, 24, topo + 19], fill=pele)
    if direcao not in ('costas',) and not v.get('sem_rosto'):
        rosto(d, v, direcao, topo)
    cabelo(d, v, direcao, topo)
    if v.get('barba') and direcao in ('frente', 'diag_frente', 'lado'):
        bx = {'frente': 10, 'diag_frente': 13, 'lado': 17}[direcao]
        d.polygon([(bx, topo + 15), (bx + 11 - (direcao == 'lado') * 4, topo + 15), (bx + 7 - (direcao == 'lado') * 2, topo + 20), (bx + 3, topo + 20)], fill=v['cabelo'] + (255,))
        d.line([(bx + 4, topo + 16), (bx + 6, topo + 16)], fill=tom(v['pele'], .6))
    if direcao in ('frente', 'diag_frente', 'lado') and not v.get('sem_rosto'):  # olhos por cima de qualquer franja
        olhos = {'frente': (11, 18), 'diag_frente': (14, 20), 'lado': (20,)}[direcao]
        for ex in olhos:
            d.rectangle([ex, topo + 11, ex + 1, topo + 13], fill=CONTORNO); d.point([(ex, topo + 11)], fill=(255, 255, 255, 255))
    if v.get('mascara') and direcao in ('frente', 'diag_frente', 'lado'):   # máscara de madeira branca, com detalhes vermelhos
        mx = {'frente': 8, 'diag_frente': 11, 'lado': 16}[direcao]; mw = 15 if direcao == 'frente' else 13 if direcao == 'diag_frente' else 10
        branco, verm, buraco = (238, 232, 216, 255), (190, 36, 36, 255), (26, 20, 32, 255)
        d.rounded_rectangle([mx, topo + 7, mx + mw, topo + 19], radius=4, fill=branco)
        d.line([(mx + 1, topo + 10), (mx + mw - 1, topo + 10)], fill=verm)                 # faixa vermelha na testa
        d.polygon([(mx + mw // 2 - 2, topo + 14), (mx + mw // 2 + 2, topo + 14), (mx + mw // 2, topo + 18)], fill=verm)   # nariz
        olhos = {'frente': (11, 18), 'diag_frente': (14, 20), 'lado': (20,)}[direcao]
        for ex in olhos:
            d.rectangle([ex, topo + 11, ex + 1, topo + 13], fill=buraco)
            d.line([(ex - 1, topo + 15), (ex + 2, topo + 17)], fill=verm)                   # riscos vermelhos embaixo dos olhos
    if v.get('chifre'):   # um chifre só, no lado direito da cabeça (de frente, aparece à esquerda da tela)
        bx = {'frente': 8, 'diag_frente': 9, 'lado': 11, 'diag_costas': 21, 'costas': 22}[direcao]
        lado = -1 if direcao in ('frente', 'diag_frente', 'lado') else 1
        esc, cla = (168, 34, 40, 255), (236, 120, 110, 255)
        d.polygon([(bx - 3, topo + 4), (bx + 3, topo + 3), (bx + lado * 3, topo - 5), (bx + lado * 7, topo - 12), (bx + lado * 1, topo - 4)], fill=esc)
        d.line([(bx + lado * 3, topo - 5), (bx + lado * 7, topo - 12)], fill=cla)
    if v.get('tanga') and direcao != 'costas' or v.get('tanga') and direcao == 'costas':   # tanga na cintura (pernas de fora)
        tg = v['tanga'] + (255,)
        if direcao == 'lado':
            d.rectangle([12 - largo, t + th - 2, 20 + largo, t + th + 4], fill=tg)
        else:
            x0_, x1_ = 10 - largo, 21 + largo
            d.rectangle([x0_, t + th - 2, x1_, t + th + 1], fill=tg)
            d.polygon([(x0_ + 3, t + th + 1), (x1_ - 3, t + th + 1), (15.5, t + th + 6)], fill=tg)
    detalhar(corpo, v, direcao, anim, i, topo, t, pe_topo, largo, th)
    return contornar(corpo), contornar(maos)


# ---------------------------------------------------------------- detalhes finos (arte HD)
IRIS = {'xeno': (70, 120, 210), 'gatovei': (70, 150, 80), 'kaiser': (150, 90, 200), 'lucas': (110, 66, 36), 'yone': (150, 40, 40),
        'robson': (90, 70, 50), 'erik': (60, 130, 70), 'crianca': (80, 120, 190)}


def _pintar(img, alvos, fn, cor):
    """Desenha fn(desenho, escala) numa camada e pinta só onde a imagem tem uma das cores-alvo (não vaza)."""
    real = getattr(img, 'real', img); esc = real.width / W
    camada = _NOVO('L', real.size, 0)
    fn(ImageDraw.ImageDraw(camada), esc)
    pc, pr = camada.load(), real.load()
    alvos = {a[:3] for a in alvos}
    for y in range(real.height):
        for x in range(real.width):
            if pc[x, y] and pr[x, y][3] and pr[x, y][:3] in alvos:
                pr[x, y] = cor[:3] + (pr[x, y][3],)


def _L(d, e, pts, w=1):
    d.line([(x * e, y * e) for x, y in pts], fill=255, width=w)


def detalhar(img, v, direcao, anim, i, topo, t, pe_topo, largo, th):
    real = getattr(img, 'real', img)
    if real.width < W * 1.2:   # só na resolução nova
        return
    c, ce, cl = v['cabelo'] + (255,), tom(v['cabelo'], .72), tom(v['cabelo'], 1.3)
    pele = v['pele'] + (255,)
    roupa, rs = v['roupa'] + (255,), tom(v['roupa'], .7)
    calca, sap = v['calca'] + (255,), v['sapato'] + (255,)
    frente = direcao in ('frente', 'diag_frente')
    costas = direcao in ('costas', 'diag_costas')
    gira = {'frente': 0, 'diag_frente': 2, 'lado': 4, 'diag_costas': 1, 'costas': 0}[direcao]
    # cabelo: mechas escuras e um brilho
    if v['cab'] not in ('capuz', 'chapeu', 'bone', 'cogumelo', 'puma', 'lobo'):
        if costas:
            _pintar(img, [c], lambda d, e: [_L(d, e, [(x, topo + y0), (x + .5, topo + y1)]) for x, y0, y1 in ((10.5, 5, 11), (13.5, 8, 15), (16.5, 4, 10), (19, 9, 16), (21.5, 5, 12))], ce)
        else:
            _pintar(img, [c], lambda d, e: [_L(d, e, [(x + gira * .5, topo + .5), (x + 1.2 + gira * .5, topo + 5)]) for x in (9, 13.5, 18, 22)], ce)
        _pintar(img, [c], lambda d, e: _L(d, e, [(9.5 + gira * .4, topo + 2.2), (13.5 + gira * .4, topo + .6)]), cl)
    # olhos: pupila, íris colorida embaixo e brilho; bochechas
    if not costas and not v.get('sem_rosto') and v['cab'] not in ('puma', 'lobo'):
        ir = IRIS.get(v.get('id'), None)
        olhos = {'frente': (11, 18), 'diag_frente': (14, 20), 'lado': (20,)}[direcao]
        e = real.width / W; pr = real.load()
        for ex in olhos:
            x0, x1 = round(ex * e), round((ex + 2) * e) - 1
            y0, y1 = round((topo + 11) * e), round((topo + 14) * e) - 1
            for yy in range(y0, y1 + 1):
                for xx in range(x0, x1 + 1):
                    if yy >= y1 - 1 and ir: pr[xx, yy] = ir + (255,)
                    else: pr[xx, yy] = CONTORNO
            pr[x0, y0] = (255, 255, 255, 255)
            if ir: pr[x1, y1] = tom(ir, 1.35)
        if frente:
            bx = (9.4, 20.6) if direcao == 'frente' else (12.6, 22.6)
            _pintar(img, [pele], lambda d, e: [d.ellipse([(x - .9) * e, (topo + 14.6) * e, (x + .9) * e, (topo + 15.6) * e], fill=255) for x in bx],
                    tuple(round(pele[k] * .9 + (230, 120, 120)[k] * .1) for k in range(3)) + (255,))
    # roupa: dobras, botões, punhos
    if not v.get('armadura') and not v.get('regata'):
        x0, x1 = 10 - largo, 21 + largo
        if direcao == 'frente':
            _pintar(img, [roupa], lambda d, e: (_L(d, e, [(x0 + 1.5, t + 5), (x0 + 3, t + 8.5)]), _L(d, e, [(x1 - 4.5, t + 6), (x1 - 3.4, t + 9)])), tom(v['roupa'], .84))
            _pintar(img, [rs], lambda d, e: [d.rectangle([15.3 * e, y * e, 16.4 * e, (y + .9) * e], fill=255) for y in (t + 6.2, t + 8.4)], v['detalhe'] + (255,))
        elif direcao == 'diag_frente':
            _pintar(img, [roupa], lambda d, e: _L(d, e, [(x0 + 4, t + 5), (x0 + 5.5, t + 9)]), tom(v['roupa'], .84))
        elif direcao == 'lado':
            _pintar(img, [roupa], lambda d, e: _L(d, e, [(14.5, t + 3), (15.5, t + 8)]), tom(v['roupa'], .84))
        elif costas:
            _pintar(img, [roupa], lambda d, e: _L(d, e, [(15.5, t + 2.5), (15.5, t + 7)]), tom(v['roupa'], .84))
    # calça: vinco claro; sapatos: brilho em cima e sola escura
    _pintar(img, [calca], lambda d, e: [_L(d, e, [(x, pe_topo + 1), (x, 41.5)]) for x in ((12.6, 18.6) if direcao != 'lado' else (15.6,))], tom(v['calca'], 1.18))
    _pintar(img, [sap], lambda d, e: _L(d, e, [(0, 42.2), (W, 42.2)]), tom(v['sapato'], 1.6 if sum(v['sapato']) < 200 else 1.2))
    _pintar(img, [sap], lambda d, e: _L(d, e, [(0, 44.6), (W, 44.6)]), tom(v['sapato'], .55))


def gerar(hid, pasta='.'):
    v = dict(TODOS[hid], id=hid)
    folha = Image.new('RGBA', (W * len(QUADROS), H * len(DIRECOES)), (0, 0, 0, 0)); folha_m = folha.copy()
    for r, dr in enumerate(DIRECOES):
        for c, (anim, i) in enumerate(QUADROS):
            corpo, maos = quadro(v, dr, anim, i)
            folha.paste(corpo, (c * W, r * H), corpo); folha_m.paste(maos, (c * W, r * H), maos)
    folha.save(f'{pasta}/{hid}.png'); folha_m.save(f'{pasta}/{hid}_maos.png')
    return folha, folha_m


def gerar_chifre(pasta='.'):
    """Peça do chifre do Yone (2ª temporada): só os pixels que mudam entre o Yone com e sem chifre."""
    import os
    a, _ = gerar('yone', pasta); b, _ = gerar('yoneChifre', pasta)
    a, b = getattr(a, 'real', a), getattr(b, 'real', b)
    o = Image.new('RGBA', b.size, (0, 0, 0, 0)); pa, pb, po = a.load(), b.load(), o.load()
    for y in range(b.size[1]):
        for x in range(b.size[0]):
            if pb[x, y] != pa[x, y] and pb[x, y][3] > 0: po[x, y] = pb[x, y]
    o.save(f'{pasta}/chifreYone.png')
    for f in ('yoneChifre.png', 'yoneChifre_maos.png'):
        os.remove(f'{pasta}/{f}')


if __name__ == '__main__':
    import sys
    for h in (sys.argv[1:] or TODOS):
        gerar(h)
