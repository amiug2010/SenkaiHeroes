"""Foto antiga (estilo polaroid) achada na casa do Robson: um adulto e três crianças.
Uma delas é careca: é o Robson criança. Há também uma menina.
Sai em public/assets/historia/fotoRobson.png (o jogo mostra na tela da foto, src/sistemas/temporada2.js)."""
import random
from PIL import Image, ImageDraw, ImageFilter
import personagens as P

FOTO = {
    'mestreFoto': dict(pele=(214, 170, 130), cabelo=(150, 150, 156), cab='curto', barba=True,
                       roupa=(110, 70, 50), detalhe=(232, 210, 160), calca=(70, 60, 56), sapato=(42, 29, 23)),
    'meninoFoto': dict(pele=(236, 190, 150), cabelo=(70, 44, 26), cab='volumoso', oy=6, th=7,
                       roupa=(70, 120, 180), detalhe=(240, 236, 224), calca=(60, 52, 80), sapato=(40, 32, 30)),
    'robsonCrianca': dict(pele=(201, 140, 96), cabelo=(58, 42, 30), cab='careca', oy=6, th=7,
                          roupa=(170, 40, 40), detalhe=(240, 236, 224), calca=(92, 98, 112), sapato=(60, 62, 72)),
    'meninaFoto': dict(pele=(241, 201, 160), cabelo=(150, 70, 40), cab='coque', vestido=True, oy=6, th=7,
                       roupa=(220, 120, 160), detalhe=(255, 240, 240), calca=(200, 100, 140), sapato=(90, 58, 30)),
}


def boneco(hid, quadro=0):
    v = dict(FOTO[hid], id=hid)
    corpo, maos = P.quadro(v, 'frente', 'parado', quadro)
    pele = v['pele']
    m = maos.convert('RGBA'); px = m.load()
    for y in range(m.height):
        for x in range(m.width):
            r, g, b, a = px[x, y]
            if a: px[x, y] = (pele[0] * r // 255, pele[1] * g // 255, pele[2] * b // 255, a)
    out = corpo.copy(); out.alpha_composite(m)
    return out


def gerar(saida='public/assets/historia/fotoRobson.png'):
    K = 3                                   # pixels grandes
    fw, fh = 92, 80                         # tamanho da imagem (em pixels de arte)
    cena = Image.new('RGBA', (fw, fh), (0, 0, 0, 255)); d = ImageDraw.Draw(cena)
    for y in range(fh):                     # céu de fim de tarde
        t = y / 46
        d.line([(0, y), (fw, y)], fill=(int(150 + 80 * t), int(190 + 30 * t), int(220 - 20 * t)))
    d.ellipse([60, 6, 76, 22], fill=(255, 236, 170))                         # sol
    d.polygon([(0, 46), (18, 34), (34, 44), (52, 30), (72, 42), (92, 34), (92, 50), (0, 50)], fill=(120, 150, 120))   # morros
    d.rectangle([0, 50, fw, fh], fill=(110, 160, 80))                        # grama
    rnd = random.Random(7)
    for _ in range(60): x, y = rnd.randrange(fw), rnd.randrange(52, fh); d.point((x, y), fill=(90, 140, 66))
    gente = [('mestreFoto', 6, 22), ('meninoFoto', 30, 33), ('robsonCrianca', 47, 33), ('meninaFoto', 63, 33)]
    for hid, x, y in gente:
        b = boneco(hid)
        cena.alpha_composite(b, (x, y))
    # foto velha: tom sépia, um pouco desbotada e com granulado
    s = cena.convert('RGB'); px = s.load()
    for y in range(fh):
        for x in range(fw):
            r, g, b = px[x, y]
            cinza = (r * 30 + g * 59 + b * 11) // 100
            r2, g2, b2 = min(255, cinza + 38), min(255, cinza + 18), max(0, cinza - 10)
            n = rnd.randint(-8, 8)
            px[x, y] = (min(255, max(0, (r2 * 7 + r * 3) // 10 + n)), min(255, max(0, (g2 * 7 + g * 3) // 10 + n)), min(255, max(0, (b2 * 7 + b * 3) // 10 + n)))
    s = s.resize((fw * K, fh * K), Image.NEAREST)
    # moldura branca da polaroid (mais larga embaixo), papel amarelado
    m, mb = 14, 52
    pol = Image.new('RGB', (s.width + 2 * m, s.height + m + mb), (238, 232, 214))
    pol.paste(s, (m, m))
    dd = ImageDraw.Draw(pol)
    dd.rectangle([m - 1, m - 1, m + s.width, m + s.height], outline=(200, 192, 170))
    for _ in range(160):                    # manchinhas de tempo no papel
        x, y = rnd.randrange(pol.width), rnd.randrange(pol.height)
        if m <= x < m + s.width and m <= y < m + s.height: continue
        dd.point((x, y), fill=(220, 210, 186))
    pol.save(saida)
    return pol


if __name__ == '__main__':
    gerar()
