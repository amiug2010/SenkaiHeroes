"""Ícones do aplicativo (PWA): Xeno, Lucas e Yone na frente de um brilho de Senkai.
Rode da raiz do projeto: python3 ferramentas/arte/icones_app.py"""
from PIL import Image, ImageDraw, ImageFilter

def quadro(nome):
    im = Image.open(f'public/assets/personagens/{nome}.png').convert('RGBA')
    q = im.crop((0, 0, 40, 60))
    return q.crop(q.getbbox())

def icone(tam, margem):
    S = 512
    img = Image.new('RGBA', (S, S), (10, 20, 26, 255))
    brilho = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(brilho)
    d.ellipse((S*.18, S*.16, S*.82, S*.80), fill=(127, 231, 255, 190))
    img.alpha_composite(brilho.filter(ImageFilter.GaussianBlur(S*.09)))
    area = S*(1 - 2*margem)
    herois = [quadro(n) for n in ('lucas', 'xeno', 'yone')]
    esc = int(area*.8 / max(h.height for h in herois))
    def por(h, cx, base, fator):
        e = max(1, int(esc*fator)); h2 = h.resize((h.width*e, h.height*e), Image.NEAREST)
        img.alpha_composite(h2, (int(cx - h2.width/2), int(base - h2.height)))
    base = S/2 + area*.42
    por(herois[0], S/2 - area*.3, base - area*.02, .85)
    por(herois[2], S/2 + area*.3, base - area*.02, .85)
    por(herois[1], S/2, base, 1)
    return img.resize((tam, tam), Image.LANCZOS)

for tam in (192, 512):
    icone(tam, .06).save(f'public/icones/icone{tam}.png')
    icone(tam, .16).save(f'public/icones/icone{tam}_mascara.png')   # (Android corta as bordas em círculo)
icone(180, .08).convert('RGB').save('public/icones/apple-touch-icon.png')
