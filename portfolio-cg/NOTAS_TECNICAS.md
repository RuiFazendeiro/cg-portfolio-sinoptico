# Notas técnicas dos destaques

Os três destaques abaixo são os indicados no README. Os parâmetros e contagens descritos foram conferidos no código do projeto. Não há medições de desempenho recolhidas num browser e num computador identificados; por isso, os valores de FPS, ms/frame e draw calls da cena não são estimados nem apresentados como resultados.

## 1. Corrente visível e partículas na GPU

**Onde mostrar:** energizar uma célula com as teclas `1–5` ou clicando no disjuntor. Observar o cabo entre o transformador, o barramento e o riser correspondente.

O sistema cria seis percursos com curvas Bézier cúbicas: um percurso comum e um ramal por cada uma das cinco células. Cada cabo é uma `THREE.TubeGeometry`. O fragment shader usa a coordenada UV do tubo para animar o pulso, e a intensidade recebe a potência do respetivo percurso. O percurso comum acompanha o estado agregado das células; cada ramal só recebe corrente quando a sua célula está energizada.

As partículas são uma única instância de `THREE.Points`. Os atributos guardam fase, velocidade e índice do percurso; os quatro pontos de controlo de cada curva e o tempo permitem ao vertex shader calcular a posição Bézier de cada partícula. Assim, as posições não são recalculadas nem enviadas pelo JavaScript a cada frame. A geometria reserva 360 partículas. Os presets mostram 0, 180 ou 360 partículas e definem a intensidade do pulso dos cabos como 0,35, 0,75 ou 1,0, respetivamente.

As faíscas também são pontos calculados no vertex shader: cada uma tem origem, velocidade, atraso e índice da célula; o shader calcula idade, gravidade, tamanho e desaparecimento. A reserva é de 32 faíscas por célula, com vida de 0,42 s. Os presets permitem 0, 20 ou 32 faíscas por célula. Com `prefers-reduced-motion`, as partículas são reduzidas a metade e as faíscas ficam desligadas.

Esta abordagem evita atualizar posições de partículas no CPU e mantém a alimentação comum independente dos ramais. A contagem máxima é limitada para controlar o custo; a implementação ainda tem de ser medida num browser representativo para confirmar o desempenho.

**Tentativas e limites:** o registo não documenta uma versão alternativa descartada especificamente para as partículas. Regista, contudo, um erro de integração anterior: ao substituir o material do barramento, uma referência antiga a `busMat` interrompia a criação dos risers e o script falhava antes do loop de animação. Foi corrigido mantendo `busMat` nos risers e usando `busShader.material` no barramento. Não há medição que confirme a meta de 45 FPS.

**Medições disponíveis:** a interface mostra FPS, ms por frame e draw calls em tempo real, mas não foi guardado um resultado observado com browser, computador e estado da cena identificados. Consequentemente, não há resultados de comparação entre os presets nem entre os modos industrial e Blueprint. Esses valores têm de ser recolhidos na máquina de avaliação; os números dos presets acima são parâmetros do código, não medições de desempenho.

## 2. Frente espacial do Blueprint

**Onde mostrar:** ativar `B` ou o botão `[B] Blueprint`; repetir o gesto para inverter a transição.

O controlador altera os materiais existentes através de `onBeforeCompile`, sem duplicar os sólidos. No vertex shader, calcula a posição de mundo do vértice; essa posição interpolada é usada no fragment shader para medir a distância à origem (`uBpOrigin`) e compará-la com o raio atual (`uBpRadius`). Os fragmentos dentro da frente recebem a tonalidade azul e transparência; uma faixa estreita junto à fronteira recebe realce emissivo. As arestas são `EdgesGeometry` associadas às malhas registadas e tornam-se visíveis durante a transição.

A origem pode ser o ponto clicado no quadro; a tecla `B` usa a posição central do ecrã. O raio percorre até 40 unidades e regressa ao valor inicial ao desligar o modo. Os parâmetros no código são suavidade de 0,20 unidades, largura da frente luminosa de 0,12 unidades e convergência de 3,5 s⁻¹.

Uma correção importante foi necessária na integração com Three.js: o chunk `worldpos_vertex` nem sempre declara a variável `worldPosition` que uma primeira versão esperava. A implementação calcula uma variável própria a partir de `transformed` e inclui as transformações condicionais de instancing e batching. O registo do processo identifica um ecrã preto causado por uma referência solta a `busMat`; foi corrigido antes da versão atual. O código contempla a reversão da transição, mas a continuidade visual e a compilação dos shaders precisam de confirmação num browser WebGL.

O uso de distância em espaço do mundo dá uma frente comum a malhas em posições e escalas diferentes. As arestas facilitam a leitura técnica, mas acrescentam geometria e chamadas de desenho; a quantidade efetiva depende da cena e ainda não foi medida.

**Medições disponíveis:** não foram registados FPS, ms por frame ou draw calls para a comparação entre industrial e Blueprint, nem para os três presets. A telemetria do projeto permite recolher esses valores durante o uso, mas não há resultados de browser guardados para os apresentar aqui. Não é possível concluir, com os dados atuais, qual é o custo medido da frente ou das arestas.

## 3. Bloom próprio

**Onde mostrar:** selecionar qualidade média ou alta, energizar células e observar LEDs, HMI e pulsos do barramento. Em baixa, o bloom fica desligado.

A cena é renderizada para um `WebGLRenderTarget`. Quando as extensões necessárias estão disponíveis, o alvo usa half-float; caso contrário, usa RGBA de 8 bits. Em WebGL 2, o alvo da cena usa até quatro amostras, limitado pelo máximo suportado. Um passe extrai as cores acima do limiar de brilho. O resultado é reduzido para metade da resolução em média e alta e desfocado horizontalmente e verticalmente com um kernel gaussiano separável de cinco amostras por direção. Dois alvos alternados evitam ler e escrever na mesma textura durante o blur. O passe final soma o bloom à cena, aplica tone mapping ACES e converte de linear para sRGB.

Os parâmetros são limiar 0,78, intensidade 0,85 e raio 1,35. Baixa desliga a extração e o blur; média executa duas iterações de blur; alta, três. A implementação faz uma chamada de desenho para o passe final em baixa, seis chamadas de pós-processamento em média (extração, quatro passagens de blur e composição) e oito em alta (extração, seis passagens de blur e composição). São contagens derivadas dos passes no código e não incluem as chamadas da cena; não substituem medições do total apresentado por `renderer.info`.

A separação horizontal/vertical reduz o custo de amostragem face a um blur bidimensional equivalente; a resolução reduzida limita o trabalho adicional. Half-float preserva valores luminosos superiores a 1 quando há suporte. A alternativa RGBA de 8 bits mantém o pipeline disponível em hardware sem o suporte de half-float, com menor precisão de valores luminosos.

**Tentativas e limites:** o registo do processo não descreve uma implementação de bloom descartada, pelo que não atribuo uma tentativa falhada que não esteja documentada. A telemetria calcula o tempo de CPU aproximado para submeter os passes, não o tempo de execução da GPU. Não foi registado se o browser usado tinha suporte a render targets half-float.

**Medições disponíveis:** não há medições guardadas de custo CPU, FPS, ms por frame ou draw calls totais por preset e modo. A contagem de chamadas dos passes acima é a única comparação numérica verificável sem executar a cena. Para avaliar o custo real, é necessário registar a telemetria no browser e computador de teste, incluindo a disponibilidade da extensão half-float; o tempo CPU apresentado não deve ser descrito como medição GPU.
