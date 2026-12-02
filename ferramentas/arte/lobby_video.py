"""Vídeo do fundo do lobby (8 s em loop, 15 quadros por segundo), na arte HD.

Uso (na pasta do projeto, depois do gerar_tudo.py):  python3 ferramentas/arte/lobby_video.py
Saída: public/assets/lobby.webm, lobby.mp4 e lobby.png (o primeiro quadro, enquanto o vídeo carrega).
"""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hd  # noqa: E402
hd.ativar()
import lobby  # noqa: E402

DUR, FPS = 8, 15
tmp = tempfile.mkdtemp()
for i in range(DUR * FPS):
    q = lobby.quadro(i / FPS, DUR).real
    q.convert('RGB').resize((q.width * 2, q.height * 2), 0).save(f'{tmp}/q{i:04d}.png')
    if i == 0: q.save('public/assets/lobby.png')
ent = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{tmp}/q%04d.png']
subprocess.run(ent + ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-pix_fmt', 'yuv420p', '-an', 'public/assets/lobby.webm'], check=True)
subprocess.run(ent + ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', 'public/assets/lobby.mp4'], check=True)
print('ok')
