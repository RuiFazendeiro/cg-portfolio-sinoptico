# Registo do Processo — Quadro Sinóptico 3D

Este registo acompanha a evolução do portefólio desde o primeiro protótipo até à preparação da entrega. A sequência e as alterações foram confrontadas com o histórico Git e com o código atual. Os parâmetros técnicos estão descritos em `NOTAS_TECNICAS.md`; este documento regista sobretudo as decisões, as iterações, os problemas encontrados e o estado da validação. Não apresenta como medidos resultados que não foram recolhidos num browser real.

## 1. Ponto de partida e conceito

O enunciado pede que a própria navegação seja computação gráfica em tempo real, e não uma página convencional com um cenário 3D decorativo. A proposta foi transformar o percurso profissional e académico numa instalação interativa: um quadro sinóptico elétrico modular, em que cada célula representa uma área de trabalho e a ação de a energizar revela o projeto e altera o estado visual do espaço.

A metáfora liga a experiência em eletrotecnia e desenho técnico aos projetos de software, IoT, CAD e sistemas embebidos. O visitante percorre o quadro, aproxima-se das células, abre fichas de projeto e pode observar as relações entre disjuntores, cabos, barramento e diagrama unifilar. Assim, a navegação e a resposta gráfica fazem parte do conteúdo do portefólio.

O âmbito foi limitado a cinco células. Preferi aprofundar a interação e a linguagem visual a acrescentar muitas peças. A geometria é maioritariamente procedural; não foram usados modelos, texturas, imagens, fontes ou sons externos. Esta escolha mantém o pacote autónomo e permite explicar como a cena é construída. O Three.js é a biblioteca de renderização declarada; os shaders específicos do barramento, dos cabos, das partículas, do Blueprint e do bloom foram escritos para o projeto.

## 2. Evolução registada

### 19 de novembro — primeiro protótipo

O primeiro protótipo estabeleceu a estrutura essencial: cinco células, dados de portefólio, uma cena navegável em Three.js, um shader para o barramento e um modo Blueprint inicial. A prioridade era provar que o visitante se podia deslocar pelo espaço e selecionar áreas de trabalho, em vez de apresentar apenas um canvas de fundo.

### 21 de novembro — identidade e interação

O conceito foi refinado para aproximar o espaço de um quadro elétrico e o conteúdo da experiência real do autor. Foram desenvolvidos os quadros e módulos, os perfis visuais das células, a navegação e as primeiras respostas à seleção. Também se começaram a documentar o processo, a execução e a autoria.

Nesta etapa foi experimentado um caminho de áudio com sequência sintetizada e análise FFT. Quando os dados do portefólio mudaram, deixou de haver uma célula de conteúdo a que esse visualizador pudesse corresponder. O protótipo foi retirado em vez de manter uma funcionalidade sem propósito; ficaram os sons de interação que tinham relação direta com os disjuntores.

### 3 de dezembro — conteúdo do portefólio

As fichas e os respetivos destinos foram revistos para representar os projetos e a experiência profissional apresentados. O conteúdo passou a incluir projetos de IoT e energia, uma ferramenta de gestão documental, CAD paramétrico, experiência técnica e um projeto embebido em desenvolvimento. As fichas indicam o papel do autor, para distinguir o seu contributo do contexto de cada projeto.

### 7 de dezembro — consolidação técnica e de apresentação

As alterações seguintes foram desenvolvidas em etapas separadas e registadas no histórico Git:

