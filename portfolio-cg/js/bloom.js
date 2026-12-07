(() => {
  const BLOOM_THRESHOLD = 0.78;
  const BLOOM_INTENSITY = 0.85;
  const BLOOM_RADIUS = 1.35;
  const BLOOM_PRESETS = Object.freeze({
    low: Object.freeze({ enabled: false, resolutionScale: 0.25, iterations: 0 }),
    medium: Object.freeze({ enabled: true, resolutionScale: 0.5, iterations: 2 }),
    high: Object.freeze({ enabled: true, resolutionScale: 0.5, iterations: 3 })
  });

  const FULLSCREEN_VERTEX_SHADER = /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // Este passe guarda apenas as cores que ultrapassam o limiar de brilho.
  const EXTRACT_FRAGMENT_SHADER = /* glsl */ `
    uniform sampler2D uInput;
    uniform float uThreshold;
    varying vec2 vUv;

    void main() {
      vec3 color = texture2D(uInput, vUv).rgb;
      float brightness = max(max(color.r, color.g), color.b);
      float glow = smoothstep(uThreshold, uThreshold + 0.16, brightness);
      gl_FragColor = vec4(color * glow, 1.0);
    }
  `;

  // O kernel gaussiano é dividido em horizontal e vertical para reduzir amostras.
  const BLUR_FRAGMENT_SHADER = /* glsl */ `
    uniform sampler2D uInput;
    uniform vec2 uTexelSize;
    uniform vec2 uDirection;
    uniform float uRadius;
    varying vec2 vUv;

    void main() {
      vec2 stepSize = uTexelSize * uDirection * uRadius;
      vec3 color = texture2D(uInput, vUv).rgb * 0.227027;
      color += texture2D(uInput, vUv + stepSize * 1.384615).rgb * 0.316216;
      color += texture2D(uInput, vUv - stepSize * 1.384615).rgb * 0.316216;
      color += texture2D(uInput, vUv + stepSize * 3.230769).rgb * 0.070270;
      color += texture2D(uInput, vUv - stepSize * 3.230769).rgb * 0.070270;
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  // A imagem linear e o brilho são somados, mapeados para o ecrã e convertidos para sRGB.
  const COMPOSITE_FRAGMENT_SHADER = /* glsl */ `
    uniform sampler2D uScene;
    uniform sampler2D uBloom;
    uniform float uIntensity;
    varying vec2 vUv;

    float linearToSrgb(float channel) {
      return channel <= 0.0031308
        ? channel * 12.92
        : 1.055 * pow(channel, 1.0 / 2.4) - 0.055;
    }

    vec3 toneMapAces(vec3 color) {
      return clamp(
        (color * (2.51 * color + 0.03)) /
        (color * (2.43 * color + 0.59) + 0.14),
        0.0,
        1.0
      );
    }

    void main() {
      vec3 color = texture2D(uScene, vUv).rgb;
      color += texture2D(uBloom, vUv).rgb * uIntensity;
      color = toneMapAces(max(color, vec3(0.0)));
      color = vec3(
        linearToSrgb(color.r),
        linearToSrgb(color.g),
        linearToSrgb(color.b)
      );
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function canUseHalfFloatTarget(renderer) {
    if (renderer.capabilities.isWebGL2) {
      return renderer.extensions.has("EXT_color_buffer_float");
    }
    return renderer.extensions.has("OES_texture_half_float") &&
      renderer.extensions.has("EXT_color_buffer_half_float") &&
      renderer.extensions.has("OES_texture_half_float_linear");
  }

  function createRenderTarget(width, height, type, depthBuffer, samples = 0) {
    const target = new THREE.WebGLRenderTarget(width, height, {
      format: THREE.RGBAFormat,
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer,
      stencilBuffer: false,
      samples
    });
    target.texture.generateMipmaps = false;
    return target;
  }

  function createPassMaterial(fragmentShader, uniforms) {
    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: FULLSCREEN_VERTEX_SHADER,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
  }

  function createBloomPipeline(renderer) {
    // Half-float preserva luzes acima de 1; onde não é renderizável usamos RGBA de 8 bits.
    const targetType = canUseHalfFloatTarget(renderer)
      ? THREE.HalfFloatType
      : THREE.UnsignedByteType;
    const sceneSamples = renderer.capabilities.isWebGL2
      ? Math.min(4, renderer.capabilities.maxSamples || 0)
      : 0;
    const sceneTarget = createRenderTarget(1, 1, targetType, true, sceneSamples);
    const bloomTargets = [
      createRenderTarget(1, 1, targetType, false),
      createRenderTarget(1, 1, targetType, false)
    ];

    const extractMaterial = createPassMaterial(EXTRACT_FRAGMENT_SHADER, {
      uInput: { value: sceneTarget.texture },
      uThreshold: { value: BLOOM_THRESHOLD }
    });
    const blurMaterial = createPassMaterial(BLUR_FRAGMENT_SHADER, {
      uInput: { value: bloomTargets[0].texture },
      uTexelSize: { value: new THREE.Vector2(1, 1) },
      uDirection: { value: new THREE.Vector2(1, 0) },
      uRadius: { value: BLOOM_RADIUS }
    });
    const compositeMaterial = createPassMaterial(COMPOSITE_FRAGMENT_SHADER, {
      uScene: { value: sceneTarget.texture },
      uBloom: { value: bloomTargets[0].texture },
      uIntensity: { value: BLOOM_INTENSITY }
    });

    const passScene = new THREE.Scene();
    const passCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), extractMaterial);
    quad.frustumCulled = false;
    passScene.add(quad);

    const drawingBufferSize = new THREE.Vector2();
    let preset = BLOOM_PRESETS.medium;
    let bloomWidth = 1;
    let bloomHeight = 1;

    function resizeTargets() {
      renderer.getDrawingBufferSize(drawingBufferSize);
      const width = Math.max(1, Math.floor(drawingBufferSize.x));
      const height = Math.max(1, Math.floor(drawingBufferSize.y));
      sceneTarget.setSize(width, height);

      bloomWidth = preset.enabled
        ? Math.max(1, Math.floor(width * preset.resolutionScale))
        : 1;
      bloomHeight = preset.enabled
        ? Math.max(1, Math.floor(height * preset.resolutionScale))
        : 1;
      bloomTargets.forEach((target) => target.setSize(bloomWidth, bloomHeight));
      blurMaterial.uniforms.uTexelSize.value.set(1 / bloomWidth, 1 / bloomHeight);
    }

    function drawPass(material, target) {
      quad.material = material;
      renderer.setRenderTarget(target);
      renderer.render(passScene, passCamera);
      return renderer.info.render.calls;
    }

    function setQuality(name) {
      if (!Object.prototype.hasOwnProperty.call(BLOOM_PRESETS, name)) {
        throw new RangeError(`Preset de bloom desconhecido: ${name}`);
      }
      preset = BLOOM_PRESETS[name];
      resizeTargets();
    }

    function render(scene, camera) {
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);
      const sceneDrawCalls = renderer.info.render.calls;
      let postDrawCalls = 0;
      let bloomCostMs = 0;

      if (preset.enabled) {
        const bloomStart = performance.now();
        extractMaterial.uniforms.uInput.value = sceneTarget.texture;
        postDrawCalls += drawPass(extractMaterial, bloomTargets[0]);

        // Alternar os alvos evita ler e escrever na mesma textura durante o blur.
        for (let iteration = 0; iteration < preset.iterations; iteration++) {
          blurMaterial.uniforms.uInput.value = bloomTargets[0].texture;
          blurMaterial.uniforms.uDirection.value.set(1, 0);
          postDrawCalls += drawPass(blurMaterial, bloomTargets[1]);

          blurMaterial.uniforms.uInput.value = bloomTargets[1].texture;
          blurMaterial.uniforms.uDirection.value.set(0, 1);
          postDrawCalls += drawPass(blurMaterial, bloomTargets[0]);
        }
        bloomCostMs = performance.now() - bloomStart;
      }

      // O mesmo compositor apresenta a imagem normal quando o bloom está desligado.
      compositeMaterial.uniforms.uScene.value = sceneTarget.texture;
      compositeMaterial.uniforms.uBloom.value = preset.enabled
        ? bloomTargets[0].texture
        : sceneTarget.texture;
      compositeMaterial.uniforms.uIntensity.value = preset.enabled ? BLOOM_INTENSITY : 0;
      postDrawCalls += drawPass(compositeMaterial, null);
      renderer.setRenderTarget(null);

      return {
        drawCalls: sceneDrawCalls + postDrawCalls,
        bloomCostMs,
        bloomEnabled: preset.enabled
      };
    }

    function dispose() {
      sceneTarget.dispose();
      bloomTargets.forEach((target) => target.dispose());
      extractMaterial.dispose();
      blurMaterial.dispose();
      compositeMaterial.dispose();
      quad.geometry.dispose();
    }

    return {
      setQuality,
      setSize: resizeTargets,
      render,
      dispose
    };
  }

  window.PortfolioBloom = {
    createBloomPipeline,
    parameters: Object.freeze({
      threshold: BLOOM_THRESHOLD,
      intensity: BLOOM_INTENSITY,
      radius: BLOOM_RADIUS,
      presets: BLOOM_PRESETS
    })
  };
})();
