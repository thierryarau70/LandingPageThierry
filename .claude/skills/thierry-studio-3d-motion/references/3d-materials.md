# Materiais 3D (PBR, `MeshPhysicalMaterial`)

| Material | Cor | roughness | metalness | clearcoat | Extras |
|---|---|---|---|---|---|
| Cerâmica micro-grão (símbolo, ato claro) | #EEEAE3 | 0.60 | 0 | 0.12 / 0.55 | sheen 0.35 Paper, normalMap procedural (repeat 3) escala 0.32 |
| Metal grafite (símbolo, revelação) | #3A3A3C | 0.26 | 1 | 0.85 / 0.16 | normal 0.06 |
| Ponto laranja | #FF6A2B | 0.42 | 0 | 0.5 / 0.3 | emissive animado (estímulo, drop, fluxo, assinatura) |
| Cartão / módulo / nó | #FBFAF6 | 0.50 | 0 | 0.25 / 0.45 | sheen 0.2, face impressa em canvas por cima (mesmo acabamento) |
| Painel | #202021 | 0.55 | 0.15 | 0.3 / 0.5 | — |

- **Transformação**: um único material interpolado (`BrandSurface.set(k)`) entre os conjuntos A e B, sincronizado com o primeiro light sweep. A troca é gradual, sem corte.
- **Geometria**: `ExtrudeGeometry` com chanfro (bevelThickness 0.035, 6 segmentos) a partir do path oficial. Os cartões usam `RoundedBoxGeometry` com raio pequeno: em 3D, o chanfro é físico, não é raio de UI.
- **Texto em 3D**: canvas em ~520 px por unidade, anisotropia 8 e mipmaps. As fontes carregam antes (`FontFace`) de qualquer desenho.
- **Oclusão**: sombra de contato (gradiente radial no chão) + PCF soft + ambiente. SSAO em tela cheia é caro demais em CPU.
