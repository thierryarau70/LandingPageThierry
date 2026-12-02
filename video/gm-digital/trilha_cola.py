"""Monta a trilha da GM a partir do refrão de "Cola" (122 BPM): subida sem voz, refrão começando só com a eletrônica,
voz entrando no 5º compasso e o refrão em loop, reiniciando na cena do site e na chamada final.
Uso: python3 loop_cola.py <pasta com cola.wav e sep/htdemucs/cola> <saida_com_voz.wav> <saida_sem_voz.wav>"""
import subprocess, sys, numpy as np
pasta, saida, saida_sv = sys.argv[1:4]
SR = 44100; B = 60 / 122; T0 = 39.38          # batida do drop (bombo medido)
def ler(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(b, dtype=np.float32).reshape(-1, 2).copy()
cheia = ler(f'{pasta}/cola.wav'); sem_voz = ler(f'{pasta}/sep/htdemucs/cola/no_vocals.wav')
n = min(len(cheia), len(sem_voz)); cheia, sem_voz = cheia[:n], sem_voz[:n]
X = int(0.03 * SR)                              # 30 ms de crossfade em cada emenda
def trecho(fonte, comp_ini, comp_fim, cauda):    # compassos da música (0 = drop); a cauda passa do fim para o crossfade
    a = int(round((T0 + comp_ini * 4 * B) * SR)); b = int(round((T0 + comp_fim * 4 * B) * SR))
    return fonte[a:b + (X if cauda else 0)]
# (fonte, compasso inicial, compasso final) na ordem do vídeo; cada compasso = 4 batidas do vídeo
plano = [('sv', -2, 0),      # batidas 0–8: subida, sem voz
         ('sv', 0, 4),       # 8–24: começo do refrão só com a eletrônica
         ('cv', 4, 12),      # 24–56: a voz entra e o refrão segue até o fim
         ('cv', 0, 8),       # 56–88: refrão de novo (loop) na cena do site
         ('cv', 0, 2)]       # 88–96: e de novo na chamada final
def montar(forcar_sem_voz):
    partes = [trecho(sem_voz if (f == 'sv' or forcar_sem_voz) else cheia, a, b, k < len(plano) - 1) for k, (f, a, b) in enumerate(plano)]
    rampa = np.sin(np.linspace(0, np.pi / 2, X))[:, None]
    out = partes[0]
    for p in partes[1:]:                          # a cauda do trecho anterior some enquanto o próximo entra: a duração não muda
        junta = out[-X:] * rampa[::-1] + p[:X] * rampa
        out = np.concatenate([out[:-X], junta, p[X:]])
    return out
for arq, sv in [(saida, False), (saida_sv, True)]:
    y = montar(sv)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', arq], input=y.astype(np.float32).tobytes(), check=True)
    print(arq, round(len(y) / SR, 3), 's')
