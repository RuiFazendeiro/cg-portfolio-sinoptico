(() => {
  const BUS_VERTEX_SHADER = /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormalDir;
    varying vec3 vViewPos;
    varying vec3 vWorldPosition;

    void main() {
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      vNormalDir = normalize(mat3(modelMatrix) * normal);
      vec4 mvPosition = viewMatrix * worldPosition;
      vViewPos = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const BUS_FRAGMENT_SHADER = /* glsl */ `
    uniform float uTime;
    uniform float uFlowSpeed;
    uniform float uPulseDensity;
    uniform float uBoost;
    uniform float uPower;
    uniform float uCurrentOrigin;
    uniform vec3 uBlueprintOrigin;
    uniform float uBlueprintRadius;
    uniform float uBlueprintActive;
    uniform vec3 uBaseColor;
    uniform vec3 uPulseColor;
    uniform vec3 uBlueprintColor;

    varying vec2 vUv;
    varying vec3 vNormalDir;
    varying vec3 vViewPos;
    varying vec3 vWorldPosition;

    void main() {
      vec3 normal = normalize(vNormalDir);
      vec3 viewDir = normalize(vViewPos);

      // Luz direcional simples + realce de aresta/fresnel
      vec3 lightDir = normalize(vec3(0.45, 0.75, 0.5));
      float diffuse = max(dot(normal, lightDir), 0.18);
      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

      // Propagação de impulsos ao longo do comprimento do barramento (vUv.x)
      float phase = (vUv.x - uCurrentOrigin) * uPulseDensity - uTime * uFlowSpeed;
      float wave = 0.5 + 0.5 * sin(phase * 6.2831853);
      float sharpPulse = pow(wave, 7.0);

      // Harmónica secundária mais fina para sensação de carga ativa
      float microPhase = vUv.x * (uPulseDensity * 2.5) - uTime * (uFlowSpeed * 1.45);
      float microPulse = pow(0.5 + 0.5 * sin(microPhase * 6.2831853), 12.0) * 0.35;

      float totalPulse = clamp((sharpPulse + microPulse) * (0.45 + uBoost * 0.85) * uPower, 0.0, 1.8);

      vec3 industrialBody = uBaseColor * diffuse + vec3(0.18, 0.24, 0.32) * fresnel;
      vec3 industrialLit = industrialBody + uPulseColor * totalPulse;

      vec3 blueprintBody = uBlueprintColor * (0.35 + 0.65 * fresnel);
      vec3 blueprintLit = blueprintBody + vec3(0.55, 0.9, 1.0) * (totalPulse * 0.75);

      float blueprintReveal = 1.0 - smoothstep(
        uBlueprintRadius - 0.22,
        uBlueprintRadius + 0.22,
        distance(vWorldPosition, uBlueprintOrigin)
      );
      blueprintReveal *= uBlueprintActive;
      vec3 finalColor = mix(industrialLit, blueprintLit, blueprintReveal);
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  function createBusCurrentShaderMaterial(options = {}) {
    const uniforms = {
      uTime: { value: 0 },
      uFlowSpeed: { value: options.flowSpeed ?? 0.32 },
      uPulseDensity: { value: options.pulseDensity ?? 6.0 },
      uBoost: { value: options.boost ?? 0.2 },
      uPower: { value: 0.0 },
      uCurrentOrigin: { value: 0.5 },
      uBlueprintOrigin: { value: new THREE.Vector3() },
      uBlueprintRadius: { value: 0.0 },
      uBlueprintActive: { value: 0.0 },
      uBaseColor: { value: new THREE.Color(options.baseColor ?? 0x854d0e) },
      uPulseColor: { value: new THREE.Color(options.pulseColor ?? 0x38bdf8) },
      uBlueprintColor: { value: new THREE.Color(options.blueprintColor ?? 0x1d4ed8) }
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: BUS_VERTEX_SHADER,
      fragmentShader: BUS_FRAGMENT_SHADER
    });

    return {
      material,
      uniforms,
      update(dt, elapsedTime, targetBoost, blueprintState, targetPower, currentOrigin) {
        uniforms.uTime.value = elapsedTime;
        uniforms.uBlueprintOrigin.value.copy(blueprintState.origin);
        uniforms.uBlueprintRadius.value = blueprintState.radius;
        uniforms.uBlueprintActive.value = blueprintState.active ? 1.0 : 0.0;

        const currentBoost = uniforms.uBoost.value;
        const nextBoost = THREE.MathUtils.lerp(
          currentBoost,
          targetBoost,
          1 - Math.exp(-8 * dt)
        );
        uniforms.uBoost.value = nextBoost;
        uniforms.uPower.value = THREE.MathUtils.lerp(
          uniforms.uPower.value,
          targetPower,
          1 - Math.exp(-5 * dt)
        );
        uniforms.uCurrentOrigin.value = THREE.MathUtils.lerp(
          uniforms.uCurrentOrigin.value,
          currentOrigin,
          1 - Math.exp(-7 * dt)
        );

        // Acelera ligeiramente o fluxo quando o barramento está mais carregado
        const speedTarget = (options.flowSpeed ?? 0.32) * (0.8 + nextBoost * 0.9);
        uniforms.uFlowSpeed.value = THREE.MathUtils.lerp(
          uniforms.uFlowSpeed.value,
          speedTarget,
          1 - Math.exp(-6 * dt)
        );
      }
    };
  }

  function createBlueprintController(scene, options = {}) {
    let enabled = false;
    let radius = 0.0;
    let targetRadius = 0.0;

    const edgeColor = options.edgeColor ?? 0x93c5fd;
    const industrialBg = new THREE.Color(options.industrialBg ?? 0x090d12);
    const blueprintBg = new THREE.Color(options.blueprintBg ?? 0x071936);
    const maxRadius = options.maxRadius ?? 40.0;
    const uniforms = {
      uBpOrigin: { value: new THREE.Vector3() },
      uBpRadius: { value: 0.0 },
      uBpActive: { value: 0.0 },
      uBpSoftness: { value: 0.2 },
      uBpFrontWidth: { value: 0.12 },
      uBpEdgeColor: { value: new THREE.Color(edgeColor) }
    };

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: edgeColor,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });

    const trackedEntries = [];
    const pickTargets = [];
    const materialStates = new Map();
    const patchedMaterials = new WeakSet();

    function injectAfterInclude(source, include, code) {
      if (!source.includes(include)) {
        throw new Error(`Não foi possível aplicar o Blueprint: falta ${include}.`);
      }
      return source.replace(include, `${include}\n${code}`);
    }

    // O shader mede a distância de cada fragmento à origem e aplica a frente sem duplicar malhas.
    function patchMaterial(material, isLineMaterial = false) {
      if (!material || patchedMaterials.has(material)) return;
      if (!isLineMaterial && !material.isMeshStandardMaterial) return;

      materialStates.set(material, {
        transparent: material.transparent,
        depthWrite: material.depthWrite
      });
      const previousCompile = material.onBeforeCompile;
      const previousCacheKey = material.customProgramCacheKey.bind(material);
      material.onBeforeCompile = function (shader, renderer) {
        previousCompile.call(this, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = injectAfterInclude(
          shader.vertexShader,
          "#include <common>",
          "varying vec3 vBpWorldPosition;"
        );
        shader.fragmentShader = injectAfterInclude(
          shader.fragmentShader,
          "#include <common>",
          `
            uniform vec3 uBpOrigin;
            uniform float uBpRadius;
            uniform float uBpActive;
            uniform float uBpSoftness;
            uniform float uBpFrontWidth;
            uniform vec3 uBpEdgeColor;
            varying vec3 vBpWorldPosition;
          `
        );

        if (isLineMaterial) {
          shader.vertexShader = injectAfterInclude(
            shader.vertexShader,
            "#include <begin_vertex>",
            "vBpWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
          shader.fragmentShader = injectAfterInclude(
            shader.fragmentShader,
            "#include <color_fragment>",
            `
              float bpDistance = distance(vBpWorldPosition, uBpOrigin);
              float bpReveal = 1.0 - smoothstep(
                uBpRadius - uBpSoftness,
                uBpRadius + uBpSoftness,
                bpDistance
              );
              float bpBoundary = 1.0 - smoothstep(
                0.0,
                uBpFrontWidth,
                abs(bpDistance - uBpRadius)
              );
              float bpLineAlpha = max(bpReveal * 0.55, bpBoundary);
              diffuseColor.rgb = mix(uBpEdgeColor * 0.5, uBpEdgeColor * 2.0, bpBoundary);
              diffuseColor.a *= bpLineAlpha * uBpActive;
            `
          );
        } else {
          shader.vertexShader = injectAfterInclude(
            shader.vertexShader,
            "#include <worldpos_vertex>",
            `
              vec4 bpWorldPosition = vec4(transformed, 1.0);
              #ifdef USE_BATCHING
                bpWorldPosition = batchingMatrix * bpWorldPosition;
              #endif
              #ifdef USE_INSTANCING
                bpWorldPosition = instanceMatrix * bpWorldPosition;
              #endif
              bpWorldPosition = modelMatrix * bpWorldPosition;
              vBpWorldPosition = bpWorldPosition.xyz;
            `
          );
          shader.fragmentShader = injectAfterInclude(
            shader.fragmentShader,
            "#include <alphatest_fragment>",
            `
              float bpDistance = distance(vBpWorldPosition, uBpOrigin);
              float bpReveal = (1.0 - smoothstep(
                uBpRadius - uBpSoftness,
                uBpRadius + uBpSoftness,
                bpDistance
              )) * uBpActive;
              float bpBoundary = (1.0 - smoothstep(
                0.0,
                uBpFrontWidth,
                abs(bpDistance - uBpRadius)
              )) * uBpActive;
              diffuseColor.rgb = mix(
                diffuseColor.rgb,
                vec3(0.025, 0.09, 0.2),
                bpReveal * 0.72
              );
              diffuseColor.rgb += uBpEdgeColor * bpBoundary * 1.8;
              diffuseColor.a = mix(diffuseColor.a, 0.28, bpReveal);
            `
          );
        }
      };
      material.customProgramCacheKey = () => `${previousCacheKey()}|blueprint-spatial`;
      material.needsUpdate = true;
      patchedMaterials.add(material);
    }

    function setGhostMaterials(active) {
      materialStates.forEach((original, material) => {
        const transparent = active || original.transparent;
        const depthWrite = active ? false : original.depthWrite;
        if (material.transparent !== transparent || material.depthWrite !== depthWrite) {
          material.transparent = transparent;
          material.depthWrite = depthWrite;
          material.needsUpdate = true;
        }
      });
    }

    function setOrigin(origin) {
      if (!origin || !Number.isFinite(origin.x + origin.y + origin.z)) {
        throw new TypeError("A origem do Blueprint tem de ser um ponto 3D válido.");
      }
      uniforms.uBpOrigin.value.copy(origin);
    }

    function setEnabled(nextState, origin) {
      if (origin) setOrigin(origin);
      enabled = Boolean(nextState);
      targetRadius = enabled ? maxRadius : 0.0;
      return enabled;
    }

    function registerMesh(mesh, thresholdAngle = 22, createEdges = true) {
      if (!mesh || !mesh.geometry) return null;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => patchMaterial(material));
      let lines = null;
      if (createEdges) {
        const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
        lines = new THREE.LineSegments(edgesGeo, edgeMaterial);
        lines.visible = false;
        mesh.add(lines);
      }

      const entry = { mesh, lines };
      trackedEntries.push(entry);
      if (createEdges) pickTargets.push(mesh);
      patchMaterial(edgeMaterial, true);
      return lines;
    }

    function toggle(origin) {
      return setEnabled(!enabled, origin);
    }

    function update(dt) {
      radius = THREE.MathUtils.lerp(radius, targetRadius, 1 - Math.exp(-3.5 * dt));
      if (Math.abs(radius - targetRadius) < 0.02) radius = targetRadius;
      const active = enabled || radius > 0.02;
      uniforms.uBpRadius.value = radius;
      uniforms.uBpActive.value = active ? 1.0 : 0.0;
      setGhostMaterials(active);
      trackedEntries.forEach(({ lines }) => {
        if (lines) lines.visible = active;
      });
      const mix = radius / maxRadius;

      if (scene.background && scene.background.isColor) {
        scene.background.copy(industrialBg).lerp(blueprintBg, mix);
      }
      if (scene.fog && scene.fog.color) {
        scene.fog.color.copy(industrialBg).lerp(blueprintBg, mix);
      }

      return {
        origin: uniforms.uBpOrigin.value,
        radius,
        active,
        mix
      };
    }

    return {
      registerMesh,
      setEnabled,
      toggle,
      setOrigin,
      getPickTargets: () => pickTargets,
      update,
      isEnabled: () => enabled,
      getMix: () => radius / maxRadius
    };
  }

  window.PortfolioShaders = {
    createBusCurrentShaderMaterial,
    createBlueprintController
  };
})();