"""Trilha do making of: os 16 s da música que vêm ANTES do drop, emendados na mixagem do filme a partir dos 12 s.

O filme usa a música a 120 BPM com o primeiro tempo do refrão (drop) em 12 s. Aqui o mesmo arquivo, esticado do
mesmo jeito, toca os 16 s anteriores ao drop; no fim do making of um passa-baixa fecha e reabre (a "puxada" para o
corte), e aos 16 s entra a mixagem do filme no ponto exato do drop. Como as duas partes vêm da mesma música com o
mesmo andamento, a emenda não tem salto de batida.

  python3 -I making-of/trilha.py musica.mp3 ../out/studio-3d/mix-kerala.wav saida.wav --bpm 125 --drop 18.37
"""
import argparse, os, subprocess, tempfile
import numpy as np

SR, MAKING, CORTE_FILME = 48000, 16.0, 12.0
ap = argparse.ArgumentParser()
ap.add_argument('musica'); ap.add_argument('mix_filme'); ap.add_argument('saida')
ap.add_argument('--bpm', type=float, required=True); ap.add_argument('--drop', type=float, required=True)
a = ap.parse_args()


def ler(caminho, filtro=None):
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'x.wav')
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', caminho] + (['-af', filtro] if filtro else []) + ['-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', wav]
        subprocess.run(cmd, check=True)
        raw = open(wav, 'rb').read()
    i = raw.find(b'data'); n = int.from_bytes(raw[i + 4:i + 8], 'little')
    return np.frombuffer(raw[i + 8:i + 8 + n], dtype=np.float32).reshape(-1, 2).astype(np.float64)


S = lambda t: int(round(t * SR))
tempo = 120.0 / a.bpm
musica = ler(a.musica, f'rubberband=tempo={tempo:.6f}:pitchq=quality')
drop = S(a.drop / tempo)
parte1 = musica[drop - S(MAKING):drop].copy()
t = np.arange(len(parte1)) / SR
parte1 *= np.clip(t / 0.25, 0, 1)[:, None]                       # entrada suave
# a introdução da música é ~25 dB mais baixa que o drop: sobe o começo (+14 dB caindo a 0 dB em 9 s) para a abertura
# não ficar muda no feed, mantendo a subida até o drop
u = np.clip(t / 9.0, 0, 1); parte1 *= (10 ** (14 * (1 - u * u * (3 - 2 * u)) / 20))[:, None]

# puxada para o corte: passa-baixa de 2 polos que fecha de 14,6 a 15,5 s e reabre até 16 s
def corte(x):
    if x < 14.6: return 18000.0
    if x < 15.5: return 18000.0 * (650 / 18000) ** ((x - 14.6) / 0.9)
    return 650.0 * (18000 / 650) ** ((x - 15.5) / 0.5)
s0 = S(14.55)
z1 = parte1[s0 - 1].copy(); z2 = z1.copy()
for j in range(s0, len(parte1)):
    g = 1 - np.exp(-2 * np.pi * corte(j / SR) / SR)
    z1 += g * (parte1[j] - z1); z2 += g * (z1 - z2); parte1[j] = z2

filme = ler(a.mix_filme)
parte2 = filme[S(CORTE_FILME):].copy()
h = S(0.02)                                                      # 20 ms de crossfade de igual potência
k = np.linspace(0, 1, h)[:, None]
saida = np.concatenate([parte1[:-h], parte1[-h:] * np.cos(k * np.pi / 2) + parte2[:h] * np.sin(k * np.pi / 2), parte2[h:]])
with tempfile.TemporaryDirectory() as tmp:
    bruto = os.path.join(tmp, 'b.f32')
    saida.astype(np.float32).tofile(bruto)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', bruto, '-c:a', 'pcm_f32le', a.saida], check=True)
print(f'{a.saida}: {len(saida) / SR:.2f} s (making of {MAKING:.0f} s + filme a partir de {CORTE_FILME:.0f} s)')
