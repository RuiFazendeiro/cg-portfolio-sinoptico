# Registo do Processo — Quadro Sinóptico 3D

## Decisão de Arquitetura e Âmbito
- **Metáfora escolhida:** Quadro sinóptico / subestação modular com 5 células, ligando a identidade de eletrotecnia e desenho técnico a projetos de engenharia informática, IoT, CAD e experiência técnica.
- **Porque não usei modelos 3D externos nem mundos abertos complexos:** com disponibilidade limitada e necessidade de correr fluido num portátil comum dentro de um pacote `.zip` leve, optei por geometria procedural em Three.js r160, shaders GLSL próprios e Web Audio API. Priorizei três destaques técnicos explicáveis em vez de acumular vários projetos ou cenários pesados.

## Fase 0 — Base e correções

- Removi os caminhos sem utilização para música procedural e análise FFT: não existia uma célula de áudio nos dados, pelo que o visualizador HMI e o controlo musical não podiam ser alcançados. Mantive o zumbido de 50 Hz e os cliques dos disjuntores.
- A roda do rato sobre o painel de projeto deixa agora o scroll do painel funcionar e não altera a posição da câmara.
- O README fica limitado a três possíveis destaques; a escolha final será feita depois das restantes fases.
- A telemetria já existente apresenta FPS, ms/frame e chamadas de desenho. A tabela abaixo é o registo de base a preencher com medições reais, após estabilizar a cena em cada combinação. Não foi possível recolher valores nesta sessão porque o ambiente de desenvolvimento não tem um browser instalado; não foram estimados nem inventados resultados.

| Qualidade | Modo | FPS | ms/frame | Draw calls |
| --- | --- | ---: | ---: | ---: |
| Baixa | Industrial | A medir | A medir | A medir |
| Baixa | Blueprint | A medir | A medir | A medir |
| Média | Industrial | A medir | A medir | A medir |
| Média | Blueprint | A medir | A medir | A medir |
| Alta | Industrial | A medir | A medir | A medir |
| Alta | Blueprint | A medir | A medir | A medir |

Para medir: abrir o projeto pelo comando do README, selecionar a qualidade, aguardar a câmara e a telemetria estabilizarem, anotar os três valores do rodapé e repetir com `B` para o modo Blueprint.

## Fase 1 — Pipeline de render e bloom próprio

- A cena é desenhada primeiro para um `WebGLRenderTarget`. O alvo usa `HalfFloatType` quando o contexto suporta renderização e filtragem half-float; caso contrário usa RGBA de 8 bits. Em WebGL 2 preserva antialiasing com até quatro amostras no alvo da cena.
- O shader de extração seleciona os píxeis cujo canal mais intenso ultrapassa o limiar `0.78`. O desfoque gaussiano separável usa um raio de `1.35` píxeis da textura reduzida e dois alvos alternados para evitar ler e escrever na mesma textura.
- A composição soma o brilho com intensidade `0.85`, aplica tone mapping ACES e converte o resultado linear para sRGB.
- O preset baixo desliga o bloom; média e alta usam meia resolução, com duas e três iterações de blur, respetivamente. Assim há uma comparação sem bloom e o custo cresce de forma controlada.
- A telemetria apresenta as chamadas da cena e dos passes e o tempo CPU aproximado de extração/blur. Esse tempo mede submissão de comandos WebGL no JavaScript, não o tempo GPU, que é assíncrono.
- A validação estática passou. A verificação visual de LEDs/HMI, ausência de flicker e redimensionamento tem de ser feita no browser; o ambiente desta sessão não disponibiliza browser para medir o resultado visual nem os tempos reais.

## Fase 2 — Corrente visível e partículas na GPU