1. **Simplificação e correções da base:** removi código de FFT sem destino e corrigi a interação da roda do rato sobre o painel de projeto, para que o painel pudesse fazer scroll sem deslocar a câmara.
2. **Bloom próprio:** construí um pipeline de extração de brilho, blur separável e composição. A qualidade baixa desliga o efeito; as outras qualidades reduzem a resolução e controlam o número de iterações.
3. **Corrente e partículas na GPU:** associei pulsos aos estados reais dos ramais e acrescentei partículas calculadas no vertex shader. As faíscas de comutação também passaram a ser calculadas na GPU.
4. **Blueprint espacial:** substituí a mudança global de aspeto por uma frente que progride a partir de uma origem no espaço. A transição usa os materiais existentes e não duplica os sólidos.
5. **Diagrama sinóptico e HMI:** criei um diagrama unifilar procedural e tornei os ecrãs das células texturas atualizadas de forma controlada. O estado representado acompanha os disjuntores.
6. **Sala e custo de geometria:** acrescentei elementos de escala, iluminação e ambiente, e agrupei peças repetidas com `InstancedMesh`. Foram também definidos níveis de qualidade para limitar efeitos mais dispendiosos.
7. **Câmara e visita:** acrescentei aproximações cinematográficas, portas de inspeção e uma visita automática pelas células, com controlo manual e suporte para movimento reduzido.
8. **Áudio espacial:** substituí o protótipo musical sem destino por sons sintetizados ligados ao espaço e às ações: zumbido do transformador, comutação e estado das células. O áudio é opcional.
9. **Preparação da entrega:** consolidei README, declaração de ferramentas e recursos, notas técnicas e seleção dos três destaques.

## 3. Decisões de interação e apresentação

- **A seleção altera a cena:** energizar uma célula altera o disjuntor, os indicadores, a luz local, o HMI, o ramal e a corrente do barramento. O clique tem, portanto, uma consequência visual coerente com a metáfora.
- **A navegação tem vários meios de entrada:** scroll, teclado, toque e seleção direta. As teclas `1–5` permitem ir a uma célula; `V` inicia a visita automática; `O` desliga as cargas; `B` alterna o Blueprint; `ESC` fecha a ficha.
- **A informação do projeto permanece legível:** as fichas apresentam resumo, papel, ferramentas e ligação externa. No espaço 3D, o diagrama e os HMI complementam a interface, mas não substituem a informação da ficha.
- **O movimento automático pode ser interrompido:** a visita é uma forma de apresentar o trabalho e facilitar a gravação, não uma sequência obrigatória. A navegação manual permanece disponível.
- **Há uma preferência por qualidade e movimento reduzido:** os presets ajustam partículas, iluminação, sombras, poeira, pixel ratio e bloom. `prefers-reduced-motion` encurta os percursos, reduz partículas e desativa faíscas.
- **O som não é requisito para usar o portefólio:** começa desligado, é sintetizado no browser e pode ser desligado. A cena visual continua disponível sem Web Audio API.

## 4. Problemas, tentativas e alterações de rumo

1. **Erro de integração no barramento:** ao introduzir o material de shader do barramento, ficou uma referência antiga a `busMat` na criação dos risers. O JavaScript lançava `ReferenceError` antes de iniciar o loop de animação. A correção foi manter a referência do material usado pelos risers e usar `busShader.material` no barramento principal.
2. **Compatibilidade do shader Blueprint:** a primeira abordagem dependia de `worldPosition` existir após o chunk `worldpos_vertex` do Three.js. Essa variável não está disponível em todas as configurações de material, causando problemas de compilação. O shader passou a calcular a sua própria posição de mundo e a aplicar explicitamente as transformações de batching e instancing.
3. **Texto cortado nos HMI:** títulos e listas de tecnologias excediam uma largura fixa. Troquei o corte simples por medição de texto (`measureText`) e quebra de linha controlada.
4. **Protótipo musical sem ligação ao conteúdo:** a sequência e a FFT não correspondiam a nenhuma célula do portefólio. Foram removidas, mantendo áudio apenas onde reforça a ação e a localização.
5. **Custo potencial de arestas e resolução:** gerar arestas para muitas malhas e renderizar sempre à resolução máxima podia penalizar portáteis. A resposta foi oferecer presets, reduzir efeitos em baixa e instanciar peças repetidas. O registo estrutural de hardware estima que os grupos de radiadores, calhas, canaletas, parafusos e bornes passem de 89 para 21 chamadas; este cálculo diz respeito apenas a esses grupos, não ao total da cena nem a uma medição de FPS.
6. **Limite de verificação visual:** as verificações de sintaxe e de carregamento HTTP não confirmam a compilação dos shaders nem a qualidade visual e auditiva. A validação final em browser continua a ser necessária e não deve ser substituída por esses testes.

## 5. Destaques técnicos escolhidos

Os três destaques foram escolhidos por corresponderem a trabalho implementado e explicável, não apenas a elementos decorativos:

