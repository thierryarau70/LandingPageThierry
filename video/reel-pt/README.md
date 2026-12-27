# Reel de portfólio em português (THIERRY. Studio)

Duas versões, as duas horizontais (1920×1080), desenhadas quadro a quadro em HTML:

- `index.html` (versão 2, a atual): 30,5 s, 366 quadros a 12 qps (exportado a 24 qps), com os mesmos cortes, composições e movimentos do reel de motion design usado como referência, quadro por quadro, e a mesma música.
- Vertical para Reels (1080×1920): a mesma página com `?v=1` (`render.cjs --vertical`). Cada cena tem um palco de 1920×1080 centralizado e reduzido; fundos e transições ocupam a tela toda, e algumas cenas mudam de arranjo (círculos que vêm de cima e de baixo, faixas extras de projetos, caderno final com as páginas uma embaixo da outra). Usa a foto do Thierry no escritório (`assets/fotos/`): no avatar, na capa do caderno e na página final.
- Horizontal com a foto nova: `?foto=1` (`render.cjs --foto-nova`) troca só as três fotos; sem o parâmetro, sai a versão com o recorte antigo.
- `versao-1.html`: 35,5 s a 30 qps, só inspirada na referência, no ritmo de "Kerala" (125 BPM).

O que é da marca da referência foi trocado pelo THIERRY. Studio: cores Carbon, Paper e Signal (o laranja entra onde a referência usa verde-limão e rosa), símbolo T.S, telas reais dos projetos publicados, foto do Thierry (no avatar, na capa do caderno e na página final) e textos em português. O mascote, o logo, os ícones de programas e as cenas 3D da referência não aparecem; no lugar entram pinturas e esculturas de domínio público.

`window.setTime(segundos)` monta o quadro pedido (nada se mexe sozinho) e o `render.cjs` fotografa os quadros com o Playwright e junta tudo com o ffmpeg.

## Linha do tempo da versão 2 (quadros a 12 qps)

| Quadros | Cena |
|---|---|
| 0–12 | Pinturas de perto com glitch azul (Caravaggio, chamas, Sócrates), "Portfólio THIERRY." e círculo que abre para o branco |
| 13–18 | Fundo branco: "Portfólio ■ 2026" |
| 19–40 | Trigal de Van Gogh com as telas dos projetos se montando em pixels |
| 41–54 | Anel de círculos que se enchem com os projetos |
| 55–67 | Leque de telas com brilho laranja em retícula e "Clientes" escrito à mão |
| 68–87 | Querubins (Cabanel), teto de Tiepolo com glitches, mão no busto (Rembrandt) |
| 88–91 | Olho do retrato de Bronzino em mosaico, a caixa de seleção vira um quadrado laranja |
| 92–109 | Interface escura: "Precisa de um desenvolvedor?" digitado |
| 110–114 | Bolhas e o quadrado entre parênteses |
| 115–126 | Túnel laranja com o símbolo T.S e clique do cursor |
| 127–141 | Busto de mármore com projetos em volta: "Você encontrou um." |
| 142–161 | "THIERRY." entre faixas de projetos, dissolve em pixels |
| 162–188 | *Íris* de Van Gogh com a fita laranja em espiral |
| 189–219 | Avatar com a foto do Thierry, "fazendo o seu site" digitado, "Thierry está digitando" |
| 220–236 | Celular no horizonte laranja e card "Seu site está pronto." com clique em "Ver agora" |
| 237–249 | Vídeo de um projeto entre círculos brancos |
| 250–275 | Cabelo da Vênus, círculo que vira ponto, card "Bora tirar do papel." e cortina laranja |
| 276–311 | Mesa vista de cima com o caderno "THIERRY." abrindo e páginas passando |
| 312–365 | Caderno aberto: "Não tenha medo de descobrir o que funciona pra você.", "Bora trabalhar juntos!" e rodapé com @thierrystudio.co |

## Como gerar

```bash
cd video/reel-pt
NODE_PATH=$(npm root -g) node render.cjs --quadros f:0,57,120,250 --dir /tmp/reel   # conferir quadros (folha.jpg)
./trilha.sh "caminho/Zak Azoury - Circe.mp3" /tmp/trilha.wav
NODE_PATH=$(npm root -g) node render.cjs --trilha /tmp/trilha.wav --af "anull" --saida ../out/reel-pt/thierry-studio-reel-pt-identico.mp4
NODE_PATH=$(npm root -g) node render.cjs --vertical --trilha /tmp/trilha.wav --af "anull" --saida ../out/reel-pt/thierry-studio-reel-pt-vertical.mp4
NODE_PATH=$(npm root -g) node render.cjs --foto-nova --trilha /tmp/trilha.wav --af "anull" --saida ../out/reel-pt/thierry-studio-reel-pt-horizontal-foto-nova.mp4
```

A trilha ("Circe", Zak Azoury) foi enviada pelo Thierry e não está no repositório. A referência usa a música desde o início, na velocidade normal, entrando 0,07 s depois do primeiro quadro e com um fade de 25,8 s a 30 s; o `trilha.sh` monta exatamente isso. Conferido contra o áudio da referência: mesmo tempo (atraso zero) e 98% de correlação.

Versão 1: `node render.cjs --pagina versao-1.html --trilha caminho/kerala.mp3 --inicio 14.978 --saida ...` (Bonobo, "Kerala", também enviada pelo Thierry).

## Créditos das imagens

As pinturas e esculturas vêm do acervo aberto do The Metropolitan Museum of Art (Open Access, CC0, domínio público):

- Jacques Louis David, *A morte de Sócrates* (1787), 31.45
- Cabeça de jovem em mármore (romana), 248895
- Vincent van Gogh, *Trigal com ciprestes* (1889), 436535
- Vincent van Gogh, *Íris* (1890), 436528
- Alexandre Cabanel, *O nascimento de Vênus* (1875), 435831 (só os querubins e o cabelo)
- Bronzino, *Retrato de um jovem* (anos 1530), 435802
- Giovanni Battista Tiepolo, *Alegoria dos planetas e continentes* (1752), 437790
- Caravaggio, *A negação de São Pedro* (1610), 437986
- Rembrandt, *Aristóteles com um busto de Homero* (1653), 437394

Fonte manuscrita: Caveat (SIL Open Font License, em `assets/fonts/Caveat-OFL.txt`).
