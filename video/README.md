# Vídeo de divulgação

Gerador do vídeo vertical (1080×1920) de divulgação do site, no mesmo visual do site: campo ASCII e textos que se decodificam. A narração feminina em pt-BR é gerada pela HeyGen.

```bash
bash video/build.sh            # escolhe uma voz feminina em português
bash video/build.sh <voice_id> # ou usa uma voz específica (veja video/out/vozes.json)
```

Precisa do `HEYGEN_API_KEY` no ambiente, de `ffmpeg` e do Chromium do Playwright. O roteiro fica em `narrar.mjs` e as cenas em `promo.html`. A pasta `video/` fica fora do build do Nuxt, e `video/out/` não vai para o git.

## Reels "eu faço motion"

Vídeo vertical de ~37 s, no visual claro do site, divulgando o serviço de motion design para diversos nichos, com narração masculina e calma em pt-BR (voz Murilo da HeyGen, com legenda sincronizada palavra a palavra) e trilha sintetizada.

```bash
bash video/build-motion.sh              # narração com a voz Murilo (masculina)
bash video/build-motion.sh <voice_id>   # ou outra voz da HeyGen
REUSAR_VOZ=1 bash video/build-motion.sh # remonta sem gerar a voz de novo
```

O roteiro fica em `narrar-motion.mjs`, as cenas em `motion.html` e a trilha em `trilha.mjs`. Resultado: `video/out/motion/reels-motion-thierry.mp4`.

## Stories de divulgação do site

Vídeo vertical de ~1min40, no visual claro do site e sem legenda, com todas as informações do site: landing page por R$ 600, site completo e sistemas com valor a combinar, o que está incluso, como funciona e prazos, benefícios, automações com IA, adicional de R$ 997 e sistemas com IA sob orçamento, nichos, projetos, sobre mim e contato. Narração do Murilo (HeyGen) e animações suaves.

```bash
VIDEO=site bash video/build-motion.sh              # gera a voz e monta o vídeo
VIDEO=site REUSAR_VOZ=1 bash video/build-motion.sh # remonta sem gerar a voz de novo
```

O roteiro fica em `narrar-motion.mjs` (`SCRIPTS.site`) e as cenas em `site.html`. Resultado: `video/out/site/stories-site-thierry.mp4`.

Versão curta (~44 s), com as mesmas cenas e os pontos principais: `VIDEO=curto bash video/build-motion.sh` (roteiro em `SCRIPTS.curto`). Resultado: `video/out/curto/stories-curto-thierry.mp4`.

## "Sistema com IA ou landing page?"

Vídeo vertical de ~56 s, escuro e tecnológico (campo ASCII, grade em perspectiva, HUD e textos que se decodificam). Ele pergunta se o cliente quer um sistema com IA ou só uma landing page, mostra 5 funções da IA, cada uma com uma demonstração animada (atendimento no WhatsApp 24h, agenda e orçamentos, clientes prontos para fechar, áudio que vira dados, relatórios e emails automáticos), oferece a landing page ou catálogo como alternativa (sem preço) e fecha com o pedido de orçamento pelo WhatsApp. A narração é do Murilo na velocidade natural (abaixo de 1 soa robótica), sem trilha (`SEM_TRILHA=1` é o padrão desse vídeo).

```bash
VIDEO=ia bash video/build-motion.sh              # gera a voz e monta o vídeo
VIDEO=ia REUSAR_VOZ=1 bash video/build-motion.sh # remonta sem gerar a voz de novo
```

O roteiro fica em `narrar-motion.mjs` (`SCRIPTS.ia`) e as cenas em `ia.html`. Resultado: `video/out/ia/reels-ia-thierry.mp4`. Se o `fetch` do Node não passar pelo proxy da sessão, rode com `NODE_USE_ENV_PROXY=1`.

## "Como funciona um agente de IA"

