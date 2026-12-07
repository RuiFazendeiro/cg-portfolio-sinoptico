(() => {
  const cellsData = window.PORTFOLIO_CELLS || [];
  const canvas = document.getElementById("scene-canvas");
  const navContainer = document.getElementById("cell-nav");
  const panel = document.getElementById("project-panel");
  const statusEl = document.getElementById("active-status");
  const telemetryEl = document.getElementById("telemetry-readout");
  const blueprintBtn = document.getElementById("blueprint-btn");
  const audioBtn = document.getElementById("audio-btn");
  const qualitySelect = document.getElementById("quality-select");
  const introOverlay = document.getElementById("intro-overlay");
  const enterBtn = document.getElementById("enter-btn");
  const tourBtn = document.getElementById("tour-btn");
  const allOffBtn = document.getElementById("all-off-btn");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const panelCode = document.getElementById("panel-code");
  const panelTitle = document.getElementById("panel-title");
  const panelMeta = document.getElementById("panel-meta");
  const panelCircuit = document.getElementById("panel-circuit");
  const panelSummary = document.getElementById("panel-summary");
  const panelRole = document.getElementById("panel-role");
  const panelStack = document.getElementById("panel-stack");
  const panelLink = document.getElementById("panel-link");
  const closePanelBtn = document.getElementById("close-panel");
  const toggleBreakerBtn = document.getElementById("toggle-breaker-btn");

  const CELL_SPACING = 6.2;
  const MIN_X = 0;
  const MAX_X = Math.max(0, (cellsData.length - 1) * CELL_SPACING);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d12);
  scene.fog = new THREE.FogExp2(0x090d12, 0.03);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(MAX_X * 0.5, 1.8, 9.5);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  const bloomPipeline = window.PortfolioBloom.createBloomPipeline(renderer);
  bloomPipeline.setQuality(qualitySelect ? qualitySelect.value : "medium");

  const blueprint = window.PortfolioShaders.createBlueprintController(scene);
  const busShader = window.PortfolioShaders.createBusCurrentShaderMaterial({
    flowSpeed: 0.34,
    pulseDensity: 6.0,
    boost: 0.15
  });
  const audioEngine = window.PortfolioAudio.createAudioEngine({
    transformerPosition: { x: MAX_X * 0.5, y: 0.2, z: -4.5 },
    cellPositions: cellsData.map((_, index) => ({
      x: index * CELL_SPACING - 1.4,
      y: -1.02,
      z: 0.72
    }))
  });

  // Iluminação
  const ambientLight = new THREE.AmbientLight(0xb0c4d8, 0.85);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
  dirLight.position.set(MAX_X * 0.5 + 6, 10, 8);
  dirLight.target.position.set(MAX_X * 0.5, 0, 0);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(512, 512);
  dirLight.shadow.camera.left = -MAX_X * 0.5 - 8;
  dirLight.shadow.camera.right = MAX_X * 0.5 + 8;
  dirLight.shadow.camera.top = 8;
  dirLight.shadow.camera.bottom = -5;
  dirLight.shadow.camera.near = 0.1;
  dirLight.shadow.camera.far = 40;
  dirLight.shadow.bias = -0.0004;
  scene.add(dirLight);
  scene.add(dirLight.target);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-8, 4, -6);
  scene.add(rimLight);

  // Chão técnico com grelha
  const floorGeo = new THREE.PlaneGeometry(MAX_X + 28, 18);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0e151f,
    roughness: 0.8,
    metalness: 0.2
  });
  // O shader cria manchas de reflexo no próprio chão, sem uma segunda câmara.
  floorMat.onBeforeCompile = (shader) => {
    shader.uniforms.uReflectionStrength = {
      value: floorMat.userData.reflectionStrength ?? 1.0
    };
    shader.uniforms.uReflectionPower = { value: 0.0 };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      "#include <common>\nvarying vec2 vFloorUv;"
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvFloorUv = uv;"
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      "#include <common>\nvarying vec2 vFloorUv;\nuniform float uReflectionStrength;\nuniform float uReflectionPower;"
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float floorGrain = fract(sin(dot(floor(vFloorUv * vec2(430.0, 170.0)), vec2(127.1, 311.7))) * 43758.5453);
      float floorFade = smoothstep(0.38, 0.72, vFloorUv.y) * (1.0 - smoothstep(0.91, 1.0, vFloorUv.y));
      float floorReflection = 0.0;
      vec3 reflectionColor = vec3(0.08, 0.34, 0.48);
      for (int i = 0; i < 5; i++) {
        float center = (float(i) * 6.2 + 14.0) / (${(MAX_X + 28).toFixed(1)});
        float stripe = exp(-abs(vFloorUv.x - center) * 74.0);
        float ripple = 0.72 + 0.28 * sin(vFloorUv.y * 115.0 + float(i) * 2.1 + floorGrain * 2.0);
        floorReflection += stripe * ripple;
      }
      totalEmissiveRadiance += reflectionColor * floorReflection * floorFade * (0.008 + uReflectionPower * 0.055 + floorGrain * 0.012) * uReflectionStrength;`
    );
    floorMat.userData.floorShader = shader;
  };
  floorMat.customProgramCacheKey = () => "procedural-floor-reflection-v1";
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(MAX_X * 0.5, -1.65, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(MAX_X + 24, Math.max(12, Math.round((MAX_X + 24) / 2)), 0x1e293b, 0x131c28);
  gridHelper.position.set(MAX_X * 0.5, -1.63, 0);
  scene.add(gridHelper);

  const roomMetal = new THREE.MeshStandardMaterial({
    color: 0x263646,
    roughness: 0.58,
    metalness: 0.68
  });
  const roomDarkMetal = new THREE.MeshStandardMaterial({
    color: 0x111c28,
    roughness: 0.72,
    metalness: 0.48
  });
  const beamGeometry = new THREE.BoxGeometry(MAX_X + 18, 0.18, 0.22);
  const beamInstances = new THREE.InstancedMesh(beamGeometry, roomMetal, 2);
  const beamTransform = new THREE.Object3D();
  [-5.7, 4.2].forEach((z, index) => {
    beamTransform.position.set(MAX_X * 0.5, 5.15, z);
    beamTransform.updateMatrix();
    beamInstances.setMatrixAt(index, beamTransform.matrix);
  });
  beamInstances.instanceMatrix.needsUpdate = true;
  beamInstances.castShadow = true;
  scene.add(beamInstances);
  blueprint.registerMesh(beamInstances, 24, false);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(MAX_X + 10, 0.12, 0.58), roomDarkMetal);
  tray.position.set(MAX_X * 0.5, 4.12, -2.35);
  tray.castShadow = true;
  scene.add(tray);
  blueprint.registerMesh(tray, 24);

  const trayLip = new THREE.Mesh(new THREE.BoxGeometry(MAX_X + 10, 0.035, 0.66), roomMetal);
  trayLip.position.set(MAX_X * 0.5, 4.2, -2.35);
  scene.add(trayLip);
  blueprint.registerMesh(trayLip, 24);

  // A luz desenha-se com um cone aditivo simples, em vez de um efeito volumétrico caro.
  const coneMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float heightFade = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
        float variation = 0.88 + 0.12 * sin(vUv.x * 47.0 + vUv.y * 19.0);
        gl_FragColor = vec4(0.18, 0.48, 0.7, heightFade * variation * 0.075);
      }
    `
  });
  const lampFixtures = [];
  const lampCount = Math.max(1, cellsData.length);
  for (let index = 0; index < lampCount; index++) {
    const x = index * CELL_SPACING;
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.11, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0x243546,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.65
      })
    );
    fixture.position.set(x, 4.35, 1.45);
    scene.add(fixture);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.15, 4.2, 20, 1, true),
      coneMaterial
    );
    cone.position.set(x, 2.15, 1.45);
    cone.visible = false;
    scene.add(cone);

    const light = new THREE.PointLight(0x56bce8, 0, 6, 2);
    light.position.set(x, 4.05, 1.45);
    scene.add(light);
    lampFixtures.push({ cone, light });
  }

  // Pontos determinísticos dão poeira discreta sem textura nem dependência externa.
  const dustCount = 128;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustPhases = new Float32Array(dustCount);
  let dustSeed = 9127;
  const randomDust = () => {
    dustSeed = (dustSeed * 16807) % 2147483647;
    return (dustSeed - 1) / 2147483646;
  };
  for (let index = 0; index < dustCount; index++) {
    dustPositions[index * 3] = randomDust() * (MAX_X + 4) - 2;
    dustPositions[index * 3 + 1] = -0.7 + randomDust() * 4.4;
    dustPositions[index * 3 + 2] = 0.7 + randomDust() * 2.8;
    dustPhases[index] = randomDust() * Math.PI * 2;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  dustGeometry.setAttribute("aPhase", new THREE.BufferAttribute(dustPhases, 1));
  const dustMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMotionScale: { value: 1.0 }
    },
    vertexShader: `
      attribute float aPhase;
      uniform float uTime;
      uniform float uMotionScale;
      varying float vAlpha;
      void main() {
        vec3 point = position;
        point.y += sin(uTime * 0.35 + aPhase) * 0.11 * uMotionScale;
        vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp((2.3 + sin(aPhase + uTime * uMotionScale) * 0.8) * (8.0 / -viewPosition.z), 1.0, 3.2);
        vAlpha = 0.28 + 0.24 * sin(aPhase + uTime * 0.7 * uMotionScale);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float radius = length(gl_PointCoord - vec2(0.5));
        float glow = 1.0 - smoothstep(0.12, 0.5, radius);
        gl_FragColor = vec4(0.42, 0.72, 0.86, glow * vAlpha);
      }
    `
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;
  dust.visible = false;
  scene.add(dust);

  function createSynopticDiagram() {
    const diagramCanvas = document.createElement("canvas");
    diagramCanvas.width = 2048;
    diagramCanvas.height = 224;
    const ctx = diagramCanvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível criar a textura do diagrama sinóptico.");

    const texture = new THREE.CanvasTexture(diagramCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const width = MAX_X + 4;
    const height = width * diagramCanvas.height / diagramCanvas.width;
    const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(MAX_X * 0.5, 4.1, -6.15);
    scene.add(panel);

    const redrawIntervals = { low: 0.12, medium: 1 / 15, high: 1 / 20 };
    let redrawInterval = redrawIntervals.medium;
    let lastDrawTime = -Infinity;
    let lastSignature = "";

    // O fluxo é desenhado como traços móveis sobre os condutores que estão ligados.
    function drawWire(points, energized, time, lineWidth = 3) {
      ctx.beginPath();
      points.forEach(([x, y], index) => {
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = energized ? "#48d9f2" : "#33485c";
      ctx.setLineDash([]);
      ctx.stroke();

      if (energized) {
        ctx.save();
        ctx.strokeStyle = "#e0fbff";
        ctx.lineWidth = Math.max(1, lineWidth * 0.55);
        ctx.setLineDash([12, 20]);
        ctx.lineDashOffset = -((time * 54) % 32);
        ctx.stroke();
        ctx.restore();
      }
    }

    function draw(cells, time) {
      const energizedCount = cells.filter((cell) => cell.energized).length;
      const feedActive = energizedCount > 0;
      const flow = time;
      const background = ctx.createLinearGradient(0, 0, 0, diagramCanvas.height);
      background.addColorStop(0, "#111e2c");
      background.addColorStop(1, "#09121c");
      ctx.clearRect(0, 0, diagramCanvas.width, diagramCanvas.height);
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, diagramCanvas.width, diagramCanvas.height);

      ctx.strokeStyle = "#42586b";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 10, diagramCanvas.width - 24, diagramCanvas.height - 20);
      ctx.fillStyle = "#dbeafe";
      ctx.font = "600 18px monospace";
      ctx.textAlign = "left";
      ctx.fillText("ESQUEMA UNIFILAR · 400 / 230 V", 30, 34);

      ctx.textAlign = "right";
      ctx.fillStyle = feedActive ? "#7ce8f7" : "#fb7185";
      ctx.font = "600 16px monospace";
      const status = feedActive
        ? `SISTEMA ENERGIZADO · ${energizedCount}/5 CARGAS`
        : "ALARME · TODAS AS CARGAS DESLIGADAS";
      ctx.fillText(status, diagramCanvas.width - 32, 34);

      const transformerX = 132;
      const transformerY = 116;
      const busY = 72;
      const busStart = 280;
      const busEnd = diagramCanvas.width - 34;
      const conductors = feedActive;

      drawWire([[28, transformerY], [101, transformerY]], conductors, flow);
      drawWire([[163, transformerY], [busStart, transformerY], [busStart, busY]], conductors, flow);
      ctx.strokeStyle = conductors ? "#48d9f2" : "#33485c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(transformerX - 15, transformerY, 15, 0, Math.PI * 2);
      ctx.arc(transformerX + 15, transformerY, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(transformerX, transformerY - 19);
      ctx.lineTo(transformerX, transformerY + 19);
      ctx.stroke();
      ctx.fillStyle = "#a9bdcf";
      ctx.textAlign = "center";
      ctx.font = "12px monospace";
      ctx.fillText("TR-01", transformerX, 153);

      drawWire([[busStart, busY], [busEnd, busY]], conductors, flow, 4);
      ctx.fillStyle = "#a9bdcf";
      ctx.textAlign = "right";
      ctx.font = "12px monospace";
      ctx.fillText("BARRAMENTO PRINCIPAL", busEnd - 12, 58);

      cells.forEach((cell, index) => {
        const x = 390 + index * 330;
        const active = Boolean(cell.energized);
        ctx.fillStyle = active ? "#b9f5ff" : "#8497aa";
        ctx.textAlign = "center";
        ctx.font = "600 13px monospace";
        ctx.fillText(`QF-0${index + 1}`, x, 56);

        drawWire([[x, busY], [x, 91]], active, flow, 3);
        ctx.fillStyle = "#0b1420";
        ctx.strokeStyle = active ? "#7ce8f7" : "#8192a3";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, 93, 4, 0, Math.PI * 2);
        ctx.arc(x, 111, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, 93);
        ctx.lineTo(active ? x : x + 12, active ? 111 : 102);
        ctx.stroke();

        drawWire([[x, 115], [x, 143]], active, flow, 3);
        ctx.beginPath();
        ctx.arc(x, 157, 12, 0, Math.PI * 2);
        ctx.strokeStyle = active ? "#7ce8f7" : "#8192a3";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 6, 151);
        ctx.lineTo(x + 6, 163);
        ctx.moveTo(x + 6, 151);
        ctx.lineTo(x - 6, 163);
        ctx.stroke();
        ctx.fillStyle = active ? "#b9f5ff" : "#8497aa";
        ctx.font = "11px monospace";
        ctx.fillText(`CARGA 0${index + 1}`, x, 184);
      });

      if (!feedActive) {
        const pulse = 0.62 + 0.28 * (0.5 + 0.5 * Math.sin(time * 4));
        ctx.globalAlpha = pulse;
      }
      ctx.fillStyle = feedActive ? "#14323d" : "#421e2a";
      ctx.fillRect(24, 195, diagramCanvas.width - 48, 18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = feedActive ? "#8deaf5" : "#fda4af";
      ctx.textAlign = "center";
      ctx.font = "600 11px monospace";
      ctx.fillText(
        feedActive ? "FLUXO ACOMPANHA OS DISJUNTORES ATIVOS" : "SEM CARGAS LIGADAS — VERIFICAR DISJUNTORES",
        diagramCanvas.width / 2,
        208
      );
    }

    function setQuality(preset) {
      if (!Object.prototype.hasOwnProperty.call(redrawIntervals, preset)) {
        throw new RangeError(`Preset do diagrama desconhecido: ${preset}`);
      }
      redrawInterval = redrawIntervals[preset];
      lastDrawTime = -Infinity;
    }

    function update(cells, time) {
      const signature = cells.map((cell) => Number(Boolean(cell.energized))).join("");
      if (signature === lastSignature && time - lastDrawTime < redrawInterval) return;
      draw(cells, time);
      texture.needsUpdate = true;
      lastSignature = signature;
      lastDrawTime = time;
    }

    draw(cellsData.map(() => ({ energized: false })), 0);
    texture.needsUpdate = true;
    return { setQuality, update };
  }

  const synopticDiagram = createSynopticDiagram();
  synopticDiagram.setQuality(qualitySelect ? qualitySelect.value : "medium");

  // Barramento principal superior
  const busMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.72,
    roughness: 0.28
  });
  const busGeo = new THREE.BoxGeometry(MAX_X + 10, 0.16, 0.16);
  const mainBus = new THREE.Mesh(busGeo, busShader.material);
  mainBus.position.set(MAX_X * 0.5, 2.35, -0.35);
  scene.add(mainBus);

  function createPowerTransformer() {
    const transformer = new THREE.Group();
    const centerX = MAX_X * 0.5;
    transformer.position.set(centerX, 0, -4.5);

    const tankMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.72,
      emissive: 0x10243a,
      emissiveIntensity: 0
    });
    const radiatorMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.55,
      metalness: 0.62
    });
    const ceramicMaterial = new THREE.MeshStandardMaterial({
      color: 0xd6c6a5,
      roughness: 0.3,
      metalness: 0.05,
      emissive: 0x2d2618,
      emissiveIntensity: 0
    });
    const copperMaterial = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.28,
      metalness: 0.82,
      emissive: 0x241006,
      emissiveIntensity: 0
    });

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.28, 2.1),
      new THREE.MeshStandardMaterial({ color: 0x17202b, roughness: 0.8, metalness: 0.35 })
    );
    base.position.y = -1.32;
    base.castShadow = true;
    transformer.add(base);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(3.35, 2.15, 1.55), tankMaterial);
    tank.position.y = -0.12;
    tank.castShadow = true;
    transformer.add(tank);
    blueprint.registerMesh(tank, 20);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.68), radiatorMaterial);
    lid.position.y = 1.0;
    lid.castShadow = true;
    transformer.add(lid);
    blueprint.registerMesh(lid, 25);

    const radiatorGeometry = new THREE.BoxGeometry(0.1, 1.75, 0.06);
    const radiators = new THREE.InstancedMesh(radiatorGeometry, radiatorMaterial, 14);
    const radiatorTransform = new THREE.Object3D();
    let radiatorIndex = 0;
    [-1.95, 1.95].forEach((side) => {
      for (let finIndex = 0; finIndex < 7; finIndex++) {
        radiatorTransform.position.set(side, -0.08, -0.66 + finIndex * 0.22);
        radiatorTransform.updateMatrix();
        radiators.setMatrixAt(radiatorIndex++, radiatorTransform.matrix);
      }
    });
    radiators.instanceMatrix.needsUpdate = true;
    radiators.castShadow = true;
    transformer.add(radiators);
    blueprint.registerMesh(radiators, 24, false);

    const fanGroups = [];
    [-1.98, 1.98].forEach((x) => {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(x, -0.1, 0.2);
      for (let bladeIndex = 0; bladeIndex < 5; bladeIndex++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.58, 0.08),
          copperMaterial
        );
        blade.rotation.z = (Math.PI * 2 * bladeIndex) / 5;
        fanGroup.add(blade);
      }
      transformer.add(fanGroup);
      fanGroups.push(fanGroup);
    });

    [
      { x: -1.05, height: 0.72, color: 0xd6c6a5 },
      { x: 0, height: 0.92, color: 0xd6c6a5 },
      { x: 1.05, height: 0.72, color: 0xd6c6a5 }
    ].forEach((bushing) => {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.13, bushing.height, 12),
        ceramicMaterial
      );
      stem.position.set(bushing.x, 1.42, 0);
      transformer.add(stem);

      const terminal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12),
        copperMaterial
      );
      terminal.position.set(bushing.x, 1.83, 0);
      transformer.add(terminal);
    });

    const signCanvas = document.createElement("canvas");
    signCanvas.width = 512;
    signCanvas.height = 96;
    const signContext = signCanvas.getContext("2d");
    signContext.fillStyle = "#facc15";
    signContext.fillRect(0, 0, 512, 96);
    signContext.fillStyle = "#111827";
    signContext.font = "bold 34px monospace";
    signContext.fillText("TR-01  |  400 / 230 V", 22, 61);
    const signTexture = new THREE.CanvasTexture(signCanvas);
    signTexture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 0.5),
      new THREE.MeshBasicMaterial({ map: signTexture })
    );
    sign.position.set(0, -0.2, 0.81);
    transformer.add(sign);

    const statusLightMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x22c55e,
      emissiveIntensity: 0
    });
    const statusLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 12, 12),
      statusLightMaterial
    );
    statusLight.position.set(1.38, 0.72, 0.82);
    transformer.add(statusLight);

    const transformerLight = new THREE.PointLight(0x38bdf8, 0, 7);
    transformerLight.position.set(0, 0.2, 1.5);
    transformer.add(transformerLight);
    scene.add(transformer);

    return {
      group: transformer,
      tankMaterial,
      ceramicMaterial,
      copperMaterial,
      statusLightMaterial,
      transformerLight,
      fanGroups
    };
  }

  const powerTransformer = createPowerTransformer();

  function wrapText(ctx, text, maxWidth, maxLines = 2) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";

    for (let i = 0; i < words.length; i++) {
      const candidate = current ? `${current} ${words[i]}` : words[i];
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    if (lines.length === maxLines && ctx.measureText(lines[maxLines - 1]).width > maxWidth) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last}…`;
    }
    return lines;
  }

  function createHmiDisplay(cell, energized, initialScale = 1, cellIndex = 0) {
    const canvas = document.createElement("canvas");
    let ctx;
    let scale = initialScale;
    let lastTime = 0;
    let lastEnergized = Boolean(energized);
    const w = 640;
    const h = 320;
    const pad = 28;
    const maxW = w - pad * 2;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    function resize(nextScale) {
      if (!Number.isFinite(nextScale) || nextScale <= 0) {
        throw new RangeError("A escala da HMI tem de ser positiva.");
      }
      scale = nextScale;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Não foi possível criar o contexto da HMI.");
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function drawTelemetryChart(time, isEnergized) {
      const left = 370;
      const top = 246;
      const chartWidth = 238;
      const chartHeight = 58;
      const plotLeft = left + 38;
      const plotTop = top + 13;
      const plotWidth = chartWidth - 46;
      const plotHeight = chartHeight - 20;
      const load = isEnergized ? 0.58 + 0.14 * Math.sin(time * 1.7 + cell.code.length) : 0;

      ctx.fillStyle = "rgba(2, 10, 17, 0.88)";
      ctx.fillRect(left, top, chartWidth, chartHeight);
      ctx.strokeStyle = "#29465b";
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, chartWidth, chartHeight);
      ctx.fillStyle = isEnergized ? "#7dd3fc" : "#8497aa";
      ctx.font = "13px monospace";
      ctx.fillText(`P ${Math.max(0, load).toFixed(1)} kW`, left + 8, top + 17);

      ctx.strokeStyle = "#23384a";
      ctx.beginPath();
      ctx.moveTo(plotLeft, plotTop + plotHeight * 0.5);
      ctx.lineTo(plotLeft + plotWidth, plotTop + plotHeight * 0.5);
      ctx.stroke();

      ctx.beginPath();
      for (let point = 0; point <= 40; point++) {
        const x = plotLeft + (point / 40) * plotWidth;
        const phase = (point / 40) * Math.PI * 4 - time * 2.2;
        const wave = 0.5 + 0.5 * Math.sin(phase + cellIndex * 0.7);
        const y = plotTop + plotHeight - load * plotHeight * (0.62 + wave * 0.38);
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isEnergized ? "#38bdf8" : "#526579";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    function draw(time, isEnergized) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = isEnergized ? "#081824" : "#0b1119";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = isEnergized ? "#38bdf8" : "#273749";
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      // Cabeçalho e título mantêm o contraste para leitura próxima.
      ctx.fillStyle = isEnergized ? "#38bdf8" : "#64748b";
      ctx.font = "bold 18px monospace";
      ctx.fillText(cell.code, pad, 44);

      ctx.fillStyle = "#f8fafc";
      let titleSize = 28;
      ctx.font = `bold ${titleSize}px monospace`;
      while (titleSize > 20 && ctx.measureText(cell.title).width > maxW * 1.45) {
        titleSize -= 2;
        ctx.font = `bold ${titleSize}px monospace`;
      }
      const titleLines = wrapText(ctx, cell.title, maxW, 2);
      let yCursor = 82;
      titleLines.forEach((line) => {
        ctx.fillText(line, pad, yCursor);
        yCursor += titleSize + 6;
      });

      yCursor = Math.max(yCursor + 8, 152);
      ctx.fillStyle = isEnergized ? "#22c55e" : "#94a3b8";
      ctx.font = "bold 19px monospace";
      ctx.fillText(isEnergized ? "ESTADO: LIGADO [I]" : "ESTADO: EM ESPERA [O]", pad, yCursor);

      const stackText = cell.stack.join(" · ");
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "16px monospace";
      const stackLines = wrapText(ctx, stackText, maxW, 2);
      let sy = yCursor + 34;
      stackLines.forEach((line) => {
        ctx.fillText(line, pad, sy);
        sy += 22;
      });

      drawTelemetryChart(time, isEnergized);

      // Linhas e ruído subtis dão textura ao ecrã sem cobrir o texto.
      ctx.save();
      ctx.globalAlpha = 0.035;
      ctx.fillStyle = "#7dd3fc";
      for (let x = 8; x < w; x += 12) ctx.fillRect(x, 0, 1, h);
      for (let y = 8; y < h; y += 12) ctx.fillRect(0, y, w, 1);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = "#02060a";
      for (let y = 4; y < h; y += 6) ctx.fillRect(0, y, w, 1);
      ctx.restore();

      const noiseFrame = Math.floor(time * 18);
      ctx.save();
      for (let i = 0; i < 44; i++) {
        const seed = Math.sin((i + 1) * 127.1 + noiseFrame * 311.7) * 43758.5453;
        const x = (seed - Math.floor(seed)) * w;
        const ySeed = Math.sin((i + 1) * 269.5 + noiseFrame * 183.3) * 24634.6345;
        const y = (ySeed - Math.floor(ySeed)) * h;
        ctx.globalAlpha = 0.035;
        ctx.fillStyle = i % 2 ? "#7dd3fc" : "#ffffff";
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.012 + 0.008 * (0.5 + 0.5 * Math.sin(time * 23));
      ctx.fillStyle = "#b9f5ff";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    function update(time, isEnergized) {
      lastTime = time;
      lastEnergized = Boolean(isEnergized);
      draw(lastTime, lastEnergized);
      texture.needsUpdate = true;
    }

    function setScale(nextScale) {
      if (nextScale === scale) return;
      resize(nextScale);
      update(lastTime, lastEnergized);
    }

    resize(initialScale);
    update(0, energized);
    return { texture, update, setScale };
  }

  let hmiTextureScale = 1.0;
  let hmiUpdateInterval = 0.125;
  let hmiLastUpdate = -Infinity;
  let hmiTime = 0;
  let activeQuality = qualitySelect ? qualitySelect.value : "medium";
  const cellObjects = [];
  const breakerHitboxes = [];
  const componentHitboxes = [];
  const contactShadowGeometry = new THREE.CircleGeometry(1, 32);
  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x02060a,
    transparent: true,
    opacity: 0.3,
    depthWrite: false
  });
  const doorGlassMaterial = new THREE.MeshStandardMaterial({
    color: 0x6da4c4,
    roughness: 0.25,
    metalness: 0.55,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const doorFrameMaterial = new THREE.MeshStandardMaterial({
    color: 0x40576b,
    roughness: 0.42,
    metalness: 0.72
  });
  const doorHandleMaterial = new THREE.MeshStandardMaterial({
    color: 0x9aa9b8,
    roughness: 0.28,
    metalness: 0.85
  });

  function addCabinetHardware(group, cell, profile) {
    const railMaterial = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.4,
      metalness: 0.75
    });
    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.7,
      metalness: 0.35
    });
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: cell.accentColor,
      roughness: 0.32,
      metalness: 0.45
    });

    // Os elementos repetidos partilham geometria e uma chamada de desenho por conjunto.
    const makeInstances = (geometry, material, transforms) => {
      const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
      const transform = new THREE.Object3D();
      transforms.forEach((setTransform, index) => {
        setTransform(transform);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      group.add(mesh);
      blueprint.registerMesh(mesh, 30, false);
      return mesh;
    };

    makeInstances(
      new THREE.BoxGeometry(3.82, 0.07, 0.12),
      railMaterial,
      [-1.34, -0.72].map((y) => (transform) => transform.position.set(0.1, y, 0.33))
    );
    makeInstances(
      new THREE.BoxGeometry(0.18, 2.45, 0.12),
      darkMaterial,
      [-1.98, 1.98].map((x) => (transform) => transform.position.set(x, -0.05, 0.32))
    );
    makeInstances(
      new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10),
      railMaterial,
      [-1.38, 1.38].flatMap((x) =>
        [-1.42, 1.42].map((y) => (transform) => {
          transform.position.set(x, y, 0.36);
          transform.rotation.x = Math.PI / 2;
        })
      )
    );

    const profileSettings = {
      embedded: { modules: 5, moduleWidth: 0.42, y: -1.03, label: "I/O" },
      data: { modules: 4, moduleWidth: 0.52, y: -1.03, label: "PLC" },
      energy: { modules: 3, moduleWidth: 0.7, y: -1.03, label: "K1" },
      distribution: { modules: 6, moduleWidth: 0.32, y: -1.03, label: "F" },
    };
    const settings = profileSettings[profile] || profileSettings.embedded;
    const moduleGap = 0.08;
    const bankWidth = settings.modules * settings.moduleWidth + (settings.modules - 1) * moduleGap;
    const bankStart = 0.92 - bankWidth / 2;

    for (let moduleIndex = 0; moduleIndex < settings.modules; moduleIndex++) {
      const moduleX = bankStart + moduleIndex * (settings.moduleWidth + moduleGap);
      const module = new THREE.Mesh(
        new THREE.BoxGeometry(settings.moduleWidth, 0.42, 0.2),
        moduleIndex === 0 ? accentMaterial : darkMaterial
      );
      module.position.set(moduleX + settings.moduleWidth / 2, settings.y, 0.4);
      module.userData.componentName = `${settings.label}${moduleIndex + 1}`;
      group.add(module);
      componentHitboxes.push(module);
      blueprint.registerMesh(module, 24);

      const indicator = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshStandardMaterial({
          color: moduleIndex === 0 ? cell.accentColor : 0x475569,
          emissive: moduleIndex === 0 ? cell.accentColor : 0x000000,
          emissiveIntensity: moduleIndex === 0 ? 0.7 : 0
        })
      );
      indicator.position.set(moduleX + settings.moduleWidth / 2, settings.y + 0.1, 0.52);
      group.add(indicator);
    }

    // Bornes inferiores com separadores e uma etiqueta de circuito.
    const terminalMaterial = new THREE.MeshStandardMaterial({
      color: profile === "energy" ? 0xf59e0b : 0xcbd5e1,
      roughness: 0.55,
      metalness: 0.15
    });
    makeInstances(
      new THREE.BoxGeometry(0.22, 0.2, 0.16),
      terminalMaterial,
      Array.from({ length: 7 }, (_, index) => (transform) =>
        transform.position.set(-1.28 + index * 0.25, -1.53, 0.36)
      )
    );

    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 256;
    labelCanvas.height = 64;
    const labelContext = labelCanvas.getContext("2d");
    labelContext.fillStyle = "#dbeafe";
    labelContext.fillRect(0, 0, 256, 64);
    labelContext.fillStyle = "#0f172a";
    labelContext.font = "bold 25px monospace";
    labelContext.fillText(settings.label, 14, 40);
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.18),
      new THREE.MeshBasicMaterial({ map: labelTexture })
    );
    label.position.set(1.38, -1.48, 0.47);
    group.add(label);

    // Cablagem curta entre a zona de comando e os bornes.
    const cableColors = [0xdc2626, 0x2563eb, 0xfacc15];
    cableColors.forEach((color, cableIndex) => {
      const points = [
        new THREE.Vector3(-0.75 + cableIndex * 0.38, -1.27, 0.45),
        new THREE.Vector3(-0.75 + cableIndex * 0.38, -1.42, 0.48),
        new THREE.Vector3(-1.1 + cableIndex * 0.25, -1.52, 0.48)
      ];
      const curve = new THREE.CatmullRomCurve3(points);
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 8, 0.025, 5, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1 })
      );
      group.add(cable);
    });
  }

  function buildCell(cell, index) {
    const x = index * CELL_SPACING;
    const group = new THREE.Group();
    group.position.set(x, 0, 0);

    // Bastidor metálico + moldura superior/inferior
    const cabinetMat = new THREE.MeshStandardMaterial({
      color: {
        embedded: 0x1e2b3d,
        data: 0x243447,
        energy: 0x3a3030,
        distribution: 0x293449,
      }[cell.visualProfile] || 0x1e2b3d,
      roughness: 0.5,
      metalness: 0.5
    });
    const cabinetWidth = cell.visualProfile === "energy" ? 4.7 : cell.visualProfile === "distribution" ? 4.35 : 4.5;
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(cabinetWidth, 3.35, 0.5), cabinetMat);
    cabinet.castShadow = true;
    group.add(cabinet);
    blueprint.registerMesh(cabinet, 20);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.7
    });
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(cabinetWidth + 0.06, 0.14, 0.56), trimMat);
    topTrim.position.set(0, 1.62, 0.01);
    topTrim.castShadow = true;
    group.add(topTrim);
    blueprint.registerMesh(topTrim, 25);

    const contactShadow = new THREE.Mesh(contactShadowGeometry, contactShadowMaterial);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, -1.635, 0.05);
    contactShadow.scale.set(cabinetWidth * 0.57, 0.86, 1);
    group.add(contactShadow);

    addCabinetHardware(group, cell, cell.visualProfile);

    // Isolador cerâmico + riser até ao barramento
    const insulator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.1 })
    );
    insulator.position.set(0, 1.82, -0.35);
    group.add(insulator);

    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.1), busMat);
    riser.position.set(0, 2.05, -0.35);
    group.add(riser);
    blueprint.registerMesh(riser, 25);

    const powerDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 10),
      new THREE.MeshBasicMaterial({ color: cell.accentColor || 0x38bdf8 })
    );
    powerDot.position.set(0, 1.82, -0.18);
    powerDot.visible = false;
    group.add(powerDot);

    // Ecrã HMI frontal
    const hmiDisplay = createHmiDisplay(cell, false, hmiTextureScale, index);
    const hmiMat = new THREE.MeshBasicMaterial({ map: hmiDisplay.texture });
    const hmiScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 1.88), hmiMat);
    hmiScreen.position.set(0, 0.38, 0.27);
    group.add(hmiScreen);

    // Base do disjuntor e manípulo
    const breakerBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.66, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 })
    );
    breakerBase.position.set(-1.4, -1.02, 0.32);
    group.add(breakerBase);
    blueprint.registerMesh(breakerBase, 25);

    const leverPivot = new THREE.Group();
    leverPivot.position.set(-1.4, -1.02, 0.43);

    const leverMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.32,
      metalness: 0.2
    });
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.44), leverMat);
    lever.position.set(0, 0, 0.18);
    leverPivot.add(lever);
    group.add(leverPivot);

    // LED indicador
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.9
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), ledMat);
    led.position.set(1.62, -1.02, 0.32);
    group.add(led);

    // Luz local da célula (ativa quando energizada)
    const cellLight = new THREE.PointLight(cell.accentColor || 0x38bdf8, 0, 5.5);
    cellLight.position.set(0, 0.5, 1.5);
    group.add(cellLight);

    // Hitbox do disjuntor
    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 1.0, 0.75),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.set(-1.4, -1.02, 0.45);
    hitbox.userData.cellIndex = index;
    group.add(hitbox);
    breakerHitboxes.push(hitbox);

    // Duas folhas translúcidas rodam para a frente e deixam ver os componentes.
    const doorWidth = cabinetWidth * 0.5 - 0.045;
    const doorHeight = 3.18;
    const doors = [];
    const createDoor = (hingeX, leafDirection) => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, 0.64);
      const leaf = new THREE.Group();
      leaf.position.x = leafDirection * doorWidth * 0.5;
      pivot.add(leaf);

      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(doorWidth - 0.12, doorHeight - 0.14, 0.035),
        doorGlassMaterial
      );
      pane.position.z = 0.015;
      leaf.add(pane);
      blueprint.registerMesh(pane, 24);

      const addFrameBar = (width, height, x, y) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.075), doorFrameMaterial);
        bar.position.set(x, y, 0.045);
        leaf.add(bar);
      };
      addFrameBar(doorWidth, 0.07, 0, doorHeight * 0.5);
      addFrameBar(doorWidth, 0.07, 0, -doorHeight * 0.5);
      addFrameBar(0.07, doorHeight, -doorWidth * 0.5, 0);
      addFrameBar(0.07, doorHeight, doorWidth * 0.5, 0);

      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.52, 0.09),
        doorHandleMaterial
      );
      handle.position.set(leafDirection * (doorWidth * 0.5 - 0.12), -0.02, 0.11);
      leaf.add(handle);

      const hingeGeometry = new THREE.CylinderGeometry(0.047, 0.047, 0.24, 10);
      [-1.12, 0, 1.12].forEach((y) => {
        const hinge = new THREE.Mesh(hingeGeometry, doorHandleMaterial);
        hinge.position.set(0, y, 0.025);
        pivot.add(hinge);
      });

      group.add(pivot);
      doors.push(pivot);
    };
    createDoor(-cabinetWidth * 0.5, 1);
    createDoor(cabinetWidth * 0.5, -1);

    scene.add(group);

    return {
      data: cell,
      index,
      x,
      energized: false,
      leverPivot,
      leverMat,
      ledMat,
      cellLight,
      powerDot,
      group,
      doors,
      contactShadow,
      hmiMat,
      hmiDisplay
    };
  }

  cellsData.forEach((cell, idx) => {
    cellObjects.push(buildCell(cell, idx));

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cell-btn";
    btn.dataset.index = String(idx);
    btn.textContent = `0${idx + 1}`;
    btn.title = cell.title;
    btn.addEventListener("click", async () => {
      await audioEngine.unlock();
      focusCell(idx, true);
    });
    navContainer.appendChild(btn);
  });

  // O primeiro percurso liga o terminal do transformador ao barramento; os restantes são os risers.
  const currentRoutes = [
    {
      curve: new THREE.CubicBezierCurve3(
        new THREE.Vector3(MAX_X * 0.5, 1.83, -4.5),
        new THREE.Vector3(MAX_X * 0.5, 2.4, -4.1),
        new THREE.Vector3(MAX_X * 0.5, 2.35, -1.35),
        new THREE.Vector3(MAX_X * 0.5, 2.35, -0.35)
      )
    }
  ];
  const breakerOrigins = [];
  cellObjects.forEach((obj) => {
    currentRoutes.push({
      curve: new THREE.CubicBezierCurve3(
        new THREE.Vector3(obj.x, 2.35, -0.28),
        new THREE.Vector3(obj.x, 2.2, -0.28),
        new THREE.Vector3(obj.x, 1.98, -0.28),
        new THREE.Vector3(obj.x, 1.82, -0.28)
      )
    });
    breakerOrigins.push(new THREE.Vector3(obj.x - 1.4, -1.02, 0.72));
  });
  const currentSystem = window.PortfolioCurrent.createCurrentSystem(
    scene,
    currentRoutes,
    breakerOrigins
  );
  currentSystem.setQuality(qualitySelect ? qualitySelect.value : "medium");

  let targetX = MAX_X * 0.5;
  let targetZ = 9.5;
  let targetY = 1.6;
  let selectedIndex = null;
  let hoveredCellIndex = null;
  let hoveredComponent = null;
  let tourTimer = null;
  let cameraTransition = null;
  const pointerNdc = new THREE.Vector2();
  const pointerScreen = { x: 0, y: 0 };
  const pointerStart = { x: 0, targetX: 0 };
  const raycaster = new THREE.Raycaster();
  const audioForward = new THREE.Vector3();
  const lastLookTarget = new THREE.Vector3(camera.position.x, 0.25, 0);
  camera.lookAt(lastLookTarget);

  function isReducedMotion() {
    return motionQuery.matches;
  }

  function startCameraTransition(destination, lookDestination) {
    // A curva Catmull-Rom passa por pontos intermédios para evitar cortes na câmara.
    const reduced = isReducedMotion();
    const start = camera.position.clone();
    const delta = destination.clone().sub(start);
    const first = start.clone().addScaledVector(delta, 0.32);
    const second = start.clone().addScaledVector(delta, 0.68);
    if (!reduced) {
      first.y += 0.55;
      first.z += 0.35;
      second.y += 0.22;
      second.z += 0.18;
    }

    const lookStart = lastLookTarget.clone();
    const lookDelta = lookDestination.clone().sub(lookStart);
    const lookFirst = lookStart.clone().addScaledVector(lookDelta, 0.35);
    const lookSecond = lookStart.clone().addScaledVector(lookDelta, 0.7);
    if (!reduced) {
      lookFirst.y += 0.12;
      lookSecond.y += 0.06;
    }

    cameraTransition = {
      elapsed: 0,
      duration: reduced ? 0.45 : 1.65,
      positionCurve: new THREE.CatmullRomCurve3([start, first, second, destination]),
      lookCurve: new THREE.CatmullRomCurve3([lookStart, lookFirst, lookSecond, lookDestination])
    };
  }

  function refreshHmi(obj) {
    obj.hmiDisplay.update(hmiTime, obj.energized);
  }

  function refreshHudState() {
    const navButtons = navContainer.querySelectorAll(".cell-btn");
    navButtons.forEach((btn, idx) => {
      const obj = cellObjects[idx];
      btn.classList.toggle("active", selectedIndex === idx);
      btn.classList.toggle("energized", Boolean(obj && obj.energized));
    });

    const energizedCount = cellObjects.filter((c) => c.energized).length;
    statusEl.textContent = `Estado: ${energizedCount}/${cellObjects.length} células ligadas`;
  }

  async function setCellEnergized(index, state, playSound = true) {
    const obj = cellObjects[index];
    if (!obj) return;
    const changed = obj.energized !== state;
    obj.energized = state;
    audioEngine.setCellState(index, state);

    obj.leverMat.color.setHex(state ? 0x22c55e : 0xef4444);
    obj.ledMat.color.setHex(state ? 0x22c55e : 0xef4444);
    obj.ledMat.emissive.setHex(state ? 0x16a34a : 0x7f1d1d);
    obj.cellLight.intensity = state ? 1.1 : 0;
    obj.powerDot.visible = state;
    window.localStorage.setItem(
      "rf-portfolio-energy",
      JSON.stringify(cellObjects.map((cellObject) => cellObject.energized))
    );

    if (playSound) {
      audioEngine.playBreakerClick(index, state);
    }
    if (changed && (!state || playSound)) {
      currentSystem.triggerArc(index);
    }
    if (changed && playSound) {
      audioEngine.playArcNoise(index);
    }

    refreshHmi(obj);

    if (selectedIndex === index) {
      toggleBreakerBtn.textContent = state ? "Desligar [O]" : "Ligar [I]";
    }
    refreshHudState();
  }

  function openPanel(index) {
    const obj = cellObjects[index];
    if (!obj) return;
    const d = obj.data;

    panelCode.textContent = d.code;
    panelTitle.textContent = d.title;
    panelMeta.textContent = `Período: ${d.period}`;
    panelCircuit.textContent = d.circuit || "Circuito de demonstração";
    panelSummary.textContent = d.summary;
    panelRole.textContent = d.role;
    panelLink.href = d.url;

    panelStack.innerHTML = "";
    d.stack.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      panelStack.appendChild(li);
    });

    toggleBreakerBtn.textContent = obj.energized ? "Desligar [O]" : "Ligar [I]";
    panel.classList.remove("hidden");
  }

  function closePanel() {
    selectedIndex = null;
    panel.classList.add("hidden");
    targetZ = 9.5;
    targetY = 1.6;
    startCameraTransition(
      new THREE.Vector3(targetX, targetY, targetZ),
      new THREE.Vector3(targetX, 0.25, 0)
    );
    refreshHudState();
  }

  async function focusCell(index, energizeIfOff) {
    const obj = cellObjects[index];
    if (!obj) return;
    selectedIndex = index;
    targetX = obj.x;
    targetZ = 6.2;
    targetY = 1.15;
    startCameraTransition(
      new THREE.Vector3(targetX, targetY, targetZ),
      new THREE.Vector3(targetX, 0.25, 0)
    );

    if (energizeIfOff && !obj.energized) {
      await setCellEnergized(index, true, true);
    }
    openPanel(index);
    refreshHudState();
  }

  async function switchAllOff() {
    stopTour();
    await Promise.all(cellObjects.map((obj) => setCellEnergized(obj.index, false, false)));
    refreshHudState();
  }

  function stopTour() {
    if (tourTimer) window.clearInterval(tourTimer);
    tourTimer = null;
    if (tourBtn) tourBtn.classList.remove("active");
  }

  function startTour() {
    if (tourTimer) {
      stopTour();
      return;
    }

    let tourIndex = 0;
    if (tourBtn) tourBtn.classList.add("active");
    const visit = async () => {
      if (tourIndex >= cellObjects.length) {
        stopTour();
        closePanel();
        return;
      }
      const index = tourIndex % cellObjects.length;
      await focusCell(index, true);
      tourIndex += 1;
    };
    visit();
    tourTimer = window.setInterval(visit, 13500);
  }

  // O raycast converte a posição do ecrã num ponto do quadro; a tecla B chama o centro.
  function getBlueprintOriginAtScreen(clientX, clientY) {
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(blueprint.getPickTargets(), false);
    if (hits.length > 0) return hits[0].point;

    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
    return raycaster.ray.intersectPlane(floorPlane, new THREE.Vector3()) ||
      new THREE.Vector3(camera.position.x, 0.25, 0);
  }

  function toggleBlueprintMode(origin) {
    const active = blueprint.toggle(
      origin || getBlueprintOriginAtScreen(window.innerWidth / 2, window.innerHeight / 2)
    );
    if (blueprintBtn) {
      blueprintBtn.classList.toggle("active", active);
    }
  }

  function enterPortfolio() {
    if (!introOverlay) return;
    introOverlay.classList.add("is-hidden");
    window.setTimeout(() => introOverlay.remove(), 500);
  }

  if (enterBtn) enterBtn.addEventListener("click", enterPortfolio);
  if (tourBtn) tourBtn.addEventListener("click", startTour);
  if (allOffBtn) allOffBtn.addEventListener("click", switchAllOff);

  if (blueprintBtn) {
    blueprintBtn.addEventListener("click", (event) => {
      toggleBlueprintMode(getBlueprintOriginAtScreen(event.clientX, event.clientY));
    });
  }

  if (audioBtn) {
    audioBtn.addEventListener("click", async () => {
      const state = await audioEngine.toggleMaster();
      audioBtn.classList.toggle("active", state === true);
      audioBtn.textContent = state === null
        ? "Áudio: N/D"
        : state
          ? "Áudio: ON"
          : "Áudio: OFF";
    });
  }

  function applyQualityPreset(preset) {
    activeQuality = preset;
    if (preset === "low") {
      renderer.setPixelRatio(1.0);
      gridHelper.visible = false;
      hmiTextureScale = 0.75;
      hmiUpdateInterval = 0.2;
      renderer.shadowMap.enabled = false;
      floorMat.userData.reflectionStrength = 0.3;
    } else if (preset === "high") {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
      gridHelper.visible = true;
      hmiTextureScale = 1.25;
      hmiUpdateInterval = 1 / 12;
      renderer.shadowMap.enabled = true;
      floorMat.userData.reflectionStrength = 1.0;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      gridHelper.visible = true;
      hmiTextureScale = 1.0;
      hmiUpdateInterval = 0.125;
      renderer.shadowMap.enabled = true;
      floorMat.userData.reflectionStrength = 0.7;
    }
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    dirLight.castShadow = renderer.shadowMap.enabled;
    dirLight.shadow.needsUpdate = true;
    if (floorMat.userData.floorShader) {
      floorMat.userData.floorShader.uniforms.uReflectionStrength.value =
        floorMat.userData.reflectionStrength;
    }
    cellObjects.forEach((obj) => {
      obj.contactShadow.visible = preset === "low";
    });
    lampFixtures.forEach((lamp, index) => {
      const enabled = preset === "high" || (preset === "medium" && index % 2 === 0);
      lamp.cone.visible = enabled;
      lamp.light.intensity = enabled ? (preset === "high" ? 0.55 : 0.28) : 0;
    });
    dust.visible = preset !== "low";
    dustMaterial.uniforms.uMotionScale.value = isReducedMotion() ? 0.25 : 1.0;
    const presetDustCount = preset === "high" ? dustCount : preset === "medium" ? 64 : 0;
    dustGeometry.setDrawRange(
      0,
      isReducedMotion() ? Math.floor(presetDustCount / 2) : presetDustCount
    );
    hmiLastUpdate = -Infinity;
    renderer.setSize(window.innerWidth, window.innerHeight);
    bloomPipeline.setQuality(preset);
    currentSystem.setQuality(preset);
    currentSystem.setReducedMotion(isReducedMotion());
    audioEngine.setQuality(preset);
    synopticDiagram.setQuality(preset);
    cellObjects.forEach((obj) => {
      obj.hmiDisplay.setScale(hmiTextureScale);
      refreshHmi(obj);
    });
  }

  applyQualityPreset(qualitySelect ? qualitySelect.value : "medium");

  if (qualitySelect) {
    qualitySelect.addEventListener("change", (e) => {
      applyQualityPreset(e.target.value);
    });
  }
  const updateMotionPreference = () => {
    cameraTransition = null;
    applyQualityPreset(activeQuality);
  };
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", updateMotionPreference);
  } else {
    motionQuery.addListener(updateMotionPreference);
  }


  window.addEventListener(
    "wheel",
    (e) => {
      if (panel && panel.contains(e.target)) return;
      e.preventDefault();
      cameraTransition = null;
      targetX = THREE.MathUtils.clamp(targetX + e.deltaY * 0.006, MIN_X, MAX_X);
      if (selectedIndex !== null) {
        const closest = cellObjects.reduce((best, item) =>
          Math.abs(item.x - targetX) < Math.abs(best.x - targetX) ? item : best
        );
        if (Math.abs(closest.x - targetX) > 1.8) {
          closePanel();
        }
      }
    },
    { passive: false }
  );

  const keysPressed = new Set();
  window.addEventListener("keydown", (e) => {
    keysPressed.add(e.key.toLowerCase());
    if (e.key === "Escape" && selectedIndex !== null) {
      closePanel();
    }
    if (["a", "d", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) {
      cameraTransition = null;
    }
    if (e.key.toLowerCase() === "b") {
      toggleBlueprintMode(
        getBlueprintOriginAtScreen(window.innerWidth / 2, window.innerHeight / 2)
      );
    }
    if (/^[1-5]$/.test(e.key)) {
      const index = Number(e.key) - 1;
      if (cellObjects[index]) focusCell(index, true);
    }
    if (e.key.toLowerCase() === "v") startTour();
    if (e.key.toLowerCase() === "o") switchAllOff();
  });
  window.addEventListener("keyup", (e) => {
    keysPressed.delete(e.key.toLowerCase());
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerScreen.x = (e.clientX - rect.left) / rect.width - 0.5;
    pointerScreen.y = (e.clientY - rect.top) / rect.height - 0.5;

    if (e.pointerType === "touch" && pointerStart.x !== 0) {
      const dragDelta = pointerStart.x - e.clientX;
      cameraTransition = null;
      targetX = THREE.MathUtils.clamp(pointerStart.targetX + dragDelta * 0.018, MIN_X, MAX_X);
    }

    raycaster.setFromCamera(pointerNdc, camera);
    const hoverHits = raycaster.intersectObjects(breakerHitboxes, false);
    const componentHits = raycaster.intersectObjects(componentHitboxes, false);
    hoveredCellIndex = hoverHits.length > 0 ? hoverHits[0].object.userData.cellIndex : null;
    hoveredComponent = componentHits.length > 0 ? componentHits[0].object : null;
    canvas.style.cursor = hoveredCellIndex !== null || hoveredComponent ? "pointer" : "default";
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    pointerStart.x = e.clientX;
    pointerStart.targetX = targetX;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerType !== "touch") return;
    pointerStart.x = 0;
    canvas.releasePointerCapture(e.pointerId);
  });

  canvas.addEventListener("click", async () => {
    await audioEngine.unlock();
    raycaster.setFromCamera(pointerNdc, camera);
    const componentHits = raycaster.intersectObjects(componentHitboxes, false);
    if (componentHits.length > 0) {
      const component = componentHits[0].object;
      const index = cellObjects.findIndex((obj) => obj.group === component.parent);
      if (index >= 0) {
        statusEl.textContent = `Inspeção: ${component.userData.componentName}`;
        await focusCell(index, false);
      }
      return;
    }
    const hits = raycaster.intersectObjects(breakerHitboxes, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.cellIndex;
      const obj = cellObjects[idx];
      await setCellEnergized(idx, !obj.energized, true);
      await focusCell(idx, false);
    }
  });

  closePanelBtn.addEventListener("click", closePanel);
  toggleBreakerBtn.addEventListener("click", async () => {
    if (selectedIndex === null) return;
    await audioEngine.unlock();
    const obj = cellObjects[selectedIndex];
    await setCellEnergized(selectedIndex, !obj.energized, true);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    bloomPipeline.setSize();
  });

  // Telemetria real
  let prevTime = performance.now();
  let frameCounter = 0;
  let fpsAccumTime = 0;
  let currentFps = 60;
  let smoothedFrameMs = 16.7;

  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = now - prevTime;
    prevTime = now;
    const dt = Math.min(rawDt / 1000, 0.05);
    let updateTelemetry = false;

    smoothedFrameMs = THREE.MathUtils.lerp(smoothedFrameMs, Math.min(rawDt, 100), 0.15);
    frameCounter++;
    fpsAccumTime += rawDt;
    if (fpsAccumTime >= 500) {
      currentFps = Math.round((frameCounter * 1000) / fpsAccumTime);
      frameCounter = 0;
      fpsAccumTime = 0;
      updateTelemetry = true;
    }

    const moveSpeed = 7.5 * dt;
    if (keysPressed.has("a") || keysPressed.has("arrowleft")) {
      cameraTransition = null;
      targetX = THREE.MathUtils.clamp(targetX - moveSpeed, MIN_X, MAX_X);
    }
    if (keysPressed.has("d") || keysPressed.has("arrowright")) {
      cameraTransition = null;
      targetX = THREE.MathUtils.clamp(targetX + moveSpeed, MIN_X, MAX_X);
    }

    if (cameraTransition) {
      cameraTransition.elapsed += dt;
      const progress = THREE.MathUtils.clamp(
        cameraTransition.elapsed / cameraTransition.duration,
        0,
        1
      );
      const eased = progress * progress * (3 - 2 * progress);
      camera.position.copy(cameraTransition.positionCurve.getPointAt(eased));
      lastLookTarget.copy(cameraTransition.lookCurve.getPointAt(eased));
      if (progress >= 1) cameraTransition = null;
    } else {
      const parallax = isReducedMotion() ? 0 : 1;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 1 - Math.exp(-8 * dt));
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 1 - Math.exp(-6 * dt));
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        targetY - pointerScreen.y * 0.35 * parallax,
        1 - Math.exp(-6 * dt)
      );
      lastLookTarget.set(camera.position.x, 0.25, 0);
    }

    const parallax = isReducedMotion() ? 0 : 1;
    camera.lookAt(
      lastLookTarget.x + pointerScreen.x * 0.45 * parallax,
      lastLookTarget.y,
      lastLookTarget.z
    );

    const elapsed = now * 0.001;
    cellObjects.forEach((obj) => {
      const desiredRotX = obj.energized ? -0.55 : 0.55;
      obj.leverPivot.rotation.x = THREE.MathUtils.lerp(
        obj.leverPivot.rotation.x,
        desiredRotX,
        1 - Math.exp(-14 * dt)
      );
      const doorAngle = selectedIndex === obj.index ? 1.35 : 0;
      obj.doors[0].rotation.y = THREE.MathUtils.lerp(
        obj.doors[0].rotation.y,
        -doorAngle,
        1 - Math.exp(-7 * dt)
      );
      obj.doors[1].rotation.y = THREE.MathUtils.lerp(
        obj.doors[1].rotation.y,
        doorAngle,
        1 - Math.exp(-7 * dt)
      );
      obj.powerDot.visible = obj.energized;
      if (obj.energized) {
        obj.powerDot.position.y = 1.82 + (0.5 + 0.5 * Math.sin(elapsed * 5 + obj.index)) * 0.48;
      }
    });

    if (elapsed - hmiLastUpdate >= hmiUpdateInterval) {
      hmiTime = elapsed;
      cellObjects.forEach((obj) => obj.hmiDisplay.update(elapsed, obj.energized));
      hmiLastUpdate = elapsed;
    }

    const energizedCount = cellObjects.filter((c) => c.energized).length;
    const transformerLoad = energizedCount / Math.max(1, cellObjects.length);
    dustMaterial.uniforms.uTime.value = elapsed;
    if (floorMat.userData.floorShader) {
      floorMat.userData.floorShader.uniforms.uReflectionPower.value = transformerLoad;
    }
    powerTransformer.transformerLight.intensity = THREE.MathUtils.lerp(
      powerTransformer.transformerLight.intensity,
      transformerLoad * 1.8,
      1 - Math.exp(-5 * dt)
    );
    powerTransformer.tankMaterial.emissiveIntensity = transformerLoad * 0.35;
    powerTransformer.copperMaterial.emissiveIntensity = transformerLoad * 0.55;
    powerTransformer.ceramicMaterial.emissiveIntensity = transformerLoad * 0.18;
    powerTransformer.statusLightMaterial.emissiveIntensity = transformerLoad > 0
      ? 0.7 + Math.sin(elapsed * 6) * 0.2
      : 0;
    powerTransformer.fanGroups.forEach((fanGroup) => {
      fanGroup.rotation.z += dt * (0.25 + transformerLoad * 5.5);
    });
    const hoverBoost = hoveredCellIndex !== null ? 0.45 : 0.0;

    camera.getWorldDirection(audioForward);
    audioEngine.updateListener(camera.position, audioForward);
    audioEngine.updateProximityHum(
      camera.position.distanceTo(powerTransformer.group.position),
      energizedCount
    );

    const targetBoost = Math.min(1.8, 0.15 + energizedCount * 0.22 + hoverBoost);
    const targetPower = energizedCount > 0 ? Math.min(1, 0.35 + energizedCount * 0.16) : 0;
    const currentOrigin = selectedIndex === null ? 0.5 : cellObjects[selectedIndex].x / Math.max(MAX_X, 1);

    const blueprintState = blueprint.update(dt);
    busShader.update(dt, elapsed, targetBoost, blueprintState, targetPower, currentOrigin);
    currentSystem.update(dt, elapsed, cellObjects, blueprintState);
    synopticDiagram.update(cellObjects, elapsed);

    const renderStats = bloomPipeline.render(scene, camera);
    if (updateTelemetry && telemetryEl) {
      const bloomCost = renderStats.bloomEnabled
        ? `${renderStats.bloomCostMs.toFixed(2)} ms CPU`
        : "OFF · 0.00 ms";
      telemetryEl.textContent =
        `${currentFps} FPS · ${smoothedFrameMs.toFixed(1)} ms · ${renderStats.drawCalls} draws · Bloom ${bloomCost}`;
    }
  }

  refreshHudState();
  const savedStates = JSON.parse(window.localStorage.getItem("rf-portfolio-energy") || "[]");
  savedStates.forEach((state, index) => {
    if (state) setCellEnergized(index, true, false);
  });
  requestAnimationFrame(animate);
})();