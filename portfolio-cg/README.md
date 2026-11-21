# Quadro Sinoptico 3D

Portfolio interativo de computacao grafica construido para a segunda avaliacao. A navegacao acontece num quadro eletrico modular: cada celula representa uma area de trabalho e a sua ativacao altera a luz, o estado do HMI, o som e a corrente visual do barramento.

## Como correr

Requer um browser atual com WebGL, Web Audio API e suporte a ES6.

```bash
cd portfolio-cg
python3 -m http.server 8000
```

Abra http://localhost:8000 no browser. O projeto nao deve ser aberto diretamente como `file://`, porque o browser pode bloquear recursos locais.

## Controlos

- Scroll, A/D ou setas: percorrer as celulas.
- Arrastar horizontalmente no telemovel: navegar no quadro.
- Clique numa celula: aproximar, abrir a ficha e energizar o disjuntor.
- Clique num modulo `I/O`, `PLC`, `K1`, `F` ou `DSP`: inspecionar diretamente esse componente.
- Teclas `1` a `5`: saltar para uma célula.
- Tecla `V` ou botão `Visita`: iniciar/parar uma visita automática.
- Tecla `O` ou botão `Tudo OFF`: desligar todas as células.
- Tecla B: alternar o modo Blueprint.
- ESC: fechar a ficha.
- Audio: ativar o zumbido procedural e a sequencia sintetizada da celula de audio.
- Qualidade: escolher baixa, media ou alta.

## Destaques tecnicos

1. **Corrente no barramento:** shader GLSL proprio com pulsos animados, origem associada a celula selecionada e intensidade dependente do numero de celulas energizadas.
2. **Modo Blueprint:** `EdgesGeometry` e materiais fantasma revelam a estrutura tecnica das pecas sem recorrer a modelos externos.
3. **Audio e FFT:** Web Audio API com zumbido de 50 Hz, clique de disjuntor, sequencia procedural e visualizacao de bandas no HMI.
4. **Transformador de potência:** modelo procedural de tanque, radiadores, buchas e ventiladores no fundo; a iluminação, emissão e rotação dos ventiladores respondem à carga dos quadros.

## Conteudo

As cinco fichas representam trabalho em sistemas embebidos, software e dados, IoT e energia, CAD/eletrotecnia e producao musical. Os destinos online configurados em `js/data.js` usam secoes correspondentes no portfolio do autor e devem ser atualizados para repositorios ou demos publicos finais antes da submissao.

O estado dos disjuntores e guardado localmente no browser para que uma visita possa ser retomada. O modo de visita automática foi criado para facilitar a gravação do vídeo de entrega.

## Limites conhecidos

O modo de qualidade reduz pixel ratio e elementos de grelha; o antialiasing e definido na criacao do renderer e nao e alterado durante a execucao. O audio procedural e intencionalmente autonomo e nao depende de um ficheiro externo.

Para a nota técnica, registe o texto de telemetria visível no rodapé em baixa, média e alta qualidade, tanto no modo industrial como no modo Blueprint.

## Entrega

Ver `PROCESSO.md` para a evolucao e `DECLARACAO.md` para ferramentas, autoria e recursos de terceiros.