- Criei percursos Bézier em tubo entre o terminal do transformador, o barramento e os cinco risers. O material dos cabos anima o pulso pelas coordenadas UV e só aumenta a emissão quando o percurso correspondente está energizado.
- As partículas são `THREE.Points`: fase, velocidade e quatro pontos de controlo são atributos; o vertex shader calcula a posição na curva a partir do tempo. Os pontos do percurso comum acompanham qualquer carga e os de cada riser seguem o respetivo disjuntor.
- Cada disjuntor tem uma reserva de faíscas GPU. Ao comutar, o shader calcula idade, deslocamento balístico e fade; em qualidade baixa este efeito fica desligado.
- A intensidade do pulso nos cabos reduz para `0.35` em baixa, `0.75` em média e `1.0` em alta, além de desligar partículas e faíscas em baixa.
- Contagens de partículas por preset: baixa `0`, média `180`, alta `360`. Faíscas por disjuntor e rajada: baixa `0`, média `20`, alta `32`.
- Corrigi também uma chamada desatualizada à função de desenho das HMI, que passava o argumento de escala no lugar errado após a remoção da FFT.
- A verificação estática e o servidor HTTP foram validados; FPS ≥ 45 em média e a leitura visual dos cabos/faíscas ainda precisam de confirmação no browser.

## Fase 3 — Frente espacial do Blueprint

- Substituí o `mix` global das malhas por uma distância em espaço do mundo: cada fragmento compara a sua posição com `uBpOrigin` e `uBpRadius`. A mesma origem e raio controlam o barramento, os cabos e as partículas.
- A ativação começa no ponto atingido pelo clique do botão Blueprint; a tecla `B` usa a interseção do centro do ecrã. A frente percorre de raio `0` a `40` unidades com easing, e ao desligar percorre o caminho inverso a partir do raio atual.
- As superfícies existentes recebem tonalidade azul/ghost via `onBeforeCompile`; as arestas já registadas são filtradas pela mesma distância e a fronteira recebe cor emissiva para o bloom. Não são criadas cópias das malhas.
- Parâmetros: largura suave `0.20`, frente brilhante `0.12` unidades e velocidade de convergência `3.5 s⁻¹`. A fronteira fica legível sem parecer uma divisão rígida.
- Corrigi um ecrã preto causado pela compilação dos materiais Blueprint: o chunk `worldpos_vertex` só declara `worldPosition` quando certas opções de material estão ativas. O shader calcula agora a posição de mundo numa variável própria, incluindo as transformações opcionais de instancing e batching.
- A compilação dos shaders e a continuidade visual/reversibilidade ainda precisam de ser confirmadas num browser WebGL.

## Fase 4 — Diagrama sinóptico na parede

- Desenhei um esquema unifilar procedural numa `CanvasTexture`: transformador, barramento principal, cinco disjuntores e cinco cargas. O painel está atrás e acima do quadro para continuar legível sem esconder as células.
- Cada ramal, símbolo de carga e estado do cabeçalho lê diretamente `cellObjects[].energized`. Os condutores ativos recebem traços animados; quando nenhuma célula está ligada, o painel apresenta um alarme pulsante.
- A textura tem `2048 × 224` píxeis e é redesenhada apenas quando o estado muda ou no intervalo do preset: baixa `120 ms`, média `66,7 ms` e alta `50 ms`. O pulso percorre o diagrama a `54 px/s`; a textura e os símbolos não dependem de recursos externos.
- A atualização reduzida em baixa limita o custo de CPU e de transferência da textura; média/alta tornam o fluxo mais suave. O painel acrescenta uma malha e uma chamada de desenho.
- `node --check`, `git diff --check`, o carregamento HTTP e um teste com contexto Canvas simulado passaram; o teste confirmou os cinco ramais, a contagem ligada e o alarme. A legibilidade e a posição final na câmara ainda devem ser confirmadas visualmente no browser.

## Fase 5 — HMI como textura viva

- Mantive os títulos e estados legíveis numa `CanvasTexture`, mas passei a redesenhar o mesmo canvas e reutilizar a mesma textura, em vez de criar uma textura nova a cada atualização.
- Acrescentei uma grelha de píxeis, scanlines e ruído/flicker de baixa intensidade, além de um gráfico de potência simulado que desliza e acompanha o estado do respetivo disjuntor.
- A atualização é controlada por preset: baixa `200 ms` (5 Hz) e textura a `0.75×`; média `125 ms` (8 Hz) e textura a `1×`; alta `83,3 ms` (12 Hz) e textura a `1,25×`. As dimensões base são `640 × 320`; em baixa ficam `480 × 240`.
- O gráfico usa 40 segmentos e fica numa zona reservada abaixo do texto. A textura é marcada para envio à GPU apenas nas atualizações temporizadas ou quando o estado/qualidade muda.
- `node --check`, `git diff --check` e um teste com contexto Canvas simulado passaram; legibilidade próxima, flicker e custo em baixa ainda requerem confirmação visual no browser.

