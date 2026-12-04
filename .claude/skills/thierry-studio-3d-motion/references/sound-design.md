# Som

Tudo é sintetizado em `audio/build-audio.cjs` (48 kHz). Há duas camadas independentes, ambas lidas de `timeline.ts`:

**Trilha** (120 BPM, Lá menor, Am9 – Fmaj7 – Cmaj9 – G6):
- 0–2 s: pad filtrado entrando.
- 2–9,8 s: arpejo em colcheias abrindo o filtro, bumbo abafado (a partir de 4 s) e chimbal (a partir de 6 s).
- 9,8 s: **tape stop** (varispeed da própria trilha até parar); depois drone grave.
- 12–22 s: groove completo (bumbo 4/4, palma em 2 e 4, chimbal, baixo em colcheias com sidechain), arpejo em semicolcheias a partir de 18 s e sinos em 20 s.
- 22–27 s: escuro (pad grave + baixo longo), acorde final na assinatura e cauda.

**Efeitos** (mixados a 0.8, cerca de -19 LUFS sozinhos, propositalmente discretos): `ping` nas 6 mensagens, `pop` curto nos ruídos, `tapeStop`, `riser` + `whooshRev` antes do drop, `impact` + `magnet` no drop, `snap` em cada encaixe, `lock`, `tick` em cada nó do fluxo, `chime`, `whoosh` no whip, 3 `clack` no apagão, `sub`, `sweep` no light sweep e a **assinatura sonora original** (Mi–Lá–Mi em sino FM sobre impacto sub).

**Mix**: soma com saturação suave e, na montagem, `loudnorm` I=-14 LUFS / TP -1 dBTP, AAC 256 kbps 48 kHz. Confira com `ffmpeg -af ebur128`. Se a música de um cliente entrar no lugar da trilha, use só `efeitos.wav` por baixo (cerca de 0.6) e alinhe o drop da faixa a 12 s.
