# Sistema de câmera (`CameraRig`)

Os quadros-chave ficam em `layout.ts` (`cam`), um conjunto por formato. Cada chave tem `{ t, pos, tgt, fov, ap (abertura do bokeh), focus (ponto de foco), e (easing do segmento) }`.

| Movimento | Como | Exemplo |
|---|---|---|
| Macro | câmera a ~1 unidade do ponto, fov 22–30, abertura 0.006 | abertura do filme, de frente para a face do ponto |
| Pull-out / dolly | `outQuart` longo | 1,25 → 2,7 s |
| Push-in na congelada | `inOutQuint`; os cartões no caminho se afastam ("voar pelo caos parado") | 9,8 → 11,7 s |
| Órbita lenta | desloca `pos.x` entre chaves com `inOutCubic` | 13,5 → 15,9 s |
| Whip | segmento de 0,4 s com `inOutExpo` + motion blur de 4 subquadros | 17,8 → 18,2 s |
| Rack focus | trocar `focus` entre chaves; a distância é recalculada por quadro | — |
| Câmera na mão | ruído suave de ±0,012 em x/y, reduzido na revelação | sempre |

**Formatos**: o vertical (fov 32–34) empilha os elementos no eixo y (painel acima do objeto, fluxo acima do painel, plano geral vertical). O horizontal (fov 22–30) espalha em x (painel em 3/4 à direita, fluxo em linha, assinatura com o objeto à esquerda e o texto à direita).

**Regra de leitura**: na hora em que um texto importante aparece, a câmera desacelera (fim de segmento com ease-out).