## Fase 6 — Sala, atmosfera e materiais

- O chão ganhou reflexos falsos no shader do material: cinco faixas largas acompanham a posição das células, um padrão de ruído modula a superfície e a intensidade aumenta com a carga ligada. Não há captura nem renderização de uma segunda vista.
- Acrescentei vigas no teto, um tabuleiro de cabos e luminárias industriais com cones aditivos translúcidos. As luzes de ponto e cones ficam desligados em baixa; média ativa metade e alta ativa todos. A poeira é uma nuvem procedural de 128 pontos com movimento subtil no vertex shader: 0/64/128 pontos nos presets baixa/média/alta.
- Em baixa, o chão usa 30% da intensidade de reflexo e sombras de contacto falsas sob as células. Média usa 70% de reflexo e sombras reais com um mapa direcional de 512 × 512; alta usa 100%. As sombras reais ficam desligadas em baixa.
- Radiadores do transformador, calhas DIN, canaletas laterais, parafusos e bornes passaram a `InstancedMesh`. Mantive a geometria industrial no shader Blueprint, sem gerar uma cópia de arestas por instância.
- Contagem deduzida dos objetos de hardware existentes: radiadores (14 → 1 chamada), calhas DIN (10 → 5), canaletas (10 → 5), parafusos (20 → 5) e bornes (35 → 5). A soma destes conjuntos passa de 89 para 21 chamadas de desenho, uma redução estrutural de 68; não é uma medição da cena inteira nem substitui a leitura de `renderer.info`.
- Parâmetros escolhidos: vigas a 5,15 m; tabuleiro a 4,12 m; cones de 4,2 m; poeira entre 64 e 128 pontos; sombra de 512². Estes valores dão escala à sala sem acrescentar pós-processamento ou recursos externos.
- `node --check` e `git diff --check` passaram; o servidor local respondeu com HTTP 200. O custo real, o aspeto dos reflexos/cones e a tabela FPS/draw calls ainda precisam de ser medidos no browser; não foram inventados valores.

## Fase 7 — Câmara, portas e visita

- As aproximações a uma célula e o regresso à vista geral percorrem curvas `CatmullRomCurve3` separadas para a posição da câmara e para o ponto observado. Uma curva `smoothstep` abranda o início e o fim; a navegação manual mantém o amortecimento exponencial que já existia e interrompe a trajetória quando o visitante usa scroll, teclas ou toque.
- Cada célula tem duas portas de inspeção transparentes, com dobradiças, moldura e puxadores procedurais. Ao focar, as folhas rodam até 1,35 radianos; fecham quando a ficha é fechada ou outra célula é selecionada.
- A visita `V` percorre as cinco células a cada 13,5 s e regressa à vista geral após a última, durando aproximadamente 69 s. O controlo continua a alternar entre iniciar e parar.
- Com `prefers-reduced-motion: reduce`, os percursos são diretos e duram 0,45 s em vez de 1,65 s, a paralaxe do rato é removida, a poeira fica com movimento muito reduzido, as partículas na GPU passam a metade e as faíscas são desligadas. O CSS também reduz as transições da interface.
- `node --check`, `git diff --check` e os diagnósticos do editor passaram; o servidor local respondeu com HTTP 200. Não há browser disponível neste ambiente, por isso o funcionamento visual das dobradiças, trajetórias, controlos manuais e visita automática ainda deve ser confirmado no browser. A preferência de movimento reduzido e a duração total também requerem teste no dispositivo final.

## Fase 8 — Som espacial

