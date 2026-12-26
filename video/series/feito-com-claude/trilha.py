"""Trilha original do Reel "Feito com Claude": piano elétrico, baixo e bateria leve a 88 BPM, sintetizados aqui.

Não usa amostra nem música de terceiros. As seções seguem os cortes do vídeo (cortes.json, escrito pelo render.cjs):
gancho só com piano, baixo e chimbal no pedido, bateria completa no código e no resultado, e um acorde final no fecho.

  python3 -I trilha.py cortes.json saida.wav
"""
import json, subprocess, sys, tempfile, os
import numpy as np

SR, BPM = 48000, 88.0
B = 60.0 / BPM
dados = json.load(open(sys.argv[1]))
DUR, cortes = dados['duracao'], dados['cortes']
N = int(DUR * SR)
rng = np.random.default_rng(11)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
S = [int(round(c / B)) for c in cortes]                     # batida em que cada cena começa


def poe(buf, sinal, t0, pan=0.0, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    s = sinal[:N - i] * g
    buf[i:i + len(s), 0] += s * np.sqrt((1 - pan) / 2); buf[i:i + len(s), 1] += s * np.sqrt((1 + pan) / 2)


def tecla(m, dur=2.2, forca=1.0):                          # piano elétrico: parciais com queda mais rápida no agudo
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.1 + 1.3 * (k - 1))) / k ** 1.7 for k in range(1, 7))
    x += 0.25 * np.sin(2 * np.pi * f * 2 * t + 2.0 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 5)
    return x * (1 - np.exp(-t / 0.004)) * np.clip((dur - t) / 0.08, 0, 1) * forca


def grave(m, dur):
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * (1 - np.exp(-t / 0.01)) * np.exp(-t * 1.6) * np.clip((dur - t) / 0.05, 0, 1)


def bumbo():
    t = np.arange(int(0.32 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 70 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 11)


def palma():
    t = np.arange(int(0.2 * SR)) / SR
    r = np.diff(rng.standard_normal(len(t)), prepend=0)
    r = r - np.convolve(r, np.ones(24) / 24, 'same') * 0.6
    return r * np.exp(-t * 26) * 0.5


def chimbal():
    t = np.arange(int(0.05 * SR)) / SR
    r = np.diff(rng.standard_normal(len(t)), n=2, prepend=[0, 0])
    return r * np.exp(-t * 90) * 0.12


# i–VI–III–VII em Ré menor, com sétimas (progressão comum; não é a harmonia de nenhuma música específica)
ACORDES = [((50, 53, 57, 60), 38), ((46, 50, 53, 57), 34), ((53, 57, 60, 64), 41), ((48, 52, 55, 58), 36)]
piano, baixo, bat = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
for b in range(int(DUR / B) + 1):
    comp, tb = b // 4, b % 4
    notas, raiz = ACORDES[comp % 4]
    if b >= S[4]:
        if b == S[4]:                                       # acorde final (Ré menor com nona), deixado soar no fecho
            for j, m in enumerate((38, 50, 53, 57, 64)): poe(piano, tecla(m, 3.6, 0.9), b * B + j * 0.012, pan=(j - 2) * 0.2)
            poe(baixo, grave(38, 2.5), b * B); poe(bat, bumbo(), b * B, g=0.9)
        continue
    if tb == 0:
        for j, m in enumerate(notas): poe(piano, tecla(m, 2.4, 0.8), b * B + j * 0.008, pan=(j - 1.5) * 0.25)
    if tb == 1:
        for j, m in enumerate(notas[1:]): poe(piano, tecla(m, 1.2, 0.38), (b + 0.5) * B, pan=(j - 1) * 0.3)
    if tb == 3 and b >= S[2]:
        poe(piano, tecla(notas[-1] + 12, 1.0, 0.3), b * B, pan=0.3); poe(piano, tecla(notas[2], 1.0, 0.3), (b + 0.5) * B, pan=-0.3)
    if b >= S[1] and tb in (0, 2): poe(baixo, grave(raiz, B * 1.8), b * B, g=1.0 if tb == 0 else 0.7)
    if b >= S[1]:
        for q in (0, 0.5): poe(bat, chimbal(), (b + q) * B, pan=0.2, g=1.0 if q == 0 else 0.6)
    if b >= S[2]:
        if tb in (0, 2): poe(bat, bumbo(), b * B, g=0.9)
        if tb == 2: poe(bat, bumbo(), (b + 0.5) * B, g=0.5)
        if tb in (1, 3): poe(bat, palma(), b * B, g=0.8)

eco = np.zeros_like(piano)                                  # eco curto no piano, para dar espaço
for atraso, g in ((B * 0.75, 0.22), (B * 1.5, 0.1)):
    d = int(atraso * SR); eco[d:] += piano[:-d][:, ::-1] * g
mix = (piano + eco) * 0.5 + baixo * 0.42 + bat * 0.5
t = np.arange(N) / SR
mix *= (np.clip(t / 0.03, 0, 1) * np.clip((DUR - t) / 1.4, 0, 1) ** 1.5)[:, None]
mix /= np.max(np.abs(mix)) / 0.8
with tempfile.TemporaryDirectory() as tmp:
    bruto = os.path.join(tmp, 'b.f32'); mix.astype(np.float32).tofile(bruto)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', bruto, '-c:a', 'pcm_s16le', sys.argv[2]], check=True)
print(f'{sys.argv[2]}: {DUR:.2f} s, {BPM:.0f} BPM; cenas nas batidas {S}')
