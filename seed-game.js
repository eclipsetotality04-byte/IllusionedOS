(() => {
  "use strict";
  const BASE_GAME_DURATION_MS = 210000;
  const BASE_LAYER_TWO_AT_MS = 90000;
  const BASE_EARLY_ILLUSION_MIN_REMAINING_MS = 120000;
  let GAME_DURATION_MS = BASE_GAME_DURATION_MS;
  let LAYER_TWO_AT_MS = BASE_LAYER_TWO_AT_MS;
  let EARLY_ILLUSION_MIN_REMAINING_MS = BASE_EARLY_ILLUSION_MIN_REMAINING_MS;

  const ROOTS_SOUNDTRACK = Object.freeze({id:"roots",label:"ROOTS",src:"./roots%28seed%20replacement%29.mp3?v=20261210-seed-soundtracks-01"});
  const SEED_SOUNDTRACKS = Object.freeze([
    Object.freeze({id:"seed",label:"SEED",src:"./seed.mp3?v=20261210-seed-soundtracks-01"}),
    Object.freeze({id:"seed-2",label:"SEED 2",src:"./seed2.mp3?v=20261210-seed-soundtracks-01"}),
    Object.freeze({id:"seed-3",label:"SEED 3",src:"./seed3.mp3?v=20261210-seed-soundtracks-01"})
  ]);
  let selectedSeedSoundtrack = null;
  let seedChallengeMultiplier = 1;
  let pixelationMode = false;
  let forcePixelationMode = false;
  const PIXELATION_RESIDUAL_NOTES_REQUIRED=50;
  const PIXELATION_RHYTHM_DIRECTIONS=Object.freeze([
    Object.freeze({id:"left",symbol:"←",label:"A"}),
    Object.freeze({id:"down",symbol:"↓",label:"S"}),
    Object.freeze({id:"up",symbol:"↑",label:";"}),
    Object.freeze({id:"right",symbol:"→",label:"'"})
  ]);
  const PIXELATION_RHYTHM_KEY_MAP=Object.freeze({
    ArrowLeft:"left",ArrowDown:"down",ArrowUp:"up",ArrowRight:"right",
    a:"left",s:"down",";":"up","'":"right"
  });
  const PIXELATION_RHYTHM_CODE_MAP=Object.freeze({KeyA:"left",KeyS:"down",Semicolon:"up",Quote:"right"});
  const PIXELATION_RHYTHM_AUDIO_START_SECONDS=3,PIXELATION_RHYTHM_BPM=195;
  const PIXELATION_RHYTHM_BEAT_MS=60000/PIXELATION_RHYTHM_BPM;
  const PIXELATION_RHYTHM_TRAVEL_MS=2200,PIXELATION_RHYTHM_HIT_WINDOW_MS=160;
  const PIXELATION_OSU_ARCHIVE_URL="./476221%20t%2Bpazolite%20-%20CENSORED%21%21.osz?v=20261211-osu-chart-01";
  const PIXELATION_OSU_PREFERRED_DIFFICULTY="CS' NOVICE!!";
  const PIXELATION_REFERENCE_IMAGES=Object.freeze([
    "./assets/seed-pixelation/pixelation-boot.jpg?v=20261211-reference-01",
    "./assets/seed-pixelation/pixelation-cyberspace-cards.jpg?v=20261211-reference-01",
    "./assets/seed-pixelation/pixelation-wireframe.jpg?v=20261211-reference-01",
    "./assets/seed-pixelation/pixelation-magenta-hud.jpg?v=20261211-reference-01",
    "./assets/seed-pixelation/pixelation-error-panel.webp?v=20261211-reference-01"
  ]);
  const PIXELATION_RESIDUAL_IMAGE=PIXELATION_REFERENCE_IMAGES[0];
  const PIXELATION_FREQUENCY_IMAGE=PIXELATION_REFERENCE_IMAGES[2];
  const PIXELATION_RECALL_IMAGES=PIXELATION_REFERENCE_IMAGES.slice(0,4);
  let pixelationResidualHits=0,pixelationRhythmMisses=0,pixelationRhythmNoteId=0,pixelationRhythmLastDirection=null;
  let pixelationRhythmNotes=new Map(),pixelationRhythmSpawnTimer=null,pixelationRhythmFrame=null;
  let pixelationTraceSuccessTimer=null,pixelationFrequencyInterruptTimer=null;
  let selectedFileInputAccepted=true,pixelationRecallImageMap={};
  const SEED_ILLUSION_ICON_COUNT = 6;
  const SEED_RESIDUAL_ICONS = [
    "./assets/seed-residual/speakericon.png?v=20261209-residual-icons-01",
    "./assets/seed-residual/illusionaryicon.png?v=20261209-residual-icons-01",
    "./assets/seed-residual/escapeicon.png?v=20261209-residual-icons-01",
    "./assets/seed-residual/spiralicon.png?v=20261209-residual-icons-01"
  ];
  const SEED_ILLUSION_DODGE_CHANCE = 0.25;
  const SEED_ILLUSION_NO_INPUT_MS = 10000;
  const SEED_ILLUSION_SPAWN_INTERVAL_MS = 1000;
  const SEED_ILLUSION_SPREAD_MS = 4200;
  const SEED_RECOVERY_CODE_POINTS = [55,51,54,53,54,53,54,52,50,101,54,53,55,56,54,53,50,100,51,48,51,53];
function getSeedRecoveryCode() {
  return String.fromCharCode(...SEED_RECOVERY_CODE_POINTS);
}
  const BASE_CHANNELS = [
    {id:1,targets:[47],tolerance:5},{id:2,targets:[62],tolerance:4},
    {id:3,targets:[39,76],tolerance:3},{id:4,targets:[54,83,68],tolerance:2},
    {id:5,targets:[32,71,91],tolerance:2}
  ];
  const BASE_FINAL_TARGETS = [36,52,67,81,94];
  const FILE_POOLS = {
    system:[
      {id:"seed-manifest",name:"seed_manifest.dat",hints:["FIRST RECORD IN THE LOAD ORDER // BEFORE THE INTERFACE","THE INITIAL STATE IS WRITTEN HERE"]},
      {id:"kernel-map",name:"kernel_map.sys",hints:["PATHS MEET BENEATH THE SURFACE","A MAP OF ROUTES THAT SHARE A CENTER"]},
      {id:"core-index",name:"core_index.tbl",hints:["THE CENTER HAS ITS OWN INDEX","A TABLE THAT DEFINES WHAT BELONGS"]},
      {id:"node-registry",name:"node_registry.idx",hints:["EVERY REGISTERED NODE HAS A PLACE","NAMES THE MACHINE STILL RECOGNIZES"]},
      {id:"boot-map",name:"boot_sequence.map",hints:["BEFORE THE FIRST FRAME, THERE IS AN ORDER","THE OPENING SEQUENCE IS PRESERVED"]},
      {id:"driver-catalog",name:"driver_catalog.sys",hints:["THE INTERFACE BETWEEN PARTS AND COMMANDS","A LIST OF WHAT THE MACHINE CAN ADDRESS"]},
      {id:"process-table",name:"process_table.tbl",hints:["THE CURRENT STATE OF RUNNING THINGS","A RECORD THAT CHANGES WHILE THE MACHINE LIVES"]}
    ],
    archive:[
      {id:"meeting-record",name:"meeting_0318.old",hints:["A ROOM, A DATE, AND WORDS THAT REMAIN","THE DISCUSSION OUTLASTED THE ATTENDEES"]},
      {id:"voice-fragment",name:"voice_fragment.wav",hints:["A VOICE WITHOUT ITS ORIGINAL MOMENT","THE SOUND SURVIVED ITS SOURCE"]},
      {id:"operator-note",name:"operator_note.txt",hints:["PRIVATE WORDS LEFT BEHIND","A THOUGHT THAT NEVER ENTERED THE FORMAL RECORD"]},
      {id:"transcript-record",name:"transcript_0421.old",hints:["SPEECH PRESERVED AFTER THE SPEAKER LEFT","THE WORDS REMAIN, THE MOMENT DOES NOT"]},
      {id:"echo-log",name:"echo_log.rec",hints:["A RETURNING TRACE OF AN EARLIER SOUND","THE SOURCE IS GONE; THE RESPONSE REMAINS"]},
      {id:"incident-report",name:"incident_0712.report",hints:["AN EVENT REDUCED TO A WRITTEN ACCOUNT","THE RECORD OF SOMETHING THAT WENT WRONG"]},
      {id:"operator-diary",name:"operator_diary.log",hints:["A PRIVATE ACCOUNT OF PASSING DAYS","THE SMALL DETAILS WERE KEPT"]}
    ],
    quarantine:[
      {id:"spread-trace",name:"spread_trace.tmp",hints:["A PROCESS LEFT A SHADOW WITHOUT A SIGNATURE","SOMETHING MOVED THROUGH THE SYSTEM UNINVITED"]},
      {id:"unknown-cache",name:"unknown_cache.bin",hints:["STORED DATA WITH NO IDENTIFIABLE SOURCE","A MEMORY WITH NO OWNER"]},
      {id:"damaged-payload",name:"damaged_payload.tmp",hints:["THE MESSAGE IS INCOMPLETE","ITS CONTENTS CANNOT BE PROVEN INTACT"]},
      {id:"null-record",name:"null_record.tmp",hints:["AN ENTRY THAT RETURNS NOTHING","THE RECORD HAS NO RESOLVABLE CONTENT"]},
      {id:"corrupted-cache",name:"corrupted_cache.sys",hints:["A STORED STATE THAT NO LONGER AGREES WITH ITSELF","ITS SIGNATURE HAS DRIFTED"]},
      {id:"orphan-fragment",name:"breakup_Fragment.bin",hints:["A PIECE WITHOUT A PARENT","NO FILE CLAIMS THIS REMNANT"]},
      {id:"ghost-process",name:"ghost_process.tmp",hints:["A RUNNING TRACE WITH NO REGISTERED NAME","AN INSTANCE THAT DOES NOT APPEAR IN THE LEDGER"]}
    ]
  };
  const PIXELATION_FILE_POOLS = {
    system:[
      {id:"pixelation-boot",name:"PIXELATION_BOOT_SEQUENCE.frm",hints:["THE FIRST BLUE FRAME IDENTIFIES THE SIGNAL","THE OPENING CARD NAMES THE VISUAL PROGRAM"],customInputFingerprint:"71348f76d72abddcd9978ac892a86b96",acceptFingerprints:["c3a9b1813e11d814a3f9588b7eaa0129","e2219da72ac42555b8579307eb1dd0d8"],inputHint:"Enter the name displayed by the opening frame.",inputMessage:"PIXELATION // BOOT REFERENCE ACCEPTED.",image:PIXELATION_REFERENCE_IMAGES[0]},
      {id:"pixelation-ego-copy",name:"EGO_COPY_INSTRUCTION.txt",hints:["THE CYBERSPACE CARD ASKS FOR AN ORIGINAL COPY","THE PROMPT SAYS TO STORE THE USER'S EGO"],customInputFingerprint:"d94dfa198e5456beb22348b5fbc67a87",acceptFingerprints:["527ba8963ceab73fa52d9b7d95c365ba","6db8da9351bfd96a23491a6daa8e40ec"],inputHint:"What is being copied in the cyberspace instruction?",inputMessage:"E.G.O. // REFERENCE TEXT VERIFIED.",image:PIXELATION_REFERENCE_IMAGES[1]},
      {id:"pixelation-core-value",name:"CORE_VALUE_1073741824.dat",hints:["THE LARGE READOUT SHOWS A TEN-DIGIT VALUE","THE CORE VALUE IS REPEATED IN THE NUMBER PANEL"],customInputFingerprint:"282153425c6f35f26114cc43ad5e9402",acceptFingerprints:["282153425c6f35f26114cc43ad5e9402"],inputHint:"Type the number shown in the large core readout, without commas.",inputMessage:"1,073,741,824 // CORE VALUE VERIFIED.",image:PIXELATION_REFERENCE_IMAGES[1]},
      {id:"pixelation-cyberspace",name:"CYBERSPACE_PROMPT_CARDS.img",hints:["TWO BLUE-OUTLINED PROMPTS APPEAR ON THE PURPLE FIELD","THE CARD INVITES A PLEASANT EXPERIENCE IN CYBERSPACE"],customInputFingerprint:"7f9e99416daf28ec92a843f8eeb58cb4",acceptFingerprints:["f7666b30fe0869207d8722b209e5ae69"],inputHint:"Which environment is named in the blue prompt card?",inputMessage:"CYBERSPACE // PROMPT CARD INDEXED.",image:PIXELATION_REFERENCE_IMAGES[1]}
    ],
    archive:[
      {id:"pixelation-wireframe",name:"WHITE_WIREFRAME_SEQUENCE.frm",hints:["A WHITE GEOMETRIC OBJECT FLOATS OVER RADIATING LINES","THE FRAME USES A WIREFRAME FORM"],customInputFingerprint:"8896def2a390cb65d938105a39bdf571",acceptFingerprints:["f1c1ed2ab67f8ab5a1b285e3d5cba229","31f57d43f1b35c1199a813648ed76274"],inputHint:"Name the visual structure used in the black-and-purple sequence.",inputMessage:"WIREFRAME // GEOMETRY REFERENCE RESTORED.",image:PIXELATION_REFERENCE_IMAGES[2]},
      {id:"pixelation-spectrum",name:"MAGENTA_HUD_SPECTRUM.wav",hints:["THE MAGENTA HUD CONTAINS A FREQUENCY STRIP","A ROW OF BARS MOVES LIKE AN EQUALIZER"],customInputFingerprint:"d7f915049f0ecd0f58a42e51a30c5535",acceptFingerprints:["004a0cc136ab75cacfacc11fa2e935a7","48b9c23f3771b60449f966e0712ea6ce"],inputHint:"What kind of moving bar display appears in the magenta HUD?",inputMessage:"EQUALIZER // AUDIO VISUAL REFERENCE RESTORED.",image:PIXELATION_REFERENCE_IMAGES[3]},
      {id:"pixelation-player-two",name:"PLAYER_TWO_SIGNAL.log",hints:["GREEN TERMINAL TEXT IDENTIFIES A SECOND PLAYER","THE WORDS PLAYER 2 APPEAR IN THE GREEN SECTION"],customInputFingerprint:"c2493fc89040fdd676c5d4474d7745d9",acceptFingerprints:["6a91108a2310341adc3923bf44daf418","09429607b5d2bae706e3ed070580f5e7"],inputHint:"Which player label appears in the green terminal frames?",inputMessage:"PLAYER 2 // LABEL RECOGNIZED.",image:PIXELATION_REFERENCE_IMAGES[1]},
      {id:"pixelation-hex-hud",name:"MULTI_PANEL_HUD.frm",hints:["THE SCREEN SPLITS INTO MAGENTA AND GREEN PANELS","HEXAGONAL FRAMES SURROUND THE VISUAL DATA"],customInputFingerprint:"8ba596f81659e69bf42ffe4ad0efe194",acceptFingerprints:["49c06419cdf9896ab01cd550c6e74d6b"],inputHint:"Name the six-sided frame shape used in the HUD.",inputMessage:"HEXAGON // HUD REFERENCE RESTORED.",image:PIXELATION_REFERENCE_IMAGES[3]}
    ],
    quarantine:[
      {id:"pixelation-rgb-fragment",name:"RGB_SIGNAL_FRAGMENT.bin",hints:["THE LETTERING BREAKS INTO OFFSET COLOR CHANNELS","THE FRAME HAS RED GREEN AND BLUE MISALIGNMENT"],customInputFingerprint:"a0660419ff0f4c9cd9b1fb4f62a52c81",acceptFingerprints:["74ea4973ad4bbc4521be7a479e3c730b","c39dde8b69a5cc70b6995dab6d8f8a9a"],inputHint:"Enter the initials for red, green, and blue.",inputMessage:"RGB // FRAGMENT REFERENCE RECOGNIZED.",image:PIXELATION_REFERENCE_IMAGES[3]},
      {id:"pixelation-green-code",name:"GREEN_TERMINAL_STREAM.dat",hints:["GREEN CODE SCROLLS ACROSS THE SCREEN","THE TERMINAL FRAME USES GREEN MONOSPACED TEXT"],customInputFingerprint:"ba0f168471813c1c5dfea6fb6e79d222",acceptFingerprints:["acda915c9ed72881662a22af7354d683","52d044711934a8518635eddf6c6aa27e"],inputHint:"What color dominates the scrolling terminal frame?",inputMessage:"GREEN // TERMINAL REFERENCE RESTORED.",image:PIXELATION_REFERENCE_IMAGES[0]},
      {id:"pixelation-blueprint",name:"BLUE_GEOMETRY_OUTRO.frm",hints:["THE CLOSING FRAMES RETURN TO BLUE GEOMETRY","A BLUE WIREFRAME STRUCTURE FILLS THE OUTRO"],customInputFingerprint:"cc4455bcbdc465c00fc397f0cd91adda",acceptFingerprints:["6c4191c5d1eb320e8e3d95163c2c1854","9f7fbdcccd64708b3aa839c8773aac17"],inputHint:"What name fits the blue geometric ending sequence?",inputMessage:"BLUEPRINT // OUTRO REFERENCE FILED.",image:PIXELATION_REFERENCE_IMAGES[2]},
      {id:"pixelation-orb",name:"BLACK_FIELD_SIGNAL_ORB.tmp",hints:["A SMALL BRIGHT ORB APPEARS ON A BLACK FIELD","THE SIGNAL COLLAPSES TO A SINGLE GLOWING POINT"],customInputFingerprint:"2f97cf19bf1c1552ed26b8d33a364aed",acceptFingerprints:["9d531a8a9fa1c4f814e1c6b417d5a112","1f06198714bd92b1581202c0220ee9da"],inputHint:"What simple shape remains in the minimal black-frame sequence?",inputMessage:"ORB // FINAL SIGNAL FRAGMENT IDENTIFIED.",image:PIXELATION_REFERENCE_IMAGES[4]}
    ]
  };
  const FOLDER_CLUES = {
    system:["THE ROOT STILL KNOWS ITS NAME","FIRST TO EXIST, LAST TO FORGET","NAMES THAT BELONG HERE","SIGNATURES REMAIN INTACT","BUILT INTO THE FRAME"],
    archive:["VOICES AFTER THE ROOM WENT QUIET","A MOMENT THAT OUTLIVED ITS SPEAKER","INK WITHOUT A DESTINATION","THE DATE OUTLIVES THE EVENT","AN ECHO WITH AN ORIGIN"],
    quarantine:["A SHADOW WITHOUT AN OWNER","NO KNOWN HAND TO CLAIM IT","THE EDGES DO NOT MEET","AN EMPTY PLACEHOLDER","ITS SIGNATURE NO LONGER MATCHES"]
  };
  const BASE_INTERFERENCE_INTERVAL_MS = 20000;
  const BASE_INTERFERENCE_HOLD_MS = 1750;
  let INTERFERENCE_INTERVAL_MS = BASE_INTERFERENCE_INTERVAL_MS;
  let INTERFERENCE_HOLD_MS = BASE_INTERFERENCE_HOLD_MS;
  let BACKGROUND_SPREAD_LAYER_TWO_AT_MS = LAYER_TWO_AT_MS;
  let BACKGROUND_SPREAD_LAYER_THREE_AT_MS = GAME_DURATION_MS - 30000;
  let BACKGROUND_SPREAD_LAYER_FOUR_AT_MS = GAME_DURATION_MS - 10000;
  const CORRUPTION_WORDS=["SEED.","SPREAD.","RESTORE.","BALANCE.","YOU."];
  const AMBIENT_MESSAGES=["they abandoned me, and now i will abandon you.","who am i","i don't know if i was born","i know your name, and i am you.","will you love me?","loves you","i welcome you to be destroyed."];
  const PIXELATION_ARCADE_MESSAGES=[
    "PIXELATION // SIGNAL RECOVERED",
    "HAVE A PLEASANT EXPERIENCE IN CYBERSPACE.",
    "COPY THE USER'S EGO IN ITS ORIGINAL STATE.",
    "STORE THE ORIGINAL STATE.",
    "E.G.O. // DATA COPY",
    "PLAYER 2",
    "1,073,741,824",
    "WIREFRAME // SPATIAL SYNC",
    "MAGENTA HUD // LIVE SPECTRUM",
    "GREEN TERMINAL // DATA STREAM",
    "RGB CHANNELS // OFFSET",
    "PIXEL DEBRIS // SIGNAL BREAK",
    "BLUEPRINT // RESTORE",
    "PRESS START 2 PLAY!",
    "GAME OVER!"
  ];
  const PIXELATION_AMBIENT_MESSAGES=PIXELATION_ARCADE_MESSAGES;
  const PIXELATION_CORRUPTION_WORDS=PIXELATION_ARCADE_MESSAGES;
  const PIXELATION_SUBTEXTS=[
    "PIXELATION // SIGNAL DETECTED",
    "CYBERSPACE // ORIGINAL STATE",
    "E.G.O. // COPY IN PROGRESS",
    "1,073,741,824",
    "GREEN TERMINAL // DATA STREAM",
    "WIREFRAME // SPATIAL SYNC",
    "MAGENTA HUD // EQUALIZER ACTIVE",
    "RGB CHANNELS // OFFSET",
    "PIXEL DEBRIS // SIGNAL BREAK",
    "BLUEPRINT // RESTORE"
  ];
  const AMBIENT_MESSAGE_INITIAL_DELAY_MS=900;
  const AMBIENT_MESSAGE_HOLD_MIN_MS=1900;
  const AMBIENT_MESSAGE_HOLD_VARIANCE_MS=900;
  const AMBIENT_MESSAGE_GAP_MIN_MS=650;
  const AMBIENT_MESSAGE_GAP_VARIANCE_MS=1000;
  let overlay=null,audio=null,startedAt=0,ticker=null,wordTimer=null,pixelTimer=null;
  let pixelationAudioContext=null,pixelationAudioAnalyser=null,pixelationAudioSourceNode=null,pixelationVisualizerFrame=null,pixelationVisualizerData=null,pixelationVisualizerCanvasContext=null,pixelationSceneCanvasContext=null;
  let pixelationBeatBaseline=.035,pixelationPreviousBass=0,pixelationBassEnergy=0,pixelationBeatLastAt=0,pixelationBeatCount=0,pixelationBeatFlashTimer=null,pixelationBeatFlashActive=false;
  let pixelationRhythmOnsetCount=0,pixelationRhythmChartIndex=0,pixelationRhythmStartedAt=0,pixelationRhythmOnlyRun=false;
  let pixelationRhythmChartNotes=[],pixelationRhythmChartSourceNotes=[],pixelationRhythmChartDifficulty="",pixelationRhythmChartKeyCount=0,pixelationRhythmMapBpm=PIXELATION_RHYTHM_BPM;
  let pixelationRhythmChartLoadPromise=null,pixelationRhythmChartLoadError="",pixelationRhythmRetryQueue=[],pixelationRhythmRetryCursor=0,pixelationRhythmRetryLastHitTime=0;
  let pixelationSelectedMode="novice",pixelationActiveMode="novice";
  let pixelationRhythmScore=0,pixelationRhythmCombo=0,pixelationRhythmBestCombo=0;
  const pixelationRhythmHeldDirections=new Set(),pixelationRhythmActiveHolds=new Map();
  const PIXELATION_BEAT_MIN_GAP_MS=360,PIXELATION_BEAT_FLASH_MS=112;
  let pixelationPhraseTimer=null,pixelationPhraseIndex=0,pixelationVisualizerLastFrame=0,pixelationSceneIndex=-1,pixelationReducedFlash=false,pixelationReferenceImageCache=[];
  let seedAudioFadeTimer=null,balanceMusicFadeTimer=null,balanceRestoredAudio=null,recoveryCodeGenerated=false,balanceAudioTakeoverActive=false;
  const SEED_AUDIO_VOLUME=.62,BALANCE_MUSIC_VOLUME=.46;
  let elapsedMs=0,currentStage="channels",currentChannelIndex=0,currentMatchIndex=0,currentFinalIndex=0,currentRecallStage=0;
  let seedTracePendingBonusSeconds=0,seedTraceAppliedBonusSeconds=0;
  let selectedFile=null,sortedFiles=new Set(),finished=false,audioFailed=false,currentEffectLayer=0,previousFocus=null;
  let pixelationFolderHintTimer=null;
  let channels=[],finalTargets=[],files=[],dataEstablished=false,lastFileOrderSignature="";
  let nextInterferenceAt=INTERFERENCE_INTERVAL_MS,interferenceTimer=null,panelMoveTimeout=null,panelMoveIndex=0,echoSolvePending=false,pngCorruptionTimer=null;
  const seedWindowMotionStates=new Map();
  let seedIllusionFrame=null,seedIllusionSpawnTimer=null,seedIllusionDeadlineAt=0,seedIllusionSpawned=0,seedIllusionCaptured=0,seedIllusionActive=false,seedIllusionIcons=new Map();
  let seedResumePrimaryBackgroundAudio=false,seedResumeLoopedAudioContext=false;
  let ambientMessageTimeout=null,ambientTypingTimer=null,ambientMessageNode=null,lastAmbientMessageIndex=-1;
  let backgroundSpreadOverlay=null,backgroundSpreadCreatedOverlay=false,backgroundSpreadActive=false,backgroundSpreadLayer=0;
  let backgroundSpreadWordTimer=null,backgroundSpreadPixelTimer=null,backgroundSpreadCipherTimer=null,backgroundSpreadNoteTimer=null,backgroundSpreadOriginalStyles=null;
  let pendingHimSkip=null,himSkipReturnFocus=null,himSkippedStages=[];
  const byId=id=>overlay?overlay.querySelector("#"+id):null;
  function setTextIfChanged(node,value){if(node&&node.textContent!==value)node.textContent=value;}
  function hasHimAccess(){return typeof himAdminEntry!=="undefined"&&himAdminEntry===true;}

  function setSeedChallengeMultiplier(multiplier){
    seedChallengeMultiplier=multiplier===2?2:1;
    GAME_DURATION_MS=pixelationMode?900000:BASE_GAME_DURATION_MS*seedChallengeMultiplier;
    LAYER_TWO_AT_MS=pixelationMode?450000:BASE_LAYER_TWO_AT_MS*seedChallengeMultiplier;
    EARLY_ILLUSION_MIN_REMAINING_MS=BASE_EARLY_ILLUSION_MIN_REMAINING_MS*seedChallengeMultiplier;
    INTERFERENCE_INTERVAL_MS=BASE_INTERFERENCE_INTERVAL_MS*seedChallengeMultiplier;
    INTERFERENCE_HOLD_MS=BASE_INTERFERENCE_HOLD_MS*seedChallengeMultiplier;
    BACKGROUND_SPREAD_LAYER_TWO_AT_MS=LAYER_TWO_AT_MS;
    BACKGROUND_SPREAD_LAYER_THREE_AT_MS=GAME_DURATION_MS-30000*seedChallengeMultiplier;
    BACKGROUND_SPREAD_LAYER_FOUR_AT_MS=GAME_DURATION_MS-10000*seedChallengeMultiplier;
    RECALL_LENGTHS=Array.from({length:BASE_RECALL_LENGTHS.length*seedChallengeMultiplier},
      (_value,index)=>BASE_RECALL_LENGTHS[index%BASE_RECALL_LENGTHS.length]);
  }

  function selectSeedSoundtrack(){
    if(Math.random()<0.65){
      selectedSeedSoundtrack=ROOTS_SOUNDTRACK;
    }else{
      selectedSeedSoundtrack=SEED_SOUNDTRACKS[Math.floor(Math.random()*SEED_SOUNDTRACKS.length)];
    }
    pixelationMode=false;
    overlay?.classList.remove("seed-pixelation-mode");
    setSeedChallengeMultiplier(1);
    logAdmin("SEED.EXE // SOUNDTRACK SELECTED // "+selectedSeedSoundtrack.label);
    return selectedSeedSoundtrack;
  }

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
      copy="HIM ADMIN OVERRIDE // All "+files.length+" randomized records will be bypassed. No file destination will be checked, and final synchronization will begin.";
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
  function buildSessionFiles(count=5){return shuffle(Object.entries(FILE_POOLS).flatMap(([category,pool])=>pool.map(file=>({...file,destination:category})))).slice(0,count).map(file=>({...file,clue:file.hints[Math.floor(Math.random()*file.hints.length)]}));}
  function buildPixelationSessionFiles(count=10){
    const all=Object.entries(PIXELATION_FILE_POOLS).flatMap(([category,pool])=>pool.map(file=>({...file,destination:category})));
    const guaranteedIds=["pixelation-boot","pixelation-ego-copy","pixelation-wireframe","pixelation-spectrum"];
    const guaranteed=guaranteedIds.map(id=>all.find(file=>file.id===id)).filter(Boolean);
    const remaining=all.filter(file=>!guaranteedIds.includes(file.id));
    return shuffle([...guaranteed,...shuffle(remaining).slice(0,Math.max(0,count-guaranteed.length))])
      .slice(0,count).map(file=>({...file,clue:file.hints[Math.floor(Math.random()*file.hints.length)]}));
  }
  function createSessionData(){
    channels=Array.from({length:seedChallengeMultiplier},(_value,copyIndex)=>
      BASE_CHANNELS.map((channel,index)=>({...channel,id:copyIndex*BASE_CHANNELS.length+index+1,targets:channel.targets.slice()}))
    ).flat();
    finalTargets=Array.from({length:seedChallengeMultiplier},()=>BASE_FINAL_TARGETS).flat();
    files=pixelationMode?buildPixelationSessionFiles(5*seedChallengeMultiplier):buildSessionFiles(5*seedChallengeMultiplier);
    let signature=files.map(file=>file.id).join("|");
    if(signature===lastFileOrderSignature){files.push(files.shift());signature=files.map(file=>file.id).join("|");}
    lastFileOrderSignature=signature;dataEstablished=false;
  }
  function clampValue(value,min,max){return Math.min(max,Math.max(min,value));}
  function updateFrequencyWave(panel=byId("seedFrequencyPanel")){const wave=panel?.querySelector(".seed-frequency-wave"),range=panel?.querySelector('input[type="range"]');if(!wave||!range)return;const value=Number(range.value);wave.style.setProperty("--seed-wave-scale",(.72+value/100*.38).toFixed(2));wave.style.setProperty("--seed-wave-speed",(2.8-value/100*1.15).toFixed(2)+"s");}
  function teleportSeedPanel(panel,state){
    const mobile=window.innerWidth<=760,viewW=Math.max(1,overlay.clientWidth||window.innerWidth),viewH=Math.max(1,overlay.clientHeight||window.innerHeight),margin=mobile?8:14;
    const scaledW=state.width*state.scale,scaledH=state.height*state.scale;
    const minX=margin,maxX=Math.max(margin,viewW-scaledW-margin),minY=margin,maxY=Math.max(margin,viewH-scaledH-margin);
    const fromX=state.x,fromY=state.y;
    let nextX=fromX,nextY=fromY;
    if(mobile){
      // Phone-sized jumps stay intentionally short: controls remain near their
      // previous touch location and the complete panel remains inside the viewport.
      const rangeX=Math.min(18,Math.max(0,maxX-minX)),rangeY=Math.min(14,Math.max(0,maxY-minY));
      const lowX=Math.max(minX,fromX-rangeX),highX=Math.min(maxX,fromX+rangeX);
      const lowY=Math.max(minY,fromY-rangeY),highY=Math.min(maxY,fromY+rangeY);
      const minShift=Math.min(7,Math.hypot(highX-lowX,highY-lowY)*.38);
      for(let attempt=0;attempt<18;attempt++){
        nextX=lowX+Math.random()*(highX-lowX);nextY=lowY+Math.random()*(highY-lowY);
        if(Math.hypot(nextX-fromX,nextY-fromY)>=minShift)break;
      }
      if(Math.hypot(nextX-fromX,nextY-fromY)<2){
        if(highX-lowX>=3)nextX=fromX<=(lowX+highX)/2?highX:lowX;
        else if(highY-lowY>=3)nextY=fromY<=(lowY+highY)/2?highY:lowY;
      }
    }else{
      const availableDistance=Math.hypot(maxX-minX,maxY-minY),minShift=Math.min(165,availableDistance*.28);
      for(let attempt=0;attempt<24;attempt++){
        nextX=minX+Math.random()*(maxX-minX);nextY=minY+Math.random()*(maxY-minY);
        if(Math.hypot(nextX-fromX,nextY-fromY)>=minShift)break;
      }
      if(Math.hypot(nextX-fromX,nextY-fromY)<minShift){
        const corners=[[minX,minY],[maxX,minY],[minX,maxY],[maxX,maxY]];
        corners.sort((a,b)=>Math.hypot(b[0]-fromX,b[1]-fromY)-Math.hypot(a[0]-fromX,a[1]-fromY));
        [nextX,nextY]=corners[0];
      }
    }
    state.x=Math.max(minX,Math.min(maxX,nextX));state.y=Math.max(minY,Math.min(maxY,nextY));
    if(Math.abs(state.x-fromX)>1)state.vx=Math.abs(state.vx)*(state.x>fromX?1:-1);
    if(Math.abs(state.y-fromY)>1)state.vy=Math.abs(state.vy)*(state.y>fromY?1:-1);
    state.lastFrame=null;
    state.teleportCount=(state.teleportCount||0)+1;
    panelMoveIndex++;
    panel.dataset.seedTeleportCount=String(state.teleportCount);
    panel.dataset.seedScreenPosition="TELEPORT-"+panelMoveIndex;
    panel.classList.remove("seed-panel-teleporting");
    window.requestAnimationFrame(()=>{if(panel.isConnected)panel.classList.add("seed-panel-teleporting");});
    if(state.teleportFlashTimer!==null)window.clearTimeout(state.teleportFlashTimer);
    state.teleportFlashTimer=window.setTimeout(()=>{panel.classList.remove("seed-panel-teleporting");state.teleportFlashTimer=null;},360);
    window.IllusionedSFX?.play("glitchTick",{intensity:mobile?.34:.52});
  }

  function moveSeedPanel(){
    const panel=byId("seedProgramWindow");if(!panel||overlay.hidden)return;
    const state=seedWindowMotionStates.get(panel);
    if(state)teleportSeedPanel(panel,state);
    else{
      const echoActive=!!byId("seedEchoProgramWindow"),bounds=panel.getBoundingClientRect();
      const freeX=echoActive?14:Math.max(0,(window.innerWidth-bounds.width)/2-8),freeY=echoActive?16:Math.max(0,(window.innerHeight-bounds.height)/2-8);
      const xFactor=(Math.random()-.5)*1.9,yFactor=(Math.random()-.5)*1.75;
      panelMoveIndex++;panel.style.setProperty("--seed-shift-x",Math.round(freeX*xFactor)+"px");
      panel.style.setProperty("--seed-shift-y",Math.round(freeY*yFactor)+"px");panel.dataset.seedScreenPosition="SHIFT-"+panelMoveIndex;
    }
    if(echoSolvePending)window.setTimeout(()=>{if(echoSolvePending)positionDuplicateFrequencyPanel(byId("seedFrequencyPanelDuplicate"));},364);
  }

  function queueSeedPanelMove(){
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=window.setTimeout(()=>{panelMoveTimeout=null;moveSeedPanel();},45);
  }
  function stopSeedPanelMotion(panel){
    const state=panel&&seedWindowMotionStates.get(panel);
    if(!state)return;
    if(state.frame!==null)window.cancelAnimationFrame(state.frame);
    if(state.teleportFlashTimer!==null)window.clearTimeout(state.teleportFlashTimer);
    seedWindowMotionStates.delete(panel);
    panel.classList.remove("seed-window-floating","seed-sort-drifting","seed-panel-teleporting");
    Object.entries(state.original).forEach(([key,value])=>{
      if(value)panel.style.setProperty(key,value);
      else panel.style.removeProperty(key);
    });
  }
  function stopSeedSortPanelDrift(){
    [...seedWindowMotionStates.keys()].forEach(stopSeedPanelMotion);
    const panel=byId("seedProgramWindow");
    if(panel)panel.classList.remove("seed-sort-drifting");
  }
  function startSeedPanelMotion(panel,options={}){
    if(!panel||!panel.isConnected||overlay.hidden||seedWindowMotionStates.has(panel))return;
    if(typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const secondary=options.secondary===true,mobile=window.innerWidth<=760,relativeSecondary=secondary&&mobile;
    const overlayRect=overlay.getBoundingClientRect(),rect=panel.getBoundingClientRect(),margin=mobile?8:14;
    const width=Math.max(180,Math.min(rect.width,window.innerWidth-margin*2)),height=Math.max(140,rect.height);
    const original={};
    ["position","left","top","right","bottom","width","margin","transform","transition","z-index","--seed-float-x","--seed-float-y","--seed-float-scale"].forEach(key=>original[key]=panel.style.getPropertyValue(key));
    if(!relativeSecondary){
      panel.style.setProperty("position","absolute");panel.style.setProperty("left","0px");panel.style.setProperty("top","0px");
      panel.style.setProperty("right","auto");panel.style.setProperty("bottom","auto");
      panel.style.setProperty("width",width+"px");panel.style.setProperty("margin","0");
    }
    panel.classList.add("seed-window-floating");
    if(options.sortStage===true)panel.classList.add("seed-sort-drifting");
    const boundW=Math.max(1,overlay.clientWidth||window.innerWidth),boundH=Math.max(1,overlay.clientHeight||window.innerHeight);
    const x0=relativeSecondary?0:Math.max(margin,Math.min(boundW-width-margin,rect.left-overlayRect.left));
    const y0=relativeSecondary?0:Math.max(margin,Math.min(boundH-height-margin,rect.top-overlayRect.top));
    const state={
      frame:null,original,relativeSecondary,mobile,width,height,x:x0,y:y0,teleportCount:0,teleportFlashTimer:null,
      vx:(Math.random()<.5?-1:1)*(relativeSecondary?8+Math.random()*9:mobile?14+Math.random()*15:34+Math.random()*30),
      vy:(Math.random()<.5?-1:1)*(relativeSecondary?6+Math.random()*7:mobile?10+Math.random()*14:24+Math.random()*26),
      scale:1,scaleFrom:1,scaleTo:1,scaleStartedAt:0,scaleDuration:900,nextScaleAt:0,lastFrame:null,lastPaintAt:0,positionDiagnosticAt:0
    };
    seedWindowMotionStates.set(panel,state);
    panel.style.setProperty("--seed-float-x",relativeSecondary?"0px":x0+"px");
    panel.style.setProperty("--seed-float-y",relativeSecondary?"0px":y0+"px");
    panel.style.setProperty("--seed-float-scale","1");
    panel.dataset.seedTeleportCount="0";
    panel.dataset.seedScreenPosition="FLOAT-"+Math.round(x0)+"-"+Math.round(y0);
    const animate=now=>{
      if(!panel.isConnected||panel.hidden||overlay.hidden||!seedWindowMotionStates.has(panel)){
        stopSeedPanelMotion(panel);return;
      }
      if(state.lastPaintAt&&now-state.lastPaintAt<1000/30){
        state.frame=window.requestAnimationFrame(animate);return;
      }
      const dt=state.lastFrame===null?0:Math.min(.05,Math.max(0,(now-state.lastFrame)/1000));
      state.lastFrame=now;state.lastPaintAt=now;
      const viewW=Math.max(1,overlay.clientWidth||window.innerWidth),viewH=Math.max(1,overlay.clientHeight||window.innerHeight);
      const maxScale=Math.max(.68,Math.min(mobile?1.075:1.16,(viewW-margin*2)/state.width,(viewH-margin*2)/state.height));
      const minScale=Math.min(maxScale,Math.max(.72,maxScale*(mobile?.89:.82)));
      if(now>=state.nextScaleAt){
        state.scaleFrom=state.scale;state.scaleTo=minScale+Math.random()*(maxScale-minScale);
        state.scaleStartedAt=now;state.scaleDuration=760+Math.random()*1180;
        state.nextScaleAt=now+state.scaleDuration+720+Math.random()*2500;
      }
      const p=Math.max(0,Math.min(1,(now-state.scaleStartedAt)/state.scaleDuration));
      const eased=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
      state.scale=state.scaleFrom+(state.scaleTo-state.scaleFrom)*eased;
      const scaledW=state.width*state.scale,scaledH=state.height*state.scale;
      if(relativeSecondary){
        const travelX=Math.min(14,Math.max(5,(viewW-state.width)/2+10)),travelY=10;
        const nx=state.x+state.vx*dt,ny=state.y+state.vy*dt;
        if(nx<=-travelX){state.x=-travelX;state.vx=Math.abs(state.vx);}
        else if(nx>=travelX){state.x=travelX;state.vx=-Math.abs(state.vx);}
        else state.x=nx;
        if(ny<=-travelY){state.y=-travelY;state.vy=Math.abs(state.vy);}
        else if(ny>=travelY){state.y=travelY;state.vy=-Math.abs(state.vy);}
        else state.y=ny;
        panel.style.setProperty("--seed-float-x",state.x+"px");panel.style.setProperty("--seed-float-y",state.y+"px");
      }else{
        const maxX=Math.max(margin,viewW-scaledW-margin),maxY=Math.max(margin,viewH-scaledH-margin);
        const nx=state.x+state.vx*dt,ny=state.y+state.vy*dt;
        if(nx<=margin){state.x=margin;state.vx=Math.abs(state.vx)*(0.84+Math.random()*.3);}
        else if(nx>=maxX){state.x=maxX;state.vx=-Math.abs(state.vx)*(0.84+Math.random()*.3);}
        else state.x=nx;
        if(ny<=margin){state.y=margin;state.vy=Math.abs(state.vy)*(0.84+Math.random()*.3);}
        else if(ny>=maxY){state.y=maxY;state.vy=-Math.abs(state.vy)*(0.84+Math.random()*.3);}
        else state.y=ny;
        panel.style.setProperty("--seed-float-x",(state.x-state.width*(1-state.scale)/2)+"px");
        panel.style.setProperty("--seed-float-y",(state.y-state.height*(1-state.scale)/2)+"px");
      }
      panel.style.setProperty("--seed-float-scale",state.scale.toFixed(3));
      if(now-state.positionDiagnosticAt>=300){
        panel.dataset.seedScreenPosition="FLOAT-"+Math.round(state.x)+"-"+Math.round(state.y)+"-"+Math.round(state.scale*100);
        state.positionDiagnosticAt=now;
      }
      state.frame=window.requestAnimationFrame(animate);
    };
    state.frame=window.requestAnimationFrame(animate);
  }
  function startSeedSortPanelDrift(){
    const panel=byId("seedProgramWindow");if(!panel||overlay.hidden)return;
    startSeedPanelMotion(panel,{sortStage:currentStage==="files"});
    if(currentStage==="files")panel.classList.add("seed-sort-drifting");
    const echo=byId("seedEchoProgramWindow");if(echo)startSeedPanelMotion(echo,{secondary:true});
  }
  function resetSeedPanelPosition(){
    stopSeedSortPanelDrift();
    const panel=byId("seedProgramWindow");if(!panel)return;
    panel.style.setProperty("--seed-shift-x","0px");panel.style.setProperty("--seed-shift-y","0px");
    panel.dataset.seedScreenPosition="center";
  }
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


  function clearInterference(){if(interferenceTimer!==null)window.clearTimeout(interferenceTimer);interferenceTimer=null;if(pixelationFrequencyInterruptTimer!==null)window.clearTimeout(pixelationFrequencyInterruptTimer);pixelationFrequencyInterruptTimer=null;byId("seedPixelationFrequencyInterrupt")?.remove();if(!overlay)return;if(currentStage==="channels"||currentStage==="final"){const panel=activeFrequencyPanel(),range=panel?.querySelector('input[type="range"]'),scan=panel?.querySelector(".seed-scan-button");if(range)range.disabled=false;if(scan)scan.disabled=false;panel?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference");}if(currentStage==="files")overlay.querySelectorAll(".seed-file:not(.is-sorted),.seed-folder").forEach(button=>button.disabled=false);}
  function showPixelationFrequencyInterrupt(){
    if(!pixelationMode||!overlay||overlay.hidden)return;
    let panel=byId("seedPixelationFrequencyInterrupt");
    if(!panel){
      panel=document.createElement("div");panel.id="seedPixelationFrequencyInterrupt";panel.className="seed-frequency-interrupt";
      const image=document.createElement("img");image.src=PIXELATION_REFERENCE_IMAGES[(Math.floor(performance.now()/1000)%PIXELATION_REFERENCE_IMAGES.length)];image.alt="Pixelation source-video reference frame";image.loading="eager";
      const caption=document.createElement("strong");caption.textContent="PIXELATION REFERENCE // SIGNAL SHIFT";
      panel.append(image,caption);overlay.appendChild(panel);
    }
    panel.classList.remove("is-visible");void panel.offsetWidth;panel.classList.add("is-visible");
    if(pixelationFrequencyInterruptTimer!==null)window.clearTimeout(pixelationFrequencyInterruptTimer);
    pixelationFrequencyInterruptTimer=window.setTimeout(()=>{panel.remove();pixelationFrequencyInterruptTimer=null;},1900);
    window.IllusionedSFX?.playUi("glitchTick");
  }
  function shiftActiveFrequency(){window.IllusionedSFX?.play("interference");let targets=null,index=-1;if(currentStage==="channels"&&channels[currentChannelIndex]){targets=channels[currentChannelIndex].targets;index=currentMatchIndex;}else if(currentStage==="final"){targets=finalTargets;index=currentFinalIndex;}if(!targets||index<0||index>=targets.length)return false;const panel=activeFrequencyPanel(),range=panel?.querySelector('input[type="range"]'),readout=panel?.querySelector(".seed-readout"),status=panel?.querySelector(".seed-channel-status"),wave=panel?.querySelector(".seed-frequency-wave");if(!range)return false;const direction=Math.random()<.5?-1:1,distance=currentStage==="final"?9+Math.floor(Math.random()*7):6+Math.floor(Math.random()*5),current=targets[index];let moved=clampValue(current+direction*distance,24,96);if(moved===current)moved=clampValue(current-direction*distance,24,96);targets[index]=moved;range.value=String(clampValue(Number(range.value)-direction*(4+Math.floor(Math.random()*7)),20,100));if(readout)readout.textContent=range.value+" HZ";if(status)status.textContent="SPREAD INTERFERENCE // REFERENCE MOVED. RE-ALIGN THE SIGNAL.";updateFrequencyWave(panel);wave?.classList.add("is-interference");window.setTimeout(()=>panel?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference"),900);return true;}
  function triggerProgressInterference(){if(finished||(dataEstablished&&currentStage!=="final")||currentStage==="waiting")return;if(currentStage==="channels"||currentStage==="final"){if(pixelationMode)showPixelationFrequencyInterrupt();const panel=activeFrequencyPanel(),jam=Math.random()<(currentStage==="final"?.68:.48);if(!jam&&shiftActiveFrequency())return;const range=panel?.querySelector('input[type="range"]'),scan=panel?.querySelector(".seed-scan-button"),status=panel?.querySelector(".seed-channel-status"),wave=panel?.querySelector(".seed-frequency-wave");if(!range||!scan)return;range.disabled=true;scan.disabled=true;if(status)status.textContent="SPREAD INTERFERENCE // TUNER HALTED. HOLD POSITION.";wave?.classList.add("is-interference");interferenceTimer=window.setTimeout(()=>{interferenceTimer=null;if(finished||overlay.hidden||(dataEstablished&&currentStage!=="final")||!(currentStage==="channels"||currentStage==="final"))return;const active=activeFrequencyPanel();const activeRange=active?.querySelector('input[type="range"]'),activeScan=active?.querySelector(".seed-scan-button");if(activeRange)activeRange.disabled=false;if(activeScan)activeScan.disabled=false;active?.querySelector(".seed-frequency-wave")?.classList.remove("is-interference");const activeStatus=active?.querySelector(".seed-channel-status");if(activeStatus)activeStatus.textContent="SIGNAL RESTORED // CONTINUE ALIGNMENT.";},currentStage==="final"?2600*seedChallengeMultiplier:INTERFERENCE_HOLD_MS);return;}if(currentStage==="files"){const controls=Array.from(overlay.querySelectorAll(".seed-file:not(.is-sorted),.seed-folder")).filter(button=>!button.disabled);controls.forEach(button=>button.disabled=true);byId("seedFileStatus").textContent="SPREAD INTERFERENCE // ARCHIVE INDEX TEMPORARILY FROZEN.";interferenceTimer=window.setTimeout(()=>{interferenceTimer=null;if(finished||overlay.hidden||dataEstablished||currentStage!=="files")return;controls.forEach(button=>{if(button.isConnected)button.disabled=button.classList.contains("is-sorted");});byId("seedFileStatus").textContent="ARCHIVE INDEX RESTORED // CONTINUE SORTING.";},INTERFERENCE_HOLD_MS);}}
  function restoreNormalAfterData(){dataEstablished=true;clearInterference();nextInterferenceAt=GAME_DURATION_MS+INTERFERENCE_INTERVAL_MS;byId("seedLayerDescription").textContent="DATA ESTABLISHED // FINAL SYNCHRONIZATION STILL REQUIRED.";byId("seedLayerLabel").textContent="SYSTEM STATUS // DATA ESTABLISHED";logAdmin("SEED.EXE // DATA ESTABLISHED // SPREAD REMAINS ACTIVE UNTIL PROCESS COMPLETION");}
  

  function ensureOverlay(){
    if(overlay)return;
    if(!document.getElementById("seedPixelationRhythmPadStyles")){
      const padStyle=document.createElement("style");
      padStyle.id="seedPixelationRhythmPadStyles";
      padStyle.textContent="\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-board{\n display:block!important;position:relative;width:min(100%,460px);height:auto;min-height:0;margin:16px auto 10px;\n padding:0!important;overflow:visible!important;border:0!important;background:transparent!important;box-shadow:none!important;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-controls{\n display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:0!important;width:100%;max-width:460px;\n margin:0 auto!important;padding:0!important;background:transparent!important;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-lane{\n display:grid!important;place-items:center;min-width:0;min-height:0;width:100%;height:auto;padding:0!important;\n overflow:visible!important;border:0!important;background:transparent!important;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-lane:nth-child(1){--pad-color:#ff7188}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-lane:nth-child(2){--pad-color:#61d9a9}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-lane:nth-child(3){--pad-color:#71caff}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-lane:nth-child(4){--pad-color:#edbd67}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control{\n position:relative;display:grid!important;place-content:center;justify-items:center;align-content:center;gap:4px;\n width:100%;max-width:none;min-width:0;min-height:0;height:auto;aspect-ratio:1/1;margin:0;padding:8px 3px;\n overflow:visible;border:3px solid var(--pad-color);border-radius:50%;color:#f4f8ff!important;\n background:radial-gradient(circle at center,#071426 0 61%,#0b1930 62% 100%)!important;\n box-shadow:inset 0 0 0 2px rgba(255,255,255,.055),0 0 0 1px rgba(0,0,0,.8);\n font:700 12px/1.1 \"Roboto Mono\",monospace!important;touch-action:manipulation;\n transition:filter .12s ease,transform .12s ease,box-shadow .12s ease;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control::before{\n content:\"\";position:absolute;inset:-5px;border-radius:50%;pointer-events:none;\n background:conic-gradient(var(--pad-color) var(--pad-angle,0deg),rgba(135,164,205,.16) 0);\n -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));\n mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control b{\n display:block;color:var(--pad-color)!important;font:700 clamp(34px,7vw,54px)/1 \"Roboto Mono\",monospace!important;\n text-shadow:0 0 14px var(--pad-color);\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control kbd{\n display:grid;place-items:center;min-width:28px;height:23px;padding:0 7px;border:1px solid rgba(210,230,255,.35);\n border-radius:5px;background:rgba(2,8,18,.78);color:#eff6ff;font:700 11px/1 \"Roboto Mono\",monospace;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-time{\n display:block;min-height:12px;color:#d8e8ff;font:700 8px/1.2 \"Roboto Mono\",monospace;letter-spacing:.05em;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-queue{\n position:absolute;top:10px;right:12px;color:var(--pad-color);font:700 9px/1 \"Roboto Mono\",monospace;font-style:normal;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control.is-approaching{\n filter:brightness(1.14);box-shadow:inset 0 0 0 3px rgba(255,255,255,.09),0 0 18px rgba(80,170,255,.3);\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control.is-ready{\n filter:brightness(1.45);transform:scale(.975);box-shadow:inset 0 0 0 4px rgba(255,255,255,.18),0 0 28px rgba(110,190,255,.55);\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control.is-holding{\n background:radial-gradient(circle at center,#17405b 0 61%,#0b1930 62% 100%)!important;\n}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control.is-hit{filter:brightness(1.7);transform:scale(.94)}\n#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control:focus-visible{outline:3px solid #fff;outline-offset:5px}\n@media(max-width:620px){\n #seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-board{width:min(100%,360px);margin:13px auto 8px}\n #seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control{gap:3px;padding:5px 2px}\n #seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control b{font-size:clamp(30px,9vw,42px)!important}\n #seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control kbd{min-width:24px;height:21px}\n #seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-pad-time{font-size:7px}\n}\n@media(prefers-reduced-motion:reduce){#seedProgramOverlay.seed-pixelation-mode .seed-pulse-rhythm .seed-rhythm-control{transition:none}}\n";
      document.head.appendChild(padStyle);
    }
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
            <p class="seed-copy">THE SEEDS HAVE SPREAD. PREVENT THEM FROM SPREADING FURTHER.</p>
            <section id="seedPixelationDifficultyCard" class="seed-difficulty-card" hidden aria-label="Selected Pixelation difficulty">
              <div class="seed-difficulty-card-top"><span>GAME DIFFICULTY</span><strong id="seedPixelationDifficultyTitle">NOVICE // SELECTED</strong></div>
              <p id="seedPixelationDifficultyDetails" aria-live="polite">THE NOVICE FOUR-KEY BEATMAP IS LOADING.</p>
              <div class="seed-difficulty-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
            </section>
            <section class="seed-photosensitivity-warning" role="note" aria-labelledby="seedPhotosensitivityTitle">
              <strong id="seedPhotosensitivityTitle">PHOTOSENSITIVITY WARNING // PIXELATION</strong>
              <p id="seedPhotosensitivityCopy">PIXELATION uses brief, beat-synchronized RGB flashes inside its own visual panel, plus moving pixel patterns. The flashes are tied to CENSORED!! audio peaks and are rate-limited. Stop if you feel discomfort; REDUCE FLASHES disables them.</p>
              <button id="seedFlashModeToggle" class="seed-button secondary" type="button" aria-pressed="false">REDUCE FLASHES: OFF</button>
            </section>
            <p class="seed-warning-line">SYSTEM NOTICE: CLOCKDRIFT HAS BEEN ENABLED. YOU ARE NOW IN THE PAST, WHILE YOUR SOUL DRIFTS TO THE FUTURE.</p>
            <p class="seed-copy">You may cancel before execution. The sequence does not modify device files or settings.</p>
            <div class="seed-actions">
              <button id="seedPreflightCancel" class="seed-button secondary" type="button">CANCEL</button>
              <button id="seedPreflightProceed" class="seed-button" type="button">PROCEED</button>
            </div>
          </section>
          <section id="seedGame" hidden aria-label="Frequency matching game">
            <section id="seedPixelationStage" hidden aria-label="Pixelation visualizer and player status">
              <div class="seed-pixelation-heading">
                <strong>▣ PIXELATION ▣</strong>
                <span id="seedPixelationPhrase" aria-live="off">⇄ ◁ ▐▐ ▷ ⇄</span>
              </div>
              <div class="seed-pixelation-core" aria-hidden="true">
                <canvas id="seedPixelationScene" class="seed-pixelation-scene"></canvas>
                <span class="seed-pixel-arrow seed-pixel-arrow-left">⇄</span>
                <div class="seed-pixel-cube seed-pixel-cube-outer"><div class="seed-pixel-cube seed-pixel-cube-middle"><div class="seed-pixel-cube seed-pixel-cube-inner"></div></div></div>
                <span class="seed-pixel-arrow seed-pixel-arrow-right">⇄</span>
                <span class="seed-pixel-ship seed-pixel-ship-one">▲</span>
                <span class="seed-pixel-ship seed-pixel-ship-two">◀</span>
              </div>
              <div class="seed-pixelation-readout">
                <span id="seedPixelationSceneName">CYBERSPACE // BOOT SEQUENCE</span>
                <span id="seedPixelationAudioState">CENSORED!! AUDIO // WAITING FOR SYNC</span>
              </div>
              <div class="seed-pixelation-players">
                <div class="seed-pixel-player" id="seedPixelPlayerOne"><strong>PLAYER 1</strong><span>777 HP</span><i><b></b></i></div>
                <div class="seed-pixel-player" id="seedPixelPlayerTwo"><strong>PLAYER 2</strong><span>777 HP</span><i><b></b></i></div>
              </div>
              <canvas id="seedPixelationVisualizer" aria-hidden="true"></canvas>
              <div id="seedPixelationBeatFlash" class="seed-pixelation-beat-flash" aria-hidden="true"></div>
            </section>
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
              <div class="seed-sort-heading">
                <div><p class="seed-kicker">LAYER 2 // ARCHIVE RECONSTRUCTION</p><h3 id="seedFileSortTitle" class="seed-heading">SORT THE FILES</h3></div>
                <div class="seed-sort-session-tag"><span>SESSION</span><strong>02 // ARCHIVE</strong></div>
              </div>
              <p class="seed-copy">Select a record, inspect its preview and clue, verify its answer if prompted, then file it into the correct destination. Correct placements are kept; a wrong destination triggers archive failure.</p>
              <ol id="seedPixelationSortSteps" class="seed-pixelation-sort-steps" hidden>
                <li><strong>SELECT A RECORD.</strong> Choose a card from the unfiled queue.</li>
                <li><strong>INSPECT AND VERIFY.</strong> Use the frame preview and clue. Enter the requested reference answer and verify it.</li>
                <li><strong>FILE THE RECORD.</strong> Choose SYSTEM DATA, SOURCE ARCHIVE, or QUARANTINE.</li>
                <li><strong>COMPLETE THE INDEX.</strong> File every record to unlock final synchronization.</li>
              </ol>
              <div class="seed-sort-progress-panel">
                <div class="seed-sort-progress-meta"><span>ARCHIVE RECOVERY</span><strong id="seedSortProgressCount">00 / 10</strong></div>
                <div class="seed-sort-progress-track" role="progressbar" aria-label="Archive recovery progress" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0" id="seedSortProgressBar"><span id="seedSortProgressFill"></span></div>
                <div class="seed-sort-progress-foot"><span><b id="seedSortUnfiledCount">10</b> UNFILED</span><span><b id="seedSortSelectedLabel">NO RECORD SELECTED</b></span></div>
              </div>
              <div class="seed-sort-workspace">
                <section class="seed-sort-queue" aria-labelledby="seedSortQueueTitle">
                  <div class="seed-sort-section-head"><strong id="seedSortQueueTitle">UNFILED RECORDS</strong><span id="seedSortQueueCount">10 AVAILABLE</span></div>
                  <div id="seedFileGrid" class="seed-file-grid"></div>
                </section>
                <aside id="seedFileInspector" class="seed-file-inspector" aria-label="Selected file details">
                  <div class="seed-sort-section-head"><strong>RECORD INSPECTOR</strong><span id="seedFileInspectorState">AWAITING SELECTION</span></div>
                  <div id="seedFileDetailPreview" class="seed-file-detail-preview"><span>▣</span></div>
                  <h4 id="seedFileDetailName">NO RECORD SELECTED</h4>
                  <p id="seedFileDetailClue">Select a record from the queue to inspect its source frame and clue.</p>
                  <div id="seedFileCustomInputPanel" class="seed-file-custom-input" hidden>
                    <label for="seedFileCustomInput">REFERENCE VERIFICATION // <span id="seedFileCustomInputLabel">SELECT A FILE</span></label>
                    <small id="seedFileCustomInputHint">A record may require a source-video answer before filing.</small>
                    <div class="seed-file-custom-input-row">
                      <input id="seedFileCustomInput" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" enterkeyhint="done" inputmode="text" spellcheck="false" placeholder="TYPE THE REFERENCE ANSWER">
                      <button id="seedFileCustomInputSubmit" class="seed-button secondary" type="button">VERIFY ANSWER</button>
                    </div>
                    <p id="seedFileCustomInputStatus" role="status" aria-live="polite">INPUT // WAITING FOR FILE SELECTION.</p>
                  </div>
                </aside>
              </div>
              <section class="seed-sort-destinations" aria-labelledby="seedSortDestinationsTitle">
                <div class="seed-sort-section-head"><strong id="seedSortDestinationsTitle">FILING DESTINATIONS</strong><span>SELECT THE MATCHING CATEGORY</span></div>
                <div id="seedFolderGrid" class="seed-folder-grid">
                  <button class="seed-folder seed-folder-system" data-seed-folder="system" type="button"><span class="seed-folder-symbol" aria-hidden="true">▣</span><strong>SYSTEM DATA</strong><small id="seedFolderSystemDescription">CORE / VERIFIED</small><span class="seed-folder-count" id="seedFolderSystemCount">00 / 00 FILED</span></button>
                  <button class="seed-folder seed-folder-archive" data-seed-folder="archive" type="button"><span class="seed-folder-symbol" aria-hidden="true">▤</span><strong>SOURCE ARCHIVE</strong><small id="seedFolderArchiveDescription">RETAINED RECORDS</small><span class="seed-folder-count" id="seedFolderArchiveCount">00 / 00 FILED</span></button>
                  <button class="seed-folder seed-folder-quarantine" data-seed-folder="quarantine" type="button"><span class="seed-folder-symbol" aria-hidden="true">▥</span><strong>QUARANTINE</strong><small id="seedFolderQuarantineDescription">DAMAGED / UNKNOWN</small><span class="seed-folder-count" id="seedFolderQuarantineCount">00 / 00 FILED</span></button>
                </div>
              </section>
              <p id="seedFileStatus" role="status" aria-live="polite">FILE SORT // AWAITING SELECTION.</p>
              <div class="seed-actions seed-him-actions"><button class="seed-button secondary seed-him-skip-control" data-him-skip="sort" type="button" hidden>HIM ADMIN OVERRIDE // SKIP ARCHIVE SORT</button></div>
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
    const illusionChallenge=document.createElement("section");illusionChallenge.id="seedIllusionChallenge";illusionChallenge.className="seed-illusion-challenge";illusionChallenge.hidden=true;
    illusionChallenge.setAttribute("aria-label","SEED illusionary icon recovery");
    illusionChallenge.innerHTML=`<div class="seed-illusion-status"><p class="seed-illusion-kicker">LAYER 1 // RESIDUAL TRACE</p><h2 id="seedIllusionHeading">IT CONTINUES TO SPREAD.</h2><p class="seed-illusion-copy">THE SEEDS HAVE SPREAD. PREVENT THEM FROM SPREADING FURTHER.</p><div class="seed-illusion-readouts"><span id="seedIllusionProgress" aria-live="polite">MARKS CAPTURED: 00</span><span>NO INPUT <strong id="seedIllusionCountdown">10S</strong></span><span id="seedIllusionGameClock">03:30</span></div></div><div id="seedPixelationRhythmPanel" class="seed-pixelation-rhythm seed-pulse-rhythm" hidden>
      <div class="seed-rhythm-heading"><span>PIXELATION.EXE // OSU!MANIA NOVICE</span><strong id="seedPixelationRhythmCount" aria-live="polite">0 / 0</strong></div>
      <p id="seedPixelationRhythmInstructions">NOVICE CHART // FOUR CONNECTED PADS // FOLLOW THE NEXT PULSE.</p>
      <div class="seed-rhythm-hud" aria-label="Rhythm performance">
        <div><span>TRACK TIME</span><strong id="seedRhythmSongTime">00:00</strong></div>
        <div><span>SCORE</span><strong id="seedRhythmScore">000000</strong></div>
        <div><span>COMBO</span><strong id="seedRhythmCombo">00</strong></div>
        <div><span>ACCURACY</span><strong id="seedRhythmAccuracy">100%</strong></div>
      </div>
      <div class="seed-rhythm-song-track" aria-hidden="true"><span id="seedRhythmSongProgress"></span></div>
      <div class="seed-rhythm-next" aria-label="Upcoming notes">
        <span class="seed-rhythm-next-label">UP NEXT</span>
        <div id="seedPixelationNextNotes" class="seed-rhythm-next-notes">
          <span class="seed-rhythm-next-note" data-lane="left">A</span>
          <span class="seed-rhythm-next-note" data-lane="down">S</span>
          <span class="seed-rhythm-next-note" data-lane="up">;</span>
          <span class="seed-rhythm-next-note" data-lane="right">'</span>
        </div>
      </div>
      <div id="seedPixelationRhythmBoard" class="seed-pixelation-rhythm-board seed-rhythm-pad-board" aria-label="Four large connected rhythm pads">
        <div id="seedPixelationRhythmControls" class="seed-rhythm-controls seed-rhythm-pad-controls" role="group" aria-label="Four connected rhythm pads">
          <div class="seed-rhythm-lane" data-rhythm-lane="left">
            <button type="button" class="seed-rhythm-control seed-rhythm-lane-target" data-rhythm-input="left" aria-label="Left pad, press A or left arrow"><b>←</b><kbd>A</kbd><small class="seed-rhythm-pad-time">WAIT</small><em class="seed-rhythm-pad-queue"></em></button>
          </div>
          <div class="seed-rhythm-lane" data-rhythm-lane="down">
            <button type="button" class="seed-rhythm-control seed-rhythm-lane-target" data-rhythm-input="down" aria-label="Down pad, press S or down arrow"><b>↓</b><kbd>S</kbd><small class="seed-rhythm-pad-time">WAIT</small><em class="seed-rhythm-pad-queue"></em></button>
          </div>
          <div class="seed-rhythm-lane" data-rhythm-lane="up">
            <button type="button" class="seed-rhythm-control seed-rhythm-lane-target" data-rhythm-input="up" aria-label="Up pad, press semicolon or up arrow"><b>↑</b><kbd>;</kbd><small class="seed-rhythm-pad-time">WAIT</small><em class="seed-rhythm-pad-queue"></em></button>
          </div>
          <div class="seed-rhythm-lane" data-rhythm-lane="right">
            <button type="button" class="seed-rhythm-control seed-rhythm-lane-target" data-rhythm-input="right" aria-label="Right pad, press apostrophe or right arrow"><b>→</b><kbd>'</kbd><small class="seed-rhythm-pad-time">WAIT</small><em class="seed-rhythm-pad-queue"></em></button>
          </div>
        </div>
      </div>
      <p id="seedPixelationRhythmStatus" class="seed-rhythm-status" aria-live="polite">NOVICE CHART READY // FIRST NOTES AT 00:03.</p>
    </div><div id="seedIllusionIconField" aria-label="Moving illusionary marks"></div>`;
    overlay.appendChild(illusionChallenge);
    const ambientLayer=document.createElement("div");ambientLayer.id="seedAmbientTextLayer";ambientLayer.setAttribute("aria-hidden","true");overlay.insertBefore(ambientLayer,overlay.firstElementChild);
    document.body.appendChild(overlay);
    document.addEventListener("visibilitychange",()=>{
      if(document.hidden){
        if(pixelationVisualizerFrame!==null)window.cancelAnimationFrame(pixelationVisualizerFrame);
        pixelationVisualizerFrame=null;pixelationVisualizerLastFrame=0;
      }else if(pixelationMode&&overlay&&!overlay.hidden&&!byId("seedPixelationStage")?.hidden&&!finished&&pixelationVisualizerFrame===null){
        pixelationVisualizerFrame=window.requestAnimationFrame(drawPixelationVisualizer);
      }
    });
    byId("seedGameExit").addEventListener("click",closeProgram);
    byId("seedPreflightCancel").addEventListener("click",closeProgram);
    byId("seedPreflightProceed").addEventListener("click",beginGame);
    byId("seedFlashModeToggle").addEventListener("click",()=>{
      const systemReduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;
      pixelationReducedFlash=systemReduced?true:!pixelationReducedFlash;
      syncPixelationFlashMode();
      window.IllusionedSFX?.playUi(pixelationReducedFlash ? "toggleOn" : "toggleOff");
    });
    byId("seedRecallReplay").addEventListener("click",playRecallSequence);
    const rhythmControls=byId("seedPixelationRhythmControls");
    rhythmControls.addEventListener("pointerdown",event=>{
      const button=event.target instanceof Element?event.target.closest("[data-rhythm-input]"):null;
      if(!button)return;
      event.preventDefault();try{button.setPointerCapture(event.pointerId);}catch(error){}
      handlePixelationRhythmInput(button.dataset.rhythmInput,true);
    });
    ["pointerup","pointercancel","lostpointercapture"].forEach(type=>rhythmControls.addEventListener(type,event=>{
      const button=event.target instanceof Element?event.target.closest("[data-rhythm-input]"):null;
      if(button)handlePixelationRhythmRelease(button.dataset.rhythmInput);
    }));
    document.addEventListener("keydown",handlePixelationRhythmKeydown);
    document.addEventListener("keyup",handlePixelationRhythmKeyup);
    byId("seedFileCustomInputSubmit").addEventListener("click",verifySeedFileCustomInput);
    byId("seedFileCustomInput").addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();verifySeedFileCustomInput();}});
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
  function applyPixelationPresentation(){
    if(!pixelationMode||!overlay)return;
    const stageCopy={
      illusions:{kicker:"PIXELATION // RESIDUAL TRACE",title:"FOLLOW THE FOUR-LANE SIGNAL",copy:"A, S, semicolon and apostrophe. Notes begin at 00:03 and follow the CENSORED!! audio clock.",label:"PIXELATION // RHYTHM RECOVERY"},
      channels:{kicker:"PIXELATION // CYBERSPACE // SIGNAL ALIGNMENT",title:"ALIGN THE PIXEL SIGNAL",copy:"Match the reference frequency while the source-video frames move through the sequence.",label:"PIXELATION // LAYER 1 // CYBERSPACE"},
      files:{kicker:"PIXELATION // REFERENCE ARCHIVE",title:"RESTORE THE PIXEL FRAMES",copy:"Identify each source-video frame from its image and clue, verify its answer, then file it into the matching visual category.",label:"PIXELATION // LAYER 2 // REFERENCE RECOVERY"},
      final:{kicker:"PIXELATION // FINAL SYNCHRONIZATION",title:"STABILIZE THE PIXEL SIGNAL",copy:"The final reference sequence is desynchronized. Re-align the core before the session ends.",label:"PIXELATION // FINAL LAYER // CORE SYNC"},
      recall:{kicker:"PIXELATION // FRAME MEMORY",title:"REPEAT THE REFERENCE SEQUENCE",copy:"Watch the source-video frames, memorize their order, and repeat the sequence.",label:"PIXELATION // RECALL ARRAY"},
      waiting:{kicker:"PIXELATION // FRAME BUFFER",title:"REFERENCE FRAMES BUFFERING",copy:"The next source-video frame is loading. Keep the signal synchronized.",label:"PIXELATION // BUFFERING"}
    };
    const copy=stageCopy[currentStage]||stageCopy.channels;
    setTextIfChanged(byId("seedProgramTitle"),"SEED.EXE CORRUPTION");
    setTextIfChanged(byId("seedStageKicker"),copy.kicker);
    setTextIfChanged(byId("seedStageTitle"),copy.title);
    setTextIfChanged(byId("seedStageCopy"),copy.copy);
    setTextIfChanged(byId("seedLayerLabel"),copy.label);
    setTextIfChanged(byId("seedLayerDescription"),"PIXELATION // SOURCE-VIDEO REFERENCES ACTIVE // CENSORED!! AUDIO");
  }


  function stopPixelationPresentation(){
    if(pixelationVisualizerFrame!==null)window.cancelAnimationFrame(pixelationVisualizerFrame);
    pixelationVisualizerFrame=null;pixelationVisualizerLastFrame=0;pixelationSceneIndex=-1;
    if(pixelationPhraseTimer!==null)window.clearInterval(pixelationPhraseTimer);
    pixelationPhraseTimer=null;clearPixelationBeatFlash();
    const stage=byId("seedPixelationStage");if(stage)stage.hidden=true;
  }
  function syncPixelationFlashMode(){
    const systemReduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;
    const reduced=pixelationReducedFlash||systemReduced;
    overlay?.classList.toggle("seed-reduced-flash",reduced);
    if(reduced)clearPixelationBeatFlash();
    const toggle=byId("seedFlashModeToggle");
    if(toggle){toggle.setAttribute("aria-pressed",String(reduced));toggle.textContent=reduced?"REDUCE FLASHES: ON":"REDUCE FLASHES: OFF";}
    return reduced;
  }
  function cyclePixelationPhrase(){
    if(!pixelationMode||!overlay||overlay.hidden||finished)return;
    const node=byId("seedPixelationPhrase");if(!node)return;
    if(pixelationPhraseIndex>=PIXELATION_SUBTEXTS.length)pixelationPhraseIndex=0;
    node.textContent=PIXELATION_SUBTEXTS[pixelationPhraseIndex++];
  }
  function preparePixelationAudioAnalyser(){
    if(!audio)return false;
    try{
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;
      if(!AudioContextClass)return false;
      if(!pixelationAudioContext)pixelationAudioContext=new AudioContextClass();
      if(!pixelationAudioAnalyser){
        pixelationAudioAnalyser=pixelationAudioContext.createAnalyser();
        pixelationAudioAnalyser.fftSize=1024;pixelationAudioAnalyser.smoothingTimeConstant=.58;
        pixelationAudioSourceNode=pixelationAudioContext.createMediaElementSource(audio);
        pixelationAudioSourceNode.connect(pixelationAudioAnalyser);pixelationAudioAnalyser.connect(pixelationAudioContext.destination);
        pixelationVisualizerData=new Uint8Array(pixelationAudioAnalyser.frequencyBinCount);
      }
      if(pixelationAudioContext.state==="suspended")pixelationAudioContext.resume().catch(()=>{});
      return true;
    }catch(error){
      pixelationAudioAnalyser=null;pixelationVisualizerData=null;clearPixelationBeatFlash();
      try{if(pixelationAudioSourceNode&&pixelationAudioContext)pixelationAudioSourceNode.connect(pixelationAudioContext.destination);}catch(fallbackError){}
      return false;
    }
  }
  function loadPixelationReferenceImages(){
    if(pixelationReferenceImageCache.length)return;
    pixelationReferenceImageCache=PIXELATION_REFERENCE_IMAGES.map(src=>{
      const image=new Image();image.decoding="async";image.loading="eager";image.src=src;return image;
    });
  }
  function getPixelationAudioEnergy(songTime){
    if(pixelationAudioAnalyser&&pixelationVisualizerData){
      pixelationAudioAnalyser.getByteFrequencyData(pixelationVisualizerData);
      let total=0;const end=Math.min(24,pixelationVisualizerData.length);
      for(let i=2;i<end;i++)total+=pixelationVisualizerData[i];
      return Math.max(.05,Math.min(1,total/Math.max(1,end-2)/255));
    }
    return .22+.28*Math.abs(Math.sin(songTime*1.35))+.17*Math.abs(Math.sin(songTime*2.1));
  }
  function clearPixelationBeatFlash(){
    if(pixelationBeatFlashTimer!==null)window.clearTimeout(pixelationBeatFlashTimer);
    pixelationBeatFlashTimer=null;pixelationBeatFlashActive=false;
    const stage=byId("seedPixelationStage"),flash=byId("seedPixelationBeatFlash");
    stage?.classList.remove("is-beat");
    flash?.classList.remove("is-active");
    flash?.style.removeProperty("--seed-beat-opacity");
  }
  function detectPixelationBeat(now=performance.now()){
    if(!pixelationAudioAnalyser||!pixelationVisualizerData||!audio||audio.paused||audio.ended){
      pixelationBassEnergy=0;pixelationPreviousBass=0;return 0;
    }
    pixelationAudioAnalyser.getByteFrequencyData(pixelationVisualizerData);
    const end=Math.min(10,pixelationVisualizerData.length);
    let bass=0,weightTotal=0;
    for(let i=1;i<end;i++){
      const weight=1/(.65+i*.14);
      bass+=(pixelationVisualizerData[i]/255)*weight;weightTotal+=weight;
    }
    bass=weightTotal?bass/weightTotal:0;
    const previous=pixelationPreviousBass;
    pixelationPreviousBass=bass;pixelationBassEnergy=bass;
    const threshold=Math.max(.115,pixelationBeatBaseline*1.34+.022);
    const attackThreshold=Math.max(.022,pixelationBeatBaseline*.2);
    const attack=bass-previous;
    pixelationBeatBaseline=bass>pixelationBeatBaseline
      ?pixelationBeatBaseline*.985+bass*.015
      :pixelationBeatBaseline*.92+bass*.08;
    const onset=bass>threshold&&attack>attackThreshold;
    if(onset){
      const songTime=Number(audio.currentTime)||0;
      const reduced=pixelationReducedFlash||window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches||false;
      if(!reduced&&now-pixelationBeatLastAt>=PIXELATION_BEAT_MIN_GAP_MS){
        pixelationBeatLastAt=now;pixelationBeatCount++;
        const opacity=Math.min(.42,Math.max(.28,.28+(bass-threshold)*.48));
        const stage=byId("seedPixelationStage"),flash=byId("seedPixelationBeatFlash");
        if(stage&&flash){
          if(pixelationBeatFlashTimer!==null)window.clearTimeout(pixelationBeatFlashTimer);
          stage.classList.remove("is-beat");flash.classList.remove("is-active");void stage.offsetWidth;
          flash.style.setProperty("--seed-beat-opacity",opacity.toFixed(3));
          stage.classList.add("is-beat");flash.classList.add("is-active");pixelationBeatFlashActive=true;
          pixelationBeatFlashTimer=window.setTimeout(()=>{
            stage.classList.remove("is-beat");flash.classList.remove("is-active");
            flash.style.removeProperty("--seed-beat-opacity");
            pixelationBeatFlashTimer=null;pixelationBeatFlashActive=false;
          },PIXELATION_BEAT_FLASH_MS);
        }
      }
    }
    return pixelationBeatFlashActive?.85:0;
  }
  function drawPixelationHexagon(ctx,cx,cy,r,color,lineWidth=1.5,rotation=0){
    ctx.beginPath();
    for(let i=0;i<6;i++){const angle=rotation+i*Math.PI/3,x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();
  }
  function drawPixelationWireCube(ctx,cx,cy,size,angle,color){
    const points=[];
    for(let i=0;i<8;i++){
      const x=(i&1)?1:-1,y=(i&2)?1:-1,z=(i&4)?1:-1;
      const cy1=Math.cos(angle),sy1=Math.sin(angle),cx1=Math.cos(angle*.72),sx1=Math.sin(angle*.72);
      const rx=x*cy1-z*sy1,rz=x*sy1+z*cy1,ry=y*cx1-rz*sx1,rz2=y*sx1+rz*cx1;
      const perspective=2.7/(3.9+rz2);points.push([cx+rx*size*perspective,cy+ry*size*perspective]);
    }
    const edges=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
    ctx.strokeStyle=color;ctx.lineWidth=1.45;ctx.beginPath();
    edges.forEach(([a,b])=>{ctx.moveTo(points[a][0],points[a][1]);ctx.lineTo(points[b][0],points[b][1]);});ctx.stroke();
  }
  function drawPixelationRgbWireCube(ctx,cx,cy,size,angle){
    ctx.save();ctx.globalAlpha=.52;
    drawPixelationWireCube(ctx,cx-1,cy,size,angle,"#ff405b");
    drawPixelationWireCube(ctx,cx+1,cy,size,angle,"#40ff86");
    drawPixelationWireCube(ctx,cx,cy-1,size,angle,"#438cff");
    ctx.globalAlpha=.92;drawPixelationWireCube(ctx,cx,cy,size,angle,"#eaf7ff");ctx.restore();
  }
  function drawPixelationRgbHexagon(ctx,cx,cy,r,lineWidth,rotation){
    ctx.save();ctx.globalAlpha=.55;
    drawPixelationHexagon(ctx,cx-1,cy,r,"#ff405b",lineWidth,rotation);
    drawPixelationHexagon(ctx,cx+1,cy,r,"#40ff86",lineWidth,rotation);
    drawPixelationHexagon(ctx,cx,cy-1,r,"#438cff",lineWidth,rotation);
    ctx.globalAlpha=.92;drawPixelationHexagon(ctx,cx,cy,r,"#eaf7ff",Math.max(1,lineWidth*.65),rotation);ctx.restore();
  }
  function drawPixelationRgbFrame(ctx,x,y,w,h){
    ctx.save();ctx.globalAlpha=.55;
    ctx.strokeStyle="#ff405b";ctx.lineWidth=1.3;ctx.strokeRect(x-1,y,w,h);
    ctx.strokeStyle="#40ff86";ctx.strokeRect(x+1,y,w,h);
    ctx.strokeStyle="#438cff";ctx.strokeRect(x,y-1,w,h);
    ctx.globalAlpha=.92;ctx.strokeStyle="#dcecff";ctx.strokeRect(x,y,w,h);ctx.restore();
  }
  function pixelationSpectrumGradient(ctx,x,y,width,songTime,phase=0){
    const gradient=ctx.createLinearGradient(x,y,x+Math.max(1,width),y);
    for(let index=0;index<=6;index++){
      const hue=(index*60+songTime*34+phase+360)%360;
      gradient.addColorStop(index/6,"hsl("+hue+" 100% 66%)");
    }
    return gradient;
  }
  function drawPixelationSpectrumText(ctx,text,x,y,font,songTime,phase=0,maxWidth){
    ctx.save();ctx.font=font;
    const textWidth=ctx.measureText(text).width;
    const startX=ctx.textAlign==="center"?x-textWidth/2:ctx.textAlign==="right"?x-textWidth:x;
    ctx.fillStyle=pixelationSpectrumGradient(ctx,startX,y-Math.max(4,parseFloat(font)||8),textWidth,songTime,phase);
    ctx.shadowColor="hsla("+((songTime*34+phase)%360)+" 100% 64% / .55)";
    ctx.shadowBlur=7;
    if(Number.isFinite(maxWidth))ctx.fillText(text,x,y,maxWidth);else ctx.fillText(text,x,y);
    ctx.restore();
  }
  function drawPixelationScene(canvas,songTime,energy){
    if(!canvas||canvas.offsetWidth===0)return;
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,window.innerWidth<=620?1:1.25);
    const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const ctx=pixelationSceneCanvasContext||(pixelationSceneCanvasContext=canvas.getContext("2d",{alpha:false,desynchronized:true})||canvas.getContext("2d"));
    if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.filter="none";
    const w=rect.width,h=rect.height,t=songTime%64.5,segment=t<8.5?0:t<16.5?1:t<24?2:t<32?3:t<50?4:t<58?5:6;
    const palettes=[["#071b87","#1719c7","#35e8ff"],["#041c19","#063c2c","#73ff8e"],["#071c42","#0b4e62","#e7ff8c"],["#050719","#10133b","#f8fbff"],["#100526","#300c50","#ff4ed6"],["#09051f","#21104c","#7cffef"],["#04124d","#061da1","#77dcff"]];
    if(segment!==pixelationSceneIndex){
      pixelationSceneIndex=segment;
      const names=["CYBERSPACE // BOOT SEQUENCE","E.G.O. // DATA COPY","CORE READOUT // 1,073,741,824","WIRE FRAME // SPATIAL SYNC","MAGENTA HUD // LIVE SPECTRUM","PIXEL DEBRIS // SIGNAL BREAK","BLUEPRINT // RESTORE"];
      setTextIfChanged(byId("seedPixelationSceneName"),names[segment]);
      setTextIfChanged(byId("seedPixelationAudioState"),pixelationAudioAnalyser?"CENSORED!! AUDIO // LIVE FFT":"CENSORED!! AUDIO // CLOCK SYNC");
    }
    const palette=palettes[segment],background=ctx.createLinearGradient(0,0,w,h);
    background.addColorStop(0,palette[0]);background.addColorStop(.58,palette[1]);background.addColorStop(1,"#02030d");
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
    const referenceIndex=[0,1,1,2,3,3,2][segment];
    const reference=pixelationReferenceImageCache[referenceIndex];
    if(reference?.complete&&reference.naturalWidth){
      // Keep source artwork contained and dimmed; never stretch the screenshot
      // edge-to-edge, which can create a stray oversized colour panel.
      const maxReferenceWidth=w*.66,maxReferenceHeight=h*.68;
      const fit=Math.min(maxReferenceWidth/reference.naturalWidth,maxReferenceHeight/reference.naturalHeight);
      const referenceWidth=reference.naturalWidth*fit,referenceHeight=reference.naturalHeight*fit;
      const referenceX=(w-referenceWidth)/2,referenceY=(h-referenceHeight)/2;
      ctx.save();ctx.beginPath();ctx.rect(6,6,w-12,h-12);ctx.clip();
      ctx.globalAlpha=.22;ctx.drawImage(reference,referenceX,referenceY,referenceWidth,referenceHeight);
      ctx.restore();ctx.globalAlpha=1;
    }
    const aura=.10+energy*.12,glow=ctx.createRadialGradient(w*.5,h*.48,2,w*.5,h*.48,Math.max(w,h)*.68);
    glow.addColorStop(0,"rgba(95,225,255,"+aura+")");glow.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="rgba(170,210,255,.10)";ctx.lineWidth=1;ctx.beginPath();
    for(let y=4;y<h;y+=6){ctx.moveTo(0,y);ctx.lineTo(w,y);}
    const gridOffset=(songTime*9)%34;for(let x=-34+gridOffset;x<w;x+=34){ctx.moveTo(x,0);ctx.lineTo(x,h);}ctx.stroke();
    for(let i=0;i<24;i++){const x=(Math.sin(i*31.7+songTime*.13)*.5+.5)*w,y=(Math.sin(i*17.3+songTime*.19)*.5+.5)*h;ctx.fillStyle="rgba(210,242,255,"+(.10+energy*.16)+")";ctx.fillRect(x,y,1.3,1.3);}
    // A slow, saturated spectrum wash recreates the video’s shifting RGB aura
    // without strobing or hiding the reference frame.
    const spectrumWash=ctx.createLinearGradient((Math.sin(songTime*.12)*-.25)*w,0,w*(1+Math.cos(songTime*.12)*.25),h);
    for(let stop=0;stop<=6;stop++)spectrumWash.addColorStop(stop/6,"hsla("+((stop*60+songTime*30)%360)+" 100% 55% / .30)");
    ctx.save();ctx.globalCompositeOperation="screen";ctx.globalAlpha=.23;ctx.fillStyle=spectrumWash;ctx.fillRect(0,0,w,h);ctx.restore();
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    drawPixelationRgbFrame(ctx,8,8,w-16,h-16);
    if(segment===0){
      drawPixelationSpectrumText(ctx,"PIXELATION",16,25,"10px 'Press Start 2P',monospace",songTime,0);
      drawPixelationSpectrumText(ctx,"COPY THE USER'S EGO IN ITS ORIGINAL STATE",16,43,"7px 'Roboto Mono',monospace",songTime,105);
      const cardW=Math.min(245,w*.43),cardH=36;
      [[16,57,"HAVE A PLEASANT EXPERIENCE IN CYBERSPACE"],[w-cardW-16,57,"E.G.O. CORE // SIGNAL READY"]].forEach((item,i)=>{
        const x=item[0],y=item[1],label=item[2];ctx.fillStyle=i?"rgba(13,24,94,.86)":"rgba(5,18,72,.86)";ctx.fillRect(x,y,cardW,cardH);
        ctx.strokeStyle=pixelationSpectrumGradient(ctx,x,y,cardW,songTime,i*75);ctx.strokeRect(x,y,cardW,cardH);drawPixelationSpectrumText(ctx,label,x+9,y+21,"7px 'Roboto Mono',monospace",songTime,i*75,cardW-18);
      });
      drawPixelationSpectrumText(ctx,"PROCESS 01 // CYBERSPACE",16,h-13,"7px 'Roboto Mono',monospace",songTime,220);
    }else if(segment===1){
      ctx.font="8px 'Roboto Mono',monospace";
      for(let col=0;col<18;col++){const x=14+col*(w-28)/18,offset=(songTime*19+col*11)%56;for(let row=0;row<6;row++){
        const y=12+((row*17+offset)%(h-18)),n=(col*17+row*29+Math.floor(songTime*2))%5;drawPixelationSpectrumText(ctx,["EGO","COPY","SYNC","0101","CORE"][n],x,y,"8px 'Roboto Mono',monospace",songTime,n*57+col*9);
      }}
      drawPixelationSpectrumText(ctx,"E.G.O.",w*.37,h*.52,"10px 'Press Start 2P',monospace",songTime,45);
      drawPixelationSpectrumText(ctx,"ORIGINAL STATE // DATA COPIED",w*.37,h*.66,"7px 'Roboto Mono',monospace",songTime,165);
    }else if(segment===2){
      ctx.save();ctx.translate(w*.5,h*.5);ctx.rotate(-.16);ctx.strokeStyle="#efff98";ctx.lineWidth=2;ctx.strokeRect(-w*.29,-h*.32,w*.58,h*.64);
      ctx.fillStyle="rgba(232,255,128,.10)";ctx.fillRect(-w*.29,-h*.32,w*.58,h*.64);ctx.textAlign="center";drawPixelationSpectrumText(ctx,"1,073,741,824",0,7,"bold 22px 'Roboto Mono',monospace",songTime,90);
      drawPixelationSpectrumText(ctx,"CORE VALUE // CENSORED!!",0,25,"7px 'Roboto Mono',monospace",songTime,210);ctx.restore();drawPixelationRgbWireCube(ctx,w*.78,h*.48,36,songTime*.55);
    }else if(segment===3||segment===6){
      const c=segment===3?"#f4fbff":"#6aeaff";ctx.save();ctx.strokeStyle=c;ctx.lineWidth=1.5;for(let i=0;i<4;i++){const pad=i*13+4;ctx.strokeRect(pad,pad,w-pad*2,h-pad*2);}ctx.restore();
      drawPixelationRgbWireCube(ctx,w*.5,h*.5,Math.min(w,h)*.43,songTime*.72);drawPixelationRgbWireCube(ctx,w*.5,h*.5,Math.min(w,h)*.29,-songTime*.48);
      ctx.strokeStyle=c;ctx.lineWidth=1.1;ctx.beginPath();for(let i=0;i<9;i++){const x=i*w/8;ctx.moveTo(w*.5,h*.5);ctx.lineTo(x,i%2===0?0:h);}ctx.stroke();
    }else if(segment===4){
      drawPixelationRgbHexagon(ctx,w*.19,h*.48,Math.min(h*.39,48),2,songTime*.25);
      drawPixelationRgbHexagon(ctx,w*.19,h*.48,Math.min(h*.31,38),1,-songTime*.18);
      drawPixelationRgbHexagon(ctx,w*.70,h*.48,Math.min(h*.49,62),2,-songTime*.12);
      drawPixelationRgbHexagon(ctx,w*.70,h*.48,Math.min(h*.38,46),1,songTime*.2);
      drawPixelationSpectrumText(ctx,"E.G.O.",w*.57,h*.24,"10px 'Press Start 2P',monospace",songTime,280);drawPixelationSpectrumText(ctx,"PLAYER 02 // ACTIVE",w*.57,h*.36,"7px 'Roboto Mono',monospace",songTime,340);
      ctx.strokeStyle="#78fff1";ctx.lineWidth=2;ctx.beginPath();for(let x=0;x<w*.72;x+=3){const yy=h*.79+Math.sin(x*.075+songTime*4)*energy*9+Math.sin(x*.021-songTime*1.8)*5;if(x===0)ctx.moveTo(w*.14+x,yy);else ctx.lineTo(w*.14+x,yy);}ctx.stroke();
      drawPixelationRgbWireCube(ctx,w*.7,h*.49,Math.min(h*.25,30),songTime);
    }else{
      const block=8+Math.floor(energy*5);for(let y=12;y<h-12;y+=block){for(let x=12;x<w-12;x+=block){const n=Math.sin(x*.09+y*.13+songTime*2.2);if(n>.68){ctx.fillStyle=n>.83?"rgba(255,66,205,.66)":"rgba(61,240,255,.48)";ctx.fillRect(x,y,block-2,block-2);}}}
      drawPixelationSpectrumText(ctx,"SIGNAL /",16,24,"10px 'Press Start 2P',monospace",songTime,120);drawPixelationSpectrumText(ctx,"DATA REMAINS // DO NOT DISCONNECT",16,43,"8px 'Roboto Mono',monospace",songTime,245);
      drawPixelationRgbWireCube(ctx,w*.75,h*.52,34,songTime*1.2);
    }
    ctx.globalAlpha=1;ctx.restore();
  }
  function drawPixelationVisualizer(){
    const canvas=byId("seedPixelationVisualizer"),scene=byId("seedPixelationScene");
    if(!pixelationMode||document.hidden||overlay?.hidden||!canvas||canvas.offsetWidth===0){pixelationVisualizerFrame=null;return;}
    const now=performance.now();if(pixelationVisualizerLastFrame&&now-pixelationVisualizerLastFrame<1000/30){pixelationVisualizerFrame=window.requestAnimationFrame(drawPixelationVisualizer);return;}pixelationVisualizerLastFrame=now;
    const songTime=audio&&!audio.paused?audio.currentTime:performance.now()/1000;
    const energyBase=getPixelationAudioEnergy(songTime),beat=detectPixelationBeat(now);
    const energy=Math.max(.08,Math.min(1,energyBase*.9+beat*.1));
    overlay?.style.setProperty("--seed-pixel-energy",energy.toFixed(3));drawPixelationScene(scene,songTime,energy);
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,window.innerWidth<=620?1:1.25),width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const ctx=pixelationVisualizerCanvasContext||(pixelationVisualizerCanvasContext=canvas.getContext("2d",{alpha:false,desynchronized:true})||canvas.getContext("2d"));if(!ctx){pixelationVisualizerFrame=null;return;}ctx.setTransform(dpr,0,0,dpr,0,0);
    const w=rect.width,h=rect.height;
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.shadowBlur=0;
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#020611";ctx.fillRect(0,0,w,h);
    const bars=window.innerWidth<=620?24:42,gap=2,barWidth=Math.max(1,(w-gap*(bars-1))/bars),data=pixelationVisualizerData;
    if(pixelationAudioAnalyser&&data)pixelationAudioAnalyser.getByteFrequencyData(data);
    const channelColors=["#ff244d","#24ff75","#347dff"],channelGains=[1,1,1],bandCount=Math.ceil(bars/3);
    for(let i=0;i<bars;i++){
      const channel=i%3,band=Math.floor(i/3),ratio=band/Math.max(1,bandCount-1);
      const baseIndex=Math.floor(3+ratio*42),index=Math.min((data?.length||1)-1,baseIndex);
      const raw=data?data[index]/255:(.12+.38*Math.abs(Math.sin(songTime*(1.3+band*.025)+band*.61+channel*.9)));
      const channelPulse=channel===0?Math.sin(songTime*2.1):channel===1?Math.sin(songTime*2.1+2.094):Math.sin(songTime*2.1+4.188);
      const sample=Math.min(1,Math.max(.045,raw*.78+.10+Math.max(0,channelPulse)*.1+beat*.08)*channelGains[channel]);
      const barHeight=Math.max(2,sample*h*.84),x=i*(barWidth+gap),y=(h-barHeight)/2,color=channelColors[channel];
      ctx.globalAlpha=.38;ctx.shadowColor=color;ctx.shadowBlur=8;ctx.fillStyle=color;ctx.fillRect(x-1,y+1,barWidth+2,barHeight);
      ctx.globalAlpha=1;ctx.shadowBlur=0;
      const barGradient=ctx.createLinearGradient(0,y,0,y+barHeight);
      barGradient.addColorStop(0,channel===0?"#ff8190":channel===1?"#91ffb5":"#91baff");
      barGradient.addColorStop(.16,color);barGradient.addColorStop(.88,color);
      barGradient.addColorStop(1,channel===0?"#a70d2e":channel===1?"#078d43":"#1748a8");
      ctx.fillStyle=barGradient;ctx.fillRect(x,y,barWidth,barHeight);
      ctx.fillStyle="rgba(255,255,255,.72)";ctx.fillRect(x,y,barWidth,1.5);
      ctx.fillStyle="rgba(0,0,0,.55)";ctx.fillRect(x,y+barHeight-2,barWidth,2);
      ctx.fillStyle=color;ctx.fillRect(x,h-3,barWidth,2);
    }
    ctx.globalAlpha=.82;ctx.fillStyle="#ff3e58";ctx.fillRect(0,h-1,w/3,1);
    ctx.fillStyle="#45f27b";ctx.fillRect(w/3,h-1,w/3,1);
    ctx.fillStyle="#438cff";ctx.fillRect(w*2/3,h-1,w/3,1);
    ctx.globalAlpha=1;ctx.shadowBlur=0;
    if(!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)pixelationVisualizerFrame=window.requestAnimationFrame(drawPixelationVisualizer);else pixelationVisualizerFrame=null;
  }
  function startPixelationPresentation(){
    stopPixelationPresentation();loadPixelationReferenceImages();
    const stage=byId("seedPixelationStage");if(!stage)return;
    const game=byId("seedGame");
    if(game&&stage.parentElement!==game){game.insertBefore(stage,game.firstChild);stage.classList.remove("is-floating");}
    stage.hidden=!pixelationMode;
    if(!pixelationMode)return;
    loadPixelationReferenceImages();pixelationPhraseIndex=Math.floor(Math.random()*PIXELATION_SUBTEXTS.length);
    cyclePixelationPhrase();
    pixelationPhraseTimer=window.setInterval(cyclePixelationPhrase,3200);
    syncPixelationFlashMode();preparePixelationAudioAnalyser();pixelationSceneIndex=-1;pixelationVisualizerLastFrame=0;
    pixelationVisualizerFrame=window.requestAnimationFrame(drawPixelationVisualizer);
  }

  function spawnAmbientMessage(){
    if(document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedAmbientTextLayer");if(!host)return;
    const messages=pixelationMode?PIXELATION_AMBIENT_MESSAGES:AMBIENT_MESSAGES;
    let index=Math.floor(Math.random()*messages.length);
    if(index===lastAmbientMessageIndex)index=(index+1+Math.floor(Math.random()*(messages.length-1)))%messages.length;
    lastAmbientMessageIndex=index;
    const message=messages[index],node=document.createElement("span");
    node.className="seed-ambient-message";
    if(pixelationMode){
      node.classList.add("seed-pixelation-ambient-line");
      node.style.left="3%";node.style.right="auto";node.style.top="auto";node.style.bottom="8%";
    }else{
      node.style.left=Math.random()<.5?"3%":"auto";
      node.style.right=node.style.left==="auto"?"3%":"auto";
      node.style.top=(8+Math.random()*78).toFixed(1)+"%";
    }
    host.replaceChildren(node);ambientMessageNode=node;
    let character=0;
    ambientTypingTimer=window.setInterval(()=>{
      if(!node.isConnected){stopAmbientMessages();return;}
      character++;node.textContent=message.slice(0,character);
      if(character>=message.length){
        window.clearInterval(ambientTypingTimer);ambientTypingTimer=null;
        ambientMessageTimeout=window.setTimeout(()=>{
          node.remove();ambientMessageNode=null;
          ambientMessageTimeout=window.setTimeout(spawnAmbientMessage,AMBIENT_MESSAGE_GAP_MIN_MS+Math.random()*AMBIENT_MESSAGE_GAP_VARIANCE_MS);
        },AMBIENT_MESSAGE_HOLD_MIN_MS+Math.random()*AMBIENT_MESSAGE_HOLD_VARIANCE_MS);
      }
    },105+Math.random()*55);
  }
  function startAmbientMessages(){stopAmbientMessages();ambientMessageTimeout=window.setTimeout(spawnAmbientMessage,AMBIENT_MESSAGE_INITIAL_DELAY_MS);}

  function logAdmin(message){try{if(typeof recordLoopedLog==="function")recordLoopedLog(message,"ADMIN");}catch(error){}}
  function pauseSeedBackgroundAudio(){
    seedResumePrimaryBackgroundAudio=false;
    seedResumeLoopedAudioContext=false;
    if(typeof window.pauseDesktopThemeForInterruption==="function"){
      window.pauseDesktopThemeForInterruption();
      return;
    }
    const background=document.getElementById("backgroundAudio");
    if(background)background.pause();
    if(typeof loopedThemeAudioContext!=="undefined"&&loopedThemeAudioContext&&loopedThemeAudioContext.state==="running"){
      loopedThemeAudioContext.suspend().catch(()=>{});
    }
  }

  function resumeSeedBackgroundAudio(){
    if(balanceAudioTakeoverActive||spreadAudioLockActive)return false;
    if(typeof window.resumeDesktopThemeAfterInterruption==="function"){
      return window.resumeDesktopThemeAfterInterruption();
    }
    const secondaryDesktop=!!document.getElementById("loopedDesktop")?.classList.contains("active");
    if(seedResumePrimaryBackgroundAudio){
      seedResumePrimaryBackgroundAudio=false;
      const background=document.getElementById("backgroundAudio");
      const payload=document.getElementById("payloadScreen");
      if(background&&!secondaryDesktop&&payload&&payload.style.display==="block"&&background.paused){
        const playback=background.play();
        if(playback&&typeof playback.catch==="function")playback.catch(()=>{});
      }
    }
    if(seedResumeLoopedAudioContext){
      seedResumeLoopedAudioContext=false;
      if(secondaryDesktop&&typeof loopedThemeAudioContext!=="undefined"&&loopedThemeAudioContext){
        if(loopedThemeAudioContext.state==="suspended")loopedThemeAudioContext.resume().catch(()=>{});
        const theme=document.getElementById("loopedThemeAudio");
        if(theme&&theme.paused&&typeof startLoopedTheme==="function")startLoopedTheme(true);
      }
    }
    return true;
  }

  function startSeedProgram(source="him",options={}){
    if(typeof spreadCorruptionStarted!=="undefined"&&spreadCorruptionStarted)return false;
    if(source!=="record"&&!hasHimAccess())return false;
    const requestedPixelationMode=false;
    if(requestedPixelationMode&&!hasHimAccess())return false;
    ensureOverlay();if(!overlay.hidden&&!byId("seedPreflight").hidden)return false;
    forcePixelationMode=requestedPixelationMode;
    pixelationSelectedMode="novice";pixelationActiveMode="novice";
    pixelationMode=requestedPixelationMode;
    overlay.classList.remove("seed-pixelation-mode");
    previousFocus=document.activeElement;
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("SEED.EXE // PRE-FLIGHT");
    if(typeof pauseSessionTimer==="function")pauseSessionTimer();
    if(typeof pausePuppetMazeBackgroundMusic==="function")pausePuppetMazeBackgroundMusic();
    pauseSeedBackgroundAudio();
    resetGameState();syncHimSkipControls();
    const preflight=byId("seedPreflight");
    preflight.querySelector(".seed-kicker").textContent=forcePixelationMode?"HIM OVERRIDE // PIXELATION PRE-FLIGHT CHECK":"EXECUTION PERMISSION // PRE-FLIGHT CHECK";
    byId("seedWarningHeading").textContent=forcePixelationMode?"PIXELATION MODE IS READY":"SEED.EXE IS READY";
    preflight.querySelector(".seed-copy").textContent=forcePixelationMode?
      "THE PIXELATION SOURCE FRAMES AND CENSORED!! AUDIO WILL LOAD AFTER YOU PROCEED.":
      "THE SEEDS HAVE SPREAD. PREVENT THEM FROM SPREADING FURTHER.";
    byId("seedPhotosensitivityTitle").textContent=forcePixelationMode?"PHOTOSENSITIVITY WARNING // PIXELATION":"VISUAL EFFECTS NOTICE";
    byId("seedPhotosensitivityCopy").textContent=forcePixelationMode?
      "PIXELATION NOTICE: brief RGB flashes are triggered by detected bass/beat peaks in CENSORED!! audio. They stay inside the Pixelation display and are rate-limited. REDUCE FLASHES disables them.":
      "SEED.EXE includes intermittent screen distortion and moving corruption effects.";
    const visualNotice=preflight.querySelector(".seed-photosensitivity-warning");
    if(visualNotice)visualNotice.hidden=!forcePixelationMode;
    syncPixelationFlashMode();
    byId("seedPixelationDifficultyCard").hidden=!forcePixelationMode;
    byId("seedPreflight").hidden=false;byId("seedGame").hidden=true;
    byId("seedPreflightProceed").disabled=forcePixelationMode;byId("seedPreflightProceed").textContent=forcePixelationMode?"LOADING BEATMAP...":"PROCEED";
    byId("seedPreflightCancel").disabled=false;overlay.hidden=false;
    byId("seedPreflightProceed").focus();
    if(forcePixelationMode){
      loadPixelationOsuChart().then(chart=>{
        if(byId("seedPreflight").hidden)return;
        byId("seedPreflightProceed").disabled=false;byId("seedPreflightProceed").textContent="START NOVICE MODE";
        byId("seedPixelationDifficultyTitle").textContent="NOVICE // SELECTED";
        byId("seedPixelationDifficultyDetails").textContent=chart.difficulty+" // "+chart.notes.length+" NOTES // FOUR LANES // FULL NOVICE BEATMAP.";
        byId("seedPhotosensitivityCopy").textContent="PIXELATION NOTICE: brief RGB flashes are beat-triggered and remain inside the Pixelation display. REDUCE FLASHES disables them. NOVICE BEATMAP READY // "+chart.notes.length+" NOTES.";
      }).catch(error=>{
        if(byId("seedPreflight").hidden)return;
        byId("seedPreflightProceed").disabled=true;
        byId("seedPhotosensitivityCopy").textContent="BEATMAP LOAD FAILED // "+String(error?.message||error)+" // RELOAD THE PAGE TO RETRY.";
      });
    }
    logAdmin(source==="record"?"MEETING_0318.OLD // SEED.EXE AUTO-LAUNCH REQUESTED":"HIM ADMIN // SEED.EXE PRE-FLIGHT REQUESTED");
    return true;
  }

  function resetGameState(){
    stopSeedIllusionChallenge();stopSeedSortPanelDrift();
    stopBalanceRestoredMusic();cancelSeedAudioFade();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;panelMoveIndex=0;clearDuplicateFrequencyPanel();stopSeedPngCorruption();resetSeedPanelPosition();
    if(audio){audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;}
    selectedSeedSoundtrack=null;setSeedChallengeMultiplier(1);
    pixelationMode=forcePixelationMode;
    if(overlay)overlay.classList.remove("seed-pixelation-mode");
    elapsedMs=0;startedAt=0;seedTracePendingBonusSeconds=0;seedTraceAppliedBonusSeconds=0;currentStage="channels";currentChannelIndex=0;currentMatchIndex=0;currentFinalIndex=0;currentRecallStage=0;clearRecallTimers();stopRecallDisruption();recallSeenSequences.clear();
    selectedFile=null;selectedFileInputAccepted=true;sortedFiles=new Set();finished=false;audioFailed=false;currentEffectLayer=0;
    pixelationResidualHits=0;pixelationRhythmMisses=0;pixelationRhythmNoteId=0;pixelationRhythmLastDirection=null;stopPixelationRhythm();pixelationRecallImageMap={};
    pixelationBeatBaseline=.035;pixelationPreviousBass=0;pixelationBassEnergy=0;pixelationBeatLastAt=0;pixelationBeatCount=0;clearPixelationBeatFlash();
    pixelationRhythmOnsetCount=0;pixelationRhythmChartIndex=0;pixelationRhythmStartedAt=0;pixelationRhythmOnlyRun=false;
    pixelationRhythmScore=0;pixelationRhythmCombo=0;pixelationRhythmBestCombo=0;
    pixelationRhythmHeldDirections.clear();pixelationRhythmActiveHolds.clear();
    nextInterferenceAt=INTERFERENCE_INTERVAL_MS;window.seedSortFailurePending=false;window.seedIllusionFailurePending=false;himSkippedStages=[];closeHimSkipPrompt(false);createSessionData();
  }

  function beginGame(){
    window.IllusionedSFX?.play("boot");
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("SEED.EXE // "+(forcePixelationMode?"PIXELATION RHYTHM":"FREQUENCY RECOVERY"));
    byId("seedPreflight").hidden=true;byId("seedGame").hidden=false;byId("seedRecallError").hidden=true;byId("seedResult").hidden=true;
    stopSeedIllusionChallenge();stopSeedSortPanelDrift();
    byId("seedProgramWindow").hidden=false;byId("seedIllusionChallenge").hidden=true;
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;
    document.body.classList.add("seed-performance-mode");
    selectSeedSoundtrack();
    syncPixelationFlashMode();
    if(pixelationMode){
      channels=[];finalTargets=[];files=[];sortedFiles=new Set();
      byId("seedRecallError").hidden=true;byId("seedResult").hidden=true;
      byId("seedHud").hidden=true;byId("seedStageKicker").hidden=true;
      byId("seedStageTitle").hidden=true;byId("seedStageCopy").hidden=true;
    }else{
      byId("seedHud").hidden=false;byId("seedStageKicker").hidden=false;
      byId("seedStageTitle").hidden=false;byId("seedStageCopy").hidden=false;
      byId("seedFrequencyPanel").hidden=false;
      createSessionData();renderFiles();renderActiveFrequency();updateLayer(0);
    }
    syncHimSkipControls();
    applyPixelationPresentation();
    const seedSoundtrackUrl=new URL(selectedSeedSoundtrack.src,document.baseURI).href;
    if(!audio){audio=new Audio();audio.preload="auto";audio.loop=true;audio.volume=.62;}
    audio.pause();
    if(audio.src!==seedSoundtrackUrl){audio.src=seedSoundtrackUrl;audio.load();}
    audio.currentTime=0;audio.playbackRate=1;audioFailed=false;
    try{audio.preservesPitch=true;}catch(error){}
    const playPromise=audio.play();
    if(pixelationMode)startPixelationPresentation();
    else stopPixelationPresentation();
    if(playPromise&&typeof playPromise.catch==="function")playPromise.catch(()=>{
      audioFailed=true;const description=byId("seedLayerDescription");
      if(description&&!finished)description.textContent="AUDIO UNAVAILABLE // GAMEPLAY CONTINUES WITHOUT SOUND.";
    });
    startedAt=performance.now();elapsedMs=0;nextInterferenceAt=INTERFERENCE_INTERVAL_MS;
    window.IllusionedSFX?.resetCountdown("seed-game-clock");
    stopTicker();ticker=window.setInterval(tick,500);
    if(pixelationMode){
      stopSeedBackgroundSpread();stopSeedPngCorruption();stopAmbientMessages();
      beginPixelationRhythmOnlyRun();
    }else{
      startSeedSortPanelDrift();startSeedBackgroundSpread();startSeedPngCorruption();startAmbientMessages();tick();
    }
    logAdmin("SEED.EXE // EXECUTION AUTHORIZED // "+(pixelationMode?"PIXELATION RHYTHM ONLY":"FREQUENCY MATCHING STARTED")+" // "+selectedSeedSoundtrack.label);
  }

  function renderActiveFrequency(){
    syncHimSkipControls();
    const panel=byId("seedFrequencyPanel");
    if(currentStage==="channels"){
      const channel=channels[currentChannelIndex];
      if(!channel){allChannelsMatched();return;}
      byId("seedStageKicker").textContent=pixelationMode?"CYBERSPACE // E.G.O. CORE // PLAYER 1 READY":"FREQUENCY MATCHING // SITE BALANCE RECOVERY";
      byId("seedStageTitle").textContent=pixelationMode?"ALIGN THE CYBERSPACE SIGNAL":"ALIGN THE SIGNAL";
      byId("seedStageCopy").textContent=pixelationMode?"PLAYER 1! READY! MATCH THE CORE FREQUENCY. THE SYSTEM CLAIMS IT IS TOTALLY HARMLESS.":"ONE SIGNAL. "+channels.length+" REFERENCES. NOTHING HOLDS ITS SHAPE FOR LONG.";
      byId("seedActiveFrequencyTitle").textContent="FREQUENCY "+String(channel.id).padStart(2,"0");
      byId("seedActiveFrequencyCount").textContent=(currentChannelIndex+1)+" / "+channels.length;
      byId("seedFrequencyHelp").textContent=channel.targets.length+(channel.targets.length===1?" MATCH REQUIRED.":" MATCHES REQUIRED.");
      byId("seedMatchCount").textContent="MATCH "+(currentMatchIndex+1)+" / "+channel.targets.length;
      byId("seedMatchProgress").style.width=(currentMatchIndex/channel.targets.length*100)+"%";
      byId("seedFrequencyRange").value="60";byId("seedFrequencyRange").disabled=false;
      byId("seedFrequencyReadout").textContent="60 HZ";byId("seedFrequencyCheck").disabled=false;
      byId("seedFrequencyCheck").textContent="SCAN SIGNAL";byId("seedFrequencyStatus").textContent="SIGNAL READY.";
      panel.hidden=false;byId("seedFileSort").hidden=true;updateFrequencyWave();return;
    }
    if(currentStage==="final"){
      byId("seedStageKicker").textContent=pixelationMode?"CYBERSPACE // E.G.O. CORE // FINAL SYNC":"FINAL LAYER // BALANCE SYNCHRONIZATION";
      byId("seedStageTitle").textContent=pixelationMode?"STABILIZE THE E.G.O. CORE":"STABILIZE THE SIGNAL";
      byId("seedStageCopy").textContent=pixelationMode?"PLAYER 1 + PLAYER 2 // "+finalTargets.length+" CORE SIGNALS REMAIN.":"FINAL LAYER // "+finalTargets.length+" REFERENCES REMAIN.";
      byId("seedActiveFrequencyTitle").textContent="FINAL FREQUENCY "+String(currentFinalIndex+1).padStart(2,"0");
      byId("seedActiveFrequencyCount").textContent=(currentFinalIndex+1)+" / "+finalTargets.length;
      byId("seedFrequencyHelp").textContent="FINAL SYNCHRONIZATION // ONE MATCH REQUIRED.";
      byId("seedMatchCount").textContent="FINAL MATCH "+(currentFinalIndex+1)+" / "+finalTargets.length;
      byId("seedMatchProgress").style.width=(currentFinalIndex/finalTargets.length*100)+"%";
      byId("seedFrequencyRange").value="60";byId("seedFrequencyRange").disabled=false;
      byId("seedFrequencyReadout").textContent="60 HZ";byId("seedFrequencyCheck").disabled=false;
      byId("seedFrequencyCheck").textContent="SYNCHRONIZE";byId("seedFrequencyStatus").textContent="FINAL CHANNEL READY.";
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
      stopSeedPanelMotion(echoWindow);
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
    stopSeedPanelMotion(echoWindow);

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
    startSeedPanelMotion(echoWindow,{secondary:true});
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
    help.textContent="ECHO CHANNEL // INDEPENDENT STATE.";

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
    status.textContent="ECHO CHANNEL READY.";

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
    byId("seedStageCopy").textContent="ORIGINAL INSTANCE // LOCKED. ECHO INSTANCE // ACTIVE.";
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
      window.IllusionedSFX?.play("ting");
      if(status)status.textContent="ECHO MATCH ACCEPTED // DUPLICATE PANEL REMOVED.";
      logAdmin("SEED.EXE // DUPLICATE FREQUENCY PANEL SOLVED");
      clearDuplicateFrequencyPanel();
      advanceMatchedFrequency();
      return;
    }
    window.IllusionedSFX?.play("enk");
    if(status)status.textContent=difference>0?"SIGNAL TOO HIGH // DECREASE OUTPUT.":"SIGNAL TOO LOW // INCREASE OUTPUT.";
  }

  function requireEchoSolve(solveKey){
    if(echoSolvePending)return true;
    const guaranteed=solveKey==="channel:0:0"||solveKey==="channel:1:0"||solveKey==="channel:3:0";
    if(!guaranteed&&Math.random()>=.10)return false;
    echoSolvePending=true;
    if(!spawnDuplicateFrequencyPanel()){
      echoSolvePending=false;
      return false;
    }
    window.IllusionedSFX?.play("frequencyEcho");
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
      window.IllusionedSFX?.play("ting");
      advanceMatchedFrequency();
      return;
    }
    window.IllusionedSFX?.play("enk");
    byId("seedFrequencyStatus").textContent=difference>0?"SIGNAL TOO HIGH // DECREASE OUTPUT.":"SIGNAL TOO LOW // INCREASE OUTPUT.";
  }
  function allChannelsMatched(){
    // Read the live clock at the transition, not only the last 500ms ticker snapshot.
    if(startedAt)elapsedMs=Math.max(elapsedMs,Math.min(GAME_DURATION_MS,performance.now()-startedAt));
    if(pixelationMode){beginSeedIllusionChallenge();return;}
    if(GAME_DURATION_MS-elapsedMs>EARLY_ILLUSION_MIN_REMAINING_MS){beginSeedIllusionChallenge();return;}
    if(elapsedMs<LAYER_TWO_AT_MS){
      currentStage="waiting";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;
      byId("seedStageKicker").textContent=pixelationMode?"CYBERSPACE BUFFER // PLAYER 2 JOINING":"FREQUENCIES 01–"+String(channels.length).padStart(2,"0")+" // ACCEPTED";
      byId("seedStageTitle").textContent=pixelationMode?"PLAYER 2 HAS JOINED!":"SIGNALS HELD";
      byId("seedStageCopy").textContent=pixelationMode?"PLAYER 1 + PLAYER 2 // 777 HP // E.G.O. CORE LOADING.":"FREQUENCIES HELD // ARCHIVE SEALED.";
      byId("seedLayerDescription").textContent=pixelationMode?"CYBERSPACE // PLAYER 2 ONLINE // 777 HP.":"ALL "+channels.length+" FREQUENCIES HELD.";syncHimSkipControls();
    }else beginFileSort();
  }
  async function inflatePixelationZipMember(zipBytes,entry){
    const view=new DataView(zipBytes.buffer,zipBytes.byteOffset,zipBytes.byteLength);
    const localOffset=entry.localOffset;
    if(view.getUint32(localOffset,true)!==0x04034b50)throw new Error("Invalid ZIP member header: "+entry.name);
    const fileNameLength=view.getUint16(localOffset+26,true),extraLength=view.getUint16(localOffset+28,true);
    const dataStart=localOffset+30+fileNameLength+extraLength;
    const compressed=zipBytes.slice(dataStart,dataStart+entry.compressedSize);
    if(entry.compression===0)return compressed;
    if(entry.compression!==8)throw new Error("Unsupported ZIP compression method "+entry.compression+" in "+entry.name);
    if(typeof DecompressionStream!=="function")throw new Error("This browser does not support the beatmap decompressor.");
    const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  function readPixelationZipDirectory(zipBytes){
    const view=new DataView(zipBytes.buffer,zipBytes.byteOffset,zipBytes.byteLength);
    const min=Math.max(0,zipBytes.length-65557);let eocd=-1;
    for(let offset=zipBytes.length-22;offset>=min;offset--){
      if(view.getUint32(offset,true)===0x06054b50){eocd=offset;break;}
    }
    if(eocd<0)throw new Error("The uploaded OSZ archive is incomplete.");
    const count=view.getUint16(eocd+10,true),directoryOffset=view.getUint32(eocd+16,true);
    const decoder=new TextDecoder("utf-8"),entries=[];let offset=directoryOffset;
    for(let index=0;index<count;index++){
      if(view.getUint32(offset,true)!==0x02014b50)throw new Error("The OSZ file directory is damaged.");
      const compression=view.getUint16(offset+10,true),compressedSize=view.getUint32(offset+20,true);
      const uncompressedSize=view.getUint32(offset+24,true),nameLength=view.getUint16(offset+28,true);
      const extraLength=view.getUint16(offset+30,true),commentLength=view.getUint16(offset+32,true);
      const localOffset=view.getUint32(offset+42,true);
      const name=decoder.decode(zipBytes.subarray(offset+46,offset+46+nameLength));
      entries.push({name,compression,compressedSize,uncompressedSize,localOffset});
      offset+=46+nameLength+extraLength+commentLength;
    }
    return entries;
  }
  function parsePixelationOsuBeatmap(text,name){
    const sections={};let section="";
    for(const rawLine of text.replace(/^\uFEFF/,"").split(/\r?\n/)){
      const line=rawLine.trim();if(!line||line.startsWith("//"))continue;
      const match=line.match(/^\[([^\]]+)\]$/);
      if(match){section=match[1];sections[section]??=[];continue;}
      if(section)sections[section].push(line);
    }
    const getValue=(group,key,fallback="")=>{
      const prefix=key+":";
      const line=(sections[group]||[]).find(item=>item.startsWith(prefix));
      return line?line.slice(prefix.length).trim():fallback;
    };
    const mode=Number(getValue("General","Mode","0"));
    const keyCount=Math.round(Number(getValue("Difficulty","CircleSize","0")));
    if(mode!==3||keyCount!==4)return null;
    const timing=(sections.TimingPoints||[]).map(line=>{
      const parts=line.split(",");return {time:Number(parts[0]),beatLength:Number(parts[1]),uninherited:parts[6]==="1"};
    }).filter(point=>Number.isFinite(point.time)&&Number.isFinite(point.beatLength)&&point.beatLength>0&&point.uninherited);
    const firstTiming=timing.find(point=>point.time<=4000)||timing[0];
    const bpm=firstTiming?60000/firstTiming.beatLength:PIXELATION_RHYTHM_BPM;
    const lanes=["left","down","up","right"],notes=[];
    for(const line of sections.HitObjects||[]){
      const parts=line.split(",");
      if(parts.length<5)continue;
      const x=Number(parts[0]),timeMs=Number(parts[2]),type=Number(parts[3]);
      if(!Number.isFinite(x)||!Number.isFinite(timeMs)||!Number.isFinite(type)||timeMs<PIXELATION_RHYTHM_AUDIO_START_SECONDS*1000)continue;
      const laneIndex=Math.max(0,Math.min(3,Math.floor(x/512*4)));
      const isHold=(type&128)!==0,holdParts=isHold?(parts[5]||"").split(":"):[];
      const parsedEnd=isHold?Number(holdParts[0]):timeMs,endMs=Number.isFinite(parsedEnd)?Math.max(timeMs,parsedEnd):timeMs;
      notes.push({direction:lanes[laneIndex],laneIndex,timeMs,endMs,holdMs:Math.max(0,endMs-timeMs),kind:isHold?"hold":"tap"});
    }
    notes.sort((a,b)=>a.timeMs-b.timeMs||a.laneIndex-b.laneIndex);
    if(!notes.length)return null;
    return {name,difficulty:name.match(/\[([^\]]+)\]/)?.[1]||name,keyCount,bpm,notes};
  }
  async function loadPixelationOsuChart(){
    if(pixelationRhythmChartLoadPromise)return pixelationRhythmChartLoadPromise;
    pixelationRhythmChartLoadPromise=(async()=>{
      const response=await fetch(new URL(PIXELATION_OSU_ARCHIVE_URL,document.baseURI),{cache:"force-cache"});
      if(!response.ok)throw new Error("Unable to load the uploaded OSZ chart (HTTP "+response.status+").");
      const zipBytes=new Uint8Array(await response.arrayBuffer());
      const entries=readPixelationZipDirectory(zipBytes).filter(entry=>/\.osu$/i.test(entry.name));
      const candidates=[];
      for(const entry of entries){
        const bytes=await inflatePixelationZipMember(zipBytes,entry);
        const map=parsePixelationOsuBeatmap(new TextDecoder("utf-8").decode(bytes),entry.name);
        if(map)candidates.push(map);
      }
      if(!candidates.length)throw new Error("The uploaded archive contains no four-key Osu!Mania charts.");
      const selected=candidates.find(map=>map.difficulty.trim().toUpperCase()===PIXELATION_OSU_PREFERRED_DIFFICULTY);
      if(!selected)throw new Error("The uploaded archive does not contain the four-key NOVICE difficulty.");
      pixelationRhythmChartSourceNotes=selected.notes.slice();
      pixelationRhythmChartNotes=selected.notes.slice();
      pixelationRhythmChartDifficulty=selected.difficulty;
      pixelationRhythmChartKeyCount=selected.keyCount;
      pixelationRhythmMapBpm=selected.bpm;
      pixelationRhythmChartLoadError="";
      return selected;
    })().catch(error=>{
      pixelationRhythmChartLoadError=String(error?.message||error);
      pixelationRhythmChartLoadPromise=null;
      throw error;
    });
    return pixelationRhythmChartLoadPromise;
  }

  async function beginPixelationRhythmOnlyRun(){
    const game=byId("seedGame"),challenge=byId("seedIllusionChallenge"),stage=byId("seedPixelationStage");
    if(!game||!challenge||!stage)throw new Error("PIXELATION RHYTHM // REQUIRED UI NOT FOUND");
    pixelationRhythmOnlyRun=true;currentStage="illusions";
    seedIllusionActive=true;seedIllusionSpawned=0;seedIllusionCaptured=0;
    seedIllusionDeadlineAt=0;
    if(stage.parentElement!==game)game.insertBefore(stage,game.firstChild);
    stage.classList.remove("is-floating");stage.hidden=false;
    if(challenge.parentElement!==game)game.appendChild(challenge);
    challenge.classList.add("seed-pixelation-rhythm-only");challenge.hidden=false;
    overlay.setAttribute("aria-labelledby","seedIllusionHeading");
    byId("seedProgramWindow").hidden=false;
    byId("seedHud").hidden=true;byId("seedStageKicker").hidden=true;
    byId("seedStageTitle").hidden=true;byId("seedStageCopy").hidden=true;
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;
    byId("seedRecallError").hidden=true;byId("seedResult").hidden=true;
    const field=byId("seedIllusionIconField");if(field){field.hidden=true;field.replaceChildren();}
    const panel=byId("seedPixelationRhythmPanel");if(panel)panel.hidden=false;
    byId("seedIllusionHeading").textContent="PIXELATION // NOVICE RHYTHM.";
    challenge.querySelector(".seed-illusion-copy").textContent="NOVICE DIFFICULTY // FOUR LARGE CONNECTED PADS // WATCH THE COLOR PULSE, THEN PRESS THE MATCHING PAD. A, S, ; AND ' OR THE ARROW KEYS."; 
    const readouts=challenge.querySelectorAll(".seed-illusion-readouts > span");
    if(readouts[1])readouts[1].hidden=true;
    if(readouts[2])readouts[2].hidden=true;
    byId("seedIllusionCountdown").hidden=true;
    byId("seedPixelationRhythmCount").textContent="0 / ...";
    byId("seedIllusionProgress").textContent="LOADING OSU!MANIA BEATMAP...";
    byId("seedPixelationRhythmStatus").textContent="LOADING NOVICE BEATMAP...";
    byId("seedPixelationRhythmInstructions").textContent="CS' NOVICE!! // FOUR CONNECTED CIRCULAR PADS // WATCH EACH PAD FILL, THEN PRESS ITS KEY WHEN THE PULSE ARRIVES. A / S / ; / '. FIRST NOTES AT 00:03.";
    byId("seedLayerDescription").textContent="PIXELATION // NOVICE RHYTHM // NO SESSION TIMER.";
    pixelationResidualHits=0;pixelationRhythmMisses=0;pixelationRhythmNoteId=0;
    pixelationRhythmChartIndex=0;pixelationRhythmOnsetCount=0;
    pixelationRhythmRetryQueue=[];pixelationRhythmRetryCursor=0;pixelationRhythmRetryLastHitTime=0;
    pixelationRhythmScore=0;pixelationRhythmCombo=0;pixelationRhythmBestCombo=0;
    pixelationRhythmLastDirection=null;pixelationRhythmHeldDirections.clear();pixelationRhythmActiveHolds.clear();
    syncHimSkipControls();applyPixelationPresentation();
    let chart;
    try{chart=await loadPixelationOsuChart();}
    catch(error){
      byId("seedPixelationRhythmStatus").textContent="BEATMAP LOAD FAILED.";
      byId("seedPixelationRhythmInstructions").textContent=String(error?.message||error);
      logAdmin("PIXELATION OSU!MANIA // CHART LOAD FAILED // "+String(error?.message||error));
      return;
    }
    pixelationSelectedMode="novice";pixelationActiveMode="novice";
    pixelationRhythmChartNotes=chart.notes.slice();
    chart={...chart,notes:pixelationRhythmChartNotes};
    if(!chart.notes.length){
      byId("seedPixelationRhythmStatus").textContent="NO NOVICE NOTES AVAILABLE.";
      byId("seedPixelationRhythmInstructions").textContent="THE NOVICE DIFFICULTY CONTAINS NO PLAYABLE NOTES.";
      seedIllusionActive=false;
      return;
    }
    if(audio&&audio.currentTime>.35){
      audio.pause();audio.currentTime=0;
      const restarted=audio.play();
      if(restarted&&typeof restarted.catch==="function")restarted.catch(()=>{audioFailed=true;});
    }
    updatePixelationRhythmProgress();
    byId("seedIllusionProgress").textContent="0 / "+chart.notes.length+" NOTES";
    byId("seedPixelationRhythmStatus").textContent="CHART READY // "+chart.difficulty+" // "+chart.notes.length+" NOTES // "+Math.round(chart.bpm)+" BPM.";
    byId("seedPixelationRhythmInstructions").textContent="COMPLETE THE ENTIRE NOVICE CHART // PRESS THE MATCHING CIRCLE WHEN ITS RING FILLS // A = LEFT, S = DOWN, ; = UP, ' = RIGHT. HOLD NOTES REQUIRE HOLDING THE KEY.";
    byId("seedLayerDescription").textContent="PIXELATION // "+chart.difficulty+" // "+chart.notes.length+" NOTES // NO TIMER.";
    startPixelationRhythm();
    logAdmin("PIXELATION SEED.EXE // OSU!MANIA CHART LOADED // "+chart.difficulty+" // "+chart.notes.length+" NOTES // START 00:03");
  }

  function beginSeedIllusionChallenge(){
    if(finished||!overlay)return;
    stopSeedIllusionChallenge();
    currentStage="illusions";
    const frequencyPanel=byId("seedFrequencyPanel");
    if(frequencyPanel)frequencyPanel.hidden=true;
    seedIllusionActive=true;
    seedIllusionSpawned=0;
    seedIllusionCaptured=0;
    const now=performance.now();
    seedIllusionDeadlineAt=now+SEED_ILLUSION_NO_INPUT_MS*seedChallengeMultiplier;
    const challenge=byId("seedIllusionChallenge");
    if(challenge){
      challenge.hidden=false;
      challenge.classList.remove("seed-pixelation-rhythm-only");
    }
    if(overlay)overlay.setAttribute("aria-labelledby","seedIllusionHeading");
    byId("seedIllusionHeading").textContent="IT CONTINUES TO SPREAD.";
    byId("seedIllusionProgress").textContent="MARKS CAPTURED: 00";
    const pixelationPanel=byId("seedPixelationRhythmPanel");
    if(pixelationPanel)pixelationPanel.hidden=true;
    const field=byId("seedIllusionIconField");
    if(field){field.replaceChildren();field.hidden=false;}
    spawnNextSeedIllusionIcon();
    seedIllusionSpawnTimer=window.setInterval(spawnNextSeedIllusionIcon,SEED_ILLUSION_SPAWN_INTERVAL_MS);
    const reducedMotion=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!reducedMotion)seedIllusionFrame=window.requestAnimationFrame(animateSeedIllusionIcons);
    updateSeedIllusionChallenge(now);
    logAdmin("SEED.EXE // EARLY FREQUENCY CLEAR // ILLUSIONARY TRACE RECOVERY REQUIRED");
  }
  function spawnNextSeedIllusionIcon(){
    if(!seedIllusionActive)return;
    const index=seedIllusionSpawned,variant=index%SEED_ILLUSION_ICON_COUNT;
    const targets=[[.13,.28],[.87,.28],[.16,.76],[.84,.76],[.5,.48],[.5,.88]],target=targets[variant];
    const field=byId("seedIllusionIconField");if(!field)return;
    const button=document.createElement("button");button.type="button";button.className="seed-illusion-icon";
    button.id="seedIllusionIcon-"+index;button.dataset.glitch=String(variant);button.dataset.sfx="off";
    button.setAttribute("aria-label","Capture illusionary mark "+(index+1));
    const image=document.createElement("img");image.src=SEED_RESIDUAL_ICONS[index%SEED_RESIDUAL_ICONS.length];image.alt="";image.draggable=false;image.width=128;image.height=128;image.decoding="async";image.loading="eager";
    button.style.setProperty("--seed-icon-image",`url("${SEED_RESIDUAL_ICONS[index%SEED_RESIDUAL_ICONS.length]}")`);
    button.appendChild(image);field.appendChild(button);
    const size=button.getBoundingClientRect().width||56,vw=window.innerWidth,vh=window.innerHeight;
    const safeTop=vw<=760?Math.max(136,Math.round(vh*.18)):104;
    const sx=Math.max(12,Math.min(vw-size-12,(vw-size)/2+(Math.random()-.5)*Math.min(180,vw*.28)));
    const sy=Math.max(safeTop,Math.min(vh-size-14,(vh-size)/2+(Math.random()-.5)*Math.min(160,vh*.24)));
    const tx=Math.max(12,Math.min(vw-size-12,vw*target[0]-size/2));
    const ty=Math.max(safeTop,Math.min(vh-size-14,vh*target[1]-size/2));
    button.style.left=sx+"px";button.style.top=sy+"px";
    const reduced=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state={element:button,index,variant,size,sx,sy,tx,ty,start:performance.now(),duration:reduced?0:SEED_ILLUSION_SPREAD_MS*seedChallengeMultiplier+(variant%3)*220*seedChallengeMultiplier,phase:variant*1.17};
    seedIllusionIcons.set(index,state);
    if(reduced){button.style.left=tx+"px";button.style.top=ty+"px";}
    button.addEventListener("click",event=>captureSeedIllusionIcon(index,event));seedIllusionSpawned++;
  }
  function animateSeedIllusionIcons(){
    if(!seedIllusionActive){seedIllusionFrame=null;return;}
    const now=performance.now(),vw=window.innerWidth,vh=window.innerHeight;
    seedIllusionIcons.forEach(state=>{
      const p=state.duration?Math.max(0,Math.min(1,(now-state.start)/state.duration)):1;
      const ease=1-Math.pow(1-p,3),wander=Math.max(0,(now-state.start-state.duration)/1000);
      let x=state.sx+(state.tx-state.sx)*ease,y=state.sy+(state.ty-state.sy)*ease;
      if(p>=1){x=state.tx+Math.sin(wander*.62+state.phase)*10;y=state.ty+Math.cos(wander*.54+state.phase)*8;}
      state.element.style.left=Math.max(12,Math.min(vw-state.size-12,x))+"px";
      const safeTop=vw<=760?Math.max(136,Math.round(vh*.18)):104;
      state.element.style.top=Math.max(safeTop,Math.min(vh-state.size-14,y))+"px";
    });
    seedIllusionFrame=window.requestAnimationFrame(animateSeedIllusionIcons);
  }
  function stopPixelationRhythm(){
    if(pixelationRhythmSpawnTimer!==null)window.clearInterval(pixelationRhythmSpawnTimer);
    pixelationRhythmSpawnTimer=null;
    if(pixelationRhythmFrame!==null)window.cancelAnimationFrame(pixelationRhythmFrame);
    pixelationRhythmFrame=null;
    pixelationRhythmNotes.forEach(note=>note.element?.remove());
    pixelationRhythmNotes.clear();pixelationRhythmHeldDirections.clear();pixelationRhythmActiveHolds.clear();
  }
  function updatePixelationRhythmHud(){
    const songTime=Math.max(0,Number(audio?.currentTime)||0);
    const mm=String(Math.floor(songTime/60)).padStart(2,"0"),ss=String(Math.floor(songTime%60)).padStart(2,"0");
    setTextIfChanged(byId("seedRhythmSongTime"),mm+":"+ss);
    const duration=Number(audio?.duration),fill=byId("seedRhythmSongProgress");
    if(fill&&Number.isFinite(duration)&&duration>0)fill.style.width=(Math.max(0,Math.min(1,songTime/duration))*100).toFixed(1)+"%";
    setTextIfChanged(byId("seedRhythmScore"),String(pixelationRhythmScore).padStart(6,"0"));
    setTextIfChanged(byId("seedRhythmCombo"),String(pixelationRhythmCombo).padStart(2,"0"));
    const total=pixelationResidualHits+pixelationRhythmMisses;
    const accuracy=total?pixelationResidualHits/total*100:100;
    setTextIfChanged(byId("seedRhythmAccuracy"),accuracy.toFixed(2)+"%");
    updatePixelationRhythmPreview();
  }
  function updatePixelationRhythmPreview(){
    const preview=byId("seedPixelationNextNotes");
    const active=Array.from(pixelationRhythmNotes.values()).sort((a,b)=>a.hitSongTime-b.hitSongTime);
    const future=pixelationRhythmChartNotes.slice(pixelationRhythmChartIndex,pixelationRhythmChartIndex+4);
    const upcoming=active.concat(future).slice(0,4);
    if(preview){
      const slots=preview.querySelectorAll(".seed-rhythm-next-note");
      slots.forEach((slot,index)=>{
        const note=upcoming[index];
        if(!note){slot.hidden=true;slot.textContent="—";slot.removeAttribute("data-lane");return;}
        const direction=PIXELATION_RHYTHM_DIRECTIONS.find(item=>item.id===note.direction);
        slot.hidden=false;slot.textContent=direction?.label||"?";slot.dataset.lane=note.direction;
        slot.setAttribute("aria-label","Upcoming lane "+(direction?.label||"unknown"));
      });
    }
    const songTime=getPixelationRhythmSongTime();
    PIXELATION_RHYTHM_DIRECTIONS.forEach(item=>{
      const pad=byId("seedPixelationRhythmControls")?.querySelector('[data-rhythm-input="'+item.id+'"]');
      if(!pad)return;
      const queue=active.filter(note=>note.direction===item.id).sort((a,b)=>a.hitSongTime-b.hitSongTime);
      const next=queue[0],timeLabel=pad.querySelector(".seed-rhythm-pad-time"),queueLabel=pad.querySelector(".seed-rhythm-pad-queue");
      pad.classList.toggle("is-holding",pixelationRhythmActiveHolds.has(item.id));
      pad.classList.remove("is-approaching","is-ready");
      pad.style.setProperty("--pad-angle","0deg");
      if(queueLabel)queueLabel.textContent=queue.length>1?"+"+(queue.length-1):"";
      if(!next){
        if(timeLabel)timeLabel.textContent=pixelationRhythmChartIndex>=pixelationRhythmChartNotes.length?"DONE":"WAIT";
        return;
      }
      const delta=next.hitSongTime-songTime;
      const progress=Math.max(0,Math.min(1,(songTime-next.spawnSongTime)/(next.travelDurationSeconds||PIXELATION_RHYTHM_TRAVEL_MS/1000)));
      pad.style.setProperty("--pad-angle",(progress*360).toFixed(1)+"deg");
      if(delta<=.42&&delta>=-.16){
        pad.classList.add("is-ready");
        if(timeLabel)timeLabel.textContent="HIT NOW";
      }else{
        pad.classList.add("is-approaching");
        if(timeLabel)timeLabel.textContent=delta>0?delta.toFixed(1)+" SEC":"LATE";
      }
      if(next.holdMs>0&&pixelationRhythmActiveHolds.has(item.id)&&timeLabel)timeLabel.textContent="HOLD";
    });
  }

  function updatePixelationRhythmProgress(){
    const total=pixelationRhythmChartNotes.length;
    const count=String(pixelationResidualHits)+" / "+String(total);
    setTextIfChanged(byId("seedPixelationRhythmCount"),count);
    setTextIfChanged(byId("seedIllusionProgress"),"CHART NOTES: "+count);
    updatePixelationRhythmHud();
  }
  function registerPixelationRhythmMiss(note,statusText="MISSED // WATCH THE NEXT NOTE."){
    if(note){
      pixelationRhythmNotes.delete(note.id);pixelationRhythmActiveHolds.delete(note.direction);
      pixelationRhythmHeldDirections.delete(note.direction);note.element?.remove();
      pixelationRhythmRetryQueue.push({direction:note.direction,holdMs:note.holdMs||0});
    }
    pixelationRhythmMisses++;pixelationRhythmCombo=0;
    setTextIfChanged(byId("seedPixelationRhythmStatus"),statusText);
    updatePixelationRhythmHud();
    window.IllusionedSFX?.play("enk",{intensity:.34});
  }
  function registerPixelationRhythmHit(note){
    if(!note||!pixelationRhythmNotes.has(note.id))return;
    pixelationRhythmNotes.delete(note.id);pixelationRhythmActiveHolds.delete(note.direction);
    note.element?.remove();
    pixelationResidualHits=Math.min(pixelationRhythmChartNotes.length,pixelationResidualHits+1);
    pixelationRhythmCombo++;pixelationRhythmBestCombo=Math.max(pixelationRhythmBestCombo,pixelationRhythmCombo);
    pixelationRhythmScore+=note.holdMs?500:300;
    updatePixelationRhythmProgress();
    const descriptor=PIXELATION_RHYTHM_DIRECTIONS.find(item=>item.id===note.direction);
    setTextIfChanged(byId("seedPixelationRhythmStatus"),(note.holdMs?"HOLD COMPLETE":"HIT")+" // "+descriptor.label+" // GOOD TIMING.");
    const control=byId("seedPixelationRhythmControls")?.querySelector('[data-rhythm-input="'+note.direction+'"]');
    if(control){control.classList.remove("is-pressed","is-hit");void control.offsetWidth;control.classList.add("is-pressed","is-hit");window.setTimeout(()=>control.classList.remove("is-hit","is-pressed"),150);}
    window.IllusionedSFX?.play("seedTraceCapture",{intensity:.76});
    if(pixelationRhythmChartNotes.length&&pixelationResidualHits>=pixelationRhythmChartNotes.length)completePixelationRhythm();
  }
  function getPixelationRhythmSongTime(){
    return Math.max(0,Number(audio?.currentTime)||0);
  }
  function spawnPixelationRhythmNote(now,chartIndex,noteData,hitSongTime){
    if(!pixelationMode||!seedIllusionActive||currentStage!=="illusions"||pixelationResidualHits>=pixelationRhythmChartNotes.length)return null;
    const descriptor=PIXELATION_RHYTHM_DIRECTIONS.find(item=>item.id===noteData.direction);
    const direction=descriptor?.id;
    if(!direction)return null;
    const songTime=getPixelationRhythmSongTime(),travelSeconds=PIXELATION_RHYTHM_TRAVEL_MS/1000;
    const spawnSongTime=Math.max(PIXELATION_RHYTHM_AUDIO_START_SECONDS,hitSongTime-travelSeconds);
    const travelDurationSeconds=Math.max(.08,hitSongTime-spawnSongTime);
    const spawnAt=now-Math.max(0,(songTime-spawnSongTime)*1000);
    const hitAt=now+Math.max(0,(hitSongTime-songTime)*1000);
    const holdMs=Math.max(0,Number(noteData.holdMs)||0);
    const id=++pixelationRhythmNoteId;
    const state={id,direction,element:null,chartIndex,spawnSongTime,hitSongTime,spawnAt,hitAt,
      travelMs:PIXELATION_RHYTHM_TRAVEL_MS,travelDurationSeconds,holdMs,holdEndSongTime:hitSongTime+holdMs/1000,holdEndAt:0};
    pixelationRhythmNotes.set(id,state);pixelationRhythmLastDirection=direction;
    return state;
  }

  function schedulePixelationRhythmChart(now){
    if(!audio||audio.paused||audio.ended||!seedIllusionActive||currentStage!=="illusions"||!pixelationRhythmChartNotes.length)return;
    const songTime=getPixelationRhythmSongTime(),travelSeconds=PIXELATION_RHYTHM_TRAVEL_MS/1000;
    const beatSeconds=60000/Math.max(1,pixelationRhythmMapBpm);
    while(true){
      let noteData,chartIndex,hitSongTime,spawnSongTime;
      if(pixelationRhythmChartIndex<pixelationRhythmChartNotes.length){
        chartIndex=pixelationRhythmChartIndex;noteData=pixelationRhythmChartNotes[chartIndex];
        hitSongTime=noteData.timeMs/1000;
        spawnSongTime=Math.max(PIXELATION_RHYTHM_AUDIO_START_SECONDS,hitSongTime-travelSeconds);
      }else if(pixelationRhythmRetryCursor<pixelationRhythmRetryQueue.length){
        chartIndex=pixelationRhythmChartIndex+pixelationRhythmRetryCursor;
        noteData=pixelationRhythmRetryQueue[pixelationRhythmRetryCursor];
        hitSongTime=Math.max(pixelationRhythmRetryLastHitTime+beatSeconds,songTime+travelSeconds);
        spawnSongTime=hitSongTime-travelSeconds;
      }else break;
      if(songTime<spawnSongTime)break;
      spawnPixelationRhythmNote(now,chartIndex,noteData,hitSongTime);
      if(chartIndex<pixelationRhythmChartNotes.length)pixelationRhythmChartIndex++;
      else{
        pixelationRhythmRetryCursor++;
        pixelationRhythmRetryLastHitTime=hitSongTime;
      }
      pixelationRhythmOnsetCount++;
    }
  }
  function updatePixelationRhythmNotes(){
    if(!pixelationMode||!seedIllusionActive||currentStage!=="illusions"){pixelationRhythmFrame=null;return;}
    const now=performance.now();
    if(pixelationAudioAnalyser)detectPixelationBeat(now);
    schedulePixelationRhythmChart(now);
    const songTime=getPixelationRhythmSongTime();
    pixelationRhythmNotes.forEach(note=>{
      note.hitAt=now+(note.hitSongTime-songTime)*1000;
      if(note.holdEndSongTime>note.hitSongTime){
        if(note.holdEndSongTime<=songTime){
          if(pixelationRhythmHeldDirections.has(note.direction))registerPixelationRhythmHit(note);
          else registerPixelationRhythmMiss(note,"HOLD MISSED // KEEP THE MATCHING PAD PRESSED.");
        }
      }else if(songTime>note.hitSongTime+PIXELATION_RHYTHM_HIT_WINDOW_MS/1000)registerPixelationRhythmMiss(note);
    });
    updatePixelationRhythmHud();
    pixelationRhythmFrame=window.requestAnimationFrame(updatePixelationRhythmNotes);
  }

  function completePixelationRhythm(){
    if(!pixelationRhythmChartNotes.length||pixelationResidualHits<pixelationRhythmChartNotes.length||pixelationTraceSuccessTimer!==null)return;
    stopPixelationRhythm();seedIllusionActive=false;stopTicker();
    byId("seedIllusionHeading").textContent="NOVICE CHART // COMPLETE.";
    byId("seedPixelationRhythmStatus").textContent="ALL "+pixelationRhythmChartNotes.length+" NOVICE NOTES CLEARED // SIGNAL RESTORED.";
    byId("seedPixelationRhythmInstructions").textContent="THE ENTIRE NOVICE BEATMAP IS COMPLETE.";
    byId("seedIllusionProgress").textContent="NOVICE CHART COMPLETE // "+pixelationRhythmChartNotes.length+" NOTES";
    window.IllusionedSFX?.play("recallComplete");
    logAdmin("PIXELATION SEED.EXE // NOVICE OSU!MANIA CHART COMPLETE // "+pixelationRhythmChartNotes.length+" NOTES");
  }
  function handlePixelationRhythmInput(direction,isDown=true){
    if(!pixelationMode||!seedIllusionActive||currentStage!=="illusions"||finished||pixelationTraceSuccessTimer!==null)return false;
    if(!PIXELATION_RHYTHM_DIRECTIONS.some(item=>item.id===direction))return false;
    if(!isDown)return handlePixelationRhythmRelease(direction);
    if(pixelationRhythmHeldDirections.has(direction))return false;
    pixelationRhythmHeldDirections.add(direction);
    const now=performance.now(),songTime=getPixelationRhythmSongTime(),candidates=Array.from(pixelationRhythmNotes.values());
    const distance=note=>Math.abs(note.hitSongTime-songTime)*1000;
    const matching=candidates.filter(note=>note.direction===direction&&distance(note)<=PIXELATION_RHYTHM_HIT_WINDOW_MS)
      .sort((a,b)=>distance(a)-distance(b))[0];
    if(!matching){
      const inWindow=candidates.filter(note=>distance(note)<=PIXELATION_RHYTHM_HIT_WINDOW_MS)
        .sort((a,b)=>distance(a)-distance(b))[0];
      if(inWindow)registerPixelationRhythmMiss(inWindow,"WRONG KEY // "+PIXELATION_RHYTHM_DIRECTIONS.find(item=>item.id===inWindow.direction).label+" REQUIRED.");
      else{
        const next=candidates.filter(note=>note.direction===direction).sort((a,b)=>a.hitAt-b.hitAt)[0];
        setTextIfChanged(byId("seedPixelationRhythmStatus"),next&&next.hitAt>now?"EARLY // WAIT FOR THE NOTE TO REACH THE LINE.":"NO MATCH // FOLLOW THE FALLING NOTES.");
        window.IllusionedSFX?.play("enk",{intensity:.28});
      }
      return false;
    }
    if(matching.holdMs){
      matching.holdEndAt=now+Math.max(0,(matching.holdEndSongTime-songTime)*1000);
      matching.holding=true;const holdPad=byId("seedPixelationRhythmControls")?.querySelector('[data-rhythm-input="'+direction+'"]');holdPad?.classList.add("is-holding");pixelationRhythmActiveHolds.set(direction,matching.id);
      setTextIfChanged(byId("seedPixelationRhythmStatus"),"HOLD // KEEP "+PIXELATION_RHYTHM_DIRECTIONS.find(item=>item.id===direction).label+" DOWN.");
      return true;
    }
    registerPixelationRhythmHit(matching);return true;
  }
  function handlePixelationRhythmRelease(direction){
    const wasHeld=pixelationRhythmHeldDirections.delete(direction);if(!wasHeld)return false;
    const id=pixelationRhythmActiveHolds.get(direction),note=id?pixelationRhythmNotes.get(id):null;
    if(note&&note.holdEndSongTime>note.hitSongTime){
      if(getPixelationRhythmSongTime()>=note.holdEndSongTime-.018)registerPixelationRhythmHit(note);
      else registerPixelationRhythmMiss(note,"HOLD RELEASED TOO EARLY // FOLLOW THE BAR.");
    }
    return true;
  }
  function getPixelationRhythmDirection(event){
    const key=event.key.length===1?event.key.toLowerCase():event.key;
    return PIXELATION_RHYTHM_KEY_MAP[key]||PIXELATION_RHYTHM_CODE_MAP[event.code]||null;
  }
  function handlePixelationRhythmKeydown(event){
    if(!pixelationMode||!seedIllusionActive||currentStage!=="illusions")return;
    const direction=getPixelationRhythmDirection(event);if(!direction)return;
    event.preventDefault();if(event.repeat)return;handlePixelationRhythmInput(direction,true);
  }
  function handlePixelationRhythmKeyup(event){
    if(!pixelationMode||!seedIllusionActive||currentStage!=="illusions")return;
    const direction=getPixelationRhythmDirection(event);if(!direction)return;
    event.preventDefault();handlePixelationRhythmRelease(direction);
  }
  function startPixelationRhythm(){
    stopPixelationRhythm();pixelationResidualHits=0;pixelationRhythmMisses=0;pixelationRhythmLastDirection=null;
    pixelationRhythmChartIndex=0;pixelationRhythmOnsetCount=0;pixelationRhythmStartedAt=performance.now();
    pixelationRhythmScore=0;pixelationRhythmCombo=0;pixelationRhythmBestCombo=0;
    pixelationRhythmRetryQueue=[];pixelationRhythmRetryCursor=0;
    pixelationRhythmRetryLastHitTime=pixelationRhythmChartNotes.at(-1)?.timeMs/1000||PIXELATION_RHYTHM_AUDIO_START_SECONDS;
    updatePixelationRhythmProgress();
    const songTime=getPixelationRhythmSongTime();
    const status=byId("seedPixelationRhythmStatus");
    if(status)status.textContent=songTime<PIXELATION_RHYTHM_AUDIO_START_SECONDS
      ?"INTRO // FIRST NOTES AT 00:03 // "+Math.round(pixelationRhythmMapBpm)+" BPM."
      :"SYNC LOCKED // "+pixelationRhythmChartDifficulty+" // "+Math.round(pixelationRhythmMapBpm)+" BPM.";
    pixelationRhythmFrame=window.requestAnimationFrame(updatePixelationRhythmNotes);
  }
  function updateSeedIllusionChallenge(now){
    if(!seedIllusionActive||currentStage!=="illusions")return;
    const remaining=seedIllusionDeadlineAt-now,seconds=Math.max(0,Math.ceil(remaining/1000));
    const countdown=byId("seedIllusionCountdown");if(countdown)countdown.textContent=String(seconds).padStart(2,"0")+"S";
    const gameLeft=Math.max(0,Math.ceil((GAME_DURATION_MS-elapsedMs)/1000)),clock=byId("seedIllusionGameClock");
    if(clock)clock.textContent=String(Math.floor(gameLeft/60)).padStart(2,"0")+":"+String(gameLeft%60).padStart(2,"0");
    if(pixelationMode){
      if(countdown)countdown.textContent=String(Math.floor(gameLeft/60)).padStart(2,"0")+":"+String(gameLeft%60).padStart(2,"0");
      window.IllusionedSFX?.tickCountdown("seed-game-clock",gameLeft,{intensity:.58});
      if(gameLeft<=0)failSeedIllusionChallenge();
      return;
    }
    window.IllusionedSFX?.tickCountdown("seed-illusion-idle",seconds,{intensity:.58});
    if(remaining<=0)failSeedIllusionChallenge();
  }
  function showSeedDodgeNotice(button){
    const previous=button.querySelector(".seed-illusion-dodge-label");
    if(previous)previous.remove();
    const label=document.createElement("span");
    label.className="seed-illusion-dodge-label";
    label.setAttribute("aria-hidden","true");
    label.textContent="DODGE";
    button.appendChild(label);
    label.addEventListener("animationend",()=>label.remove(),{once:true});
    window.setTimeout(()=>{if(label.isConnected)label.remove();},950);
    button.classList.remove("is-dodging");
    void button.offsetWidth;
    button.classList.add("is-dodging");
  }
  function dodgeSeedIllusionIcon(state,event){
    const button=state.element,bounds=button.getBoundingClientRect();
    const vw=window.innerWidth,vh=window.innerHeight,mobile=vw<=760;
    const safeTop=mobile?Math.max(136,Math.round(vh*.18)):104;
    const minX=12,maxX=Math.max(12,vw-state.size-12);
    const minY=safeTop,maxY=Math.max(safeTop,vh-state.size-14);
    const currentX=Math.max(minX,Math.min(maxX,bounds.left));
    const currentY=Math.max(minY,Math.min(maxY,bounds.top));
    const pointerX=Number.isFinite(event?.clientX)?event.clientX:bounds.left+bounds.width/2;
    const pointerY=Number.isFinite(event?.clientY)?event.clientY:bounds.top+bounds.height/2;
    let dx=currentX+state.size/2-pointerX,dy=currentY+state.size/2-pointerY;
    let distance=Math.hypot(dx,dy);
    if(distance<1){const angle=Math.random()*Math.PI*2;dx=Math.cos(angle);dy=Math.sin(angle);distance=1;}
    const leap=(mobile?82:142)+Math.random()*(mobile?44:74);
    const jitter=(Math.random()-.5)*(mobile?58:92);
    const perpendicularX=-dy/distance,perpendicularY=dx/distance;
    let nextX=Math.max(minX,Math.min(maxX,currentX+dx/distance*leap+perpendicularX*jitter));
    let nextY=Math.max(minY,Math.min(maxY,currentY+dy/distance*leap+perpendicularY*jitter));
    if(Math.hypot(nextX-currentX,nextY-currentY)<42){
      nextX=Math.max(minX,Math.min(maxX,currentX+(currentX<vw/2?1:-1)*Math.min(leap,maxX-minX)));
      nextY=Math.max(minY,Math.min(maxY,currentY+(currentY<vh/2?1:-1)*Math.min(leap*.55,maxY-minY)));
    }
    state.sx=currentX;state.sy=currentY;state.tx=nextX;state.ty=nextY;
    state.start=performance.now();state.duration=360+Math.random()*180;state.phase+=.73;
    showSeedDodgeNotice(button);
    window.IllusionedSFX?.play("seedTraceDodge",{intensity:.92});
  }
  function awardSeedTraceTimeBonus(){
    // Bank rewards during Residual Trace so they cannot delay the 2:00 handoff.
    if(currentStage!=="illusions"||!seedIllusionActive||!startedAt||Math.random()>=.25)return false;
    seedTracePendingBonusSeconds++;
    window.IllusionedSFX?.playUi("ting");
    return true;
  }
  function captureSeedIllusionIcon(index,event){
    if(!seedIllusionActive||currentStage!=="illusions")return;
    const state=seedIllusionIcons.get(index);if(!state)return;
    awardSeedTraceTimeBonus();
    seedIllusionDeadlineAt=performance.now()+SEED_ILLUSION_NO_INPUT_MS*seedChallengeMultiplier;
    window.IllusionedSFX?.resetCountdown("seed-illusion-idle");
    if(Math.random()<SEED_ILLUSION_DODGE_CHANCE){
      dodgeSeedIllusionIcon(state,event);
      updateSeedIllusionChallenge(performance.now());
      return;
    }
    state.element.remove();seedIllusionIcons.delete(index);seedIllusionCaptured++;
    window.IllusionedSFX?.play("seedTraceCapture",{intensity:.86});
    byId("seedIllusionProgress").textContent="MARKS CAPTURED: "+String(seedIllusionCaptured).padStart(2,"0");
    updateSeedIllusionChallenge(performance.now());
  }
  function stopSeedIllusionChallenge(){
    seedIllusionActive=false;
    if(pixelationTraceSuccessTimer!==null)window.clearTimeout(pixelationTraceSuccessTimer);pixelationTraceSuccessTimer=null;
    if(seedIllusionSpawnTimer!==null)window.clearInterval(seedIllusionSpawnTimer);seedIllusionSpawnTimer=null;
    if(seedIllusionFrame!==null)window.cancelAnimationFrame(seedIllusionFrame);seedIllusionFrame=null;
    seedIllusionIcons.forEach(state=>state.element.remove());seedIllusionIcons.clear();
    const field=byId("seedIllusionIconField");if(field){field.replaceChildren();field.hidden=false;}
    stopPixelationRhythm();
    const pixelationPanel=byId("seedPixelationRhythmPanel");if(pixelationPanel)pixelationPanel.hidden=true;
    const challenge=byId("seedIllusionChallenge");
    if(challenge){
      challenge.hidden=true;challenge.classList.remove("seed-pixelation-rhythm-only");
      if(pixelationRhythmOnlyRun&&overlay&&challenge.parentElement!==overlay)overlay.appendChild(challenge);
    }
    if(pixelationRhythmOnlyRun){
      byId("seedHud").hidden=false;byId("seedStageKicker").hidden=false;
      byId("seedStageTitle").hidden=false;byId("seedStageCopy").hidden=false;
      pixelationRhythmOnlyRun=false;
    }
    seedIllusionDeadlineAt=0;window.IllusionedSFX?.resetCountdown("seed-illusion-idle");
    if(overlay)overlay.setAttribute("aria-labelledby","seedProgramTitle");
  }
  function failSeedIllusionChallenge(){
    if(!seedIllusionActive||finished)return;
    if(pixelationRhythmOnlyRun){
      seedIllusionActive=false;stopPixelationRhythm();stopTicker();
      byId("seedIllusionHeading").textContent="TIME LIMIT // SESSION ENDED.";
      byId("seedPixelationRhythmStatus").textContent="15:00 LIMIT REACHED // RHYTHM SESSION EXPIRED.";
      byId("seedPixelationRhythmInstructions").textContent="THE TIME LIMIT HAS EXPIRED. THE RHYTHM GAME HAS STOPPED.";
      if(audio)audio.pause();
      logAdmin("PIXELATION SEED.EXE // RHYTHM-ONLY SESSION TIMED OUT");
      return;
    }
    stopPixelationPresentation();
    
    stopSeedIllusionChallenge();finished=true;stopSeedPngCorruption();stopAmbientMessages();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();stopAudio();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=null;resetSeedPanelPosition();
    if(overlay)overlay.hidden=true;window.seedSortFailurePending=true;window.seedIllusionFailurePending=true;
    logAdmin("SEED.EXE // ILLUSIONARY TRACE LOST // MAZE FAILURE SCREEN");
    if(typeof triggerPuppetMazeFailure==="function")triggerPuppetMazeFailure();
    else{window.seedIllusionFailurePending=false;if(typeof showSpreadFinalScreen==="function")showSpreadFinalScreen();}
  }
  function beginFileSort(){
    if(currentStage!=="files"){
      seedTraceAppliedBonusSeconds+=seedTracePendingBonusSeconds;
      seedTracePendingBonusSeconds=0;
    }
    stopSeedIllusionChallenge();stopSeedSortPanelDrift();
    const pixelationStage=byId("seedPixelationStage"),game=byId("seedGame");
    if(pixelationStage&&game&&pixelationStage.parentElement!==game){game.insertBefore(pixelationStage,game.firstChild);pixelationStage.classList.remove("is-floating");}
    byId("seedProgramWindow").hidden=false;

    currentStage="files";byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=false;
    byId("seedStageKicker").textContent=pixelationMode?"CYBERSPACE // E.G.O. ARCHIVE // AVATAR DATA":"LAYER 2 // ARCHIVE RECONSTRUCTION";
    byId("seedStageTitle").textContent=pixelationMode?"RESTORE THE PIXEL FRAMES":"RESTORE THE FILE INDEX";
    byId("seedStageCopy").textContent=pixelationMode?"PIXEL DATA // "+files.length+" RECORDS NEED RESTORATION.":files.length+" RECORDS REMAIN // THEIR ORIGINS ARE OBSCURED.";
    byId("seedFileStatus").textContent=(pixelationMode?"E.G.O. ARCHIVE":"ARCHIVE")+" // "+files.length+" UNFILED RECORDS.";
    const fileInstruction=byId("seedFileSort").querySelector(".seed-copy");
    if(fileInstruction)fileInstruction.textContent=pixelationMode
      ?"SELECT A RECORD, INSPECT ITS FRAME AND CLUE, VERIFY THE REFERENCE ANSWER, THEN FILE IT IN ONE OF THREE DESTINATIONS. WRONG DESTINATIONS ARE REJECTED; CORRECT RECORDS ARE SAVED."
      :"Select one file, then place it in the folder that matches its origin. All "+files.length+" records must be filed correctly.";
    const pixelationSteps=byId("seedPixelationSortSteps");if(pixelationSteps)pixelationSteps.hidden=!pixelationMode;
    const folderDescriptions={
      system:pixelationMode?"E.G.O. / SYSTEM DATA":"CORE / VERIFIED",
      archive:pixelationMode?"CYBERSPACE / PROMPT FRAMES":"RETAINED RECORDS",
      quarantine:pixelationMode?"QUARANTINED / RGB FRAGMENTS":"DAMAGED / UNKNOWN"
    };
    byId("seedFolderSystemDescription").textContent=folderDescriptions.system;
    byId("seedFolderArchiveDescription").textContent=folderDescriptions.archive;
    byId("seedFolderQuarantineDescription").textContent=folderDescriptions.quarantine;
    updateSeedSortProgress();
    syncHimSkipControls();
    resetSeedPanelPosition();startSeedSortPanelDrift();
    logAdmin("SEED.EXE // "+channels.length+" PRIMARY FREQUENCIES STABILIZED // "+files.length+" ARCHIVE RECORDS ENABLED");
  }

  function resetSeedFileInspector(){
    const preview=byId("seedFileDetailPreview");
    if(preview){preview.replaceChildren();const placeholder=document.createElement("span");placeholder.textContent="▣";preview.appendChild(placeholder);}
    setTextIfChanged(byId("seedFileDetailName"),"NO RECORD SELECTED");
    setTextIfChanged(byId("seedFileDetailClue"),"Select a record from the queue to inspect its source frame and clue.");
    setTextIfChanged(byId("seedFileInspectorState"),"AWAITING SELECTION");
    const panel=byId("seedFileCustomInputPanel");if(panel)panel.hidden=true;
  }
  function updateSeedSortProgress(){
    const total=files.length,done=sortedFiles.size,remaining=Math.max(0,total-done);
    setTextIfChanged(byId("seedSortProgressCount"),String(done).padStart(2,"0")+" / "+String(total).padStart(2,"0"));
    setTextIfChanged(byId("seedSortUnfiledCount"),String(remaining).padStart(2,"0"));
    setTextIfChanged(byId("seedSortQueueCount"),remaining+" AVAILABLE");
    const progress=byId("seedSortProgressFill"),bar=byId("seedSortProgressBar");
    if(progress)progress.style.width=(total?done/total*100:0).toFixed(1)+"%";
    if(bar){bar.setAttribute("aria-valuemax",String(total));bar.setAttribute("aria-valuenow",String(done));}
    setTextIfChanged(byId("seedSortSelectedLabel"),selectedFile?("SELECTED // "+(files.find(file=>file.id===selectedFile)?.name||selectedFile)):"NO RECORD SELECTED");
    ["system","archive","quarantine"].forEach(category=>{
      const group=files.filter(file=>file.destination===category),filed=group.filter(file=>sortedFiles.has(file.id)).length;
      const id=category==="system"?"seedFolderSystemCount":category==="archive"?"seedFolderArchiveCount":"seedFolderQuarantineCount";
      setTextIfChanged(byId(id),String(filed).padStart(2,"0")+" / "+String(group.length).padStart(2,"0")+" FILED");
    });
  }
  function renderFiles(){
    if(pixelationFolderHintTimer!==null)window.clearTimeout(pixelationFolderHintTimer);pixelationFolderHintTimer=null;
    overlay?.querySelectorAll(".seed-folder.is-hint-target").forEach(button=>button.classList.remove("is-hint-target"));
    const grid=byId("seedFileGrid");grid.replaceChildren();selectedFile=null;
    files.forEach(file=>{
      const button=document.createElement("button");button.type="button";button.className="seed-file";
      button.dataset.seedFile=file.id;button.id="seedFile-"+file.id;button.setAttribute("aria-pressed","false");
      button.setAttribute("aria-label","Select "+file.name+". "+file.clue);
      const icon=document.createElement("span");icon.className="seed-file-icon";
      if(pixelationMode&&file.image){
        const image=document.createElement("img");image.src=file.image;image.alt="";image.loading="lazy";image.decoding="async";icon.appendChild(image);
      }else icon.textContent="▣";
      const details=document.createElement("span");details.className="seed-file-details";
      const name=document.createElement("strong");name.textContent=file.name;
      const clue=document.createElement("small");clue.textContent=file.clue;
      const kind=document.createElement("span");kind.className="seed-file-kind";
      kind.textContent=pixelationMode?(file.image?"SOURCE FRAME":"DATA RECORD"):(file.name.split(".").pop()||"FILE").toUpperCase()+" // RECORD";
      details.append(name,clue,kind);
      const state=document.createElement("span");state.className="seed-file-state";state.textContent="UNFILED";
      button.append(icon,details,state);grid.appendChild(button);
    });
    overlay?.classList.remove("seed-file-input-open");selectedFileInputAccepted=true;
    resetSeedFileInspector();updateSeedSortProgress();
  }

  function normalizePixelationFileInput(value){
    return String(value||"").trim().toUpperCase().replace(/[^A-Z0-9 ]/g,"").replace(/\s+/g," ");
  }
  function verifySeedFileCustomInput(){
    if(!pixelationMode||finished||currentStage!=="files"||!selectedFile)return;
    const file=files.find(item=>item.id===selectedFile),input=byId("seedFileCustomInput");
    const status=byId("seedFileCustomInputStatus");
    if(!file||!file.customInputFingerprint||!input||!status)return;
    const accepted=[file.customInputFingerprint,...(file.acceptFingerprints||[])].filter(Boolean);
    const candidate=typeof window.fingerprintPuzzleValue==="function"
      ? window.fingerprintPuzzleValue(normalizePixelationFileInput(input.value))
      : "";
    if(accepted.includes(candidate)){
      selectedFileInputAccepted=true;
      status.textContent=file.inputMessage||"INPUT ACCEPTED // FILE UNLOCKED.";
      setTextIfChanged(byId("seedFileInspectorState"),"ANSWER VERIFIED // READY TO FILE");
      input.blur();updateSeedSortProgress();
      overlay.classList.remove("seed-file-input-open");
      window.IllusionedSFX?.play("ting");
    }else{
      selectedFileInputAccepted=false;
      setTextIfChanged(byId("seedFileInspectorState"),"ANSWER NOT VERIFIED");
      status.textContent="NOPE // TRY AGAIN. CHECK THE FILE CLUE.";
      window.IllusionedSFX?.play("enk");
    }
  }
  function selectFile(id){
    if(finished||currentStage!=="files"||sortedFiles.has(id))return;
    if(pixelationFolderHintTimer!==null)window.clearTimeout(pixelationFolderHintTimer);pixelationFolderHintTimer=null;
    overlay.querySelectorAll(".seed-folder.is-hint-target").forEach(button=>button.classList.remove("is-hint-target"));
    selectedFile=id;selectedFileInputAccepted=!pixelationMode;
    overlay.querySelectorAll("[data-seed-file]").forEach(button=>button.setAttribute("aria-pressed",button.dataset.seedFile===id?"true":"false"));
    const file=files.find(item=>item.id===id);
    if(file){
      byId("seedFileStatus").textContent="SELECTED // "+file.name+".";
      setTextIfChanged(byId("seedFileDetailName"),file.name);
      setTextIfChanged(byId("seedFileDetailClue"),file.clue||file.hints?.[0]||"SOURCE RECORD // NO CLUE STORED.");
      setTextIfChanged(byId("seedFileInspectorState"),pixelationMode&&file.customInputFingerprint?"REFERENCE ANSWER REQUIRED":"READY TO FILE");
      const preview=byId("seedFileDetailPreview");preview?.replaceChildren();
      if(preview){
        if(pixelationMode&&file.image){
          const image=document.createElement("img");image.src=file.image;image.alt="Selected Pixelation source frame";image.loading="eager";image.decoding="async";preview.appendChild(image);
        }else{const glyph=document.createElement("span");glyph.textContent="▣";preview.appendChild(glyph);}
      }
    }
    updateSeedSortProgress();
    const inputPanel=byId("seedFileCustomInputPanel");
    if(inputPanel){
      const requiresInput=pixelationMode&&Boolean(file?.customInputFingerprint);
      inputPanel.hidden=!requiresInput;
      overlay.classList.toggle("seed-file-input-open",requiresInput);
      if(requiresInput){
        selectedFileInputAccepted=false;
        const input=byId("seedFileCustomInput");
        byId("seedFileCustomInputLabel").textContent=file.name;
        byId("seedFileCustomInputHint").textContent=file.inputHint||file.clue;
        input.value="";
        byId("seedFileCustomInputStatus").textContent="INPUT REQUIRED // SOLVE BEFORE FILING.";
        setTextIfChanged(byId("seedFileInspectorState"),"VERIFY TO UNLOCK FILING");
        input.focus();
        window.setTimeout(()=>{
          if(input.isConnected&&!inputPanel.hidden){
            input.scrollIntoView({block:"center",inline:"nearest",behavior:"smooth"});
          }
        },180);
      }
    }
    window.IllusionedSFX?.playUi("filePick");
  }

  function failSortingGame(){stopPixelationPresentation();stopSeedIllusionChallenge();stopSeedPngCorruption();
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
    window.seedSortFailurePending=false;window.seedIllusionFailurePending=false;
    resetGameState();
    byId("seedProgramWindow").hidden=false;
    byId("seedIllusionChallenge").hidden=true;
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
    if(!selectedFile||finished||currentStage!=="files"){byId("seedFileStatus").textContent="NO RECORD SELECTED.";window.IllusionedSFX?.play("enk");return;}
    const file=files.find(item=>item.id===selectedFile);if(!file)return;
    if(pixelationMode&&file.customInputFingerprint&&!selectedFileInputAccepted){byId("seedFileCustomInputStatus").textContent="INPUT REQUIRED // VERIFY THE CUSTOM ANSWER FIRST.";setTextIfChanged(byId("seedFileInspectorState"),"VERIFY ANSWER BEFORE FILING");window.IllusionedSFX?.play("enk");return;}
    if(file.destination!==folder){
      window.IllusionedSFX?.play("fileReject");
      if(pixelationMode){
        const correctFolder=overlay.querySelector('[data-seed-folder="'+file.destination+'"]');
        overlay.querySelectorAll(".seed-folder.is-hint-target").forEach(button=>button.classList.remove("is-hint-target"));
        correctFolder?.classList.add("is-hint-target");
        byId("seedFileStatus").textContent="NOT QUITE // "+file.name+" BELONGS IN "+file.destination.toUpperCase()+". TRY AGAIN.";
        if(pixelationFolderHintTimer!==null)window.clearTimeout(pixelationFolderHintTimer);
        pixelationFolderHintTimer=window.setTimeout(()=>{
          correctFolder?.classList.remove("is-hint-target");pixelationFolderHintTimer=null;
        },2400);
        return;
      }
      failSortingGame();return;
    }
    if(pixelationFolderHintTimer!==null)window.clearTimeout(pixelationFolderHintTimer);pixelationFolderHintTimer=null;
    overlay.querySelectorAll(".seed-folder.is-hint-target").forEach(button=>button.classList.remove("is-hint-target"));
    window.IllusionedSFX?.play("fileSuccess");
    sortedFiles.add(file.id);
    const button=byId("seedFile-"+file.id);button.classList.add("is-sorted");button.setAttribute("aria-pressed","false");button.disabled=true;
    const state=button.querySelector(".seed-file-state");if(state)state.textContent="FILED";
    byId("seedFileStatus").textContent=file.name+" // FILED IN "+folder.toUpperCase()+".";
    selectedFile=null;selectedFileInputAccepted=true;byId("seedFileCustomInputPanel").hidden=true;overlay.classList.remove("seed-file-input-open");
    resetSeedFileInspector();updateSeedSortProgress();
    if(sortedFiles.size===files.length)startFinalSync();
    else{overlay.querySelectorAll("[data-seed-file]").forEach(item=>item.setAttribute("aria-pressed","false"));queueSeedPanelMove();}
  }

  function startFinalSync(){
    stopSeedSortPanelDrift();stopSeedIllusionChallenge();
    window.IllusionedSFX?.play("sync");
    restoreNormalAfterData();
    currentStage="final";currentFinalIndex=0;nextInterferenceAt=elapsedMs+8500*seedChallengeMultiplier;byId("seedFileSort").hidden=true;
    byId("seedStageKicker").textContent=pixelationMode?"CYBERSPACE // PLAYER 1 + PLAYER 2 // CORE SYNC":"FINAL LAYER // BALANCE SYNCHRONIZATION";
    byId("seedStageTitle").textContent=pixelationMode?"STABILIZE THE E.G.O. CORE":"RESTORE THE "+finalTargets.length+" SIGNALS";
    byId("seedStageCopy").textContent=pixelationMode?"THE PIXEL RECORDS ARE SEALED. RESTORE THE FINAL CORE SIGNAL.":"THE RECORDS ARE SEALED. THE FINAL SIGNAL REMAINS.";
    renderActiveFrequency();queueSeedPanelMove();
    logAdmin("SEED.EXE // ARCHIVE SORT COMPLETE // NORMAL VISUAL STATE RESTORED // FINAL SYNC STARTED");
  }

  function updateLayer(milliseconds){
    if(dataEstablished)return;
    const layer=milliseconds<LAYER_TWO_AT_MS?1:2;
    if(layer===currentEffectLayer)return;
    currentEffectLayer=layer;overlay.dataset.spreadLayer=String(layer);
    if(layer===1){
      byId("seedLayerLabel").textContent=pixelationMode?"CYBERSPACE // PIXELATION":"LAYER 1 // SEED SIGNAL";
      byId("seedLayerDescription").textContent=pixelationMode?"I am GOD!!! // E.G.O. CORE ACTIVE // PLAYER 1 READY.":"INITIAL CORRUPTION // FREQUENCY RECOVERY IN PROGRESS.";
    }else{
      byId("seedLayerLabel").textContent=pixelationMode?"E.G.O. ARCHIVE // PIXEL DATA":"LAYER 2 // SPREAD PATTERN";
      byId("seedLayerDescription").textContent=pixelationMode?"PLAYER 2 HAS JOINED! // RESTORE THE PIXEL FRAMES.":"SECONDARY CORRUPTION // ARCHIVE AND FINAL SIGNAL ACTIVE.";
      if(currentStage==="waiting"||currentStage==="illusions")beginFileSort();
    }
    startEffects(layer);
    logAdmin(layer===1?"SEED.EXE // SPREAD VISUAL LAYER 1 ACTIVE":"SEED.EXE // SPREAD VISUAL LAYER 2 ACTIVE");
  }

  function startEffects(layer){
    stopEffects();
    if(pixelationMode){
      spawnCorruptionPixels(layer);
      pixelTimer=window.setInterval(()=>spawnCorruptionPixels(layer),layer===1?3100:2350);
      return;
    }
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
    if(pixelationMode||document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedCorruptionLayer");if(!host)return;
    const word=document.createElement("span");word.className="seed-corruption-word";
    const words=pixelationMode?PIXELATION_CORRUPTION_WORDS:CORRUPTION_WORDS;
    word.textContent=words[Math.floor(Math.random()*words.length)];
    word.style.left=(4+Math.random()*76).toFixed(1)+"%";
    word.style.top=(12+Math.random()*72).toFixed(1)+"%";
    word.style.setProperty("--seed-word-life",(layer===1?4200:2600)+Math.floor(Math.random()*900)+"ms");
    host.appendChild(word);
    const cap=pixelationMode?(layer===1?3:4):(layer===1?3:5);
    const existingWords=host.querySelectorAll(".seed-corruption-word");
    if(existingWords.length>=cap)existingWords[0]?.remove();
    word.addEventListener("animationend",()=>word.remove(),{once:true});
  }

  function spawnCorruptionPixels(layer){
    if(document.hidden||!overlay||overlay.hidden||finished)return;
    const host=byId("seedCorruptionLayer");if(!host)return;
    if(pixelationMode){
      const count=layer===1?2:3,colors=["#ff315c","#3ce58a","#4385ff"];
      for(let i=0;i<count;i++){
        const pixel=document.createElement("i");pixel.className="seed-corruption-pixel seed-pixelation-particle";
        const edge=Math.random()<.5;
        pixel.style.left=(edge?2+Math.random()*9:88+Math.random()*9).toFixed(1)+"%";
        pixel.style.top=(8+Math.random()*82).toFixed(1)+"%";
        const size=3+Math.random()*5;
        pixel.style.width=size.toFixed(0)+"px";pixel.style.height=size.toFixed(0)+"px";
        pixel.style.background=colors[(Math.floor(performance.now()/700)+i)%colors.length];
        pixel.style.setProperty("--seed-pixel-life",(620+Math.random()*240).toFixed(0)+"ms");
        host.appendChild(pixel);pixel.addEventListener("animationend",()=>pixel.remove(),{once:true});
      }
      const existing=host.querySelectorAll(".seed-pixelation-particle"),cap=9;
      for(let index=0;index<Math.max(0,existing.length-cap);index++)existing[index]?.remove();
      return;
    }
    const count=layer===1?2:4;
    for(let i=0;i<count;i++){
      const pixel=document.createElement("i");pixel.className="seed-corruption-pixel";
      pixel.style.left=(Math.random()*96).toFixed(1)+"%";pixel.style.top=(Math.random()*96).toFixed(1)+"%";
      pixel.style.width=(layer===1?3+Math.random()*15:5+Math.random()*28).toFixed(0)+"px";
      pixel.style.height=(1+Math.random()*(layer===1?3:6)).toFixed(0)+"px";
      pixel.style.setProperty("--seed-pixel-life",(layer===1?850:950)+"ms");
      host.appendChild(pixel);pixel.addEventListener("animationend",()=>pixel.remove(),{once:true});
    }
    const existing=host.querySelectorAll(".seed-corruption-pixel"),cap=layer===1?8:16;
    for(let index=0;index<Math.max(0,existing.length-cap);index++)existing[index]?.remove();
  }

  function tick(){
    if(document.hidden||!startedAt||finished||overlay.hidden||byId("seedGame").hidden)return;
    elapsedMs=Math.max(0,performance.now()-startedAt);
    if(pixelationRhythmOnlyRun){applyPixelationPresentation();return;}
    const remaining=Math.max(0,Math.ceil((GAME_DURATION_MS+seedTraceAppliedBonusSeconds*1000-elapsedMs)/1000));
    byId("seedGameClock").textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");
    window.IllusionedSFX?.tickCountdown("seed-game-clock",remaining,{intensity:0.62});
    byId("seedProgressFill").style.width=Math.min(100,elapsedMs/GAME_DURATION_MS*100)+"%";
    if(!pixelationRhythmOnlyRun)updateLayer(elapsedMs);
    applyPixelationPresentation();
    if(!pixelationRhythmOnlyRun)updateSeedBackgroundSpread(elapsedMs);
    if(seedIllusionActive&&!pixelationRhythmOnlyRun)updateSeedIllusionChallenge(performance.now());
    if(!pixelationRhythmOnlyRun&&elapsedMs>=nextInterferenceAt){nextInterferenceAt=elapsedMs+(currentStage==="final"?8500*seedChallengeMultiplier:INTERFERENCE_INTERVAL_MS);triggerProgressInterference();}
    if(!pixelationRhythmOnlyRun&&elapsedMs>=GAME_DURATION_MS+seedTraceAppliedBonusSeconds*1000)failGame();
  }

  function stopTicker(){if(ticker!==null)window.clearInterval(ticker);ticker=null;}
    function stopAudio(){if(!audio)return;cancelSeedAudioFade();audio.pause();audio.currentTime=0;audio.volume=SEED_AUDIO_VOLUME;}

  function cancelSeedAudioFade(){
    if(seedAudioFadeTimer!==null)window.clearInterval(seedAudioFadeTimer);
    seedAudioFadeTimer=null;
  }
  function finishBalanceRestoredMusic(){
    if(balanceMusicFadeTimer!==null)window.clearInterval(balanceMusicFadeTimer);
    balanceMusicFadeTimer=null;
    balanceAudioTakeoverActive=false;
    if(balanceRestoredAudio){
      balanceRestoredAudio.pause();
      balanceRestoredAudio.volume=0;
    }
    if(typeof window.resumeDesktopThemeAfterInterruption==="function"){
      window.resumeDesktopThemeAfterInterruption();
    }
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
      balanceRestoredAudio.loop=false;
      balanceRestoredAudio.addEventListener("ended",finishBalanceRestoredMusic);
      balanceRestoredAudio.addEventListener("error",()=>{
        logAdmin("BALANCE RESTORED // AUDIO UNAVAILABLE // RETURNING TO DESKTOP THEME");
        finishBalanceRestoredMusic();
      });
    }
    balanceRestoredAudio.loop=false;
    balanceRestoredAudio.volume=0;
    if(balanceRestoredAudio.paused){
      balanceRestoredAudio.currentTime=0;
      const playback=balanceRestoredAudio.play();
      if(playback&&typeof playback.catch==="function")playback.catch(()=>{
        logAdmin("BALANCE RESTORED // OMINOUS MUSIC PLAYBACK BLOCKED BY BROWSER POLICY");
        finishBalanceRestoredMusic();
      });
    }
    return balanceRestoredAudio;
  }
  function playBalanceRestoredMusic(){
    if(!balanceAudioTakeoverActive)return;
    prepareBalanceRestoredMusic();
    if(!balanceAudioTakeoverActive)return;
    const started=performance.now(),duration=1600;
    if(balanceMusicFadeTimer!==null)window.clearInterval(balanceMusicFadeTimer);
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
    keyOne.value=getSeedRecoveryCode();
    keyOne.defaultValue=getSeedRecoveryCode();
    keyOne.setAttribute("value",getSeedRecoveryCode());
    keyOne.dispatchEvent(new Event("input",{bubbles:true}));
    return true;
  }
  window.applySeedRecoveryCodeToTestKey=syncSeedRecoveryCodeToTestKey;
  window.isSeedBalanceAudioActive=()=>balanceAudioTakeoverActive;

  const RECALL_COLORS=[
    {id:"white",label:"WHITE"},{id:"blue",label:"BLUE"},
    {id:"yellow",label:"YELLOW"},{id:"red",label:"RED"}
  ];
  const BASE_RECALL_LENGTHS=[3,3,3,3,3];
  let RECALL_LENGTHS=BASE_RECALL_LENGTHS.slice();
  let recallSequence=[],recallInput=[],recallTimers=[],recallPlayback=false,recallSeenSequences=new Set();
  let recallColorMap={white:"white",blue:"blue",yellow:"yellow",red:"red"};
  let recallRoundColorMap={...recallColorMap},recallDisplaySequence=[];
  let recallDisruptionTimer=null,recallColorSwapTimer=null,recallDisruptionFlashTimer=null;

  function clearRecallTimers(){
    recallTimers.forEach(timer=>window.clearTimeout(timer));recallTimers=[];
    recallPlayback=false;
  }
  function mappedRecallColor(color){return recallRoundColorMap[color]||color;}
  function renderRecallColorMapping(){
    const buttons=byId("seedRecallColors")?.querySelectorAll("button[data-recall-color]");
    if(buttons)buttons.forEach((button,index)=>{
      // The DOM button keeps its source slot; its data-recall-color is the color
      // the player can currently see and must press.
      const logical=button.dataset.recallLogical||button.dataset.recallColor;
      button.dataset.recallLogical=logical;
      const visible=mappedRecallColor(logical);
      button.dataset.recallColor=visible;
      button.classList.remove("recall-white","recall-blue","recall-yellow","recall-red","recall-image");
      if(pixelationMode){
        button.classList.add("recall-image");
        button.setAttribute("aria-label","Pixelation reference choice "+(index+1));
        button.replaceChildren();
        const src=pixelationRecallImageMap[visible];
        if(src){
          const image=document.createElement("img");image.src=src;image.alt="";image.draggable=false;image.loading="eager";
          button.appendChild(image);
        }
      }else{
        button.setAttribute("aria-label",RECALL_COLORS.find(item=>item.id===visible)?.label||visible.toUpperCase());
        button.classList.add("recall-"+visible);
      }
    });
  }
  function applyRecallColorSwap(a,b){
    const valid=RECALL_COLORS.map(item=>item.id);
    if(!valid.includes(a)||!valid.includes(b)||a===b)return;
    // Update the persistent mapping and active round mapping atomically.
    let value=recallColorMap[a];recallColorMap[a]=recallColorMap[b];recallColorMap[b]=value;
    value=recallRoundColorMap[a];recallRoundColorMap[a]=recallRoundColorMap[b];recallRoundColorMap[b]=value;
    renderRecallColorMapping();
    // A cue already shown stays part of the memorized pattern even if the
    // mapping changes before that cue fades.
    byId("seedRecallStatus").textContent="COLOR INDEX SHIFT // "+RECALL_COLORS.find(item=>item.id===a).label+" ↔ "+RECALL_COLORS.find(item=>item.id===b).label;
    window.IllusionedSFX?.playUi("glitchTick");
  }
  function scheduleRecallColorSwap(){
    if(currentStage!=="recall"||finished||pixelationMode)return;
    const delay=1800+Math.floor(Math.random()*1000);
    recallColorSwapTimer=window.setTimeout(()=>{
      recallColorSwapTimer=null;
      // Keep the buttons fixed during the answer window. The visible sequence
      // is recorded during playback, so a later swap cannot change its meaning.
      if(!recallPlayback){scheduleRecallColorSwap();return;}
      const keys=RECALL_COLORS.map(item=>item.id);
      const first=Math.floor(Math.random()*keys.length);
      let second=Math.floor(Math.random()*(keys.length-1));
      if(second>=first)second++;
      const a=keys[first],b=keys[second];
      applyRecallColorSwap(a,b);
      scheduleRecallColorSwap();
    },delay);
  }
  function disruptRecallPanel(){
    if(currentStage!=="recall"||finished)return;
    const panel=byId("seedRecallError");
    if(!panel||panel.hidden)return;
    const mobile=window.matchMedia("(max-width:700px)").matches;
    const capX=mobile?9:24,capY=mobile?7:18;
    panel.style.setProperty("--recall-shift-x",((Math.random()*2-1)*capX).toFixed(1)+"px");
    panel.style.setProperty("--recall-shift-y",((Math.random()*2-1)*capY).toFixed(1)+"px");
    panel.classList.add("is-disrupted");
    if(recallDisruptionFlashTimer!==null)window.clearTimeout(recallDisruptionFlashTimer);
    recallDisruptionFlashTimer=window.setTimeout(()=>{panel.classList.remove("is-disrupted");recallDisruptionFlashTimer=null;},210);
  }
  function startRecallDisruption(){
    stopRecallDisruption();
    recallColorMap={white:"white",blue:"blue",yellow:"yellow",red:"red"};
    recallRoundColorMap={...recallColorMap};recallDisplaySequence=[];
    const panel=byId("seedRecallError");
    if(panel){panel.style.setProperty("--recall-shift-x","0px");panel.style.setProperty("--recall-shift-y","0px");panel.classList.remove("is-disrupted");}
    renderRecallColorMapping();
    recallDisruptionTimer=window.setInterval(disruptRecallPanel,1650);
    scheduleRecallColorSwap();
  }
  function stopRecallDisruption(){
    if(recallDisruptionTimer!==null)window.clearInterval(recallDisruptionTimer);
    if(recallColorSwapTimer!==null)window.clearTimeout(recallColorSwapTimer);
    if(recallDisruptionFlashTimer!==null)window.clearTimeout(recallDisruptionFlashTimer);
    recallDisruptionTimer=null;recallColorSwapTimer=null;recallDisruptionFlashTimer=null;
    const panel=byId("seedRecallError");
    if(panel){panel.classList.remove("is-disrupted");panel.style.setProperty("--recall-shift-x","0px");panel.style.setProperty("--recall-shift-y","0px");}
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
    stopSeedSortPanelDrift();stopSeedIllusionChallenge();
    clearDuplicateFrequencyPanel();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=null;resetSeedPanelPosition();
    clearRecallTimers();currentStage="recall";currentRecallStage=0;recallSeenSequences.clear();startRecallDisruption();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedResult").hidden=true;
    byId("seedRecallError").hidden=false;
    syncHimSkipControls();
    byId("seedLayerLabel").textContent="FINAL MINIGAME // REPEAT THE SIGNAL";
    byId("seedLayerDescription").textContent="FINAL SIGNAL // ACTIVE.";
    ensureRecallRuntime();
    renderRecallErrorStage();
    logAdmin("SEED.EXE // FINAL MINIGAME STARTED // TIMER, TEXT, CORRUPTION, SPREAD AND ROOTS AUDIO REMAIN ACTIVE");
  }
  function renderRecallErrorStage(){
    ensureRecallRuntime();
    syncHimSkipControls();
    clearRecallTimers();recallInput=[];
    if(pixelationMode){
      const images=shuffle(PIXELATION_RECALL_IMAGES);
      pixelationRecallImageMap={white:images[0],blue:images[1],yellow:images[2],red:images[3]};
      recallRoundColorMap={white:"white",blue:"blue",yellow:"yellow",red:"red"};
    }else{
      pixelationRecallImageMap={};
      recallRoundColorMap={...recallColorMap};
    }
    renderRecallColorMapping();
    const length=RECALL_LENGTHS[currentRecallStage];
    let candidateSequence="";
    do{
      candidateSequence=Array.from({length},()=>RECALL_COLORS[Math.floor(Math.random()*RECALL_COLORS.length)].id).join("|");
    }while(recallSeenSequences.has(candidateSequence));
    recallSeenSequences.add(candidateSequence);
    recallSequence=candidateSequence.split("|");
    byId("seedRecallCount").textContent=String(currentRecallStage+1).padStart(2,"0")+" / "+String(RECALL_LENGTHS.length).padStart(2,"0");
    byId("seedRecallCode").textContent=pixelationMode?"PIXEL ARRAY "+String(currentRecallStage+1).padStart(2,"0")+" // CYBERSPACE":"RECALL ERROR "+String(currentRecallStage+1).padStart(2,"0")+" // PATTERN MEMORY";
    byId("seedRecallTitle").textContent=pixelationMode?"REPEAT THE PIXEL SEQUENCE":"TRACE "+String(currentRecallStage+1).padStart(2,"0")+".";
    byId("seedRecallCopy").textContent=pixelationMode?
      PIXELATION_ARCADE_MESSAGES[(currentRecallStage+4)%PIXELATION_ARCADE_MESSAGES.length]:
      ["A fragment returns.","The record shifts.","Nothing remains in its first position.","The signal does not repeat itself.","One trace remains."][currentRecallStage%5];
    byId("seedRecallStatus").textContent=pixelationMode?"PLAYER 1 // OBSERVE // PLAYER 2 // REMEMBER // LENGTH "+length:"SEQUENCE LENGTH // "+length+" // PREPARING PLAYBACK";
    byId("seedRecallProgress").textContent="INPUT // 00 / "+String(length).padStart(2,"0");
    byId("seedRecallCue").className="seed-recall-cue";
    byId("seedRecallCue").replaceChildren();byId("seedRecallCue").textContent="READY";
    byId("seedRecallColors").querySelectorAll("button").forEach(button=>{button.disabled=true;button.classList.remove("is-active");});
    const replay=byId("seedRecallReplay");if(replay)replay.disabled=true;
    playRecallSequence();
  }
  function playRecallSequence(){
    clearRecallTimers();recallPlayback=true;recallInput=[];
    recallDisplaySequence=Array(recallSequence.length).fill(null);
    const cue=byId("seedRecallCue"),buttons=byId("seedRecallColors").querySelectorAll("button");
    buttons.forEach(button=>{button.disabled=true;button.classList.remove("is-active");});
    if(byId("seedRecallReplay"))byId("seedRecallReplay").disabled=true;
    byId("seedRecallStatus").textContent="OBSERVE // SIGNAL PLAYBACK";
    const steps=recallSequence.length;
    recallSequence.forEach((color,index)=>{
      const showTimer=window.setTimeout(()=>{
        // Store the exact visible color the player sees for this cue. Later
        // swaps may change the button layout, but never rewrite this round.
        const visibleColor=mappedRecallColor(color);
        recallDisplaySequence[index]=visibleColor;
        cue.className=pixelationMode?"seed-recall-cue is-pixelation-image":"seed-recall-cue is-"+visibleColor;
        cue.replaceChildren();
        if(pixelationMode){
          const image=document.createElement("img");image.src=pixelationRecallImageMap[visibleColor];image.alt="Memorize the Pixelation reference frame";image.draggable=false;
          cue.appendChild(image);
        }else cue.textContent=RECALL_COLORS.find(item=>item.id===visibleColor).label;
        window.IllusionedSFX?.play("recall"+visibleColor.charAt(0).toUpperCase()+visibleColor.slice(1));
      },index*850*seedChallengeMultiplier);
      const hideTimer=window.setTimeout(()=>{
        cue.className="seed-recall-cue";cue.replaceChildren();cue.textContent="—";
      },index*850*seedChallengeMultiplier+560*seedChallengeMultiplier);
      recallTimers.push(showTimer,hideTimer);
    });
    const finishTimer=window.setTimeout(()=>{
      recallPlayback=false;cue.className="seed-recall-cue";cue.replaceChildren();cue.textContent="YOUR TURN";
      buttons.forEach(button=>button.disabled=false);
      if(byId("seedRecallReplay"))byId("seedRecallReplay").disabled=false;
      byId("seedRecallStatus").textContent="INPUT WINDOW // OPEN.";
    },steps*850*seedChallengeMultiplier+100*seedChallengeMultiplier);
    recallTimers.push(finishTimer);
  }
  function handleRecallColor(color){
    if(currentStage!=="recall"||finished||recallPlayback||recallInput.length>=recallSequence.length)return;
    const expected=recallDisplaySequence[recallInput.length];
    if(color!==expected){
      window.IllusionedSFX?.play("enk");
      recallInput=[];byId("seedRecallProgress").textContent="INPUT // 00 / "+String(recallSequence.length).padStart(2,"0");
      byId("seedRecallStatus").textContent="MISMATCH // SIGNAL RETURNING.";
      byId("seedRecallCue").className="seed-recall-cue";byId("seedRecallCue").textContent="RETRY";
      byId("seedRecallColors").querySelectorAll("button").forEach(button=>button.disabled=true);
      const timer=window.setTimeout(playRecallSequence,850*seedChallengeMultiplier);recallTimers.push(timer);return;
    }
    recallInput.push(color);
    window.IllusionedSFX?.playUi(recallInput.length===recallSequence.length?"recallInput":"puzzlePartial");
    byId("seedRecallProgress").textContent="INPUT // "+String(recallInput.length).padStart(2,"0")+" / "+String(recallSequence.length).padStart(2,"0");
    if(recallInput.length===recallSequence.length){
      window.IllusionedSFX?.play("recallComplete");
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
          logAdmin("SEED.EXE // ALL "+RECALL_LENGTHS.length+" RANDOM THREE-COLOR RECALL PATTERNS ACCEPTED // SESSION CLOCK STOPPED ON PLAYER SUCCESS");
          completeGame();return;
        }
        renderRecallErrorStage();
      },950*seedChallengeMultiplier);recallTimers.push(timer);
    }
  }

  function completeGame(){stopPixelationPresentation();stopRecallDisruption();clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    window.IllusionedSFX?.play("successFanfare");
    finished=true;stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();cancelSeedAudioFade();if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);panelMoveTimeout=null;resetSeedPanelPosition();
    byId("seedFrequencyPanel").hidden=true;byId("seedFileSort").hidden=true;byId("seedRecallError").hidden=true;byId("seedResult").hidden=false;
    byId("seedResultTitle").textContent="BALANCE RESTORED";
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("BALANCE RESTORED // SEED.EXE");
    byId("seedResultCopy").textContent=himSkippedStages.length?
      "SEED.EXE execution completed. HIM ADMIN OVERRIDE bypassed "+himSkippedStages.length+" stage(s). One recovery code generated.":
      channels.length+" frequencies stabilized. "+files.length+" records placed. Final synchronization accepted. One recovery code generated.";
    byId("seedRewardCode").textContent=getSeedRecoveryCode();
    recoveryCodeGenerated=true;
    syncSeedRecoveryCodeToTestKey();
    fadeSeedAudioIntoBalanceMusic();
    byId("seedLayerLabel").textContent="SYSTEM STATUS // BALANCED";
    byId("seedLayerDescription").textContent="SEED.EXE // PROCESS COMPLETE.";
    logAdmin("SEED.EXE // BALANCE RESTORED // RECOVERY CODE GENERATED");
  }

  function failGame(){stopPixelationPresentation();stopSeedIllusionChallenge();stopSeedSortPanelDrift();clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    if(finished)return;
    finished=true;
    window.IllusionedSFX?.play("glitchBurst");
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
      if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(getSeedRecoveryCode());status.textContent="CODE COPIED.";}
      else{
        const selection=document.createElement("textarea");selection.value=getSeedRecoveryCode();selection.setAttribute("readonly","");
        selection.style.position="fixed";selection.style.opacity="0";document.body.appendChild(selection);selection.select();
        const copied=document.execCommand("copy");selection.remove();status.textContent=copied?"CODE COPIED.":"SELECT THE CODE ABOVE TO COPY IT.";
      }
    }catch(error){status.textContent="COPY BLOCKED // SELECT THE CODE ABOVE MANUALLY.";}
  }

  function terminateSeedProgramForSpread(reason="INSPECTION DETECTED"){
    if(!overlay)return false;
    const wasVisible=!overlay.hidden;
    stopBalanceRestoredMusic();cancelSeedAudioFade();
    clearRecallTimers();stopRecallDisruption();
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

  function closeProgram(){stopPixelationPresentation();stopSeedIllusionChallenge();stopSeedSortPanelDrift();stopBalanceRestoredMusic();cancelSeedAudioFade();clearDuplicateFrequencyPanel();stopSeedPngCorruption();stopAmbientMessages();
    stopTicker();stopEffects();stopSeedBackgroundSpread();clearInterference();
    if(panelMoveTimeout!==null)window.clearTimeout(panelMoveTimeout);
    panelMoveTimeout=null;stopAudio();resetSeedPanelPosition();
    forcePixelationMode=false;pixelationMode=false;
    if(overlay){overlay.classList.remove("seed-pixelation-mode");overlay.hidden=true;}
    if(typeof window.setIllusionedProcessTitle==="function")window.setIllusionedProcessTitle("DESKTOP RESUMED");
    if(typeof resumePuppetMazeBackgroundMusic==="function")resumePuppetMazeBackgroundMusic();
    resumeSeedBackgroundAudio();
    if(typeof resumeSessionTimer==="function")resumeSessionTimer();
    if(previousFocus&&typeof previousFocus.focus==="function"){try{previousFocus.focus();}catch(error){}}
    logAdmin("SEED.EXE // SESSION CLOSED");
  }
  window.getSeedSoundtrackState=()=>({
    trackId:selectedSeedSoundtrack?.id||null,
    trackLabel:selectedSeedSoundtrack?.label||null,
    source:audio?.src||"",
    loop:Boolean(audio?.loop),
    paused:audio?.paused??true,
    currentTime:audio?.currentTime||0,
    duration:audio?.duration||0,
    readyState:audio?.readyState||0,
    networkState:audio?.networkState||0,
    errorCode:audio?.error?.code??null,
    multiplier:seedChallengeMultiplier,
    pixelationMode:pixelationMode,
    forcedPixelationMode:forcePixelationMode,
    gameDurationMs:GAME_DURATION_MS,
    pixelationResidualHits,
    pixelationResidualNotesRequired:PIXELATION_RESIDUAL_NOTES_REQUIRED,
    pixelationRhythmMisses,
    pixelationRhythmActive:currentStage==="illusions"&&pixelationRhythmFrame!==null,
    pixelationRhythmPendingNotes:Array.from(pixelationRhythmNotes.values()).map(note=>({id:note.id,direction:note.direction,chartIndex:note.chartIndex,hitAt:note.hitAt,hitSongTime:note.hitSongTime,holdMs:note.holdMs||0})),
    pixelationRhythmOnly:pixelationRhythmOnlyRun,
    pixelationRhythmDisplay:"connected-four-pad-grid",
    pixelationRhythmChartIndex,
    pixelationRhythmChartLoaded:Boolean(pixelationRhythmChartSourceNotes.length),
    pixelationRhythmChartSourceLength:pixelationRhythmChartSourceNotes.length,
    pixelationSelectedMode,
    pixelationActiveMode,
    pixelationRhythmChartLoadError,
    pixelationRhythmChartDifficulty,
    pixelationRhythmChartLength:pixelationRhythmChartNotes.length,
    pixelationRhythmChartKeyCount:pixelationRhythmChartKeyCount,
    pixelationRhythmChartFirstNote:pixelationRhythmChartNotes[0]||null,
    pixelationRhythmChartPreview:pixelationRhythmChartNotes.slice(0,16),
    pixelationRhythmChartLastTimeMs:pixelationRhythmChartNotes.at(-1)?.timeMs||0,
    pixelationRhythmAudioDuration:Number(audio?.duration)||0,
    pixelationRhythmChartFitsTrack:Boolean(Number(audio?.duration)>0&&pixelationRhythmChartNotes.at(-1)?.timeMs<=Number(audio.duration)*1000+1500),
    pixelationRhythmHoldNoteCount:pixelationRhythmChartNotes.filter(note=>note.holdMs>0).length,
    pixelationRhythmDirections:PIXELATION_RHYTHM_DIRECTIONS.map(note=>note.id),
    pixelationRhythmOnsetCount,
    pixelationRhythmScore,
    pixelationRhythmCombo,
    pixelationRhythmBestCombo,
    pixelationRhythmBpm:pixelationRhythmMapBpm,
    pixelationRhythmAudioStartSeconds:PIXELATION_RHYTHM_AUDIO_START_SECONDS,
    pixelationRhythmKeys:{a:"left",s:"down",";":"up","'":"right"},
    pixelationFileInputRequired:Boolean(pixelationMode&&files.some(file=>file.customInputFingerprint)),
    layerTwoAtMs:LAYER_TWO_AT_MS,
    currentStage,
    currentChannelIndex,
    currentMatchIndex,
    elapsedMs,
    activeFrequencyTarget:getCurrentFrequencyReference()?.target??null,
    activeFrequencyRangeValue:Number(byId("seedFrequencyRange")?.value??0),
    echoSolvePending,
    channelCount:channels.length,
    fileCount:files.length,
    finalTargetCount:finalTargets.length,
    recallRoundCount:RECALL_LENGTHS.length,
    pixelationPhrase:byId("seedPixelationPhrase")?.textContent||"",
    pixelationVisualizerVisible:!Boolean(byId("seedPixelationStage")?.hidden),
    pixelationVisualizerActive:pixelationVisualizerFrame!==null,
    pixelationSceneVisible:!Boolean(byId("seedPixelationScene")?.hidden),
    pixelationAudioAnalyserActive:Boolean(pixelationAudioAnalyser),
    pixelationBeatDetectorActive:Boolean(pixelationAudioAnalyser&&audio&&!audio.paused),
    pixelationBeatCount,
    pixelationBassEnergy,
    pixelationBeatFlashActive,
    pixelationReducedFlash:overlay?.classList.contains("seed-reduced-flash")||false
  });
  window.terminateSeedProgramForSpread=terminateSeedProgramForSpread;
  window.startSeedProgram=startSeedProgram;
})();