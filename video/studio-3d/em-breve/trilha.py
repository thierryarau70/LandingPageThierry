"""Trilha original do teaser "Em breve": piano elétrico, baixo e bateria leve a 88 BPM, sintetizados aqui.

Não usa amostra nem música de terceiros. As seções acompanham os cortes do vídeo (lidos de locucao.json):
abertura só com piano, entra a bateria na busca, respiro em "o que falta…", volta no "a gente usa…" e um acorde
final que soa no logo. Fica baixa de propósito: a voz é a protagonista.

  python3 -I em-breve/trilha.py em-breve/locucao.json saida.wav
"""
import json, subprocess, sys, tempfile, os
import numpy as np

SR, BPM = 48000, 88.0
B = 60.0 / BPM
loc = json.load(open(sys.argv[1]))['frases']
DUR = np.ceil((loc[-1]['b'] + 2.6) * 30) / 30
N = int(DUR * SR)
rng = np.random.default_rng(5)
mix = np.zeros((N, 2))
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
batida = lambda t: int(round(t / B))                       # batida mais próxima de um instante


def poe(buf, sinal, t0, pan=0.0, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    s = sinal[:N - i] * g
    buf[i:i + len(s), 0] += s * np.sqrt((1 - pan) / 2); buf[i:i + len(s), 1] += s * np.sqrt((1 + pan) / 2)


def tecla(m, dur=2.2, forca=1.0):                          # piano elétrico: parciais com queda mais rápida no agudo
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.1 + 1.3 * (k - 1))) / k ** 1.7 for k in range(1, 7))
    x += 0.25 * np.sin(2 * np.pi * f * 2 * t + 2.0 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 5)   # "sino" do ataque
    return x * (1 - np.exp(-t / 0.004)) * np.clip((dur - t) / 0.08, 0, 1) * forca


def grave(m, dur):
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * (1 - np.exp(-t / 0.01)) * np.exp(-t * 1.6) * np.clip((dur - t) / 0.05, 0, 1)


def bumbo():
    t = np.arange(int(0.32 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 70 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 11)


def palma():
    t = np.arange(int(0.2 * SR)) / SR
    r = rng.standard_normal(len(t)); r = np.diff(r, prepend=0)          # ruído clareado
    k = np.ones(24) / 24; r = r - np.convolve(r, k, 'same') * 0.6
    return r * np.exp(-t * 26) * 0.5


def chimbal():
    t = np.arange(int(0.05 * SR)) / SR
    r = np.diff(rng.standard_normal(len(t)), n=2, prepend=[0, 0])
    return r * np.exp(-t * 90) * 0.12


# vi–IV–I–V em Fá, com sétimas e nonas (progressão comum; não é a harmonia de nenhuma música específica)
ACORDES = [((50, 53, 57, 60), 38), ((53, 57, 58, 62), 34), ((53, 57, 60, 64), 41), ((52, 55, 60, 62), 40)]
c = [0] + [f['a'] - 0.1 for f in loc[1:]]                   # cortes do vídeo (mesma conta do index.html)
S_BUSCA, S_FALTA, S_GENTE, S_FECHO = batida(c[1]), batida(c[5]), batida(c[7]), batida(c[8])
piano, baixo, bat = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
total = int(DUR / B) + 1
for b in range(total):
    comp, tb = b // 4, b % 4
    notas, raiz = ACORDES[comp % 4]
    fecho = b >= S_FECHO
    if fecho:
        if b == S_FECHO:                                    # acorde final (Fá com nona), deixado soar
            for j, m in enumerate((41, 53, 57, 60, 67)): poe(piano, tecla(m, 4.0, 0.9), b * B + j * 0.012, pan=(j - 2) * 0.2)
            poe(baixo, grave(29 + 12, 2.5), b * B)
        continue
    cheio = (S_BUSCA <= b < S_FALTA) or b >= S_GENTE
    # piano: acorde no tempo 1 e respostas mais leves no "e" do 2 e no 4
    if tb == 0:
        for j, m in enumerate(notas): poe(piano, tecla(m, 2.4, 0.8), b * B + j * 0.008, pan=(j - 1.5) * 0.25)
    if tb == 1: 
        for j, m in enumerate(notas[1:]): poe(piano, tecla(m, 1.2, 0.38), (b + 0.5) * B, pan=(j - 1) * 0.3)
    if tb == 3 and cheio:
        poe(piano, tecla(notas[-1] + 12, 1.0, 0.3), b * B, pan=0.3); poe(piano, tecla(notas[2], 1.0, 0.3), (b + 0.5) * B, pan=-0.3)
    if b >= S_BUSCA and tb in (0, 2): poe(baixo, grave(raiz, B * 1.8), b * B, g=1.0 if tb == 0 else 0.7)
    if cheio:
        if tb in (0, 2): poe(bat, bumbo(), b * B, g=0.9)
        if tb == 2: poe(bat, bumbo(), (b + 0.5) * B, g=0.5)
        if tb in (1, 3): poe(bat, palma(), b * B, g=0.8)
        for q in (0, 0.5): poe(bat, chimbal(), (b + q) * B, pan=0.2, g=1.0 if q == 0 else 0.6)

# eco curto no piano (duas repetições) para dar espaço, sem reverberação pesada
eco = np.zeros_like(piano)
for atraso, g in ((B * 0.75, 0.22), (B * 1.5, 0.1)):
    d = int(atraso * SR); eco[d:] += piano[:-d][:, ::-1] * g
mix = (piano + eco) * 0.5 + baixo * 0.42 + bat * 0.5
t = np.arange(N) / SR
mix *= (np.clip(t / 0.03, 0, 1) * np.clip((DUR - t) / 1.6, 0, 1) ** 1.5)[:, None]
mix /= np.max(np.abs(mix)) / 0.8
with tempfile.TemporaryDirectory() as tmp:
    bruto = os.path.join(tmp, 'b.f32'); mix.astype(np.float32).tofile(bruto)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', bruto, '-c:a', 'pcm_s16le', sys.argv[2]], check=True)
print(f'{sys.argv[2]}: {DUR:.2f} s, {BPM:.0f} BPM; seções nas batidas {S_BUSCA}, {S_FALTA}, {S_GENTE}, {S_FECHO}')
