# Séries diárias do Instagram

Dois modelos para publicar todo dia sem desenhar cada peça do zero. Os dois seguem o sistema visual de
`brand/social` (grade de seis colunas, etiqueta, numeração, título em Archivo 900 com ponto quadrado, rodapé com o
logotipo) e usam a mesma técnica dos vídeos do estúdio: uma página HTML desenhada a partir do tempo
(`window.setTime(t)`), fotografada quadro a quadro com o Playwright e montada com o ffmpeg.

O calendário da primeira semana, com as legendas, está em [`semana-01.md`](semana-01.md).

## Carrossel animado (`carrossel/`)

Cada pauta é um arquivo JSON em `carrossel/pautas/`. O render gera, por slide, um vídeo curto (4 a 6 s, sem som) e
a imagem do quadro final.

```bash
node video/series/carrossel/render.cjs video/series/carrossel/pautas/01-pedido-de-orcamento.json
node video/series/carrossel/render.cjs video/series/carrossel/pautas/01-pedido-de-orcamento.json --fotos   # só as imagens
```

Saída (fora do git) em `video/out/series/<id>/`: `slide-01.mp4`…, `slide-01.png`… e `folha.jpg` (começo, meio e fim
de cada slide, para conferir). O render avisa quando o conteúdo de um slide passa da área útil.

Cada slide tem `tipo`, `tema` (`carbon` ou `paper`) e `etiqueta`. Em qualquer texto, `*palavra*` sai em destaque.

| Tipo | Para quê | Campos |
|---|---|---|
| `capa` | Abertura | `titulo` (linhas), `sub`, `fit` |
| `fluxo` | Passos ligados por um fio | `cabeca`, `modo` (`manual` ou `auto`), `passos` (`t`, `d`, `alerta`), `nota` |
| `pontos` | Título e afirmações numeradas | `titulo`, `pontos` |
| `comparar` | Duas colunas, linha por linha | `cabeca`, `colunas`, `linhas` |
| `lista` | 01, 02, 03 com palavra forte e explicação | `cabeca`, `itens`, `corpo` |
| `mito` | Frase riscada e a correção | `mito`, `verdade` (linhas), `porque` |
| `prompt` | Texto para copiar; `[campos]` em destaque | `cabeca`, `linhas`, `corpo`, `nota` |
| `ideia` | Numeral grande, frase e explicação | `n`, `origem`, `titulo`, `porque` |
| `fecho` | Pergunta ou chamada, com o bloco laranja | `titulo`, `sub`, `cta` |

Regras do modelo:

- Linha de título terminada em ponto recebe o ponto quadrado laranja. `fit` é o tamanho máximo do título; a página
  reduz a fonte até a linha mais larga caber.
- O cabeçalho, o rodapé e o título da capa já estão no quadro zero, para a miniatura nunca sair vazia.
- No `fluxo` em modo `auto`, um pulso laranja percorre o fio e acende cada passo. Em modo `manual`, os passos entram
  devagar e o fio é tracejado.
- Exemplos de processo são ilustrativos. Use o campo `nota` para dizer isso no slide (`Exemplo ilustrativo`,
  `Exemplo conceitual · sistema sob medida`). Não invente números, cases nem resultados.

## Reel "Feito com Claude" (`feito-com-claude/`)

Um bastidor por episódio: gancho → 01 o pedido → 02 o código → 03 o resultado → fecho (19 s, 1080×1920).
O que aparece vem do trabalho real: o pedido, as linhas do arquivo indicado (o total de
linhas é contado pelo `render.cjs`) e o resultado, que pode ser uma grade de imagens ou um vídeo já gerado tocando
na cena 03, com uma ficha ao lado.

```bash
bash video/series/feito-com-claude/gerar.sh video/series/feito-com-claude/episodios/01-video-em-breve.json
node video/series/feito-com-claude/render.cjs video/series/feito-com-claude/episodios/01-video-em-breve.json --fotos
```

Saída em `video/out/series/<id>/`: `reels.mp4` (com a trilha, em −14 LUFS) e `mudo.mp4` (para pôr uma música pelo
próprio Instagram). A trilha é original, sintetizada em `feito-com-claude/trilha.py` a 88 BPM, sem efeitos sonoros;
as cenas duram um número inteiro de batidas (`batidas` no episódio, padrão `[4, 7, 6, 6, 5]`).

Campos do episódio: `numero`, `gancho` (linhas), `pedido` (`cabeca`, `texto`, `nota`), `codigo` (`cabeca`,
`arquivo`, `de`, `ate`, `contar`, `rotulo`), `resultado` (`cabeca`, `imagens`, `nota`) e `fecho` (`titulo`, `sub`,
`cta`). O `texto` do pedido pode ser a mensagem literal ou uma versão reescrita por quem pediu; só diga "do jeito que foi
escrito" na `cabeca` quando for literal. As imagens devem ser o resultado de verdade.

Quando o resultado é um vídeo, o episódio leva também `formato: "quadros"`, `video` (`arquivo`, `inicio`) e `fatos`
(pares de rótulo e valor), e cada item de `imagens` pode ser `{ "video": …, "t": segundos }`. O vídeo precisa já
estar gerado em `video/out` (o episódio 01 usa o teaser de `video/studio-3d/em-breve`).

Episódios: `01-video-em-breve.json` (publicado na semana 01) e `reserva-figurinhas.json` (exemplo do resultado em
grade de imagens, não publicado).

Área segura do Reels: nada importante fica acima de 270 px nem abaixo de 1650 px.

## Reel "Novidade da semana" (`novidade/`)

Uma novidade de IA por edição, em cinco cenas: gancho → 01 o que saiu → 02 o que muda para uma empresa → 03 o que
ainda não dá para afirmar → fecho (20 s, 1080×1920). Usa a mesma trilha da série "Feito com Claude".

```bash
bash video/series/novidade/gerar.sh video/series/novidade/edicoes/01-dots-chatgpt.json
```

Campos da edição: `numero`, `url` (página oficial do anúncio), `gancho`, `semana`, `saiu` (`cabeca`, `fatos`,
`fonte`), `muda` (`cabeca`, `pontos`), `falta` (`cabeca`, `pontos`) e `fecho`. O render recusa a edição sem `url` e
sem `saiu.fonte`: a novidade precisa ter sido lida na página de quem lançou, e o vídeo só afirma o que está lá.

