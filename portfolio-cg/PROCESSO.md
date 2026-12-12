# Registo do Processo — Quadro Sinóptico 3D

Este registo acompanha a evolução do portefólio desde o primeiro protótipo até à preparação da entrega. A sequência e as alterações foram confrontadas com o histórico Git e com o código atual. Os parâmetros técnicos estão descritos em `NOTAS_TECNICAS.md`; este documento regista sobretudo as decisões, as iterações, os problemas encontrados e o estado da validação. Distingue as leituras observadas numa gravação de medições controladas num browser e equipamento identificados.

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
6. **Limite de verificação visual:** as verificações de sintaxe e de carregamento HTTP, por si sós, não confirmam shaders nem qualidade visual/auditiva. A captura de 12 de dezembro confirma o arranque e um percurso após a correção, mas não substitui os testes interativos ainda pendentes descritos na secção 6.

## 5. Destaques técnicos escolhidos

O enunciado pede até três destaques, indicando onde aparecem e o que os distingue, acompanhados por uma nota técnica. Os três abaixo foram selecionados pela evidência técnica que o código e a gravação permitem sustentar, não apenas pelo aspeto visual. Os detalhes, parâmetros, problemas e leituras observadas estão em `NOTAS_TECNICAS.md`.

1. **Corrente e partículas calculadas na GPU.** **Onde mostrar:** `00:25–00:46` do vídeo analisado em 12 de dezembro, durante a passagem pelas cinco células; `1–5` selecionam diretamente uma célula, mas a gravação não mostra as teclas usadas. **O que o distingue:** os pulsos dependem do estado dos ramais e as posições das partículas nas curvas são calculadas no vertex shader. Assim, a corrente representa o estado funcional do quadro, em vez de ser apenas uma animação decorativa.
2. **Frente espacial do Blueprint.** **Onde mostrar:** `01:00–01:20`, com o botão `[B] Blueprint` ativo; a tecla `B` também alterna o modo. **O que o distingue:** uma frente de distância no espaço do mundo revela materiais e arestas sobre os sólidos existentes, sem criar uma segunda cópia da geometria. A reversão está prevista no código, mas não é demonstrada claramente neste trecho.
3. **Bloom implementado no projeto.** **Onde mostrar:** `00:25–00:46`, nos ecrãs HMI e indicadores luminosos. **O que o distingue:** o efeito é construído com extração, blur separável e composição próprios, sem `EffectComposer`; a qualidade baixa desliga os passes de bloom. O vídeo mostra o resultado, não uma comparação controlada ligado/desligado.

Os timestamps são do vídeo final `video-entrega.mp4`, com 86,95 segundos; a gravação anterior de 84 segundos foi substituída. Os atalhos indicados estão documentados na interface/código, mas não se afirma que foram usados se o vídeo não os mostrar. As notas técnicas distinguem parâmetros do código de leituras HUD e identificam o que continua por confirmar.

## 6. Validação e estado atual

### Verificações registadas durante o desenvolvimento

- `node --check` foi executado nos scripts JavaScript em diferentes etapas; o registo da fase final indica verificação dos sete scripts.
- `git diff --check` e diagnósticos do editor foram usados para detetar erros de sintaxe e formatação.
- O servidor `python3 -m http.server` foi iniciado e respondeu com HTTP 200 para o índice e recursos do projeto.
- Foi registado um teste com contexto Canvas simulado para confirmar a presença dos cinco ramais, a contagem de células ligadas e o alarme do diagrama. Esse teste não valida a apresentação visual no browser.
- O ZIP existente foi verificado quanto à integridade e à presença dos ficheiros do projeto. Esta verificação estrutural não substitui uma execução visual da versão extraída.
- Em 12 de dezembro, após a correção de um identificador GLSL reservado, uma captura do browser mostrou a cena e uma ficha de projeto sem erros de shader na consola. É uma confirmação visual de um percurso de arranque, não uma validação exaustiva de todos os modos e controlos.

### O que ainda não foi medido ou confirmado

- A gravação analisada mostra leituras pontuais de FPS, ms/frame, draws e tempo CPU do bloom. Não foram recolhidas medições controladas para cada combinação de qualidade e modo; sem identificação do computador e do browser, e sem separar o custo da captura, não é possível afirmar que uma meta de desempenho foi atingida.
- O tempo associado ao bloom na telemetria é uma aproximação do tempo CPU de submissão dos passes, não o tempo de GPU.
- A captura posterior à correção confirma rendering sem erro de shader naquele percurso. A reversibilidade do Blueprint, os vários presets, a leitura dos HMI, a iluminação, as portas, a câmara, o toque e o som ainda precisam de testes direcionados num browser atual.
- A visita automática está configurada para cerca de 69 segundos, mas a duração não foi cronometrada na versão final.
- O vídeo final dura 86,95 segundos, não tem faixa de áudio e mantém uma página externa aproximadamente entre `00:18–00:23`, conforme decisão do autor. Está incluído no pacote como `video-entrega.mp4`.

## 7. Próximos passos antes da submissão

1. Executar a versão extraída do ZIP num browser atual e confirmar os controlos, o Blueprint nos dois sentidos, as fichas e as ligações externas.
2. Se forem necessárias afirmações de desempenho, registar browser, dispositivo, estado da cena e medições em baixa, média e alta, nos modos industrial e Blueprint, sem gravador. Não apresentar o tempo CPU do bloom como medição GPU.
3. Testar o áudio ligado/desligado e `prefers-reduced-motion`; cronometrar também a visita automática.
4. Confirmar no portal de submissão que o tamanho do ZIP, incluindo o vídeo final, está dentro do limite permitido.
5. Testar manualmente a versão extraída do ZIP nos controlos, estados e browsers relevantes; a validação de arquivo e carregamento HTTP não substitui esse teste visual.