Reels vertical de ~50 s no design branco do site (fundo `#f5f7fc`, roxo `#5745cb`, campo ASCII claro e textos que se decodificam). Ele explica o que é um agente de IA comparando com um robô comum (entende, decide e executa), mostra como funciona (recebe a mensagem, consulta agenda, planilha e sistema, e age) e dá três exemplos animados: horário marcado às 23h, pedido no WhatsApp com orçamento, link de pagamento e estoque, e o resumo do dia. Fecha com "eu crio o seu agente" e o contato pelo WhatsApp. A narração é do Murilo, com a trilha sintetizada por baixo.

```bash
VIDEO=agente VOZ_GRATIS=1 bash video/build-motion.sh # gera a voz pelo modelo gratuito da HeyGen e monta o vídeo
VIDEO=agente REUSAR_VOZ=1 bash video/build-motion.sh # remonta sem gerar a voz de novo
```

`VOZ_GRATIS=1` usa o modelo gratuito da HeyGen (`heygen-voice-1-turbo-free`), que não gasta crédito de API mas tem limite diário. O roteiro fica em `narrar-motion.mjs` (`SCRIPTS.agente`) e as cenas em `agente.html`. Resultado: `video/out/agente/reels-agente-thierry.mp4`.

## Reels de rebranding (THIERRY. Studio)

Vídeo vertical de 35 s (70 batidas a 120 BPM) apresentando a nova identidade: o nome antigo riscado, o wordmark em travelling (a câmera percorre as letras e recua até a assinatura), seis projetos reais com a tela web e a de celular, os três pilares em faixas que correm em sentidos alternados, o sistema (padrão do símbolo T.S, paleta e tipografia) e a chamada final. Não tem narração; os cortes seguem uma grade de batidas para sincronizar com a música.

```bash
node video/rebranding.mjs                                          # 120 BPM, mudo
BPM=122 node video/rebranding.mjs                                  # outro andamento
BPM=122 MUSICA=trilha.mp3 INICIO=12.5 node video/rebranding.mjs    # com trilha, a partir de 12,5 s da música
STILLS=1 node video/rebranding.mjs                                 # só quadros de conferência
```

Os projetos que aparecem ficam em `REEL_PROJECTS`, no topo de `rebranding.mjs`. As cenas usam a geometria da marca (`brand/scripts/geometry.mjs`) e as capturas de `public/projetos`. Resultado: `video/out/rebranding/reels-rebranding-thierry-studio.mp4`. A trilha é escolhida por quem publica; confira os direitos de uso da música no Instagram.

A grade segue frases de 4 compassos: nome antigo nas batidas 0–4, wordmark 4–12, projetos 12–36 (um compasso cada), três faixas em movimento 36–48, sistema 48–60 e chamada final nas 10 batidas finais. Para sincronizar, faça a entrada da batida da música cair na batida 4: `INICIO` = instante dessa entrada − 4 batidas. Com "Territory", do The Blaze (120 BPM, versão do vídeo oficial, batida em 2:20,11), fica `BPM=120 INICIO=138.11`; o arquivo da música não entra no repositório.

## Reels "agentes de IA e sites" (vídeo de produto)

Reels vertical (1080×1920) de ~33 s, sem narração, no estilo de vídeo de lançamento: frases curtas que entram palavra por palavra, peças de tela flutuando sem moldura, câmera sempre em movimento e cortes secos na batida da trilha. A história: a abertura é uma tela de bloqueio às 23:04, em modo descanso, com a mensagem de uma cliente chegando pelo WhatsApp; o agente de IA responde e marca a consulta, o resumo do dia mostra os atendimentos, depois um site é montado e publicado, e o fecho traz o prazo real do site (primeira versão em 35 horas, no ar em até 5 dias) e o contato.

```bash
cd video/reels-agentes-sites
node trilha.mjs ../out/agentes-sites/trilha.wav 112                 # trilha sintetizada, 112 batidas por minuto
node render.cjs --quadros cenas --saida ../out/agentes-sites/quadros  # fotos de cada cena para conferir (folha.jpg)
node render.cjs --trilha ../out/agentes-sites/trilha.wav --saida ../out/agentes-sites/reels-agentes-sites-thierry.mp4
```

