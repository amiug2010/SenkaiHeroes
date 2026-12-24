"""Ícones do aplicativo (PWA): o retrato do Robson na frente de um brilho de Senkai.
Rode da raiz do projeto: python3 ferramentas/arte/icones_app.py"""
from PIL import Image, ImageDraw, ImageFilter


def icone(tam, margem):
    S = 512
    img = Image.new('RGBA', (S, S), (10, 20, 26, 255))
    brilho = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(brilho)
    d.ellipse((S*.16, S*.12, S*.84, S*.80), fill=(127, 231, 255, 190))
    img.alpha_composite(brilho.filter(ImageFilter.GaussianBlur(S*.09)))
    r = Image.open('public/assets/retratos/robson.png').convert('RGBA')
    r = r.crop(r.getbbox())
    area = S*(1 - 2*margem)
    esc = area*.96 / max(r.width, r.height)
    r2 = r.resize((round(r.width*esc), round(r.height*esc)), Image.LANCZOS)
    img.alpha_composite(r2, (int(S/2 - r2.width/2), S - r2.height))   # (encostado na borda de baixo: os ombros saem do ícone)
    return img.resize((tam, tam), Image.LANCZOS)


for tam in (192, 512):
    icone(tam, .06).save(f'public/icones/icone{tam}.png')
    icone(tam, .16).save(f'public/icones/icone{tam}_mascara.png')   # (Android corta as bordas em círculo)
icone(180, .08).convert('RGB').save('public/icones/apple-touch-icon.png')
