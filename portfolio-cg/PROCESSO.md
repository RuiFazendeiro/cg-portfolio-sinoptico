# Registo do Processo — Quadro Sinóptico 3D

## Decisão de Arquitetura e Âmbito
- **Metáfora escolhida:** Quadro sinóptico / subestação modular com 5 células, ligando a identidade de eletrotecnia e desenho técnico a projetos de engenharia informática, IoT, CAD e experiência técnica.
- **Porque não usei modelos 3D externos nem mundos abertos complexos:** com disponibilidade limitada e necessidade de correr fluido num portátil comum dentro de um pacote `.zip` leve, optei por geometria procedural em Three.js r160, shaders GLSL próprios e Web Audio API. Priorizei três destaques técnicos explicáveis em vez de acumular vários projetos ou cenários pesados.

## O Que Correu Mal / Becoss Sem Saída
1. **Ecrã preto após ligar o `shaders.js`:** ao substituir `busMat` pelo `ShaderMaterial` no barramento principal, ficou uma referência solta a `busMat` na criação dos *risers* das células (`Uncaught ReferenceError: busMat is not defined`), interrompendo o script antes de iniciar o loop de animação. Corrigido mantendo `busMat` para os *risers* e usando `busShader.material` no barramento principal.
2. **Corte de texto nos ecrãs `CanvasTexture`:** os primeiros testes usavam `.slice(0, 28)` e uma única linha para títulos e *tags*, o que cortou títulos mais longos e a lista de tecnologias junto à margem direita. Substituí por cálculo dinâmico de largura (`measureText`) e quebra de linha controlada.
3. **Frequência de redesenho do `CanvasTexture` com FFT:** redesenhar uma textura de canvas a cada frame completo (60 FPS) durante a análise de áudio desperdiça tempo de CPU e largura de banda de upload de textura. Limitei a atualização visual da célula de áudio a intervalos (~75 ms) e defini um tamanho de janela FFT curto (`fftSize = 256`) para resposta rítmica rápida sem sobrecarregar o browser.
4. **Custo de `EdgesGeometry` e resolução em portáteis:** gerar arestas em todas as malhas e usar `devicePixelRatio` sem limite pode pesar em máquinas modestas; por isso adicionei um seletor de qualidade (*Baixa / Média / Alta*) e leitura direta de FPS, *frametime* e *draw calls* (`renderer.info.render.calls`).

## Próximos Passos Antes da Entrega (14 de dezembro)
- Registar medições comparativas (FPS, ms/frame e *draw calls*) entre modos de qualidade e entre vista industrial e modo *Blueprint* para redigir as três notas técnicas de meia página.
- Gravar o vídeo de 60–90 segundos e testar o `.zip` limpo com o comando documentado no `README.md`.

## Refinamentos implementados

- Acrescentei uma entrada guiada com a metáfora do quadro e instruções curtas de navegação.
- A corrente do barramento deixou de pulsar como decoração permanente: agora depende de células energizadas e desloca a origem do pulso para a célula selecionada.
- Adicionei navegação horizontal por toque e regras responsivas para o HUD e o painel de projeto.
- O áudio tem uma sequência procedural de fallback, por isso a demonstração de FFT não depende de um ficheiro externo.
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
- Criei perfis físicos (`embedded`, `data`, `energy`, `distribution` e `audio`), com larguras, acabamentos e módulos distintos.
- Tornei os módulos frontais selecionáveis e associei cada quadro a um código técnico de circuito, como `QGBT-04` e `PLC-OBRA-02`.
- Adicionei teclas `1–5`, visita automática com `V`, desligamento global com `O` e persistência local do estado dos disjuntores.
- Adicionei um ponto luminoso animado em cada riser para tornar visível a subida de corrente durante a energização.
- Substituí a dependência obrigatória de `assets/track.ogg` por síntese procedural com Web Audio API e FFT, mantendo a possibilidade de adicionar uma faixa própria mais tarde.
- Modelei o transformador de potência `TR-01` no fundo, com tanque, radiadores, buchas, terminais, ventiladores e placa técnica. A carga dos quadros controla a sua iluminação, emissão, indicador e velocidade dos ventiladores.
- Criei e atualizei `README.md` e `DECLARACAO.md` com execução, controlos, destaques técnicos, autoria, ferramentas e licenças.

### Validação realizada

- `node --check` passou em `data.js`, `shaders.js`, `audio.js` e `scene.js`.
- O servidor `python3 -m http.server` serviu corretamente `index.html` e `README.md`.
- Os diagnósticos do editor não reportaram erros nos ficheiros alterados.

### Estado para retomar

- Falta recolher medições comparativas de FPS, milissegundos por frame e draw calls para as notas técnicas.
- Falta gravar o vídeo de 60–90 segundos e testar o `.zip` final num diretório limpo.