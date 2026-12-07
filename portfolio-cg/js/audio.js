(() => {
  function createAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let humGain = null;
    let humOsc50 = null;
    let humOsc100 = null;
    let unlocked = false;

    function init() {
      if (ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.25;
      masterGain.connect(ctx.destination);

      // Zumbido de transformador (50 Hz + 2.ª harmónica 100 Hz filtrada)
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
      humGain.connect(masterGain);

      humOsc50.start();
      humOsc100.start();
    }

    async function unlock() {
      init();
      if (!ctx) return false;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      unlocked = ctx.state === "running";
      if (unlocked && humGain) {
        humGain.gain.setTargetAtTime(0.035, ctx.currentTime, 0.15);
      }
      return unlocked;
    }

    function playBreakerClick(energized) {
      if (!unlocked || !ctx || !masterGain) return;
      const now = ctx.currentTime;

      // Impulso curto de ruído branco filtrado para simular contacto mecânico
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
      clickGain.gain.setValueAtTime(0.35, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      noise.connect(filter);
      filter.connect(clickGain);
      clickGain.connect(masterGain);
      noise.start(now);
    }

    function updateProximityHum(distanceToCenter, energizedCount) {
      if (!unlocked || !ctx || !humGain) return;
      const prox = Math.max(0.15, 1.0 - Math.min(distanceToCenter, 25) / 25);
      const loadFactor = 1.0 + energizedCount * 0.12;
      const targetVol = 0.028 * prox * loadFactor;
      humGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.12);
    }

    return {
      unlock,
      playBreakerClick,
      updateProximityHum
    };
  }

  window.PortfolioAudio = {
    createAudioEngine
  };
})();