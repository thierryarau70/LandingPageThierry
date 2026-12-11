# THIERRY. Studio — From Chaos to Control (filme 3D)

Filme de 30 s sobre como sistemas personalizados, automação e IA resolvem o improviso nas empresas. O protagonista é o símbolo T.S extrudado em 3D. Ele não tem rosto: atua com postura, peso e tempo. As notificações se acumulam, o objeto entra em sobrecarga, o tempo congela, um "ímã" organiza o caos num sistema e a marca se revela em metal no escuro.

```bash
bash video/studio-3d/gerar.sh                    # tudo: build, trilha, render 1080×1920 e 1920×1080, mixagem
FORMATOS=vertical bash video/studio-3d/gerar.sh  # só um formato
SO_MONTAR=1 bash video/studio-3d/gerar.sh        # refaz só o áudio e a mixagem (reusa os quadros)
node video/studio-3d/render.cjs --formato vertical --escala 0.5 --previa 3,9.6,16.8,26.5   # quadros de inspeção
node video/studio-3d/render.cjs --formato vertical --escala 0.4 --fps 10 --sufixo -baixa  # prévia em movimento
```

Saída (fora do git): `video/out/studio-3d/thierry-studio-from-chaos-to-control-reels.mp4` (1080×1920) e `...-horizontal.mp4` (1920×1080), 30 fps, H.264 + AAC 48 kHz.

## Como funciona

