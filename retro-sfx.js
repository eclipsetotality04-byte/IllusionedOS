(() => {
  "use strict";

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let masterGain = null;
  let compressor = null;
  let volume = 0.85;
  let activeIntensity = 1;
  let activeSpeed = 1;
  let activePan = 0;
  const lastUiSoundAt = new Map();
  const countdownLastValues = new Map();
  let pendingGenericTimer = null;
  let lastPointerControl = null;
  let lastPointerAt = 0;

  const SOUND_GROUPS = Object.freeze({
    ui: ["click","windowOpen","windowClose","maximize","minimize","restore","default","defaultSound","exclamation","unlock","menuCommand","navigationStart","navigationBack","tabSwitch","toggleOn","toggleOff","formFocus","formSubmit","confirm","cancel","fileOpen","fileDelete","fileMove","dragStart","drop","searchStart","searchResult","scrollTick"],
    modern: ["modernClick","modernWindowOpen","modernWindowClose","modernWindowMinimize","modernWindowMaximize","modernWindowRestore","modernMenuCommand","modernNotification","modernConfirm","modernCancel","modernError","modernConnect","modernDisconnect","modernToggleOn","modernToggleOff","modernTabSwitch","modernFormFocus","modernFormSubmit","modernTextInput","modernTuneTick","modernNavigation","modernDragStart","modernDrop","modernStartup","modernUnlock","modernFileOpen","modernFileMove"],
    startup: ["boot","startup","startupSoft","shutdown","shutdownSoft","welcomeSound","taDaaa","microsoftSound","logOn","logOff","logOn2","logOnLandscape","logOnCalligraphy"],
    chimes: ["ding","chimes","chord","ting","frequencyEcho","recallWhite","recallBlue","recallYellow","recallRed","recallInput","recallComplete","successFanfare"],
    rings: ["ringIn","ringIn2","ringOut","ring1","ring2","ring3","ring4","ring5","ring6","ring8","ring9","ring10"],
    alarms: ["alarm","alarm1","alarm3","alarm4","alarm5","alarm6","alarm7","alarm8","alarm10","criticalBattery","batteryCritical"],
    notifications: ["notify","notify2","informationBar","balloon"],
    hardware: ["hardwareConnect","hardwareConnected","hardwareRemove","hardwareFail"],
    recycle: ["recycle1","recycleBin1","recycle2"],
    printing: ["printComplete"],
    security: ["error","userAccountControl","terminalAccept","terminalReject","keyAccept","puzzlePartial"],
    signal: ["glitchTick","glitchBurst","glitchCrash","interference","sync","seedTraceDodge"],
    choice: ["puppetChoiceGlitch","puppetChoiceResolve"],
    maze: ["mazeStart","mazeStep","chaserStep","trapWarning","trapSet","mazeClear","mazeFinalClear","mazeCaught"],
    terminal: ["terminalInput","textInput","tuneTick","enk","filePick","fileSuccess","fileReject","seedTraceCapture"],
    clock: ["countdownTick"]
  });

  const MODERN_CONTROL_ALIASES = Object.freeze({
    click:"modernClick",windowOpen:"modernWindowOpen",windowClose:"modernWindowClose",
    maximize:"modernWindowMaximize",minimize:"modernWindowMinimize",restore:"modernWindowRestore",
    menuCommand:"modernMenuCommand",navigationStart:"modernNavigation",navigationBack:"modernNavigation",
    tabSwitch:"modernTabSwitch",toggleOn:"modernToggleOn",toggleOff:"modernToggleOff",
    formFocus:"modernFormFocus",formSubmit:"modernFormSubmit",confirm:"modernConfirm",cancel:"modernCancel",
    fileOpen:"modernFileOpen",fileDelete:"modernError",fileMove:"modernFileMove",
    dragStart:"modernDragStart",drop:"modernDrop",searchStart:"modernNavigation",
    searchResult:"modernNotification",informationBar:"modernNotification",balloon:"modernNotification",
    textInput:"modernTextInput",tuneTick:"modernTuneTick",unlock:"modernUnlock"
  });

  const PLACEHOLDER_SOUNDS = Object.freeze([
    // Reference sounds with no matching IllusionedOS power, mail, speech, or device feature.
    "noSounds","shutdown1","shutdownMusica","shutdownSpace","shutdownUnderwater",
    "startupBaseball","startupDangerousCreatures","startupJungle","startupLeonardoDaVinci","startupNature",
    "startupMystery","startupRobotz","startupGoldenEra","startupSports","startupThe90sUSA","startupTravel",
    "startupUnderwater","startupUtopia","shutdownRobotz","shutdown60sUSA",
    "logOnCharacterTheme","logOffCalligraphyTheme",
    "criticalStop","lowBattery","criticalBattery","batteryCritical","popUpBlocked","popupBlocked",
    "emailNotification","notifyEmail","messagingNotification","calendarNotification","notifyCalendar","notify1","newMail","newMessage",
    "hardwareDisconnected",
    "speechDisambiguation","speechMisrecognition","speechOff","speechSleep",
    "irBegin","irEnd","irInter","proximityConnection","proximityNotification",
    "blip1",
    // System sound families not currently used by this site.
    "startup","startupSoft","shutdown","shutdownSoft","welcomeSound","taDaaa","microsoftSound","logOff",
    "logOn2","logOnLandscape","logOnCalligraphy","ding","chimes","chord",
    "ringIn","ringIn2","ringOut","ringOut1","ringOut2","ring1","ring2","ring3","ring4","ring5","ring6","ring8","ring9","ring10",
    "alarm","alarm1","alarm2","alarm3","alarm4","alarm5","alarm6","alarm7","alarm8","alarm9","alarm10",
    "notify","notify2","hardwareConnected","hardwareRemove","printComplete","userAccountControl",
    "default","defaultSound","glitchTick","searchResult","scrollTick"
  ]);

  const SOUND_CATALOG = Object.freeze(Object.fromEntries([
    ...Object.entries(SOUND_GROUPS).flatMap(([group,names]) => names.map(name => [name,Object.freeze({status:"active",group})])),
    ...PLACEHOLDER_SOUNDS.map(name => [name,Object.freeze({status:"placeholder",group:"future"})])
  ]));

  function getContext() {
    if (!AudioContextClass) return null;
    if (!context || context.state === "closed") {
      try {
        context = new AudioContextClass({latencyHint:"interactive"});
        masterGain = context.createGain();
        masterGain.gain.value = volume;
        let output = masterGain;
        if (typeof context.createDynamicsCompressor === "function") {
          compressor = context.createDynamicsCompressor();
          compressor.threshold.setValueAtTime(-14,context.currentTime);
          compressor.knee.setValueAtTime(10,context.currentTime);
          compressor.ratio.setValueAtTime(3,context.currentTime);
          compressor.attack.setValueAtTime(0.006,context.currentTime);
          compressor.release.setValueAtTime(0.14,context.currentTime);
          masterGain.connect(compressor);
          output = compressor;
        }
        output.connect(context.destination);
      } catch (error) {
        console.warn("IllusionedOS sound engine unavailable.",error);
        context = null; masterGain = null; compressor = null;
        return null;
      }
    }
    return context;
  }

  function connectPan(node,audio,pan) {
    if (pan && typeof audio.createStereoPanner === "function") {
      const panner=audio.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1,Math.min(1,pan+activePan)),audio.currentTime);
      node.connect(panner); panner.connect(masterGain);
    } else {
      node.connect(masterGain);
    }
  }

  function envelope(gain,start,duration,peak,attack,release) {
    const safePeak=Math.min(0.46,Math.max(0.0002,peak*activeIntensity*2.15));
    const a=Math.max(0.003,Math.min(attack||0.008,duration*0.45));
    const r=Math.max(a+0.004,duration-(release||0.025));
    gain.gain.setValueAtTime(0.0001,start);
    gain.gain.exponentialRampToValueAtTime(safePeak,start+a);
    gain.gain.setValueAtTime(safePeak,start+r);
    gain.gain.exponentialRampToValueAtTime(0.0001,start+duration);
  }

  function playTone(frequency,endFrequency,duration,delay,waveform,level,filterFrequency,options) {
    const audio=getContext(); if(!audio||!masterGain)return;
    const opts=options||{};
    const start=audio.currentTime+Math.max(0,delay||0)*activeSpeed;
    const length=Math.max(0.025,(duration||0.1)*activeSpeed);
    const oscillator=audio.createOscillator();
    const gain=audio.createGain();
    oscillator.type=waveform||"sine";
    oscillator.frequency.setValueAtTime(Math.max(25,frequency),start);
    if(endFrequency&&endFrequency!==frequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(25,endFrequency),start+length);
    let last=oscillator;
    if(filterFrequency) {
      const filter=audio.createBiquadFilter();
      filter.type=opts.filterType||"lowpass";
      filter.frequency.setValueAtTime(filterFrequency,start);
      if(opts.filterEnd)filter.frequency.exponentialRampToValueAtTime(Math.max(80,opts.filterEnd),start+length);
      if(filter.Q)filter.Q.setValueAtTime(opts.q||0.8,start);
      oscillator.connect(filter); last=filter;
    }
    envelope(gain,start,length,(level||0.1),opts.attack||0.008,opts.release||0.025);
    last.connect(gain); connectPan(gain,audio,opts.pan||0);
    oscillator.start(start); oscillator.stop(start+length+0.02);
  }

  function makeNoiseBuffer(audio,duration,flavor) {
    const length=Math.max(1,Math.floor(audio.sampleRate*duration));
    const buffer=audio.createBuffer(1,length,audio.sampleRate);
    const samples=buffer.getChannelData(0);
    let last=0;
    for(let i=0;i<length;i++) {
      const white=Math.random()*2-1;
      if(flavor==="soft") {last=last*0.78+white*0.22;samples[i]=last;}
      else if(flavor==="grain") {samples[i]=Math.round(white*5)/5;}
      else if(flavor==="crackle") {samples[i]=Math.random()<0.16?white*1.4:white*0.22;}
      else samples[i]=white*(0.68+Math.random()*0.32);
    }
    return buffer;
  }

  function playNoise(duration,delay,level,fromFrequency,toFrequency,options) {
    const audio=getContext(); if(!audio||!masterGain)return;
    const opts=options||{};
    const length=Math.max(0.018,duration*activeSpeed);
    const start=audio.currentTime+Math.max(0,delay||0)*activeSpeed;
    const source=audio.createBufferSource();
    const filter=audio.createBiquadFilter();
    const gain=audio.createGain();
    source.buffer=makeNoiseBuffer(audio,length,opts.flavor);
    filter.type=opts.type||"bandpass";
    filter.Q.setValueAtTime(opts.q||1.1,start);
    filter.frequency.setValueAtTime(Math.max(80,fromFrequency||1800),start);
    if(toFrequency)filter.frequency.exponentialRampToValueAtTime(Math.max(80,toFrequency),start+length);
    envelope(gain,start,length,level||0.1,opts.attack||0.004,opts.release||0.02);
    source.connect(filter);filter.connect(gain);connectPan(gain,audio,opts.pan||0);
    source.start(start);source.stop(start+length+0.015);
  }

  function playMetalStrike(delay,pitch,level,pan) {
    const f=pitch||620, v=level||0.12;
    playTone(f,f*0.985,0.34,delay||0,"sine",v,7800,{release:0.12,pan:pan||0});
    playTone(f*1.49,f*1.46,0.23,(delay||0)+0.003,"sine",v*0.42,8200,{release:0.09,pan:(pan||0)-0.08});
    playTone(f*2.37,f*2.31,0.14,(delay||0)+0.008,"triangle",v*0.2,9000,{release:0.06,pan:(pan||0)+0.08});
    playNoise(0.022,delay||0,v*0.34,6200,2200,{type:"highpass",q:0.7,flavor:"crackle",pan:pan||0});
  }

  function playWoodKnock(delay,pitch,level,pan) {
    const f=pitch||210,v=level||0.12;
    playNoise(0.026,delay||0,v*0.5,1700,550,{type:"bandpass",q:2.2,flavor:"crackle",pan:pan||0});
    playTone(f,f*0.62,0.11,delay||0,"triangle",v,900,{release:0.035,pan:pan||0});
    playTone(f*2.25,f*1.6,0.046,(delay||0)+0.006,"sine",v*0.22,3200,{release:0.02,pan:pan||0});
  }

  function playThud(delay,pitch,level) {
    const f=pitch||90,v=level||0.16;
    playNoise(0.12,delay||0,v*0.42,240,120,{type:"lowpass",q:0.8,flavor:"soft"});
    playTone(f,f*0.48,0.24,delay||0,"sine",v,420,{release:0.08});
    playTone(f*2.6,f*1.1,0.055,(delay||0)+0.006,"triangle",v*0.22,1200,{release:0.02});
  }

  function playWhoosh(delay,duration,level,direction,pan) {
    const d=duration||0.32,rev=direction||1;
    playNoise(d,delay||0,level||0.1,rev>0?420:6800,rev>0?6800:420,{type:"bandpass",q:0.65,flavor:"soft",attack:0.035,release:0.04,pan:pan||0});
    playTone(rev>0?180:720,rev>0?620:140,d,delay||0,"sine",(level||0.1)*0.34,1500,{filterType:"lowpass",release:0.035,pan:pan||0});
  }

  function playPluck(delay,pitch,level,style,pan) {
    const f=pitch||440,v=level||0.12;
    const wave=style==="wire"?"sawtooth":style==="soft"?"sine":"triangle";
    playTone(f,f*(style==="wire"?0.72:0.91),0.19,delay||0,wave,v,style==="wire"?2200:5200,{release:0.075,pan:pan||0});
    playTone(f*2.03,f*1.71,0.085,(delay||0)+0.004,"sine",v*0.28,7000,{release:0.035,pan:pan||0});
    if(style==="wood")playNoise(0.014,delay||0,v*0.28,3600,1500,{type:"highpass",q:1.2,flavor:"crackle",pan:pan||0});
  }

  function playBell(frequency,duration,delay,level,shape) {
    const f=frequency||600,d=duration||0.22,v=level||0.1;
    const ratios=shape==="glass"?[1,2.71,4.13]:shape==="hollow"?[1,1.48,2.03]:[1,2.01,3.87];
    const levels=[v,v*0.31,v*0.11];
    ratios.forEach((ratio,i)=>playTone(f*ratio,f*ratio*0.997,d*(1-i*0.19),delay||0,"sine",levels[i],9000,{release:d*0.55,pan:(i-1)*0.06}));
  }

  function playBuzz(frequency,duration,delay,level,shape) {
    const f=frequency||180,d=duration||0.18,v=level||0.14;
    playTone(f,f*(shape==="down"?0.54:shape==="up"?1.34:0.92),d,delay||0,shape==="rough"?"sawtooth":"square",v,shape==="rough"?1250:1900,{release:0.04,filterType:"lowpass"});
    playTone(f*1.98,f*1.3,d*0.64,(delay||0)+0.006,"triangle",v*0.28,3200,{release:0.035});
  }

  function playPulses(frequencies,pattern,level,waveform,baseDelay) {
    const step=pattern||[0.11,0.12,0.3];
    let time=baseDelay||0;
    frequencies.forEach((f,i)=>{
      playTone(f,f*(i%2?0.86:1.02),step[i%step.length],time,waveform||"square",level||0.12,2600,{release:0.025,pan:(i%2?0.17:-0.17)});
      time+=step[i%step.length]+(i%2?0.075:0.045);
    });
  }

  function playGlitchBurst(variant,baseDelay,level) {
    const v=level||0.18,offset=baseDelay||0;
    const sets={
      tick:[[0.028,3100,500],[0.018,500,5200]],
      burst:[[0.055,4400,380],[0.034,700,5100],[0.07,2800,160],[0.022,900,5900]],
      crash:[[0.12,1300,100],[0.055,420,5700],[0.16,5200,100],[0.045,600,3600],[0.09,3600,140]],
      shred:[[0.042,4800,600],[0.022,500,5800],[0.06,2200,180],[0.028,700,4600],[0.085,5400,240],[0.024,330,3200]]
    };
    const parts=sets[variant]||sets.burst;
    let t=offset;
    parts.forEach((p,i)=>{
      playNoise(p[0],t,v*(0.7+(i%3)*0.18),p[1],p[2],{type:"bandpass",q:1.8,flavor:i%2?"grain":"crackle",pan:(i%2?0.62:-0.62)});
      t+=p[0]*0.82+(i%2?0.022:0.009);
    });
    if(variant==="crash") {
      playThud(offset,58,v*1.05);
      playBuzz(92,0.42,offset+0.02,v*0.62,"down");
    } else if(variant==="shred") {
      playBuzz(210,0.31,offset+0.04,v*0.55,"rough");
      playTone(1700,110,0.27,offset+0.17,"sawtooth",v*0.32,2100,{filterType:"bandpass",filterEnd:320});
    } else if(variant==="burst") {
      playTone(310,58,0.36,offset,"sawtooth",v*0.56,980,{filterType:"lowpass",filterEnd:420});
      playTone(2200,240,0.16,offset+0.08,"square",v*0.24,2600,{filterType:"bandpass"});
    } else {
      playTone(680,130,0.12,offset,"sawtooth",v*0.36,1800);
    }
  }

  function playRingPattern(variant) {
    switch(variant) {
      case 1:
        playBuzz(520,0.22,0,0.13,"rough");playBuzz(690,0.2,0.34,0.13,"rough");playNoise(0.06,0.55,0.06,2800,600,{type:"bandpass",flavor:"crackle"});break;
      case 2:
        playMetalStrike(0,540,0.15,-0.25);playMetalStrike(0.38,810,0.12,0.25);playMetalStrike(1.12,540,0.15,-0.25);playMetalStrike(1.5,810,0.12,0.25);break;
      case 3:
        [0,0.24,0.68,0.92].forEach((t,i)=>playPluck(t,[880,1174,988,1318][i],0.13,"wire",i%2?0.45:-0.45));break;
      case 4:
        playWoodKnock(0,185,0.16,-0.2);playWoodKnock(0.21,245,0.14,0.2);playWoodKnock(0.85,185,0.16,-0.2);playWoodKnock(1.06,245,0.14,0.2);break;
      case 5:
        [0,0.21,0.63,0.84].forEach((t,i)=>playBell([740,622,831,698][i],0.26,t,0.11,"glass"));break;
      case 6:
        playBuzz(148,0.34,0,0.16,"rough");playNoise(0.11,0.37,0.07,900,2700,{type:"bandpass",flavor:"grain"});playBuzz(185,0.29,0.66,0.15,"rough");break;
      case 8:
        [0,0.1,0.2,0.58,0.68,0.78].forEach((t,i)=>playPluck(t,[659,784,988,587,740,880][i],0.105,"soft",i%2?0.2:-0.2));break;
      case 9:
        playWoodKnock(0,138,0.17);playBell(932,0.35,0.15,0.105,"hollow");playWoodKnock(0.72,165,0.16);playBell(784,0.34,0.87,0.10,"hollow");break;
      case 10:
        playBuzz(410,0.15,0,0.12,"rough");playBuzz(610,0.15,0.2,0.12,"rough");playBuzz(820,0.15,0.4,0.12,"rough");playNoise(0.12,0.66,0.06,3900,900,{type:"highpass"});break;
      default:
        playRingPattern(2);
    }
  }

  function playAlarmPattern(variant) {
    switch(variant) {
      case 1:
        playPulses([920,640,920,640,920,640],[0.075,0.075],0.15,"square");break;
      case 3:
        playPulses([510,510,330,510,510,330],[0.09,0.09,0.16],0.14,"sawtooth");break;
      case 4:
        playBuzz(118,0.34,0,0.19,"down");playBuzz(154,0.25,0.43,0.16,"down");playThud(0.82,72,0.12);break;
      case 5:
        playPulses([1480,1220,980,1480,1220,980],[0.065,0.065],0.11,"triangle");break;
      case 6:
        playNoise(0.09,0,0.12,2600,750,{type:"bandpass",flavor:"crackle"});playNoise(0.09,0.18,0.12,2600,750,{type:"bandpass",flavor:"crackle"});playBuzz(240,0.21,0.39,0.15,"rough");playNoise(0.09,0.69,0.12,2600,750,{type:"bandpass",flavor:"crackle"});break;
      case 7:
        playBell(1046,0.16,0,0.13,"glass");playThud(0.22,95,0.12);playBell(880,0.16,0.5,0.13,"glass");playThud(0.72,95,0.12);break;
      case 8:
        playBuzz(260,0.45,0,0.13,"up");playBuzz(390,0.45,0.48,0.13,"down");playBuzz(260,0.45,0.96,0.13,"up");break;
      case 10:
        playGlitchBurst("burst",0,0.12);playBuzz(76,0.56,0.12,0.18,"rough");playPulses([1200,560,1200,560],[0.08,0.12],0.1,"square",0.55);break;
      default:
        playAlarmPattern(3);
    }
  }

  function playStartup() {
    playWhoosh(0,0.72,0.12,1,-0.2);
    playTone(92,184,0.8,0,"sine",0.11,460,{release:0.25});
    playPluck(0.34,392,0.1,"soft",-0.15);
    playMetalStrike(0.68,650,0.1,0.22);
    playTone(260,520,0.55,0.78,"triangle",0.1,2400,{release:0.2});
  }

  function playShutdown() {
    playWhoosh(0,0.82,0.13,-1,0.1);
    playTone(390,82,0.9,0,"sine",0.13,880,{release:0.34});
    playThud(0.54,68,0.1);
  }

  function playNotification(kind) {
    if(kind==="mail") {
      playNoise(0.08,0,0.055,1800,600,{type:"bandpass",flavor:"soft"});
      playBell(932,0.2,0.06,0.1,"glass");
    } else if(kind==="message") {
      playPluck(0,740,0.11,"soft",-0.15);playPluck(0.13,988,0.12,"soft",0.15);
    } else {
      playWoodKnock(0,215,0.09);playBell(784,0.24,0.12,0.085,"hollow");
    }
  }

  function playModernCue(name) {
    // Original synthesized OS-style cues: glassy tones and soft envelopes,
    // rather than reusing legacy mechanical transients.
    switch(name) {
      case "modernClick": playTone(820,680,0.038,0,"sine",0.05,5200,{attack:0.003,release:0.018});break;
      case "modernWindowOpen":
        playWhoosh(0,0.19,0.065,1,-0.16);playTone(620,940,0.16,0.025,"sine",0.055,4800,{release:0.065});playBell(1174,0.18,0.105,0.035,"glass");break;
      case "modernWindowClose":
        playTone(920,590,0.13,0,"sine",0.052,4200,{release:0.06});playWhoosh(0.025,0.16,0.035,-1,0.12);break;
      case "modernWindowMinimize":
        playWhoosh(0,0.15,0.055,-1,-0.12);playTone(520,330,0.12,0.015,"sine",0.05,3100,{release:0.055});break;
      case "modernWindowMaximize":
        playWhoosh(0,0.18,0.06,1,0.12);playTone(430,760,0.14,0.025,"sine",0.052,3800,{release:0.06});break;
      case "modernWindowRestore":
        playTone(740,520,0.09,0,"sine",0.04,4200,{release:0.04});playTone(520,760,0.11,0.075,"sine",0.045,4500,{release:0.05});break;
      case "modernMenuCommand":
        playPluck(0,587,0.06,"soft",-0.08);playPluck(0.055,880,0.05,"soft",0.1);break;
      case "modernNotification":
        playBell(880,0.2,0,0.045,"glass");playBell(1174,0.24,0.105,0.052,"glass");break;
      case "modernConfirm":
        playTone(523,659,0.13,0,"sine",0.055,4400,{release:0.05});playTone(659,880,0.15,0.105,"sine",0.058,5200,{release:0.065});playBell(1174,0.2,0.22,0.04,"glass");break;
      case "modernCancel":
        playTone(660,440,0.14,0,"sine",0.048,3200,{release:0.07});playWhoosh(0.035,0.13,0.025,-1);break;
      case "modernError":
        playTone(390,310,0.14,0,"sine",0.065,1900,{release:0.065});playTone(310,245,0.13,0.105,"triangle",0.052,1500,{release:0.06});break;
      case "modernConnect":
        playTone(520,780,0.13,0,"sine",0.052,4300,{release:0.05});playTone(780,1040,0.15,0.1,"sine",0.055,5100,{release:0.06});playBell(1318,0.19,0.2,0.035,"glass");break;
      case "modernDisconnect":
        playTone(1040,780,0.12,0,"sine",0.05,4400,{release:0.05});playTone(780,520,0.16,0.095,"sine",0.05,3600,{release:0.08});break;
      case "modernToggleOn":
        playTone(570,850,0.075,0,"sine",0.045,4800,{release:0.03});playTone(850,1010,0.075,0.06,"sine",0.04,5200,{release:0.03});break;
      case "modernToggleOff": playTone(790,570,0.1,0,"sine",0.045,3900,{release:0.045});break;
      case "modernTabSwitch": playTone(690,830,0.055,0,"sine",0.038,4600,{release:0.022});break;
      case "modernFormFocus": playTone(680,760,0.045,0,"sine",0.026,4800,{attack:0.003,release:0.018});break;
      case "modernFormSubmit":
        playWhoosh(0,0.13,0.035,1);playTone(520,780,0.12,0.025,"sine",0.045,4100,{release:0.05});break;
      case "modernTextInput": playTone(1040,860,0.023,0,"sine",0.024,5100,{attack:0.002,release:0.012});break;
      case "modernTuneTick": playTone(1320,1040,0.027,0,"sine",0.032,5600,{attack:0.002,release:0.012});break;
      case "modernNavigation":
        playWhoosh(0,0.17,0.045,1,0.1);playTone(490,740,0.12,0.045,"sine",0.04,3900,{release:0.05});break;
      case "modernDragStart": playTone(420,520,0.065,0,"sine",0.04,2600,{release:0.03});break;
      case "modernDrop": playTone(620,420,0.07,0,"sine",0.047,2500,{release:0.035});break;
      case "modernStartup":
        playWhoosh(0,0.38,0.055,1,-0.12);playTone(196,392,0.42,0,"sine",0.045,1600,{release:0.15});playBell(523,0.28,0.18,0.04,"glass");playBell(784,0.34,0.37,0.045,"glass");break;
      case "modernUnlock":
        playTone(494,659,0.11,0,"sine",0.045,3700,{release:0.045});playTone(659,988,0.15,0.09,"sine",0.05,4900,{release:0.06});break;
      case "modernFileOpen":
        playWhoosh(0,0.12,0.04,1,-0.1);playTone(540,820,0.12,0.035,"sine",0.045,3900,{release:0.05});break;
      case "modernFileMove":
        playWhoosh(0,0.14,0.04,1,-0.18);playTone(620,520,0.09,0.08,"sine",0.04,3300,{release:0.04});break;
    }
  }

  function playNow(name,options) {
    const oldIntensity=activeIntensity,oldSpeed=activeSpeed,oldPan=activePan;
    const opts=options||{};
    activeIntensity=Number.isFinite(Number(opts.intensity))?Math.max(0,Math.min(1.6,Number(opts.intensity))):1;
    activeSpeed=Number.isFinite(Number(opts.speed))?Math.max(0.55,Math.min(1.8,Number(opts.speed))):1;
    activePan=Number.isFinite(Number(opts.pan))?Math.max(-1,Math.min(1,Number(opts.pan))):0;
    try {
      switch(name) {
        case "modernClick": case "modernWindowOpen": case "modernWindowClose":
        case "modernWindowMinimize": case "modernWindowMaximize": case "modernWindowRestore":
        case "modernMenuCommand": case "modernNotification": case "modernConfirm":
        case "modernCancel": case "modernError": case "modernConnect": case "modernDisconnect":
        case "modernToggleOn": case "modernToggleOff": case "modernTabSwitch":
        case "modernFormFocus": case "modernFormSubmit": case "modernTextInput":
        case "modernTuneTick": case "modernNavigation": case "modernDragStart":
        case "modernDrop": case "modernStartup": case "modernUnlock": case "modernFileOpen":
        case "modernFileMove":
          playModernCue(name);break;
        case "click":
          playWoodKnock(0,245,0.13);playNoise(0.014,0.004,0.055,5200,2400,{type:"highpass",q:1.1,flavor:"crackle"});break;
        case "menuCommand":
          playWoodKnock(0,185,0.095);playPluck(0.038,655,0.075,"wire",0.12);playNoise(0.028,0.07,0.035,2400,4800,{type:"bandpass",q:1.1,flavor:"soft"});break;
        case "minimize":
          playWhoosh(0,0.27,0.105,-1,-0.18);playThud(0.2,62,0.105);playWoodKnock(0.225,112,0.055);break;
        case "informationBar":
          playWoodKnock(0,245,0.075);playBell(784,0.19,0.035,0.07,"hollow");playTone(440,690,0.14,0.09,"sine",0.05,3600);break;
        case "balloon":
          playNoise(0.045,0,0.065,1250,3600,{type:"bandpass",q:1.25,flavor:"soft"});
          playPluck(0.035,620,0.075,"soft");
          playBell(988,0.26,0.095,0.07,"hollow");break;
        case "windowOpen":
          playWhoosh(0,0.24,0.115,1,-0.25);playWoodKnock(0.08,205,0.09);playMetalStrike(0.19,760,0.095,0.2);break;
        case "windowClose":
          playWhoosh(0,0.19,0.095,-1,0.18);playThud(0.105,88,0.15);playWoodKnock(0.13,170,0.08);break;
        case "maximize":
          playWhoosh(0,0.38,0.11,1,0.1);playMetalStrike(0.31,890,0.09);break;
        case "restore":
          playWhoosh(0,0.28,0.095,-1,-0.1);playWoodKnock(0.19,185,0.1);break;
        case "default": case "defaultSound":
          playMetalStrike(0,705,0.12);break;
        case "exclamation":
          playBuzz(370,0.17,0,0.15,"rough");playNoise(0.05,0.2,0.1,3000,800,{type:"bandpass",flavor:"crackle"});break;
        case "unlock":
          playWoodKnock(0,165,0.12);playWoodKnock(0.11,235,0.11);playMetalStrike(0.23,945,0.1);break;
        case "navigationStart":
          playWhoosh(0,0.25,0.11,1,0.28);playPluck(0.18,920,0.09,"wire",0.15);break;
        case "navigationBack":
          playWhoosh(0,0.23,0.095,-1,-0.2);playPluck(0.13,520,0.08,"soft",-0.1);break;
        case "tabSwitch":
          playWoodKnock(0,265,0.08);playPluck(0.045,840,0.075,"wire",0.2);break;
        case "toggleOn":
          playWoodKnock(0,300,0.09);playPluck(0.065,660,0.085,"soft");break;
        case "toggleOff":
          playWoodKnock(0,230,0.09);playTone(520,330,0.11,0.05,"triangle",0.075,1900);break;
        case "formFocus":
          playPluck(0,640,0.047,"soft");break;
        case "formSubmit":
          playWoodKnock(0,170,0.12);playWhoosh(0.04,0.19,0.075,1);break;
        case "confirm":
          playPluck(0,523,0.11,"wood");playMetalStrike(0.1,790,0.1);playPluck(0.21,1040,0.085,"soft");break;
        case "cancel":
          playWoodKnock(0,200,0.12);playTone(420,245,0.24,0.055,"triangle",0.085,1700,{release:0.08});break;
        case "fileOpen":
          playWoodKnock(0,185,0.11);playNoise(0.1,0.04,0.065,1200,4300,{type:"bandpass",flavor:"soft"});playMetalStrike(0.14,530,0.07);break;
        case "fileDelete":
          playNoise(0.19,0,0.12,3300,380,{type:"bandpass",q:1.6,flavor:"grain"});playThud(0.15,75,0.12);break;
        case "fileMove":
          playWhoosh(0,0.21,0.08,1,-0.2);playWoodKnock(0.2,165,0.11,0.2);break;
        case "dragStart":
          playWoodKnock(0,195,0.08);break;
        case "drop":
          playThud(0,105,0.09);playNoise(0.025,0,0.045,2200,800,{type:"bandpass",flavor:"crackle"});break;
        case "searchStart":
          playWhoosh(0,0.34,0.06,1);playTone(330,990,0.32,0,"sine",0.07,2400);break;
        case "searchResult":
          playMetalStrike(0,845,0.09);playPluck(0.12,1120,0.075,"soft");break;
        case "scrollTick":
          playNoise(0.013,0,0.04,4300,2200,{type:"highpass",flavor:"crackle"});break;
        case "boot":
          playThud(0,58,0.13);playWhoosh(0.12,0.48,0.1,1);playBuzz(170,0.34,0.25,0.07,"up");break;
        case "startup": playStartup();break;
        case "startupSoft":
          playWhoosh(0,0.72,0.065,1);playBell(554,0.45,0.37,0.075,"glass");playBell(831,0.5,0.73,0.07,"glass");break;
        case "shutdown": playShutdown();break;
        case "shutdownSoft":
          playTone(440,130,0.72,0,"sine",0.08,1200,{release:0.22});playWhoosh(0.18,0.5,0.055,-1);break;
        case "welcomeSound":
          playWoodKnock(0,180,0.075);playBell(660,0.23,0.11,0.09,"hollow");playBell(880,0.3,0.34,0.085,"glass");break;
        case "taDaaa":
          playBuzz(240,0.19,0,0.08,"up");playPluck(0.14,660,0.12,"wire");playMetalStrike(0.32,990,0.12);playBell(1320,0.44,0.55,0.095,"glass");break;
        case "microsoftSound":
          playTone(174,220,0.44,0,"sine",0.07,900);playPluck(0.17,466,0.08,"soft");playPluck(0.4,622,0.09,"wood");break;
        case "logOn":
          playWhoosh(0,0.28,0.065,1);playWoodKnock(0.22,165,0.08);playBell(698,0.31,0.31,0.085,"glass");break;
        case "logOff":
          playBell(698,0.2,0,0.075,"hollow");playWhoosh(0.14,0.48,0.08,-1);playTone(310,105,0.56,0.15,"sine",0.075,950);break;
        case "logOn2":
          playThud(0,76,0.09);playPluck(0.11,392,0.09,"wood");playPluck(0.3,587,0.1,"wood");playMetalStrike(0.48,784,0.08);break;
        case "logOnLandscape":
          playWhoosh(0,0.5,0.07,1,-0.45);playTone(220,440,0.52,0.05,"triangle",0.08,1500,{pan:-0.2});playMetalStrike(0.49,660,0.08,0.3);break;
        case "logOnCalligraphy":
          playNoise(0.28,0,0.055,5400,1800,{type:"bandpass",flavor:"soft"});playMetalStrike(0.17,520,0.085,-0.2);playMetalStrike(0.47,780,0.085,0.2);break;
        case "ding": playMetalStrike(0,980,0.14);break;
        case "chimes":
          playBell(523,0.52,0,0.09,"glass");playBell(698,0.52,0.16,0.085,"glass");playBell(880,0.6,0.34,0.085,"glass");playBell(1174,0.72,0.54,0.09,"glass");break;
        case "chord":
          playTone(196,196,0.66,0,"sawtooth",0.045,650,{release:0.2});playTone(293.66,293.66,0.66,0,"triangle",0.07,1300,{release:0.2});playTone(392,392,0.66,0,"sine",0.08,2300,{release:0.2});playTone(587,587,0.58,0,"sine",0.055,3900,{release:0.2});break;
        case "ting": playBell(1420,0.21,0,0.14,"glass");break;
        case "frequencyEcho":
          playTone(260,980,0.27,0,"sine",0.1,2600,{filterEnd:5900});playNoise(0.14,0.12,0.045,1800,5200,{type:"bandpass",flavor:"soft"});break;
        case "recallWhite":
          playBell(1174,0.2,0,0.115,"glass");playNoise(0.08,0,0.03,5900,2800,{type:"highpass"});break;
        case "recallBlue":
          playTone(660,420,0.24,0,"sine",0.11,2100,{release:0.09});playNoise(0.085,0,0.05,1800,420,{type:"lowpass",flavor:"soft"});break;
        case "recallYellow":
          playWoodKnock(0,295,0.12);playPluck(0.035,740,0.085,"wood");break;
        case "recallRed":
          playBuzz(190,0.2,0,0.12,"rough");playThud(0.07,80,0.06);break;
        case "recallInput":
          playWoodKnock(0,320,0.07);playPluck(0.035,920,0.075,"wire");break;
        case "recallComplete":
          playWoodKnock(0,145,0.09);playPluck(0.12,494,0.085,"wood");playPluck(0.25,659,0.095,"wood");playMetalStrike(0.41,988,0.09);playBell(1318,0.5,0.57,0.085,"glass");break;
        case "successFanfare":
          playThud(0,70,0.065);playBuzz(220,0.26,0.03,0.06,"up");playMetalStrike(0.22,587,0.1);playMetalStrike(0.39,784,0.105);playBell(1174,0.58,0.6,0.1,"glass");break;
        case "ringIn": playRingPattern(2);break;
        case "ringIn2": playRingPattern(5);break;
        case "ringOut": playRingPattern(1);playWhoosh(1.2,0.42,0.06,-1);break;
        case "ring1": playRingPattern(1);break;
        case "ring2": playRingPattern(2);break;
        case "ring3": playRingPattern(3);break;
        case "ring4": playRingPattern(4);break;
        case "ring5": playRingPattern(5);break;
        case "ring6": playRingPattern(6);break;
        case "ring8": playRingPattern(8);break;
        case "ring9": playRingPattern(9);break;
        case "ring10": playRingPattern(10);break;
        case "alarm":
          playBuzz(310,0.18,0,0.12,"rough");playBuzz(240,0.18,0.25,0.12,"rough");playBell(784,0.3,0.54,0.07,"hollow");break;
        case "alarm1": playAlarmPattern(1);break;
        case "alarm3": playAlarmPattern(3);break;
        case "alarm4": playAlarmPattern(4);break;
        case "alarm5": playAlarmPattern(5);break;
        case "alarm6": playAlarmPattern(6);break;
        case "alarm7": playAlarmPattern(7);break;
        case "alarm8": playAlarmPattern(8);break;
        case "alarm10": playAlarmPattern(10);break;
        case "criticalBattery":
          playBuzz(172,0.2,0,0.16,"down");playBuzz(172,0.2,0.28,0.15,"down");playBuzz(118,0.32,0.59,0.16,"rough");break;
        case "batteryCritical":
          playTone(98,52,0.72,0,"sine",0.14,480,{release:0.22});playNoise(0.22,0.06,0.11,560,130,{type:"lowpass",flavor:"soft"});playPulses([440,290,440],[0.1,0.12],0.11,"square",0.78);break;
        case "notify": playNotification("message");break;
        case "notify2": playNotification("calendar");break;
        case "hardwareConnect":
          playNoise(0.055,0,0.11,5100,1300,{type:"bandpass",q:2.2,flavor:"crackle"});playMetalStrike(0.035,840,0.085);playPluck(0.18,600,0.085,"wire");break;
        case "hardwareConnected":
          playWoodKnock(0,155,0.095);playBell(1046,0.25,0.09,0.09,"glass");break;
        case "hardwareRemove":
          playNoise(0.05,0,0.09,1200,5400,{type:"bandpass",flavor:"crackle"});playTone(850,220,0.25,0.04,"triangle",0.09,2600);playWoodKnock(0.26,180,0.07);break;
        case "hardwareFail":
          playGlitchBurst("tick",0,0.12);playBuzz(155,0.33,0.04,0.18,"rough");break;
        case "recycle1":
          playNoise(0.32,0,0.13,4600,420,{type:"bandpass",q:0.8,flavor:"grain"});playThud(0.26,65,0.12);break;
        case "recycleBin1":
          playWhoosh(0,0.16,0.055,-1,-0.12);playWoodKnock(0.105,132,0.105,0.12);playMetalStrike(0.22,420,0.06,0.18);break;
        case "recycle2":
          playNoise(0.16,0,0.085,2300,620,{type:"lowpass",flavor:"soft"});playWoodKnock(0.12,130,0.1);playMetalStrike(0.22,520,0.07);break;
        case "printComplete":
          playWoodKnock(0,135,0.13);playNoise(0.24,0.05,0.08,3400,650,{type:"bandpass",flavor:"soft"});playWoodKnock(0.36,180,0.1);playMetalStrike(0.5,740,0.06);break;
        case "userAccountControl":
          playThud(0,75,0.11);playBuzz(220,0.17,0.14,0.075,"rough");playBell(510,0.23,0.34,0.08,"hollow");break;
        case "error":
          playBuzz(215,0.25,0,0.18,"down");playThud(0.17,65,0.095);break;
        case "terminalAccept":
          playWoodKnock(0,170,0.075);playPluck(0.07,740,0.09,"wire");playMetalStrike(0.19,920,0.08);break;
        case "terminalReject":
          playBuzz(175,0.19,0,0.13,"rough");playWoodKnock(0.13,110,0.1);break;
        case "keyAccept":
          playWoodKnock(0,175,0.1);playPluck(0.1,880,0.09,"wood");playPluck(0.2,1174,0.095,"soft");break;
        case "puzzlePartial":
          playPluck(0,620,0.075,"soft");playBuzz(120,0.14,0.12,0.085,"down");break;
        case "glitchTick": playGlitchBurst("tick",0,0.16);break;
        case "glitchBurst": playGlitchBurst("burst",0,0.18);break;
        case "glitchCrash": playGlitchBurst("crash",0,0.22);break;
        case "interference":
          playGlitchBurst("shred",0,0.12);playTone(80,420,0.5,0.02,"sawtooth",0.09,1300,{filterEnd:420});break;
        case "sync":
          playNoise(0.18,0,0.055,320,5600,{type:"bandpass",flavor:"soft"});playTone(180,720,0.34,0,"sine",0.095,2600,{filterEnd:5200});playPluck(0.29,980,0.075,"soft");break;
        case "puppetChoiceGlitch":
          playGlitchBurst("shred",0,0.23);playBuzz(66,0.65,0.02,0.19,"rough");playTone(2100,115,0.42,0.05,"sawtooth",0.12,2500,{filterType:"bandpass",filterEnd:420});playGlitchBurst("burst",0.28,0.14);break;
        case "puppetChoiceResolve":
          playWhoosh(0,0.22,0.1,1,0.2);playWoodKnock(0.11,165,0.09);playPluck(0.22,520,0.095,"wire");playMetalStrike(0.35,880,0.09);playBell(1174,0.42,0.5,0.085,"glass");break;
        case "mazeStart":
          playThud(0,64,0.11);playWhoosh(0.12,0.24,0.06,1);playBuzz(120,0.22,0.25,0.09,"up");break;
        case "mazeStep":
          playWoodKnock(0,115,0.09);break;
        case "chaserStep":
          playThud(0,54,0.085);playNoise(0.026,0,0.045,520,180,{type:"lowpass",flavor:"soft"});break;
        case "trapWarning":
          playNoise(0.045,0,0.06,4200,1400,{type:"bandpass",flavor:"crackle"});playBuzz(550,0.11,0.04,0.1,"rough");playBuzz(370,0.12,0.19,0.1,"rough");break;
        case "trapSet":
          playThud(0,72,0.11);playNoise(0.1,0.02,0.1,1800,350,{type:"lowpass",flavor:"crackle"});break;
        case "mazeClear":
          playWoodKnock(0,145,0.08);playMetalStrike(0.13,680,0.09);playBell(1046,0.34,0.31,0.09,"glass");break;
        case "mazeFinalClear":
          playStartup();playMetalStrike(0.9,1174,0.09);break;
        case "mazeCaught":
          playGlitchBurst("crash",0,0.2);playThud(0.22,50,0.14);break;
        case "countdownTick":
          playNoise(0.012,0,0.05,6500,1500,{type:"highpass",q:1.6,flavor:"crackle"});
          playTone(1880,980,0.026,0,"square",0.048,4400,{attack:0.002,release:0.014});
          playTone(245,175,0.021,0,"sine",0.024,950,{release:0.012});
          break;
        case "textInput":
          playNoise(0.009,0,0.025,5200,2800,{type:"highpass",flavor:"crackle"});playTone(1150,780,0.019,0,"square",0.022,3400);break;
        case "terminalInput":
          playNoise(0.012,0,0.04,3900,2100,{type:"highpass",flavor:"crackle"});playTone(720,510,0.027,0,"square",0.04,2300);break;
        case "tuneTick":
          playNoise(0.014,0,0.04,4800,2700,{type:"highpass",flavor:"crackle"});playTone(980,760,0.023,0,"triangle",0.035,3200);break;
        case "enk":
          playBuzz(145,0.19,0,0.18,"down");playNoise(0.065,0.04,0.07,1100,280,{type:"lowpass",flavor:"crackle"});break;
        case "filePick":
          playWoodKnock(0,230,0.075);playPluck(0.045,680,0.06,"soft");break;
        case "seedTraceCapture":
          playNoise(0.026,0,0.062,5600,1250,{type:"bandpass",q:1.7,flavor:"crackle"});
          playPluck(0.03,940,0.055,"wire",0.12);
          playMetalStrike(0.12,1460,0.052,0.16);
          break;
        case "seedTraceDodge":
          playGlitchBurst("tick",0,0.105);
          playWhoosh(0.018,0.205,0.072,-1,0.34);
          playTone(980,330,0.145,0.025,"square",0.045,2600,{filterType:"bandpass",filterEnd:620});
          break;
        case "fileSuccess":
          playNoise(0.055,0,0.05,2400,5700,{type:"highpass",flavor:"soft"});playPluck(0.04,587,0.09,"wood");playMetalStrike(0.16,988,0.08);break;
        case "fileReject":
          playNoise(0.065,0,0.08,1700,480,{type:"bandpass",flavor:"grain"});playBuzz(120,0.18,0.04,0.13,"rough");break;
        default: return false;
      }
      return true;
    } finally {
      activeIntensity=oldIntensity;activeSpeed=oldSpeed;activePan=oldPan;
    }
  }

  function resetCountdown(key) {
    countdownLastValues.delete(String(key));
  }

  function tickCountdown(key,value,options) {
    const id=String(key);
    const next=String(value);
    const previous=countdownLastValues.get(id);
    countdownLastValues.set(id,next);
    if(previous===undefined||previous===next||document.hidden)return false;
    // Wait for a trusted interaction to unlock Web Audio; avoid autoplay warnings
    // from long-running countdowns on the untouched access screen.
    if(context&&context.state==="running")playNow("countdownTick",options||{intensity:0.72});
    return true;
  }

  function primeAudio() {
    const audio=getContext();
    if(audio&&audio.state==="suspended")audio.resume().catch(error=>console.warn("Audio resume was blocked.",error));
    return Boolean(audio);
  }

  function cancelPendingGeneric() {
    if(pendingGenericTimer!==null) {
      window.clearTimeout(pendingGenericTimer);
      pendingGenericTimer=null;
    }
  }

  function play(name,options) {
    if(!SOUND_CATALOG[name]||SOUND_CATALOG[name].status!=="active")return false;
    if(pendingGenericTimer!==null&&performance.now()-lastPointerAt<220)cancelPendingGeneric();
    const audio=getContext(); if(!audio)return false;
    if(audio.state==="suspended") {
      audio.resume().then(()=>playNow(name,options)).catch(error=>console.warn("Sound playback could not start.",error));
      return true;
    }
    return playNow(name,options);
  }

  function playUi(name,options) {
    const now=performance.now();
    const limits={modernTuneTick:72,modernTextInput:38,modernFormFocus:200,tuneTick:82,mazeStep:76,chaserStep:360,trapWarning:240,terminalInput:52,textInput:72,scrollTick:45,formFocus:220};
    const limit=limits[name]||42;
    if(now-(lastUiSoundAt.get(name)||0)<limit)return false;
    lastUiSoundAt.set(name,now);
    return play(name,options);
  }

  function setVolume(nextVolume) {
    const value=Number(nextVolume);
    if(!Number.isFinite(value))return;
    volume=Math.max(0,Math.min(1,value));
    if(masterGain&&context)masterGain.gain.setTargetAtTime(volume,context.currentTime,0.035);
  }

  function findSoundControl(target) {
    if(!(target instanceof Element))return null;
    return target.closest("button,[role='button'],a,.desktop-icon,.looped-desktop-icon,.taskbar-window-button,[data-sfx],select,input:not([type='range']),textarea,summary");
  }

  function resolveControlSound(control) {
    if(!control||control.disabled)return null;
    const explicit=control.getAttribute("data-sfx");
    if(explicit==="off"||control.closest("[data-sfx='off']"))return null;
    if(explicit)return MODERN_CONTROL_ALIASES[explicit]||explicit;
    const tag=control.tagName.toLowerCase();
    const type=(control.getAttribute("type")||"").toLowerCase();
    if(tag==="select")return "modernTabSwitch";
    if(type==="file")return "modernFileOpen";
    if(type==="checkbox"||type==="radio")return ()=>control.checked?"modernToggleOn":"modernToggleOff";
    if(tag==="input"||tag==="textarea")return "modernFormFocus";
    if(control.matches("#recyclingBinLauncher,#loopedRecyclingBinLauncher"))return "recycleBin1";
    if(control.closest("#startMenu,#loopedStartMenu")||control.matches("#taskbarStartButton,#loopedStartButton"))return "modernMenuCommand";
    const label=[control.getAttribute("aria-label"),control.getAttribute("title"),control.textContent,control.value]
      .filter(Boolean).join(" ").trim().toLowerCase();
    if(/\bminimize\b/.test(label))return "modernWindowMinimize";
    if(/\b(close window|close panel|exit window|exit|close)\b/.test(label)||/^(×|✕|_|x)$/.test(label))return "modernWindowClose";
    if(/\bmaximize\b/.test(label))return "modernWindowMaximize";
    if(/\b(restore window|restore session)\b/.test(label))return "modernWindowRestore";
    if(/\bunlock\b/.test(label))return "modernUnlock";
    if(/\b(no|cancel|back|dismiss|reject)\b/.test(label))return "modernCancel";
    if(/\b(yes|ok|okay|confirm|accept|continue|authorize)\b/.test(label))return "modernConfirm";
    if(/\b(delete|remove|empty|discard|erase)\b/.test(label))return "modernError";
    if(/\b(move|transfer)\b/.test(label))return "modernFileMove";
    if(/\b(search|find)\b/.test(label))return "modernNavigation";
    if(/\b(open|launch|start|run|play)\b/.test(label))return "modernWindowOpen";
    if(/\b(stop|quit|exit)\b/.test(label))return "modernWindowClose";
    if(/\b(submit|send|verify|check|apply|save)\b/.test(label))return "modernFormSubmit";
    if(/\b(open file|view file)\b/.test(label))return "modernFileOpen";
    if(/\b(retry|replay|restart)\b/.test(label))return "modernNavigation";
    if(/\b(sort|filter|next|previous|tab)\b/.test(label))return "modernTabSwitch";
    if(control.matches(".desktop-icon,.looped-desktop-icon,.taskbar-window-button,[id$='Launcher']"))return "modernWindowOpen";
    if(tag==="a")return "modernNavigation";
    return "modernClick";
  }

  function queueControlSound(control) {
    cancelPendingGeneric();
    const resolved=resolveControlSound(control);
    if(!resolved)return;
    const run=()=>{
      pendingGenericTimer=null;
      const sound=typeof resolved==="function"?resolved():resolved;
      if(sound)playUi(sound);
    };
    if(typeof resolved==="string"&&control.hasAttribute("data-sfx")) {
      run();
    } else {
      pendingGenericTimer=window.setTimeout(run,72);
    }
  }

  document.addEventListener("pointerdown",event=>{
    if(!event.isTrusted)return;
    const control=findSoundControl(event.target);
    if(!control)return;
    primeAudio();
    lastPointerControl=control;lastPointerAt=performance.now();
    queueControlSound(control);
  },true);

  document.addEventListener("click",event=>{
    if(!event.isTrusted)return;
    const control=findSoundControl(event.target);
    if(!control)return;
    if(control===lastPointerControl&&performance.now()-lastPointerAt<850)return;
    primeAudio();
    lastPointerAt=performance.now();
    queueControlSound(control);
  },true);

  document.addEventListener("input",event=>{
    const target=event.target;
    if(target instanceof HTMLInputElement&&target.type==="range")playUi("modernTuneTick");
  },true);

  document.addEventListener("change",event=>{
    const target=event.target;
    if(target instanceof HTMLSelectElement)playUi("modernTabSwitch");
    else if(target instanceof HTMLInputElement&&target.type==="file")playUi("modernFileOpen");
  },true);

  document.addEventListener("keydown",event=>{
    const target=event.target;
    if(!(target instanceof HTMLElement)||!event.isTrusted||event.repeat)return;
    if(target.matches("#puppetTerminalInput,#loopedTerminalInput,#loopedCommandInput,[data-terminal-input]")) {
      if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey)playUi("terminalInput");
    } else if(target.matches("input:not([type='range']):not([type='file']),textarea") &&
      event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey) {
      playUi("modernTextInput");
    }
  },true);

  document.addEventListener("paste",event=>{
    const target=event.target;
    if(event.isTrusted&&target instanceof HTMLElement&&target.matches("input:not([type='range']),textarea"))playUi("modernTextInput");
  },true);

  document.addEventListener("focusin",event=>{
    const target=event.target;
    if(target instanceof HTMLElement&&target.matches("input:not([type='range']),textarea,select"))playUi("modernFormFocus");
  },true);

  document.addEventListener("submit",event=>{
    if(!(event.target instanceof HTMLFormElement))return;
    primeAudio();
    playUi("modernFormSubmit");
  },true);

  document.addEventListener("dragstart",event=>{
    if(event.isTrusted)playUi("modernDragStart");
  },true);
  document.addEventListener("drop",event=>{
    if(event.isTrusted)playUi("modernDrop");
  },true);

  window.IllusionedSFX=Object.freeze({
    play,playUi,setVolume,resetCountdown,tickCountdown,
    list(group){if(group&&SOUND_GROUPS[group])return SOUND_GROUPS[group].slice();if(group==="future")return PLACEHOLDER_SOUNDS.slice();return Object.keys(SOUND_CATALOG);},
    get(name){return SOUND_CATALOG[name]||null;},
    has(name){return Object.prototype.hasOwnProperty.call(SOUND_CATALOG,name);},
    get catalog(){return SOUND_CATALOG;},
    get placeholders(){return PLACEHOLDER_SOUNDS;},
    get available(){return Boolean(AudioContextClass);},
    get volume(){return volume;}
  });
})();