## 8. Ferramentas e autoria

O código da cena, os shaders próprios, a interação e os dados apresentados são atribuídos ao autor. O desenvolvimento foi apoiado pelo GitHub Copilot, declarado em `DECLARACAO.md`. O projeto inclui Three.js r160 sob licença MIT; as restantes funcionalidades usam APIs do browser. A declaração completa de autoria, ferramentas, recursos e licenças está em `DECLARACAO.md`.

## Revisão visual de 9 de dezembro (gravação anterior)

Em 9 de dezembro, revi a gravação anterior e comparei os sinais visuais com o código. Esta foi uma inspeção do vídeo, não uma sessão de browser reproduzível no mesmo computador. Os itens V-01 a V-04 abaixo pertencem a essa gravação e não devem ser confundidos com a análise da gravação nova, registada no seguimento de 12 de dezembro.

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

### Verificações manuais que permanecem pendentes

1. Abrir o projeto pelo comando do README e testar as teclas `1–5`, `V`, `O`, `B`, `ESC`, scroll e toque.
2. Em cada preset, deixar a câmara estabilizar e registar FPS, ms/frame e draw calls sem gravador; testar com uma célula ligada e com todas desligadas.
3. Comparar o HMI e o bloom numa captura direta, confirmar a leitura dos textos e observar a transição Blueprint em ambos os sentidos.
4. Confirmar os estados dos disjuntores, LEDs, diagrama e HUD, incluindo a persistência após atualizar a página.
5. Para a gravação final, confirmar enquadramento e áudio pretendido; decidir se o segmento da página externa é cortado e se a gravação atual substitui o vídeo anterior no pacote.

## Seguimento da validação — 12 de dezembro

### Correção do shader e validação no browser

Uma captura do browser mostrou que o vertex shader das faíscas não compilava: o compilador WebGL rejeitou `active` como palavra reservada. Renomeei o identificador para `sparkIsActive` em `js/current.js` e atualizei a mesma versão no ZIP existente, preservando o vídeo anterior de 84 segundos. A sintaxe JavaScript e a integridade do ZIP foram verificadas. Uma captura posterior mostrou a cena e uma ficha de projeto renderizadas sem erros WebGL de shader na consola. Ficaram visíveis um 404 de `favicon.ico` e um aviso de depreciação do build global de Three.js, sem evidência de que impedissem a experiência.

Esta validação confirma o arranque e o percurso mostrados na captura, não todos os estados interativos. Os testes manuais de `ESC`, `1–5`, `O`, `V`, `B`, persistência, áudio, movimento reduzido e reversão do Blueprint ainda não estão registados como concluídos.

### Gravação analisada e leituras HUD

O ficheiro `Gravação do ecrã .mp4`, na raiz do repositório, tem 86,95 segundos, resolução 2876 × 1552, vídeo H.264 e cerca de 63,5 MB. A descodificação integral terminou sem erros e o ficheiro não contém faixa de áudio. Entre aproximadamente `00:18–00:23`, mostra uma página externa de perfil/projeto; esse conteúdo foi observado, mas não há informação suficiente para concluir se é intencional ou se deve ser removido.

As leituras abaixo foram transcritas do HUD durante a gravação. A cadência média do ficheiro de vídeo não é FPS da aplicação. As leituras HUD também não são um benchmark: o computador e o browser não foram identificados, a gravação pode afetar o desempenho e o estado da cena varia. O valor de bloom é CPU, não GPU.

| Instante | FPS | ms/frame | Draws | Bloom |
| --- | ---: | ---: | ---: | --- |
| `00:30` | 58 | 19,2 | 128 | 0,00 ms CPU |
| `00:45` | 60 | 16,7 | 90 | 0,10 ms CPU |
| `01:00` | 58 | 17,6 | 82 | 0,00 ms CPU |
| `01:15` | 56 | 17,9 | 206 | 0,00 ms CPU |

As quatro amostras não permitem atribuir diferenças de FPS ou draws a um efeito isolado, nem demonstram a meta de desempenho em todas as qualidades. Foram acrescentadas às `NOTAS_TECNICAS.md` como observações da gravação, com essa limitação explícita.

### Estado do pacote e dos destaques

Os três destaques estão agora associados a instantes concretos: corrente/partículas `00:25–00:46`, Blueprint `01:00–01:20` e bloom `00:25–00:46`. Os atalhos correspondentes estão documentados, mas não se afirma que foram premidos se não forem visíveis. As notas técnicas incluem os parâmetros efetivamente encontrados no código, as tentativas documentadas e a distinção entre valores configurados e observações do HUD.

O autor confirmou que o vídeo fica como está, incluindo a passagem pela página externa. A gravação final foi copiada para `portfolio-cg/video-entrega.mp4`; o original na raiz foi preservado. O novo `portfolio-cg-entrega.zip` inclui o código, os quatro documentos atualizados e o vídeo final. A integridade do arquivo e o carregamento HTTP da versão extraída foram verificados; continuam pendentes os testes manuais de interação e a confirmação do limite de tamanho do portal.
