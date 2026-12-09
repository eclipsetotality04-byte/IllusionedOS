(() => {
  "use strict";

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let masterGain = null;
  let volume = 0.94;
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
    const start = audio.currentTime + Math.max(0, delay || 0) * activeSpeed;
    const length = Math.max(0.025, (duration || 0.1) * activeSpeed);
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
    envelope.gain.exponentialRampToValueAtTime(Math.min(0.30, Math.max(0.0002, (level || 0.07) * activeIntensity * 2.6)), start + Math.min(0.012, length / 3));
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
    const length = Math.max(0.018, duration * activeSpeed);
    const start = audio.currentTime + Math.max(0, delay || 0) * activeSpeed;
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();

    source.buffer = makeNoiseBuffer(audio, length);
    filter.type = "bandpass";
    filter.Q.setValueAtTime(0.9, start);
    filter.frequency.setValueAtTime(fromFrequency || 2100, start);
    if (toFrequency) filter.frequency.exponentialRampToValueAtTime(Math.max(90, toFrequency), start + length);

    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(Math.min(0.25, Math.max(0.0002, (level || 0.055) * activeIntensity * 2.25)), start + Math.min(0.008, length / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(masterGain);
    source.start(start);
    source.stop(start + length + 0.01);
  }


  // Original Web Audio designs inspired by broad system-sound categories.
  // No Microsoft recordings or exact sound motifs are embedded.
  let activeIntensity = 1;
  let activeSpeed = 1;

  const SOUND_GROUPS = Object.freeze({
    ui: ["click", "windowOpen", "windowClose", "maximize", "restore", "default", "defaultSound", "exclamation", "unlock", "navigationStart"],
    startup: ["boot", "startup", "startupSoft", "shutdown", "shutdownSoft", "welcomeSound", "taDaaa", "microsoftSound", "logOn", "logOff", "logOn2", "logOnLandscape", "logOnCalligraphy"],
    chimes: ["ding", "chimes", "chord", "ting", "frequencyEcho", "recallWhite", "recallBlue", "recallYellow", "recallRed", "recallInput", "recallComplete", "successFanfare"],
    rings: ["ringIn", "ringIn2", "ringOut", "ring1", "ring2", "ring3", "ring4", "ring5", "ring6", "ring8", "ring9", "ring10"],
    alarms: ["alarm", "alarm1", "alarm3", "alarm4", "alarm5", "alarm6", "alarm7", "alarm8", "alarm10", "criticalBattery", "batteryCritical"],
    notifications: ["notify", "notify2"],
    hardware: ["hardwareConnect", "hardwareConnected", "hardwareRemove", "hardwareFail"],
    recycle: ["recycle1", "recycleBin1", "recycle2"],
    printing: ["printComplete"],
    security: ["error", "userAccountControl", "terminalAccept", "terminalReject", "keyAccept", "puzzlePartial"],
    signal: ["glitchTick", "glitchBurst", "glitchCrash", "interference", "sync"],
    choice: ["puppetChoiceGlitch", "puppetChoiceResolve"],
    maze: ["mazeStart", "mazeStep", "chaserStep", "trapWarning", "trapSet", "mazeClear", "mazeFinalClear", "mazeCaught"],
    terminal: ["terminalInput", "tuneTick", "enk", "filePick", "fileSuccess", "fileReject"]
  });

  const PLACEHOLDER_SOUNDS = Object.freeze([
    "emailNotification", "messagingNotification", "calendarNotification", "notifyCalendar", "newMail",
    "speechDisambiguation", "speechMisrecognition", "irBegin", "irInter", "proximityConnection",
    "startupDangerousCreatures", "startupJungle", "shutdownMusica", "startupRobotz",
    "shutdownSpace", "startupGoldenEra", "shutdownUnderwater"
  ]);

  const SOUND_CATALOG = Object.freeze(Object.fromEntries([
    ...Object.entries(SOUND_GROUPS).flatMap(([group, names]) =>
      names.map(name => [name, Object.freeze({ status: "active", group })])
    ),
    ...PLACEHOLDER_SOUNDS.map(name => [name, Object.freeze({ status: "placeholder", group: "future" })])
  ]));

  function playBell(frequency, duration, delay, level) {
    playTone(frequency, frequency * 0.997, duration || 0.22, delay || 0, "sine", level || 0.075, 7600);
    playTone(frequency * 2.015, frequency * 2.008, (duration || 0.22) * 0.72, delay || 0, "sine", (level || 0.075) * 0.24, 8400);
    playTone(frequency * 3.91, frequency * 3.88, (duration || 0.22) * 0.42, (delay || 0) + 0.004, "sine", (level || 0.075) * 0.095, 9000);
  }

  function playChord(notes, duration, delay, level, waveform) {
    notes.forEach((frequency, index) => {
      playTone(frequency, frequency * 0.999, duration || 0.2, (delay || 0) + index * 0.009, waveform || "triangle", (level || 0.06) / Math.max(1, Math.sqrt(notes.length)), 5200);
    });
  }

  function playMechanicalTick(delay, pitch) {
    playStaticBurst(0.018, delay || 0, 0.045, 2900, 1500);
    playTone(pitch || 820, (pitch || 820) * 0.72, 0.032, delay || 0, "square", 0.042, 2400);
  }

  function playRingPattern(variant) {
    const patterns = {
      1: [620, 740], 2: [523, 784], 3: [698, 880], 4: [587, 784],
      5: [740, 988], 6: [659, 831], 8: [784, 988], 9: [554, 740], 10: [659, 988]
    };
    const pair = patterns[variant] || patterns[2];
    const pulse = variant % 3 === 0 ? 0.24 : 0.19;
    for (let repeat = 0; repeat < 3; repeat += 1) {
      const start = repeat * (pulse * 2 + 0.32);
      playBell(pair[0], pulse, start, 0.055);
      playBell(pair[1], pulse, start + pulse * 0.82, 0.052);
    }
  }

  function playAlarmPattern(variant) {
    const patterns = {
      1: [880, 660, 880, 660], 3: [740, 740, 587, 587],
      4: [880, 784, 880, 784], 5: [988, 784, 988, 784],
      6: [698, 880, 698, 880], 7: [784, 659, 784, 659],
      8: [932, 740, 932, 740], 10: [1046, 784, 1046, 784]
    };
    const notes = patterns[variant] || patterns[3];
    notes.forEach((frequency, index) => {
      const delay = index * (variant === 10 ? 0.16 : 0.23);
      playTone(frequency, frequency * (index % 2 ? 0.94 : 1.015), 0.13, delay, "square", 0.055, 2400);
      if (index % 2 === 0) playTone(frequency * 0.5, frequency * 0.49, 0.095, delay + 0.018, "triangle", 0.025, 900);
    });
  }

  function playNotificationPattern(kind) {
    const patterns = {
      email: [784, 988, 1174],
      message: [587, 784, 988],
      calendar: [659, 659, 880],
      gentle: [523, 659, 784]
    };
    const notes = patterns[kind] || patterns.gentle;
    notes.forEach((frequency, index) => playBell(frequency, 0.16 + index * 0.025, index * 0.085, 0.047));
  }

  function playNow(name, options) {
    const previousIntensity = activeIntensity;
    const previousSpeed = activeSpeed;
    const requestedIntensity = Number(options?.intensity);
    const requestedSpeed = Number(options?.speed);
    activeIntensity = Number.isFinite(requestedIntensity) ? Math.min(2, Math.max(0, requestedIntensity)) : 1;
    activeSpeed = Number.isFinite(requestedSpeed) ? Math.min(2.5, Math.max(0.4, requestedSpeed)) : 1;
    try {
    switch (name) {

      case "ding":
        playBell(988, 0.28, 0, 0.095);
        break;
      case "chimes":
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => playBell(frequency, 0.42, index * 0.13, 0.068));
        break;
      case "chord":
        playChord([523.25, 659.25, 783.99, 987.77], 0.54, 0, 0.075, "sine");
        break;
      case "startup":
        playTone(146.83, 293.66, 0.34, 0, "triangle", 0.055, 1600);
        playTone(293.66, 587.33, 0.38, 0.22, "sine", 0.064, 3200);
        playChord([392, 493.88, 587.33], 0.48, 0.52, 0.085, "triangle");
        playBell(783.99, 0.42, 0.76, 0.065);
        break;
      case "startupSoft":
        playTone(196, 392, 0.46, 0, "sine", 0.055, 2200);
        playBell(587.33, 0.34, 0.28, 0.055);
        playBell(783.99, 0.42, 0.55, 0.052);
        break;
      case "shutdown":
        playChord([783.99, 659.25, 523.25], 0.27, 0, 0.07, "triangle");
        playTone(392, 196, 0.52, 0.34, "sine", 0.065, 1500);
        break;
      case "shutdownSoft":
        playBell(659.25, 0.26, 0, 0.055);
        playTone(523.25, 349.23, 0.52, 0.18, "sine", 0.06, 2200);
        break;
      case "welcomeSound":
        playBell(523.25, 0.22, 0, 0.055);
        playBell(659.25, 0.24, 0.16, 0.058);
        playBell(783.99, 0.34, 0.34, 0.06);
        break;
      case "taDaaa":
        playTone(392, 587.33, 0.19, 0, "triangle", 0.07, 3400);
        playTone(523.25, 783.99, 0.2, 0.13, "triangle", 0.075, 4200);
        playChord([783.99, 987.77, 1174.66], 0.42, 0.3, 0.11, "sine");
        break;
      case "microsoftSound":
        playBell(659.25, 0.24, 0, 0.05);
        playBell(783.99, 0.28, 0.2, 0.055);
        playBell(587.33, 0.3, 0.42, 0.052);
        break;
      case "logOn":
        playTone(293.66, 440, 0.28, 0, "triangle", 0.06, 2600);
        playBell(587.33, 0.3, 0.22, 0.06);
        break;
      case "logOn2":
        playTone(261.63, 523.25, 0.3, 0, "sine", 0.055, 3200);
        playChord([523.25, 659.25, 783.99], 0.34, 0.26, 0.078, "triangle");
        break;
      case "logOnLandscape":
        playTone(220, 330, 0.34, 0, "triangle", 0.05, 2200);
        playBell(440, 0.34, 0.25, 0.055);
        playBell(659.25, 0.4, 0.53, 0.055);
        break;
      case "logOnCalligraphy":
        playBell(493.88, 0.36, 0, 0.05);
        playBell(659.25, 0.36, 0.19, 0.055);
        playBell(880, 0.48, 0.38, 0.06);
        break;
      case "logOff":
        playBell(783.99, 0.19, 0, 0.05);
        playTone(659.25, 440, 0.31, 0.14, "sine", 0.055, 2300);
        playTone(349.23, 220, 0.36, 0.34, "triangle", 0.045, 1200);
        break;
      case "ringIn":
      case "ringIn2":
        playRingPattern(2);
        break;
      case "ringOut":
        playTone(784, 622, 0.2, 0, "sine", 0.06, 3800);
        playTone(659.25, 493.88, 0.24, 0.23, "sine", 0.055, 3200);
        playTone(523.25, 392, 0.26, 0.5, "triangle", 0.05, 2400);
        break;
      case "ring1":
      case "ring2":
      case "ring3":
      case "ring4":
      case "ring5":
      case "ring6":
      case "ring8":
      case "ring9":
      case "ring10":
        playRingPattern(Number(name.slice(4)));
        break;
      case "alarm":
        playAlarmPattern(3);
        break;
      case "alarm1":
        playAlarmPattern(1);
        break;
      case "alarm3":
        playAlarmPattern(3);
        break;
      case "alarm4":
        playAlarmPattern(4);
        break;
      case "alarm5":
        playAlarmPattern(5);
        break;
      case "alarm6":
        playAlarmPattern(6);
        break;
      case "alarm7":
        playAlarmPattern(7);
        break;
      case "alarm8":
        playAlarmPattern(8);
        break;
      case "alarm10":
        playAlarmPattern(10);
        break;
      case "criticalBattery":
      case "batteryCritical":
        playTone(523.25, 392, 0.19, 0, "square", 0.065, 1300);
        playTone(392, 293.66, 0.2, 0.25, "square", 0.067, 1100);
        playTone(293.66, 196, 0.27, 0.52, "triangle", 0.075, 800);
        break;
      case "notify2":
        playNotificationPattern("gentle");
        break;
      case "hardwareConnect":
      case "hardwareConnected":
        playStaticBurst(0.025, 0, 0.035, 1500, 3500);
        playTone(330, 660, 0.18, 0.025, "triangle", 0.06, 2600);
        playBell(880, 0.2, 0.16, 0.055);
        break;
      case "hardwareRemove":
        playStaticBurst(0.035, 0, 0.04, 2600, 800);
        playTone(880, 440, 0.2, 0.025, "triangle", 0.055, 2200);
        playTone(440, 220, 0.18, 0.17, "sine", 0.05, 1200);
        break;
      case "hardwareFail":
        playStaticBurst(0.06, 0, 0.085, 1900, 420);
        playTone(280, 150, 0.23, 0.02, "sawtooth", 0.08, 900);
        break;
      case "recycle1":
      case "recycleBin1":
        playStaticBurst(0.11, 0, 0.035, 1700, 420);
        playTone(560, 350, 0.19, 0.015, "sine", 0.045, 1900);
        playTone(350, 220, 0.21, 0.13, "triangle", 0.04, 1300);
        break;
      case "recycle2":
        playTone(440, 660, 0.12, 0, "triangle", 0.05, 2400);
        playStaticBurst(0.08, 0.08, 0.03, 700, 2300);
        playBell(783.99, 0.18, 0.18, 0.05);
        break;
      case "navigationStart":
        playTone(440, 587.33, 0.075, 0, "triangle", 0.045, 3200);
        playTone(587.33, 880, 0.11, 0.07, "sine", 0.05, 4400);
        break;
      case "printComplete":
        playMechanicalTick(0, 760);
        playMechanicalTick(0.09, 980);
        playTone(587.33, 783.99, 0.16, 0.2, "triangle", 0.06, 4200);
        break;
      case "userAccountControl":
        playTone(220, 220, 0.18, 0, "triangle", 0.06, 1300);
        playTone(330, 330, 0.16, 0.19, "triangle", 0.055, 1700);
        playBell(523.25, 0.22, 0.35, 0.055);
        break;
      case "exclamation":
        playTone(880, 880, 0.085, 0, "square", 0.055, 2300);
        playTone(660, 660, 0.11, 0.12, "square", 0.06, 1900);
        break;
      case "default":
      case "defaultSound":
        playBell(659.25, 0.2, 0, 0.055);
        break;
      case "maximize":
        playTone(440, 587.33, 0.09, 0, "triangle", 0.055, 3500);
        playTone(587.33, 783.99, 0.11, 0.075, "triangle", 0.06, 4300);
        break;
      case "restore":
        playTone(783.99, 587.33, 0.12, 0, "triangle", 0.055, 3600);
        playTone(587.33, 440, 0.13, 0.095, "sine", 0.05, 2800);
        break;
      case "unlock":
        playMechanicalTick(0, 920);
        playMechanicalTick(0.075, 1260);
        playBell(880, 0.18, 0.14, 0.05);
        break;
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
      case "puppetChoiceGlitch":
        playStaticBurst(0.082, 0, 0.19, 4200, 520);
        playTone(118, 42, 0.56, 0, "sawtooth", 0.18, 980);
        playTone(1480, 240, 0.19, 0.035, "square", 0.12, 2600);
        playStaticBurst(0.05, 0.15, 0.15, 850, 3600);
        playTone(220, 72, 0.24, 0.27, "sawtooth", 0.14, 720);
        playStaticBurst(0.064, 0.34, 0.17, 3600, 260);
        playTone(920, 180, 0.22, 0.43, "square", 0.11, 2200);
        break;
      case "puppetChoiceResolve":
        playStaticBurst(0.035, 0, 0.075, 1400, 3900);
        playTone(330, 520, 0.13, 0.012, "square", 0.12, 3200);
        playTone(520, 880, 0.16, 0.105, "triangle", 0.115, 4200);
        playTone(880, 1174.66, 0.22, 0.23, "sine", 0.105, 5600);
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
    } finally {
      activeIntensity = previousIntensity;
      activeSpeed = previousSpeed;
    }
  }

  function play(name, options) {
    if (!SOUND_CATALOG[name] || SOUND_CATALOG[name].status !== "active") return false;
    const audio = getContext();
    if (!audio) return false;
    if (audio.state === "suspended") {
      audio.resume().then(() => playNow(name, options)).catch(error => {
        console.warn("Retro sound playback could not start.", error);
      });
      return true;
    }
    return playNow(name, options);
  }

  function playUi(name, options) {
    const now = performance.now();
    const limits = { tuneTick: 95, mazeStep: 75, chaserStep: 520, trapWarning: 260, hardwareConnect: 180, recycle1: 180, recycle2: 180 };
    const limit = limits[name] || 48;
    const previous = lastUiSoundAt.get(name) || 0;
    if (now - previous < limit) return false;
    lastUiSoundAt.set(name, now);
    return play(name, options);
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
      playUi(/\bmaximize\b/.test(label) ? "maximize" : /\brestore window\b/.test(label) ? "restore" : "windowOpen");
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
    list(group) {
      if (group && SOUND_GROUPS[group]) return SOUND_GROUPS[group].slice();
      if (group === "future") return PLACEHOLDER_SOUNDS.slice();
      return Object.keys(SOUND_CATALOG);
    },
    get(name) { return SOUND_CATALOG[name] || null; },
    has(name) { return Object.prototype.hasOwnProperty.call(SOUND_CATALOG, name); },
    get catalog() { return SOUND_CATALOG; },
    get placeholders() { return PLACEHOLDER_SOUNDS; },
    get available() { return Boolean(AudioContextClass); },
    get volume() { return volume; }
  });
})();