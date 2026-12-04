# Checklist de qualidade (antes de entregar)

**Imagem**
- [ ] Em cada plano de problema, o protagonista está visível e reagindo.
- [ ] As 6 mensagens ficam legíveis por ≥1 s, sem corte no quadro (confira o vertical em 1080 px de largura).
- [ ] Os títulos terminam no quadrado laranja, sem colidir com elementos 3D importantes.
- [ ] O laranja fica em ≤5% da área em qualquer quadro.
- [ ] Nada de flicker: sombras estáveis e texturas com mipmap.
- [ ] Transição claro → escuro sem "corte seco" de cor nem objetos acesos sobrando (o sistema some antes da afirmação).
- [ ] O logo é o SVG oficial, nítido e sem efeitos.
- [ ] Vertical e horizontal são composições diferentes, não recortes.

**Conteúdo**
- [ ] Sem números de resultado, cases ou clientes inventados.
- [ ] O rótulo "EXEMPLO CONCEITUAL · SISTEMA SOB MEDIDA" aparece na solução.
- [ ] Site e @ reais e funcionando.

**Som**
- [ ] O drop cai exatamente no início da virada (12 s) e os encaixes caem nas batidas.
- [ ] Os efeitos não brigam com a trilha (sozinhos, cerca de -19 LUFS; mix final cerca de -14 LUFS, TP ≤ -1 dBTP).
- [ ] A cauda termina dentro da duração (fade nos últimos 0,4 s).

**Técnico** (via `ffprobe`)
- [ ] Vertical 1080×1920 e horizontal 1920×1080, 30 fps, 25–30 s, H.264 yuv420p, AAC 48 kHz estéreo, `+faststart`.
- [ ] Os arquivos foram realmente renderizados e assistidos/inspecionados (folha de contato de 2 fps) antes de declarar pronto.
