(() => {
  "use strict";
  const GAME_DURATION_MS=210000;
  const LAYER_MARKS=[11,35,56];
  const CODE_REWARD="736565642e6578652d3035";
  const CHANNELS=[
    {id:1,unlock:0,targets:[47],tolerance:5},
    {id:2,unlock:11,targets:[62],tolerance:4},
    {id:3,unlock:11,targets:[39,76],tolerance:3},
    {id:4,unlock:35,targets:[54,83,68],tolerance:2},
    {id:5,unlock:35,targets:[32,71,91],tolerance:2}
  ];
  const FINAL_TARGETS=[36,52,67,81,94];
  const FILES=[
    {id:"seed-manifest",name:"seed_manifest.dat",clue:"CORE INDEX // CREATED BY SEED",destination:"system"},
    {id:"kernel-map",name:"kernel_map.sys",clue:"BOOT STRUCTURE // VERIFIED SYSTEM FILE",destination:"system"},
    {id:"meeting-record",name:"meeting_0318.old",clue:"RECOVERED DISCUSSION // HISTORICAL RECORD",destination:"archive"},
    {id:"voice-fragment",name:"voice_fragment.wav",clue:"RETAINED AUDIO // SOURCE RECORD",destination:"archive"},
    {id:"spread-trace",name:"spread_trace.tmp",clue:"UNVERIFIED EXECUTION TRACE // DAMAGED",destination:"quarantine"}
  ];
  let overlay=null,audio=null,startedAt=0,ticker=null,elapsedSeconds=0,selectedFile=null;
  let channels=[],finalChannels=[],sortedFiles=new Set(),finished=false,audioFailed=false,previousFocus=null;
  const byId=id=>overlay?overlay.querySelector("#"+id):null;
  function hasHimAccess(){return typeof himAdminEntry!=="undefined"&&himAdminEntry===true;}
  function ensureOverlay(){
    if(overlay)return;
    overlay=document.createElement("div");
    overlay.id="seedProgramOverlay";overlay.hidden=true;overlay.dataset.layer="1";
    overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","seedProgramTitle");
    overlay.innerHTML=`
      <section id="seedProgramWindow">
        <header id="seedProgramTitlebar"><strong id="seedProgramTitle">SEED.EXE // BALANCE RECOVERY</strong><button id="seedGameExit" type="button" aria-label="Exit SEED.EXE">EXIT</button></header>
        <div id="seedProgramBody">
          <section id="seedPreflight" class="seed-warning-box" aria-labelledby="seedWarningHeading">
            <p class="seed-kicker">EXECUTION PERMISSION // PRE-FLIGHT CHECK</p><h2 id="seedWarningHeading" class="seed-heading">SEED.EXE IS READY</h2>
            <p class="seed-copy">SEED.EXE will attempt to restore the site's signal balance through frequency alignment and archive sorting.</p>
            <p class="seed-warning-line">VISUAL NOTICE: This sequence includes mild screen distortion, scan lines, and intermittent signal interference. It avoids rapid full-screen flashing.</p>
            <p class="seed-warning-line">AUDIO NOTICE: The local soundtrack <strong>seed.mp3</strong> will play during the session. Audio starts only after you select PROCEED.</p>
            <p class="seed-warning-line">SESSION LENGTH: 03:30. Five frequency channels and five archive files must be stabilized before time expires.</p>
            <p class="seed-copy">You may cancel before execution. The sequence does not modify device files or settings.</p>
            <div class="seed-actions"><button id="seedPreflightCancel" class="seed-button secondary" type="button">CANCEL</button><button id="seedPreflightProceed" class="seed-button" type="button">PROCEED</button></div>
          </section>
          <section id="seedGame" hidden aria-label="Frequency matching game">
            <div id="seedHud"><span id="seedLayerLabel">LAYER 1 // INITIAL SIGNAL</span><span id="seedGameClock" aria-live="off">03:30</span><div id="seedProgressTrack" aria-hidden="true"><div id="seedProgressFill"></div></div><p id="seedLayerDescription">FREQUENCY 01 ONLINE // ESTABLISH THE FIRST MATCH.</p></div>
            <p class="seed-kicker">FREQUENCY MATCHING // SITE BALANCE RECOVERY</p><h2 class="seed-heading">ALIGN THE SIGNALS</h2>
            <p class="seed-copy">Adjust each tuner until its signal matches the hidden reference. SCAN reports whether the setting is too low or too high. Completed channels remain stable.</p>
            <div id="seedSignalGrid" aria-label="Frequency channels"></div>
            <section id="seedFileSort" hidden aria-labelledby="seedFileSortTitle">
              <p class="seed-kicker">LAYER 4 // ARCHIVE RECONSTRUCTION</p><h3 id="seedFileSortTitle" class="seed-heading">SORT THE FILES</h3>
              <p class="seed-copy">Select one file, then place it in the folder that matches its origin. All five records must be filed correctly.</p>
              <div id="seedFileGrid" class="seed-file-grid"></div>
              <div class="seed-folder-grid">
                <button class="seed-folder" data-seed-folder="system" type="button"><strong>SYSTEM</strong><small>CORE / VERIFIED</small></button>
                <button class="seed-folder" data-seed-folder="archive" type="button"><strong>ARCHIVE</strong><small>RETAINED RECORDS</small></button>
                <button class="seed-folder" data-seed-folder="quarantine" type="button"><strong>QUARANTINE</strong><small>DAMAGED / UNKNOWN</small></button>
              </div>
              <p id="seedFileStatus" role="status">FILE SORT // AWAITING SELECTION.</p>
            </section>
            <section id="seedFinalSync" hidden aria-labelledby="seedFinalTitle">
              <p class="seed-kicker">LAYER 4 // FINAL SYNCHRONIZATION</p><h3 id="seedFinalTitle" class="seed-heading">STABILIZE ALL FIVE FREQUENCIES</h3>
              <p class="seed-copy">Tune all five channels to their final reference and lock them together. Every channel must be within range.</p>
              <div id="seedFinalGrid"></div><div class="seed-actions"><button id="seedFinalCheck" class="seed-button" type="button">SYNCHRONIZE ALL CHANNELS</button></div>
              <p id="seedFinalStatus" role="status">FINAL SYNC // FIVE CHANNELS REQUIRED.</p>
            </section>
            <section id="seedResult" hidden aria-live="polite">
              <p class="seed-kicker">BALANCE RESTORED // EXECUTION COMPLETE</p><h2 id="seedResultTitle" class="seed-heading">SIGNAL STABILIZED</h2>
              <p id="seedResultCopy" class="seed-copy">All five channels synchronized. Archive placement verified.</p><code id="seedRewardCode"></code>
              <div class="seed-actions"><button id="seedCopyReward" class="seed-button" type="button">COPY CODE</button><button id="seedReturnTerminal" class="seed-button secondary" type="button">RETURN TO TERMINAL</button></div>
              <p id="seedCopyStatus" role="status"></p>
            </section>
          </section>
        </div>
      </section>`;
    document.body.appendChild(overlay);
    byId("seedGameExit").addEventListener("click",closeProgram);
    byId("seedPreflightCancel").addEventListener("click",closeProgram);
    byId("seedPreflightProceed").addEventListener("click",beginGame);
    byId("seedFinalCheck").addEventListener("click",checkFinalSync);
    byId("seedCopyReward").addEventListener("click",copyReward);
    byId("seedReturnTerminal").addEventListener("click",closeProgram);
    overlay.addEventListener("click",event=>{
      const target=event.target;if(!(target instanceof Element))return;
      const fileButton=target.closest("[data-seed-file]");if(fileButton)selectFile(fileButton.dataset.seedFile);
      const folderButton=target.closest("[data-seed-folder]");if(folderButton)placeSelectedFile(folderButton.dataset.seedFolder);
      const checkButton=target.closest("[data-seed-check-channel]");if(checkButton)checkChannel(Number(checkButton.dataset.seedCheckChannel));
    });
  }
  function logAdmin(message){try{if(typeof recordLoopedLog==="function")recordLoopedLog(message,"ADMIN");}catch(error){}}
  function startSeedProgram(source="him"){
    if(source!=="record"&&!hasHimAccess())return false;
    ensureOverlay();if(!overlay.hidden&&byId("seedPreflight").hidden)return false;
    previousFocus=document.activeElement;
    if(typeof pauseSessionTimer==="function")pauseSessionTimer();
    if(typeof pausePuppetMazeBackgroundMusic==="function")pausePuppetMazeBackgroundMusic();
    resetGameState();byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;
    byId("seedPreflightProceed").disabled=false;byId("seedPreflightCancel").disabled=false;overlay.hidden=false;
    byId("seedPreflightProceed").focus();logAdmin(source==="record"?"MEETING_0318.OLD // SEED.EXE AUTO-LAUNCH REQUESTED":"HIM ADMIN // SEED.EXE PRE-FLIGHT REQUESTED");return true;
  }
  function resetGameState(){
    stopTicker();if(audio){audio.pause();audio.currentTime=0;}
    elapsedSeconds=0;startedAt=0;selectedFile=null;sortedFiles=new Set();finished=false;audioFailed=false;
    channels=CHANNELS.map(config=>({...config,step:0,completed:false,value:60,feedback:"AWAITING SIGNAL."}));
    finalChannels=FINAL_TARGETS.map((target,index)=>({id:index+1,target,value:60,locked:false,feedback:"NOT SYNCHRONIZED"}));
  }
  function beginGame(){
    byId("seedPreflight").hidden=true;byId("seedGame").hidden=false;byId("seedResult").hidden=true;
    byId("seedFileSort").hidden=true;byId("seedFinalSync").hidden=true;byId("seedSignalGrid").hidden=false;
    renderChannels();renderFiles();renderFinalChannels();updateLayer(0);
    if(!audio){audio=new Audio("./seed.mp3");audio.preload="auto";audio.loop=false;audio.volume=.62;}
    audio.pause();audio.currentTime=0;audioFailed=false;
    audio.playbackRate=Number.isFinite(audio.duration)&&audio.duration>0?Math.min(1.25,Math.max(.75,audio.duration/(GAME_DURATION_MS/1000))):.9;
    try{audio.preservesPitch=true;}catch(error){}
    const playPromise=audio.play();
    if(playPromise&&typeof playPromise.catch==="function")playPromise.catch(()=>{
      audioFailed=true;const description=byId("seedLayerDescription");
      if(description&&!finished)description.textContent="AUDIO UNAVAILABLE // GAMEPLAY CONTINUES WITHOUT SOUND.";
    });
    startedAt=performance.now();elapsedSeconds=0;stopTicker();ticker=window.setInterval(tick,200);tick();
    logAdmin("SEED.EXE // EXECUTION AUTHORIZED // FREQUENCY MATCHING STARTED");
  }
  function renderChannels(){
    const grid=byId("seedSignalGrid");grid.replaceChildren();
    channels.forEach(channel=>{
      const card=document.createElement("article");card.className="seed-channel is-locked";card.id="seedFrequencyCard"+channel.id;
      const head=document.createElement("div");head.className="seed-channel-head";
      const name=document.createElement("strong");name.className="seed-channel-name";name.textContent="FREQUENCY 0"+channel.id;
      const count=document.createElement("span");count.className="seed-channel-count";count.id="seedFrequencyCount"+channel.id;count.textContent="0 / "+channel.targets.length+" MATCHES";head.append(name,count);
      const help=document.createElement("p");help.className="seed-channel-help";
      help.textContent=channel.id===1?"INITIAL LOCK // ONE MATCH REQUIRED.":channel.id===3?"DUAL MATCH // TWO SIGNALS REQUIRED.":channel.id>=4?"TRIPLE MATCH // THREE SIGNALS REQUIRED.":"SINGLE MATCH // HOLD THE SIGNAL IN RANGE.";
      const row=document.createElement("div");row.className="seed-range-row";
      const range=document.createElement("input");range.type="range";range.min="20";range.max="100";range.step="1";range.value=String(channel.value);range.id="seedFrequencyRange"+channel.id;range.disabled=channel.unlock>0;
      const readout=document.createElement("output");readout.className="seed-readout";readout.id="seedFrequencyReadout"+channel.id;readout.textContent=channel.value+" HZ";
      range.addEventListener("input",()=>{channel.value=Number(range.value);readout.textContent=channel.value+" HZ";});row.append(range,readout);
      const status=document.createElement("span");status.className="seed-channel-status";status.id="seedFrequencyStatus"+channel.id;status.textContent=channel.feedback;
      const check=document.createElement("button");check.className="seed-button";check.type="button";check.dataset.seedCheckChannel=String(channel.id);check.id="seedFrequencyCheck"+channel.id;check.textContent="SCAN SIGNAL";check.disabled=channel.unlock>0;
      card.append(head,help,row,status,check);grid.appendChild(card);
    });
  }
  function renderFiles(){
    const grid=byId("seedFileGrid");grid.replaceChildren();
    FILES.forEach(file=>{
      const button=document.createElement("button");button.type="button";button.className="seed-file";button.dataset.seedFile=file.id;button.id="seedFile-"+file.id;button.setAttribute("aria-pressed","false");
      const name=document.createElement("strong");name.textContent=file.name;const clue=document.createElement("small");clue.textContent=file.clue;button.append(name,clue);grid.appendChild(button);
    });
  }
  function renderFinalChannels(){
    const grid=byId("seedFinalGrid");grid.replaceChildren();
    finalChannels.forEach(channel=>{
      const card=document.createElement("div");card.className="seed-final-channel";
      const label=document.createElement("label");label.htmlFor="seedFinalRange"+channel.id;label.textContent="CHANNEL 0"+channel.id;
      const range=document.createElement("input");range.type="range";range.min="20";range.max="100";range.step="1";range.value=String(channel.value);range.id="seedFinalRange"+channel.id;
      range.addEventListener("input",()=>{channel.value=Number(range.value);byId("seedFinalReadout"+channel.id).textContent=channel.value+" HZ";if(channel.locked){channel.locked=false;channel.feedback="SETTING CHANGED // RESCAN REQUIRED";byId("seedFinalStatus"+channel.id).textContent=channel.feedback;}});
      const readout=document.createElement("output");readout.id="seedFinalReadout"+channel.id;readout.textContent=channel.value+" HZ";
      const status=document.createElement("small");status.id="seedFinalStatus"+channel.id;status.textContent=channel.feedback;card.append(label,range,readout,status);grid.appendChild(card);
    });
  }
  function updateLayer(seconds){
    const layer=seconds<LAYER_MARKS[0]?1:seconds<LAYER_MARKS[1]?2:seconds<LAYER_MARKS[2]?3:4;overlay.dataset.layer=String(layer);
    const labels=["LAYER 1 // INITIAL SIGNAL","LAYER 2 // SPLIT FREQUENCY","LAYER 3 // MULTI-CHANNEL PRESSURE","LAYER 4 // BALANCE RECONSTRUCTION"];
    const descriptions=[
      "FREQUENCY 01 ONLINE // ESTABLISH THE FIRST MATCH.",
      "FREQUENCIES 02 AND 03 ONLINE // FREQUENCY 03 REQUIRES TWO MATCHES.",
      "FREQUENCIES 04 AND 05 ONLINE // EACH REQUIRES THREE MATCHES.",
      "FINAL LAYER ACTIVE // SORT THE ARCHIVE AND SYNCHRONIZE ALL FIVE FREQUENCIES."
    ];
    byId("seedLayerLabel").textContent=labels[layer-1];
    byId("seedLayerDescription").textContent=audioFailed?"AUDIO UNAVAILABLE // "+descriptions[layer-1]:descriptions[layer-1];
    channels.forEach(channel=>{
      const unlocked=seconds>=channel.unlock,card=byId("seedFrequencyCard"+channel.id);
      const range=byId("seedFrequencyRange"+channel.id),button=byId("seedFrequencyCheck"+channel.id);
      card.classList.toggle("is-locked",!unlocked);card.classList.toggle("is-complete",channel.completed);
      range.disabled=!unlocked||channel.completed;button.disabled=!unlocked||channel.completed;
      if(!unlocked)byId("seedFrequencyStatus"+channel.id).textContent="WAITING FOR LAYER "+(channel.unlock===11?"2":"3")+".";
      else if(channel.completed)byId("seedFrequencyStatus"+channel.id).textContent="CHANNEL STABLE // MATCHES VERIFIED.";
      else if(channel.feedback==="AWAITING SIGNAL.")byId("seedFrequencyStatus"+channel.id).textContent="SIGNAL READY // SCAN WHEN ALIGNED.";
    });
    byId("seedFileSort").hidden=!(seconds>=56&&channels.every(channel=>channel.completed));
    const canFinal=seconds>=56&&channels.every(channel=>channel.completed)&&sortedFiles.size===FILES.length;
    byId("seedFinalSync").hidden=!canFinal;
    if(seconds<56&&channels.every(channel=>channel.completed)&&sortedFiles.size===FILES.length)byId("seedFileStatus").textContent="ARCHIVE VERIFIED // WAITING FOR LAYER 4.";
  }
  function checkChannel(id){
    if(finished)return;const channel=channels.find(item=>item.id===id);
    if(!channel||elapsedSeconds<channel.unlock||channel.completed)return;
    const target=channel.targets[channel.step],difference=channel.value-target;
    if(Math.abs(difference)<=channel.tolerance){
      channel.step++;
      if(channel.step>=channel.targets.length){channel.completed=true;channel.feedback="CHANNEL STABLE // ALL MATCHES ACCEPTED.";}
      else{channel.feedback="MATCH ACCEPTED // NEXT REFERENCE LOADED.";channel.value=60;byId("seedFrequencyRange"+id).value="60";byId("seedFrequencyReadout"+id).textContent="60 HZ";}
      byId("seedFrequencyCount"+id).textContent=channel.step+" / "+channel.targets.length+" MATCHES";
      byId("seedFrequencyStatus"+id).textContent=channel.feedback;byId("seedFrequencyCard"+id).classList.toggle("is-complete",channel.completed);
      byId("seedFrequencyRange"+id).disabled=channel.completed;byId("seedFrequencyCheck"+id).disabled=channel.completed;
      if(channels.every(item=>item.completed)){byId("seedFileSort").hidden=elapsedSeconds<56;byId("seedFileStatus").textContent=elapsedSeconds>=56?"FREQUENCIES STABLE // SELECT THE FIRST FILE.":"FREQUENCIES STABLE // FILE SORT OPENS AT LAYER 4."; }
      updateLayer(elapsedSeconds);
    }else{channel.feedback=difference<0?"SIGNAL TOO LOW // INCREASE THE FREQUENCY.":"SIGNAL TOO HIGH // DECREASE THE FREQUENCY.";byId("seedFrequencyStatus"+id).textContent=channel.feedback;}
  }
  function selectFile(id){
    if(finished||!channels.every(channel=>channel.completed)||sortedFiles.has(id))return;
    selectedFile=id;overlay.querySelectorAll("[data-seed-file]").forEach(button=>button.setAttribute("aria-pressed",button.dataset.seedFile===id?"true":"false"));
    const file=FILES.find(item=>item.id===id);byId("seedFileStatus").textContent="SELECTED: "+file.name+" // CHOOSE A DESTINATION.";
  }
  function placeSelectedFile(folder){
    if(!selectedFile||finished){byId("seedFileStatus").textContent="SELECT A FILE BEFORE CHOOSING A FOLDER.";return;}
    const file=FILES.find(item=>item.id===selectedFile);if(!file)return;
    if(file.destination!==folder){byId("seedFileStatus").textContent="DESTINATION REJECTED // CHECK THE FILE ORIGIN.";return;}
    sortedFiles.add(file.id);const button=byId("seedFile-"+file.id);
    button.classList.add("is-sorted");button.setAttribute("aria-pressed","false");button.disabled=true;
    byId("seedFileStatus").textContent=file.name+" // FILED IN "+folder.toUpperCase()+".";selectedFile=null;
    if(sortedFiles.size===FILES.length){byId("seedFileStatus").textContent="ARCHIVE SORT COMPLETE // ALL FIVE FILES VERIFIED.";updateLayer(elapsedSeconds);}
    else overlay.querySelectorAll("[data-seed-file]").forEach(item=>item.setAttribute("aria-pressed","false"));
  }
  function checkFinalSync(){
    if(finished||elapsedSeconds<56||!channels.every(channel=>channel.completed)||sortedFiles.size!==FILES.length)return;
    let allLocked=true;
    finalChannels.forEach(channel=>{
      const difference=channel.value-channel.target;
      if(Math.abs(difference)<=2){channel.locked=true;channel.feedback="LOCKED // STABLE.";}
      else{channel.locked=false;allLocked=false;channel.feedback=difference<0?"TOO LOW // INCREASE.":"TOO HIGH // DECREASE.";}
      byId("seedFinalStatus"+channel.id).textContent=channel.feedback;
    });
    if(allLocked)completeGame();else byId("seedFinalStatus").textContent="SYNC INCOMPLETE // ADJUST THE CHANNELS MARKED TOO LOW OR TOO HIGH.";
  }
  function tick(){
    if(!startedAt||finished||overlay.hidden||byId("seedGame").hidden)return;
    elapsedSeconds=Math.min(210,Math.floor((performance.now()-startedAt)/1000));
    const remaining=Math.max(0,Math.ceil((GAME_DURATION_MS-(performance.now()-startedAt))/1000));
    byId("seedGameClock").textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");
    byId("seedProgressFill").style.width=Math.min(100,(elapsedSeconds/210)*100)+"%";updateLayer(elapsedSeconds);
    if(elapsedSeconds>=210)failGame();
  }
  function stopTicker(){if(ticker!==null)window.clearInterval(ticker);ticker=null;}
  function stopAudio(){if(!audio)return;audio.pause();audio.currentTime=0;}
  function completeGame(){
    finished=true;stopTicker();stopAudio();byId("seedFileSort").hidden=true;byId("seedFinalSync").hidden=true;byId("seedSignalGrid").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="BALANCE RESTORED";byId("seedResultCopy").textContent="Five frequencies stabilized. Five records placed. One recovery code generated.";
    byId("seedRewardCode").textContent=CODE_REWARD;byId("seedLayerLabel").textContent="SYSTEM STATUS // BALANCED";byId("seedLayerDescription").textContent="SEED.EXE // PROCESS COMPLETE.";
    logAdmin("SEED.EXE // BALANCE RESTORED // RECOVERY CODE GENERATED");
  }
  function failGame(){
    finished=true;stopTicker();stopAudio();byId("seedSignalGrid").hidden=true;byId("seedFileSort").hidden=true;byId("seedFinalSync").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="TIME LIMIT REACHED";byId("seedResultCopy").textContent="The site's balance remains unresolved. Restart SEED.EXE to try again.";
    byId("seedRewardCode").textContent="NO CODE GENERATED";byId("seedCopyReward").hidden=true;
    const actions=byId("seedReturnTerminal").parentElement,retry=document.createElement("button");
    retry.type="button";retry.id="seedRetry";retry.className="seed-button";retry.textContent="RETRY SEQUENCE";
    retry.addEventListener("click",()=>{
      resetGameState();byId("seedResult").hidden=true;byId("seedCopyReward").hidden=false;retry.remove();
      byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;byId("seedPreflightProceed").disabled=false;byId("seedPreflightCancel").disabled=false;
    });
    actions.prepend(retry);logAdmin("SEED.EXE // TIME LIMIT REACHED // RETRY AVAILABLE");
  }
  async function copyReward(){
    const status=byId("seedCopyStatus");
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(CODE_REWARD);status.textContent="CODE COPIED.";}
      else{
        const selection=document.createElement("textarea");selection.value=CODE_REWARD;selection.setAttribute("readonly","");selection.style.position="fixed";selection.style.opacity="0";document.body.appendChild(selection);selection.select();
        const copied=document.execCommand("copy");selection.remove();status.textContent=copied?"CODE COPIED.":"SELECT THE CODE ABOVE TO COPY IT.";
      }
    }catch(error){status.textContent="COPY BLOCKED // SELECT THE CODE ABOVE MANUALLY.";}
  }
  function closeProgram(){
    stopTicker();stopAudio();if(overlay)overlay.hidden=true;
    if(typeof resumePuppetMazeBackgroundMusic==="function")resumePuppetMazeBackgroundMusic();
    if(typeof resumeSessionTimer==="function")resumeSessionTimer();
    if(previousFocus&&typeof previousFocus.focus==="function"){try{previousFocus.focus();}catch(error){}}
    logAdmin("SEED.EXE // SESSION CLOSED");
  }
  window.startSeedProgram=startSeedProgram;
})();