- O botão de áudio passou a ligar/desligar o ganho principal e começa sempre desligado. A Web Audio API continua opcional; se não existir no browser, a interface apresenta `Áudio: N/D`, sem impedir a cena.
- O transformador tem um zumbido de 50 Hz com segunda harmónica a 100 Hz, filtrada e posicionada junto ao modelo. O volume depende da distância da câmara e da carga; a frequência sobe subtilmente com o número de células ligadas.
- Cada célula tem uma voz sinusoidal grave ligada ao seu estado e um `PannerNode` em coordenadas 3D. A posição e orientação do listener seguem a câmara, usando HRTF e atenuação inversa.
- A comutação combina um impulso de ruído agudo filtrado com um tom grave curto (72–92 Hz). Quando há mudança de estado, um segundo ruído de banda alta imita o arco associado às faíscas.
- Em baixa, as vozes individuais e o ruído de arco ficam desligados; clique e transformador são reduzidos para 65%. Média/alta mantêm a mistura completa.
- Todo o áudio é sintetizado, sem ficheiros externos. A interação visual permanece disponível com o master desligado ou sem suporte de áudio. `node --check`/diagnósticos e o teste auditivo em browser ainda são necessários para fechar a validação.

## O Que Correu Mal / Becoss Sem Saída
1. **Ecrã preto após ligar o `shaders.js`:** ao substituir `busMat` pelo `ShaderMaterial` no barramento principal, ficou uma referência solta a `busMat` na criação dos *risers* das células (`Uncaught ReferenceError: busMat is not defined`), interrompendo o script antes de iniciar o loop de animação. Corrigido mantendo `busMat` para os *risers* e usando `busShader.material` no barramento principal.
2. **Corte de texto nos ecrãs `CanvasTexture`:** os primeiros testes usavam `.slice(0, 28)` e uma única linha para títulos e *tags*, o que cortou títulos mais longos e a lista de tecnologias junto à margem direita. Substituí por cálculo dinâmico de largura (`measureText`) e quebra de linha controlada.
3. **Protótipo de áudio/FFT sem destino:** a análise FFT, a sequência musical e o visualizador HMI ficaram sem uma célula associada depois de os dados do portefólio mudarem. Na Fase 0 removi esse código morto; mantive apenas o zumbido e os cliques que continuam ligados à interação.
4. **Custo de `EdgesGeometry` e resolução em portáteis:** gerar arestas em todas as malhas e usar `devicePixelRatio` sem limite pode pesar em máquinas modestas; por isso adicionei um seletor de qualidade (*Baixa / Média / Alta*) e leitura direta de FPS, *frametime* e *draw calls* (`renderer.info.render.calls`).

## Fase 9 — Entrega e declaração

- Fixei os três destaques da entrega a partir da lista já existente no README: corrente/partículas na GPU, frente Blueprint e bloom próprio. As notas técnicas foram escritas em `NOTAS_TECNICAS.md`; incluem parâmetros do código e marcadores onde faltam números ou uma memória do autor sobre tentativas não registadas.
- O README agora declara requisitos do browser, controlos, funcionamento sem áudio e os três destaques. A declaração identifica o GitHub Copilot como assistente de IA usado nas fases 0–9 e mantém o Three.js r160 (MIT) como única biblioteca de terceiros incluída.
- Não havia browser disponível para recolher medições gráficas ou fazer inspeção visual nesta sessão. Por isso, FPS, ms/frame, draw calls e custo do bloom continuam por preencher; não foram estimados. A validação do áudio foi feita com um contexto Web Audio simulado, não por audição em hardware real.
- `node --check` nos sete scripts, `git diff --check`, diagnósticos do editor e resposta HTTP local passaram. Criei o ZIP sem metadados Git, extraí-o num diretório temporário e confirmei o comando `python3 -m http.server`: o índice e oito recursos responderam com HTTP 200. A execução visual e auditiva final ainda depende de um browser real.

## Próximos Passos Antes da Entrega (14 de dezembro)
- Medir FPS, ms/frame, *draw calls* e custo CPU do bloom nos seis cenários de qualidade/modo e preencher os marcadores de `NOTAS_TECNICAS.md`.
- Confirmar no browser a compilação dos shaders, portas/câmara, sala, áudio espacial e operação sem áudio; testar também `prefers-reduced-motion`.
- Gravar o vídeo de 60–90 segundos da versão final. Se houver alterações posteriores, recriar e voltar a validar o `.zip`.

