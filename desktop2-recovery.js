(() => {
"use strict";
if(window.__illusionedDesktop2RecoveryLoaded)return;
window.__illusionedDesktop2RecoveryLoaded=true;
const STAGE3_KEY="illusionedOS.stage3.prototype.v1",PROGRESS_KEY="illusionedOS.desktop2.recoveryCipher.v1";
const $=id=>document.getElementById(id),desktop=$("loopedDesktop");
if(!desktop)return;
const poems=[
{title:"I AM..?",plain:"I AM NOT A MISTAKE, NOR A FAILURE. I AM NOT PERFECT, NOT ACCEPTED. I AM JUST A HUMAN, A PERSON WHO'S ALLOWED TO HEAL. MY TRUE IDENTITY IS NOT BASED ON THEIR LABELS. I AM… MYSELF.",method:"VIGENÈRE // KEYWORD: IDENTITY",key:"IDENTITY"},
{title:"SOCIETY",plain:"THIS IS WHY I CHOOSE TO BE A PAWN, RATHER THAN A QUEEN, BISHOP, HORSE, OR ROOK. BECAUSE HAVING MORE INFLUENCE MAKES YOU A SMALL LITTLE PRAWN.",method:"ATBASH // REVERSE-ALPHABET MIRROR"},
{title:"REVISION",plain:"I WAS FREE IN THE SIGHTS OF MISCONCEPTION, AND I AM FREE FROM MY OWN DECEPTION. THE WIND WHISPERS INTO MY EAR AND SPEAKS: YOU CAN BE DESTINED FOR TRUTH WITHIN.",method:"HEXADECIMAL ASCII // MEMORY DUMP"}
];
const norm=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
function acceptsIdea(index,value){
 const n=norm(value),has=(...terms)=>terms.some(term=>n.includes(norm(term)));
 // Accept the intended short recovery answer as well as the complete decoded passage.
 const recoveryAnswers=["MYSELF","PAWN","TRUTH WITHIN"];
 if(n===norm(recoveryAnswers[index]))return true;
 // Always accept the full authored answer, ignoring case, spaces, and punctuation.
 if(poems[index]&&n===norm(poems[index].plain))return true;
 if(index===0)return [
  has("not a mistake","no mistake","not mistaken"),
  has("not a failure","nor a failure","no failure"),
  has("not perfect","imperfect"),
  has("not accepted","not always accepted","unaccepted"),
  has("human","person"),
  has("allowed to heal","deserve to heal","can heal","able to heal"),
  has("identity is not based on their labels","identity is not based on labels","labels do not define my identity","labels don't define my identity","not defined by labels","not defined by their labels"),
  has("myself","my own self","my true self")
 ].every(Boolean);
 if(index===1){
  const pieces=["queen","bishop","horse","knight","rook"].filter(word=>n.includes(word)).length;
  return has("pawn")&&pieces>=2&&has("rather than","instead of","rather than being","choose")&&has("influence","power","control")&&has("prawn")&&has("small","little","tiny");
 }
 return [
  has("free","freedom"),
  has("misconception","misunderstanding","false belief","misbelief"),
  has("deception","deceiving myself","self deception","self-deception"),
  has("wind","breeze"),
  has("whispers","whispered","speaks","says","tells me"),
  has("destined","meant","made"),
  has("truth","what is true"),
  has("within","inside me","inside")
 ].every(Boolean);
}
const atbash=s=>s.replace(/[A-Z]/g,c=>String.fromCharCode(90-(c.charCodeAt(0)-65)));
function vig(s,key){let i=0;return s.replace(/[A-Z]/g,c=>String.fromCharCode(65+((c.charCodeAt(0)-65+key.charCodeAt(i++%key.length)-65)%26)));}
const hex=s=>Array.from(s).map(c=>c.charCodeAt(0).toString(16).padStart(2,"0").toUpperCase()).join(" ");
const cipher=[vig(poems[0].plain,poems[0].key),atbash(poems[1].plain),hex(poems[2].plain)];
function available(){try{return JSON.parse(localStorage.getItem(STAGE3_KEY)||"null")?.resyncAccepted===true;}catch(_){return false;}}
function load(){try{const p=JSON.parse(localStorage.getItem(PROGRESS_KEY)||"null");return p&&Array.isArray(p.solved)?{solved:[0,1,2].map(i=>p.solved[i]===true)}:{solved:[false,false,false]};}catch(_){return{solved:[false,false,false]};}}
let progress=load();
function save(){try{localStorage.setItem(PROGRESS_KEY,JSON.stringify(progress));}catch(_){}}
const style=document.createElement("style");style.id="desktop2RecoveryStyles";
style.textContent=[
"#d2RecoveryLauncher{position:relative;z-index:3;display:none;flex-direction:column;align-items:center;justify-content:center;gap:7px;width:104px;min-height:108px;padding:8px 4px;border:1px solid transparent;background:rgba(0,0,0,.13);color:#ddd;font:9px/1.4 'Roboto Mono',monospace;text-align:center;cursor:pointer}",
"#d2RecoveryLauncher.visible{display:flex}#d2RecoveryLauncher:hover,#d2RecoveryLauncher:focus-visible{outline:none;border-color:#0000FF;background:rgba(0,0,255,.12)}#d2RecoveryLauncher img{width:60px;height:60px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 7px rgba(0,0,255,.55))}",
"#d2RecoveryWindow{position:absolute;z-index:60;left:50%;top:50%;display:none;flex-direction:column;width:min(760px,calc(100% - 24px));height:min(620px,calc(100% - 100px));transform:translate(-50%,-50%);border:1px solid #0000FF;background:#030308;color:#d5d5e8;box-shadow:0 0 28px rgba(0,0,255,.22);font:10px/1.65 'Roboto Mono',monospace}#d2RecoveryWindow.active{display:flex}",
"#d2RecoveryBar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:42px;padding:5px 8px 5px 12px;background:#0000FF;color:#fff}#d2RecoveryBar strong{font-size:10px;letter-spacing:.08em}#d2RecoveryBar button{min-width:30px;height:28px;border:1px solid #fff;background:#000;color:#fff;cursor:pointer}",
"#d2RecoveryMeta{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 11px;border-bottom:1px solid #25255f;color:#7777bb;font-size:8px}#d2RecoveryBody{min-height:0;overflow:auto;padding:14px;background:radial-gradient(ellipse at 50% 0%,rgba(0,0,90,.2),transparent 65%),#03030b}#d2RecoveryBody h2{margin:0 0 5px;color:#fff;font-size:12px;letter-spacing:.08em}#d2RecoveryIntro{margin:0 0 13px;color:#9999c4;font-size:9px}",
".d2-cipher-card{margin:9px 0;padding:11px;border:1px solid #29296f;background:#060616}.d2-cipher-card.solved{border-color:#0000FF;background:#08082a}.d2-cipher-heading{display:flex;justify-content:space-between;gap:8px;color:#fff;font-size:9px}.d2-cipher-method{margin:4px 0;color:#7777b4;font-size:8px}.d2-cipher-text{margin:8px 0;padding:10px;border:1px solid #20205b;background:#010106;color:#0000FF;font:10px/1.7 'Roboto Mono',monospace;overflow-wrap:anywhere;white-space:pre-wrap;user-select:text}.d2-cipher-hint{margin:5px 0;color:#a0a0c7;font-size:8px}",
".d2-cipher-form{display:flex;gap:7px;margin-top:8px}.d2-cipher-form input{flex:1;min-width:0;padding:8px;border:1px solid #45458e;border-radius:0;background:#000;color:#fff;font:10px 'Roboto Mono',monospace}.d2-cipher-form button{padding:7px 11px;border:1px solid #0000FF;background:#10103a;color:#fff;font:9px 'Roboto Mono',monospace;cursor:pointer}.d2-cipher-status{min-height:14px;margin-top:5px;color:#8585bd;font-size:8px}#d2RecoveryFooter{padding:7px 11px;border-top:1px solid #29296f;background:#070716;color:#7777b4;font-size:8px}",
"#d2IdentitySpawn{position:fixed;inset:0;z-index:9999;pointer-events:none;overflow:hidden;perspective:900px}.d2-identity-word{position:absolute;display:block;max-width:96vw;white-space:pre;color:#0000FF;font-family:'Roboto Mono',monospace;font-weight:300;line-height:1.15;letter-spacing:.075em;text-shadow:0 0 8px rgba(0,0,255,.72);user-select:none;will-change:transform,opacity;animation:spreadWordDrift var(--spread-word-life,8s) ease-in-out forwards}.d2-identity-char{display:inline-block;color:#0000FF}.d2-identity-char.flash{animation:d2IdentityFlash var(--spread-flash-duration,2.1s) steps(2,end) var(--spread-flash-delay,0s) infinite}@keyframes d2IdentityFlash{0%,69%,73%,100%{color:#0000FF;text-shadow:0 0 8px rgba(0,0,255,.72)}70%,72%{color:#FFFFFF;text-shadow:0 0 8px #FFFFFF,0 0 18px rgba(255,255,255,.8)}}@media(prefers-reduced-motion:reduce){.d2-identity-word{animation:none;opacity:1}.d2-identity-char.flash{animation:none}}",
"@media(max-width:600px){#d2RecoveryLauncher{width:88px;min-height:100px}#d2RecoveryLauncher img{width:50px;height:50px}#d2RecoveryWindow{width:calc(100% - 12px);height:calc(100% - 82px)}#d2RecoveryBody{padding:9px}.d2-cipher-form{flex-direction:column}.d2-cipher-form button{min-height:34px}.d2-identity-word{font-size:16px}}"
].join("\n");document.head.appendChild(style);
const identityLayer=document.createElement("div");
identityLayer.id="d2IdentitySpawn";
identityLayer.setAttribute("aria-hidden","true");
document.body.appendChild(identityLayer);
let identityTimers=[];
function stopIdentitySpawn(){
 identityTimers.forEach(id=>window.clearTimeout(id));
 identityTimers=[];
 identityLayer.replaceChildren();
}
function spawnIdentity(){
 stopIdentitySpawn();
 if(typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 for(let i=0;i<9;i++){
  const timer=window.setTimeout(()=>{
   if(!desktop.classList.contains("active")||!panel.classList.contains("active"))return;
   const word=document.createElement("span");
   word.className="d2-identity-word";
   word.setAttribute("aria-hidden","true");
   const size=8+Math.random()*4,life=5.5+Math.random()*3;
   word.style.fontSize=size.toFixed(1)+"px";
   word.style.setProperty("--spread-word-life",life.toFixed(2)+"s");
   const estimatedWidth=8*size*.64;
   const maxLeft=Math.max(2,Math.min(92,98-(estimatedWidth/Math.max(320,window.innerWidth))*100));
   word.style.left=(2+Math.random()*(maxLeft-2)).toFixed(2)+"%";
   word.style.top=(4+Math.random()*88).toFixed(2)+"vh";
   for(const character of "IDENTITY"){
    const span=document.createElement("span");
    span.className="d2-identity-char";
    span.textContent=character;
    if(Math.random()<.34){
     span.classList.add("flash");
     span.style.setProperty("--spread-flash-duration",(1.1+Math.random()*3.1).toFixed(2)+"s");
     span.style.setProperty("--spread-flash-delay",(-Math.random()*4.8).toFixed(2)+"s");
    }
    word.appendChild(span);
   }
   identityLayer.appendChild(word);
   window.setTimeout(()=>word.remove(),(life+1)*1000);
   while(identityLayer.children.length>30)identityLayer.removeChild(identityLayer.firstElementChild);
  },i*390);
  identityTimers.push(timer);
 }
}
const launcher=document.createElement("button");launcher.id="d2RecoveryLauncher";launcher.type="button";launcher.setAttribute("aria-label","Open recovered poem cipher archive");launcher.innerHTML='<img src="./Reg-Folder.png" alt=""><span>RECOVERY<br>FRAGMENTS</span>';const iconGrid=$("loopedDesktopIcons");if(!iconGrid)throw new Error("Desktop 2 icon grid not found");iconGrid.appendChild(launcher);
const panel=document.createElement("section");panel.id="d2RecoveryWindow";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","false");panel.setAttribute("aria-label","Desktop 2 Recovery Fragments");
panel.innerHTML=[
'<header id="d2RecoveryBar"><strong>ILLUSIONEDOS // RECOVERY FRAGMENTS</strong><button id="d2RecoveryClose" type="button" aria-label="Close">×</button></header>',
'<div id="d2RecoveryMeta"><span>PROCESS : RECOVERY.SYS</span><span id="d2RecoveryState">STATE : SEALED</span><span>DESKTOP 2 // INDEX 04</span></div>',
'<main id="d2RecoveryBody"><h2>RECOVERED TEXT</h2><div id="d2CipherCards"></div></main>',
'<footer id="d2RecoveryFooter">LOCAL ARCHIVE // PROGRESS SAVED IN THIS BROWSER</footer>'
].join("");desktop.appendChild(panel);
function render(){
const unlocked=available();launcher.classList.toggle("visible",desktop.classList.contains("active"));
$("d2RecoveryState").textContent=progress.solved.every(Boolean)?"STATE : RECONSTRUCTED":"STATE : "+progress.solved.filter(Boolean).length+"/3 RESTORED";
const host=$("d2CipherCards");if(!host)return;host.replaceChildren();if(!unlocked){const notice=document.createElement("pre");notice.className="d2-cipher-text";notice.textContent="ACCESS SEALED.";host.appendChild(notice);return;}
poems.forEach((poem,i)=>{
const card=document.createElement("section");card.className="d2-cipher-card"+(progress.solved[i]?" solved":"");
const heading=document.createElement("div");heading.className="d2-cipher-heading";
const title=document.createElement("strong");title.textContent="FRAGMENT 0"+(i+1)+" // "+(progress.solved[i]?poem.title:"SOURCE UNRESOLVED");
const state=document.createElement("span");state.textContent=progress.solved[i]?"RESTORED":"LOCKED";heading.append(title,state);

const text=document.createElement("pre");text.className="d2-cipher-text";text.textContent=progress.solved[i]?poem.plain:cipher[i];
card.append(heading,text);
if(!progress.solved[i]){
const form=document.createElement("form");form.className="d2-cipher-form";
const input=document.createElement("input");input.type="text";input.autocomplete="off";input.spellcheck=false;input.maxLength=500;input.placeholder="";input.setAttribute("aria-label","Decoded text for fragment "+(i+1));
const submit=document.createElement("button");submit.type="submit";submit.textContent="RESTORE";
const message=document.createElement("div");message.className="d2-cipher-status";
form.addEventListener("submit",event=>{event.preventDefault();if(acceptsIdea(i,input.value)){progress.solved[i]=true;save();window.IllusionedSFX?.play("terminalAccept");render();}else{message.textContent="NO MATCH.";window.IllusionedSFX?.play("terminalReject");}});
form.append(input,submit);card.append(form,message);
}host.appendChild(card);
});
if(progress.solved.every(Boolean)){const final=document.createElement("pre");final.className="d2-cipher-text";final.textContent="INDEX COMPLETE.";host.appendChild(final);}
}
function open(){panel.classList.add("active");panel.style.zIndex="214";launcher.setAttribute("aria-expanded","true");render();spawnIdentity();window.setIllusionedProcessTitle?.("RECOVERY FRAGMENTS","DESKTOP 2");}
function close(){const wasOpen=panel.classList.contains("active");panel.classList.remove("active");stopIdentitySpawn();launcher.setAttribute("aria-expanded","false");if(wasOpen&&desktop.classList.contains("active"))window.setIllusionedProcessTitle?.("SECONDARY SESSION","DESKTOP 2");}
launcher.addEventListener("click",open);$("d2RecoveryClose").addEventListener("click",close);
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&panel.classList.contains("active"))close();});
window.addEventListener("storage",event=>{if(event.key===STAGE3_KEY)render();});
const syncLauncherVisibility=()=>{
 const show=desktop.classList.contains("active");
 launcher.classList.toggle("visible",show);
 if(!show)close();
};
const desktopVisibilityObserver=new MutationObserver(syncLauncherVisibility);
desktopVisibilityObserver.observe(desktop,{attributes:true,attributeFilter:["class"]});
syncLauncherVisibility();
render();
window.IllusionedDesktop2Recovery={open,close,render,getProgress:()=>({solved:progress.solved.slice()})};
})();