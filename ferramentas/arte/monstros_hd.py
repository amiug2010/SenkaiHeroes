"""Monstros em alta definição, a partir das fichas geradas por IA (ferramentas/arte/fichas_ia/monstros/<monstro>.png|jpg).

Uso (na pasta do projeto):  python3 ferramentas/arte/monstros_hd.py [monstro ...]

Cada ficha tem os quadros lado a lado (uma ou duas linhas), olhando para a direita, com fundo preto.
O script tira o fundo, acha cada quadro (manchas separadas), põe todos na mesma escala e no mesmo molde
(pés na mesma altura, corpo centralizado pelo centro de massa) e salva em public/assets/monstros/<monstro>.png,
uma faixa de quadros com F pixels de imagem por pixel do mundo. O tamanho dos quadros vai para
src/dados/arteMonstros.json, que o jogo lê para carregar e animar (src/cenas/Jogo.js, src/sistemas/inimigos.js).
"""
import json
import math
import os
import sys
import numpy as np
import cv2
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
FICHAS = os.path.join(AQUI, 'fichas_ia', 'monstros')
SAIDA = os.path.join(AQUI, '..', '..', 'public', 'assets', 'monstros')
LISTA = os.path.join(AQUI, '..', '..', 'src', 'dados', 'arteMonstros.json')
F = 3   # pixels da imagem por pixel do mundo (o bastante para ficar nítido com a câmera de perto, sem gastar memória)

# alvo: ('h', n) altura do maior quadro no mundo, ou ('w', n) largura do 1º quadro. pe: onde ficam os pés (fração da
# altura do quadro; o jogo usa a mesma origem). quadros: quantos a ficha tem. animacoes: nome -> lista de quadros.
MONSTROS = {
    'lobo':     dict(alvo=('h', 34), pe=.88, quadros=6, animacoes={'parado': [0, 1], 'anda': [2, 3, 4, 5]}),
    'loboAlfa': dict(alvo=('h', 39), pe=.88, quadros=6, animacoes={'parado': [0, 1], 'anda': [2, 3, 4, 5]}),
    'cobra':    dict(alvo=('w', 50), pe=.88, quadros=6, animacoes={'parado': [0], 'anda': [0, 1, 4, 5], 'preparo': [2], 'bote': [3]}),
    'rato':     dict(alvo=('h', 20), pe=.88, quadros=6, animacoes={'parado': [0, 1], 'anda': [2, 3, 4, 5]}),
    'aranha':   dict(alvo=('h', 26), pe=.88, quadros=6, animacoes={'parado': [0], 'anda': [0, 1, 2, 3, 4, 5]}),
    'golem':    dict(alvo=('h', 60), pe=.88, quadros=6, animacoes={'parado': [0, 1], 'anda': [2, 3, 4, 5]}),
    'macaco':   dict(alvo=('h', 30), pe=.8, quadros=2, animacoes={'parado': [0], 'joga': [1]}),
    'banana':   dict(alvo=('w', 15), pe=.5, quadros=1, animacoes={}),
}


def sem_fundo(rgb):
    """Fundo preto ligado à borda vira transparente. As fichas em JPG têm ruído no preto: limite um pouco maior."""
    escuro = (rgb.astype(int).sum(2) <= 40).astype(np.uint8)
    n, rot = cv2.connectedComponents(escuro, connectivity=4)
    borda = set(np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]]))) - {0}
    fundo = np.isin(rot, list(borda)) & (escuro > 0)
    # buracos fechados (ex.: dentro do rabo enrolado do rato): preto bem puro e não tão pequeno também é fundo
    puro = (rgb.astype(int).sum(2) <= 14).astype(np.uint8)
    k, rp, est, _ = cv2.connectedComponentsWithStats(puro, connectivity=4)
    furos = [i for i in range(1, k) if est[i, cv2.CC_STAT_AREA] >= 40]
    fundo |= np.isin(rp, furos)
    a = np.where(fundo, 0, 255).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    a = cv2.erode(a, np.ones((2, 2), np.uint8))   # tira a franja escura da borda
    return np.dstack([rgb, a])


def faixas(v, gap=4, minimo=12):
    """Trechos ocupados de um vetor (colunas ou linhas), juntando buracos menores que gap e ignorando sujeirinhas."""
    r, i = [], 0
    while i < len(v):
        if v[i]:
            j = i
            while j < len(v) and (v[j] or (j + gap < len(v) and v[j:j + gap].any())): j += 1
            if j - i >= minimo: r.append((i, j))
            i = j
        else: i += 1
    return r