## Refinamentos implementados

- Acrescentei uma entrada guiada com a metáfora do quadro e instruções curtas de navegação.
- A corrente do barramento deixou de pulsar como decoração permanente: agora depende de células energizadas e desloca a origem do pulso para a célula selecionada.
- Adicionei navegação horizontal por toque e regras responsivas para o HUD e o painel de projeto.
- O áudio procedural fornece apenas zumbido e cliques, sem depender de ficheiros externos.
- Criei `README.md` e `DECLARACAO.md` com execução, controlos, autoria, ferramentas e licenças.
- Reforcei a leitura de quadro elétrico com calhas DIN, canaletas, bornes, cablagem, etiquetas e módulos específicos por área.
- Tornei os módulos frontais inspecionáveis, acrescentei visita automática, teclas numéricas, desligamento global e persistência local do estado.
- A energização passou a ter uma resposta física contínua: manípulo, LED, luz local, HMI, ponto de corrente no riser e pulso no barramento respondem em conjunto.
- Modelei um transformador de potência procedural no fundo da sala, com tanque, radiadores, buchas, ventiladores e placa `TR-01`; a carga acumulada dos quadros controla a sua luz, emissão e ventilação.
- Atualizei as fichas com projetos do portefólio profissional e experiência em CAD/eletrotecnia, ensaios, diagnóstico e trabalho de campo. Acrescentei o Edge Condition Monitoring Pod como projeto ongoing, com ligação ao repositório do firmware. O áudio procedural mantém-se como feedback da interação, sem representar produção musical como experiência profissional.

## Registo da Sessão — 21 de novembro de 2026

Nesta sessão refinei o portefólio do ponto de vista da experiência final e da entrega:

- Analisei o enunciado e identifiquei como riscos principais a falta de documentação, a ausência de um áudio autónomo, a navegação limitada em dispositivos móveis e a pouca diferenciação visual entre quadros.
- Criei uma entrada guiada com a frase-conceito, instruções curtas e transição para o espaço 3D.
- Acrescentei navegação horizontal por toque, regras responsivas para o HUD e reposicionamento do painel em ecrãs pequenos.
- Implementei uma corrente de barramento controlada por `uPower` e `uCurrentOrigin`, em vez de um pulso meramente decorativo.
- Modelei proceduralmente calhas DIN, canaletas, parafusos, bancos de módulos, bornes, cabos, etiquetas e indicadores para aproximar os quadros de equipamentos reais.
- Criei perfis físicos (`embedded`, `data`, `energy` e `distribution`), com larguras, acabamentos e módulos distintos.
- Tornei os módulos frontais selecionáveis e associei cada quadro a um código técnico de circuito, como `QGBT-04` e `PLC-OBRA-02`.
- Adicionei teclas `1–5`, visita automática com `V`, desligamento global com `O` e persistência local do estado dos disjuntores.
- Adicionei um ponto luminoso animado em cada riser para tornar visível a subida de corrente durante a energização.
- Experimentei uma sequência sintetizada e análise FFT com Web Audio API; esse caminho foi removido na Fase 0 por não estar associado a uma célula nem a conteúdo do portefólio.
- Modelei o transformador de potência `TR-01` no fundo, com tanque, radiadores, buchas, terminais, ventiladores e placa técnica. A carga dos quadros controla a sua iluminação, emissão, indicador e velocidade dos ventiladores.
- Criei e atualizei `README.md` e `DECLARACAO.md` com execução, controlos, destaques técnicos, autoria, ferramentas e licenças.

### Validação realizada

- `node --check` passou em `data.js`, `shaders.js`, `audio.js` e `scene.js`.
- O servidor `python3 -m http.server` serviu corretamente `index.html` e `README.md`.
- Os diagnósticos do editor não reportaram erros nos ficheiros alterados.

### Estado para retomar

- Falta preencher a tabela de medições comparativas de FPS, milissegundos por frame e draw calls para as notas técnicas.
- Falta gravar o vídeo de 60–90 segundos e testar o `.zip` final num diretório limpo.