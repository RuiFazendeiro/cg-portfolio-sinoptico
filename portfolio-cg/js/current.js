(() => {
  const MAX_CELLS = 5;
  const MAX_ROUTES = MAX_CELLS + 1;
  const MAX_PARTICLES = 360;
  const SPARKS_PER_CELL = 32;
  const PARTICLE_PRESETS = Object.freeze({
    low: Object.freeze({ particles: 0, sparksPerCell: 0, cablePulse: 0.35 }),
    medium: Object.freeze({ particles: 180, sparksPerCell: 20, cablePulse: 0.75 }),
    high: Object.freeze({ particles: 360, sparksPerCell: SPARKS_PER_CELL, cablePulse: 1.0 })
  });

  // A coordenada UV percorre o cabo e desloca o pulso ao longo do tubo.
  const CABLE_VERTEX_SHADER = /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `;

  const CABLE_FRAGMENT_SHADER = /* glsl */ `
    uniform float uTime;
    uniform float uPower;
    uniform vec3 uBlueprintOrigin;
    uniform float uBlueprintRadius;
    uniform float uBlueprintActive;
    uniform float uEffectScale;
    uniform vec3 uBaseColor;
    uniform vec3 uPulseColor;
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      float phase = fract(vUv.x * 5.0 - uTime * 0.75);
      float pulse = pow(max(0.0, 1.0 - abs(phase - 0.5) * 2.0), 12.0);
      vec3 blueprintColor = vec3(0.12, 0.48, 0.78);
      // O cabo usa a distância ao centro da frente para mudar de aspeto gradualmente.
      float blueprintReveal = (1.0 - smoothstep(
        uBlueprintRadius - 0.2,
        uBlueprintRadius + 0.2,
        distance(vWorldPosition, uBlueprintOrigin)
      )) * uBlueprintActive;
      vec3 base = mix(uBaseColor, blueprintColor, blueprintReveal);
      vec3 pulseColor = mix(uPulseColor, vec3(0.55, 0.9, 1.0), blueprintReveal);
      vec3 color = base + pulseColor * pulse * uPower * uEffectScale * 1.6;
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  // Cada partícula percorre uma curva Bézier usando apenas atributos e tempo na GPU.
  const PARTICLE_VERTEX_SHADER = /* glsl */ `
    attribute float aPhase;
    attribute float aSpeed;
    attribute float aRoute;
    uniform float uTime;
    uniform float uRoutePower[6];
    uniform vec3 uP0[6];
    uniform vec3 uP1[6];
    uniform vec3 uP2[6];
    uniform vec3 uP3[6];
    uniform vec3 uBlueprintOrigin;
    uniform float uBlueprintRadius;
    uniform float uBlueprintActive;
    varying float vAlpha;
    varying float vBlueprintMix;

    vec3 routeP0(float route) {
      if (route < 0.5) return uP0[0];
      if (route < 1.5) return uP0[1];
      if (route < 2.5) return uP0[2];
      if (route < 3.5) return uP0[3];
      if (route < 4.5) return uP0[4];
      return uP0[5];
    }

    vec3 routeP1(float route) {
      if (route < 0.5) return uP1[0];
      if (route < 1.5) return uP1[1];
      if (route < 2.5) return uP1[2];
      if (route < 3.5) return uP1[3];
      if (route < 4.5) return uP1[4];
      return uP1[5];
    }

    vec3 routeP2(float route) {
      if (route < 0.5) return uP2[0];
      if (route < 1.5) return uP2[1];
      if (route < 2.5) return uP2[2];
      if (route < 3.5) return uP2[3];
      if (route < 4.5) return uP2[4];
      return uP2[5];
    }

    vec3 routeP3(float route) {
      if (route < 0.5) return uP3[0];
      if (route < 1.5) return uP3[1];
      if (route < 2.5) return uP3[2];
      if (route < 3.5) return uP3[3];
      if (route < 4.5) return uP3[4];
      return uP3[5];
    }

    float routePower(float route) {
      if (route < 0.5) return uRoutePower[0];
      if (route < 1.5) return uRoutePower[1];
      if (route < 2.5) return uRoutePower[2];
      if (route < 3.5) return uRoutePower[3];
      if (route < 4.5) return uRoutePower[4];
      return uRoutePower[5];
    }

    void main() {
      float power = routePower(aRoute);
      float t = fract(uTime * aSpeed + aPhase);
      float oneMinusT = 1.0 - t;
      vec3 p0 = routeP0(aRoute);
      vec3 p1 = routeP1(aRoute);
      vec3 p2 = routeP2(aRoute);
      vec3 p3 = routeP3(aRoute);
      vec3 position =
        oneMinusT * oneMinusT * oneMinusT * p0 +
        3.0 * oneMinusT * oneMinusT * t * p1 +
        3.0 * oneMinusT * t * t * p2 +
        t * t * t * p3;
      // Cada partícula avalia a sua posição calculada na GPU contra a mesma frente espacial.
      vBlueprintMix = (1.0 - smoothstep(
        uBlueprintRadius - 0.2,
        uBlueprintRadius + 0.2,
        distance(position, uBlueprintOrigin)
      )) * uBlueprintActive;
      vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * viewPosition;
      gl_PointSize = power > 0.01 ? 6.0 : 0.0;
      vAlpha = power * 0.9;
    }
  `;

  const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
    uniform vec3 uColor;
    varying float vAlpha;
    varying float vBlueprintMix;

    void main() {
      float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
      float falloff = 1.0 - smoothstep(0.08, 0.5, distanceFromCenter);
      if (falloff < 0.01 || vAlpha < 0.01) discard;
      vec3 color = mix(uColor, vec3(0.55, 0.9, 1.0), vBlueprintMix);
      gl_FragColor = vec4(color, falloff * vAlpha);
    }
  `;

  // A idade, a gravidade e o desvanecimento de cada faísca são calculados no vertex shader.
  const ARC_VERTEX_SHADER = /* glsl */ `
    attribute vec3 aOrigin;
    attribute vec3 aVelocity;
    attribute float aCell;
    attribute float aDelay;
    attribute float aSeed;
    uniform float uTime;
    uniform float uArcTimes[5];
    uniform float uSparkCount;
    uniform float uLifetime;
    uniform vec3 uGravity;
    varying float vAlpha;
    varying float vSeed;

    float arcStart(float cell) {
      if (cell < 0.5) return uArcTimes[0];
      if (cell < 1.5) return uArcTimes[1];
      if (cell < 2.5) return uArcTimes[2];
      if (cell < 3.5) return uArcTimes[3];
      return uArcTimes[4];
    }

    void main() {
      float startTime = arcStart(aCell);
      float age = uTime - startTime - aDelay;
      bool sparkIsActive = aSeed < uSparkCount && age >= 0.0 && age < uLifetime;
      float fade = sparkIsActive ? 1.0 - age / uLifetime : 0.0;
      vec3 position = aOrigin + aVelocity * max(age, 0.0);
      position += 0.5 * uGravity * max(age, 0.0) * max(age, 0.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = sparkIsActive ? (4.0 + aSeed / 32.0 * 5.0) * fade : 0.0;
      vAlpha = fade;
      vSeed = aSeed;
    }
  `;

  const ARC_FRAGMENT_SHADER = /* glsl */ `
    uniform vec3 uColor;
    varying float vAlpha;
    varying float vSeed;

    void main() {
      float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
      float falloff = 1.0 - smoothstep(0.08, 0.5, distanceFromCenter);
      if (falloff < 0.01 || vAlpha < 0.01) discard;
      vec3 color = mix(uColor, vec3(1.0), vSeed / 32.0 * 0.55);
      gl_FragColor = vec4(color, falloff * vAlpha);
    }
  `;

  function makeCableMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPower: { value: 0 },
        uBlueprintOrigin: { value: new THREE.Vector3() },
        uBlueprintRadius: { value: 0 },
        uBlueprintActive: { value: 0 },
        uEffectScale: { value: 0.75 },
        uBaseColor: { value: new THREE.Color(color) },
        uPulseColor: { value: new THREE.Color(0xffa52f) }
      },
      vertexShader: CABLE_VERTEX_SHADER,
      fragmentShader: CABLE_FRAGMENT_SHADER
    });
  }

  function createParticleGeometry(routes) {
    const geometry = new THREE.BufferGeometry();
    const phases = new Float32Array(MAX_PARTICLES);
    const speeds = new Float32Array(MAX_PARTICLES);
    const routeIndices = new Float32Array(MAX_PARTICLES);

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const routeIndex = i % routes.length;
      phases[i] = Math.random();
      speeds[i] = 0.18 + Math.random() * 0.16;
      routeIndices[i] = routeIndex;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute("aRoute", new THREE.BufferAttribute(routeIndices, 1));
    geometry.setDrawRange(0, 0);
    return geometry;
  }

  function createArcGeometry(breakerOrigins) {
    const count = breakerOrigins.length * SPARKS_PER_CELL;
    const geometry = new THREE.BufferGeometry();
    const origins = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const cells = new Float32Array(count);
    const delays = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let cellIndex = 0; cellIndex < breakerOrigins.length; cellIndex++) {
      const origin = breakerOrigins[cellIndex];
      for (let spark = 0; spark < SPARKS_PER_CELL; spark++) {
        const index = cellIndex * SPARKS_PER_CELL + spark;
        const offset = index * 3;
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.45 + Math.random() * 1.0;
        origins.set(origin.toArray(), offset);
        velocities[offset] = Math.cos(angle) * speed;
        velocities[offset + 1] = 0.45 + Math.random() * 1.5;
        velocities[offset + 2] = Math.sin(angle) * speed;
        cells[index] = cellIndex;
        delays[index] = Math.random() * 0.06;
        seeds[index] = spark;
      }
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("aOrigin", new THREE.BufferAttribute(origins, 3));
    geometry.setAttribute("aVelocity", new THREE.BufferAttribute(velocities, 3));
    geometry.setAttribute("aCell", new THREE.BufferAttribute(cells, 1));
    geometry.setAttribute("aDelay", new THREE.BufferAttribute(delays, 1));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return geometry;
  }

  function createCurrentSystem(scene, routes, breakerOrigins) {
    if (routes.length !== MAX_ROUTES || breakerOrigins.length !== MAX_CELLS) {
      throw new RangeError("O sistema de corrente espera cinco células e seis percursos.");
    }

    const cableMaterials = [];
    const cableMeshes = [];
    routes.forEach((route, index) => {
      const material = makeCableMaterial(index === 0 ? 0x33240e : 0x202c32);
      // O tubo segue a mesma curva Bézier usada depois pelas partículas.
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(route.curve, 48, index === 0 ? 0.045 : 0.035, 8, false),
        material
      );
      cableMaterials.push(material);
      cableMeshes.push(cable);
      scene.add(cable);
    });

    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRoutePower: { value: new Float32Array(MAX_ROUTES) },
        uP0: { value: routes.map((route) => route.curve.v0) },
        uP1: { value: routes.map((route) => route.curve.v1) },
        uP2: { value: routes.map((route) => route.curve.v2) },
        uP3: { value: routes.map((route) => route.curve.v3) },
        uBlueprintOrigin: { value: new THREE.Vector3() },
        uBlueprintRadius: { value: 0 },
        uBlueprintActive: { value: 0 },
        uColor: { value: new THREE.Color(0x55d7ff) }
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(createParticleGeometry(routes), particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);

    const arcTimes = new Float32Array(MAX_CELLS);
    arcTimes.fill(-1000);
    const arcMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uArcTimes: { value: arcTimes },
        uSparkCount: { value: 0 },
        uLifetime: { value: 0.42 },
        uGravity: { value: new THREE.Vector3(0, -2.8, 0) },
        uColor: { value: new THREE.Color(0xffba38) }
      },
      vertexShader: ARC_VERTEX_SHADER,
      fragmentShader: ARC_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sparks = new THREE.Points(createArcGeometry(breakerOrigins), arcMaterial);
    sparks.frustumCulled = false;
    scene.add(sparks);

    const routePowers = particleMaterial.uniforms.uRoutePower.value;
    let activePreset = PARTICLE_PRESETS.medium;
    let activePresetName = "medium";
    let reducedMotion = false;

    function setQuality(name) {
      if (!Object.prototype.hasOwnProperty.call(PARTICLE_PRESETS, name)) {
        throw new RangeError(`Preset de partículas desconhecido: ${name}`);
      }
      activePresetName = name;
      activePreset = PARTICLE_PRESETS[name];
      const particleCount = Math.floor(activePreset.particles * (reducedMotion ? 0.5 : 1));
      const sparkCount = reducedMotion ? 0 : activePreset.sparksPerCell;
      particles.geometry.setDrawRange(0, particleCount);
      particles.visible = particleCount > 0;
      cableMaterials.forEach((material) => {
        material.uniforms.uEffectScale.value = activePreset.cablePulse;
      });
      arcMaterial.uniforms.uSparkCount.value = sparkCount;
      sparks.visible = sparkCount > 0;
    }

    function setReducedMotion(enabled) {
      // Reduz partículas e remove as faíscas quando o visitante pede menos movimento.
      reducedMotion = Boolean(enabled);
      setQuality(activePresetName);
    }

    function triggerArc(cellIndex) {
      if (reducedMotion || !activePreset.sparksPerCell) return;
      if (!Number.isInteger(cellIndex) || cellIndex < 0 || cellIndex >= MAX_CELLS) {
        throw new RangeError(`Índice de célula inválido para arco: ${cellIndex}`);
      }
      arcTimes[cellIndex] = performance.now() * 0.001;
    }

    function update(dt, time, cells, blueprintState) {
      const hasCurrent = cells.some((cell) => cell.energized);
      particleMaterial.uniforms.uTime.value = time;
      particleMaterial.uniforms.uBlueprintOrigin.value.copy(blueprintState.origin);
      particleMaterial.uniforms.uBlueprintRadius.value = blueprintState.radius;
      particleMaterial.uniforms.uBlueprintActive.value = blueprintState.active ? 1 : 0;
      arcMaterial.uniforms.uTime.value = time;

      routes.forEach((route, index) => {
        const target = index === 0
          ? Number(hasCurrent)
          : Number(Boolean(cells[index - 1] && cells[index - 1].energized));
        const material = cableMaterials[index];
        const power = THREE.MathUtils.lerp(
          material.uniforms.uPower.value,
          target,
          1 - Math.exp(-7 * dt)
        );
        material.uniforms.uPower.value = power;
        material.uniforms.uTime.value = time;
        material.uniforms.uBlueprintOrigin.value.copy(blueprintState.origin);
        material.uniforms.uBlueprintRadius.value = blueprintState.radius;
        material.uniforms.uBlueprintActive.value = blueprintState.active ? 1 : 0;
        routePowers[index] = power;
      });
    }

    function dispose() {
      cableMaterials.forEach((material) => material.dispose());
      cableMeshes.forEach((cable) => {
        scene.remove(cable);
        cable.geometry.dispose();
      });
      particles.geometry.dispose();
      particleMaterial.dispose();
      sparks.geometry.dispose();
      arcMaterial.dispose();
      scene.remove(particles, sparks);
    }

    setQuality("medium");
    return { setQuality, setReducedMotion, triggerArc, update, dispose };
  }

  window.PortfolioCurrent = {
    createCurrentSystem,
    particleCounts: Object.freeze({
      low: PARTICLE_PRESETS.low.particles,
      medium: PARTICLE_PRESETS.medium.particles,
      high: PARTICLE_PRESETS.high.particles
    }),
    sparksPerCell: Object.freeze({
      low: PARTICLE_PRESETS.low.sparksPerCell,
      medium: PARTICLE_PRESETS.medium.sparksPerCell,
      high: PARTICLE_PRESETS.high.sparksPerCell
    })
  };
})();
