# Declaracao de ferramentas e recursos

## Autoria

- Conceito, estrutura da experiencia, dados das fichas e textos: Rui Fazendeiro.
- Geometria procedural, interacao, shaders GLSL, modo Blueprint, telemetria e integracao Web Audio: Rui Fazendeiro.
- Os papeis indicados em cada projeto aparecem na ficha correspondente do portfolio.

## Assistencia de inteligencia artificial

- **Ferramenta:** GitHub Copilot, assistente de IA integrado no VS Code.
- **Fases em que foi usado:** fases 0 a 9, revisão visual de 9 de dezembro e revisão de 12 de dezembro de 2026. O apoio incluiu leitura e alteração de código, depuração do shader das faíscas, análise da gravação, cruzamento da telemetria com o código, revisão de documentação e sugestões de validação.
- A assistência de IA não substitui a autoria dos projetos apresentados nas fichas. A escolha do conteúdo e a responsabilidade pela revisão, integração, medições e entrega final são do autor.

## Ferramentas e bibliotecas

- **Three.js r160**, distribuido em `js/three.min.js`. Biblioteca JavaScript de codigo aberto, licenca MIT: https://github.com/mrdoob/three.js/blob/dev/LICENSE
- **WebGL / GLSL**, APIs do browser. Os shaders do barramento, dos cabos, das partículas, das faíscas, do Blueprint e do bloom foram escritos para este projeto.
- **Web Audio API**, API nativa do browser, usada para sintetizar o áudio espacial, os cliques, os arcos e os zumbidos.
- **Python http.server**, usado apenas para servir os ficheiros localmente durante o desenvolvimento.

## Recursos externos

- Nao sao usados modelos 3D, texturas, imagens ou fontes externas.
- Todo o áudio é sintetizado em tempo real pelo código; não há ficheiros de som de terceiros no pacote.
- A única biblioteca de terceiros incluída no projeto é o Three.js indicado acima. As restantes funcionalidades usam APIs do browser.
- Os links de projeto em `js/data.js` apontam para páginas do portefólio online, o repositório de firmware e o perfil profissional do autor. Confirmar os destinos no browser antes da entrega final.

## Licencas

O codigo original deste portfolio e disponibilizado para avaliacao academica pelo autor. A biblioteca Three.js mantem a licenca MIT indicada acima. As APIs do browser nao sao redistribuidas pelo projeto.
