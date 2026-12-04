"""Encaixa uma música licenciada/escolhida no filme, no lugar da trilha sintetizada.

Ajusta o andamento para 120 BPM (rubberband, sem mudar o tom), põe a entrada do bumbo da música exatamente no
drop do vídeo (12 s), abafa a música na congelada (9,8–12 s) e reabre o filtro até o drop, e no apagão (22 s) corta
num tempo forte para o trecho de "break" da música (sem bateria), que acompanha a revelação no escuro.

  python3 -I audio/encaixar_musica.py musica.mp3 saida.wav --bpm 125 --drop 18.37 --break 95.17

--bpm: andamento original; --drop: segundo (no original) do primeiro tempo do refrão/bumbo;
--break: segundo (no original) de um início de compasso de um trecho calmo, para o final escuro (opcional).
"""
import argparse, subprocess, tempfile, wave, os
import numpy as np

SR, DUR, DROP_VIDEO, FREEZE, DARK = 48000, 27.0, 12.0, (9.8, 12.0), 22.0
ap = argparse.ArgumentParser()
ap.add_argument('entrada'); ap.add_argument('saida')
ap.add_argument('--bpm', type=float, required=True); ap.add_argument('--drop', type=float, required=True)
ap.add_argument('--break', dest='brk', type=float, default=None)
a = ap.parse_args()

tempo = 120.0 / a.bpm
with tempfile.TemporaryDirectory() as tmp:
    esticada = os.path.join(tmp, 'e.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', a.entrada, '-af', f'rubberband=tempo={tempo:.6f}:pitchq=quality',
                    '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_f32le', esticada], check=True)
    raw = open(esticada, 'rb').read()
# leitura do WAV float32 (pula cabeçalho procurando o bloco "data")
i = raw.find(b'data'); n = int.from_bytes(raw[i + 4:i + 8], 'little')
x = np.frombuffer(raw[i + 8:i + 8 + n], dtype=np.float32).reshape(-1, 2).astype(np.float64)
S = lambda t: int(round(t * SR))
N = S(DUR)
drop = a.drop / tempo
ini = drop - DROP_VIDEO
y = np.zeros((N, 2))
a0 = S(ini)
if a.brk is None:
    seg = x[a0:a0 + N]; y[:len(seg)] = seg
else:
    c, h = S(DARK), S(0.06)                       # corte no tempo forte, com crossfade de igual potência
    k = np.linspace(0, 1, 2 * h)[:, None]
    A = x[a0:a0 + c + h].copy(); A[c - h:] *= np.cos(k * np.pi / 2); y[:len(A)] += A
    b0 = S(a.brk / tempo) - h
    B = x[b0:b0 + N - (c - h)].copy(); B[:2 * h] *= np.sin(k * np.pi / 2); y[c - h:c - h + len(B)] += B
# congelada: passa-baixa que fecha rápido e reabre até o drop (2 polos, corte variável)
s0, s1 = S(FREEZE[0] - 0.05), S(FREEZE[1])
def corte(t):
    if t < FREEZE[0]: return 18000.0
    if t < 10.25: return 18000.0 * (380 / 18000) ** ((t - FREEZE[0]) / 0.45)
    if t < 10.6: return 380.0
    return 380.0 * (18000 / 380) ** (((t - 10.6) / (FREEZE[1] - 10.6)) ** 2.2)
z1 = y[s0 - 1].copy(); z2 = z1.copy()
for j in range(s0, s1):
    fc = corte(j / SR); g = 1 - np.exp(-2 * np.pi * fc / SR)
    z1 += g * (y[j] - z1); z2 += g * (z1 - z2); y[j] = z2
# volume: leve queda na congelada, fade final
t = np.arange(N) / SR
env = np.ones(N)
env *= 1 - 0.25 * np.clip((t - FREEZE[0]) / 0.4, 0, 1) * (t < FREEZE[1]) * (1 - np.clip((t - 11.2) / 0.8, 0, 1))
env *= np.where(t > DUR - 1.4, np.cos(np.clip((t - (DUR - 1.4)) / 1.4, 0, 1) * np.pi / 2), 1)
env *= np.clip(t / 0.03, 0, 1)
y *= env[:, None]
y /= max(1e-6, np.abs(y).max()) / 0.9
with wave.open(a.saida, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype('<i2').tobytes())
print(f'{a.saida}: andamento {a.bpm}→120 (×{tempo:.4f}), música a partir de {ini * tempo:.2f} s do original, drop {a.drop} s → 12,0 s do vídeo'
      + (f', break {a.brk} s → 22,0 s' if a.brk is not None else ''))