As cenas ficam em `reels-agentes-sites/index.html`: cada `<section>` dura `data-dur` batidas e os tempos dos itens (`data-b`) também são em batidas. As mesmas durações estão em `CENAS`, no `trilha.mjs`; mudou uma, mude a outra. Nada é gravado da tela: a página desenha o quadro de cada instante (`window.setTime`) e o `render.cjs` fotografa e junta com o ffmpeg, então não use `transition`, `animation` nem `setTimeout`. `window.FPS = 30` gera na metade do tempo, para testar. As fontes (Space Grotesk e Inter, licença OFL) ficam em `fontes/`. Clientes, conversas e números das telas são de exemplo; o prazo e o endereço do site vêm de `app/utils/offer.ts` e do `nuxt.config.ts`.

## Vídeo de serviços THIERRY. Studio (horizontal e vertical)

Vídeo de 47 s (96 batidas a 122 BPM, o andamento da faixa "Sun", de Gallago) na identidade THIERRY. Studio (`brand/BRAND_GUIDELINES.md`): Carbon, Paper e uma única peça em Signal Orange, Archivo 900 em caixa alta com o ponto quadrado, rótulos em IBM Plex Mono, grade de colunas visível, fios de 1 px e raio 0. Os contornos do logo são os de `brand/logos` (nada redigitado em fonte).

Roteiro: a grade se desenha e o quadrado laranja vira a assinatura · "Design. Software. Inteligência." · "O que eu construo" com os cinco serviços · para cada serviço de `app/data/services.ts`, um cartão "Nº 0X — Serviço" (título digitado, número e hachura) seguido das telas reais: **landing pages** (gravação e celular da Dra. Emile Vitória, com o cursor tocando em "Agendar minha avaliação" e a mensagem pronta no WhatsApp), **sites institucionais** (Centro de Isoladas, com o cursor tocando em "Conheça as turmas" no celular), **software sob medida** (Agenda Emi e Nexo, com o diagrama UI — API — IA), **inteligência artificial** (agentes Léo, Marcos e Ás) e **automação e integrações** (site → WhatsApp → agenda → planilha → e-mail, com o ponto percorrendo o fluxo, e a Plataforma Prumo) · mosaico com "12 projetos no ar" · "Inicie seu projeto" com o cursor clicando no botão, Instagram, site e WhatsApp. As fichas usam nome, tipo, status e endereço de `app/data/projects.ts`; só aparecem projetos visíveis no site.

Os efeitos sonoros (whoosh nos cortes, impacto nos títulos, teclas na digitação, clique do mouse, sino nas confirmações, blips no fluxo) saem dos próprios atributos das cenas, então acompanham qualquer mudança de tempo. Com `MUSICA`, a música entra por baixo dos efeitos; sem ela, sai uma trilha sintetizada no mesmo andamento. Para trocar de música, meça o BPM (`python3 batidas.py faixa.mp3` da skill de vídeo de produto), ponha o valor em `BPM` no `index.html` e escolha o `INICIO` para a entrada forte cair numa batida de corte. A música não vai para o git.

```bash
MUSICA=sun.mp3 INICIO=43.506 bash video/servicos/gerar.sh   # com a música: o drop cai na batida 8 (manifesto)
bash video/servicos/gerar.sh                    # trilha sintetizada
FORMATOS=vertical bash video/servicos/gerar.sh  # só um formato
node video/servicos/render.cjs --formato vertical --quadros cenas --saida video/out/servicos/quadros   # conferir antes
```

Saídas em `video/out/servicos/`: `servicos-horizontal.mp4` (1920×1080), `servicos-vertical.mp4` (1080×1920), as versões `-so-efeitos.mp4` (sem trilha, para pôr outra música por baixo) e os áudios separados (`musica-*.wav`, `efeitos-*.wav`, `mix-*.wav`). As cenas ficam em `servicos/index.html` (`?formato=vertical` mostra a versão vertical; peças `.pos` têm uma posição por formato) e o motor de animação em `servicos/motor.js`. A mensagem do WhatsApp na cena de landing pages é um exemplo.

## Vídeo de serviços da Agência GM Digital (horizontal e vertical)

