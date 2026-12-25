# Portfólio com rolagem animada: THIERRY. Studio

Site estático e independente do site de produção (`app/`). Estrutura e ritmo de animação inspirados em portfólios de diretor criativo; textos, marca, fotos e projetos são do próprio estúdio.

## Seções
1. Abertura: foto recortada, cartões de projetos com parallax do mouse, assinatura desenhada.
2. Manifesto "Do caos ao controle": palavras saem do desfoque, a foto abre e vira o fundo do "Sobre mim".
3. Trabalhos: galeria 3D percorrida pela rolagem (12 projetos visíveis em `app/data/projects.ts`).
4. O que faço: 5 serviços de `app/data/services.ts`, com telas de interface animadas.
5. Como eu faço: as 4 etapas de `app/data/process.ts`, em faixa horizontal.
6. Contato: formulário que monta a mensagem e abre o WhatsApp.
7. Rodapé com a assinatura gigante.

## Como rodar
Qualquer servidor estático na pasta, por exemplo `python3 -m http.server 8765`.
GSAP 3.12.5, ScrollTrigger e Lenis 1.1.13 vêm de CDN (cdnjs e unpkg). Fontes e imagens são locais.

## Observações
- Os números do "Sobre" são reais: 4 anos (`site.experienceYears`) e 12 projetos no portfólio.
- A conversa do cartão de IA é de exemplo (baseada no assistente da Agenda Emi) e está sinalizada.
- Em telas até 820 px e com "reduzir movimento" ativo, as seções fixadas viram uma lista simples.
