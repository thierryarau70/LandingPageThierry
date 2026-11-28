# Ferramentas de vídeo para avaliar

Lista guardada em 28/11/2026, copiada de uma publicação sobre produção de vídeo com agentes.
As descrições são as da publicação. **Os links não foram conferidos**: o ambiente em que a lista
foi salva não acessa outros repositórios do GitHub. Antes de instalar qualquer item, abra o
repositório, veja quem mantém, a licença e a data da última atualização.

Fluxo sugerido pela publicação: briefing → roteiro → câmera → efeitos → estreia.

## O que este projeto já usa

- **FFmpeg**: junta os quadros e a trilha no MP4 final (`video/rebranding.mjs`, `video/build.sh`).
- **HTML renderizado quadro a quadro com Playwright**: é como os Reels daqui são feitos. GSAP e
  HyperFrames trabalham na mesma linha (HTML que vira vídeo) e são os candidatos mais diretos.

## Motores e bibliotecas conhecidas

| Ferramenta | Para que serve (segundo a publicação) | Link |
| --- | --- | --- |
| GSAP | Linhas do tempo que deixam cada movimento suave | https://github.com/greensock/GSAP |
| Three.js | Planos em 3D direto de uma página web | https://github.com/mrdoob/three.js |
| Remotion | Vídeos que você edita como uma página web (React) | https://github.com/remotion-dev/remotion |
| Remotion Skills | Ensina o agente a fazer vídeo do jeito oficial do Remotion | https://github.com/remotion-dev/skills |
| HyperFrames | Crie em HTML e entregue como vídeo | https://github.com/heygen-com/hyperframes |
| ComfyUI | Motor de imagens de IA | https://github.com/Comfy-Org/ComfyUI |
| FFmpeg | Exporta o MP4 final | https://github.com/FFmpeg/FFmpeg |

Observações:

- Remotion é em React; o site daqui é Vue/Nuxt. Empresas precisam conferir a licença do Remotion.
- ComfyUI gera imagens. Pela regra da marca, nada de imagem gerada que simule cliente, pessoa ou
  projeto real.

## Projetos menores, a conferir antes de usar

| Ferramenta | Para que serve (segundo a publicação) | Link |
| --- | --- | --- |
| huashu-motion | Filmes de lançamento que compõem a própria música | https://github.com/alchaincyf/huashu-motion |
| anything2explainer | Escolha um tema e receba um vídeo explicativo narrado | https://github.com/Vincentwei1021/anything2explainer |
| OpenScreen | Gravações de tela com cara de demonstração produzida | https://github.com/getopenscreen/openscreen |
| onetake | A peça inteira em um único movimento de câmera, sem cortes | https://github.com/feitangyuan/onetake |
| Lemo-Opuscar | 99 estilos de filme aplicáveis por código | https://github.com/lemomo-ai/lemo-opuscar |
| EffectCraft | Kit de efeitos visuais gratuito | https://github.com/storytold/effectcraft |
| Blender MCP | O agente faz o trabalho de 3D no Blender | https://github.com/ahujasid/mcp-for-blender |
| Impeccable | Retoque final em cada quadro | https://github.com/pbakaus/impeccable |
| Taste Skill | Dá ao agente um senso de estilo | https://github.com/Leonxlnx/taste-skill |
| Hallmark | Evita a "cara de IA" | https://github.com/Nutlope/hallmark |
| Open Design | Estúdio de design com IA, sem assinatura | https://github.com/nexu-io/open-design |

Observações:

- O Blender MCP mais conhecido desse autor chama-se `blender-mcp`; confira se o endereço acima é o certo.
- "Skills" de terceiros são instruções que o agente passa a seguir. Leia o conteúdo antes de instalar.
- A trilha gerada pelo huashu-motion, se funcionar como descrito, resolveria o problema de direitos
  autorais das músicas comerciais nos Reels.
