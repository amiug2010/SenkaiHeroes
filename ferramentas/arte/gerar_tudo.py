"""Gera TODA a pixel art do jogo em alta definição (1,25x mais pixels; veja hd.py).

Uso (na pasta do projeto):  python3 ferramentas/arte/gerar_tudo.py
"""
import os
import runpy
import sys
import tempfile
import shutil

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import hd  # noqa: E402
hd.ativar()

import ambiente  # noqa: E402
_cont = ambiente.CONT
ambiente.contornar = lambda img, cor=_cont: hd.contorno_hd(img, cor)   # (antes de os outros scripts importarem)
import detalhes  # noqa: E402  (retoques que só existem na resolução nova)
detalhes.instalar()

A = 'public/assets'
MONSTROS = {'lobo', 'loboAlfa', 'golem', 'rato', 'aranha', 'loboGigante', 'loboGiganteFuria', 'quimera', 'cobra', 'macaco', 'banana'}

# ---- ambiente.py: solo, cenário e monstros (o script salva tudo numa pasta só) ----
tmp = tempfile.mkdtemp()
ambiente.gerar(tmp)
import json  # noqa: E402
MONSTROS_HD = set(json.load(open('src/dados/arteMonstros.json')))   # arte nova (monstros_hd.py): não sobrescrever
for f in os.listdir(tmp):
    nome = f[:-4]
    if nome in MONSTROS_HD: continue
    destino = 'mapas' if nome == 'chao' else 'monstros' if nome in MONSTROS else 'objetos'
    shutil.move(os.path.join(tmp, f), f'{A}/{destino}/{f}')
# chão: o "ruído" de cada bloco refeito pixel a pixel na resolução nova (grão mais fino; tufos e ondas ficam)
import random  # noqa: E402
from PIL import Image  # noqa: E402
PAL = {0: [(43, 134, 181), (40, 128, 174), (47, 140, 188)], 1: [(232, 211, 154), (226, 204, 146), (238, 218, 162)],
       2: [(90, 166, 74), (84, 158, 69), (96, 172, 78)], 3: [(75, 148, 64), (70, 140, 60), (80, 154, 68)],
       4: [(125, 107, 87), (117, 100, 79), (131, 113, 92)], 5: [(43, 36, 32), (39, 33, 29), (47, 40, 35)],
       6: [(43, 36, 32), (39, 33, 29), (47, 40, 35)], 7: [(180, 138, 90), (172, 130, 84), (188, 146, 96)],
       8: [(112, 64, 150), (104, 58, 140), (120, 70, 158)], 9: [(88, 48, 122), (82, 44, 114), (94, 52, 128)],
       10: [(8, 6, 12), (10, 7, 14), (6, 5, 10)], 11: [(118, 124, 120), (112, 118, 114), (124, 130, 126)]}
chao = hd._abrir(f'{A}/mapas/chao.png').convert('RGBA'); px = chao.load(); B = hd.R(32)
for tipo, pal in PAL.items():
    for var in range(3):
        rnd = random.Random(tipo * 97 + var)
        cores = {c for c in pal}
        for y in range(var * B, var * B + B):
            for x in range(tipo * B, tipo * B + B):
                if px[x, y][:3] in cores: px[x, y] = rnd.choice(pal) + (255,)
chao.save(f'{A}/mapas/chao.png')
for nome in ('pata', 'grimorio', 'grimorioAceso'):
    getattr(ambiente, nome)().save(f'{A}/itens/{nome}.png')

# ---- personagens ----
import personagens  # noqa: E402
personagens.contornar = lambda img: detalhes.retocar(img, personagens.CONTORNO)
# (os 5 heróis, o chifre do Yone e os NPCs de NPCS_HD têm arte em alta definição, feita das fichas da IA: herois_hd.py, rodado no fim)
from herois_hd import NPCS_HD
for h in personagens.TODOS:
    if h != 'yoneChifre' and h not in personagens.HEROIS and h not in NPCS_HD: personagens.gerar(h, f'{A}/personagens')

# ---- itens e objetos (cada script salva nas pastas certas) ----
for s in ('equipamentos', 'loja', 'vila', 'extras', 'reino', 'cogumeloRaivoso', 'achados'):
    runpy.run_path(os.path.join(AQUI, s + '.py'), run_name='__main__')
# ---- armaduras vestidas nos heróis e ícones das armaduras (desenha direto na resolução final, sem a camada HD) ----
import subprocess  # noqa: E402
subprocess.run([sys.executable, os.path.join(AQUI, 'armaduras.py')], check=True)   # (só os ícones: veja main() lá)
# ---- 2ª temporada: a foto antiga da casa do Robson ----
subprocess.run([sys.executable, os.path.join(AQUI, 'foto_robson.py')], check=True)
# ---- chão (grama e piso do laboratório) e muros do laboratório, mais limpos ----
subprocess.run([sys.executable, os.path.join(AQUI, 'minimalista.py')], check=True)
# ---- vila mais bonita: casas, árvores, praça, flores e a beira da grama (inspiradas num jogo 8-bit) ----
subprocess.run([sys.executable, os.path.join(AQUI, 'vila_bonita.py')], check=True)
# ---- os 5 heróis em alta definição (das fichas da IA) e os retratos ----
subprocess.run([sys.executable, os.path.join(AQUI, 'herois_hd.py')], check=True)
print('ok')
