# Princípios de animação

Tudo é função pura de `t` (sem estado entre quadros). Molas e impulsos são analíticos (`spring`, `impulse` em `core/math.ts`).

- **Antecipação**: antes do pulo de atenção (1,48 s) e antes do drop (11,55 → 12,0), o objeto encolhe (squash) e depois libera.
- **Squash & stretch com volume preservado**: `sx = 1/√sy`.
- **Follow-through / overshoot**: entradas dos cartões com mola (freq 2,1, amortecimento 0,42) e encaixe magnético com recuo amortecido.
- **Reação ao estímulo**: cada notificação soma um impulso de inclinação no lado oposto ao cartão; o ruído soma menos que as mensagens principais.
- **Escalada**: o nervosismo (tremor de alta frequência, peças se soltando) cresce de 7 a 9,7 s.
- **Congelada**: o tempo "vivo" `τ = localTime(t)` desacelera com smoothstep até parar (9,8 → 10,35). A câmera continua andando (bullet time). Em 12 s, τ volta.
- **Magnetismo**: aceleração no fim (`ease.magnet = t^3.2`) para os ruídos absorvidos pelo ponto; os cartões principais fazem um arco, giram 180° (a notificação vira módulo) e encaixam num tempo da batida.
- **Ação secundária**: o ponto laranja é o "coração": acende no estímulo, explode no drop, pulsa com o fluxo e com a assinatura.
- **Sem rosto**: o personagem é comunicado por postura (curvado ao dormir), olhar (giro em direção ao estímulo), peso e ritmo.
