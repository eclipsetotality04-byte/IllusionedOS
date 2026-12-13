(() => {
  "use strict";
  const PREP_MS = 120000;
  let active = false, startedAt = 0, tick = null, panelTimer = null, glitchTimer = null;
  let panelIndex = 0;
  const panels = [
    ["LEMNISCATE ANTIVIRUS","BACKGROUND SCAN // 04%","No unusual activity detected."],
    ["LEMNISCATE ANTIVIRUS","MEMORY INTEGRITY // CHECKING","Please keep this window open."],
    ["LEMNISCATE ANTIVIRUS","USER ENVIRONMENT // INDEXING","Collecting visual environment markers."],
    ["LEMNISCATE ANTIVIRUS","THREAT ANALYSIS // RUNNING","Your desktop appears stable."],
    ["LEMNISCATE ANTIVIRUS","SYSTEM HEALTH // 99%","One unknown process remains."]
  ];
  const originalWarning = window.showSpreadInspectionWarning;
  const originalStart = window.startSpreadCorruption;
  if (typeof originalWarning !== "function" || typeof originalStart !== "function") return;

  const style = document.createElement("style");
  style.textContent = `
    #lemniscateAvPrep{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;color:#0000FF;font:10px/1.55 "Roboto Mono",monospace}\n    #lemniscateAvPrep:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to bottom,transparent 0 3px,rgba(0,0,255,.055) 4px);mix-blend-mode:screen;opacity:.55}\n    .lem-av-visual{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;opacity:0;animation:lemAvFlash .85s steps(2,end) forwards}\n    \n    .lem-av-spiral{position:absolute;font:clamp(130px,30vw,360px)/1 Georgia,serif;color:rgba(0,0,255,.22);animation:lemAvSpin 1.1s linear}\n    .lem-av-eye{position:absolute;font:clamp(70px,17vw,180px)/1 Georgia,serif;color:rgba(0,0,255,.42);text-shadow:0 0 18px #0000ff}\n    .lem-av-string{position:absolute;width:1px;height:120vh;background:linear-gradient(transparent,rgba(0,0,255,.8),transparent);transform-origin:top;box-shadow:0 0 5px #0000ff}\n    .lem-av-chess{position:absolute;inset:0;opacity:.16;background-color:#000;background-image:linear-gradient(45deg,#0000FF 25%,transparent 25%,transparent 75%,#0000FF 75%),linear-gradient(45deg,#fff 25%,transparent 25%,transparent 75%,#fff 75%);background-position:0 0,18px 18px;background-size:36px 36px;mask-image:linear-gradient(90deg,transparent,black 30%,black 70%,transparent)}\n    .lem-av-mirror{position:absolute;left:50%;top:0;height:100%;width:1px;background:rgba(0,0,255,.5);box-shadow:0 0 14px #0000ff}\n    #lemniscateAvPrep.lem-av-burst{animation:lemAvBurst .16s steps(2,end) 4}\n    #lemniscateAvPrep.lem-av-burst .lem-av-panel{filter:invert(1) hue-rotate(190deg);transform:translateX(4px) skewX(-5deg)}
    .lem-av-panel{position:absolute;width:min(280px,calc(100vw - 24px));padding:0;border:1px solid #0000FF;background:#000;box-shadow:0 0 18px rgba(0,0,255,.18);animation:lemAvAppear .42s steps(5,end) both;pointer-events:auto}
    .lem-av-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;background:#000;color:#0000FF;border-bottom:1px solid #0000FF;font-weight:600;letter-spacing:.07em}\n    .lem-av-close{flex:0 0 22px;width:22px;height:20px;padding:0;border:1px solid #0000FF;background:#000;color:#0000FF;font:12px/1 "Roboto Mono",monospace;cursor:pointer;pointer-events:auto}\n    .lem-av-close:hover,.lem-av-close:focus-visible{background:#0000FF;color:#000;outline:1px solid #0000FF;outline-offset:2px}
    .lem-av-body{padding:9px 10px;background:#000}.lem-av-body strong{display:block;color:#0000FF;font-size:9px;letter-spacing:.08em}
    .lem-av-body p{margin:5px 0 0;color:#0000FF;font-size:9px}
    .lem-av-meter{height:3px;margin-top:9px;background:#000022}.lem-av-meter i{display:block;height:100%;width:var(--av-progress,12%);background:#0000FF;transition:width 2s linear}
    #lemAvStatus{position:fixed;right:12px;bottom:58px;z-index:2147483001;padding:7px 10px;border:1px solid #0000FF;background:#000;color:#0000FF;font:9px/1.5 "Roboto Mono",monospace;letter-spacing:.06em}
    .lem-av-binary{position:absolute;color:rgba(105,125,255,.55);font:9px "Roboto Mono",monospace;white-space:pre;animation:lemAvBinary 2.4s steps(2,end) forwards}
    body.lem-av-corrupt{animation:lemAvScreen .22s steps(2,end) infinite}
    body.lem-av-corrupt .screen,body.lem-av-corrupt #payloadScreen{filter:contrast(1.06) saturate(.82)}
    body.lem-av-corrupt .desktop-icon,body.lem-av-corrupt .looped-desktop-icon{animation:lemAvControl .38s steps(2,end) 1}
    @keyframes lemAvAppear{from{opacity:0;transform:translateY(-7px) skewX(-2deg)}to{opacity:1;transform:none}}
    @keyframes lemAvBinary{0%{opacity:0;transform:translateX(-8px)}18%{opacity:.8}72%{opacity:.5}100%{opacity:0;transform:translateX(14px)}}
    @keyframes lemAvScreen{0%{transform:translate(0)}25%{transform:translate(1px,0)}50%{transform:translate(-1px,1px)}75%{transform:translate(0,-1px)}100%{transform:none}}
    @keyframes lemAvControl{0%,100%{transform:none;filter:none}35%{transform:translateX(2px) skewX(3deg);filter:brightness(1.8)}70%{transform:translateX(-2px);filter:hue-rotate(35deg)}}\n    @keyframes lemAvFlash{0%{opacity:0;clip-path:inset(48% 0 48% 0)}12%{opacity:1;clip-path:inset(0)}78%{opacity:.8}100%{opacity:0;clip-path:inset(0 0 100% 0)}}\n    @keyframes lemAvSpin{to{transform:rotate(360deg) scale(1.12)}}\n    @keyframes lemAvBurst{0%{transform:translate(0)}25%{transform:translate(3px,-1px)}50%{transform:translate(-4px,2px)}75%{transform:translate(2px,1px)}100%{transform:none}}
    /* SPREAD LAYER 02+: desktop notes inherit CLOCK_01's black-and-blue trace design. */
    #payloadScreen .movable-sticky-note.spread-clock-note{border:1px solid #0000FF!important;background:rgba(0,0,0,.94)!important;color:#fff!important;box-shadow:0 0 12px rgba(0,0,255,.16)!important;font-family:"Roboto Mono",monospace!important;text-align:left!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note::after{border-top-color:rgba(0,0,255,.28)!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note::before{background:#c88d91!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note .sticky-note-controls button{color:#7777FF!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note .sticky-note-controls button:hover{background:rgba(0,0,255,.16)!important;color:#fff!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note p,
    #payloadScreen .movable-sticky-note.spread-clock-note .spread-poem-sequence,
    #payloadScreen .movable-sticky-note.spread-clock-note .spread-poem-sequence-line{color:#fff!important;font:10px/1.75 "Roboto Mono",monospace!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note strong,
    #payloadScreen .movable-sticky-note.spread-clock-note em{color:#fff!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note .meeting-note-label,
    #payloadScreen .movable-sticky-note.spread-clock-note .clock-one-trace-label{color:#fff!important;font:8px/1.8 "Roboto Mono",monospace!important;letter-spacing:.12em!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note .meeting-note-date{color:#7777FF!important;font:700 12px/1.8 "Roboto Mono",monospace!important;}
    #payloadScreen .movable-sticky-note.spread-clock-note #stickyNoteKey{color:#7777FF!important;font:8px/1.9 "Roboto Mono",monospace!important;}
    `;
  document.head.appendChild(style);

  function addPanel() {
    const root=document.getElementById("lemniscateAvPrep");
    if(!root || !active) return;
    const data=panels[panelIndex++ % panels.length];
    const panel=document.createElement("section");
    panel.className="lem-av-panel";
    panel.style.left=(4+Math.random()*Math.max(1,Math.min(68,window.innerWidth/10)))+"vw";
    panel.style.top=(7+Math.random()*Math.max(1,Math.min(65,window.innerHeight/12)))+"vh";
    panel.innerHTML='<div class="lem-av-bar"><span>'+data[0]+'</span><button class="lem-av-close" type="button" aria-label="Close antivirus panel" title="Close">×</button></div><div class="lem-av-body"><strong>'+data[1]+'</strong><p>'+data[2]+'</p><div class="lem-av-meter"><i></i></div></div>';
    panel.querySelector(".lem-av-close").addEventListener("click",()=>panel.remove());
    root.appendChild(panel);
    const meter=panel.querySelector(".lem-av-meter i");
    requestAnimationFrame(()=>meter.style.setProperty("--av-progress",(12+Math.random()*80)+"%"));
    while(root.querySelectorAll(".lem-av-panel").length>5) root.querySelector(".lem-av-panel").remove();
  }
  function addResearchVisual() {
    const root=document.getElementById("lemniscateAvPrep");
    if(!root || !active) return;
    const visual=document.createElement("div");
    visual.className="lem-av-visual";
    const choices=[
      '<div class="lem-av-chess"></div>',
      '<div class="lem-av-spiral">◉</div>',
      '<div class="lem-av-eye">◉</div>',
      '<div class="lem-av-mirror"></div>',
      '<i class="lem-av-string" style="left:24%;transform:rotate(8deg)"></i><i class="lem-av-string" style="left:50%;transform:rotate(-4deg)"></i><i class="lem-av-string" style="left:76%;transform:rotate(7deg)"></i>',
      '<div class="lem-av-mirror"></div>'
    ];
    visual.innerHTML=choices[Math.floor(Math.random()*choices.length)];
    root.appendChild(visual);
    window.setTimeout(()=>visual.remove(),950);
  }
  function glitchChance(elapsed) {
    if (elapsed < 0.25) return 0.20;
    if (elapsed < 0.50) return 0.35;
    if (elapsed < 0.75) return 0.50;
    if (elapsed < (110/120)) return 0.75;
    return 1.00;
  }
  function triggerGlitchBurst() {
    const root=document.getElementById("lemniscateAvPrep");
    if(!root || !active) return;
    root.classList.remove("lem-av-burst");
    void root.offsetWidth;
    root.classList.add("lem-av-burst");
    document.body.classList.add("lem-av-corrupt");
    addResearchVisual();
    addBinary();
    window.setTimeout(()=>{root.classList.remove("lem-av-burst");document.body.classList.remove("lem-av-corrupt");},720);
  }
  function addBinary() {
    const root=document.getElementById("lemniscateAvPrep");
    if(!root || !active) return;
    const bit=document.createElement("span");
    bit.className="lem-av-binary";
    bit.textContent=Array.from({length:18},()=>Math.random()<.5?"0":"1").join("");
    bit.style.left=(Math.random()*88)+"vw";bit.style.top=(Math.random()*88)+"vh";
    root.appendChild(bit);window.setTimeout(()=>bit.remove(),2500);
  }

  const SPREAD_LAUNCHER_SELECTORS = [
    "#d2RecoveryLauncher img",
    "#stage3Launcher img"
  ];
  function isSpreadVisualActive() {
    return active ||
      document.body.classList.contains("spread-phase-one") ||
      document.body.classList.contains("spread-phase-two") ||
      document.body.classList.contains("spread-phase-three") ||
      document.body.classList.contains("spread-phase-four");
  }
  function infectSpreadLaunchers() {
    if (!isSpreadVisualActive()) return;
    let infectedAny = false;
    SPREAD_LAUNCHER_SELECTORS.forEach(selector => {
      document.querySelectorAll(selector).forEach(image => {
        if (!image.dataset.spreadOriginalSrc) image.dataset.spreadOriginalSrc = image.getAttribute("src") || "";
        image.dataset.spreadConverted = "true";
        if (image.getAttribute("src") !== "./illusionaryicon.png") image.setAttribute("src","./illusionaryicon.png");
        image.classList.add("spread-icon-infected","lem-spread-launcher-infected");
        image.closest("button")?.classList.add("lem-spread-launcher-target");
        infectedAny = true;
      });
    });
    if (infectedAny) document.body.classList.add("lem-spread-launchers-corrupt");
  }
  function restoreSpreadLaunchers() {
    SPREAD_LAUNCHER_SELECTORS.forEach(selector => {
      document.querySelectorAll(selector).forEach(image => {
        if (image.dataset.spreadOriginalSrc !== undefined) {
          image.setAttribute("src",image.dataset.spreadOriginalSrc);
          delete image.dataset.spreadOriginalSrc;
        }
        delete image.dataset.spreadConverted;
        image.classList.remove("spread-icon-infected","lem-spread-launcher-infected");
        image.closest("button")?.classList.remove("lem-spread-launcher-target");
      });
    });
    document.body.classList.remove("lem-spread-launchers-corrupt");
  }
  function syncSpreadLauncherInfection() {
    if (isSpreadVisualActive()) infectSpreadLaunchers();
  }
  // Never apply SPREAD artwork at idle. Clear any stale presentation left by
  // older builds, then observe newly-created launchers only during prep/SPREAD.
  restoreSpreadLaunchers();
  const launcherObserver = new MutationObserver(syncSpreadLauncherInfection);
  launcherObserver.observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener("pagehide",()=>launcherObserver.disconnect(),{once:true});
  function stop() {
    active=false;
    if(typeof window.endSpreadPrepMusicCorruption==="function")window.endSpreadPrepMusicCorruption();
    if(tick!==null)clearInterval(tick);
    if(panelTimer!==null)clearInterval(panelTimer);
    if(glitchTimer!==null)clearInterval(glitchTimer);
    tick=panelTimer=glitchTimer=null;
    document.body.classList.remove("lem-av-corrupt");
    document.getElementById("lemniscateAvPrep")?.remove();
    document.getElementById("lemAvStatus")?.remove();
  }
  function update() {
    const remaining=Math.max(0,PREP_MS-(Date.now()-startedAt));
    const elapsed=1-remaining/PREP_MS;
    const status=document.getElementById("lemAvStatus");
    if(status) status.textContent="LEMNISCATE ANTIVIRUS // PREPARATION "+String(Math.floor(remaining/60000)).padStart(2,"0")+":"+String(Math.floor((remaining%60000)/1000)).padStart(2,"0");
    document.body.classList.toggle("lem-av-corrupt",elapsed>.38 && Math.random()<(.06+elapsed*.32));
    if(remaining<=0) {
      stop();
      originalWarning.call(window, window.__lemSpreadReason || "INSPECTION EVENT");
    }
  }
  function startSpreadCarryover() {
    if(document.getElementById("lemSpreadCarryover")) return;
    const layer=document.createElement("div");
    layer.id="lemSpreadCarryover";
    layer.setAttribute("aria-hidden","true");
    layer.innerHTML='<div class="lem-av-chess"></div><div class="lem-av-mirror"></div><div class="lem-av-spiral">◉</div><i class="lem-av-string" style="left:18%;transform:rotate(8deg)"></i><i class="lem-av-string" style="left:50%;transform:rotate(-4deg)"></i><i class="lem-av-string" style="left:82%;transform:rotate(7deg)"></i>';
    layer.style.cssText="position:fixed;inset:0;z-index:2147483644;overflow:hidden;pointer-events:none;opacity:.55";
    document.body.appendChild(layer);
    const burst=setInterval(()=>{
      if(!document.getElementById("lemSpreadCarryover")){clearInterval(burst);return;}
      layer.classList.toggle("lem-av-burst");
      addCarryoverFragment(layer);
    },10000);
    layer.dataset.burstTimer=String(burst);
  }
  function addCarryoverFragment(layer) {
    const fragment=document.createElement("span");
    fragment.className="lem-av-binary";
    fragment.textContent=Array.from({length:28},()=>Math.random()<.5?"0":"1").join("");
    fragment.style.left=(Math.random()*85)+"vw";
    fragment.style.top=(Math.random()*85)+"vh";
    layer.appendChild(fragment);
    window.setTimeout(()=>fragment.remove(),2600);
  }
  function stopSpreadCarryover() {
    const layer=document.getElementById("lemSpreadCarryover");
    if(!layer) return;
    const timer=Number(layer.dataset.burstTimer);
    if(timer) clearInterval(timer);
    layer.remove();
  }
  if(typeof originalStart==="function"){
    window.startSpreadCorruption=function(reason){
      originalStart.call(window,reason);
      // The core start routine sets the phase class; infect after that state
      // exists because top-level let state is not exposed as window properties.
      if(isSpreadVisualActive()) infectSpreadLaunchers();
      if(document.body.classList.contains("spread-phase-one") ||
         document.body.classList.contains("spread-phase-two") ||
         document.body.classList.contains("spread-phase-three") ||
         document.body.classList.contains("spread-phase-four")) startSpreadCarryover();
    };
  }
  const originalFinalScreen=window.showSpreadFinalScreen;
  if(typeof originalFinalScreen==="function"){
    window.showSpreadFinalScreen=function(){
      stopSpreadCarryover();
      restoreSpreadLaunchers();
      return originalFinalScreen.apply(window,arguments);
    };
  }
  window.showSpreadInspectionWarning = function(reason) {
    if(active || window.__lemSpreadPreparationComplete) return;
    if(document.getElementById("spreadInspectionWarning")) return;
    window.__lemSpreadReason=reason || "INSPECTION EVENT";
    window.__lemSpreadPreparationComplete=false;
    active=true;startedAt=Date.now();
    infectSpreadLaunchers();
    if(typeof window.beginSpreadPrepMusicCorruption==="function")window.beginSpreadPrepMusicCorruption(PREP_MS);
    const root=document.createElement("div");root.id="lemniscateAvPrep";root.setAttribute("aria-hidden","true");
    const status=document.createElement("div");status.id="lemAvStatus";
    document.body.append(root,status);
    addPanel();addBinary();
    panelTimer=setInterval(()=>{addPanel();addBinary();addResearchVisual();},10000);
    glitchTimer=setInterval(()=>{const elapsed=Math.min(1,(Date.now()-startedAt)/PREP_MS);if(Math.random()<glitchChance(elapsed))triggerGlitchBurst();},10000);
    tick=setInterval(update,200);
    update();
  };
  function syncSpreadStickyNoteTheme() {
    const activeLayer = document.body.classList.contains("spread-phase-two") ||
      document.body.classList.contains("spread-phase-three") ||
      document.body.classList.contains("spread-phase-four");
    document.querySelectorAll("#payloadScreen .movable-sticky-note").forEach(note => {
      note.classList.toggle("spread-clock-note", activeLayer);
    });
  }
  const spreadThemeObserver = new MutationObserver(syncSpreadStickyNoteTheme);
  spreadThemeObserver.observe(document.body,{attributes:true,attributeFilter:["class"]});
  syncSpreadStickyNoteTheme();
  window.addEventListener("pagehide",()=>spreadThemeObserver.disconnect(),{once:true});
  window.addEventListener("pagehide",stop,{once:true});
})();