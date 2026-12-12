# Quadro Sinoptico 3D

Portfolio interativo de computacao grafica construido para a segunda avaliacao. A navegacao acontece num quadro eletrico modular: cada celula representa uma area de trabalho e a sua ativacao altera a luz, o estado do HMI, o som, a corrente visual do barramento e o diagrama unifilar da parede traseira.

## Requisitos

Browser atual com JavaScript ES6 e WebGL. O Three.js incluído tenta WebGL 2 e mantém fallback WebGL 1; WebGL 2 é recomendado para melhor compatibilidade e desempenho. A Web Audio API é opcional: a experiência visual funciona com o áudio desligado ou sem suporte de áudio. Não é necessária instalação de dependências.

## Como correr

```bash
cd portfolio-cg
python3 -m http.server 8000
```

Abra http://localhost:8000 no browser. O projeto nao deve ser aberto diretamente como `file://`, porque o browser pode bloquear recursos locais.

## Controlos

- Scroll, A/D ou setas: percorrer as celulas.
- Arrastar horizontalmente no telemovel: navegar no quadro.
- Clique numa celula: aproximar, abrir a ficha e energizar o disjuntor.
- Clique num modulo `I/O`, `PLC`, `K1` ou `F`: inspecionar diretamente esse componente.
- Teclas `1` a `5`: saltar para uma célula.
- Tecla `V` ou botão `Visita`: iniciar/parar uma visita cinematográfica de cerca de 69 segundos; abre as portas da célula visitada.
- Tecla `O` ou botão `Tudo OFF`: desligar todas as células.
- Tecla `B`: alternar o modo Blueprint.
- ESC: fechar a ficha.
- Áudio: ligar/desligar o som procedural espacial (zumbidos, relés e arcos).
- Qualidade: escolher baixa, media ou alta.

## Destaques técnicos selecionados

Os timestamps abaixo referem-se ao vídeo final `video-entrega.mp4`, incluído neste pacote (86,95 segundos). A passagem pela página externa entre `00:18–00:23` foi mantida.

1. **Corrente e partículas na GPU** (`00:25–00:46`): pulsos percorrem cabos energizados e as partículas calculam a posição ao longo das curvas no vertex shader.
2. **Modo Blueprint** (`01:00–01:20`): uma frente espacial revela superfícies e arestas a partir do ponto de ativação, sem duplicar os sólidos.
3. **Bloom próprio** (`00:25–00:46`): extração de zonas luminosas, desfoque gaussiano separável e composição com tone mapping, sem EffectComposer ou bibliotecas adicionais.

As notas técnicas destes três destaques estão em [`NOTAS_TECNICAS.md`](./NOTAS_TECNICAS.md). As leituras pontuais observadas na gravação são identificadas como tal; ainda faltam medições controladas para comparar o desempenho.

## Conteudo

As cinco fichas apresentam quatro projetos — painel eletrico IoT, ferramenta interna de gestao documental, subestacao parametrica e o projeto ongoing Edge Condition Monitoring Pod — e uma sintese da experiencia profissional em CAD/eletrotecnia, ensaios, diagnostico e trabalho de campo. Os destinos configurados em `js/data.js` apontam para as paginas dos projetos, o repositorio de firmware e o perfil profissional do autor.

O estado dos disjuntores e guardado localmente no browser para que uma visita possa ser retomada. O diagrama na parede acompanha esses estados e assinala quando todas as cargas estao desligadas. O modo de visita automática foi criado para facilitar a gravação do vídeo de entrega.

## Limites conhecidos

O modo de qualidade reduz pixel ratio e elementos de grelha; o antialiasing e definido na criacao do renderer e nao e alterado durante a execucao. O bloom fica desligado em baixa e usa meia resolução em média e alta. Em baixa, as sombras reais, os cones de luz e a poeira ficam desligados; usam-se sombras de contacto falsas e reflexos de chão reduzidos. A preferência `prefers-reduced-motion` encurta os percursos da câmara, desativa a paralaxe e reduz partículas. A Web Audio API é opcional; o botão controla o ganho principal e o som continua sintetizado no browser, sem ficheiros externos. A telemetria indica o custo CPU aproximado das passagens de bloom; não é uma medição do tempo de execução da GPU.

O vídeo analisado em 12 de dezembro contém leituras pontuais do HUD, transcritas nas notas técnicas. Não são medições controladas: falta identificar o computador e o browser, e o custo de captura não foi isolado. Para comparar desempenho, registe a telemetria em baixa, média e alta qualidade, nos modos industrial e Blueprint, sem gravador.

## Entrega

O pacote inclui o vídeo de demonstração `video-entrega.mp4`. Ver `PROCESSO.md` para a evolução e `DECLARACAO.md` para ferramentas, autoria e recursos de terceiros.
