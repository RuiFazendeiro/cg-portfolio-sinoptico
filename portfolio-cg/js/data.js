window.PORTFOLIO_CELLS = [
  {
    id: "cell-01",
    code: "CÉLULA 01 · EMBEDDED",
    title: "Edge Condition Monitoring Pod",
    period: "2026",
    role: "Arquitetura de firmware, integração de sensores, barramento CAN e desenho de PCB.",
    summary:
      "Nó de monitorização de baixo consumo para aquisição de vibração e variáveis ambientais em equipamentos industriais, com escalonamento em tempo real e comunicação CAN Bus.",
    stack: ["STM32", "FreeRTOS", "CAN Bus", "MPU6050", "BME280", "KiCad"],
    url: "https://github.com/RuiFazendeiro/Edge-Condition-Monitoring-Pod",
    accentColor: 0x38bdf8,
    visualProfile: "embedded",
    circuit: "Q-EMB-01 · 24 VDC / CAN"
  },
  {
    id: "cell-02",
    code: "CÉLULA 02 · SOFTWARE & DADOS",
    title: "Aplicação de Gestão de Obra",
    period: "2026",
    role: "Modelação de dados, arquitetura aplicacional e orientação técnica em contexto de estágio.",
    summary:
      "Sistema interno para registo e acompanhamento de operações em obra, estruturado com persistência relacional e fluxos de trabalho orientados a documentação técnica.",
    stack: ["Python", "SQLite", "Modelação Relacional", "PMBOK"],
    url: "https://ruifazendeiro.github.io/#software-dados",
    accentColor: 0x22c55e,
    visualProfile: "data",
    circuit: "PLC-OBRA-02 · 230 VAC / LAN"
  },
  {
    id: "cell-03",
    code: "CÉLULA 03 · IOT & ENERGIA",
    title: "Automação de Termoacumulador Solar",
    period: "2026",
    role: "Planeamento de automação, análise de perfil de consumo e integração de telemetria.",
    summary:
      "Controlo temporizado e medição de potência em resistência de apoio de sistema solar térmico através de disjuntor inteligente em calha DIN.",
    stack: ["Disjuntor DIN Wi-Fi", "Telemetria Energética", "Eficiência"],
    url: "https://ruifazendeiro.github.io/#iot-energia",
    accentColor: 0xf59e0b,
    visualProfile: "energy",
    circuit: "Q-ENER-03 · 230 VAC / K1"
  },
  {
    id: "cell-04",
    code: "CÉLULA 04 · CAD & ELETROTECNIA",
    title: "Postos de Transformação e Quadros",
    period: "2025–2026",
    role: "Desenho técnico, implantação e documentação de instalações e equipamentos elétricos.",
    summary:
      "Desenvolvimento de peças desenhadas, esquemas e modelação mecânica/elétrica em contexto profissional de engenharia e eletrotecnia.",
    stack: ["AutoCAD", "SolidWorks", "Esquemas Técnicos", "Eletrotecnia"],
    url: "https://ruifazendeiro.github.io/#cad-eletrotecnia",
    accentColor: 0xa78bfa,
    visualProfile: "distribution",
    circuit: "QGBT-04 · 400 VAC / F1-F6"
  },
  {
    id: "cell-05",
    code: "CÉLULA 05 · ÁUDIO & SINAL",
    title: "Produção Musical e Síntese",
    period: "Contínuo",
    role: "Composição, arranjo, programação de pianos elétricos e processamento de áudio.",
    summary:
      "Produções originais em ambiente DAW com foco em harmonia, timbres de piano elétrico e análise FFT em tempo real via Web Audio API.",
    stack: ["Ableton Live", "Rhodes / Wurlitzer", "Web Audio API"],
    url: "https://ruifazendeiro.github.io/#audio-sinal",
    accentColor: 0xf472b6,
    isAudioCell: true,
    visualProfile: "audio",
    circuit: "DSP-05 · LINE / FFT"
  }
];