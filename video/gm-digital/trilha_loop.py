"""Monta uma trilha a partir do refrão de uma música, em loop, usando as faixas separadas pelo Demucs
(voz e instrumental). Cada trecho é uma fonte (sv = sem voz, cv = com voz) e um intervalo de compassos da música;
as emendas caem no início do compasso, com 30 ms de crossfade, sem mudar a duração.

  python3 -m demucs --two-stems=vocals -n htdemucs -o sep musica.wav
  python3 trilha_loop.py --musica musica.wav --sep sep/htdemucs/musica --t0 18.627 --bpm 106.05 \
      --plano sv:16:18,sv:18:22,cv:22:30,cv:18:26,cv:18:20 --saida trilha.wav --saida-sem-voz trilha-sem-voz.wav

--t0 é o instante (s) de uma batida forte que vira o compasso 0; os compassos do plano contam a partir dele.
Com "Omen" (Disclosure): t0 18.627, 106.05 BPM, refrão nos compassos 18–33 e a subida nos 16–17.
Com "Cola" (CamelPhat & Elderbrook): t0 39.38, 122 BPM, plano sv:-2:0,sv:0:4,cv:4:12,cv:0:8,cv:0:2.
"""
import argparse, subprocess, numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('--musica', required=True); ap.add_argument('--sep', required=True)
ap.add_argument('--t0', type=float, required=True); ap.add_argument('--bpm', type=float, required=True)
ap.add_argument('--plano', required=True); ap.add_argument('--saida', required=True); ap.add_argument('--saida-sem-voz')
a = ap.parse_args()
SR = 44100; B = 60 / a.bpm; X = int(0.03 * SR)
def ler(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(b, dtype=np.float32).reshape(-1, 2).copy()
cheia = ler(a.musica); sem_voz = ler(f'{a.sep}/no_vocals.wav')
n = min(len(cheia), len(sem_voz)); cheia, sem_voz = cheia[:n], sem_voz[:n]
plano = [(f, int(i), int(j)) for f, i, j in (p.split(':') for p in a.plano.split(','))]
def trecho(fonte, c0, c1, cauda):
    i = int(round((a.t0 + c0 * 4 * B) * SR)); j = int(round((a.t0 + c1 * 4 * B) * SR))
    return fonte[i:j + (X if cauda else 0)]
def montar(tudo_sem_voz):
    partes = [trecho(sem_voz if (f == 'sv' or tudo_sem_voz) else cheia, i, j, k < len(plano) - 1) for k, (f, i, j) in enumerate(plano)]
    rampa = np.sin(np.linspace(0, np.pi / 2, X))[:, None]
    out = partes[0]
    for p in partes[1:]:
        out = np.concatenate([out[:-X], out[-X:] * rampa[::-1] + p[:X] * rampa, p[X:]])
    return out
for arq, sv in [(a.saida, False), (a.saida_sem_voz, True)]:
    if not arq: continue
    y = montar(sv)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', arq], input=y.astype(np.float32).tobytes(), check=True)
    print(arq, round(len(y) / SR, 3), 's')
