# Notas técnicas dos destaques

Rascunhos para a apresentação. A seleção coincide com os três destaques atualmente indicados no README. Os campos entre parênteses retos exigem confirmação ou medições do autor; não foram preenchidos com valores estimados.

## 1. Corrente visível e partículas na GPU

**Onde mostrar:** energizar uma célula com as teclas `1–5` ou clicando no disjuntor; observar o cabo entre o transformador, o barramento e o riser correspondente.

Os cabos são `TubeGeometry` construídos sobre seis curvas Bézier cúbicas. O shader usa a coordenada UV para deslocar pulsos ao longo de cada tubo e recebe a potência do respetivo percurso, pelo que um ramal desligado não apresenta corrente. As partículas são um único `THREE.Points`: atributos guardam fase, velocidade e índice do percurso; em cada vértice, o shader calcula a posição na curva com os quatro pontos de controlo e o tempo. Não atualizo as posições das partículas no CPU. As faíscas de comutação também são calculadas no vertex shader, com idade, gravidade e desaparecimento gradual.

Os presets usam 0/180/360 partículas em baixa/média/alta e 0/20/32 faíscas por disjuntor. A intensidade do pulso é 0,35/0,75/1,0; a vida das faíscas é 0,42 s. Com `prefers-reduced-motion`, as partículas caem para metade e as faíscas desligam-se.

Calcular as posições no GPU evita reconstruir os vértices em JavaScript a cada frame. A carga é aplicada por percurso, não globalmente: isto permite que a alimentação comum esteja ativa enquanto um ramal individual continua desligado. O custo é manter pontos de controlo e atributos por partícula, pelo que a contagem fica limitada e cresce apenas nos presets acima de baixa.

**Tentativas e limites:** não ficou registada uma tentativa de shader descartada; completar com a experiência concreta do autor: `[COMPLETAR: abordagem tentada e porque falhou]`. O objetivo de pelo menos 45 FPS em média continua por medir.

**Medições:** preencher FPS, ms/frame e draw calls em baixa/média/alta, nos modos industrial/Blueprint, antes e depois: `[COMPLETAR COM A MINHA MEDIÇÃO]`. Registar também o computador e browser usados.

## 2. Frente espacial do Blueprint

**Onde mostrar:** ativar `B` ou o botão `[B] Blueprint`; repetir o gesto para inverter a transição.

Em vez de duplicar os sólidos, o controlador aplica `onBeforeCompile` aos materiais existentes. O vertex shader calcula a posição de cada fragmento em espaço do mundo; o fragment shader compara-a com `uBpOrigin` e `uBpRadius`, colore o interior revelado e realça a fronteira. As arestas legíveis são linhas calculadas a partir das geometrias registadas. A origem vem do ponto clicado no quadro; a tecla `B` usa a posição central do ecrã. O mesmo raio progride para dentro ao ativar e regressa quando se desativa.

Os valores são raio máximo de 40 unidades, suavidade de 0,20, frente luminosa de 0,12 e convergência de 3,5 s⁻¹. A correção mais importante foi um erro real de integração: o chunk `worldpos_vertex` do Three.js nem sempre declara `worldPosition`; o shader passou a calcular uma posição própria e a incluir as transformações de instancing e batching. Antes da correção, alguns materiais não eram compilados corretamente.

Usar distância no espaço do mundo mantém a frente coerente entre malhas com escalas e pais diferentes. A transição usa o mesmo raio para ativar e reverter, por isso uma segunda tecla `B` não precisa de reconstruir materiais nem geometria. As arestas ajudam a leitura técnica, mas representam chamadas adicionais; a superfície principal continua a ser a malha industrial original.

**Medições:** preencher FPS, ms/frame e draw calls em industrial e Blueprint, para os três presets, comparando a cena antes/depois: `[COMPLETAR COM A MINHA MEDIÇÃO]`. Confirmar também a continuidade visual e a reversibilidade no browser.

## 3. Bloom próprio

**Onde mostrar:** selecionar média ou alta, energizar células e observar LEDs, HMI e pulsos do barramento. Em baixa, o bloom está desligado.

A cena é renderizada para um `WebGLRenderTarget`; usa half-float quando a extensão é suportada e RGBA de 8 bits como alternativa. Um passe separa píxeis acima do limiar de brilho. O resultado é reduzido para metade da resolução e desfocado com um kernel gaussiano de cinco amostras, primeiro na horizontal e depois na vertical. Dois alvos alternados evitam ler e escrever na mesma textura. No último passe, somo o brilho à imagem e aplico tone mapping ACES e conversão para sRGB.

O limiar é 0,78, a intensidade 0,85 e o raio 1,35. Média executa duas iterações de blur; alta, três. Baixa desliga o efeito. A telemetria mede o tempo CPU aproximado de submissão dos passes, não o tempo de execução da GPU.

O blur separável reduz o número de amostras face a um kernel bidimensional equivalente; a resolução reduzida controla ainda mais o custo. Os dois alvos alternados evitam feedback entre a textura lida e a textura escrita. Half-float preserva valores luminosos superiores a 1 quando há suporte, mas a alternativa RGBA de 8 bits permite continuar a compor em hardware sem essa extensão.

**Tentativas e limites:** não há no registo do processo uma abordagem de bloom descartada; completar honestamente: `[COMPLETAR: tentativa/solução que experimentei e não resultou]`. Não tratar o tempo CPU como medição GPU.

**Medições:** preencher custo CPU do bloom, FPS, ms/frame e draw calls por preset e modo, antes/depois: `[COMPLETAR COM A MINHA MEDIÇÃO]`. Anotar ainda se a extensão half-float estava disponível no browser testado.