- **Corrente visível e partículas na GPU:** a potência de cada ramal depende do estado da célula; o vertex shader calcula a posição das partículas nas curvas. Os presets limitam as quantidades e `prefers-reduced-motion` reduz o movimento.
- **Frente espacial do Blueprint:** uma frente de distância em espaço do mundo altera os materiais existentes e revela arestas sem criar uma segunda cópia dos sólidos.
- **Bloom próprio:** extração de brilho, blur gaussiano separável e composição com tone mapping são implementados sem `EffectComposer`.

O funcionamento, os parâmetros e as limitações de cada destaque estão descritos em `NOTAS_TECNICAS.md`. A distinção que se pretende demonstrar é técnica e visual, mas ainda requer medições e confirmação no browser para ser avaliada como resultado acabado.

## 6. Validação e estado atual

### Verificações registadas durante o desenvolvimento

- `node --check` foi executado nos scripts JavaScript em diferentes etapas; o registo da fase final indica verificação dos sete scripts.
- `git diff --check` e diagnósticos do editor foram usados para detetar erros de sintaxe e formatação.
- O servidor `python3 -m http.server` foi iniciado e respondeu com HTTP 200 para o índice e recursos do projeto.
- Foi registado um teste com contexto Canvas simulado para confirmar a presença dos cinco ramais, a contagem de células ligadas e o alarme do diagrama. Esse teste não valida a apresentação visual no browser.
- O ZIP foi verificado quanto à integridade e à presença dos ficheiros do projeto. Esta verificação estrutural não substitui uma execução visual da versão extraída.

### O que ainda não foi medido ou confirmado

- Não há medições guardadas de FPS, ms por frame ou draw calls totais para cada combinação de qualidade e modo. A telemetria apresenta esses valores durante a execução, mas sem um registo de medições com computador, browser, estado da cena e qualidade identificados não é possível afirmar que a meta de desempenho foi atingida.
- O tempo associado ao bloom na telemetria é uma aproximação do tempo CPU de submissão dos passes, não o tempo de GPU.
- A compilação dos shaders, a reversibilidade e legibilidade do Blueprint, a leitura dos HMI, a iluminação, as portas, a câmara, o toque e o som precisam de teste visual/auditivo num browser atual.
- A visita automática está configurada para cerca de 69 segundos, mas deve ser cronometrada na versão final antes de ser usada no vídeo.
- A primeira gravação excedia os 90 segundos e incluía conteúdo externo. A correção e o estado atual do vídeo estão documentados em “Revisão visual final”.

## 7. Próximos passos antes da submissão

1. Executar a versão extraída do ZIP num browser atual e confirmar os controlos, os shaders, o Blueprint, as fichas e as ligações externas.
2. Registar o browser, o dispositivo e as medições de telemetria em baixa, média e alta, nos modos industrial e Blueprint. Não apresentar o tempo CPU do bloom como medição GPU.
3. Testar o áudio ligado/desligado e `prefers-reduced-motion`; confirmar também a duração e o percurso da visita automática.
4. Gravar um vídeo contínuo de 60–90 segundos que mostre a navegação e pelo menos um destaque técnico.
5. Recriar o ZIP com o código, os recursos, o vídeo e a documentação; extrair o ZIP e repetir o teste de execução pelo comando do README.

## 8. Ferramentas e autoria

O código da cena, os shaders próprios, a interação e os dados apresentados são atribuídos ao autor. O desenvolvimento foi apoiado pelo GitHub Copilot, declarado em `DECLARACAO.md`. O projeto inclui Three.js r160 sob licença MIT; as restantes funcionalidades usam APIs do browser. A declaração completa de autoria, ferramentas, recursos e licenças está em `DECLARACAO.md`.

## Revisão visual final

Em 9 de dezembro, revi o vídeo da gravação e comparei os sinais visuais com o código. Esta foi uma inspeção da gravação, não uma sessão de browser reproduzível no mesmo computador. Por isso, os sinais que dependem do gravador, da compressão ou do desempenho de uma máquina não foram usados como justificação para alterar a cena.

