# Iluminação (`StudioLighting` + `CinematicBrandReveal`)

| Luz | Ato claro | Ato escuro | Função |
|---|---|---|---|
| Key (direcional, sombra PCF soft 2048) | 3.0, quente #fff6ec, do alto à esquerda | 0.4 | forma e sombra no chão |
| Fill (direcional) | 0.45, fria | 0 | abre as sombras |
| Rim (contraluz) | 1.0 | 6.5 | recorte do contorno no escuro |
| Rim2 (contraluz quente) | 0 | 3.2 | calor da marca nas arestas |
| Hemisphere | 0.28 | 0.03 | base |
| Ambiente (RoomEnvironment/PMREM) | 0.62 | 0.42 | reflexos do verniz e do metal |
| Softbox (RectAreaLight) | — | 22, atravessa o símbolo 2× | light sweep |

- **Acender** (0–1,1 s): a exposição sobe de 0.7 para 1.0, junto com o despertar.
- **Apagão**: três degraus de 24% nos "clacks" (22,0 / 22,25 / 22,5) e depois um fade até 22,9. O fundo (shader do ciclorama, fora do tone mapping) vai junto.
- A sombra segue o alvo da câmera (`follow`) para manter a resolução do mapa onde importa.
- Tone mapping ACES. O fundo e a camada 2D ficam fora dele, para manter as cores exatas da marca.