def achar_quadros(rgba, n):
    """Separa os quadros pelas linhas e colunas vazias entre eles (as fichas têm os quadros em grade)."""
    a = (rgba[..., 3] > 0)
    linhas = faixas(a.any(1), gap=8, minimo=30)
    pedacos = []
    for (y0, y1) in linhas:
        col = a[y0:y1].sum(0)
        segs = faixas(col > 0, gap=3, minimo=30)
        pedacos += [(x0, y0, x1, y1) for (x0, x1) in segs]
    # quadros encostados (o rabo de um toca o do outro): corta o pedaço mais largo onde a coluna tem menos desenho
    while len(pedacos) < n:
        i = max(range(len(pedacos)), key=lambda j: pedacos[j][2] - pedacos[j][0])
        x0, y0, x1, y1 = pedacos[i]; col = a[y0:y1, x0:x1].sum(0); w = x1 - x0
        corte = x0 + int(w*.3) + int(np.argmin(col[int(w*.3):int(w*.7)]))
        pedacos[i:i + 1] = [(x0, y0, corte, y1), (corte, y0, x1, y1)]
    if len(pedacos) != n: raise SystemExit(f'achei {len(pedacos)} quadros, esperava {n}')
    out = []
    for (x0, y0, x1, y1) in pedacos:
        q = rgba[y0:y1, x0:x1].copy()
        # só o bicho: tira pontinhas do quadro vizinho que sobraram no corte (manchas bem menores que a maior)
        m = (q[..., 3] > 0).astype(np.uint8)
        k, rot, est, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((7, 7), np.uint8)))
        if k > 2:
            maior = est[1:, cv2.CC_STAT_AREA].max()
            fica = [i for i in range(1, k) if est[i, cv2.CC_STAT_AREA] >= .08*maior]
            q[..., 3] = q[..., 3] * np.isin(rot, fica)
        ys, xs = np.nonzero(q[..., 3])
        out.append(q[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return out


def reduzir(rgba, k):
    """Reduz com a cor pré-multiplicada pela transparência (a borda não escurece)."""
    f = rgba.astype(np.float32); al = f[..., 3:4] / 255
    f[..., :3] *= al
    w, h = max(1, round(rgba.shape[1]*k)), max(1, round(rgba.shape[0]*k))
    r = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA)
    a2 = r[..., 3:4] / 255
    r[..., :3] = np.where(a2 > 0, r[..., :3] / np.maximum(a2, 1e-6), 0)
    return np.clip(np.rint(r), 0, 255).astype(np.uint8)


def gerar(nome):
    spec = MONSTROS[nome]
    arq = next(os.path.join(FICHAS, nome + ext) for ext in ('.png', '.jpg') if os.path.exists(os.path.join(FICHAS, nome + ext)))
    rgb = np.array(Image.open(arq).convert('RGB'))
    quadros = achar_quadros(sem_fundo(rgb), spec['quadros'])
    eixo, n = spec['alvo']
    ref = max(q.shape[0] for q in quadros) if eixo == 'h' else quadros[0].shape[1]
    k = n*F / ref
    quadros = [reduzir(q, k) for q in quadros]
    # molde: pés na mesma linha, centro de massa no meio
    cx = []
    for q in quadros:
        ys, xs = np.nonzero(q[..., 3] > 40); cx.append(xs.mean())
    meia = max(max(c, q.shape[1] - c) for c, q in zip(cx, quadros))
    fw = int(math.ceil(2*meia)) + 4
    alt = max(q.shape[0] for q in quadros)
    pe = spec['pe']
    fh = int(math.ceil(max(alt / pe, (alt - alt*.5) / (1 - pe) if pe < .6 else 0))) + 2
    base = round(fh*pe) if pe >= .6 else None
    folha = np.zeros((fh, fw*len(quadros), 4), np.uint8)
    for i, (q, c) in enumerate(zip(quadros, cx)):
        x0 = i*fw + int(round(fw/2 - c))
        y0 = base - q.shape[0] if base is not None else (fh - q.shape[0]) // 2
        folha[y0:y0 + q.shape[0], x0:x0 + q.shape[1]] = q
    Image.fromarray(folha).save(os.path.join(SAIDA, nome + '.png'))
    return {'fw': fw, 'fh': fh, 'n': len(quadros), 'F': F, 'animacoes': spec['animacoes']}


if __name__ == '__main__':
    lista = json.load(open(LISTA)) if os.path.exists(LISTA) else {}
    for nome in (sys.argv[1:] or MONSTROS):
        lista[nome] = gerar(nome)
        print(nome, lista[nome]['fw'], 'x', lista[nome]['fh'], 'x', lista[nome]['n'])
    json.dump(dict(sorted(lista.items())), open(LISTA, 'w'), ensure_ascii=False, indent=1)
