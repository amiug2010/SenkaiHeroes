"""Atlas de texturas: junta as imagens pequenas do jogo (itens, objetos, monstros de um quadro só e as folhas dos
personagens) em poucas imagens grandes. O jogo baixa 3 arquivos em vez de ~250, e o WebGL troca menos de textura.

Os arquivos soltos continuam em public/assets (o HUD e as lojas usam os ícones direto, pelo caminho).
O jogo registra cada pedaço do atlas com o nome de sempre (src/sistemas/atlas.js), então o código não muda.

Uso (na pasta do projeto, depois do gerar_tudo.py):  python3 ferramentas/arte/atlas.py
Saída: public/assets/atlas/atlas0.png, atlas1.png, ... e src/dados/atlas.json (onde está cada pedaço)
"""
import json
import os
from PIL import Image

A = 'public/assets'
LADO = 2048            # tamanho máximo de cada página (cabe em qualquer celular)
FOLGA = 2              # pixels transparentes entre os pedaços (sem "vazamento" de cor na borda)
QUADRO_HEROI = (40, 60)  # quadro das folhas dos personagens (arte HD: 32x48 x 1,25)

# folhas que o jogo carrega como spritesheet com outro tamanho de quadro: ficam fora do atlas
_HD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'dados', 'arteHD.json')))
FORA = {'objetos/bau.png', 'objetos/cavalo.png', 'monstros/macaco.png', 'monstros/loboGigante.png',
        'monstros/loboGiganteFuria.png', 'monstros/quimera.png', 'monstros/cobra.png',
        # arte em alta definição (quadros de 160x240: ferramentas/arte/herois_hd.py, lista em src/dados/arteHD.json)
        *[f'personagens/{h}{s}.png' for h in _HD['herois'] + _HD['npcs'] for s in ('', '_maos')],
        'personagens/chifreYone.png', 'personagens/cientistaDeitado.png',
        # monstros da arte nova (ferramentas/arte/monstros_hd.py, lista em src/dados/arteMonstros.json)
        *[f'monstros/{m}.png' for m in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'dados', 'arteMonstros.json')))]}


def pecas():
    lista = []
    for pasta in ('itens', 'objetos', 'monstros', 'personagens'):
        for f in sorted(os.listdir(f'{A}/{pasta}')):
            if not f.endswith('.png') or f'{pasta}/{f}' in FORA:
                continue
            im = Image.open(f'{A}/{pasta}/{f}').convert('RGBA')
            lista.append((f[:-4], pasta, im))
    return lista


def empacotar(lista):
    """Prateleiras: do mais alto para o mais baixo, linha por linha, abrindo página nova quando enche."""
    lista = sorted(lista, key=lambda p: (-p[2].height, -p[2].width))
    paginas, pos = [], {}
    x = y = alt = 0; pag = 0; usado = [[0, 0]]
    for nome, pasta, im in lista:
        w, h = im.width + FOLGA, im.height + FOLGA
        if x + w > LADO: x = 0; y += alt; alt = 0
        if y + h > LADO: pag += 1; x = y = alt = 0; usado.append([0, 0])
        pos[nome] = (pag, x, y, im, pasta)
        x += w; alt = max(alt, h)
        usado[pag][0] = max(usado[pag][0], x); usado[pag][1] = max(usado[pag][1], y + alt)
    for i, (w, h) in enumerate(usado):
        paginas.append(Image.new('RGBA', (w, h), (0, 0, 0, 0)))
    return paginas, pos


def main():
    lista = pecas()
    nomes = [p[0] for p in lista]
    rep = {n for n in nomes if nomes.count(n) > 1}
    assert not rep, f'nomes repetidos: {rep}'
    paginas, pos = empacotar(lista)
    quadros = {}
    for nome, (pag, x, y, im, pasta) in pos.items():
        paginas[pag].alpha_composite(im, (x, y))
        q = [pag, x, y, im.width, im.height]
        if pasta == 'personagens': q += list(QUADRO_HEROI)
        quadros[nome] = q
    os.makedirs(f'{A}/atlas', exist_ok=True)
    for f in os.listdir(f'{A}/atlas'): os.remove(f'{A}/atlas/{f}')
    arqs = []
    for i, p in enumerate(paginas):
        # o nome leva um resumo do conteúdo: quando o atlas muda, o arquivo muda de nome e nenhum aparelho
        # (nem o modo offline, que guarda os arquivos pelo nome) mistura a imagem velha com o mapa novo
        import hashlib, io
        buf = io.BytesIO(); p.save(buf, format='PNG', optimize=True)
        arq = f'atlas{i}-{hashlib.sha1(buf.getvalue()).hexdigest()[:8]}.png'
        with open(f'{A}/atlas/{arq}', 'wb') as fp: fp.write(buf.getvalue())
        arqs.append(arq)
    with open('src/dados/atlas.json', 'w') as fp:   # (o jogo importa direto: já sabe o que está no atlas antes de carregar)
        json.dump({'paginas': arqs, 'quadros': quadros}, fp, separators=(',', ':'))
    print(len(quadros), 'pedaços em', len(arqs), 'páginas:', [p.size for p in paginas])


if __name__ == '__main__':
    main()
