---
name: thierry-studio-3d-motion
description: Cria filmes publicitários 3D na identidade do THIERRY. Studio (símbolo T.S como protagonista sem rosto, estúdio claro → revelação escura em metal), renderizados quadro a quadro com Three.js + Playwright + FFmpeg, com trilha e efeitos sonoros originais sincronizados a um mapa de batidas. Gera vertical (Reels 1080×1920) e horizontal (1920×1080) com composições próprias. Use quando pedirem "comercial 3D", "vídeo 3D da marca", "filme do studio", "motion 3D", "vídeo estilo Apple/Linear/BUCK", "transformar caos em sistema", ou um novo vídeo 3D sobre outro problema de negócio (agenda, estoque, atendimento, financeiro…) com a marca THIERRY. Studio.
---

# THIERRY. Studio — filme 3D

Motor pronto em `video/studio-3d/` (filme de referência: "From Chaos to Control"). Para um novo filme, **reaproveite o motor e troque o roteiro**: quase tudo muda só em `src/config.ts`, `src/timeline.ts` e `src/layout.ts`.

## Fluxo obrigatório

1. **Auditoria**: leia `brand/BRAND_GUIDELINES.md`, `brand/DESIGN_TOKENS.json` e `brand/logos/`. Se houver vídeo de referência, analise quadro a quadro (folhas de contato com `ffmpeg -vf fps=4,tile`) e meça o BPM. Veja [storytelling](references/storytelling.md).
2. **Roteiro + mapa de batidas**: 6 atos na estrutura problema → sobrecarga → virada → solução → marca, com cortes nas batidas. Escreva primeiro `timeline.ts`, porque imagem e som leem dele.
3. **Encenação por formato** em `layout.ts`. O vertical empilha e o horizontal espalha; nunca é recorte. Veja [camera-system](references/camera-system.md).
4. **Prévias**: `node render.cjs --formato F --escala 0.5 --previa t1,t2,...` e monte uma folha de contato. Depois faça a prévia em movimento com `--escala 0.4 --fps 10`.
5. **Inspeção** com o [quality-checklist](references/quality-checklist.md); corrija e repita.
6. **Final**: `bash video/studio-3d/gerar.sh`, com uns 40 min por formato em CPU. Valide com ffprobe (resolução, 30 fps, duração, AAC 48 kHz) e loudness (`ebur128`, cerca de -14 LUFS). Nunca declare pronto sem renderizar e conferir.

## Regras que não se negociam

- Identidade oficial: Carbon #0D0D0D, Graphite #1C1C1C, Concrete #A1A1A1, Paper #F3F0EA e Signal Orange #FF6A2B, com o laranja em ≤5% da área. Use Archivo 900 em caixa alta com -0.045em para títulos e IBM Plex Mono para rótulos. Todo título termina no quadrado laranja. Não redigite o nome da marca em fonte: use os SVGs de `brand/logos`. Veja [brand-identity](references/brand-identity.md).
- Sem mascote, sem rosto: o símbolo T.S atua por postura, peso e tempo. Veja [animation-principles](references/animation-principles.md).
- Não invente cases, números, resultados ou clientes. Funcionalidades mostradas são **conceituais** e devem trazer o rótulo "EXEMPLO CONCEITUAL · SISTEMA SOB MEDIDA".
- Evite neon, visual gamer, partículas, glassmorphism em excesso, cards HTML chapados e transições de template. Veja [art-direction](references/art-direction.md).
- Não sobrescreva vídeos existentes: cada filme tem sua pasta em `video/out/<nome>/`. Não faça push na main.
- Documente limitações reais (sem GPU → SwiftShader; sem Blender) no README do filme.

## Referências

[art-direction](references/art-direction.md) · [brand-identity](references/brand-identity.md) · [3d-materials](references/3d-materials.md) · [camera-system](references/camera-system.md) · [lighting-system](references/lighting-system.md) · [animation-principles](references/animation-principles.md) · [sound-design](references/sound-design.md) · [storytelling](references/storytelling.md) · [rendering](references/rendering.md) · [quality-checklist](references/quality-checklist.md)

## Adaptar para outro problema de negócio

- `COPY.problems`: 6 mensagens reais da dor do cliente (curtas, até ~32 caracteres), com rótulo de canal genérico (sem marcas de terceiros).
- `COPY.noise`: 15 a 20 ruídos curtos.
- `COPY.modules`: 6 módulos do sistema. Para módulos novos, adicione um `case` em `drawModule` (`src/objects/faces.ts`), só com UI conceitual e sem números de resultado.
- `COPY.flow`: 5 passos da automação.
- `COPY.verbs` e `COPY.claim`: os verbos e a frase de fechamento.
- Ajuste tempos em `timeline.ts` (sempre em múltiplos de `BEAT`) e as posições em `layout.ts`. A trilha acompanha sozinha.
