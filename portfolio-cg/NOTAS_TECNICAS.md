# Notas técnicas dos destaques

Os parâmetros foram conferidos no código. Os timestamps referem-se ao vídeo final `video-entrega.mp4`, com 86,95 segundos. As leituras HUD são observações da gravação, não um benchmark reproduzível: não identifica o computador nem o browser e foi feita durante captura de ecrã. O tempo CPU do bloom não é tempo de GPU.

## 1. Corrente visível e partículas na GPU

**Onde mostrar:** vídeo `00:25–00:46`, na passagem pelas cinco células. `1–5` ou o clique no disjuntor reproduzem a seleção; o vídeo não revela o método usado.

Seis curvas Bézier cúbicas alimentam `THREE.TubeGeometry`: uma comum e cinco ramais. O fragment shader anima pulsos pelas UV e escala a intensidade segundo a potência. O tronco acompanha o estado agregado; cada ramal só conduz com a célula energizada.

Uma instância `THREE.Points` guarda fase, velocidade e índice de percurso nos atributos; o vertex shader calcula posições Bézier a partir dos controlos e do tempo, sem atualização de posições no JavaScript. O máximo é 360 partículas; os presets mostram 0/180/360 e definem pulsos 0,35/0,75/1,0. As faíscas também são calculadas no shader: até 32 por célula, vida 0,42 s e presets 0/20/32. `prefers-reduced-motion` reduz partículas a metade e desliga faíscas. Os presets limitam o custo; a razão para estes valores não está documentada.

Não há tentativa falhada específica das partículas documentada. Uma referência antiga a `busMat` interrompia os risers e foi corrigida. **Medições observadas:** `00:30`: 58 FPS, 19,2 ms/frame, 128 draws, Bloom 0,00 ms CPU; `00:45`: 60 FPS, 16,7 ms/frame, 90 draws, Bloom 0,10 ms CPU. São amostras durante captura, sem equipamento identificado ou estados comparáveis; não comprovam 45 FPS nem permitem comparar presets.

**Base das afirmações:** vídeo `00:25–00:46`; rotas em `js/scene.js:1197–1230`; presets e shaders em `js/current.js:4–9, 50–121, 226–239, 329–362`; movimento reduzido em `js/scene.js:15, 1244`.

## 2. Frente espacial do Blueprint

**Onde mostrar:** vídeo `01:00–01:20`, com `[B] Blueprint` ativo. `B` ou o botão alterna o modo; a reversão não é clara no trecho.

`onBeforeCompile` altera materiais existentes, sem duplicar sólidos. O vertex shader calcula posição de mundo a partir de `transformed`; o fragment shader compara a distância à origem com o raio da frente. A área percorrida ganha tonalidade azul e transparência, com realce emissivo na fronteira; `EdgesGeometry` revela arestas. A origem é o ponto clicado ou, com `B`, o centro do ecrã.

Parâmetros definidos: alcance 40, suavidade 0,20, faixa luminosa 0,12 e convergência 3,5 s⁻¹. Distância em espaço do mundo dá uma frente comum a malhas de escalas diferentes; a razão dos valores exatos não está documentada. As arestas acrescentam geometria e draws. A primeira versão esperava `worldPosition` após `worldpos_vertex`, mas esse chunk não garante a variável; foi substituído por cálculo próprio. Uma captura posterior mostra a cena sem erros WebGL, não confirma a reversão.

**Medições observadas:** `01:00`: 58 FPS, 17,6 ms/frame, 82 draws; `01:15`: 56 FPS, 17,9 ms/frame, 206 draws; Bloom 0,00 ms CPU em ambos. Câmara e conteúdo diferem, logo não se atribui a variação de draws apenas ao Blueprint. Computador, browser e custo de captura não foram isolados; não há medição controlada da frente ou das arestas.

**Base das afirmações:** vídeo `01:00–01:20`; implementação e parâmetros em `js/shaders.js:143–150, 195–267, 294–331`; problema da primeira abordagem em `PROCESSO.md:55`.

## 3. Bloom próprio

**Onde mostrar:** vídeo `00:25–00:46`, nos ecrãs HMI e indicadores luminosos. O trecho mostra o efeito, não uma comparação controlada ligado/desligado.

A cena é renderizada para um `WebGLRenderTarget`, half-float quando suportado e RGBA de 8 bits como alternativa. Em WebGL 2, usa até quatro amostras, limitado pelo hardware. Um passe extrai brilho acima do limiar 0,78; o resultado é reduzido a meia resolução em média e alta e desfocado horizontal e verticalmente com kernel gaussiano separável de cinco amostras por direção. Dois alvos alternados evitam ler e escrever na mesma textura. A composição soma o bloom com intensidade 0,85 e raio 1,35, aplica tone mapping ACES e converte para sRGB.

Baixa desliga extração e blur; média executa duas iterações e alta três. Isso corresponde a seis passes de pós-processamento em média e oito em alta, contagens do código que não incluem a cena. Blur separável e meia resolução reduzem amostragens e trabalho; a documentação não justifica a escolha exata do limiar, intensidade ou raio. Não está documentada uma implementação de bloom descartada. A telemetria mede aproximadamente submissão CPU dos passes, não execução GPU.

**Medições observadas:** o HUD mostra Bloom 0,10 ms CPU em `00:45` e 0,00 ms CPU em `01:00` e `01:15`. O valor é arredondado, e 0,00 não significa necessariamente custo nulo. Não há comparação controlada por qualidade nem registo de suporte half-float; estas leituras não medem o tempo de GPU.

**Base das afirmações:** vídeo `00:25–00:46` e leituras nos timestamps indicados; parâmetros e presets em `js/bloom.js:2–8`, shaders em `js/bloom.js:20–80`, suporte de formato em `js/bloom.js:92–110` e passes em `js/bloom.js:138–225`.
