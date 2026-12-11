# Vinhetas de quadro (3 s)

Modelo reutilizável de vinheta para abrir ou separar quadros dentro de um vídeo. Duração fixa de 3 s
(90 quadros a 30 fps), fundo escuro, um ícone em traço fino que se desenha, o título subindo palavra
por palavra e fade para o preto no fim, para o editor cortar seco.

```bash
node video/vinheta/vinheta.mjs video/vinheta/quadros/bora-tomar-um-vinho.json
```

Saem duas versões em `video/out/vinheta/`: 1920 × 1080 (ícone ao lado do título) e 1080 × 1920
(ícone acima). `FORMATOS=1920x1080` gera só uma; `STILLS=1` gera só quadros de conferência.

## Quadro novo

Copie um JSON de `quadros/` e troque:

- `titulo`: ` | ` quebra a linha; `*palavra*` vira o destaque em itálico, na cor `destaque`.
- `rotulo`: texto pequeno opcional acima do título (nome do programa, episódio).
- `cores`: fundo, brilho de fundo, linha do ícone, líquido, superfície do líquido, texto e destaque.
- `icone`: chave de `ICONES` em `vinheta.mjs`. Hoje existe `taca`; um ícone novo é um conjunto de
  traços SVG (viewBox 200 × 360), o contorno interno que recebe o líquido e os níveis vazio e cheio.

## Linha do tempo

| Tempo | O que acontece |
| --- | --- |
| 0,00–0,70 s | Brilho de fundo acende; o bojo da taça se desenha |
| 0,50–1,35 s | Haste, base e borda completam o traço; o vinho enche com a superfície ondulando |
| 0,78–1,40 s | O título sobe palavra por palavra |
| 1,30–1,85 s | O fio dourado sob o título se abre |
| 1,85–2,40 s | Um reflexo atravessa a taça |
| 2,62–3,00 s | Fade para o preto |

Durante os 3 s a cena aproxima devagar (escala 0,985 → 1,02), como um movimento de câmera.

Fonte do título: Cormorant Garamond (SIL Open Font License, em `fontes/`).
