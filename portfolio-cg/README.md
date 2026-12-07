# Quadro Sinoptico 3D

Portfolio interativo de computacao grafica construido para a segunda avaliacao. A navegacao acontece num quadro eletrico modular: cada celula representa uma area de trabalho e a sua ativacao altera a luz, o estado do HMI, o som, a corrente visual do barramento e o diagrama unifilar da parede traseira.

## Como correr

Requer um browser atual com WebGL e suporte a JavaScript ES6. A Web Audio API é opcional: a experiência visual funciona sem áudio.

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
- Tecla B: alternar o modo Blueprint.
- ESC: fechar a ficha.
- Audio: ativar o zumbido procedural de 50 Hz e os cliques dos disjuntores.
- Qualidade: escolher baixa, media ou alta.

## Possiveis destaques (a confirmar na entrega)

1. **Corrente e partículas na GPU:** pulsos percorrem cabos energizados e as partículas calculam a posição ao longo das curvas no vertex shader.
2. **Modo Blueprint:** uma frente espacial revela superfícies e arestas a partir do ponto de ativação, sem duplicar os sólidos.
3. **Bloom próprio:** extração de zonas luminosas, desfoque gaussiano separável e composição com tone mapping, sem EffectComposer ou bibliotecas adicionais.

## Conteudo

As cinco fichas apresentam quatro projetos — painel eletrico IoT, ferramenta interna de gestao documental, subestacao parametrica e o projeto ongoing Edge Condition Monitoring Pod — e uma sintese da experiencia profissional em CAD/eletrotecnia, ensaios, diagnostico e trabalho de campo. Os destinos configurados em `js/data.js` apontam para as paginas dos projetos, o repositorio de firmware e o perfil profissional do autor.

O estado dos disjuntores e guardado localmente no browser para que uma visita possa ser retomada. O diagrama na parede acompanha esses estados e assinala quando todas as cargas estao desligadas. O modo de visita automática foi criado para facilitar a gravação do vídeo de entrega.

## Limites conhecidos

O modo de qualidade reduz pixel ratio e elementos de grelha; o antialiasing e definido na criacao do renderer e nao e alterado durante a execucao. O bloom fica desligado em baixa e usa meia resolução em média e alta. Em baixa, as sombras reais, os cones de luz e a poeira ficam desligados; usam-se sombras de contacto falsas e reflexos de chão reduzidos. A preferência `prefers-reduced-motion` encurta os percursos da câmara, desativa a paralaxe e reduz partículas. A telemetria indica o custo CPU aproximado das passagens de bloom; não é uma medição do tempo de execução da GPU. O audio e sintetizado no browser e limita-se ao zumbido e aos cliques de interacao; nao usa ficheiros externos nem e apresentado como projeto musical do autor.

Para a nota técnica, registe o texto de telemetria visível no rodapé em baixa, média e alta qualidade, tanto no modo industrial como no modo Blueprint.

## Entrega

Ver `PROCESSO.md` para a evolucao e `DECLARACAO.md` para ferramentas, autoria e recursos de terceiros.