Vídeo de 54 s (96 batidas a 106 BPM, no andamento de "Omen", de Disclosure) apresentando a Agência GM Digital / Grupo GM, feito a partir do material público deles: o site agenciagmdigital.com.br, a "Apresentação geral GM Digital 2024" (PDF no Google Drive) e a bio pública do Instagram @agenciagmdigital. Identidade do site: azul #3BA0FF, marinho #242A56, fundo claro #EFF2FF, Poppins e Open Sans.

Roteiro: anéis e o logo se revelando com "Uma agência de laços." · "Social media, tráfego pago, consultorias e soluções que mudam empresas!" · "11 anos de mercado" com GM Digital, GM Assessoria e GM Capacita · os seis serviços do site · o perfil do Instagram com os posts e "+7 mil layouts e vídeos produzidos" · tráfego pago com "+R$ 4 mi de retorno" (gráfico ilustrativo) · fotos de palestras com "+20 mil alunos capacitados" · o site da GM rolando depois do clique em "Saiba mais agora" · números · logos dos clientes · Gabriel Martins com "Nossa meta é mudar milhões de vidas." · "Gostaria de iniciar um projeto conosco?" com o clique em "Fale conosco" e os contatos.

```bash
bash video/gm-digital/preparar.sh                                    # baixa e separa o material público (video/out/gm-digital/assets)
MUSICA=sun.mp3 INICIO=43.506 bash video/gm-digital/gerar.sh          # com "Sun" (exige BPM = 122 no index.html)
MUSICA=cola.mp3 INICIO=35.446 bash video/gm-digital/gerar.sh         # com "Cola" (BPM = 122 no index.html): drop na batida 8 e o segundo drop na chamada final
python3 -m demucs --two-stems=vocals -n htdemucs -o sep omen.wav     # separa voz e instrumental (pip install demucs)
python3 video/gm-digital/trilha_loop.py --musica omen.wav --sep sep/htdemucs/omen --t0 18.627 --bpm 106.05 \
  --plano sv:16:18,sv:18:22,cv:22:30,cv:18:26,cv:18:20 --saida omen-loop.wav --saida-sem-voz omen-loop-sem-voz.wav
MUSICA=omen-loop.wav INICIO=0 bash video/gm-digital/gerar.sh          # versão atual: "Omen" (Disclosure), 106 BPM, refrão em loop
node video/gm-digital/render.cjs --formato vertical --quadros cenas --saida video/out/gm-digital/quadros   # conferir antes
```

Os logos, fotos e capturas da GM ficam só em `video/out/gm-digital/` (fora do git); o motor é uma cópia do de `servicos/`.

## THIERRY. Studio — From Chaos to Control (3D)

Filme 3D de 30 s (Three.js renderizado quadro a quadro, trilha e efeitos originais), vertical para Reels e horizontal. O símbolo T.S é o protagonista: o caos das notificações vira um sistema organizado e a marca se revela em metal no escuro. Detalhes em `studio-3d/README.md`.

```bash
bash video/studio-3d/gerar.sh
```

Resultado: `video/out/studio-3d/thierry-studio-from-chaos-to-control-{reels,horizontal}.mp4`.

## Site na tela, com câmera virtual

Gravação HD de um site de verdade num monitor 3D filmado por uma câmera de celular virtual (1080×1920). Detalhes em `tela-hd/README.md`.

## Reels da assistência técnica

Três Reels verticais (1080×1920, 30 fps, sem som) na identidade THIERRY. Studio, divulgando manutenção de computadores e notebooks: "Seu PC está lento?" (~20 s), "Seu PC, do seu jeito" com a placa-mãe montada peça por peça (~21 s) e "Poeira esquenta o seu PC" com a ventoinha (~19 s). Todos fecham com orçamento grátis pelo WhatsApp, e-mail, site e Instagram.

```bash
node video/assistencia/render.cjs 1             # gera video/out/assistencia/reel-assistencia-1.mp4 (2 e 3 para os outros)
node video/assistencia/render.cjs 1 --quadros --t=1,4,9   # folha de quadros para conferir antes
```

As cenas ficam em `video/assistencia/reels.html` (tabela `REELS`). As legendas estão em `brand/social/assistencia-legendas.md`.
