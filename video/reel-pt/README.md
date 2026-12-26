# Reel de portfólio em português (THIERRY. Studio)

Vídeo de 35,5 s, horizontal (1920×1080, 30 qps). O ritmo e o tipo de animação seguem um reel de motion design usado como referência, mas tudo foi refeito na identidade do estúdio: as cores Carbon, Paper e Signal, o símbolo T.S, as telas reais dos projetos publicados e a foto do Thierry. Os textos são em português.

O `index.html` desenha cada instante com `window.setTime(segundos)` e o `render.cjs` fotografa os quadros com o Playwright e monta o mp4 com o ffmpeg. As cenas duram um número inteiro de batidas (125 BPM).

## Cenas (em batidas)

| # | Batidas | Cena |
|---|---|---|
| 1 | 4 | Pinturas bem de perto (Sócrates, busto de mármore), "Portfólio" e "THIERRY. Studio" digitados |
| 2 | 2 | Fundo Paper: "Portfólio ■ 2026" |
| 3 | 8 | Trigal de Van Gogh com as telas dos projetos chegando em 3D |
| 4 | 4 | Órbita de círculos que se enchem com os projetos |
| 5 | 4 | Leque de telas com brilho laranja e "Projetos" desenhado à mão |
| 6 | 4 | Querubins (Cabanel) e olho do retrato de Bronzino com caixa de seleção |
| 7 | 6 | Interface escura: "Precisa de um dev?" digitado |
| 8 | 2 | Quadrado laranja vira losango entre parênteses |
| 9 | 4 | Túnel de quadrados com o símbolo T.S e clique do cursor |
| 10 | 6 | Foto do Thierry com projetos em volta: "Você encontrou um." |
| 11 | 6 | "THIERRY." gigante entre faixas de projetos, transição em pixels |
| 12 | 6 | Chat: "construindo o seu site", "Thierry está digitando" |
| 13 | 6 | "Seu site está no ar." e clique em "Ver agora", que abre o vídeo de um projeto |
| 14 | 4 | "Bora tirar sua ideia do papel." |
| 15 | 8 | Caderno escrito à mão: "Bora trabalhar juntos!", @thierrystudio.co |

## Como gerar

```bash
cd video/reel-pt
NODE_PATH=$(npm root -g) node render.cjs --quadros cenas --dir /tmp/reel   # conferir os quadros (folha.jpg)
NODE_PATH=$(npm root -g) node render.cjs --trilha caminho/kerala.mp3 --inicio 14.978 --saida ../out/reel-pt/thierry-studio-reel-pt-horizontal.mp4
```

A trilha (Bonobo, "Kerala") foi enviada pelo Thierry e não está no repositório. A primeira batida do trecho usado cai em 14,978 s.

## Créditos das imagens

As pinturas e esculturas vêm do acervo aberto do The Metropolitan Museum of Art (Open Access, CC0, domínio público):

- Jacques Louis David, *A morte de Sócrates* (1787), 31.45
- Cabeça de jovem em mármore (romana), 248895
- Vincent van Gogh, *Trigal com ciprestes* (1889), 436535
- Alexandre Cabanel, *O nascimento de Vênus* (1875), 435831 (só o recorte dos querubins)
- Bronzino, *Retrato de um jovem* (anos 1530), 435802
- Giovanni Battista Tiepolo, *Alegoria dos planetas e continentes* (1752), 437790

Fonte manuscrita: Caveat (SIL Open Font License, em `assets/fonts/Caveat-OFL.txt`).