| ID | Observação e causa identificada | Decisão / solução |
| --- | --- | --- |
| V-01 | A gravação original dura 101,68 s. Por volta de 01:25 abre uma página/PDF fora do portefólio e a captura continua. A causa é o fluxo de gravação e a navegação externa, não um defeito do código. | Criei `video-entrega-84s.mp4`, preservando o original, cortado antes da mudança de página. Verifiquei duração de 84 s, descodificação integral e o último fotograma ainda dentro do portefólio. Incluí o vídeo e a documentação atualizada em `portfolio-cg-entrega.zip`; commits `3e7c623` (`fix: V-01 trim video to submission length`) e `ea97c1c` (`fix: V-01 include trimmed video in deliverable`). |
| V-02 | A telemetria visível no vídeo regista 21 FPS / 48,7 ms por frame e 23 FPS / 43,3 ms por frame em qualidade média. O valor vem do loop de animação em `scene.js`; a gravação não isola o custo da cena do custo adicional de captura nem identifica o computador. O código já limita o pixel ratio a 1,5 em média e desliga sombras em baixa. | Adiado: não reduzi a qualidade nem removi efeitos sem medição reproduzível na máquina de avaliação. A causa específica não está confirmada. Medir a cena sem gravador em baixa/média/alta antes de decidir uma alteração. |
| V-03 | Uma barra vertical de controlos do gravador aparece à direita e cobre parte das fichas. Não pertence ao DOM nem ao canvas da aplicação; é uma sobreposição da ferramenta de captura. | Não alterei CSS nem recortei o vídeo: o recorte também removeria conteúdo da ficha. Regravar com a barra oculta ou fora da área capturada. |
| V-04 | O título branco do HMI apresenta um halo suave. O código usa texto quase branco na `CanvasTexture` e o pipeline de bloom extrai pixels acima do limiar 0,78 e compõe com intensidade 0,85. A gravação comprimida não permite separar com segurança o bloom intencional da suavização introduzida pelo vídeo. | Classificado como provável contribuição da compressão e não reproduzido numa captura direta do browser. Não alterei bloom, brilho ou contraste para evitar mudar a identidade visual sem confirmação. Comparar browser com bloom ligado/desligado antes de ajustar. |

### Verificações e limitações desta revisão

- Não foram confirmados z-fighting, shadow acne, cabos desconectados, peças flutuantes, estados contraditórios ou câmara a atravessar geometria nos fotogramas revistos. A amostragem do vídeo não substitui uma revisão fotograma a fotograma.
- O vídeo tem um ruído de áudio muito baixo e não demonstra o áudio procedural. Como o áudio é opcional, não alterei a aplicação; se o som for um destaque, deve ser gravado e ouvido numa nova captura.
- Não alterei ficheiros JavaScript nesta revisão. Portanto, não há um “depois” de `node --check` a comparar; a consola do browser não foi inspecionada, pois a correção V-01 foi apenas um corte de vídeo e os restantes sinais não justificaram alterações ao código.
- Becos sem saída: tentei isolar a causa dos FPS apenas a partir da telemetria gravada, mas sem dispositivo/browser identificados não é possível separar carga da aplicação e carga da captura; evitei mexer nos presets. Também não apliquei um corte lateral para esconder a barra do gravador, porque cortaria a ficha e os controlos da aplicação.

### Estado final dos itens da revisão

| ID | Estado | Ficheiro alterado | Commit |
| --- | --- | --- | --- |
| V-01 | corrigido | `portfolio-cg/video-entrega-84s.mp4`, `portfolio-cg-entrega.zip` | `3e7c623`, `ea97c1c` |
| V-02 | adiado; causa de desempenho por confirmar na máquina-alvo | — | — |
| V-03 | não reproduzível na aplicação; sobreposição do gravador | — | — |
| V-04 | provável compressão; não reproduzido sem compressão direta | — | — |

### Verificações manuais antes de regravar

1. Abrir o projeto pelo comando do README e testar as teclas `1–5`, `V`, `O`, `B`, `ESC`, scroll e toque.
2. Em cada preset, deixar a câmara estabilizar e registar FPS, ms/frame e draw calls sem gravador; testar com uma célula ligada e com todas desligadas.
3. Comparar o HMI e o bloom numa captura direta, confirmar a leitura dos textos e observar a transição Blueprint em ambos os sentidos.
4. Confirmar os estados dos disjuntores, LEDs, diagrama e HUD, incluindo a persistência após atualizar a página.
5. Regravar com a barra do gravador oculta, sem abrir links externos, e confirmar duração de 60–90 s, enquadramento e áudio pretendido.
