(() => {
  "use strict";

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let masterGain = null;
  let volume = 0.82;
  let lastUiSoundAt = 0;

  function getContext() {
    if (!AudioContextClass) return null;
    if (!context || context.state === "closed") {
      try {
        context = new AudioContextClass({ latencyHint: "interactive" });
        masterGain = context.createGain();
        masterGain.gain.value = volume;
        masterGain.connect(context.destination);
      } catch (error) {
        console.warn("Retro sound effects are unavailable in this browser.", error);
        context = null;
        masterGain = null;
        return null;
      }
    }
    return context;
  }

  function playTone(frequency, endFrequency, duration, delay, waveform, level, filterFrequency) {
    const audio = getContext();
    if (!audio || !masterGain) return;
    const start = audio.currentTime + (delay || 0);
    const length = Math.max(0.025, duration || 0.1);
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    let lastNode = oscillator;

    oscillator.type = waveform || "sine";
    oscillator.frequency.setValueAtTime(Math.max(25, frequency), start);
    if (endFrequency && endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, endFrequency), start + length);
    }

    if (filterFrequency) {
      const filter = audio.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterFrequency, start);
      oscillator.connect(filter);
      lastNode = filter;
    }

    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, level || 0.07), start + Math.min(0.012, length / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    lastNode.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + length + 0.025);
  }

  function makeNoiseBuffer(audio, duration) {
    const length = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (0.72 + Math.random() * 0.28);
    }
    return buffer;
  }

  function playStaticBurst(duration, delay, level, fromFrequency, toFrequency) {
    const audio = getContext();
    if (!audio || !masterGain) return;
    const length = Math.max(0.018, duration);
    const start = audio.currentTime + (delay || 0);
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();

    source.buffer = makeNoiseBuffer(audio, length);
    filter.type = "bandpass";
    filter.Q.setValueAtTime(0.9, start);
    filter.frequency.setValueAtTime(fromFrequency || 2100, start);
    if (toFrequency) filter.frequency.exponentialRampToValueAtTime(Math.max(90, toFrequency), start + length);

    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, level || 0.055), start + Math.min(0.008, length / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(masterGain);
    source.start(start);
    source.stop(start + length + 0.01);
  }

  function playNow(name) {
    switch (name) {
      case "click":
        playTone(1046, 780, 0.045, 0, "triangle", 0.09, 4200);
        playTone(660, 520, 0.035, 0.012, "sine", 0.065, 2600);
        break;
      case "windowOpen":
        playTone(523.25, 523.25, 0.095, 0, "triangle", 0.14, 5200);
        playTone(659.25, 659.25, 0.105, 0.075, "triangle", 0.12, 5200);
        playTone(783.99, 783.99, 0.15, 0.15, "sine", 0.11, 5200);
        break;
      case "windowClose":
        playTone(783.99, 783.99, 0.09, 0, "triangle", 0.11, 4200);
        playTone(523.25, 392, 0.14, 0.065, "sine", 0.085, 3000);
        break;
      case "notify":
        playTone(587.33, 587.33, 0.12, 0, "sine", 0.12, 5200);
        playTone(783.99, 783.99, 0.13, 0.105, "sine", 0.12, 5200);
        playTone(987.77, 987.77, 0.19, 0.215, "triangle", 0.055, 5200);
        break;
      case "error":
        playTone(246.94, 164.81, 0.24, 0, "square", 0.12, 980);
        playTone(185, 146.83, 0.26, 0.045, "triangle", 0.095, 760);
        break;
      case "glitchTick":
        playStaticBurst(0.045, 0, 0.11, 3400, 900);
        playTone(480, 115, 0.11, 0.015, "sawtooth", 0.075, 1800);
        break;
      case "glitchBurst":
        playStaticBurst(0.052, 0, 0.12, 3200, 650);
        playStaticBurst(0.038, 0.072, 0.105, 900, 2600);
        playStaticBurst(0.064, 0.153, 0.13, 2600, 180);
        playStaticBurst(0.032, 0.244, 0.095, 700, 3600);
        playTone(148, 48, 0.34, 0, "sawtooth", 0.1, 1100);
        playTone(920, 260, 0.16, 0.08, "square", 0.06, 2400);
        break;
      case "glitchCrash":
        playStaticBurst(0.09, 0, 0.14, 1450, 120);
        playStaticBurst(0.055, 0.105, 0.12, 480, 3400);
        playStaticBurst(0.1, 0.19, 0.14, 3000, 150);
        playTone(128, 35, 0.52, 0, "sawtooth", 0.16, 520);
        playTone(740, 82, 0.25, 0.035, "square", 0.075, 1600);
        break;
      default:
        return false;
    }
    return true;
  }

  function play(name) {
    const audio = getContext();
    if (!audio) return false;
    if (audio.state === "suspended") {
      audio.resume().then(() => playNow(name)).catch(error => {
        console.warn("Retro sound playback could not start.", error);
      });
      return true;
    }
    return playNow(name);
  }

  function playUi(name) {
    const now = performance.now();
    if (now - lastUiSoundAt < 42) return;
    lastUiSoundAt = now;
    play(name);
  }

  function setVolume(nextVolume) {
    const parsed = Number(nextVolume);
    if (!Number.isFinite(parsed)) return;
    volume = Math.min(1, Math.max(0, parsed));
    if (masterGain && context) masterGain.gain.setTargetAtTime(volume, context.currentTime, 0.025);
  }

  let lastPointerControl = null;
  let lastPointerAt = 0;

  function findSoundControl(target) {
    if (!(target instanceof Element)) return null;
    return target.closest("button, [role='button'], .desktop-icon, .looped-desktop-icon, .taskbar-window-button");
  }

  function activateControl(control) {
    if (!control || control.disabled) return;
    const explicit = control.getAttribute("data-sfx");
    if (explicit === "off" || control.closest("[data-sfx='off']")) return;
    if (explicit) { playUi(explicit); return; }
    const label = [control.getAttribute("aria-label"), control.getAttribute("title"), control.textContent]
      .filter(Boolean).join(" ").trim().toLowerCase();
    if (/\b(minimize|close window|close panel|exit window)\b/.test(label) || /^(×|✕|_|\u00d7)$/.test(label)) {
      playUi("windowClose");
    } else if (/\b(maximize|restore window|open window)\b/.test(label) ||
               control.matches(".desktop-icon, .looped-desktop-icon, .taskbar-window-button, [id$='Launcher']")) {
      playUi("windowOpen");
    } else {
      playUi("click");
    }
  }

  // Resume audio synchronously from pointer input for mobile Safari and embedded browsers.
  document.addEventListener("pointerdown", event => {
    if (!event.isTrusted) return;
    const control = findSoundControl(event.target);
    if (!control) return;
    lastPointerControl = control;
    lastPointerAt = performance.now();
    activateControl(control);
  }, true);

  // Keep keyboard and assistive-technology activation audible too.
  document.addEventListener("click", event => {
    if (!event.isTrusted) return;
    const control = findSoundControl(event.target);
    if (!control) return;
    if (control === lastPointerControl && performance.now() - lastPointerAt < 800) return;
    activateControl(control);
  }, true);

  window.IllusionedSFX = Object.freeze({
    play,
    setVolume,
    get available() { return Boolean(AudioContextClass); }
  });
})();