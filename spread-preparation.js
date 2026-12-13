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
    #lemniscateAvPrep{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;color:#d8e0ff;font:10px/1.55 "Roboto Mono",monospace}
    .lem-av-panel{position:absolute;width:min(280px,calc(100vw - 24px));padding:0;border:1px solid rgba(110,135,255,.72);background:rgba(3,5,18,.94);box-shadow:0 0 18px rgba(0,0,255,.18);animation:lemAvAppear .42s steps(5,end) both}
    .lem-av-bar{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;background:#10163b;color:#dce3ff;border-bottom:1px solid #4655a0;font-weight:600;letter-spacing:.07em}
    .lem-av-body{padding:9px 10px}.lem-av-body strong{display:block;color:#aebaff;font-size:9px;letter-spacing:.08em}
    .lem-av-body p{margin:5px 0 0;color:#9ba4c9;font-size:9px}
    .lem-av-meter{height:3px;margin-top:9px;background:#151a35}.lem-av-meter i{display:block;height:100%;width:var(--av-progress,12%);background:#687aff;transition:width 2s linear}
    #lemAvStatus{position:fixed;right:12px;bottom:58px;z-index:2147483001;padding:7px 10px;border:1px solid rgba(90,110,255,.6);background:rgba(0,0,8,.9);color:#b6c0ff;font:9px/1.5 "Roboto Mono",monospace;letter-spacing:.06em}
    .lem-av-binary{position:absolute;color:rgba(105,125,255,.55);font:9px "Roboto Mono",monospace;white-space:pre;animation:lemAvBinary 2.4s steps(2,end) forwards}
    body.lem-av-corrupt{animation:lemAvScreen .22s steps(2,end) infinite}
    body.lem-av-corrupt .screen,body.lem-av-corrupt #payloadScreen{filter:contrast(1.06) saturate(.82)}
    body.lem-av-corrupt .desktop-icon,body.lem-av-corrupt .looped-desktop-icon{animation:lemAvControl .38s steps(2,end) 1}
    @keyframes lemAvAppear{from{opacity:0;transform:translateY(-7px) skewX(-2deg)}to{opacity:1;transform:none}}
    @keyframes lemAvBinary{0%{opacity:0;transform:translateX(-8px)}18%{opacity:.8}72%{opacity:.5}100%{opacity:0;transform:translateX(14px)}}
    @keyframes lemAvScreen{0%{transform:translate(0)}25%{transform:translate(1px,0)}50%{transform:translate(-1px,1px)}75%{transform:translate(0,-1px)}100%{transform:none}}
    @keyframes lemAvControl{0%,100%{transform:none;filter:none}35%{transform:translateX(2px) skewX(3deg);filter:brightness(1.8)}70%{transform:translateX(-2px);filter:hue-rotate(35deg)}}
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
    panel.innerHTML='<div class="lem-av-bar"><span>'+data[0]+'</span><span>▰</span></div><div class="lem-av-body"><strong>'+data[1]+'</strong><p>'+data[2]+'</p><div class="lem-av-meter"><i></i></div></div>';
    root.appendChild(panel);
    const meter=panel.querySelector(".lem-av-meter i");
    requestAnimationFrame(()=>meter.style.setProperty("--av-progress",(12+Math.random()*80)+"%"));
    while(root.querySelectorAll(".lem-av-panel").length>5) root.querySelector(".lem-av-panel").remove();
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
  function stop() {
    active=false;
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
  window.showSpreadInspectionWarning = function(reason) {
    if(active || window.__lemSpreadPreparationComplete) return;
    if(document.getElementById("spreadInspectionWarning")) return;
    window.__lemSpreadReason=reason || "INSPECTION EVENT";
    window.__lemSpreadPreparationComplete=false;
    active=true;startedAt=Date.now();
    const root=document.createElement("div");root.id="lemniscateAvPrep";root.setAttribute("aria-hidden","true");
    const status=document.createElement("div");status.id="lemAvStatus";
    document.body.append(root,status);
    addPanel();addBinary();
    panelTimer=setInterval(()=>{addPanel();addBinary();},12000);
    glitchTimer=setInterval(()=>{addBinary();if(Math.random()<.34)document.body.classList.add("lem-av-corrupt");},3800);
    tick=setInterval(update,200);
    update();
  };
  window.addEventListener("pagehide",stop,{once:true});
})();