- **Three.js 0.170 em TypeScript**, renderizado quadro a quadro: a página expõe `window.capture(t)`; o `render.cjs` abre o Chromium headless, pede cada quadro, lê os pixels crus (`readPixels`) por POST binário e envia direto para o FFmpeg. Não há gravação de tela nem relógio real, então o render é determinístico (o mesmo `t` sempre gera o mesmo quadro).
- **Materiais PBR** (`MeshPhysicalMaterial`): cerâmica fosca com micro-grão (mapa de normais procedural) e sheen, que vira metal grafite com verniz; cartões com chanfro real; ambiente `RoomEnvironment` (PMREM), sombras PCF suaves, sombra de contato, ACES, MSAA 4×, profundidade de campo (`BokehPass`) e motion blur por acúmulo de subquadros nas janelas de movimento rápido.
- **Composição por formato** (`src/layout.ts`): o vertical empilha (notificações acima do objeto; painel 2×3; fluxo em coluna; plano geral vertical), o horizontal espalha (notificações nas laterais; painel 3×2 em 3/4; fluxo em linha; assinatura com o objeto à esquerda). Não é recorte.
- **Trilha e efeitos originais** (`audio/build-audio.cjs`): síntese em Node a 48 kHz, 120 BPM, Lá menor. A camada de efeitos é independente e lê os mesmos eventos de `src/timeline.ts`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/config.ts` | Parâmetros centrais: paleta, fontes, cenas, textos, formatos, motion blur |
| `src/timeline.ts` | Mapa de batidas (BeatSync) e lista de efeitos (AudioTimeline) |
| `src/layout.ts` | Encenação por formato: posições, painel, fluxo e câmera (CameraRig keys) |
| `src/scene/StudioScene.ts` | Renderer, ciclorama, chão de sombra, pós-processamento, camada 2D |
| `src/scene/StudioLighting.ts` | Key, fill, rim, contraluz quente e softbox do light sweep |
| `src/scene/PhysicalMaterial.ts` | Materiais PBR e a interpolação cerâmica → metal |
| `src/scene/CinematicBrandReveal.ts` | Apagão em 3 tempos, MaterialTransformation e light sweep |
| `src/objects/BrandObject3D.ts` | Símbolo T.S oficial extrudado com chanfro (T, S e ponto separados) |
| `src/objects/BrandCharacterRig.ts` | Atuação: despertar, reações, sobrecarga, antecipação, trava |
| `src/objects/FloatingNotification3D.ts` | Placa com face de notificação e verso de módulo |
| `src/objects/NotificationOverload.ts` | Agenda e física das notificações, congelada e abertura do caos |
| `src/objects/MagneticAssembly.ts` | Voo magnético, giro de 180° e encaixe com recuo |
| `src/objects/Dashboard3D.ts` | Painel conceitual (módulos vivos desenhados por quadro) |
| `src/objects/WorkflowVisualization.ts` | Fluxo Mensagem → … → Responsável notificado, conduítes e pulsos |
| `src/overlay/KineticTitle.ts` | Tipografia cinética (máscara + desfoque) e assinatura |
| `src/camera/CameraRig.ts` | Macro, dolly, órbita, whip, rack focus e microtremor |

## Making of (Reels)

`making-of/` gera `thierry-studio-making-of-reels.mp4` (vertical, 34 s): 16 s mostrando o filme sendo criado com o
Claude e, em seguida, o próprio filme a partir do drop (12 s → 30 s), com a música emendada no mesmo andamento.

| Tempo | Cena | Conteúdo (tudo real) |
|---|---|---|
| 0–2 s | abertura | o filme pronto voltando do fim ao começo + "Esse comercial 3D foi criado com o Claude." |
| 2–6 s | 01 briefing | trecho do briefing e a mensagem "eu nao tenho mascote entao faça de outra forma." |
| 6–10 s | 02 código | trechos dos arquivos do filme sendo escritos e o total de linhas, contado pelo `render.cjs` |
| 10–13 s | 03 prévias e ajustes | quadros do filme e dois pedidos de ajuste enviados durante a produção |
| 13–16 s | 04 render | contador de quadros, prévia correndo o filme e o arquivo final |

```bash
MUSICA=caminho/kerala.mp3 bash video/studio-3d/making-of/gerar.sh
```

Precisa do filme vertical com a Kerala já montado (`SUFIXO=-kerala` no `gerar.sh`). O começo da música é ~25 dB mais
baixo que o drop; o `trilha.py` sobe essa introdução para a abertura não ficar muda.

## Estúdio (Reels)

`estudio/` gera `thierry-studio-estudio-reels.mp4` (vertical, 30 s): a tela de um notebook filmada no escuro, com um
estúdio de edição e o filme tocando no palco, com o som do filme. A interface é cenário; o que ela mostra sai do
filme: os quadros, as 6 cenas e seus tempos, os 57 eventos de som (registro e marcas na linha do tempo), as linhas de
`src/timeline.ts` que acendem quando cada evento acontece, os textos, a paleta e a onda da trilha. Os 10 cursores
representam as frentes do trabalho (câmera, luz, som, animação, tipografia, materiais, composição, ritmo, revisão e
render), não agentes separados; no fecho eles não param em cima do logo.

```bash
bash video/studio-3d/estudio/gerar.sh
```

## Mais sistema. (horizontal e vertical)

`sistema/` gera `thierry-studio-mais-sistema-horizontal.mp4` (1920×1080) e `-vertical.mp4` (1080×1920), com 25 s cada.
É uma peça curta de motion com esta sequência:

1. Num dock de apps genéricos (não são marcas de terceiros), o cursor escolhe o T.S, que toma a tela e explode no drop.
2. O pedido "Preciso de um sistema para organizar minha empresa." é digitado, com a câmera acompanhando o texto.
3. Uma grade de quadros reais do filme aparece, e o cursor clica em "Automatizar".
4. A lista "Menos [planilha, atraso…]" gira e para em "improviso.".
5. "Mais sistema." aparece em 3D (CSS), com peças do filme em volta.
6. O símbolo chega com respingos e fecha no logo oficial (`brand/logos`), com o site.

A peça usa as mesmas técnicas do resto do projeto: `window.setTime(t)`, Playwright e ffmpeg. A trilha é só a música
(`sistema/trilha.py`): mesmo andamento do filme, drop aos 3 s, sem efeitos sonoros, em −14 LUFS.

```bash
MUSICA=caminho/kerala.mp3 bash video/studio-3d/sistema/gerar.sh
```

## Em breve (Reels com locução)

`em-breve/` gera `thierry-studio-em-breve-reels.mp4` (vertical, 27,5 s): um teaser com locução. O texto na tela é a
própria fala, palavra por palavra, nos tempos de `em-breve/locucao.json`.

- **Roteiro:** "Já pensou em pagar caro por um curso de Claude… se já existe tudo na internet? A documentação é
  aberta. Os cursos oficiais são gratuitos. E tem exemplo pronto pra quase tudo. O que falta não é mais um curso. É
  ver funcionando na prática. No Thierry Studio, a gente usa o Claude pra construir sistemas, automações, e até este
  vídeo. Em breve, no Thierry Studio."
- **Locução:** voz "Afonso - Warm & Resonant" do HeyGen, guardada em `em-breve/locucao.flac`. Os tempos de cada
  palavra foram medidos no áudio com alinhamento forçado (torchaudio `MMS_FA`).
- **Imagens:** o cartão do curso e o preço são um exemplo ilustrativo (está escrito no cartão). Os cartões "Sistemas"
  e "Automações" são quadros reais do filme, e o cartão "Este vídeo" mostra linhas reais do `index.html` e a linha do
  tempo real da peça.
- **Trilha:** original, sintetizada em `em-breve/trilha.py` (piano elétrico, baixo e bateria leve a 88 BPM), 15 dB
  abaixo da voz. Também sai uma versão só com a voz (`-so-voz.mp4`), para pôr uma música pelo próprio Instagram.
- **Área segura:** nada importante fica acima de 270 px nem abaixo de 1650 px, onde o Reels põe a interface.
- **Com música fornecida:** `em-breve/com-musica.sh` põe uma música por baixo da locução (14 dB abaixo da voz) e gera
  `-homecoming.mp4`. A música não fica no repositório; o script explica a conta do andamento para o bumbo cair nos cortes.
- **Capa:** `node video/studio-3d/em-breve/capa.cjs` gera `thierry-studio-em-breve-capa.png` (1080×1920) a partir de
  `em-breve/capa.html`. O título, o preço e a frase ficam dentro do recorte quadrado da grade (y 420–1500).

```bash
bash video/studio-3d/em-breve/gerar.sh
```

## Limitações reais deste ambiente

- **Sem GPU**: o WebGL roda no SwiftShader (CPU). Um quadro 1080×1920 leva de 2 a 3 s; com motion blur, até cerca de 8 s. Cada formato leva cerca de 40 min. Por isso não há SSAO/GTAO em tela cheia: a oclusão é aproximada com a sombra de contato e o ambiente.
- **Blender não está instalado** (e o Cycles em CPU seria inviável no prazo), então todo o 3D é Three.js.
- **Remotion/R3F não foram usados**: o motor quadro a quadro próprio já dá render determinístico, sem baixar outro Chrome e com controle total do `readPixels`. A arquitetura em componentes segue a mesma ideia.
- **Trilha sintetizada**: é original e não há sample licenciado. As faixas citadas no briefing serviram só como referência de clima.
- **Domínio**: o briefing pedia "thierrystudio.co", mas esse domínio não responde. O fechamento usa o site real (`thierrystudio.com.br`) e o Instagram real (`@thierrystudio.co`). Para trocar, edite `COPY.url` em `src/config.ts`.
