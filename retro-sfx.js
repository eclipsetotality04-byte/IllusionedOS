(() => {
  "use strict";

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let masterGain = null;
  let volume = 0.82;
  const lastUiSoundAt = new Map();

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
      case "ting":
        playTone(1760, 1480, 0.16, 0, "sine", 0.16, 6200);
        playTone(2637, 2180, 0.13, 0.018, "sine", 0.065, 7200);
        break;
      case "enk":
        playTone(210, 132, 0.17, 0, "square", 0.145, 980);
        playTone(96, 68, 0.21, 0.018, "sawtooth", 0.10, 520);
        break;
      case "frequencyEcho":
        playTone(430, 660, 0.12, 0, "triangle", 0.10, 2800);
        playTone(880, 1180, 0.14, 0.10, "sine", 0.09, 5200);
        break;
      case "boot":
        playTone(220, 440, 0.18, 0, "triangle", 0.075, 2600);
        playTone(440, 880, 0.18, 0.15, "sine", 0.09, 4800);
        break;
      case "tuneTick":
        playTone(1320, 1100, 0.026, 0, "square", 0.055, 3200);
        break;
      case "filePick":
        playTone(880, 740, 0.055, 0, "triangle", 0.08, 3800);
        break;
      case "fileSuccess":
        playTone(659.25, 659.25, 0.095, 0, "sine", 0.085, 5200);
        playTone(880, 880, 0.10, 0.075, "sine", 0.10, 5600);
        playTone(1174.66, 1174.66, 0.17, 0.15, "triangle", 0.11, 6200);
        break;
      case "fileReject":
        playTone(250, 168, 0.19, 0, "square", 0.13, 980);
        playTone(128, 86, 0.18, 0.06, "triangle", 0.095, 600);
        break;
      case "recallWhite":
        playTone(1046.5, 1046.5, 0.17, 0, "sine", 0.10, 5000);
        break;
      case "recallBlue":
        playTone(783.99, 783.99, 0.17, 0, "sine", 0.10, 4400);
        break;
      case "recallYellow":
        playTone(659.25, 659.25, 0.17, 0, "sine", 0.10, 4200);
        break;
      case "recallRed":
        playTone(523.25, 523.25, 0.17, 0, "sine", 0.10, 3600);
        break;
      case "recallInput":
        playTone(960, 1120, 0.07, 0, "triangle", 0.075, 4200);
        break;
      case "recallComplete":
        playTone(523.25, 523.25, 0.11, 0, "sine", 0.075, 4000);
        playTone(659.25, 659.25, 0.11, 0.10, "sine", 0.085, 4400);
        playTone(783.99, 783.99, 0.11, 0.20, "sine", 0.095, 5000);
        playTone(1046.5, 1046.5, 0.20, 0.30, "triangle", 0.11, 5600);
        break;
      case "successFanfare":
        playTone(523.25, 523.25, 0.15, 0, "triangle", 0.10, 4600);
        playTone(659.25, 659.25, 0.15, 0.13, "triangle", 0.11, 5000);
        playTone(783.99, 783.99, 0.16, 0.26, "sine", 0.12, 5400);
        playTone(1046.5, 1046.5, 0.25, 0.40, "sine", 0.13, 6200);
        break;
      case "sync":
        playTone(330, 660, 0.22, 0, "triangle", 0.085, 2800);
        playTone(660, 990, 0.22, 0.18, "sine", 0.095, 5200);
        break;
      case "interference":
        playStaticBurst(0.052, 0, 0.10, 2800, 800);
        playTone(330, 115, 0.18, 0.015, "sawtooth", 0.07, 1500);
        break;
      case "mazeStart":
        playTone(392, 392, 0.11, 0, "triangle", 0.07, 3200);
        playTone(587.33, 587.33, 0.13, 0.11, "triangle", 0.08, 4200);
        break;
      case "mazeStep":
        playStaticBurst(0.018, 0, 0.045, 850, 420);
        playTone(145, 110, 0.045, 0, "triangle", 0.045, 900);
        break;
      case "chaserStep":
        playTone(88, 62, 0.10, 0, "sine", 0.075, 360);
        break;
      case "trapWarning":
        playTone(740, 740, 0.09, 0, "square", 0.075, 1800);
        playTone(560, 560, 0.10, 0.12, "square", 0.075, 1500);
        break;
      case "trapSet":
        playStaticBurst(0.038, 0, 0.085, 1800, 520);
        playTone(180, 92, 0.13, 0.01, "triangle", 0.09, 720);
        break;
      case "mazeClear":
        playTone(659.25, 659.25, 0.12, 0, "triangle", 0.10, 4800);
        playTone(880, 880, 0.13, 0.11, "triangle", 0.11, 5200);
        playTone(1174.66, 1174.66, 0.20, 0.24, "sine", 0.12, 6200);
        break;
      case "mazeFinalClear":
        playTone(523.25, 523.25, 0.13, 0, "triangle", 0.10, 4800);
        playTone(659.25, 659.25, 0.13, 0.12, "triangle", 0.10, 5200);
        playTone(783.99, 783.99, 0.15, 0.24, "sine", 0.11, 5600);
        playTone(1046.5, 1046.5, 0.20, 0.38, "sine", 0.12, 6200);
        playTone(1318.51, 1318.51, 0.28, 0.56, "triangle", 0.13, 6800);
        break;
      case "mazeCaught":
        playTone(190, 75, 0.32, 0, "sawtooth", 0.11, 850);
        playStaticBurst(0.10, 0.10, 0.09, 1600, 240);
        break;
      case "terminalInput":
        playTone(620, 520, 0.055, 0, "square", 0.055, 2000);
        break;
      case "terminalAccept":
        playTone(740, 740, 0.09, 0, "sine", 0.095, 4200);
        playTone(988, 988, 0.14, 0.10, "triangle", 0.11, 5200);
        break;
      case "terminalReject":
        playTone(230, 150, 0.17, 0, "square", 0.11, 900);
        break;
      case "keyAccept":
        playTone(880, 880, 0.10, 0, "triangle", 0.10, 5000);
        playTone(1174.66, 1174.66, 0.16, 0.10, "sine", 0.12, 6000);
        break;
      case "puzzlePartial":
        playTone(660, 660, 0.11, 0, "triangle", 0.08, 4200);
        playTone(180, 130, 0.12, 0.13, "triangle", 0.055, 800);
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
    const limits = { tuneTick: 95, mazeStep: 75, chaserStep: 520, trapWarning: 260 };
    const limit = limits[name] || 48;
    const previous = lastUiSoundAt.get(name) || 0;
    if (now - previous < limit) return;
    lastUiSoundAt.set(name, now);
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
    if (control.closest("#seedProgramOverlay, #puppetMazePanel, #spectrogramOverlay")) return;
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

  document.addEventListener("input", event => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === "range") playUi("tuneTick");
  }, true);

  document.addEventListener("submit", event => {
    if (performance.now() - lastPointerAt < 800) return;
    if (event.target instanceof HTMLFormElement) playUi("terminalInput");
  }, true);

  window.IllusionedSFX = Object.freeze({
    play,
    playUi,
    setVolume,
    get available() { return Boolean(AudioContextClass); }
  });
})();