(() => {
  "use strict";
  const GAME_DURATION_MS = 210000;
  const LAYER_TWO_AT_MS = 90000;
  const CODE_REWARD = "736565642e6578652d3035";
  const CHANNELS = [
    {id:1,targets:[47],tolerance:5},
    {id:2,targets:[62],tolerance:4},
    {id:3,targets:[39,76],tolerance:3},
    {id:4,targets:[54,83,68],tolerance:2},
    {id:5,targets:[32,71,91],tolerance:2}
  ];
  const FINAL_TARGETS = [36,52,67,81,94];
  const FILES = [
    {id:"seed-manifest",name:"seed_manifest.dat",clue:"CORE INDEX // CREATED BY SEED",destination:"system"},
    {id:"kernel-map",name:"kernel_map.sys",clue:"BOOT STRUCTURE // VERIFIED SYSTEM FILE",destination:"system"},
    {id:"meeting-record",name:"meeting_0318.old",clue:"RECOVERED DISCUSSION // HISTORICAL RECORD",destination:"archive"},
    {id:"voice-fragment",name:"voice_fragment.wav",clue:"RETAINED AUDIO // SOURCE RECORD",destination:"archive"},
    {id:"spread-trace",name:"spread_trace.tmp",clue:"UNVERIFIED EXECUTION TRACE // DAMAGED",destination:"quarantine"}
  ];
  const CORRUPTION_WORDS=["SEED.","SPREAD.","RESTORE.","BALANCE.","YOU."];
  let overlay=null,audio=null,startedAt=0,ticker=null,wordTimer=null,pixelTimer=null;
  let elapsedMs=0,currentStage="channels",currentChannelIndex=0,currentMatchIndex=0,currentFinalIndex=0;
  let selectedFile=null,sortedFiles=new Set(),finished=false,audioFailed=false,currentEffectLayer=0,previousFocus=null;
  const byId=id=>overlay?overlay.querySelector("#"+id):null;
  function hasHimAccess(){return typeof himAdminEntry!=="undefined"&&himAdminEntry===true;}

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
            <p class="seed-warning-line">AUDIO NOTICE: The local soundtrack <strong>seed.mp3</strong> will play during the session. Audio starts only after you select PROCEED.</p>
            <p class="seed-warning-line">SESSION LENGTH: 03:30. Frequencies appear one at a time, followed by archive sorting and final synchronization.</p>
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
            <section id="seedFrequencyPanel" aria-label="Active frequency tuner">
              <div class="seed-channel-head">
                <strong class="seed-channel-name" id="seedActiveFrequencyTitle">FREQUENCY 01</strong>
                <span class="seed-channel-count" id="seedActiveFrequencyCount">1 / 5</span>
              </div>
              <p class="seed-channel-help" id="seedFrequencyHelp">ONE MATCH REQUIRED.</p>
              <div class="seed-match-track" aria-hidden="true"><div id="seedMatchProgress"></div></div>
              <p class="seed-match-count" id="seedMatchCount">MATCH 1 / 1</p>
              <div class="seed-range-row">
                <input id="seedFrequencyRange" type="range" min="20" max="100" step="1" value="60" aria-label="Adjust active frequency">
                <output class="seed-readout" id="seedFrequencyReadout" for="seedFrequencyRange">60 HZ</output>
              </div>
              <button id="seedFrequencyCheck" class="seed-button seed-scan-button" type="button">SCAN SIGNAL</button>
              <p id="seedFrequencyStatus" class="seed-channel-status" role="status" aria-live="polite">SIGNAL READY // SCAN WHEN ALIGNED.</p>
            </section>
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
    document.body.appendChild(overlay);
    byId("seedGameExit").addEventListener("click",closeProgram);
    byId("seedPreflightCancel").addEventListener("click",closeProgram);
    byId("seedPreflightProceed").addEventListener("click",beginGame);
    byId("seedFrequencyCheck").addEventListener("click",checkActiveFrequency);
    byId("seedCopyReward").addEventListener("click",copyReward);
    byId("seedReturnTerminal").addEventListener("click",closeProgram);
    byId("seedFrequencyRange").addEventListener("input",()=>{
      byId("seedFrequencyReadout").textContent=byId("seedFrequencyRange").value+" HZ";
    });
    overlay.addEventListener("click",event=>{
      const target=event.target;if(!(target instanceof Element))return;
      const fileButton=target.closest("[data-seed-file]");if(fileButton)selectFile(fileButton.dataset.seedFile);
      const folderButton=target.closest("[data-seed-folder]");if(folderButton)placeSelectedFile(folderButton.dataset.seedFolder);
    });
  }

  function logAdmin(message){try{if(typeof recordLoopedLog==="function")recordLoopedLog(message,"ADMIN");}catch(error){}}
  function startSeedProgram(source="him"){
    if(source!=="record"&&!hasHimAccess())return false;
    ensureOverlay();if(!overlay.hidden&&!byId("seedPreflight").hidden)return false;
    previousFocus=document.activeElement;
    if(typeof pauseSessionTimer==="function")pauseSessionTimer();
    if(typeof pausePuppetMazeBackgroundMusic==="function")pausePuppetMazeBackgroundMusic();
    resetGameState();
    byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;
    byId("seedPreflightProceed").disabled=false;byId("seedPreflightCancel").disabled=false;overlay.hidden=false;
    byId("seedPreflightProceed").focus();
    logAdmin(source==="record"?"MEETING_0318.OLD // SEED.EXE AUTO-LAUNCH REQUESTED":"HIM ADMIN // SEED.EXE PRE-FLIGHT REQUESTED");
    return true;
  }

  function resetGameState(){
    stopTicker();stopEffects();if(audio){audio.pause();audio.currentTime=0;}
    elapsedMs=0;startedAt=0;currentStage="channels";currentChannelIndex=0;currentMatchIndex=0;currentFinalIndex=0;
    selectedFile=null;sortedFiles=new Set();finished=false;audioFailed=false;currentEffectLayer=0;
  }

  function beginGame(){
    byId("seedPreflight").hidden=true;byId("seedGame").hidden=false;byId("seedResult").hidden=true;
    byId("seedFrequencyPanel").hidden=false;byId("seedFileSort").hidden=true;
    renderFiles();renderActiveFrequency();updateLayer(0);
    if(!audio){audio=new Audio("./seed.mp3");audio.preload="auto";audio.loop=false;audio.volume=.62;}
    audio.pause();audio.currentTime=0;audioFailed=false;
    audio.playbackRate=Number.isFinite(audio.duration)&&audio.duration>0?Math.min(1.25,Math.max(.75,audio.duration/(GAME_DURATION_MS/1000))):.9;
    try{audio.preservesPitch=true;}catch(error){}
    const playPromise=audio.play();
    if(playPromise&&typeof playPromise.catch==="function")playPromise.catch(()=>{
      audioFailed=true;const description=byId("seedLayerDescription");
      if(description&&!finished)description.textContent="AUDIO UNAVAILABLE // GAMEPLAY CONTINUES WITHOUT SOUND.";
    });
    startedAt=performance.now();elapsedMs=0;stopTicker();ticker=window.setInterval(tick,200);tick();
    logAdmin("SEED.EXE // EXECUTION AUTHORIZED // FREQUENCY MATCHING STARTED");
  }

  function renderActiveFrequency(){
    const panel=byId("seedFrequencyPanel");
    if(currentStage==="channels"){
      const channel=CHANNELS[currentChannelIndex];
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
      panel.hidden=false;byId("seedFileSort").hidden=true;return;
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
      panel.hidden=false;byId("seedFileSort").hidden=true;return;
    }
    panel.hidden=true;
  }

  function checkActiveFrequency(){
    if(finished)return;
    const value=Number(byId("seedFrequencyRange").value);
    if(currentStage==="channels"){
      const channel=CHANNELS[currentChannelIndex];if(!channel)return;
      const target=channel.targets[currentMatchIndex],difference=value-target;
      if(Math.abs(difference)<=channel.tolerance){
        currentMatchIndex++;
        if(currentMatchIndex>=channel.targets.length){
          currentChannelIndex++;currentMatchIndex=0;
          if(currentChannelIndex>=CHANNELS.length){allChannelsMatched();return;}
        }
        renderActiveFrequency();return;
      }
      byId("seedFrequencyStatus").textContent=difference<0?"SIGNAL TOO LOW // INCREASE THE FREQUENCY.":"SIGNAL TOO HIGH // DECREASE THE FREQUENCY.";
      return;
    }
    if(currentStage==="final"){
      const target=FINAL_TARGETS[currentFinalIndex],difference=value-target;
      if(Math.abs(difference)<=2){
        currentFinalIndex++;
        if(currentFinalIndex>=FINAL_TARGETS.length){completeGame();return;}
        renderActiveFrequency();return;
      }
      byId("seedFrequencyStatus").textContent=difference<0?"FINAL SIGNAL TOO LOW // INCREASE THE FREQUENCY.":"FINAL SIGNAL TOO HIGH // DECREASE THE FREQUENCY.";
    }
  }

  function allChannelsMatched(){
    if(elapsedMs<LAYER_TWO_AT_MS){
      currentStage="waiting";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;
      byId("seedStageKicker").textContent="FREQUENCIES 01–05 // ACCEPTED";
      byId("seedStageTitle").textContent="SIGNALS HELD";
      byId("seedStageCopy").textContent="All five frequencies are stable. The archive will become accessible when Layer 2 begins.";
      byId("seedLayerDescription").textContent="ALL FIVE FREQUENCIES MATCHED // WAITING FOR LAYER 2.";
    }else beginFileSort();
  }

  function beginFileSort(){
    currentStage="files";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=false;
    byId("seedStageKicker").textContent="LAYER 2 // ARCHIVE RECONSTRUCTION";
    byId("seedStageTitle").textContent="RESTORE THE FILE INDEX";
    byId("seedStageCopy").textContent="Sort each recovered file into the correct folder. Then complete the final frequency synchronization.";
    byId("seedFileStatus").textContent="FILE SORT // SELECT THE FIRST RECORD.";
    logAdmin("SEED.EXE // FIVE PRIMARY FREQUENCIES STABILIZED // ARCHIVE SORT ENABLED");
  }

  function renderFiles(){
    const grid=byId("seedFileGrid");grid.replaceChildren();
    FILES.forEach(file=>{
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
    const file=FILES.find(item=>item.id===id);if(file)byId("seedFileStatus").textContent="SELECTED: "+file.name+" // CHOOSE A DESTINATION.";
  }

  function placeSelectedFile(folder){
    if(!selectedFile||finished||currentStage!=="files"){byId("seedFileStatus").textContent="SELECT A FILE BEFORE CHOOSING A FOLDER.";return;}
    const file=FILES.find(item=>item.id===selectedFile);if(!file)return;
    if(file.destination!==folder){byId("seedFileStatus").textContent="DESTINATION REJECTED // CHECK THE FILE ORIGIN.";return;}
    sortedFiles.add(file.id);
    const button=byId("seedFile-"+file.id);button.classList.add("is-sorted");button.setAttribute("aria-pressed","false");button.disabled=true;
    byId("seedFileStatus").textContent=file.name+" // FILED IN "+folder.toUpperCase()+".";selectedFile=null;
    if(sortedFiles.size===FILES.length)startFinalSync();
    else overlay.querySelectorAll("[data-seed-file]").forEach(item=>item.setAttribute("aria-pressed","false"));
  }

  function startFinalSync(){
    currentStage="final";currentFinalIndex=0;byId("seedFileSort").hidden=true;
    byId("seedStageKicker").textContent="FINAL LAYER // BALANCE SYNCHRONIZATION";
    byId("seedStageTitle").textContent="RESTORE THE FIVE SIGNALS";
    byId("seedStageCopy").textContent="The records are in place. Match each remaining frequency individually to complete the recovery.";
    renderActiveFrequency();logAdmin("SEED.EXE // ARCHIVE SORT COMPLETE // FINAL SYNC STARTED");
  }

  function updateLayer(milliseconds){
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
    const wordRate=layer===1?2050:620,pixelRate=layer===1?1120:780;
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
    if(!overlay||overlay.hidden||finished)return;
    const host=byId("seedCorruptionLayer");if(!host)return;
    const word=document.createElement("span");word.className="seed-corruption-word";
    word.textContent=CORRUPTION_WORDS[Math.floor(Math.random()*CORRUPTION_WORDS.length)];
    word.style.left=(4+Math.random()*76).toFixed(1)+"%";
    word.style.top=(12+Math.random()*72).toFixed(1)+"%";
    word.style.setProperty("--seed-word-life",(layer===1?4200:2600)+Math.floor(Math.random()*900)+"ms");
    host.appendChild(word);
    const cap=layer===1?3:8;
    while(host.querySelectorAll(".seed-corruption-word").length>cap)host.querySelector(".seed-corruption-word")?.remove();
    word.addEventListener("animationend",()=>word.remove(),{once:true});
  }

  function spawnCorruptionPixels(layer){
    if(!overlay||overlay.hidden||finished)return;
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
    const cap=layer===1?12:30;
    while(host.querySelectorAll(".seed-corruption-pixel").length>cap)host.querySelector(".seed-corruption-pixel")?.remove();
  }

  function tick(){
    if(!startedAt||finished||overlay.hidden||byId("seedGame").hidden)return;
    elapsedMs=Math.min(GAME_DURATION_MS,performance.now()-startedAt);
    const remaining=Math.max(0,Math.ceil((GAME_DURATION_MS-elapsedMs)/1000));
    byId("seedGameClock").textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");
    byId("seedProgressFill").style.width=Math.min(100,elapsedMs/GAME_DURATION_MS*100)+"%";
    updateLayer(elapsedMs);
    if(elapsedMs>=GAME_DURATION_MS)failGame();
  }

  function stopTicker(){if(ticker!==null)window.clearInterval(ticker);ticker=null;}
  function stopAudio(){if(!audio)return;audio.pause();audio.currentTime=0;}

  function completeGame(){
    finished=true;stopTicker();stopEffects();stopAudio();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="BALANCE RESTORED";
    byId("seedResultCopy").textContent="Five frequencies stabilized. Five records placed. Final synchronization accepted. One recovery code generated.";
    byId("seedRewardCode").textContent=CODE_REWARD;
    byId("seedLayerLabel").textContent="SYSTEM STATUS // BALANCED";
    byId("seedLayerDescription").textContent="SEED.EXE // PROCESS COMPLETE.";
    logAdmin("SEED.EXE // BALANCE RESTORED // RECOVERY CODE GENERATED");
  }

  function failGame(){
    finished=true;stopTicker();stopEffects();stopAudio();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="TIME LIMIT REACHED";
    byId("seedResultCopy").textContent="The site's balance remains unresolved. Restart SEED.EXE to try again.";
    byId("seedRewardCode").textContent="NO CODE GENERATED";byId("seedCopyReward").hidden=true;
    const actions=byId("seedReturnTerminal").parentElement,retry=document.createElement("button");
    retry.type="button";retry.id="seedRetry";retry.className="seed-button";retry.textContent="RETRY SEQUENCE";
    retry.addEventListener("click",()=>{
      resetGameState();byId("seedResult").hidden=true;byId("seedCopyReward").hidden=false;retry.remove();
      byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;
      byId("seedPreflightProceed").disabled=false;byId("seedPreflightCancel").disabled=false;
    });
    actions.prepend(retry);logAdmin("SEED.EXE // TIME LIMIT REACHED // RETRY AVAILABLE");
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

  function closeProgram(){
    stopTicker();stopEffects();stopAudio();if(overlay)overlay.hidden=true;
    if(typeof resumePuppetMazeBackgroundMusic==="function")resumePuppetMazeBackgroundMusic();
    if(typeof resumeSessionTimer==="function")resumeSessionTimer();
    if(previousFocus&&typeof previousFocus.focus==="function"){try{previousFocus.focus();}catch(error){}}
    logAdmin("SEED.EXE // SESSION CLOSED");
  }
  window.startSeedProgram=startSeedProgram;
})();