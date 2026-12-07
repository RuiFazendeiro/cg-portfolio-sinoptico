(() => {
  function createAudioEngine(options = {}) {
    const cellPositions = options.cellPositions || [];
    const transformerPosition = options.transformerPosition || { x: 0, y: 0, z: 0 };
    let ctx = null;
    let masterGain = null;
    let humGain = null;
    let humOsc50 = null;
    let humOsc100 = null;
    let humPanner = null;
    let cellHumChannels = [];
    let cellPanners = [];
    let unlocked = false;
    let audioEnabled = false;
    let lastEnergizedCount = -1;
    let activeQuality = "medium";
    const cellStates = cellPositions.map(() => false);

    function init() {
      if (ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);

      function setPannerPosition(panner, position) {
        if (panner.positionX) {
          panner.positionX.value = position.x;
          panner.positionY.value = position.y;
          panner.positionZ.value = position.z;
        } else {
          panner.setPosition(position.x, position.y, position.z);
        }
      }

      function createPanner(position) {
        const panner = ctx.createPanner();
        panner.panningModel = "HRTF";
        panner.distanceModel = "inverse";
        panner.refDistance = 1;
        panner.maxDistance = 30;
        panner.rolloffFactor = 1.35;
        setPannerPosition(panner, position);
        panner.connect(masterGain);
        return panner;
      }

      // Cada fonte fica na posição real do transformador ou da célula correspondente.
      // O zumbido do transformador usa 50 Hz e a segunda harmónica, num ponto 3D fixo.
      humGain = ctx.createGain();
      humGain.gain.value = 0.0;

      const humFilter = ctx.createBiquadFilter();
      humFilter.type = "lowpass";
      humFilter.frequency.value = 220;

      humOsc50 = ctx.createOscillator();
      humOsc50.type = "sawtooth";
      humOsc50.frequency.value = 50;

      humOsc100 = ctx.createOscillator();
      humOsc100.type = "sine";
      humOsc100.frequency.value = 100;

      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.25;

      humOsc50.connect(humFilter);
      humOsc100.connect(harmGain);
      harmGain.connect(humFilter);
      humFilter.connect(humGain);
      humPanner = createPanner(transformerPosition);
      humGain.connect(humPanner);

      humOsc50.start();
      humOsc100.start();

      cellPanners = cellPositions.map((position) => createPanner(position));
      cellHumChannels = cellPositions.map((position, index) => {
        const oscillator = ctx.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = 84 + index * 3;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 190;

        const gain = ctx.createGain();
        gain.gain.value = 0.0;
        oscillator.connect(filter);
        filter.connect(gain);
        gain.connect(cellPanners[index]);
        oscillator.start();
        return { gain };
      });
    }

    async function unlock() {
      init();
      if (!ctx) return false;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      unlocked = ctx.state === "running";
      return unlocked;
    }

    async function toggleMaster() {
      if (!(await unlock())) return null;
      audioEnabled = !audioEnabled;
      masterGain.gain.setTargetAtTime(
        audioEnabled ? 0.25 : 0.0,
        ctx.currentTime,
        0.08
      );
      cellHumChannels.forEach(({ gain }, index) => {
        gain.gain.setTargetAtTime(
          cellHumLevel(index),
          ctx.currentTime,
          0.12
        );
      });
      return audioEnabled;
    }

    function cellHumLevel(index) {
      return audioEnabled && activeQuality !== "low" && cellStates[index] ? 0.012 : 0.0;
    }

    function setQuality(preset) {
      if (!["low", "medium", "high"].includes(preset)) {
        throw new RangeError(`Preset de áudio desconhecido: ${preset}`);
      }
      // Em baixa, removem-se vozes de célula e arcos; os restantes sons ficam mais baixos.
      activeQuality = preset;
      cellHumChannels.forEach(({ gain }, index) => {
        if (ctx) {
          gain.gain.setTargetAtTime(cellHumLevel(index), ctx.currentTime, 0.12);
        }
      });
    }

    function setCellState(index, energized) {
      if (!Number.isInteger(index) || index < 0 || index >= cellStates.length) {
        throw new RangeError(`Índice de célula inválido para áudio: ${index}`);
      }
      cellStates[index] = Boolean(energized);
      const channel = cellHumChannels[index];
      if (channel && ctx) {
        channel.gain.gain.setTargetAtTime(
          cellHumLevel(index),
          ctx.currentTime,
          0.12
        );
      }
    }

    function playBreakerClick(index, energized) {
      if (!audioEnabled || !unlocked || !ctx || !cellPanners[index]) return;
      const now = ctx.currentTime;

      // Ruído filtrado dá o clique agudo; o oscilador grave acrescenta o corpo do relé.
      const bufferSize = Math.floor(ctx.sampleRate * 0.035);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = energized ? 1650 : 1100;
      filter.Q.value = 2.4;

      const clickGain = ctx.createGain();
      const effectScale = activeQuality === "low" ? 0.65 : 1.0;
      clickGain.gain.setValueAtTime(0.35 * effectScale, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      noise.connect(filter);
      filter.connect(clickGain);
      clickGain.connect(cellPanners[index]);
      noise.start(now);

      const thunk = ctx.createOscillator();
      thunk.type = "sine";
      thunk.frequency.setValueAtTime(energized ? 92 : 72, now);
      const thunkGain = ctx.createGain();
      thunkGain.gain.setValueAtTime(0.22 * effectScale, now);
      thunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      thunk.connect(thunkGain);
      thunkGain.connect(cellPanners[index]);
      thunk.start(now);
      thunk.stop(now + 0.1);
    }

    function playArcNoise(index) {
      if (activeQuality === "low" || !audioEnabled || !unlocked || !ctx || !cellPanners[index]) return;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let sample = 0; sample < bufferSize; sample++) {
        const envelope = Math.exp(-sample / (bufferSize * 0.18));
        samples[sample] = (Math.random() * 2 - 1) * envelope;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2400;
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(cellPanners[index]);
      source.start(now);
    }

    function updateListener(position, forward) {
      if (!unlocked || !ctx) return;
      const listener = ctx.listener;
      if (listener.positionX && listener.forwardX) {
        listener.positionX.value = position.x;
        listener.positionY.value = position.y;
        listener.positionZ.value = position.z;
        listener.forwardX.value = forward.x;
        listener.forwardY.value = forward.y;
        listener.forwardZ.value = forward.z;
        listener.upX.value = 0;
        listener.upY.value = 1;
        listener.upZ.value = 0;
      } else {
        listener.setPosition(position.x, position.y, position.z);
        listener.setOrientation(forward.x, forward.y, forward.z, 0, 1, 0);
      }
    }

    function updateProximityHum(distanceToTransformer, energizedCount) {
      if (!unlocked || !ctx || !humGain) return;
      const prox = Math.max(0.12, 1.0 - Math.min(distanceToTransformer, 30) / 30);
      const loadFactor = 1.0 + energizedCount * 0.16;
      const qualityScale = activeQuality === "low" ? 0.65 : 1.0;
      const targetVol = audioEnabled ? 0.028 * prox * loadFactor * qualityScale : 0.0;
      humGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.12);
      if (energizedCount !== lastEnergizedCount) {
        humOsc50.frequency.setTargetAtTime(50 + energizedCount * 1.2, ctx.currentTime, 0.18);
        humOsc100.frequency.setTargetAtTime(100 + energizedCount * 2.4, ctx.currentTime, 0.18);
        lastEnergizedCount = energizedCount;
      }
    }

    return {
      unlock,
      toggleMaster,
      setQuality,
      setCellState,
      playBreakerClick,
      playArcNoise,
      updateListener,
      updateProximityHum
    };
  }

  window.PortfolioAudio = {
    createAudioEngine
  };
})();