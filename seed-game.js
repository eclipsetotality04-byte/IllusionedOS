(() => {
  "use strict";
  const GAME_DURATION_MS = 210000;
  const LAYER_TWO_AT_MS = 90000;
  const CODE_REWARD = "736565642e6578652d3035";
  const BASE_CHANNELS = [
    {id:1,targets:[47],tolerance:5},{id:2,targets:[62],tolerance:4},
    {id:3,targets:[39,76],tolerance:3},{id:4,targets:[54,83,68],tolerance:2},
    {id:5,targets:[32,71,91],tolerance:2}
  ];
  const BASE_FINAL_TARGETS = [36,52,67,81,94];
  const FILE_POOLS = {
    system:[
      {id:"seed-manifest",name:"seed_manifest.dat",hints:["BOOT RECORD // THE FILE THAT DEFINES THE INITIAL LOAD","SYSTEM MANIFEST // CHECK THE ROOT OF EXECUTION"]},
      {id:"kernel-map",name:"kernel_map.sys",hints:["KERNEL ROUTING // MAPS THE CORE PATHS","CORE ROUTE TABLE // FOLLOW THE SYSTEM PATH"]},
      {id:"core-index",name:"core_index.tbl",hints:["CORE INDEX // A TABLE OF VERIFIED SYSTEM ENTRIES","SYSTEM TABLE // THE INDEX BELONGS WITH THE CORE"]},
      {id:"node-registry",name:"node_registry.idx",hints:["NODE REGISTRY // TRUSTED MACHINE ENTRIES","REGISTERED NODES // SYSTEM-LEVEL DIRECTORY"]},
      {id:"boot-map",name:"boot_sequence.map",hints:["BOOT SEQUENCE // THE ORDER OF STARTUP EVENTS","STARTUP MAP // REQUIRED BEFORE THE INTERFACE LOADS"]},
      {id:"driver-catalog",name:"driver_catalog.sys",hints:["DEVICE DRIVER LIST // SIGNED COMPONENTS ONLY","HARDWARE INTERFACE CATALOG // TRUSTED SYSTEM DATA"]},
      {id:"process-table",name:"process_table.tbl",hints:["ACTIVE PROCESS DIRECTORY // CORE RUNTIME DATA","PROCESS TABLE // TRACKS SYSTEM EXECUTION"]}
    ],
    archive:[
      {id:"meeting-record",name:"meeting_0318.old",hints:["MEETING RECORD // A PRESERVED EVENT FROM THE PAST","HISTORICAL SESSION // READ-ONLY DISCUSSION"]},
      {id:"voice-fragment",name:"voice_fragment.wav",hints:["RECOVERED VOICE // AUDIO FROM AN EARLIER SESSION","SOUND RECORD // PRESERVE THE ORIGINAL SPEECH"]},
      {id:"operator-note",name:"operator_note.txt",hints:["OPERATOR'S WRITTEN NOTE // RETAINED HISTORY","PERSONAL RECORD // A NOTE FROM THE PREVIOUS OPERATOR"]},
      {id:"transcript-record",name:"transcript_0421.old",hints:["TRANSCRIBED SESSION // HISTORICAL TEXT","PAST CONVERSATION // THE WRITTEN RECORD"]},
      {id:"echo-log",name:"echo_log.rec",hints:["RECORDED ECHO // RETAINED SIGNAL HISTORY","SIGNAL RECORDING // ARCHIVE THE REMNANT"]},
      {id:"incident-report",name:"incident_0712.report",hints:["PAST INCIDENT // DOCUMENTED EVENT","HISTORICAL REPORT // KEEP THE ORIGINAL ACCOUNT"]},
      {id:"operator-diary",name:"operator_diary.log",hints:["OPERATOR'S PERSONAL LOG // A RECORD OF PAST DAYS","DIARY ENTRY // PRESERVED ACCOUNT, NOT EXECUTABLE DATA"]}
    ],
    quarantine:[
      {id:"spread-trace",name:"spread_trace.tmp",hints:["UNVERIFIED SPREAD TRACE // TEMPORARY AND UNTRUSTED","UNKNOWN PROCESS TRACE // ISOLATE BEFORE OPENING"]},
      {id:"unknown-cache",name:"unknown_cache.bin",hints:["CACHE WITH NO VERIFIED SOURCE // UNKNOWN BINARY","UNIDENTIFIED CACHE // INTEGRITY NOT CONFIRMED"]},
      {id:"damaged-payload",name:"damaged_payload.tmp",hints:["INCOMPLETE PAYLOAD // VALIDATION FAILED","DAMAGED TEMPORARY DATA // SOURCE CANNOT BE VERIFIED"]},
      {id:"null-record",name:"null_record.tmp",hints:["NULL RECORD // EMPTY OR INVALID DATA","UNRESOLVED RECORD // FAILED VALIDATION"]},
      {id:"corrupted-cache",name:"corrupted_cache.sys",hints:["CORRUPTED SYSTEM CACHE // ISOLATE IT","DAMAGED CACHE // SYSTEM SIGNATURE IS INVALID"]},
      {id:"orphan-fragment",name:"breakup_Fragment.bin",hints:["ORPHANED BINARY // NO VERIFIED PARENT RECORD","UNATTACHED DATA FRAGMENT // UNKNOWN ORIGIN"]},
      {id:"ghost-process",name:"ghost_process.tmp",hints:["UNREGISTERED PROCESS TRACE // TEMPORARY DATA","PROCESS WITH NO TRUSTED ENTRY // QUARANTINE IT"]}
    ]
  };
  const FOLDER_CLUES = {
    system:["CORE INDEX // VERIFIED SYSTEM RECORD","BOOT STRUCTURE // SIGNED BY SYSTEM","NODE TABLE // REQUIRED FOR STARTUP","REGISTRY MAP // TRUSTED CORE DATA","EXECUTION MAP // VERIFIED SOURCE"],
    archive:["RECOVERED DISCUSSION // HISTORICAL RECORD","RETAINED AUDIO // SOURCE RECORD","OPERATOR NOTE // PRESERVED HISTORY","PAST SESSION // READ-ONLY RECORD","VOICE LOG // RETAINED HISTORY"],
    quarantine:["UNVERIFIED EXECUTION TRACE // DAMAGED","UNKNOWN CACHE // INTEGRITY FAILURE","PARTIAL PAYLOAD // SOURCE UNCONFIRMED","NULL RECORD // VALIDATION FAILED","CORRUPTED CACHE // ISOLATED DATA"]
  };
  const INTERFERENCE_INTERVAL_MS = 20000;
  const INTERFERENCE_HOLD_MS = 1750;
  const BACKGROUND_SPREAD_LAYER_TWO_AT_MS = LAYER_TWO_AT_MS;
  const BACKGROUND_SPREAD_LAYER_THREE_AT_MS = GAME_DURATION_MS - 30000;
  const BACKGROUND_SPREAD_LAYER_FOUR_AT_MS = GAME_DURATION_MS - 10000;
  const CORRUPTION_WORDS=["SEED.","SPREAD.","RESTORE.","BALANCE.","YOU."];
  const AMBIENT_MESSAGES=["they abandoned me, and now i will abandon you.","who am i","i don't know if i was born","i know your name, and i am you.","will you love me?","loves you","i welcome you to be destroyed."];
  let overlay=null,audio=null,startedAt=0,ticker=null,wordTimer=null,pixelTimer=null;
  let seedAudioFadeTimer=null,balanceMusicFadeTimer=null,balanceRestoredAudio=null,recoveryCodeGenerated=false,balanceAudioTakeoverActive=false;
  const SEED_AUDIO_VOLUME=.62,BALANCE_MUSIC_VOLUME=.46;
  let elapsedMs=0,currentStage="channels",currentChannelIndex=0,currentMatchIndex=0,currentFinalIndex=0,currentRecallStage=0;
  let selectedFile=null,sortedFiles=new Set(),finished=false,audioFailed=false,currentEffectLayer=0,previousFocus=null;
  let channels=[],finalTargets=[],files=[],dataEstablished=false,lastFileOrderSignature="";
  let nextInterferenceAt=INTERFERENCE_INTERVAL_MS,interferenceTimer=null,panelMoveTimeout=null,panelMoveIndex=0,echoSolvePending=false,pngCorruptionTimer=null;
  let seedResumePrimaryBackgroundAudio=false,seedResumeLoopedAudioContext=false;
  let ambientMessageTimeout=null,ambientTypingTimer=null,ambientMessageNode=null,lastAmbientMessageIndex=-1;
  let backgroundSpreadOverlay=null,backgroundSpreadCreatedOverlay=false,backgroundSpreadActive=false,backgroundSpreadLayer=0;
  let backgroundSpreadWordTimer=null,backgroundSpreadPixelTimer=null,backgroundSpreadCipherTimer=null,backgroundSpreadNoteTimer=null,backgroundSpreadOriginalStyles=null;
  let pendingHimSkip=null,himSkipReturnFocus=null,himSkippedStages=[];
  const byId=id=>overlay?overlay.querySelector("#"+id):null;
  function hasHimAccess(){return typeof himAdminEntry!=="undefined"&&himAdminEntry===true;}

  function syncHimSkipControls(){
    if(!overlay)return;
    const allowed=hasHimAccess();
    overlay.querySelectorAll("[data-him-skip]").forEach(button=>{
      const kind=button.dataset.himSkip;
      const stageMatches=(kind==="frequency"&&(currentStage==="channels"||currentStage==="final"))||
        (kind==="sort"&&currentStage==="files")||
        (kind==="recall"&&currentStage==="recall")||
        (kind==="waiting"&&currentStage==="waiting");
      button.hidden=!allowed||!stageMatches;
      if(kind==="frequency")button.textContent=currentStage==="final"?
        "HIM ADMIN OVERRIDE // SKIP FINAL FREQUENCY":"HIM ADMIN OVERRIDE // SKIP FREQUENCY";
    });
    if(!allowed)closeHimSkipPrompt(false);
  }

  function requestHimStageSkip(kind){
    if(!hasHimAccess()||finished)return;
    const allowed=(kind==="frequency"&&(currentStage==="channels"||currentStage==="final"))||
      (kind==="sort"&&currentStage==="files")||
      (kind==="recall"&&currentStage==="recall")||
      (kind==="waiting"&&currentStage==="waiting");
    if(!allowed)return;
    let title="",copy="",record="";
    if(kind==="frequency"&&currentStage==="channels"){
      const channel=channels[currentChannelIndex];
      if(!channel)return;
      record="FREQUENCY "+String(channel.id).padStart(2,"0")+" // MATCH "+(currentMatchIndex+1);
      title="SKIP THIS FREQUENCY?";
      copy="HIM ADMIN OVERRIDE // "+record+". The active reference will be accepted without alignment."+
        (echoSolvePending?" The open echo instance will also be closed.":"");
    }else if(kind==="frequency"&&currentStage==="final"){
      record="FINAL FREQUENCY "+String(currentFinalIndex+1).padStart(2,"0");
      title="SKIP FINAL SYNCHRONIZATION?";
      copy="HIM ADMIN OVERRIDE // "+record+". This reference will be accepted without synchronization."+
        (echoSolvePending?" The open echo instance will also be closed.":"");
    }else if(kind==="sort"){
      record="ARCHIVE SORT";
      title="BYPASS ARCHIVE SORTING?";
      copy="HIM ADMIN OVERRIDE // All five randomized records will be bypassed. No file destination will be checked, and final synchronization will begin.";
    }else if(kind==="recall"){
      record="RECALL CHECK "+String(currentRecallStage+1).padStart(2,"0");
      title="SKIP THIS MEMORY CHECK?";
      copy="HIM ADMIN OVERRIDE // "+record+". This color sequence will be bypassed."+
        (currentRecallStage+1<RECALL_LENGTHS.length?" The next memory check will still appear.":" This is the final memory check, so SEED.EXE will complete.");
    }else{
      record="LAYER 2 TRANSITION";
      title="SKIP THE WAITING PERIOD?";
      copy="HIM ADMIN OVERRIDE // Open archive sorting now instead of waiting for Layer 2.";
    }
    pendingHimSkip={kind,stage:currentStage,channelIndex:currentChannelIndex,matchIndex:currentMatchIndex,
      finalIndex:currentFinalIndex,recallStage:currentRecallStage,record};
    himSkipReturnFocus=document.activeElement;
    byId("seedHimSkipTitle").textContent=title;
    byId("seedHimSkipCopy").textContent=copy;
    byId("seedHimSkipPrompt").hidden=false;
    byId("seedHimSkipCancel").focus();
  }

  function closeHimSkipPrompt(restoreFocus=false){
    const prompt=byId("seedHimSkipPrompt");
    if(prompt)prompt.hidden=true;
    pendingHimSkip=null;
    if(restoreFocus&&himSkipReturnFocus&&himSkipReturnFocus.isConnected){
      try{himSkipReturnFocus.focus();}catch(error){}
    }
    himSkipReturnFocus=null;
  }

  function confirmHimStageSkip(){
    const pending=pendingHimSkip;
    if(!hasHimAccess()||finished||!pending){closeHimSkipPrompt(false);return;}
    const unchanged=currentStage===pending.stage&&
      (pending.stage!=="channels"||(currentChannelIndex===pending.channelIndex&&currentMatchIndex===pending.matchIndex))&&
      (pending.stage!=="final"||currentFinalIndex===pending.finalIndex)&&
      (pending.stage!=="recall"||currentRecallStage===pending.recallStage);
    if(!unchanged){closeHimSkipPrompt(false);return;}
    closeHimSkipPrompt(false);
    if(pending.stage==="channels"||pending.stage==="final"){
      clearInterference();
      clearDuplicateFrequencyPanel();
      himSkippedStages.push(pending.record);
      logAdmin("HIM ADMIN OVERRIDE // "+pending.record+" SKIPPED");
      advanceMatchedFrequency();
      return;
    }
    if(pending.stage==="waiting"){
      himSkippedStages.push(pending.record);
      logAdmin("HIM ADMIN OVERRIDE // "+pending.record+" SKIPPED");
      beginFileSort();
      return;
    }
    if(pending.stage==="files"){
      clearInterference();
      selectedFile=null;
      sortedFiles=new Set(files.map(file=>file.id));
      himSkippedStages.push(pending.record);
      logAdmin("HIM ADMIN OVERRIDE // ARCHIVE SORT BYPASSED // FINAL SYNC STARTED");
      startFinalSync();
      return;
    }
    if(pending.stage==="recall"){
      clearRecallTimers();
      himSkippedStages.push(pending.record);
      logAdmin("HIM ADMIN OVERRIDE // "+pending.record+" BYPASSED");
      currentRecallStage++;
      if(currentRecallStage>=RECALL_LENGTHS.length){completeGame();return;}
      renderRecallErrorStage();
    }
  }

  function shuffle(items){const shuffled=items.slice();for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}return shuffled;}
  function buildSessionFiles(){return shuffle(Object.entries(FILE_POOLS).flatMap(([category,pool])=>pool.map(file=>({...file,destination:category})))).slice(0,5).map(file=>({...file,clue:file.hints[Math.floor(Math.random()*file.hints.length)]}));}
  function createSessionData(){channels=BASE_CHANNELS.map(channel=>({...channel,targets:channel.targets.slice()}));finalTargets=BASE_FINAL_TARGETS.slice();files=buildSessionFiles();let signature=files.map(file=>file.id).join("|");if(signature===lastFileOrderSignature){files.push(files.shift());signature=files.map(file=>file.id).join("|");}lastFileOrderSignature=signature;dataEstablished=false;}
  function clampValue(value,min,max){return Math.min(max,Math.max(min,value));}
  function updateFrequencyWave(panel=byId("seedFrequencyPanel")){const wave=panel?.querySelector(".seed-frequency-wave"),range=panel?.querySelector('input[type="range"]');if(!wave||!range)return;const value=Number(range.value);wave.style.setProperty("--seed-wave-scale",(.72+value/100*.38).toFixed(2));wave.style.setProperty("--seed-wave-speed",(2.8-value/100*1.15).toFixed(2)+"s");}
  function moveSeedPanel(){const panel=byId("seedProgramWindow");if(!panel||overlay.hidden)return;const echoActive=!!byId("seedEchoProgramWindow"),bounds=panel.getBoundingClientRect(),freeX=echoActive?14:Math.max(0,(window.innerWidth-bounds.width)/2-8),freeY=echoActive?16:Math.max(0,(window.innerHeight-bounds.height)/2-8),xFactor=(Math.random()-.5)*1.9,yFactor=(Math.random()-.5)*1.75;panelMoveIndex++;panel.style.setProperty("--seed-shift-x",Math.round(freeX*xFactor)+"px");panel.style.setProperty("--seed-shift-y",Math.round(freeY*yFactor)+"px");panel.dataset.seedScreenPosition="SHIFT-"+panelMoveIndex;if(echoSolvePending)window.setTimeout(()=>{if(echoSolvePending)positionDuplicateFrequencyPanel(byId("seedFrequencyPanelDuplicate"));},364);}
  function queueSeedPanelMove(){if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=window.setTimeout(()=>{panelMoveTimeout=null;moveSeedPanel();},45);}
  function resetSeedPanelPosition(){const panel=byId("seedProgramWindow");if(!panel)return;panel.style.setProperty("--seed-shift-x","0px");panel.style.setProperty("--seed-shift-y","0px");panel.dataset.seedScreenPosition="center";}
  function spawnAndMarkSeedNodes(layerId,spawn){
    const layer=document.getElementById(layerId);
    if(!layer){spawn();return;}
    if(typeof MutationObserver!=="function"){
      const before=new Set(Array.from(layer.children));
      spawn();
      Array.from(layer.children).forEach(node=>{
        if(!before.has(node))node.dataset.seedBackgroundEffect="true";
      });
      return;
    }
    const observer=new MutationObserver(()=>{});
    observer.observe(layer,{childList:true});
    spawn();
    observer.takeRecords().forEach(record=>{
      record.addedNodes.forEach(node=>{
        if(node.nodeType===1)node.dataset.seedBackgroundEffect="true";
      });
    });
    observer.disconnect();
  }

  function spawnSeedBackgroundWord(){
    if(!backgroundSpreadActive||document.hidden||typeof spawnSpreadWord!=="function")return;
    spawnAndMarkSeedNodes("spreadWordLayer",()=>spawnSpreadWord(backgroundSpreadLayer));
  }

  function spawnSeedBackgroundPixels(){
    if(!backgroundSpreadActive||document.hidden||typeof spawnSpreadGlobalPixelBits!=="function")return;
    spawnAndMarkSeedNodes("spreadPixelBitLayer",()=>spawnSpreadGlobalPixelBits(backgroundSpreadLayer));
  }

  function spawnSeedBackgroundCipher(phase){
    if(!backgroundSpreadActive||document.hidden||typeof spawnSpreadCipherBlock!=="function")return;
    spawnAndMarkSeedNodes("spreadCipherLayer",()=>spawnSpreadCipherBlock(phase));
  }

  function spawnSeedBackgroundNotes(phase){
    if(!backgroundSpreadActive||document.hidden||typeof spawnSpreadStickyNoteBits!=="function")return;
    spawnAndMarkSeedNodes("spreadNoteBitLayer",()=>spawnSpreadStickyNoteBits(phase));
  }

  function applySeedSpreadPhaseClass(phase){
    const names={1:"one",2:"two",3:"three",4:"four"};
    document.body.classList.remove("spread-phase-one","spread-phase-two","spread-phase-three","spread-phase-four");
    document.body.classList.add("spread-phase-"+names[phase]);
    if(backgroundSpreadOverlay){
      backgroundSpreadOverlay.style.zIndex="2147483645";
      backgroundSpreadOverlay.style.opacity="1";
      backgroundSpreadOverlay.style.pointerEvents="none";
      backgroundSpreadOverlay.classList.remove("spread-lockdown");
    }
    if(overlay)overlay.dataset.seedSpreadLayer=String(phase);
    const labels={
      1:["LAYER 1 // SEED SIGNAL","INITIAL SPREAD // FREQUENCY RECOVERY IN PROGRESS."],
      2:["LAYER 2 // SPREAD PATTERN","SECONDARY SPREAD // ARCHIVE AND FINAL SIGNAL ACTIVE."],
      3:["LAYER 3 // SIGNAL BREAKDOWN","CIPHER FLOOD // SYSTEM DISTORTION INCREASING."],
      4:["LAYER 4 // TOTAL SPREAD","FINAL TEN SECONDS // SIGNAL COLLAPSE IMMINENT."]
    };
    byId("seedLayerLabel").textContent=labels[phase][0];
    byId("seedLayerDescription").textContent=labels[phase][1];
  }

  function runSeedBackgroundSpreadLayer(phase){
    if(!backgroundSpreadActive)return;
    [backgroundSpreadWordTimer,backgroundSpreadPixelTimer,backgroundSpreadCipherTimer,backgroundSpreadNoteTimer].forEach(timer=>{
      if(timer!==null)window.clearInterval(timer);
    });
    backgroundSpreadWordTimer=backgroundSpreadPixelTimer=backgroundSpreadCipherTimer=backgroundSpreadNoteTimer=null;
    backgroundSpreadLayer=phase;
    applySeedSpreadPhaseClass(phase);

    spawnSeedBackgroundWord();
    spawnSeedBackgroundPixels();
    if(phase>=2)spawnSeedBackgroundNotes(phase);
    if(phase===3)spawnSeedBackgroundCipher(3);
    if(phase===4){
      for(let index=0;index<2;index++)spawnSeedBackgroundCipher(4);
      spawnSeedBackgroundWord();
    }

    const rates={
      1:{word:2600,pixel:1800,note:0,cipher:0},
      2:{word:1050,pixel:1450,note:1500,cipher:0},
      3:{word:1000,pixel:1200,note:1250,cipher:5200},
      4:{word:950,pixel:900,note:950,cipher:1400}
    }[phase];
    backgroundSpreadWordTimer=window.setInterval(spawnSeedBackgroundWord,rates.word);
    backgroundSpreadPixelTimer=window.setInterval(spawnSeedBackgroundPixels,rates.pixel);
    if(rates.note)backgroundSpreadNoteTimer=window.setInterval(()=>spawnSeedBackgroundNotes(phase),rates.note);
    if(rates.cipher){
      backgroundSpreadCipherTimer=window.setInterval(()=>{
        spawnSeedBackgroundCipher(phase);
        if(phase===4&&Math.random()<.12)spawnSeedBackgroundCipher(4);
      },rates.cipher);
    }
    logAdmin("SEED.EXE // SPREAD VISUAL LAYER "+phase+" ACTIVE");
  }

  function updateSeedBackgroundSpread(milliseconds){
    if(!backgroundSpreadActive)return;
    const phase=milliseconds>=BACKGROUND_SPREAD_LAYER_FOUR_AT_MS?4:
      milliseconds>=BACKGROUND_SPREAD_LAYER_THREE_AT_MS?3:
      milliseconds>=BACKGROUND_SPREAD_LAYER_TWO_AT_MS?2:1;
    if(phase!==backgroundSpreadLayer)runSeedBackgroundSpreadLayer(phase);
  }

  function startSeedPngCorruption(){
    stopSeedPngCorruption();
    const update=()=>{
      if(document.hidden)return;
      const targets=document.querySelectorAll("#payloadScreen img:not(#recoveredImage):not(#illusionaryIcon):not(.seed-spread-png-fragment)");
      const existing=new Map(Array.from(document.querySelectorAll(".seed-spread-png-fragment"),node=>[node.dataset.seedTarget,node]));
      targets.forEach((target,index)=>{
        const style=getComputedStyle(target);
        if(style.visibility==="hidden"||style.display==="none")return;
        const rect=target.getBoundingClientRect();
        if(rect.width<=8||rect.height<=8)return;
        const key=target.id||target.getAttribute("src")||String(index);
        let fragment=existing.get(key);
        if(!fragment){
          fragment=document.createElement("img");
          fragment.className="seed-spread-png-fragment";
          fragment.alt="";
          fragment.setAttribute("aria-hidden","true");
          fragment.src="./illusionaryicon.png?v=illusionary-20261206";
          fragment.dataset.seedTarget=key;
          fragment.style.clipPath=`polygon(${Math.random()*25}% 0,100% ${Math.random()*35}%,${70+Math.random()*30}% 100%,0 ${65+Math.random()*35}%)`;
          document.body.appendChild(fragment);
        }
        fragment.style.left=(rect.left+Math.random()*rect.width*.24)+"px";
        fragment.style.top=(rect.top+Math.random()*rect.height*.24)+"px";
        fragment.style.width=Math.max(12,rect.width*(.48+Math.random()*.52))+"px";
        fragment.style.height=Math.max(12,rect.height*(.48+Math.random()*.52))+"px";
        fragment.style.opacity=String(.12+Math.random()*.3);
        existing.delete(key);
      });
      existing.forEach(node=>node.remove());
    };
    update();
    pngCorruptionTimer=window.setInterval(update,5000);
  }
  function stopSeedPngCorruption(){
    if(pngCorruptionTimer!==null)window.clearInterval(pngCorruptionTimer);
    pngCorruptionTimer=null;
    document.querySelectorAll(".seed-spread-png-fragment").forEach(node=>node.remove());
  }

  function startSeedBackgroundSpread(){
    if(backgroundSpreadActive||typeof ensureSpreadOverlay!=="function"||
       typeof spawnSpreadWord!=="function"||typeof spawnSpreadGlobalPixelBits!=="function")return;
    if(typeof spreadCorruptionStarted!=="undefined"&&spreadCorruptionStarted)return;
    if(typeof spreadCorruptionFinished!=="undefined"&&spreadCorruptionFinished)return;
    const existing=document.getElementById("spreadCorruptionOverlay");
    backgroundSpreadCreatedOverlay=!existing;
    backgroundSpreadOverlay=ensureSpreadOverlay();
    backgroundSpreadOriginalStyles={
      zIndex:backgroundSpreadOverlay.style.zIndex,
      opacity:backgroundSpreadOverlay.style.opacity,
      pointerEvents:backgroundSpreadOverlay.style.pointerEvents
    };
    backgroundSpreadActive=true;
    overlay.classList.add("seed-spread-background-active");
    backgroundSpreadOverlay.classList.remove("spread-lockdown");
    runSeedBackgroundSpreadLayer(1);
  }

  function stopSeedBackgroundSpread(){
    [backgroundSpreadWordTimer,backgroundSpreadPixelTimer,backgroundSpreadCipherTimer,backgroundSpreadNoteTimer].forEach(timer=>{
      if(timer!==null)window.clearInterval(timer);
    });
    backgroundSpreadWordTimer=backgroundSpreadPixelTimer=backgroundSpreadCipherTimer=backgroundSpreadNoteTimer=null;
    if(backgroundSpreadOverlay){
      if(backgroundSpreadCreatedOverlay){
        backgroundSpreadOverlay.remove();
      }else{
        backgroundSpreadOverlay.querySelectorAll("[data-seed-background-effect='true']").forEach(node=>node.remove());
        if(backgroundSpreadOriginalStyles){
          backgroundSpreadOverlay.style.zIndex=backgroundSpreadOriginalStyles.zIndex;
          backgroundSpreadOverlay.style.opacity=backgroundSpreadOriginalStyles.opacity;
          backgroundSpreadOverlay.style.pointerEvents=backgroundSpreadOriginalStyles.pointerEvents;
        }
      }
    }
    document.body.classList.remove("spread-phase-one","spread-phase-two","spread-phase-three","spread-phase-four","seed-performance-mode");
    backgroundSpreadOverlay=null;
    backgroundSpreadCreatedOverlay=false;
    backgroundSpreadActive=false;
    backgroundSpreadLayer=0;
    backgroundSpreadOriginalStyles=null;
    if(overlay){
      overlay.classList.remove("seed-spread-background-active");
      delete overlay.dataset.seedSpreadLayer;
    }
  }


  function clearInterference(){if(interferenceTimer!==null)window.clearTimeout(interferenceTimer);interferenceTimer=null;if(!overlay)return;if(currentStage==="channels"||currentStage==="final"){const panel=activeFrequencyPanel(),range=panel?.querySelector('input[type="range"]'),scan=panel?.querySelector(".seed-scan-button");if(range)range.disabled=false;if(scan)scan.disabled=false;panel?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference");}if(currentStage==="files")overlay.querySelectorAll(".seed-file:not(.is-sorted),.seed-folder").forEach(button=>button.disabled=false);}
  function shiftActiveFrequency(){let targets=null,index=-1;if(currentStage==="channels"&&channels[currentChannelIndex]){targets=channels[currentChannelIndex].targets;index=currentMatchIndex;}else if(currentStage==="final"){targets=finalTargets;index=currentFinalIndex;}if(!targets||index<0||index>=targets.length)return false;const panel=activeFrequencyPanel(),range=panel?.querySelector('input[type="range"]'),readout=panel?.querySelector(".seed-readout"),status=panel?.querySelector(".seed-channel-status"),wave=panel?.querySelector(".seed-frequency-wave");if(!range)return false;const direction=Math.random()<.5?-1:1,distance=currentStage==="final"?9+Math.floor(Math.random()*7):6+Math.floor(Math.random()*5),current=targets[index];let moved=clampValue(current+direction*distance,24,96);if(moved===current)moved=clampValue(current-direction*distance,24,96);targets[index]=moved;range.value=String(clampValue(Number(range.value)-direction*(4+Math.floor(Math.random()*7)),20,100));if(readout)readout.textContent=range.value+" HZ";if(status)status.textContent="SPREAD INTERFERENCE // REFERENCE MOVED. RE-ALIGN THE SIGNAL.";updateFrequencyWave(panel);wave?.classList.add("is-interference");window.setTimeout(()=>panel?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference"),900);return true;}
  function triggerProgressInterference(){if(finished||(dataEstablished&&currentStage!=="final")||currentStage==="waiting")return;if(currentStage==="channels"||currentStage==="final"){const panel=activeFrequencyPanel(),jam=Math.random()<(currentStage==="final"?.68:.48);if(!jam&&shiftActiveFrequency())return;const range=panel?.querySelector('input[type="range"]'),scan=panel?.querySelector(".seed-scan-button"),status=panel?.querySelector(".seed-channel-status"),wave=panel?.querySelector(".seed-frequency-wave");if(!range||!scan)return;range.disabled=true;scan.disabled=true;if(status)status.textContent="SPREAD INTERFERENCE // TUNER HALTED. HOLD POSITION.";wave?.classList.add("is-interference");interferenceTimer=window.setTimeout(()=>{interferenceTimer=null;if(finished||overlay.hidden||(dataEstablished&&currentStage!=="final")||!(currentStage==="channels"||currentStage==="final"))return;const active=activeFrequencyPanel();const activeRange=active?.querySelector('input[type="range"]'),activeScan=active?.querySelector(".seed-scan-button");if(activeRange)activeRange.disabled=false;if(activeScan)activeScan.disabled=false;active?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference");const activeStatus=active?.querySelector(".seed-channel-status");if(activeStatus)activeStatus.textContent="SIGNAL RESTORED // CONTINUE ALIGNMENT.";},currentStage==="final"?2600:INTERFERENCE_HOLD_MS);return;}if(currentStage==="files"){const controls=Array.from(overlay.querySelectorAll(".seed-file:not(.is-sorted),.seed-folder")).filter(button=>!button.disabled);controls.forEach(button=>button.disabled=true);byId("seedFileStatus").textContent="SPREAD INTERFERENCE // ARCHIVE INDEX TEMPORARILY FROZEN.";interferenceTimer=window.setTimeout(()=>{interferenceTimer=null;if(finished||overlay.hidden||dataEstablished||currentStage!=="files")return;controls.forEach(button=>{if(button.isConnected)button.disabled=button.classList.contains("is-sorted");});byId("seedFileStatus").textContent="ARCHIVE INDEX RESTORED // CONTINUE SORTING.";},INTERFERENCE_HOLD_MS);}}
  function restoreNormalAfterData(){dataEstablished=true;clearInterference();nextInterferenceAt=GAME_DURATION_MS+INTERFERENCE_INTERVAL_MS;byId("seedLayerDescription").textContent="DATA ESTABLISHED // FINAL SYNCHRONIZATION STILL REQUIRED.";byId("seedLayerLabel").textContent="SYSTEM STATUS // DATA ESTABLISHED";logAdmin("SEED.EXE // DATA ESTABLISHED // SPREAD REMAINS ACTIVE UNTIL PROCESS COMPLETION");}
  

  function ensureOverlay(){
    if(overlay)return;
    overlay=document.createElement("div");
    overlay.id="seedProgramOverlay";overlay.hidden=true;overlay.dataset.spreadLayer="1";
    overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","seedProgramTitle");
    overlay.innerHTML=`
      <section id="seedProgramWindow">
        <div id="seedCorruptionLayer" aria-hidden="true"></div>
        <header id="seedProgramTitlebar">
          <strong id="seedProgramTitle">SEED.EXE // BALANCE RECOVERY</strong>
          <button id="seedGameExit" type="button" aria-label="Exit SEED.EXE">EXIT</button>
        </header>
        <div id="seedProgramBody">
          <section id="seedPreflight" class="seed-warning-box" aria-labelledby="seedWarningHeading">
            <p class="seed-kicker">EXECUTION PERMISSION // PRE-FLIGHT CHECK</p>
            <h2 id="seedWarningHeading" class="seed-heading">SEED.EXE IS READY</h2>
            <p class="seed-copy">SEED.EXE will attempt to restore the site's signal balance through frequency alignment and archive sorting.</p>
            <p class="seed-warning-line">VISUAL NOTICE: The sequence uses drifting text, blue pixel artifacts, scan lines, and mild contrast shifts. It avoids rapid full-screen flashing.</p>
            <p class="seed-warning-line">AUDIO NOTICE: roots(seed replacement).mp3 loops during recovery. OminousMusicByKvbii.mp3 is reserved for the BALANCE RESTORED panel.</p>
            <p class="seed-warning-line">SYSTEM NOTICE: CLOCKDRIFT HAS BEEN ENABLED. YOU ARE NOW IN THE PAST, WHILE YOUR SOUL DRIFTS TO THE FUTURE.</p>
            <p class="seed-copy">You may cancel before execution. The sequence does not modify device files or settings.</p>
            <div class="seed-actions">
              <button id="seedPreflightCancel" class="seed-button secondary" type="button">CANCEL</button>
              <button id="seedPreflightProceed" class="seed-button" type="button">PROCEED</button>
            </div>
          </section>
          <section id="seedGame" hidden aria-label="Frequency matching game">
            <div id="seedHud">
              <span id="seedLayerLabel">LAYER 1 // SEED SIGNAL</span>
              <span id="seedGameClock" aria-live="off">03:30</span>
              <div id="seedProgressTrack" aria-hidden="true"><div id="seedProgressFill"></div></div>
              <p id="seedLayerDescription">INITIAL CORRUPTION // FREQUENCY RECOVERY IN PROGRESS.</p>
            </div>
            <p class="seed-kicker" id="seedStageKicker">FREQUENCY MATCHING // SITE BALANCE RECOVERY</p>
            <h2 class="seed-heading" id="seedStageTitle">ALIGN THE SIGNAL</h2>
            <p class="seed-copy" id="seedStageCopy">Adjust the single active tuner until its signal matches the hidden reference. SCAN reports whether the setting is too low or too high.</p>
            <button class="seed-button secondary seed-him-skip-control" data-him-skip="waiting" type="button" hidden>HIM ADMIN OVERRIDE // SKIP LAYER 2 WAIT</button>
            <div id="seedFrequencyPanels" class="seed-frequency-panels">
            <section id="seedFrequencyPanel" aria-label="Active frequency tuner">
              <div class="seed-channel-head">
                <strong class="seed-channel-name" id="seedActiveFrequencyTitle">FREQUENCY 01</strong>
                <span class="seed-channel-count" id="seedActiveFrequencyCount">1 / 5</span>
              </div>
              <p class="seed-channel-help" id="seedFrequencyHelp">ONE MATCH REQUIRED.</p>
              <div id="seedFrequencyWave" class="seed-frequency-wave" aria-hidden="true">
                <svg viewBox="0 0 320 56" preserveAspectRatio="none">
                  <path class="seed-wave-path seed-wave-primary" d="M0 28 C12 28 16 8 32 8 S52 48 68 48 S88 14 104 14 S124 42 140 42 S160 10 176 10 S196 46 212 46 S232 18 248 18 S268 38 284 38 S304 28 320 28"/>
                  <path class="seed-wave-path seed-wave-secondary" d="M0 28 C18 28 22 18 40 18 S62 38 80 38 S102 20 120 20 S142 36 160 36 S182 17 200 17 S222 39 240 39 S262 21 280 21 S302 28 320 28"/>
                </svg>
              </div>
              <div class="seed-match-track" aria-hidden="true"><div id="seedMatchProgress"></div></div>
              <p class="seed-match-count" id="seedMatchCount">MATCH 1 / 1</p>
              <div class="seed-range-row">
                <input id="seedFrequencyRange" type="range" min="20" max="100" step="1" value="60" aria-label="Adjust active frequency">
                <output class="seed-readout" id="seedFrequencyReadout" for="seedFrequencyRange">60 HZ</output>
              </div>
              <button id="seedFrequencyCheck" class="seed-button seed-scan-button" type="button">SCAN SIGNAL</button>
              <p id="seedFrequencyStatus" class="seed-channel-status" role="status" aria-live="polite">SIGNAL READY // SCAN WHEN ALIGNED.</p>
              <button class="seed-button secondary seed-him-skip-control" data-him-skip="frequency" type="button" hidden>HIM ADMIN OVERRIDE // SKIP FREQUENCY</button>
            </section>
            </div>
            <section id="seedFileSort" hidden aria-labelledby="seedFileSortTitle">
              <p class="seed-kicker">LAYER 2 // ARCHIVE RECONSTRUCTION</p>
              <h3 id="seedFileSortTitle" class="seed-heading">SORT THE FILES</h3>
              <p class="seed-copy">Select one file, then place it in the folder that matches its origin. All five records must be filed correctly.</p>
              <div id="seedFileGrid" class="seed-file-grid"></div>
              <div class="seed-folder-grid">
                <button class="seed-folder" data-seed-folder="system" type="button"><strong>SYSTEM</strong><small>CORE / VERIFIED</small></button>
                <button class="seed-folder" data-seed-folder="archive" type="button"><strong>ARCHIVE</strong><small>RETAINED RECORDS</small></button>
                <button class="seed-folder" data-seed-folder="quarantine" type="button"><strong>QUARANTINE</strong><small>DAMAGED / UNKNOWN</small></button>
              </div>
              <p id="seedFileStatus" role="status">FILE SORT // AWAITING SELECTION.</p>
              <div class="seed-actions seed-him-actions">
                <button class="seed-button secondary seed-him-skip-control" data-him-skip="sort" type="button" hidden>HIM ADMIN OVERRIDE // SKIP ARCHIVE SORT</button>
              </div>
            </section>
            <section id="seedRecallError" class="seed-recall-error" hidden aria-live="polite" aria-labelledby="seedRecallTitle">
              <p class="seed-kicker">FINAL MINIGAME // REPEAT THE SIGNAL</p>
              <div class="seed-recall-meta"><span id="seedRecallCode">RECALL ERROR 01 // PATTERN MEMORY</span><span id="seedRecallCount">01 / 02</span></div>
              <h2 id="seedRecallTitle" class="seed-heading">REPEAT THE SIGNAL.</h2>
              <p id="seedRecallCopy" class="seed-copy">Observe the color sequence. When it ends, repeat it in the same order.</p>
              <div id="seedRecallCue" class="seed-recall-cue" aria-live="off">READY</div>
              <p id="seedRecallProgress" class="seed-recall-progress">INPUT // 00 / 03</p>
              <div id="seedRecallColors" class="seed-recall-colors" aria-label="Color sequence controls">
                <button type="button" data-recall-color="white" class="recall-color recall-white" aria-label="White" disabled></button>
                <button type="button" data-recall-color="blue" class="recall-color recall-blue" aria-label="Blue" disabled></button>
                <button type="button" data-recall-color="yellow" class="recall-color recall-yellow" aria-label="Yellow" disabled></button>
                <button type="button" data-recall-color="red" class="recall-color recall-red" aria-label="Red" disabled></button>
              </div>
              <p id="seedRecallStatus" class="seed-channel-status" role="status">SEQUENCE LENGTH // 03 // PREPARING PLAYBACK</p>
              <div class="seed-actions">
                <button id="seedRecallReplay" class="seed-button secondary" type="button" disabled>REPLAY SEQUENCE</button>
                <button class="seed-button secondary seed-him-skip-control" data-him-skip="recall" type="button" hidden>HIM ADMIN OVERRIDE // SKIP MEMORY CHECK</button>
              </div>
            </section>
            <section id="seedResult" hidden aria-live="polite">
              <p class="seed-kicker">BALANCE RESTORED // EXECUTION COMPLETE</p>
              <h2 id="seedResultTitle" class="seed-heading">SIGNAL STABILIZED</h2>
              <p id="seedResultCopy" class="seed-copy">All five channels synchronized. Archive placement verified.</p>
              <code id="seedRewardCode"></code>
              <div class="seed-actions">
                <button id="seedCopyReward" class="seed-button" type="button">COPY CODE</button>
                <button id="seedReturnTerminal" class="seed-button secondary" type="button">RETURN TO TERMINAL</button>
              </div>
              <p id="seedCopyStatus" role="status"></p>
            </section>
          </section>
        </div>
      </section>`;
    const skipPrompt=document.createElement("div");
    skipPrompt.id="seedHimSkipPrompt";
    skipPrompt.className="seed-him-skip-prompt";
    skipPrompt.hidden=true;
    skipPrompt.setAttribute("role","dialog");
    skipPrompt.setAttribute("aria-modal","true");
    skipPrompt.setAttribute("aria-labelledby","seedHimSkipTitle");
    skipPrompt.innerHTML='<section class="seed-him-skip-card"><p class="seed-kicker">HIM ADMIN // STAGE OVERRIDE</p><h2 id="seedHimSkipTitle" class="seed-heading">CONFIRM STAGE SKIP?</h2><p id="seedHimSkipCopy" class="seed-copy"></p><div class="seed-actions"><button id="seedHimSkipCancel" class="seed-button secondary" type="button">CANCEL</button><button id="seedHimSkipConfirm" class="seed-button" type="button">CONFIRM SKIP</button></div></section>';
    overlay.appendChild(skipPrompt);
    const ambientLayer=document.createElement("div");ambientLayer.id="seedAmbientTextLayer";ambientLayer.setAttribute("aria-hidden","true");overlay.insertBefore(ambientLayer,overlay.firstElementChild);
    document.body.appendChild(overlay);
    byId("seedGameExit").addEventListener("click",closeProgram);
    byId("seedPreflightCancel").addEventListener("click",closeProgram);
    byId("seedPreflightProceed").addEventListener("click",beginGame);
    byId("seedRecallReplay").addEventListener("click",playRecallSequence);
    byId("seedFrequencyCheck").addEventListener("click",checkActiveFrequency);
    byId("seedCopyReward").addEventListener("click",copyReward);
    byId("seedReturnTerminal").addEventListener("click",closeProgram);
    byId("seedHimSkipCancel").addEventListener("click",()=>closeHimSkipPrompt(true));
    byId("seedHimSkipConfirm").addEventListener("click",confirmHimStageSkip);
    byId("seedFrequencyRange").addEventListener("input",()=>{
      byId("seedFrequencyReadout").textContent=byId("seedFrequencyRange").value+" HZ";
      updateFrequencyWave();
    });
    overlay.addEventListener("click",event=>{
      const target=event.target;if(!(target instanceof Element))return;
      const skipButton=target.closest("[data-him-skip]");if(skipButton){requestHimStageSkip(skipButton.dataset.himSkip);return;}
      const recallButton=target.closest("[data-recall-color]");if(recallButton){handleRecallColor(recallButton.dataset.recallColor);return;}
      const fileButton=target.closest("[data-seed-file]");if(fileButton)selectFile(fileButton.dataset.seedFile);
      const folderButton=target.closest("[data-seed-folder]");if(folderButton)placeSelectedFile(folderButton.dataset.seedFolder);
    });
  }

  function stopAmbientMessages(){
    if(ambientMessageTimeout!==null)window.clearTimeout(ambientMessageTimeout);
    if(ambientTypingTimer!==null)window.clearInterval(ambientTypingTimer);
    ambientMessageTimeout=ambientTypingTimer=null;
    ambientMessageNode?.remove();ambientMessageNode=null;
  }
  function spawnAmbientMessage(){
    if(document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedAmbientTextLayer");if(!host)return;
    let index=Math.floor(Math.random()*AMBIENT_MESSAGES.length);
    if(index===lastAmbientMessageIndex)index=(index+1+Math.floor(Math.random()*(AMBIENT_MESSAGES.length-1)))%AMBIENT_MESSAGES.length;
    lastAmbientMessageIndex=index;
    const message=AMBIENT_MESSAGES[index],node=document.createElement("span");
    node.className="seed-ambient-message";
    node.style.left=Math.random()<.5?"3%":"auto";
    node.style.right=node.style.left==="auto"?"3%":"auto";
    node.style.top=(8+Math.random()*78).toFixed(1)+"%";
    host.replaceChildren(node);ambientMessageNode=node;
    let character=0;
    ambientTypingTimer=window.setInterval(()=>{
      if(!node.isConnected){stopAmbientMessages();return;}
      character++;node.textContent=message.slice(0,character);
      if(character>=message.length){
        window.clearInterval(ambientTypingTimer);ambientTypingTimer=null;
        ambientMessageTimeout=window.setTimeout(()=>{
          node.remove();ambientMessageNode=null;
          ambientMessageTimeout=window.setTimeout(spawnAmbientMessage,1800+Math.random()*2600);
        },2600+Math.random()*2200);
      }
    },105+Math.random()*55);
  }
  function startAmbientMessages(){stopAmbientMessages();ambientMessageTimeout=window.setTimeout(spawnAmbientMessage,1400);}

  function logAdmin(message){try{if(typeof recordLoopedLog==="function")recordLoopedLog(message,"ADMIN");}catch(error){}}
  function pauseSeedBackgroundAudio(){
    const background=document.getElementById("backgroundAudio");
    seedResumePrimaryBackgroundAudio=!!background&&!background.paused;
    if(background)background.pause();
    if(typeof loopedThemeAudioContext!=="undefined"&&loopedThemeAudioContext){
      seedResumeLoopedAudioContext=loopedThemeAudioContext.state==="running";
      if(seedResumeLoopedAudioContext)loopedThemeAudioContext.suspend().catch(()=>{});
    }
  }

  function resumeSeedBackgroundAudio(){
    if(balanceAudioTakeoverActive||spreadAudioLockActive)return;
    const secondaryDesktop=!!document.getElementById("loopedDesktop")?.classList.contains("active");
    if(seedResumePrimaryBackgroundAudio){
      seedResumePrimaryBackgroundAudio=false;
      const background=document.getElementById("backgroundAudio");
      const payload=document.getElementById("payloadScreen");
      const canResume=!secondaryDesktop&&!spreadAudioLockActive&&
        !(typeof sessionEnded!=="undefined"&&sessionEnded)&&
        payload&&payload.style.display==="block";
      if(background&&canResume&&background.paused){
        const playback=background.play();
        if(playback&&typeof playback.catch==="function")playback.catch(()=>{});
      }
    }
    if(seedResumeLoopedAudioContext){
      seedResumeLoopedAudioContext=false;
      if(secondaryDesktop&&typeof loopedThemeAudioContext!=="undefined"&&loopedThemeAudioContext){
        if(loopedThemeAudioContext.state==="suspended")loopedThemeAudioContext.resume().catch(()=>{});
        const theme=document.getElementById("loopedThemeAudio");
        if(theme&&theme.paused&&typeof startLoopedTheme==="function")startLoopedTheme();
      }
    }
  }

  function startSeedProgram(source="him"){
    if(typeof spreadCorruptionStarted!=="undefined"&&spreadCorruptionStarted)return false;
    if(source!=="record"&&!hasHimAccess())return false;
    ensureOverlay();if(!overlay.hidden&&!byId("seedPreflight").hidden)return false;
    previousFocus=document.activeElement;
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("SEED.EXE // PRE-FLIGHT");
    if(typeof pauseSessionTimer==="function")pauseSessionTimer();
    if(typeof pausePuppetMazeBackgroundMusic==="function")pausePuppetMazeBackgroundMusic();
    pauseSeedBackgroundAudio();
    resetGameState();syncHimSkipControls();
    byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;
    byId("seedPreflightProceed").disabled=false;byId("seedPreflightCancel").disabled=false;overlay.hidden=false;
    byId("seedPreflightProceed").focus();
    logAdmin(source==="record"?"MEETING_0318.OLD // SEED.EXE AUTO-LAUNCH REQUESTED":"HIM ADMIN // SEED.EXE PRE-FLIGHT REQUESTED");
    return true;
  }

  function resetGameState(){
    stopBalanceRestoredMusic();cancelSeedAudioFade();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;panelMoveIndex=0;clearDuplicateFrequencyPanel();stopSeedPngCorruption();resetSeedPanelPosition();
    if(audio){audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;}
    elapsedMs=0;startedAt=0;currentStage="channels";currentChannelIndex=0;currentMatchIndex=0;currentFinalIndex=0;currentRecallStage=0;clearRecallTimers();recallSeenSequences.clear();
    selectedFile=null;sortedFiles=new Set();finished=false;audioFailed=false;currentEffectLayer=0;
    nextInterferenceAt=INTERFERENCE_INTERVAL_MS;window.seedSortFailurePending=false;himSkippedStages=[];closeHimSkipPrompt(false);createSessionData();
  }

  function beginGame(){
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("SEED.EXE // FREQUENCY RECOVERY");
    byId("seedPreflight").hidden=true;byId("seedGame").hidden=false;byId("seedRecallError").hidden=true;byId("seedResult").hidden=true;
    byId("seedFrequencyPanel").hidden=false;byId("seedFileSort").hidden=true;
    document.body.classList.add("seed-performance-mode");
    renderFiles();renderActiveFrequency();syncHimSkipControls();updateLayer(0);
    const seedSoundtrackUrl=new URL("./roots%28seed%20replacement%29.mp3?v=20261208-03",document.baseURI).href;
    if(!audio){audio=new Audio();audio.preload="auto";audio.loop=true;audio.volume=.62;}
    audio.pause();
    if(audio.src!==seedSoundtrackUrl){audio.src=seedSoundtrackUrl;audio.load();}
    audio.currentTime=0;audio.playbackRate=1;audioFailed=false;
    try{audio.preservesPitch=true;}catch(error){}
    const playPromise=audio.play();
    if(playPromise&&typeof playPromise.catch==="function")playPromise.catch(()=>{
      audioFailed=true;const description=byId("seedLayerDescription");
      if(description&&!finished)description.textContent="AUDIO UNAVAILABLE // GAMEPLAY CONTINUES WITHOUT SOUND.";
    });
    startedAt=performance.now();elapsedMs=0;nextInterferenceAt=INTERFERENCE_INTERVAL_MS;
    stopTicker();ticker=window.setInterval(tick,500);startSeedBackgroundSpread();startSeedPngCorruption();startAmbientMessages();tick();
    logAdmin("SEED.EXE // EXECUTION AUTHORIZED // FREQUENCY MATCHING STARTED");
  }

  function renderActiveFrequency(){
    syncHimSkipControls();
    const panel=byId("seedFrequencyPanel");
    if(currentStage==="channels"){
      const channel=channels[currentChannelIndex];
      if(!channel){allChannelsMatched();return;}
      byId("seedStageKicker").textContent="FREQUENCY MATCHING // SITE BALANCE RECOVERY";
      byId("seedStageTitle").textContent="ALIGN THE SIGNAL";
      byId("seedStageCopy").textContent="Adjust the single active tuner until its signal matches the hidden reference. SCAN reports whether the setting is too low or too high.";
      byId("seedActiveFrequencyTitle").textContent="FREQUENCY 0"+channel.id;
      byId("seedActiveFrequencyCount").textContent=(currentChannelIndex+1)+" / 5";
      byId("seedFrequencyHelp").textContent=channel.targets.length+(channel.targets.length===1?" MATCH REQUIRED.":" MATCHES REQUIRED.");
      byId("seedMatchCount").textContent="MATCH "+(currentMatchIndex+1)+" / "+channel.targets.length;
      byId("seedMatchProgress").style.width=(currentMatchIndex/channel.targets.length*100)+"%";
      byId("seedFrequencyRange").value="60";byId("seedFrequencyRange").disabled=false;
      byId("seedFrequencyReadout").textContent="60 HZ";byId("seedFrequencyCheck").disabled=false;
      byId("seedFrequencyCheck").textContent="SCAN SIGNAL";byId("seedFrequencyStatus").textContent="SIGNAL READY // SCAN WHEN ALIGNED.";
      panel.hidden=false;byId("seedFileSort").hidden=true;updateFrequencyWave();return;
    }
    if(currentStage==="final"){
      byId("seedStageKicker").textContent="FINAL LAYER // BALANCE SYNCHRONIZATION";
      byId("seedStageTitle").textContent="STABILIZE THE SIGNAL";
      byId("seedStageCopy").textContent="One channel at a time. Match each remaining reference to complete the site's final synchronization.";
      byId("seedActiveFrequencyTitle").textContent="FINAL FREQUENCY 0"+(currentFinalIndex+1);
      byId("seedActiveFrequencyCount").textContent=(currentFinalIndex+1)+" / 5";
      byId("seedFrequencyHelp").textContent="FINAL SYNCHRONIZATION // ONE MATCH REQUIRED.";
      byId("seedMatchCount").textContent="FINAL MATCH "+(currentFinalIndex+1)+" / 5";
      byId("seedMatchProgress").style.width=(currentFinalIndex/5*100)+"%";
      byId("seedFrequencyRange").value="60";byId("seedFrequencyRange").disabled=false;
      byId("seedFrequencyReadout").textContent="60 HZ";byId("seedFrequencyCheck").disabled=false;
      byId("seedFrequencyCheck").textContent="SYNCHRONIZE";byId("seedFrequencyStatus").textContent="FINAL CHANNEL READY // MATCH THE REFERENCE.";
      panel.hidden=false;byId("seedFileSort").hidden=true;updateFrequencyWave();return;
    }
    panel.hidden=true;
  }

  function getCurrentFrequencyReference(){
    if(currentStage==="channels"&&channels[currentChannelIndex]){
      const channel=channels[currentChannelIndex];
      return {target:channel.targets[currentMatchIndex],tolerance:channel.tolerance,solveKey:"channel:"+currentChannelIndex+":"+currentMatchIndex};
    }
    if(currentStage==="final"&&currentFinalIndex<finalTargets.length){
      return {target:finalTargets[currentFinalIndex],tolerance:2,solveKey:"final:"+currentFinalIndex};
    }
    return null;
  }

  function activeFrequencyPanel(){
    return echoSolvePending?byId("seedFrequencyPanelDuplicate"):byId("seedFrequencyPanel");
  }

  function clearDuplicateFrequencyPanel(){
    const echoWindow=byId("seedEchoProgramWindow");
    if(echoWindow){
      if(echoWindow._seedResizeHandler)window.removeEventListener("resize",echoWindow._seedResizeHandler);
      echoWindow.remove();
    }
    const source=byId("seedFrequencyPanel");
    if(source){
      source.classList.remove("is-echo-source");
      const range=source.querySelector("#seedFrequencyRange");
      const scan=source.querySelector("#seedFrequencyCheck");
      if(range)range.disabled=false;
      if(scan)scan.disabled=false;
    }
    overlay?.classList.remove("is-echo-active");
    echoSolvePending=false;
  }

  function randomEchoStartingFrequency(reference){
    const min=20,max=100;
    const requiredGap=reference.tolerance+10;
    const available=[];
    for(let value=min;value<=max;value++){
      if(Math.abs(value-reference.target)>requiredGap)available.push(value);
    }
    return available[Math.floor(Math.random()*available.length)]??min;
  }

  function positionDuplicateFrequencyPanel(panel){
    const echoWindow=byId("seedEchoProgramWindow");
    if(!panel||!echoWindow||!echoSolvePending||!overlay||overlay.hidden)return;

    const mainWindow=byId("seedProgramWindow");
    if(!mainWindow)return;

    if(window.innerWidth>=1100){
      // Make the duplicate a free-positioned desktop window. Sample many
      // locations, preferring placements that do not cover the original app.
      if(echoWindow.parentElement!==overlay)overlay.appendChild(echoWindow);
      echoWindow.style.position="absolute";
      echoWindow.style.width="min(340px, calc(100vw - 28px))";
      echoWindow.style.maxHeight="min(78dvh,680px)";
      echoWindow.style.margin="0";
      echoWindow.style.transform="none";
      echoWindow.style.visibility="hidden";
      echoWindow.style.left="0px";
      echoWindow.style.top="0px";

      const overlayBounds=overlay.getBoundingClientRect();
      const mainBounds=mainWindow.getBoundingClientRect();
      const echoBounds=echoWindow.getBoundingClientRect();
      const pad=14,gap=18;
      const maxX=Math.max(pad,window.innerWidth-echoBounds.width-pad);
      const maxY=Math.max(pad,window.innerHeight-echoBounds.height-pad);
      let best=null,bestOverlap=Infinity;
      const clearSpots=[];

      for(let attempt=0;attempt<64;attempt++){
        const x=pad+Math.random()*Math.max(0,maxX-pad);
        const y=pad+Math.random()*Math.max(0,maxY-pad);
        const overlaps=!(
          x+echoBounds.width+gap<=mainBounds.left||
          x-gap>=mainBounds.right||
          y+echoBounds.height+gap<=mainBounds.top||
          y-gap>=mainBounds.bottom
        );
        const overlapWidth=Math.max(0,Math.min(x+echoBounds.width,mainBounds.right)-Math.max(x,mainBounds.left));
        const overlapHeight=Math.max(0,Math.min(y+echoBounds.height,mainBounds.bottom)-Math.max(y,mainBounds.top));
        const overlapArea=overlapWidth*overlapHeight;
        const candidate={x,y};
        if(!overlaps)clearSpots.push(candidate);
        if(overlapArea<bestOverlap){bestOverlap=overlapArea;best=candidate;}
      }

      const chosen=clearSpots.length
        ?clearSpots[Math.floor(Math.random()*clearSpots.length)]
        :best||{x:pad,y:pad};
      echoWindow.style.left=Math.round(chosen.x-overlayBounds.left)+"px";
      echoWindow.style.top=Math.round(chosen.y-overlayBounds.top)+"px";
      echoWindow.style.visibility="visible";
      echoWindow.dataset.seedWindowPosition=Math.round(chosen.x)+"-"+Math.round(chosen.y);
    }else{
      // On compact screens, preserve a full-width second window and bring its
      // controls into view as soon as the duplicate process appears.
      if(echoWindow.parentElement!==overlay)overlay.appendChild(echoWindow);
      echoWindow.style.position="relative";
      echoWindow.style.left="auto";
      echoWindow.style.top="auto";
      echoWindow.style.width="min(560px,100%)";
      echoWindow.style.maxHeight="min(58dvh,520px)";
      echoWindow.style.margin="0 auto";
      echoWindow.style.transform="translate3d(0,"+Math.round((Math.random()-.5)*8)+"px,0)";
      echoWindow.style.visibility="visible";
      echoWindow.dataset.seedWindowPosition="STACKED";
      if(window.innerWidth<=760){
        window.setTimeout(()=>{
          if(echoSolvePending&&echoWindow.isConnected){
            echoWindow.scrollIntoView({behavior:"smooth",block:"nearest"});
          }
        },100);
      }
    }
  }

  function spawnDuplicateFrequencyPanel(){
    const source=byId("seedFrequencyPanel"),host=byId("seedFrequencyPanels");
    const reference=getCurrentFrequencyReference();
    if(!source||!host||!reference||byId("seedEchoProgramWindow"))return false;

    // Create a second SEED.EXE window shell, not a card inside the original window.
    const echoWindow=document.createElement("section");
    echoWindow.id="seedEchoProgramWindow";
    echoWindow.className="seed-echo-program-window";
    echoWindow.setAttribute("role","dialog");
    echoWindow.setAttribute("aria-modal","false");
    echoWindow.setAttribute("aria-label","SEED.EXE duplicate window");

    const titlebar=document.createElement("header");
    titlebar.className="seed-echo-titlebar";
    const title=document.createElement("strong");
    title.textContent="SEED.EXE // ECHO INSTANCE";
    const windowStatus=document.createElement("span");
    windowStatus.className="seed-echo-window-status";
    windowStatus.textContent="PROCESS 02 // ACTIVE";
    titlebar.append(title,windowStatus);

    const body=document.createElement("div");
    body.className="seed-echo-window-body";

    const panel=document.createElement("section");
    panel.id="seedFrequencyPanelDuplicate";
    panel.className="seed-echo-independent-panel";
    panel.setAttribute("aria-label","Independent duplicate frequency tuner");

    const label=document.createElement("p");
    label.className="seed-duplicate-label";
    label.textContent="DUPLICATE SIGNAL // INDEPENDENT ECHO TUNER";

    const head=document.createElement("div");
    head.className="seed-channel-head";
    const channelTitle=document.createElement("strong");
    channelTitle.className="seed-channel-name";
    channelTitle.textContent="ECHO FREQUENCY";
    const count=document.createElement("span");
    count.className="seed-channel-count";
    count.textContent="SECOND WINDOW";
    head.append(channelTitle,count);

    const help=document.createElement("p");
    help.className="seed-channel-help";
    help.textContent="INDEPENDENT MATCH REQUIRED // ADJUST THIS CONTROL SEPARATELY.";

    const wave=document.createElement("div");
    wave.className="seed-frequency-wave";
    wave.setAttribute("aria-hidden","true");
    wave.innerHTML='<svg viewBox="0 0 320 56" preserveAspectRatio="none"><path class="seed-wave-path seed-wave-primary" d="M0 28 C12 28 16 8 32 8 S52 48 68 48 S88 14 104 14 S124 42 140 42 S160 10 176 10 S196 46 212 46 S232 18 248 18 S268 38 284 38 S304 28 320 28"/><path class="seed-wave-path seed-wave-secondary" d="M0 28 C18 28 22 18 40 18 S62 38 80 38 S102 20 120 20 S142 36 160 36 S182 17 200 17 S222 39 240 39 S262 21 280 21 S302 28 320 28"/></svg>';

    const rangeRow=document.createElement("div");
    rangeRow.className="seed-range-row";
    const range=document.createElement("input");
    range.id="seedFrequencyRangeDuplicate";
    range.type="range";
    range.min="20";
    range.max="100";
    range.step="1";
    range.value=String(randomEchoStartingFrequency(reference));
    range.setAttribute("aria-label","Adjust independent echo frequency");

    const readout=document.createElement("output");
    readout.className="seed-readout";
    readout.id="seedFrequencyReadoutDuplicate";
    readout.htmlFor=range.id;
    readout.textContent=range.value+" HZ";
    rangeRow.append(range,readout);

    const scan=document.createElement("button");
    scan.id="seedFrequencyCheckDuplicate";
    scan.className="seed-button seed-scan-button";
    scan.type="button";
    scan.textContent=currentStage==="final"?"SYNCHRONIZE ECHO":"SCAN ECHO SIGNAL";

    const status=document.createElement("p");
    status.id="seedFrequencyStatusDuplicate";
    status.className="seed-channel-status";
    status.setAttribute("role","status");
    status.setAttribute("aria-live","polite");
    status.textContent="ECHO SIGNAL READY // FIND ITS OWN FREQUENCY.";

    const skip=document.createElement("button");
    skip.type="button";
    skip.className="seed-button secondary seed-him-skip-control";
    skip.dataset.himSkip="frequency";
    skip.hidden=!hasHimAccess();
    skip.textContent=currentStage==="final"?"HIM ADMIN OVERRIDE // SKIP FINAL FREQUENCY":"HIM ADMIN OVERRIDE // SKIP FREQUENCY";

    panel.append(label,head,help,wave,rangeRow,scan,status,skip);
    body.appendChild(panel);
    echoWindow.append(titlebar,body);
    overlay.appendChild(echoWindow);
    overlay.classList.add("is-echo-active");

    range.addEventListener("input",()=>{
      readout.textContent=range.value+" HZ";
      updateFrequencyWave(panel);
    });
    scan.addEventListener("click",checkDuplicateFrequency);

    echoWindow._seedResizeHandler=()=>positionDuplicateFrequencyPanel(panel);
    window.addEventListener("resize",echoWindow._seedResizeHandler,{passive:true});
    positionDuplicateFrequencyPanel(panel);

    source.classList.add("is-echo-source");
    const sourceRange=source.querySelector("#seedFrequencyRange");
    const sourceScan=source.querySelector("#seedFrequencyCheck");
    if(sourceRange)sourceRange.disabled=true;
    if(sourceScan)sourceScan.disabled=true;
    const sourceStatus=source.querySelector("#seedFrequencyStatus");
    if(sourceStatus)sourceStatus.textContent="SOURCE MATCH ACCEPTED // ORIGINAL WINDOW LOCKED.";
    byId("seedStageCopy").textContent="The original SEED.EXE window is locked. A second SEED.EXE window has opened separately; its frequency is randomized. Match the echo instance to close it.";
    updateFrequencyWave(panel);
    return true;
  }

  function advanceMatchedFrequency(){
    if(currentStage==="channels"){
      currentMatchIndex++;
      let completedFrequency=false;
      if(currentMatchIndex>=channels[currentChannelIndex].targets.length){
        completedFrequency=true;
        currentChannelIndex++;
        currentMatchIndex=0;
        if(currentChannelIndex>=channels.length){
          queueSeedPanelMove();
          allChannelsMatched();
          return;
        }
      }
      renderActiveFrequency();
      if(completedFrequency)queueSeedPanelMove();
      return;
    }
    if(currentStage==="final"){
      currentFinalIndex++;
      if(currentFinalIndex>=finalTargets.length){
        beginRecallErrorSequence();
        return;
      }
      renderActiveFrequency();
      queueSeedPanelMove();
    }
  }

  function checkDuplicateFrequency(){
    if(finished||!echoSolvePending)return;
    const duplicate=byId("seedFrequencyPanelDuplicate");
    const range=duplicate?.querySelector('input[type="range"]');
    const status=duplicate?.querySelector(".seed-channel-status");
    const reference=getCurrentFrequencyReference();
    if(!range||!reference)return;
    const difference=Number(range.value)-reference.target;
    if(Math.abs(difference)<=reference.tolerance){
      if(status)status.textContent="ECHO MATCH ACCEPTED // DUPLICATE PANEL REMOVED.";
      logAdmin("SEED.EXE // DUPLICATE FREQUENCY PANEL SOLVED");
      clearDuplicateFrequencyPanel();
      advanceMatchedFrequency();
      return;
    }
    if(status)status.textContent=difference<0?"ECHO SIGNAL TOO LOW // INCREASE THE FREQUENCY.":"ECHO SIGNAL TOO HIGH // DECREASE THE FREQUENCY.";
  }

  function requireEchoSolve(solveKey){
    if(echoSolvePending)return true;
    const guaranteed=solveKey==="channel:1:0"||solveKey==="channel:3:0";
    if(!guaranteed&&Math.random()>=.10)return false;
    echoSolvePending=true;
    if(!spawnDuplicateFrequencyPanel()){
      echoSolvePending=false;
      return false;
    }
    byId("seedFrequencyStatus").textContent=guaranteed?"SOURCE MATCH ACCEPTED // GUARANTEED ECHO PANEL SPAWNED.":"SOURCE MATCH ACCEPTED // ECHO PANEL SPAWNED.";
    queueSeedPanelMove();
    logAdmin("SEED.EXE // "+(guaranteed?"GUARANTEED ":"")+"DUPLICATE PANEL SPAWNED // SECOND PANEL CREATED");
    return true;
  }
  function checkActiveFrequency(){
    if(finished||echoSolvePending)return;
    const value=Number(byId("seedFrequencyRange").value);
    const reference=getCurrentFrequencyReference();
    if(!reference)return;
    const difference=value-reference.target;
    if(Math.abs(difference)<=reference.tolerance){
      if(requireEchoSolve(reference.solveKey))return;
      advanceMatchedFrequency();
      return;
    }
    byId("seedFrequencyStatus").textContent=difference<0?"SIGNAL TOO LOW // INCREASE THE FREQUENCY.":"SIGNAL TOO HIGH // DECREASE THE FREQUENCY.";
  }
  function allChannelsMatched(){
    if(elapsedMs<LAYER_TWO_AT_MS){
      currentStage="waiting";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;
      byId("seedStageKicker").textContent="FREQUENCIES 01–05 // ACCEPTED";
      byId("seedStageTitle").textContent="SIGNALS HELD";
      byId("seedStageCopy").textContent="All five frequencies are stable. The archive will become accessible when Layer 2 begins.";
      byId("seedLayerDescription").textContent="ALL FIVE FREQUENCIES MATCHED // WAITING FOR LAYER 2.";
      syncHimSkipControls();
    }else beginFileSort();
  }

  function beginFileSort(){
    currentStage="files";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=false;
    byId("seedStageKicker").textContent="LAYER 2 // ARCHIVE RECONSTRUCTION";
    byId("seedStageTitle").textContent="RESTORE THE FILE INDEX";
    byId("seedStageCopy").textContent="Five records are selected from a larger archive each run. Read the hint attached to each file, then choose its destination.";
    byId("seedFileStatus").textContent="FILE SORT // 5 RANDOM RECORDS // SELECT A FILE, READ ITS HINT, THEN CHOOSE A FOLDER.";
    syncHimSkipControls();
    logAdmin("SEED.EXE // FIVE PRIMARY FREQUENCIES STABILIZED // ARCHIVE SORT ENABLED");
  }

  function renderFiles(){
    const grid=byId("seedFileGrid");grid.replaceChildren();
    files.forEach(file=>{
      const button=document.createElement("button");button.type="button";button.className="seed-file";
      button.dataset.seedFile=file.id;button.id="seedFile-"+file.id;button.setAttribute("aria-pressed","false");
      const name=document.createElement("strong");name.textContent=file.name;
      const clue=document.createElement("small");clue.textContent=file.clue;button.append(name,clue);grid.appendChild(button);
    });
  }

  function selectFile(id){
    if(finished||currentStage!=="files"||sortedFiles.has(id))return;
    selectedFile=id;
    overlay.querySelectorAll("[data-seed-file]").forEach(button=>button.setAttribute("aria-pressed",button.dataset.seedFile===id?"true":"false"));
    const file=files.find(item=>item.id===id);if(file)byId("seedFileStatus").textContent="SELECTED: "+file.name+" // CHOOSE A DESTINATION.";
  }

  function failSortingGame(){stopSeedPngCorruption();
    if(finished)return;
    finished=true;
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();stopAudio();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;resetSeedPanelPosition();
    if(overlay)overlay.hidden=true;
    window.seedSortFailurePending=true;
    logAdmin("SEED.EXE // INVALID ARCHIVE DESTINATION // MAZE FAILURE SCREEN");
    if(typeof triggerPuppetMazeFailure==="function"){
      triggerPuppetMazeFailure();
    }else{
      window.seedSortFailurePending=false;
      if(typeof showSpreadFinalScreen==="function")showSpreadFinalScreen();
    }
  }

  function retrySeedAfterSortFailure(){
    window.seedSortFailurePending=false;
    resetGameState();
    byId("seedPreflight").hidden=false;
    byId("seedGame").hidden=true;
    byId("seedResult").hidden=true;
    byId("seedCopyReward").hidden=false;
    byId("seedPreflightProceed").disabled=false;
    byId("seedPreflightCancel").disabled=false;
    overlay.hidden=false;
    if(typeof pauseSessionTimer==="function")pauseSessionTimer();
    if(typeof pausePuppetMazeBackgroundMusic==="function")pausePuppetMazeBackgroundMusic();
    byId("seedPreflightProceed").focus();
    logAdmin("SEED.EXE // RETRY AFTER ARCHIVE SORT FAILURE");
  }
  window.retrySeedAfterSortFailure=retrySeedAfterSortFailure;

  function placeSelectedFile(folder){
    if(!selectedFile||finished||currentStage!=="files"){byId("seedFileStatus").textContent="SELECT A FILE BEFORE CHOOSING A FOLDER.";return;}
    const file=files.find(item=>item.id===selectedFile);if(!file)return;
    if(file.destination!==folder){failSortingGame();return;}
    sortedFiles.add(file.id);
    const button=byId("seedFile-"+file.id);button.classList.add("is-sorted");button.setAttribute("aria-pressed","false");button.disabled=true;
    byId("seedFileStatus").textContent=file.name+" // FILED IN "+folder.toUpperCase()+".";selectedFile=null;
    if(sortedFiles.size===files.length)startFinalSync();
    else{overlay.querySelectorAll("[data-seed-file]").forEach(item=>item.setAttribute("aria-pressed","false"));queueSeedPanelMove();}
  }

  function startFinalSync(){
    restoreNormalAfterData();
    currentStage="final";currentFinalIndex=0;nextInterferenceAt=elapsedMs+8500;byId("seedFileSort").hidden=true;
    byId("seedStageKicker").textContent="FINAL LAYER // BALANCE SYNCHRONIZATION";
    byId("seedStageTitle").textContent="RESTORE THE FIVE SIGNALS";
    byId("seedStageCopy").textContent="The records are established. Complete the final synchronization while corruption continues to spread.";
    renderActiveFrequency();queueSeedPanelMove();
    logAdmin("SEED.EXE // ARCHIVE SORT COMPLETE // NORMAL VISUAL STATE RESTORED // FINAL SYNC STARTED");
  }

  function updateLayer(milliseconds){
    if(dataEstablished)return;
    const layer=milliseconds<LAYER_TWO_AT_MS?1:2;
    if(layer===currentEffectLayer)return;
    currentEffectLayer=layer;overlay.dataset.spreadLayer=String(layer);
    if(layer===1){
      byId("seedLayerLabel").textContent="LAYER 1 // SEED SIGNAL";
      byId("seedLayerDescription").textContent="INITIAL CORRUPTION // FREQUENCY RECOVERY IN PROGRESS.";
    }else{
      byId("seedLayerLabel").textContent="LAYER 2 // SPREAD PATTERN";
      byId("seedLayerDescription").textContent="SECONDARY CORRUPTION // ARCHIVE AND FINAL SIGNAL ACTIVE.";
      if(currentStage==="waiting")beginFileSort();
    }
    startEffects(layer);
    logAdmin(layer===1?"SEED.EXE // SPREAD VISUAL LAYER 1 ACTIVE":"SEED.EXE // SPREAD VISUAL LAYER 2 ACTIVE");
  }

  function startEffects(layer){
    stopEffects();
    const wordRate=layer===1?2600:1050,pixelRate=layer===1?1800:1450;
    spawnCorruptionWord(layer);spawnCorruptionPixels(layer);
    wordTimer=window.setInterval(()=>spawnCorruptionWord(layer),wordRate);
    pixelTimer=window.setInterval(()=>spawnCorruptionPixels(layer),pixelRate);
  }

  function stopEffects(){
    if(wordTimer!==null)window.clearInterval(wordTimer);
    if(pixelTimer!==null)window.clearInterval(pixelTimer);
    wordTimer=null;pixelTimer=null;
    if(overlay)byId("seedCorruptionLayer")?.replaceChildren();
  }

  function spawnCorruptionWord(layer){
    if(document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedCorruptionLayer");if(!host)return;
    const word=document.createElement("span");word.className="seed-corruption-word";
    word.textContent=CORRUPTION_WORDS[Math.floor(Math.random()*CORRUPTION_WORDS.length)];
    word.style.left=(4+Math.random()*76).toFixed(1)+"%";
    word.style.top=(12+Math.random()*72).toFixed(1)+"%";
    word.style.setProperty("--seed-word-life",(layer===1?4200:2600)+Math.floor(Math.random()*900)+"ms");
    host.appendChild(word);
    const cap=layer===1?3:5;
    while(host.querySelectorAll(".seed-corruption-word").length>cap)host.querySelector(".seed-corruption-word")?.remove();
    word.addEventListener("animationend",()=>word.remove(),{once:true});
  }

  function spawnCorruptionPixels(layer){
    if(document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedCorruptionLayer");if(!host)return;
    const count=layer===1?2:4;
    for(let i=0;i<count;i++){
      const pixel=document.createElement("i");pixel.className="seed-corruption-pixel";
      pixel.style.left=(Math.random()*96).toFixed(1)+"%";pixel.style.top=(Math.random()*96).toFixed(1)+"%";
      pixel.style.width=(layer===1?3+Math.random()*15:5+Math.random()*28).toFixed(0)+"px";
      pixel.style.height=(1+Math.random()*(layer===1?3:6)).toFixed(0)+"px";
      pixel.style.setProperty("--seed-pixel-life",(layer===1?850:950)+"ms");
      host.appendChild(pixel);pixel.addEventListener("animationend",()=>pixel.remove(),{once:true});
    }
    const cap=layer===1?8:16;
    while(host.querySelectorAll(".seed-corruption-pixel").length>cap)host.querySelector(".seed-corruption-pixel")?.remove();
  }

  function tick(){
    if(document.hidden||!startedAt||finished||overlay.hidden||byId("seedGame").hidden)return;
    elapsedMs=Math.min(GAME_DURATION_MS,performance.now()-startedAt);
    const remaining=Math.max(0,Math.ceil((GAME_DURATION_MS-elapsedMs)/1000));
    byId("seedGameClock").textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");
    byId("seedProgressFill").style.width=Math.min(100,elapsedMs/GAME_DURATION_MS*100)+"%";
    updateLayer(elapsedMs);
    updateSeedBackgroundSpread(elapsedMs);
    if(elapsedMs>=nextInterferenceAt){nextInterferenceAt=elapsedMs+(currentStage==="final"?8500:INTERFERENCE_INTERVAL_MS);triggerProgressInterference();}
    if(elapsedMs>=GAME_DURATION_MS)failGame();
  }

  function stopTicker(){if(ticker!==null)window.clearInterval(ticker);ticker=null;}
  function stopAudio(){if(!audio)return;cancelSeedAudioFade();audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;}

  function cancelSeedAudioFade(){
    if(seedAudioFadeTimer!==null)window.clearInterval(seedAudioFadeTimer);
    seedAudioFadeTimer=null;
  }
  function stopBalanceRestoredMusic(){
    balanceAudioTakeoverActive=false;
    if(balanceMusicFadeTimer!==null)window.clearInterval(balanceMusicFadeTimer);
    balanceMusicFadeTimer=null;
    if(balanceRestoredAudio){
      balanceRestoredAudio.pause();
      balanceRestoredAudio.currentTime=0;
      balanceRestoredAudio.volume=0;
    }
  }
  function prepareBalanceRestoredMusic(){
    if(!balanceRestoredAudio){
      const source=new URL("./OminousMusicByKvbii.mp3?v=20261208-balance-panel-01",document.baseURI).href;
      balanceRestoredAudio=new Audio(source);
      balanceRestoredAudio.preload="auto";
      balanceRestoredAudio.loop=true;
    }
    balanceRestoredAudio.loop=true;
    balanceRestoredAudio.volume=0;
    if(balanceRestoredAudio.paused){
      const playback=balanceRestoredAudio.play();
      if(playback&&typeof playback.catch==="function")playback.catch(()=>{
        logAdmin("BALANCE RESTORED // OMINOUS MUSIC PLAYBACK BLOCKED BY BROWSER POLICY");
      });
    }
  }
  function playBalanceRestoredMusic(){
    prepareBalanceRestoredMusic();
    const started=performance.now(),duration=1600;
    balanceMusicFadeTimer=window.setInterval(()=>{
      const progress=Math.min(1,(performance.now()-started)/duration);
      if(balanceRestoredAudio)balanceRestoredAudio.volume=BALANCE_MUSIC_VOLUME*progress;
      if(progress>=1){
        if(balanceMusicFadeTimer!==null)window.clearInterval(balanceMusicFadeTimer);
        balanceMusicFadeTimer=null;
      }
    },40);
  }
  function fadeSeedAudioIntoBalanceMusic(){
    balanceAudioTakeoverActive=true;
    cancelSeedAudioFade();
    // Start the next track silently while the final input still has user
    // activation, so browser autoplay rules do not block the later transition.
    prepareBalanceRestoredMusic();
    if(!audio){
      playBalanceRestoredMusic();
      return;
    }
    const startVolume=audio.volume;
    if(audio.paused||startVolume<=0){
      audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;
      playBalanceRestoredMusic();
      return;
    }
    const started=performance.now(),duration=2200;
    seedAudioFadeTimer=window.setInterval(()=>{
      const progress=Math.min(1,(performance.now()-started)/duration);
      audio.volume=Math.max(0,startVolume*(1-progress));
      if(progress>=1){
        cancelSeedAudioFade();
        audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;
        playBalanceRestoredMusic();
      }
    },40);
  }
  function syncSeedRecoveryCodeToTestKey(){
    if(!recoveryCodeGenerated)return false;
    const keyOne=document.getElementById("puppetPathYesAnswer1");
    if(!keyOne)return false;
    keyOne.value=CODE_REWARD;
    keyOne.defaultValue=CODE_REWARD;
    keyOne.setAttribute("value",CODE_REWARD);
    keyOne.dispatchEvent(new Event("input",{bubbles:true}));
    return true;
  }
  window.applySeedRecoveryCodeToTestKey=syncSeedRecoveryCodeToTestKey;
  window.isSeedBalanceAudioActive=()=>balanceAudioTakeoverActive;

  const RECALL_COLORS=[
    {id:"white",label:"WHITE"},{id:"blue",label:"BLUE"},
    {id:"yellow",label:"YELLOW"},{id:"red",label:"RED"}
  ];
  const RECALL_LENGTHS=[3,3,3,3,3];
  let recallSequence=[],recallInput=[],recallTimers=[],recallPlayback=false,recallSeenSequences=new Set();

  function clearRecallTimers(){
    recallTimers.forEach(timer=>window.clearTimeout(timer));recallTimers=[];
    recallPlayback=false;
  }
  function ensureRecallRuntime(){
    if(!startedAt||finished||!overlay||overlay.hidden||byId("seedGame").hidden)return;
    if(ticker===null) ticker=window.setInterval(tick,500);
    if(!backgroundSpreadActive)startSeedBackgroundSpread();
    if(backgroundSpreadActive)updateSeedBackgroundSpread(elapsedMs);
    if(wordTimer===null||pixelTimer===null)startEffects(currentEffectLayer||2);
    if(pngCorruptionTimer===null)startSeedPngCorruption();
    if(ambientMessageTimeout===null&&ambientTypingTimer===null&&!ambientMessageNode)startAmbientMessages();
    if(audio){
      audio.loop=true;
      if(audio.paused){
        const playback=audio.play();
        if(playback&&typeof playback.catch==="function")playback.catch(()=>{
          audioFailed=true;
          const description=byId("seedLayerDescription");
          if(description&&!finished)description.textContent="AUDIO UNAVAILABLE // GAMEPLAY CONTINUES WITHOUT SOUND.";
        });
      }
    }
    tick();
  }
  function beginRecallErrorSequence(){
    clearDuplicateFrequencyPanel();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=null;resetSeedPanelPosition();
    clearRecallTimers();currentStage="recall";currentRecallStage=0;recallSeenSequences.clear();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedResult").hidden=true;
    byId("seedRecallError").hidden=false;
    syncHimSkipControls();
    byId("seedLayerLabel").textContent="FINAL MINIGAME // REPEAT THE SIGNAL";
    byId("seedLayerDescription").textContent="SESSION CLOCK ACTIVE // ROOTS AUDIO LOOPING // SPREAD.EXE CONTINUES.";
    ensureRecallRuntime();
    renderRecallErrorStage();
    logAdmin("SEED.EXE // FINAL MINIGAME STARTED // TIMER, TEXT, CORRUPTION, SPREAD AND ROOTS AUDIO REMAIN ACTIVE");
  }
  function renderRecallErrorStage(){
    ensureRecallRuntime();
    syncHimSkipControls();
    clearRecallTimers();recallInput=[];
    const length=RECALL_LENGTHS[currentRecallStage];
    let candidateSequence="";
    do{
      candidateSequence=Array.from({length},()=>RECALL_COLORS[Math.floor(Math.random()*RECALL_COLORS.length)].id).join("|");
    }while(recallSeenSequences.has(candidateSequence));
    recallSeenSequences.add(candidateSequence);
    recallSequence=candidateSequence.split("|");
    byId("seedRecallCount").textContent=String(currentRecallStage+1).padStart(2,"0")+" / 05";
    byId("seedRecallCode").textContent="RECALL ERROR 0"+(currentRecallStage+1)+" // PATTERN MEMORY";
    byId("seedRecallTitle").textContent=["REPEAT THE SIGNAL.","RECOGNIZE THE PATTERN.","REBUILD THE SEQUENCE.","THE SIGNAL RETURNS.","FINAL MEMORY CHECK."][currentRecallStage];
    byId("seedRecallCopy").textContent=[
      "Observe the three-color sequence. When it ends, repeat it in the same order.",
      "A new pattern has appeared. Memorize all three colors, then repeat them.",
      "The signal has shifted. Reconstruct this randomized three-color sequence.",
      "Another pattern detected. Repeat the colors in the exact order shown.",
      "Final memory check. One last randomized three-color sequence remains."
    ][currentRecallStage];
    byId("seedRecallStatus").textContent="SEQUENCE LENGTH // "+length+" // PREPARING PLAYBACK";
    byId("seedRecallProgress").textContent="INPUT // 00 / "+String(length).padStart(2,"0");
    byId("seedRecallCue").className="seed-recall-cue";
    byId("seedRecallCue").textContent="READY";
    byId("seedRecallColors").querySelectorAll("button").forEach(button=>{button.disabled=true;button.classList.remove("is-active");});
    const replay=byId("seedRecallReplay");if(replay)replay.disabled=true;
    playRecallSequence();
  }
  function playRecallSequence(){
    clearRecallTimers();recallPlayback=true;recallInput=[];
    const cue=byId("seedRecallCue"),buttons=byId("seedRecallColors").querySelectorAll("button");
    buttons.forEach(button=>{button.disabled=true;button.classList.remove("is-active");});
    if(byId("seedRecallReplay"))byId("seedRecallReplay").disabled=true;
    byId("seedRecallStatus").textContent="OBSERVE // SIGNAL PLAYBACK";
    const steps=recallSequence.length;
    recallSequence.forEach((color,index)=>{
      const showTimer=window.setTimeout(()=>{
        cue.className="seed-recall-cue is-"+color;
        cue.textContent=RECALL_COLORS.find(item=>item.id===color).label;
      },index*850);
      const hideTimer=window.setTimeout(()=>{
        cue.className="seed-recall-cue";cue.textContent="—";
      },index*850+560);
      recallTimers.push(showTimer,hideTimer);
    });
    const finishTimer=window.setTimeout(()=>{
      recallPlayback=false;cue.className="seed-recall-cue";cue.textContent="YOUR TURN";
      buttons.forEach(button=>button.disabled=false);
      if(byId("seedRecallReplay"))byId("seedRecallReplay").disabled=false;
      byId("seedRecallStatus").textContent="REPEAT THE COLORS IN ORDER.";
    },steps*850+100);
    recallTimers.push(finishTimer);
  }
  function handleRecallColor(color){
    if(currentStage!=="recall"||finished||recallPlayback||recallInput.length>=recallSequence.length)return;
    const expected=recallSequence[recallInput.length];
    if(color!==expected){
      recallInput=[];byId("seedRecallProgress").textContent="INPUT // 00 / "+String(recallSequence.length).padStart(2,"0");
      byId("seedRecallStatus").textContent="PATTERN MISMATCH // REPLAYING SIGNAL";
      byId("seedRecallCue").className="seed-recall-cue";byId("seedRecallCue").textContent="RETRY";
      byId("seedRecallColors").querySelectorAll("button").forEach(button=>button.disabled=true);
      const timer=window.setTimeout(playRecallSequence,850);recallTimers.push(timer);return;
    }
    recallInput.push(color);
    byId("seedRecallProgress").textContent="INPUT // "+String(recallInput.length).padStart(2,"0")+" / "+String(recallSequence.length).padStart(2,"0");
    if(recallInput.length===recallSequence.length){
      byId("seedRecallColors").querySelectorAll("button").forEach(button=>button.disabled=true);
      byId("seedRecallStatus").textContent="PATTERN ACCEPTED // MEMORY MATCH";
      byId("seedRecallCue").className="seed-recall-cue is-accepted";byId("seedRecallCue").textContent="MATCH";
      if(currentRecallStage===RECALL_LENGTHS.length-1){
        prepareBalanceRestoredMusic();
        stopTicker();
      }
      const timer=window.setTimeout(()=>{
        currentRecallStage++;
        if(currentRecallStage>=RECALL_LENGTHS.length){
          logAdmin("SEED.EXE // ALL FIVE RANDOM THREE-COLOR RECALL PATTERNS ACCEPTED // SESSION CLOCK STOPPED ON PLAYER SUCCESS");
          completeGame();return;
        }
        renderRecallErrorStage();
      },950);recallTimers.push(timer);
    }
  }

  function completeGame(){clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    finished=true;stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();cancelSeedAudioFade();if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=null;resetSeedPanelPosition();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedRecallError").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="BALANCE RESTORED";
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("BALANCE RESTORED // SEED.EXE");
    byId("seedResultCopy").textContent=himSkippedStages.length?
      "SEED.EXE execution completed. HIM ADMIN OVERRIDE bypassed "+himSkippedStages.length+" stage(s). One recovery code generated.":
      "Five frequencies stabilized. Five records placed. Final synchronization accepted. One recovery code generated.";
    byId("seedRewardCode").textContent=CODE_REWARD;
    recoveryCodeGenerated=true;
    syncSeedRecoveryCodeToTestKey();
    fadeSeedAudioIntoBalanceMusic();
    byId("seedLayerLabel").textContent="SYSTEM STATUS // BALANCED";
    byId("seedLayerDescription").textContent="SEED.EXE // PROCESS COMPLETE.";
    logAdmin("SEED.EXE // BALANCE RESTORED // RECOVERY CODE GENERATED");
  }

  function failGame(){clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    if(finished)return;
    finished=true;
    stopBalanceRestoredMusic();cancelSeedAudioFade();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();stopAudio();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;resetSeedPanelPosition();
    if(overlay)overlay.hidden=true;
    window.seedSortFailurePending=false;
    logAdmin("SEED.EXE // TIMER EXPIRED // SPREAD FINAL MESSAGE");
    if(typeof showSpreadFinalScreen==="function"){
      showSpreadFinalScreen();
      return;
    }
    const finalScreen=document.createElement("div");
    finalScreen.id="spreadFinalScreen";
    const message=document.createElement("span");
    message.id="spreadFinalMessage";
    message.textContent="i hear your thoughts.";
    finalScreen.appendChild(message);
    document.body.appendChild(finalScreen);
    document.title="I HEAR YOUR THOUGHTS";
  }

  async function copyReward(){
    const status=byId("seedCopyStatus");
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(CODE_REWARD);status.textContent="CODE COPIED.";}
      else{
        const selection=document.createElement("textarea");selection.value=CODE_REWARD;selection.setAttribute("readonly","");
        selection.style.position="fixed";selection.style.opacity="0";document.body.appendChild(selection);selection.select();
        const copied=document.execCommand("copy");selection.remove();status.textContent=copied?"CODE COPIED.":"SELECT THE CODE ABOVE TO COPY IT.";
      }
    }catch(error){status.textContent="COPY BLOCKED // SELECT THE CODE ABOVE MANUALLY.";}
  }

  function terminateSeedProgramForSpread(reason="INSPECTION DETECTED"){
    if(!overlay)return false;
    const wasVisible=!overlay.hidden;
    stopBalanceRestoredMusic();cancelSeedAudioFade();
    clearRecallTimers();
    clearDuplicateFrequencyPanel();
    closeHimSkipPrompt(false);
    stopSeedPngCorruption();
    stopAmbientMessages();
    stopTicker();
    stopEffects();
    stopSeedBackgroundSpread();
    clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;
    stopAudio();
    resetSeedPanelPosition();
    finished=true;
    startedAt=0;
    pendingHimSkip=null;
    overlay.hidden=true;
    overlay.setAttribute("aria-hidden","true");
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("SPREAD.EXE // EXECUTION");
    logAdmin("SEED.EXE // ALL ACTIVE PANELS TERMINATED BY SPREAD.EXE // "+reason);
    return wasVisible;
  }

  function closeProgram(){stopBalanceRestoredMusic();cancelSeedAudioFade();clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;stopAudio();resetSeedPanelPosition();if(overlay)overlay.hidden=true;
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("DESKTOP RESUMED");
    if(typeof resumePuppetMazeBackgroundMusic==="function")resumePuppetMazeBackgroundMusic();
    resumeSeedBackgroundAudio();
    if(typeof resumeSessionTimer==="function")resumeSessionTimer();
    if(previousFocus&&typeof previousFocus.focus==="function"){try{previousFocus.focus();}catch(error){}}
    logAdmin("SEED.EXE // SESSION CLOSED");
  }
  window.terminateSeedProgramForSpread=terminateSeedProgramForSpread;
  window.startSeedProgram=startSeedProgram;
})();