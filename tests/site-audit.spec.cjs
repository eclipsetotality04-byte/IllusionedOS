const { test, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SITE_URL = process.env.SITE_URL || "http://127.0.0.1:4173/";

const testText = points => String.fromCharCode(...points);
const testHimCredential = () => testText([72,73,77]);
const testHimMixedCredential = () => testText([72,105,109]);
const testPrimaryCredential = () => testText([48,120,52,57]);
const testLoopedCredential = () => testText([84,71,57,118,99,71,86,107,88,48,108,115,98,72,86,122,97,87,57,117]);
const testMazePhrase = () => testText([116,104,101,32,108,101,109,110,105,115,99,97,116,101,32,111,110,99,101,32,98,117,114,100,101,110,101,100,32,105,116,115,101,108,102,32,98,121,32,98,101,105,110,103,32,110,101,99,101,115,115,97,114,121]);
const testPuzzleThreeCode = () => testText([53,55,52,49,52,66,52,53,50,48,53,53,53,48,50,48,52,68,52,53,52,68,52,70,53,50,53,57]);
const testSeedRecoveryKey = () => testText([55,51,54,53,54,53,54,52,50,101,54,53,55,56,54,53,50,100,51,48,51,53]);

test.setTimeout(90000);

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(7000);
  page.setDefaultNavigationTimeout(20000);
});

async function enterHim(page) {
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
  await expect(page.locator("#gateScreen")).toBeVisible();
  await page.evaluate(() => {
    window.__primaryDesktopRevealCount=0;
    const originalRevealDesktop=window.revealDesktop;
    window.revealDesktop=function(...args){
      window.__primaryDesktopRevealCount++;
      return originalRevealDesktop.apply(this,args);
    };
  });
  await page.locator("#accessInput").fill(testHimCredential());
  await page.locator("#accessForm button[type='submit']").click();
  await expect(page.locator("#accessError")).toContainText("HIM ADMIN CREDENTIAL ACCEPTED");
  await page.waitForFunction(() => {
    const memory = document.querySelector("#loopedMemoryGame");
    return memory?.classList.contains("active");
  }, { timeout: 15000 });
  const adminState = await page.evaluate(() => ({
    loopedAdminEntry,
    himAdminEntry,
    memoryActive: document.querySelector("#loopedMemoryGame").classList.contains("active"),
    desktopActive: document.querySelector("#loopedDesktop").classList.contains("active"),
    adminSkipHidden: document.querySelector("#loopedMemoryAdminSkip").hidden,
    memoryRequirement: document.querySelector("#loopedMemoryRequirement").textContent,
    bootScreenActive: document.querySelector("#loopedBootScreen").classList.contains("active"),
    primaryDesktopRevealCount: window.__primaryDesktopRevealCount,
    primaryDesktopAudioPaused: document.querySelector("#backgroundAudio").paused,
    testSkipButtonsVisible: Array.from(document.querySelectorAll(".test-skip-button")).every(button=>!button.hidden&&!button.disabled),
    memorySkipVisible: !document.querySelector("#loopedMemoryAdminSkip").hidden
  }));
  console.log("HIM ENTRY STATE", JSON.stringify(adminState));
  if (adminState.adminSkipHidden) {
    throw new Error("HIM memory bypass was not exposed: " + JSON.stringify(adminState));
  }
  if (adminState.primaryDesktopRevealCount !== 0) {
    throw new Error("HIM unexpectedly revealed Desktop 1 before Desktop 2: " + JSON.stringify(adminState));
  }
  if (!adminState.testSkipButtonsVisible || !adminState.memorySkipVisible) {
    throw new Error("HIM-only test controls were not exposed: " + JSON.stringify(adminState));
  }
  await expect(page.locator("#loopedBootScreen")).toBeVisible();
  await expect(page.locator("#loopedMemoryGame")).toBeVisible();
  await expect(page.locator("#loopedMemoryAdminSkip")).toBeVisible();
  await page.locator("#loopedMemoryAdminSkip").click();
  await expect(page.locator("#loopedDesktop")).toHaveClass(/active/, { timeout: 15000 });
  await expect(page.locator("#loopedMemoryGame")).not.toHaveClass(/active/);
}

function watchPageErrors(page) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  return errors;
}

async function launchSeedForTest(page) {
  await enterHim(page);
  await page.locator('#loopedTerminalLauncher').click();
  await page.locator('#loopedTerminalInput').fill('seed.exe');
  await page.locator('#loopedTerminalInput').press('Enter');
  await expect(page.locator('#seedPreflight')).toBeVisible();
  await page.evaluate(() => {window.__seedLaunchRandom=Math.random;Math.random=()=>.5;});
  await page.locator('#seedPreflightProceed').click();
  await page.evaluate(() => {Math.random=window.__seedLaunchRandom;delete window.__seedLaunchRandom;});
  await expect(page.locator('#seedGame')).toBeVisible();
  await page.evaluate(() => {
    const native=performance.now.bind(performance);
    window.__seedTestNativeNow=native;
    window.__seedTestOffset=0;
    Object.defineProperty(performance,"now",{configurable:true,value:()=>native()+window.__seedTestOffset});
  });
}
async function finishSeedFrequencies(page) {
  const submit=async value=>{
    await page.locator('#seedFrequencyRange').evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
    await expect(page.locator('#seedFrequencyCheck')).toBeEnabled({timeout:18000});
    await page.locator('#seedFrequencyCheck').click({force:true});
    const echo=page.locator('#seedEchoProgramWindow');
    if(await echo.count()&&await echo.isVisible()){
      await page.locator('#seedFrequencyRangeDuplicate').evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await expect(page.locator('#seedFrequencyCheckDuplicate')).toBeEnabled({timeout:18000});
      await page.locator('#seedFrequencyCheckDuplicate').click({force:true});await expect(echo).toHaveCount(0);
    }
  };
  const copies=await page.evaluate(()=>window.getSeedSoundtrackState().channelCount>5?2:1);
  for(let copy=0;copy<copies;copy++){
    for(const value of [47,62,39,76,54,83,68,32,71,91])await submit(value);
  }
}

test("static source, IDs, buttons, and local assets are consistent", async () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  assert.deepEqual([...counts].filter(([, count]) => count > 1), [], "duplicate HTML IDs");
  assert.doesNotMatch(html, /id="accessCountdown"[^>]*>26d 00h 00m 00s/, "countdown markup must not ship a stale 26-day display");
  const smileyWebp = fs.readFileSync(path.join(ROOT, "smiley_fail.webp"));
  assert.equal(smileyWebp.toString("ascii",0,4),"RIFF","failure smiley must have a WebP RIFF header");
  assert.equal(smileyWebp.toString("ascii",8,12),"WEBP","failure smiley must have a WebP signature");
  assert.equal(smileyWebp.readUInt32LE(4)+8,smileyWebp.length,"failure smiley WebP must be complete");
  const recoveredImage=fs.readFileSync(path.join(ROOT,"you were here.png"));
  assert.equal(recoveredImage.readUInt8(0),137,"recovered memory image must be a PNG");
  assert.equal(recoveredImage.readUInt32BE(16),766,"recovered memory image width must be preserved");
  assert.equal(recoveredImage.readUInt32BE(20),880,"recovered memory image height must be preserved");

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, "expected one inline application script");
  assert.doesNotThrow(() => new Function(scripts[0][1]), "inline JavaScript must parse");
  const earlyMemorySkipListener = html.indexOf('document.getElementById("loopedMemoryAdminSkip")?.addEventListener');
  const selectorHelperDeclaration = html.indexOf("const $ = id => document.getElementById(id);");
  assert.ok(earlyMemorySkipListener >= 0, "HIM-only memory skip listener must be wired");
  assert.ok(selectorHelperDeclaration > earlyMemorySkipListener, "the early listener must not depend on the later selector helper");
  assert.doesNotMatch(html.slice(earlyMemorySkipListener, selectorHelperDeclaration), /\$\s*\(/, "code before the selector helper must not call the uninitialized $ helper");

  const retroSfx = fs.readFileSync(path.join(ROOT, "retro-sfx.js"), "utf8");
  const seedGame = fs.readFileSync(path.join(ROOT, "seed-game.js"), "utf8");
  const seedStyles = fs.readFileSync(path.join(ROOT, "seed-game.css"), "utf8");
  assert.doesNotThrow(() => new Function(retroSfx), "retro sound engine JavaScript must parse");
  assert.ok(html.includes('<script src="./retro-sfx.js?v=20261210-modern-ui-sfx-01"></script>'), "versioned modern sound engine must load before the application script");
  assert.match(retroSfx, /case "windowOpen"/, "classic window-open sound must be available");
  assert.match(retroSfx, /case "glitchBurst"/, "digital glitch sound must be available");
  assert.match(retroSfx, /case "glitchCrash"/, "crash glitch sound must be available");
  assert.match(retroSfx, /case "criticalBattery":[\s\S]*case "batteryCritical"/, "battery warnings must have separate sound treatments");
  assert.match(retroSfx, /case "recycle1":[\s\S]*case "recycleBin1"/, "Recycle Bin variants must have separate sound treatments");
  assert.match(retroSfx, /function playWoodKnock/, "mechanical UI sounds must have a dedicated wood transient");
  assert.match(retroSfx, /function playMetalStrike/, "metallic system sounds must have a separate synthesis model");
  assert.match(retroSfx, /function playWhoosh/, "navigation effects must have an air-sweep design");
  assert.match(retroSfx, /function playGlitchBurst/, "glitches must use chopped noise textures, not only pitched tones");
  assert.match(retroSfx, /function queueControlSound/, "all prompt controls must have delegated sound coverage");
  assert.match(retroSfx, /function playModernCue/, "modern system sounds use their own synthesis layer");
  assert.match(retroSfx, /const MODERN_CONTROL_ALIASES/, "desktop controls route through modern cues");
  assert.match(retroSfx, /case "countdownTick"/, "countdowns must have a dedicated clock tick");
  assert.match(retroSfx, /function tickCountdown/, "countdown sound helper must deduplicate frequent timer refreshes");
  assert.match(retroSfx, /if\(context&&context\.state==="running"\)playNow\("countdownTick"/, "countdown audio must respect the browser user-gesture gate");
  assert.match(html, /tickCountdown\("access-deadline"/, "access countdown must tick once per changed second");
  assert.match(html, /tickCountdown\("test-key-proceed"/, "Test-Key countdown must tick once per displayed second");
  assert.match(html, /tickCountdown\("puppet-maze-release"/, "Puppet Maze release countdown must tick");
  assert.match(html, /tickCountdown\("puppet-maze-trap-warning"/, "Puppet Maze trap warning countdown must tick");
  assert.match(html, /tickCountdown\("spread-initialization"/, "SPREAD initialization countdown must tick");
  assert.match(seedGame, /tickCountdown\("seed-game-clock"/, "SEED.EXE game clock must tick");
  assert.match(seedGame, /PIXELATION_ARCADE_MESSAGES/, "Pixelation must use its dedicated source-reference messages");
  assert.match(seedGame, /function applyPixelationPresentation\(/, "Pixelation must use its own source-video stage presentation");
  assert.match(seedGame, /PIXELATION_CENSORED_SOUNDTRACK/, "Pixelation must select the CENSORED!! soundtrack");
  assert.doesNotMatch(seedGame, /GOOFY/i, "Pixelation code must not retain Goofy branding");
  assert.doesNotMatch(seedStyles, /seed-goofy-mode|CENSORED/i, "Pixelation styles must not retain Goofy or CENSORED branding");
  assert.match(retroSfx, /case "menuCommand"/, "menu commands must have a dedicated sound");
  assert.match(retroSfx, /case "minimize"/, "minimize must not reuse the close sound");
  assert.match(retroSfx, /case "informationBar"/, "system information prompts need their own cue");
  assert.match(retroSfx, /case "balloon"/, "notification bubbles need their own cue");
  assert.ok(retroSfx.includes("input:not([type=\'range\']),textarea"), "ordinary text and password fields must be included in delegated focus feedback");
  assert.ok(html.includes('id="recyclingBinOverlay" data-sfx="windowClose"'), "modal backdrop dismissal must have window-close feedback");
  assert.ok(html.includes('id="spectrogramOverlay" data-sfx="windowClose"'), "Spectrogram backdrop dismissal must have window-close feedback");
  assert.match(retroSfx, /case "textInput"/, "typed prompt fields must have a separate key-entry sound");
  assert.ok(retroSfx.includes("function queueControlSound(control) {\n    cancelPendingGeneric();"), "silent or overridden controls must cancel any previous generic click");
  assert.match(retroSfx, /let volume = 0\.85/, "system effects should start at a clearly audible level");
  assert.match(retroSfx, /peak\*activeIntensity\*2\.15/, "sound layers should use the normalized output envelope");
  assert.ok(!retroSfx.includes('control.closest("#seedProgramOverlay'), "SEED controls should receive delegated fallback sounds");
  assert.match(retroSfx, /launch\|start\|run\|play/, "launch controls must map to the opening sound family");
  assert.match(retroSfx, /move\|transfer/, "move controls must map to file movement feedback");
  const groupStart = retroSfx.indexOf("const SOUND_GROUPS");
  const groupEnd = retroSfx.indexOf("\n  });", groupStart);
  assert.ok(groupStart >= 0 && groupEnd > groupStart, "sound catalogue groups must be declared");
  const soundGroupBlock = retroSfx.slice(groupStart, groupEnd);
  const advertisedSounds = [...soundGroupBlock.matchAll(/"([^"]+)"/g)].map(match => match[1]);
  const implementedSounds = new Set([...retroSfx.matchAll(/case "([^"]+)":/g)].map(match => match[1]));
  for (const soundName of new Set(advertisedSounds)) {
    assert.ok(implementedSounds.has(soundName), "active catalogue sound needs an implementation: " + soundName);
  }



  assert.match(retroSfx, /case "ting"/, "frequency success ting must be available");
  assert.match(retroSfx, /case "enk"/, "frequency error enkk must be available");
  assert.match(retroSfx, /case "trapWarning"/, "maze trap warning sound must be available");
  assert.match(html, /if\(x===player\.x&&y===player\.y\)continue;/, "trap placement must exclude only the player exact tile");
  assert.match(retroSfx, /case "recallWhite"/, "memory color cues must have distinct sounds");
  assert.match(retroSfx, /const SOUND_GROUPS/, "system sound catalogue must expose grouped families");
  assert.match(retroSfx, /const PLACEHOLDER_SOUNDS/, "unused reference categories must be named placeholders");
  assert.match(retroSfx, /playRingPattern/, "reusable ring patterns must be available");
  assert.match(retroSfx, /playAlarmPattern/, "reusable alarm patterns must be available");
  assert.match(seedGame, /IllusionedSFX\?\.play\("ting"\)/, "correct frequency alignment must play a success sound");
  assert.match(seedGame, /IllusionedSFX\?\.play\("enk"\)/, "incorrect frequency alignment must play an error sound");
  assert.match(seedGame, /IllusionedSFX\?\.play\("fileSuccess"\)/, "correct archive filing must chime");
  assert.match(retroSfx, /case "seedTraceCapture"/, "SEED icon capture has its own synthesized sound");
  assert.match(retroSfx, /case "seedTraceDodge"/, "SEED icon evasion has its own synthesized sound");
  assert.match(seedGame, /SEED_ILLUSION_DODGE_CHANCE = 0\.25/, "SEED icons have a 25 percent dodge chance per capture attempt");
  assert.match(seedGame, /function dodgeSeedIllusionIcon/, "dodging icons make an evasive movement");
  assert.match(seedGame, /function showSeedDodgeNotice/, "dodging icons display a pixel-style DODGE notice");
  assert.match(seedStyles, /\.seed-illusion-dodge-label/, "the DODGE notice uses its own pixel-font overlay");
  assert.match(seedGame, /id="seedIllusionHeading">IT CONTINUES TO SPREAD\.<\/h2>/, "the residual-trace heading uses the updated SEED message");
  assert.match(seedStyles, /\.seed-illusion-status\{[^}]*border:1px solid #0000FF;/, "the residual-trace panel uses the site blue hex border");
  assert.match(seedStyles, /\.seed-illusion-kicker\{margin:0;color:#0000FF;/, "the residual-trace kicker uses pure system blue");
  assert.match(seedStyles, /\.seed-illusion-status h2\{margin:0;color:#0000FF;/, "the residual-trace heading uses pure system blue");
  assert.match(seedStyles, /\.seed-illusion-copy\{margin:0;color:#0000FF;/, "the residual-trace copy uses pure system blue");
  assert.match(seedStyles, /\.seed-illusion-readouts\{[^}]*color:#0000FF;/, "the residual-trace readouts use pure system blue");
  assert.match(seedStyles, /\.seed-illusion-readouts strong\{color:#0000FF;/, "the residual-trace countdown uses pure system blue");
  assert.match(seedGame, /button\.dataset\.sfx="off"/, "icon click sounds are selected after the capture or dodge outcome is known");
  assert.match(seedGame, /IllusionedSFX\?\.play\("seedTraceCapture"/, "successful icon captures play their dedicated sound");
  assert.match(seedGame, /SEED_ILLUSION_SPAWN_INTERVAL_MS = 1000/, "the continuous icon stream uses a readable one-second cadence");
  assert.match(seedGame, /IllusionedSFX\?\.play\("recallComplete"\)/, "completed memory sequence must play a success cue");
  assert.match(seedGame, /function startRecallDisruption\(\)/, "final color recall starts its own disruption effects");
  assert.match(seedGame, /function disruptRecallPanel\(\)/, "the final recall panel periodically moves and glitches");
  assert.match(seedGame, /function scheduleRecallColorSwap\(\)/, "final recall colors are periodically remapped");
  assert.match(seedGame, /handleRecallColor\(recallButton\.dataset\.recallColor\)/, "recall clicks submit the visible color on the pressed button");
  assert.match(seedGame, /const expected=recallDisplaySequence\[recallInput\.length\]/, "recall answers compare against the exact colors shown during playback");
  assert.match(seedGame, /function handleRecallColor\(color\)[\s\S]*?if\(color!==expected\)[\s\S]*?playRecallSequence,850/, "an incorrect input replays the same sequence rather than generating a new one");
  assert.match(seedGame, /let recallRoundColorMap=\{\.\.\.recallColorMap\},recallDisplaySequence=\[\]/, "each round records its displayed color sequence");
  assert.match(seedGame, /function applyRecallColorSwap\(a,b\)[\s\S]*?recallColorMap\[a\]=recallColorMap\[b\][\s\S]*?recallRoundColorMap\[a\]=recallRoundColorMap\[b\][\s\S]*?renderRecallColorMapping\(\)/, "live swaps update both canonical and active-round mappings together");
  assert.match(seedGame, /if\(!recallPlayback\)\{scheduleRecallColorSwap\(\);return;\}/, "color swaps pause during the answer window so the button colors stay stable");
  assert.match(seedGame, /recallDisplaySequence\[index\]=visibleColor/, "each playback cue records the exact visible color shown");
  assert.match(seedGame, /button\.dataset\.recallLogical=logical[\s\S]*?button\.dataset\.recallColor=visible/, "button source slots remain stable while visible colors change");
  assert.doesNotMatch(seedGame, /recallActiveCueLogical/, "a later swap cannot rewrite a cue already shown");
  assert.doesNotMatch(seedGame, /recallPendingColorSwap/, "there is no between-round-only color swap queue");
  assert.match(seedGame, /function awardSeedTraceTimeBonus\(\)[\s\S]*?currentStage!=="illusions"[\s\S]*?Math\.random\(\)>=\.25[\s\S]*?seedTracePendingBonusSeconds\+\+/, "Residual Trace icon clicks have a 25 percent chance to bank one second");
  assert.doesNotMatch(seedGame.match(/function awardSeedTraceTimeBonus\(\)[\s\S]*?\n  }/)?.[0]||"", /startedAt\s*\+=/, "trace rewards must not change the clock before the Layer 2 handoff");
  assert.match(seedGame, /function beginFileSort\(\)[\s\S]*?seedTraceAppliedBonusSeconds\+=seedTracePendingBonusSeconds;\s*seedTracePendingBonusSeconds=0/, "banked seconds are applied when the 2:00 Layer 2 phase begins");
  assert.match(seedGame, /GAME_DURATION_MS\+seedTraceAppliedBonusSeconds\*1000-elapsedMs/, "applied seconds extend the post-handoff countdown");
  assert.match(seedGame, /const delay=1800\+Math\.floor\(Math\.random\(\)\*1000\)/, "recall colors switch every 1.8 to 2.8 seconds while playback is active");
  assert.match(seedGame, /awardSeedTraceTimeBonus\(\);\s*seedIllusionDeadlineAt=/, "the time bonus is rolled for every icon click, including dodges");
  assert.match(seedGame, /const visibleColor=mappedRecallColor\(color\);\s*recallDisplaySequence\[index\]=visibleColor/, "sequence playback stores each color exactly as it appears");
  assert.match(seedStyles, /\.seed-recall-error\.is-disrupted/, "the recall panel has a distinct glitch-disruption state");
  assert.match(seedStyles, /@keyframes seedRecallPanelGlitch/, "the recall panel disruption uses a dedicated glitch animation");

  assert.ok(fs.existsSync(path.join(ROOT, "seed.mp3")), "SEED soundtrack must be present");
  assert.ok(fs.existsSync(path.join(ROOT, "seed2.mp3")), "SEED 2 soundtrack must be present");
  assert.ok(fs.existsSync(path.join(ROOT, "seed3.mp3")), "SEED 3 soundtrack must be present");
  assert.ok(fs.existsSync(path.join(ROOT, "t+pazolite - CENSORED!! (short ver.).mp3")), "Pixelation short-version CENSORED!! soundtrack must be present");
  const requiredAudioAssets = [
    "Heart Beat [SOUND EFFECT].mp3",
    "Boot.mp3",
    "The Weirdos.mp3",
    "METAROOM - GOD RACE (Temptation Stairway OST).mp3",
    "correct.mp3",
    "incorrect.mp3",
    "OminousMusicByKvbii.mp3",
    "fatality.mp3",
    "spread.mp3",
    "roots(seed replacement).mp3",
    "seed.mp3",
    "seed2.mp3",
    "seed3.mp3",
    "t+pazolite - CENSORED!! (short ver.).mp3"
  ];
  for (const audioFile of requiredAudioAssets) {
    assert.ok(fs.existsSync(path.join(ROOT, audioFile)), "required soundtrack/audio asset must be present: " + audioFile);
  }
  assert.match(seedGame, /t%2Bpazolite%20-%20CENSORED%21%21%20%28short%20ver.%29.mp3/, "Pixelation must use the bundled CENSORED!! soundtrack");
  assert.ok(fs.existsSync(path.join(ROOT, "maze-crash-signal.webp")), "the uploaded maze crash transition image must be present");
  assert.doesNotThrow(() => new Function(seedGame), "SEED game JavaScript must parse");
  assert.match(seedGame, /AMBIENT_MESSAGE_INITIAL_DELAY_MS=900/, "ambient SEED messages should appear soon after launch");
  assert.match(seedGame, /AMBIENT_MESSAGE_HOLD_MIN_MS=1900/, "typed messages should not linger too long");
  assert.match(seedGame, /AMBIENT_MESSAGE_GAP_MIN_MS=650/, "the next typed message should start with a shorter pause");
  assert.match(seedGame, /AMBIENT_MESSAGE_HOLD_MIN_MS\+Math\.random\(\)\*AMBIENT_MESSAGE_HOLD_VARIANCE_MS/, "ambient message visibility should use the shorter randomized hold");
  assert.match(seedGame, /AMBIENT_MESSAGE_GAP_MIN_MS\+Math\.random\(\)\*AMBIENT_MESSAGE_GAP_VARIANCE_MS/, "ambient messages should recur on the shorter randomized gap");
  assert.match(seedGame, /character\+\+;node\.textContent=message\.slice\(0,character\)/, "ambient messages must retain their character-by-character typing effect");
  assert.match(seedGame, /\},105\+Math\.random\(\)\*55\);/, "ambient typewriter cadence should remain unchanged");
  assert.ok(html.includes('<script src="./seed-game.js?v=20261211-spread-hardening-04"></script>'), "Pixelation JavaScript must use its current cache version");
  assert.ok(html.includes('<link id="seedGameStyles" rel="stylesheet" href="./seed-game.css?v=20261211-novice-02">'), "Pixelation stylesheet must use its current cache version");
  assert.match(seedGame, /GAME_DURATION_MS-elapsedMs>EARLY_ILLUSION_MIN_REMAINING_MS/, "the icon hunt starts only when the frequency layer ends before 2:00");
  assert.match(seedGame, /SEED_ILLUSION_NO_INPUT_MS = 10000/, "the icon hunt has a ten-second inactivity deadline");
  assert.match(seedGame, /function beginSeedIllusionChallenge/, "early first-layer completion starts the icon hunt");
  assert.match(seedGame, /elapsedMs=Math\.max\(elapsedMs,Math\.min\(GAME_DURATION_MS,performance\.now\(\)-startedAt\)\)/, "the final frequency checks the live clock at the Layer 2 handoff");
  assert.match(seedGame, /tickCountdown\("seed-illusion-idle"/, "icon inactivity uses the shared countdown tick");
  assert.match(seedGame, /function startSeedSortPanelDrift/, "the archive sort panel moves continuously");
  assert.match(seedStyles, /\.seed-window-floating/, "SEED windows move and resize as a unit");
  assert.match(seedGame, /function startSeedPanelMotion/, "SEED windows use the shared bounded motion engine");
  assert.match(seedGame, /seedWindowMotionStates\.has\(panel\)/, "teleports update the active motion state instead of replacing continuous movement");
  assert.match(seedGame, /function teleportSeedPanel\(/, "SEED can teleport a panel while its motion loop remains active");
  assert.match(seedGame, /panel\.dataset\.seedTeleportCount=String\(state\.teleportCount\)/, "SEED panel teleports expose a verifiable event count");
  assert.match(seedGame, /const rangeX=Math\.min\(18,Math\.max\(0,maxX-minX\)\),rangeY=Math\.min\(14,Math\.max\(0,maxY-minY\)\)/, "mobile teleports stay within small viewport-safe offsets");
  assert.match(seedStyles, /seedPanelTeleportFlash/, "SEED teleports use a brief system-glitch flash");
  assert.match(seedStyles, /seed-illusion-icon\[data-glitch="5"\]/, "the six repeating visual variants have individual glitch effects");
  assert.match(seedGame, /variant=index%SEED_ILLUSION_ICON_COUNT/, "the icon glitch variants repeat for the entire timed phase");
  assert.match(seedGame, /SEED_RESIDUAL_ICONS = \[/, "Layer 1 uses the four supplied residual-trace icons");
  assert.match(seedGame, /image\.src=SEED_RESIDUAL_ICONS\[index%SEED_RESIDUAL_ICONS\.length\]/, "residual-trace icons rotate through the four supplied images");
  assert.match(seedStyles, /background:var\(--seed-icon-image\) center\/contain no-repeat/, "glitch ghost layers reuse each mark's own icon image");
  assert.match(seedGame, /seedIllusionSpawnTimer=window\.setInterval\(spawnNextSeedIllusionIcon,SEED_ILLUSION_SPAWN_INTERVAL_MS\)/, "icons keep spawning until the clock reaches 2:00");
  assert.doesNotMatch(seedGame, /completeSeedIllusionChallenge/, "capturing six icons must not end the timed challenge");
  assert.match(seedGame, /currentStage==="waiting"\|\|currentStage==="illusions"\)beginFileSort/, "the Layer 2 hand-off must stop icon spawning and clear remaining icons");
  assert.match(seedGame, /byId\("seedProgramWindow"\)\.hidden=false;\n    byId\("seedIllusionChallenge"\)\.hidden=true;\n    byId\("seedPreflight"\)\.hidden=false;/, "SEED retry must restore the parent program window before showing pre-flight");
  assert.match(html, /seedIllusionFailurePending/, "the maze retry route recognizes icon-hunt failures");
  assert.match(seedGame, /const BASE_LAYER_TWO_AT_MS = 90000/, "normal SEED Layer 2 begins at 1:30");
  assert.match(seedGame, /LAYER_TWO_AT_MS=pixelationMode\?450000:BASE_LAYER_TWO_AT_MS\*seedChallengeMultiplier/, "Pixelation uses its 7:30 hand-off while standard SEED keeps its own timing");
  assert.match(seedGame, /if\(pixelationMode\)\{\s*spawnCorruptionPixels\(layer\);\s*pixelTimer=window\.setInterval/, "Pixelation background uses sparse square fragments");
  assert.match(seedGame, /const wordRate=layer===1\?2600:1050,pixelRate=layer===1\?1800:1450/, "standard SEED keeps its original ambient cadence");
  assert.match(seedStyles, /seedLayerOneGlitch 3\.8s/, "SEED Layer 1 uses the slower SPREAD-style glitch");
  assert.match(seedStyles, /seedLayerTwoGlitch 1\.65s/, "SEED Layer 2 uses the stronger SPREAD-style glitch");
  assert.match(seedGame, /INTERFERENCE_INTERVAL_MS = 20000/, "SEED progress interference must recur every 20 seconds");
  assert.match(seedGame, /BACKGROUND_SPREAD_LAYER_THREE_AT_MS = GAME_DURATION_MS - 30000/, "SEED Layer 3 must begin in the final 30 seconds");
  assert.match(seedGame, /BACKGROUND_SPREAD_LAYER_FOUR_AT_MS = GAME_DURATION_MS - 10000/, "SEED Layer 4 must begin in the final 10 seconds");
  assert.match(seedGame, /function failSortingGame/, "An incorrect archive destination must trigger the maze-style failure");
  assert.match(seedGame, /showSpreadFinalScreen\(\)/, "SEED timeout must use SPREAD's final message screen");
  assert.match(seedStyles, /body\.spread-phase-four #seedProgramOverlay/, "SEED Layer 4 must use a stronger final visual treatment");
  assert.match(seedGame, /function buildSessionFiles/, "SEED archive contents must be randomized for each run");
  assert.match(seedGame, /function startSeedBackgroundSpread/, "SEED must launch the bounded SPREAD background sequence");
  assert.match(seedGame, /spawnSpreadGlobalPixelBits\(backgroundSpreadLayer\)/, "SEED background must reuse SPREAD pixel effects");
  assert.match(seedStyles, /\.seed-frequency-wave/, "SEED frequency tuners must render animated waveforms");
  assert.match(seedStyles, /max-height:84dvh;width:min\(92vw,820px\)/, "SEED panel should retain room to reposition on mobile");

  const buttons = [...html.matchAll(/<button\b([^>]*)>/gi)];
  const missingTypes = buttons.filter(match => !/\btype\s*=/.test(match[1]));
  assert.equal(missingTypes.length, 0, "every button must declare its type");
  assert.match(html, /IllusionedSFX\?\.play\("logOn"\)/, "successful authorization must use the log-on cue");
  assert.match(html, /IllusionedSFX\?\.play\("recycle1"\)/, "Recycle Bin empty must use the recycle cue");
  assert.match(html, /IllusionedSFX\?\.play\("recycle2"\)/, "Recycle Bin restore must use the recycle restore cue");
  assert.match(html, /IllusionedSFX\?\.playUi\("restore"\)/, "maze restore must use the dedicated restore cue");
  assert.match(html, /IllusionedSFX\?\.play\("hardwareConnect"\)/, "decoded local audio must confirm device connection");
  assert.match(html, /IllusionedSFX\?\.play\("hardwareFail"\)/, "audio decode failure must use a device-failure cue");
  assert.match(html, /IllusionedSFX\?\.play\("informationBar"\)/, "SPREAD permission prompt must use the information-bar sound");
  assert.match(html, /IllusionedSFX\?\.play\("balloon"\)/, "converted Puppet choice must use a balloon notification sound");
  assert.match(seedGame, /recallInput\.length===recallSequence\.length\?"recallInput":"puzzlePartial"/, "partial recall progress must use its own sound");
  assert.match(html, /IllusionedSFX\?\.play\("exclamation"\)/, "native validation alerts must have audible feedback");
  assert.match(retroSfx, /control\.matches\("#recyclingBinLauncher,#loopedRecyclingBinLauncher"\)\)return "recycleBin1"/, "both Recycling Bin launchers must use the distinct open cue");
  assert.match(retroSfx, /case "recycleBin1":[\s\S]*?playWhoosh/, "Recycle Bin open cue must differ from empty/restore");
  assert.match(retroSfx, /return "modernMenuCommand"/, "start menu actions must use the modern menu-command feedback");
  assert.match(retroSfx, /return "modernWindowMinimize"/, "minimize actions must have distinct modern feedback");
  assert.match(retroSfx, /return "modernUnlock"/, "unlock controls must use the modern unlock sound");
  assert.ok(retroSfx.indexOf('if(type==="checkbox"||type==="radio")') < retroSfx.indexOf('if(tag==="input"||tag==="textarea")'), "toggle controls must be classified before generic text inputs");

  assert.match(html, /IllusionedSFX\?\.play\("puppetChoiceGlitch"/, "NO to YES transition must play its dedicated glitch sound");
  assert.match(html, /IllusionedSFX\?\.play\("puppetChoiceResolve"/, "YES reveal must play its resolving cue");
  assert.match(html, /function showPuppetMazeFailureImage[\s\S]*?Math\.random\(\)>=0\.5/, "maze failures have an even chance to show the uploaded corrupted image");
  assert.match(html, /is-corrupting[\s\S]*?puppetNoGlitch/, "the uploaded maze image reuses the NO-choice corruption glitch");
  assert.match(html, /is-resolving[\s\S]*?puppetYesBlueGlitch/, "the uploaded image resolves into the smiley with the YES glitch");
  assert.match(retroSfx, /case "puppetChoiceGlitch"/, "choice corruption sound must be registered");
  assert.match(retroSfx, /case "puppetChoiceResolve"/, "choice resolution sound must be registered");
  assert.match(html, /id="loopedTerminalActionBar"/, "command terminal must have a dedicated override action strip");
  assert.ok(html.includes("min-height:48px"), "mobile override must have a finger-sized touch target");
  assert.doesNotMatch(html, /audioFallback|audio-fallback|ENABLE AUDIO/, "audio fallback prompt must not be present");
  assert.doesNotMatch(html, /<audio\b[^>]*preload="none"/i, "site audio must use eager preload");
  assert.match(html, /<canvas id="puppetMazeCanvas"\s+width="352"\s+height="352"/, "maze canvas ID must remain a standalone HTML attribute");

  const localRefs = new Set();
  for (const match of html.matchAll(/(?:src|href)=["']\.\/([^"']+)["']/g)) {
    localRefs.add(decodeURIComponent(match[1].split("?")[0]));
  }
  for (const asset of localRefs) {
    assert.ok(fs.existsSync(path.join(ROOT, asset)), "missing local asset: " + asset);
  }

  for (const attribute of ["for", "aria-labelledby", "aria-describedby", "aria-controls"]) {
    const missing = new Set();
    for (const match of html.matchAll(new RegExp("\\b" + attribute + "=[\\\"']([^\\\"']+)[\\\"']", "g"))) {
      for (const referencedId of match[1].split(/\s+/)) {
        if (referencedId && !counts.has(referencedId)) missing.add(referencedId);
      }
    }
    assert.deepEqual([...missing], [], "unresolved " + attribute + " references");
  }

  const registry = html.match(/const LOOPED_APP_WINDOW_IDS = \[([\s\S]*?)\];/);
  assert.ok(registry, "Desktop 2 focus registry must exist");
  assert.match(registry[1], /loopedEventViewerWindow/, "Event Viewer must be in the focus registry");
  assert.match(scripts[0][1], /Number\.isFinite\(requested\)\?requested:5000/, "zero-second maze preview must not restart");
});



test("access terminal countdown initializes and updates every second", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
  const countdown = page.locator("#accessCountdown");
  await expect(countdown).toBeVisible();
  await expect(countdown).not.toHaveText("26d 00h 00m 00s");
  const first = await countdown.textContent();
  await page.waitForTimeout(1200);
  const second = await countdown.textContent();
  expect(second).not.toBe(first);
  expect(second).toMatch(/^\d{2}d\s+\d{2}h\s+\d{2}m\s+\d{2}s$/);
  expect(errors).toEqual([]);
});

test("all three access terminal credentials authorize and the maze canvas remains correctly identified", async ({ browser }) => {
  const credentials = [
    { code: testHimMixedCredential(), expected: "HIM ADMIN CREDENTIAL ACCEPTED" },
    { code: testPrimaryCredential(), expected: "ACCESS GRANTED" },
    { code: testLoopedCredential(), expected: "SECONDARY DESKTOP CREDENTIAL ACCEPTED" }
  ];
  for (const credential of credentials) {
    const page = await browser.newPage();
    const errors = watchPageErrors(page);
    await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
    await expect(page.locator("#gateScreen")).toBeVisible();
    const canvasState = await page.evaluate(() => {
      const canvas = document.getElementById("puppetMazeCanvas");
      return {
        present: canvas instanceof HTMLCanvasElement,
        contextAvailable: Boolean(canvas && canvas.getContext("2d")),
        id: canvas?.id || null
      };
    });
    expect(canvasState).toEqual({present:true,contextAvailable:true,id:"puppetMazeCanvas"});

    await page.locator("#accessInput").fill(credential.code);
    await page.locator("#accessForm button[type='submit']").click();
    await expect(page.locator("#accessError")).toContainText(credential.expected);
    await expect(page.locator("#gateScreen")).toHaveCSS("display","none");
    const startup = await page.evaluate(() => ({
      bootStarted,
      sessionEnded,
      himAdminEntry,
      secondaryEntry: startupSecondaryEntry,
      bootDisplay: document.querySelector("#bootScreen").style.display,
      payloadDisplay: document.querySelector("#payloadScreen").style.display
    }));
    expect(startup.bootStarted).toBe(true);
    expect(startup.sessionEnded).toBe(false);
    if (credential.code.toUpperCase() === testHimCredential()) {
      expect(startup.himAdminEntry).toBe(true);
      expect(startup.bootDisplay).toBe("none");
      expect(startup.payloadDisplay).toBe("block");
    } else {
      expect(startup.bootDisplay).toBe("flex");
      expect(startup.himAdminEntry).toBe(false);
      expect(startup.secondaryEntry).toBe(
        credential.code === testLoopedCredential() ? "desktop" : null
      );
    }
    expect(errors).toEqual([]);
    await page.close();
  }
});


test("all audio assets preload immediately and blocked autoplay never creates a prompt", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  const state = await page.evaluate(() => ({
    audioPromptExists: !!document.querySelector("#audioFallback"),
    audioElements: [...document.querySelectorAll("audio[src]")].map(audio => ({
      id:audio.id,preload:audio.preload
    })),
    warmupStarted:audioAssetsWarmupStarted,
    spreadPreload:spreadCorruptionAudio.preload,
    puzzle3WarmupStarted:!!puzzle3AudioBytesPromise
  }));
  expect(state.audioPromptExists).toBe(false);
  expect(state.audioElements.length).toBeGreaterThanOrEqual(7);
  expect(state.audioElements.every(audio => audio.preload === "auto")).toBe(true);
  expect(state.warmupStarted).toBe(true);
  expect(state.spreadPreload).toBe("auto");
  expect(state.puzzle3WarmupStarted).toBe(true);
  await page.evaluate(() => {
    const audio=document.querySelector("#loopedThemeAudio");
    audio.play=()=>Promise.reject(new DOMException("Autoplay blocked","NotAllowedError"));
    safePlay(audio,"Browser audio rejection regression");
  });
  await expect(page.locator("#audioFallback")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("test skip controls are hidden and cannot be activated without HIM", async ({ page }) => {
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  const initial=await page.evaluate(()=>({
    buttons:Array.from(document.querySelectorAll(".test-skip-button")).map(button=>button.hidden),
    memorySkipHidden:document.querySelector("#loopedMemoryAdminSkip").hidden,
    him:himAdminEntry
  }));
  expect(initial.him).toBe(false);
  expect(initial.buttons).toEqual([true,true,true]);
  expect(initial.memorySkipHidden).toBe(true);
  const state=await page.evaluate(()=>{
    ["skipNodeCredentials","skipMessageRetrieval","skipSecurePuzzles","loopedMemoryAdminSkip"].forEach(id=>{
      const button=document.getElementById(id);
      button.hidden=false;button.disabled=false;button.click();
    });
    return {
      him:himAdminEntry,
      nodeAccepted:nodeCredentialsAccepted,
      messageAccepted:messageRetrievalAccepted,
      puzzlesSolved:securePuzzleSolved,
      buttonsHidden:Array.from(document.querySelectorAll(".test-skip-button")).every(button=>button.hidden&&button.disabled),
      memoryHidden:document.querySelector("#loopedMemoryAdminSkip").hidden
    };
  });
  expect(state.him).toBe(false);
  expect(state.nodeAccepted).toBe(false);
  expect(state.messageAccepted).toBe(false);
  expect(Object.values(state.puzzlesSolved).every(value=>!value)).toBe(true);
  expect(state.buttonsHidden).toBe(true);
  expect(state.memoryHidden).toBe(true);
});

test("standard authorization and Desktop 1 firmware boot", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
  await expect(page.locator("#gateScreen")).toBeVisible();
  await page.locator("#accessInput").fill(testPrimaryCredential());
  await page.locator("#accessForm button[type='submit']").click();
  await expect(page.locator("#accessError")).toContainText("ACCESS GRANTED");
  await expect(page.locator("#bootScreen")).toHaveCSS("display", "flex");
  await expect(page.locator("#payloadScreen")).toHaveCSS("display", "none");
  await page.waitForFunction(() => document.querySelector("#payloadScreen").style.display === "block", null, { timeout: 25000 });
  await expect(page.locator("#bootScreen")).toHaveCSS("display", "none");
  await expect(page.locator("#payloadScreen")).toHaveCSS("display", "block");
  await expect(page.locator("#returnToLoopedDesktop")).toBeHidden();
  const timerState = await page.evaluate(() => ({ ended: sessionEnded, paused: sessionTimerPaused, startedAt: sessionTimerStartedAt }));
  expect(timerState.ended).toBe(false);
  expect(timerState.paused).toBe(false);
  expect(timerState.startedAt).not.toBeNull();
  expect(errors).toEqual([]);
});


test("HIM Verify Worthiness override stays visible and tappable on mobile", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = watchPageErrors(page);
  try {
    await enterHim(page);
    await page.evaluate(() => openLoopedApp("terminal"));
    await expect(page.locator("#loopedTerminalWindow")).toHaveClass(/active/);
    await page.locator("#loopedTerminalInput").fill("Verify Worthiness");
    await page.locator("#loopedTerminalInput").press("Enter");
    await expect(page.locator("#loopedHimWorthinessOverride")).toBeVisible();

    const buttonGeometry = await page.locator("#loopedHimWorthinessOverride").evaluate(button => {
      const rect = button.getBoundingClientRect();
      const actionBar = document.querySelector("#loopedTerminalActionBar");
      const output = document.querySelector("#loopedTerminalOutput");
      return {
        width: rect.width,
        height: rect.height,
        top: rect.top,
        bottom: rect.bottom,
        viewportHeight: window.innerHeight,
        actionBarVisible: !actionBar.hidden,
        buttonOutsideOutput: !output.contains(button),
        pointerEvents: getComputedStyle(button).pointerEvents,
        touchAction: getComputedStyle(button).touchAction
      };
    });
    expect(buttonGeometry.width).toBeGreaterThan(250);
    expect(buttonGeometry.height).toBeGreaterThanOrEqual(44);
    expect(buttonGeometry.top).toBeGreaterThanOrEqual(0);
    expect(buttonGeometry.bottom).toBeLessThanOrEqual(buttonGeometry.viewportHeight + 2);
    expect(buttonGeometry.actionBarVisible).toBe(true);
    expect(buttonGeometry.buttonOutsideOutput).toBe(true);
    expect(buttonGeometry.pointerEvents).not.toBe("none");
    expect(buttonGeometry.touchAction).toBe("manipulation");

    await expect(page.locator("#testKeyOverlay")).toBeHidden();
    await page.locator("#loopedHimWorthinessOverride").tap();
    await expect(page.locator("#testKeyOverlay")).toBeVisible();
    await expect(page.locator("#testKeyWindow")).toHaveClass(/is-minimized/);
    await expect(page.locator("#testKeyTitleText")).toHaveAttribute("data-glitch","Test-Key");
    await expect(page.locator("#testKeyTitle img")).toHaveAttribute("src","./Locked.png");
    const testKeyBar = await page.locator("#testKeyWindow").evaluate(panel => {
      const rect=panel.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
      const image=panel.querySelector("img");
      return {
        width:rect.width,height:rect.height,bottom:rect.bottom,viewportHeight:innerHeight,
        hitTarget:Boolean(hit&&(hit===panel||panel.contains(hit))),
        pointerEvents:getComputedStyle(panel).pointerEvents,
        lockLoaded:image.complete&&image.naturalWidth>0
      };
    });
    expect(testKeyBar.width).toBeGreaterThan(200);
    expect(testKeyBar.height).toBeGreaterThanOrEqual(29);
    expect(testKeyBar.bottom).toBeLessThanOrEqual(testKeyBar.viewportHeight);
    expect(testKeyBar.hitTarget).toBe(true);
    expect(testKeyBar.pointerEvents).not.toBe("none");
    expect(testKeyBar.lockLoaded).toBe(true);
    await page.locator("#testKeyMaximize").tap();
    await expect(page.locator("#testKeyWindow")).not.toHaveClass(/is-minimized/);
    await expect(page.locator("#puppetPathYesAnswer1")).toBeVisible();
    await expect(page.locator("#puppetPathYesAnswer2")).toBeVisible();
    await expect(page.locator("#puppetPathMazeAnswer")).toHaveCount(0);
    await expect(page.locator("#puppetPathAnswerSection .secure-board-answer")).toHaveCount(2);
    await expect(page.locator("label[for='puppetPathYesAnswer1']")).toHaveAttribute("data-glitch","KEY #1 :");
    await expect(page.locator("label[for='puppetPathYesAnswer2']")).toHaveAttribute("data-glitch","KEY #2 :");
    await expect(page.locator("#puppetPathYesAnswer1")).toHaveAttribute("placeholder","ENTER KEY #1");
    await expect(page.locator("#puppetPathYesAnswer2")).toHaveAttribute("placeholder","ENTER KEY #2");
    await page.locator("#puppetPathYesAnswer1").fill("FIRST KEY VALUE");
    await page.locator("#puppetPathYesAnswer2").fill("not the maze answer");
    await page.evaluate(() => {
      puppetMazeHexAnswerValue=String.fromCharCode(...[116,104,101,32,108,101,109,110,105,115,99,97,116,101,32,111,110,99,101,32,98,117,114,100,101,110,101,100,32,105,116,115,101,108,102,32,98,121,32,98,101,105,110,103,32,110,101,99,101,115,115,97,114,121]);
      updateTestKeyCompletion();
    });
    await expect(page.locator("#puppetPathAnswerStatus")).toBeHidden();
    await expect(page.locator("#testKeyProceedControls")).toBeHidden();
    const meetingDateSamples = await page.evaluate(() => ({
      decemberEight: formatMeetingNoteDate(new Date("2026-12-08T04:00:00.000Z")).toUpperCase(),
      decemberNine: formatMeetingNoteDate(new Date("2026-12-09T04:00:00.000Z")).toUpperCase()
    }));
    expect(meetingDateSamples).toEqual({
      decemberEight: "DECEMBER 20, 2026",
      decemberNine: "DECEMBER 21, 2026"
    });
    await page.evaluate(recoveryKey => {
      const keyOne = document.querySelector("#puppetPathYesAnswer1");
      keyOne.value = recoveryKey;
      keyOne.defaultValue = recoveryKey;
      keyOne.setAttribute("value", recoveryKey);
    }, testSeedRecoveryKey());
    await page.locator("#puppetPathYesAnswer2").fill(testMazePhrase());
    const expectedMeetingNotice = await page.evaluate(() => getTestKeyResultsAnnouncement());
    await expect(page.locator("#puppetPathAnswerStatus")).toHaveText(expectedMeetingNotice);
    await page.evaluate(() => updateTestKeyMeetingNotice(new Date("2026-12-08T04:00:00.000Z")));
    await expect(page.locator("#puppetPathAnswerStatus")).toHaveText("TEST RESULTS WILL BE PUSHED OUT IN DECEMBER 20, 2026");
    await page.evaluate(() => updateTestKeyMeetingNotice(new Date("2026-12-09T04:00:00.000Z")));
    await expect(page.locator("#puppetPathAnswerStatus")).toHaveText("TEST RESULTS WILL BE PUSHED OUT IN DECEMBER 21, 2026");
    await page.evaluate(() => updateTestKeyMeetingNotice(new Date()));
    await expect(page.locator("#testKeyCountdownBadge")).toHaveText("01:00");
    await expect(page.locator("#testKeyProceedButton")).toBeEnabled();
    await page.evaluate(() => {
      testKeyProceedDeadline=Date.now()+900;
      updateTestKeyProceedCountdown();
    });
    await expect(page.locator("#testKeyCountdownBadge")).toHaveText("00:01");
    await expect(page.locator("#testKeyCountdownBadge")).toHaveText("00:00",{timeout:3000});
    await expect(page.locator("#testKeyProceedButton")).toBeDisabled();
    await expect(page.locator("#testKeyProceedButton")).toHaveText("EXPIRED");
    await page.evaluate(() => updateTestKeyMeetingNotice(new Date("2026-12-09T04:00:00.000Z")));
    await expect(page.locator("#puppetPathAnswerStatus")).toHaveText("TEST RESULTS WILL BE PUSHED OUT IN DECEMBER 21, 2026");
    await page.locator("#puppetPathYesAnswer2").fill("temporary mismatch");
    await expect(page.locator("#testKeyProceedControls")).toBeHidden();
    await page.locator("#puppetPathYesAnswer2").fill(testMazePhrase());
    await expect(page.locator("#testKeyProceedButton")).toBeEnabled();
    await expect(page.locator("#testKeyCountdownBadge")).toHaveText("01:00");
    await page.locator("#testKeyProceedButton").tap();
    await expect(page.locator("#testKeyProceedButton")).toHaveText("PROCEEDED");
    await expect(page.locator("#testKeyCountdownBadge")).toHaveText("ACCEPTED");
    await expect(page.locator("#testKeyWindow")).toHaveClass(/is-minimized/);
    const glitchCheck = await page.evaluate(() => {
      const targets = [
        document.querySelector("#testKeyTitleText"),
        document.querySelector("#puppetPathAnswerHeading"),
        document.querySelector("label[for='puppetPathYesAnswer1']"),
        document.querySelector("label[for='puppetPathYesAnswer2']"),
      ];
      const originalRandom = Math.random;
      Math.random = () => 0;
      try { scrambleSecureBoardLabels(); }
      finally { Math.random = originalRandom; }
      return targets.map(element => ({
        hasSecureBoardGlitchClass: element.classList.contains("secure-glitch"),
        sourceText: element.dataset.glitch,
        scrambled: element.textContent !== element.dataset.glitch
      }));
    });
    expect(glitchCheck.every(item => item.hasSecureBoardGlitchClass && item.sourceText && item.scrambled)).toBe(true);
    await page.locator("#testKeyMinimize").tap();
    await expect(page.locator("#testKeyWindow")).toHaveClass(/is-minimized/);
    await expect(page.locator("#puppetChoiceOverlay")).toBeVisible();
    await expect(page.locator("#puppetTerminalOverlay")).toBeHidden();
    await expect(page.locator("#puppetChoiceWindow")).toBeVisible();
    await expect(page.locator("#loopedHimWorthinessOverride")).toHaveCount(0);

    const choiceHitTest = await page.locator("#puppetChoiceWindow").evaluate(windowElement => {
      const rect = windowElement.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x,y);
      return {
        visible: rect.width > 0 && rect.height > 0,
        topmost: !!hit && (hit === windowElement || windowElement.contains(hit)),
        terminalHidden: document.querySelector("#puppetTerminalOverlay").hidden,
        overlayZ: Number(getComputedStyle(document.querySelector("#puppetChoiceOverlay")).zIndex)
      };
    });
    expect(choiceHitTest.visible).toBe(true);
    expect(choiceHitTest.topmost).toBe(true);
    expect(choiceHitTest.terminalHidden).toBe(true);
    expect(choiceHitTest.overlayZ).toBeGreaterThan(2147482001);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});

test("Test-Key participates in all SPREAD corruption phases", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  const spreadState = await page.evaluate(() => {
    openTestKeyPanel();
    const panel = document.querySelector("#testKeyWindow");
    const lock = document.querySelector("#testKeyTitle .test-key-lock-icon");
    const phases = [
      ["one","spreadPhaseOneGlitch",1],
      ["two","spreadPhaseTwoGlitch",2],
      ["three","spreadPhaseThreeGlitch",3],
      ["four","spreadPhaseFourGlitch",4]
    ];
    const animations = [];
    for (const [name,expectedName,phase] of phases) {
      document.body.classList.remove("spread-phase-one","spread-phase-two","spread-phase-three","spread-phase-four");
      document.body.classList.add("spread-phase-"+name);
      applySpreadPhaseToTestKey(phase);
      animations.push({
        phase,
        expected:expectedName,
        actual:getComputedStyle(panel).animationName,
        dataPhase:panel.dataset.spreadPhase
      });
    }
    const damage = {
      lockChanged:lock.getAttribute("src").endsWith("/illusionaryicon.png") || lock.getAttribute("src")==="./illusionaryicon.png",
      disabledAnswerFields:[
        document.querySelector("#puppetPathYesAnswer1").disabled,
        document.querySelector("#puppetPathYesAnswer2").disabled
      ],
      spreadOverlayAboveTestKey:(() => {
        const overlay=ensureSpreadOverlay();
        overlay.classList.add("spread-lockdown");
        return Number(getComputedStyle(overlay).zIndex)>Number(getComputedStyle(document.querySelector("#testKeyOverlay")).zIndex) &&
          getComputedStyle(overlay).pointerEvents==="auto";
      })()
    };
    document.body.classList.remove("spread-phase-one","spread-phase-two","spread-phase-three","spread-phase-four");
    const original=lock.dataset.spreadOriginalSrc;
    if(original)lock.setAttribute("src",original);
    lock.classList.remove("spread-icon-infected");
    delete lock.dataset.spreadOriginalSrc;
    delete lock.dataset.spreadConverted;
    document.querySelectorAll("#testKeyWindow input").forEach(input=>{
      input.disabled=false;
      input.classList.remove("spread-app-disabled");
      input.removeAttribute("aria-disabled");
    });
    panel.classList.remove("spread-exposed");
    panel.removeAttribute("data-spread-phase");
    const overlay=document.querySelector("#spreadCorruptionOverlay");
    if(overlay)overlay.remove();
    return {animations,damage};
  });
  expect(spreadState.animations.every(item=>item.actual===item.expected&&item.dataPhase===String(item.phase))).toBe(true);
  expect(spreadState.damage.lockChanged).toBe(true);
  expect(spreadState.damage.disabledAnswerFields).toEqual([true,true]);
  expect(spreadState.damage.spreadOverlayAboveTestKey).toBe(true);
  expect(errors).toEqual([]);
});

test("Test-Key closes and stops its countdown when the five-minute session terminates", async ({ page }) => {
  await enterHim(page);
  const state=await page.evaluate(() => {
    openTestKeyPanel();
    testKeyProceedState="window";
    testKeyProceedDeadline=Date.now()+60000;
    testKeyProceedInterval=window.setInterval(()=>{},250);
    const fiveMinuteSession=SESSION_DURATION_MS;
    terminateSession();
    return {
      fiveMinuteSession,
      overlayActive:document.querySelector("#testKeyOverlay").classList.contains("active"),
      ariaHidden:document.querySelector("#testKeyOverlay").getAttribute("aria-hidden"),
      intervalStopped:testKeyProceedInterval===null,
      state:testKeyProceedState,
      terminationVisible:document.querySelector("#terminationScreen").classList.contains("active")
    };
  });
  expect(state).toEqual({
    fiveMinuteSession:300000,
    overlayActive:false,
    ariaHidden:"true",
    intervalStopped:true,
    state:"session-terminated",
    terminationVisible:true
  });
});

test("SPREAD final screen closes Test-Key and clears its pending countdown", async ({ page }) => {
  await enterHim(page);
  const state=await page.evaluate(() => {
    openTestKeyPanel();
    testKeyProceedState="window";
    testKeyProceedDeadline=Date.now()+60000;
    testKeyProceedInterval=window.setInterval(()=>{},250);
    showSpreadFinalScreen();
    return {
      overlayActive:document.querySelector("#testKeyOverlay").classList.contains("active"),
      ariaHidden:document.querySelector("#testKeyOverlay").getAttribute("aria-hidden"),
      intervalStopped:testKeyProceedInterval===null,
      state:testKeyProceedState,
      finalScreenPresent:Boolean(document.querySelector("#spreadFinalScreen"))
    };
  });
  expect(state).toEqual({
    overlayActive:false,
    ariaHidden:"true",
    intervalStopped:true,
    state:"spread-finished",
    finalScreenPresent:true
  });
});

test("HIM enters Desktop 2 directly and desktop soundtracks switch cleanly on return", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  const secondary=await page.evaluate(()=>{
    const primary=document.querySelector("#backgroundAudio");
    const looped=document.querySelector("#loopedThemeAudio");
    return {
      desktop2Active:document.querySelector("#loopedDesktop").classList.contains("active"),
      primaryRevealCount:window.__primaryDesktopRevealCount,
      primaryPaused:primary.paused,
      primaryMuted:primary.muted,
      secondaryPaused:looped.paused,
      secondaryMuted:looped.muted,
      secondaryLoop:looped.loop,
      secondarySrc:looped.currentSrc||looped.src,
      secondaryTime:looped.currentTime,
      secondaryError:looped.error?.code??null
    };
  });
  expect(secondary.desktop2Active).toBe(true);
  expect(secondary.primaryRevealCount).toBe(0);
  expect(secondary.primaryPaused).toBe(true);
  expect(secondary.secondaryPaused).toBe(false);
  expect(secondary.secondaryMuted).toBe(false);
  expect(secondary.secondaryLoop).toBe(true);
  expect(secondary.secondarySrc).toContain("METAROOM");
  expect(secondary.secondaryTime).toBeGreaterThan(0);
  expect(secondary.secondaryError).toBeNull();
  await page.evaluate(()=>document.body.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true})));
  expect(await page.locator("#loopedThemeAudio").evaluate(audio=>audio.muted)).toBe(false);

  await page.locator("#loopedReturn").click();
  await expect(page.locator("#loopedDesktop")).not.toHaveClass(/active/);
  await page.waitForFunction(()=>{
    const primary=document.querySelector("#backgroundAudio");
    const secondary=document.querySelector("#loopedThemeAudio");
    return !primary.paused&&!primary.muted&&primary.loop&&secondary.paused;
  },null,{timeout:10000});
  await page.evaluate(()=>document.body.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true})));
  expect(await page.locator("#backgroundAudio").evaluate(audio=>audio.muted)).toBe(false);
  await page.locator("#returnToLoopedDesktop").click();
  await expect(page.locator("#loopedDesktop")).toHaveClass(/active/);
  await page.waitForFunction(()=>{
    const primary=document.querySelector("#backgroundAudio");
    const secondary=document.querySelector("#loopedThemeAudio");
    return primary.paused&&!secondary.paused&&!secondary.muted&&secondary.loop;
  },null,{timeout:10000});
  expect(errors).toEqual([]);
});

test("HIM entry, Desktop 2 apps, focus, minimize, and return continuity", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);

  await page.locator("#loopedTerminalLauncher").click();
  await expect(page.locator("#loopedTerminalWindow")).toHaveClass(/active/);
  await page.locator("#loopedTerminalInput").fill("sysinfo");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#loopedTerminalOutput")).toContainText("UPTIME");

  await page.locator("#loopedLogsLauncher").click();
  await expect(page.locator("#loopedLogsWindow")).toHaveClass(/active/);
  await page.locator("#loopedEventViewerLauncher").click();
  const eventWindow = page.locator("#loopedEventViewerWindow");
  await expect(eventWindow).toHaveClass(/active/);
  await page.locator("#loopedEventViewerWindow .looped-app-bar > span").click();
  await expect(eventWindow).toHaveClass(/is-front/);
  const eventZ = Number(await eventWindow.evaluate(element => getComputedStyle(element).zIndex));
  expect(eventZ).toBeGreaterThan(10);

  await page.locator("#loopedMinimizeAll").click();
  await expect(page.locator("#loopedTerminalWindow")).toHaveClass(/is-minimized/);
  await expect(page.locator("#loopedLogsWindow")).toHaveClass(/is-minimized/);
  await expect(eventWindow).toHaveClass(/is-minimized/);

  await page.locator("#loopedTaskbarOpenWindows button").filter({ hasText: "EVENT VIEWER" }).click();
  await expect(eventWindow).not.toHaveClass(/is-minimized/);
  await expect(eventWindow).toHaveClass(/is-front/);
  await page.locator('[data-looped-close="loopedEventViewerWindow"]').click();
  await expect(eventWindow).not.toHaveClass(/active/);

  await page.locator("#loopedReturn").click();
  await expect(page.locator("#loopedDesktop")).not.toHaveClass(/active/);
  await expect(page.locator("#returnToLoopedDesktop")).toBeVisible();
  await page.locator("#returnToLoopedDesktop").click();
  await expect(page.locator("#loopedDesktop")).toHaveClass(/active/);
  await expect(page.locator("#loopedEventViewerOutput")).toContainText("SESSION 02 // EVENT CAPTURE RESUMED");
  expect(errors).toEqual([]);
});

test("Desktop 1 windows, Spectrogram, credentials, Secure Board, and folder controls", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedReturn").click();
  await expect(page.locator("#payloadScreen")).toHaveCSS("display", "block");

  await page.locator("#imageLauncher").click();
  await expect(page.locator("#imageWrap")).toHaveClass(/is-open/);
  await page.locator("#minimizeImageButton").click();
  await expect(page.locator("#imageWrap")).toHaveClass(/is-minimized/);
  await page.locator("#imageLauncher").click();
  await expect(page.locator("#imageWrap")).not.toHaveClass(/is-minimized/);
  await page.locator("#closeImageButton").click();
  await expect(page.locator("#imageWrap")).not.toHaveClass(/is-open/);

  await page.locator("#documentsLauncher").click();
  await page.locator('[data-document="blank"]').click();
  await page.locator("#notepadDocumentText").fill("AUDIT NOTE // WINDOW PERSISTENCE");
  await expect(page.locator("#notepadCharacterCount")).toContainText("/ 500");
  await page.locator("#notepadCloseButton").click();
  await page.locator('[data-document="blank"]').click();
  await expect(page.locator("#notepadDocumentText")).toHaveValue("AUDIT NOTE // WINDOW PERSISTENCE");
  await page.locator("#notepadCloseButton").click();
  await page.locator("#documentsCloseButton").click();

  await page.locator("#spectrogramLauncher").click();
  await expect(page.locator("#spectrogramGate")).toHaveClass(/active/);
  await page.locator("#spectrogramGateInput").fill("36912");
  await page.locator("#spectrogramGateForm").locator("button[type='submit']").click();
  await expect(page.locator("#spectrogramOverlay")).toHaveClass(/active/);
  const spectrogramZ = Number(await page.locator("#spectrogramOverlay").evaluate(element => getComputedStyle(element).zIndex));
  expect(spectrogramZ).toBeGreaterThan(190);
  await page.locator("#spectrogramClose").click();

  await page.locator("#imageLauncher").click();
  await page.locator("#illusionaryTrigger").click();
  await expect(page.locator("#nodeCredentialOverlay")).toHaveClass(/active/);
  await page.locator("#nodeCredentialMinimize").click();
  await expect(page.locator("#nodeCredentialWindow")).toHaveClass(/is-minimized/);
  await expect.poll(() => page.evaluate(() => sessionTimerPaused)).toBe(false);
  await page.locator('#taskbarOpenWindows [data-window="credentials"]').click();
  await expect(page.locator("#nodeCredentialWindow")).not.toHaveClass(/is-minimized/);
  await expect.poll(() => page.evaluate(() => sessionTimerPaused)).toBe(true);
  await page.locator("#skipNodeCredentials").click();
  await expect(page.locator("#puppetProtocolOverlay")).toHaveClass(/active/);
  await page.locator("#skipMessageRetrieval").click();
  await expect(page.locator("#secureBoardOverlay")).toHaveClass(/active/);
  await page.locator("#skipSecurePuzzles").click();
  await page.locator("#secureBoardMinimize").click();
  await expect(page.locator("#secureBoardWindow")).toHaveClass(/is-minimized/);

  await page.locator("#closeImageButton").click();
  await page.locator("#secureFolderLauncher").click();
  await expect(page.locator("#secureFolderOverlay")).toHaveClass(/active/);
  const folderOverlayZ = Number(await page.locator("#secureFolderOverlay").evaluate(element => getComputedStyle(element).zIndex));
  const imageViewerZ = Number(await page.locator("#imageWrap").evaluate(element => getComputedStyle(element).zIndex));
  expect(folderOverlayZ).toBeGreaterThan(imageViewerZ);
  await page.locator('[data-folder-puzzle="1"]').click();
  await expect(page.locator("#securePuzzleDocumentOverlay")).toHaveClass(/active/);
  await page.locator("#securePuzzleDocumentClose").click();
  await page.locator("#secureFolderClose").click();
  expect(errors).toEqual([]);
});

test("desktop Puppet Maze countdown, movement pause, twin spawns, and HEX answer", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  const pathAnswerFields = await page.evaluate(() => {
    const first = document.querySelector("#puppetPathYesAnswer1");
    const second = document.querySelector("#puppetPathYesAnswer2");
    first.value = "FIRST YES ANSWER";
    second.value = "SECOND YES ANSWER";
    return {
      firstPresent: Boolean(first),
      secondPresent: Boolean(second),
      firstEditable: !first.readOnly,
      secondEditable: !second.readOnly,
      mazeFieldAbsent: !document.querySelector("#puppetPathMazeAnswer")
    };
  });
  expect(pathAnswerFields).toEqual({
    firstPresent: true,
    secondPresent: true,
    firstEditable: true,
    secondEditable: true,
    mazeFieldAbsent: true
  });
  await page.evaluate(() => openPuppetTerminal());
  await expect(page.locator("#puppetTerminalMinimize")).toBeVisible();
  await page.locator("#puppetTerminalMinimize").click();
  await expect(page.locator("#puppetTerminalOverlay")).toBeHidden();
  await expect(page.locator("#puppetMazeRestore")).toBeVisible();
  await page.locator("#puppetMazeRestore").click();
  await expect(page.locator("#puppetTerminalOverlay")).toBeVisible();
  await page.locator("#puppetTerminalInput").fill("replay maze");
  await page.locator("#puppetTerminalInput").press("Enter");
  await expect(page.locator("#puppetTerminalOutput")).toContainText("REPLAY LOCKED // ACCESS DENIED.");
  await page.evaluate(() => startPuppetMazeMinigame());
  await expect(page.locator("#puppetMazeCountdown")).toContainText("ILLUSION RELEASE IN 05");
  await expect(page.locator("#puppetMazeStatus")).toContainText("THE ILLUSIONARY IS WAITING.");
  await page.waitForFunction(() => puppetMazeState && puppetMazeState.phase === "playing", { timeout: 7000 });

  const direction = await page.evaluate(() => {
    const state = puppetMazeState;
    const options = [
      ["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]
    ];
    const valid = options.find((entry) => {
      const x = state.player.x + entry[1];
      const y = state.player.y + entry[2];
      return y >= 0 && y < state.grid.length && x >= 0 && x < state.grid[0].length && state.grid[y][x] !== "#";
    });
    return valid ? valid[0] : null;
  });
  assert.ok(direction, "maze start must have a valid first move");
  const before = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
  await page.locator('[data-puppet-maze-dir="' + direction + '"]').click();
  const after = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBe(1);

  await page.locator("#puppetMazeMinimize").click();
  await expect(page.locator("#puppetMazeRestore")).toBeVisible();
  const hiddenBefore = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
  await page.keyboard.press("ArrowRight");
  const hiddenAfter = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
  expect(hiddenAfter).toEqual(hiddenBefore);
  await page.locator("#puppetMazeRestore").click();
  await expect(page.locator("#puppetTerminalOverlay")).toBeVisible();

  const desktopSizes = await page.evaluate(() => {
    const sizes = [];
    for (let index = 0; index < 5; index += 1) {
      startPuppetMazeStage(index);
      sizes.push([puppetMazeState.grid[0].length, puppetMazeState.grid.length]);
    }
    return sizes;
  });
  expect(desktopSizes).toEqual([[15, 15], [15, 15], [25, 21], [25, 21], [29, 23]]);

  const twins = await page.evaluate(() => {
    puppetMazeRunActive = true;
    startPuppetMazeStage(3);
    const state = puppetMazeState;
    return {
      count: state.chasers.length,
      unique: new Set(state.chasers.map(chaser => chaser.x + "," + chaser.y)).size,
      playerOverlap: state.chasers.some(chaser => chaser.x === state.player.x && chaser.y === state.player.y),
      countdown: document.querySelector("#puppetMazeCountdown").textContent
    };
  });
  expect(twins.count).toBe(2);
  expect(twins.unique).toBe(2);
  expect(twins.playerOverlap).toBe(false);
  expect(twins.countdown).toBe("ILLUSIONS RELEASE IN: 05");

  const zeroCountdown = await page.evaluate(() => {
    startPuppetMazeAnalysisCountdown(0);
    return puppetMazeState.phase;
  });
  expect(zeroCountdown).toBe("playing");

  const stageFive = await page.evaluate(() => {
    startPuppetMazeStage(4);
    const state = puppetMazeState;
    const countdown = document.querySelector("#puppetMazeCountdown").textContent;
    startPuppetMazeAnalysisCountdown(0);
    return { count: state.chasers.length, unique: new Set(state.chasers.map(chaser => chaser.x + "," + chaser.y)).size, countdown };
  });
  expect(stageFive.count).toBe(2);
  expect(stageFive.unique).toBe(2);
  expect(stageFive.countdown).toBe("ILLUSIONS RELEASE IN: 05");
  await page.evaluate(() => {
    puppetMazeState.phase = "playing";
    puppetMazeCompleteStage();
  });
  await expect(page.locator("#puppetMazeHexNotice")).toBeVisible();
  await expect(page.locator("#puppetMazeCopyHex")).toBeVisible();

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async value => { window.__auditCopiedHex = value; } }
    });
  });
  await page.locator("#puppetMazeCopyHex").click();
  await expect.poll(() => page.evaluate(() => window.__auditCopiedHex)).toBe("746865206C656D6E697363617465206F6E63652062757264656E656420697473656C66206279206265696E67206E6563657373617279");

  await page.locator("#puppetMazeOpenAnswerKey").click();
  await page.locator("#puppetHexAnswerInput").fill("not the recovered message");
  await page.locator("#puppetHexAnswerConfirm").click();
  await expect(page.locator("#puppetHexAnswerStatus")).toContainText("ANSWER MISMATCH");
  await expect.poll(() => page.evaluate(() => puppetMazeHexAnswerValue)).toBe("");
  await page.locator("#puppetHexAnswerInput").fill(testMazePhrase());
  await page.locator("#puppetHexAnswerConfirm").click();
  await expect(page.locator("#puppetHexAnswerStatus")).toContainText("HEX MESSAGE ACCEPTED");
  await expect.poll(() => page.evaluate(() => puppetMazeHexAnswerValue)).toBe(testMazePhrase());
  await expect(page.locator("#puppetPathAnswerStatus")).toBeHidden();
  await expect(page.locator("#testKeyOverlay")).toBeHidden();
  await expect(page.locator("#puppetMazeRestore")).toBeHidden();
  await expect(page.locator("#puppetMazeRestart")).toBeHidden();
  await expect(page.locator("#puppetMazeMinimize")).toBeHidden();
  await expect(page.locator("#puppetTerminalMinimize")).toBeVisible();
  await expect(page.locator("#puppetTerminalForm")).toBeVisible();
  await page.locator("#puppetTerminalMinimize").click();
  await expect(page.locator("#puppetTerminalOverlay")).toBeHidden();
  await expect(page.locator("#puppetMazeRestore")).toBeVisible();
  await page.locator("#puppetMazeRestore").click();
  await expect(page.locator("#puppetTerminalOverlay")).toBeVisible();
  await expect(page.locator("#puppetMazeHexNotice")).toBeVisible();
  await expect(page.locator("#puppetTerminalBody")).toHaveClass(/maze-complete/);
  await expect(page.locator("#puppetTerminalBody")).toHaveClass(/maze-complete/);
  await page.locator("#puppetTerminalInput").fill("replay maze");
  await page.locator("#puppetTerminalInput").press("Enter");
  await expect(page.locator("#puppetMazeStage")).toHaveText("MAZE 01 / 05");
  await expect.poll(() => page.evaluate(() => puppetMazeRunActive && puppetMazeStageIndex === 0)).toBe(true);
  await expect(page.locator("#puppetMazeRestore")).toBeHidden();
  expect(errors).toEqual([]);
});


test("Stages 3–5 deploy five-second Warning.png traps and trap contact shows smiley failure screen", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => startPuppetMazeMinigame());
  await page.waitForFunction(() => puppetMazeTrapImage && puppetMazeTrapImage.complete && puppetMazeTrapImage.naturalWidth > 0);
  const checks = await page.evaluate(() => {
    const out = [];
    for (let index = 0; index < 5; index += 1) {
      startPuppetMazeStage(index); puppetMazeState.phase = "playing";
      const started = Date.now(), chaser = puppetMazeState.chasers[0];
      const trap = placePuppetMazeTrap(chaser.x,chaser.y);
      out.push({placed:Boolean(trap),lifetime:trap?trap.expiresAt-started:0,image:puppetMazeTrapImage.src.split("/").pop()});
    }
    return out;
  });
  expect(checks.map(item=>item.placed)).toEqual([false,false,true,true,true]);
  for(const item of checks.slice(2)){
    expect(item.lifetime).toBeGreaterThanOrEqual(4990);
    expect(item.lifetime).toBeLessThanOrEqual(5000);
    expect(item.image).toBe("Warning.png");
  }
  const expired = await page.evaluate(() => {
    puppetMazeState.traps[0].expiresAt=Date.now()+10;
    return activePuppetMazeTraps(Date.now()+20).length;
  });
  expect(expired).toBe(0);
  await page.evaluate(() => {
    startPuppetMazeStage(2);puppetMazeState.phase="playing";puppetMazeState.baseChase=0;
    puppetMazeState.chasers[0].nextTrapAt=0;puppetMazeState.lastChaseAt=0;startPuppetMazeChaserLoop();
  });
  await page.waitForFunction(()=>puppetMazeState&&puppetMazeState.traps.length>0,{timeout:5000});
  await page.evaluate(()=>stopPuppetMazeTimers());
  const direction=await page.evaluate(()=>{
    startPuppetMazeStage(2);puppetMazeState.phase="playing";
    const options=[["up",0,-1],["right",1,0],["down",0,1],["left",-1,0]];
    const valid=options.find(([dir,dx,dy])=>{
      const x=puppetMazeState.player.x+dx,y=puppetMazeState.player.y+dy;
      return y>=0&&y<puppetMazeState.grid.length&&x>=0&&x<puppetMazeState.grid[0].length&&
        puppetMazeState.grid[y][x]!=="#"&&
        !puppetMazeState.chasers.some(c=>c.x===x&&c.y===y)&&
        !(puppetMazeState.exit.x===x&&puppetMazeState.exit.y===y);
    });
    if(!valid)return null;
    return placePuppetMazeTrap(puppetMazeState.player.x+valid[1],puppetMazeState.player.y+valid[2])?valid[0]:null;
  });
  expect(direction).not.toBeNull();
  await page.locator('[data-puppet-maze-dir="'+direction+'"]').click();
  await expect(page.locator("#crashScreen")).toHaveClass(/active/,{timeout:5000});
  await expect(page.locator("#mazeFailureImage")).toBeVisible();
  await expect(page.locator("#crashMorseMessage")).toBeHidden();
  await expect(page.locator("#crashScreen")).toHaveClass(/maze-failure/);
  await expect.poll(()=>page.evaluate(()=>sessionEnded)).toBe(true);
  expect(errors).toEqual([]);
});

test("the regular RUN crash screen still displays its Morse message", async ({ page }) => {
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  await page.evaluate(()=>document.querySelector("#runScreen").classList.add("active"));
  await page.locator("#runSymbol").click();
  await expect(page.locator("#crashScreen")).toHaveClass(/active/);
  await expect(page.locator("#crashMorseMessage")).toBeVisible();
  await expect(page.locator("#mazeFailureImage")).toBeHidden();
});




test("maze corner spawns, random distant exits, 10-second 25-percent illusion buff, and Stage 4–5 trap previews work", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => startPuppetMazeMinigame());
  const cornerRuns = await page.evaluate(() => {
    const starts = new Set(), exits = new Set(), results = [];
    for (let i=0;i<96;i+=1) {
      startPuppetMazeStage(2);
      const state=puppetMazeState;
      starts.add(state.player.x+","+state.player.y);
      exits.add(state.exit.x+","+state.exit.y);
      const distanceQueue=[{x:state.player.x,y:state.player.y,d:0}];
      const visited=new Map([[state.player.x+","+state.player.y,0]]);
      let queueIndex=0,maxDistance=0;
      while(queueIndex<distanceQueue.length){
        const point=distanceQueue[queueIndex++];
        maxDistance=Math.max(maxDistance,point.d);
        for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
          const x=point.x+dx,y=point.y+dy,key=x+","+y;
          if(y<0||y>=state.grid.length||x<0||x>=state.grid[0].length||
            state.grid[y][x]==="#"||visited.has(key))continue;
          visited.set(key,point.d+1);distanceQueue.push({x,y,d:point.d+1});
        }
      }
      const minimumDistance=Math.min(maxDistance,Math.max(6,Math.ceil(maxDistance*.55)));
      const path=puppetMazePath(state.grid,state.player,state.exit);
      results.push({
        playerOpen:state.grid[state.player.y][state.player.x]!=="#",
        exitOpen:state.grid[state.exit.y][state.exit.x]!=="#",
        pathExists:path.length>1,
        exitDistance:path.length-1,
        minimumDistance,
        maxDistance,
        notPlayer:state.exit.x!==state.player.x||state.exit.y!==state.player.y
      });
      stopPuppetMazeTimers();
    }
    return {starts:[...starts],exits:[...exits],results};
  });
  expect(cornerRuns.starts.length).toBeGreaterThanOrEqual(3);
  expect(cornerRuns.exits.length).toBeGreaterThan(3);
  expect(cornerRuns.results.every(result=>
    result.playerOpen&&result.exitOpen&&result.pathExists&&result.notPlayer&&
    result.exitDistance>=result.minimumDistance
  )).toBe(true);

  const buffChecks=await page.evaluate(()=>{
    const result=[];
    for(let stageIndex=0;stageIndex<5;stageIndex+=1){
      startPuppetMazeStage(stageIndex);
      const state=puppetMazeState;state.phase="playing";state.playingStartedAt=100000;
      const atTenSeconds=applyPuppetMazeSurvivalBuff(110000);
      const afterTenSeconds=applyPuppetMazeSurvivalBuff(110001);
      const buffed=state.speedBuffActive,delayAfterBuff=getPuppetMazeChaserMoveDelay(0);
      state.speedBuffActive=false;
      const normalDelay=getPuppetMazeChaserMoveDelay(0);
      result.push({stage:stageIndex+1,atTenSeconds,afterTenSeconds,buffed,normalDelay,delayAfterBuff});
      stopPuppetMazeTimers();
    }
    return result;
  });
  expect(buffChecks.map(item=>item.buffed)).toEqual([false,false,true,true,true]);
  expect(buffChecks.every(item=>!item.atTenSeconds)).toBe(true);
  expect(buffChecks.slice(2).every(item=>item.afterTenSeconds&&item.delayAfterBuff===Math.round(item.normalDelay/1.25))).toBe(true);

  const hints=await page.evaluate(()=>{
    const result=[];
    for(const stageIndex of [3,4]){
      startPuppetMazeStage(stageIndex);puppetMazeState.phase="playing";
      const chaser=puppetMazeState.chasers[0],now=Date.now();
      const hint=schedulePuppetMazeTrapHint(chaser,1500,now);
      const location=hint&&{x:hint.x,y:hint.y,notPlayer:hint.x!==puppetMazeState.player.x||hint.y!==puppetMazeState.player.y,open:puppetMazeState.grid[hint.y][hint.x]!=="#",notExit:hint.x!==puppetMazeState.exit.x||hint.y!==puppetMazeState.exit.y,notChaser:!puppetMazeState.chasers.some(item=>item.x===hint.x&&item.y===hint.y)};
      updatePuppetMazeTrapHints(now);
      const marked=!document.querySelector("#puppetMazeTrapHint").hidden;
      updatePuppetMazeTrapHints(hint.spawnAt+1);
      const spawned=puppetMazeState.traps.some(trap=>trap.x===hint.x&&trap.y===hint.y);
      result.push({stage:stageIndex+1,location,marked,spawned});
      stopPuppetMazeTimers();
    }
    startPuppetMazeStage(2);puppetMazeState.phase="playing";
    const stageThreeHint=schedulePuppetMazeTrapHint(puppetMazeState.chasers[0],1000,Date.now());
    stopPuppetMazeTimers();
    return {result,stageThreeHasNoHint:stageThreeHint===null};
  });
  expect(hints.result.length).toBe(2);
  expect(hints.result.every(item=>item.location&&item.location.notPlayer&&item.location.open&&item.location.notExit&&item.location.notChaser&&item.marked&&item.spawned)).toBe(true);
  expect(hints.stageThreeHasNoHint).toBe(true);
  expect(errors).toEqual([]);
});

test("Stage 4–5 Illusionaries can place warning traps near the player without occupying protected tiles", async ({ page }) => {
  await enterHim(page);
  await page.evaluate(() => startPuppetMazeMinigame());
  await page.waitForFunction(() => puppetMazeTrapImage && puppetMazeTrapImage.complete && puppetMazeTrapImage.naturalWidth > 0);
  const samples = await page.evaluate(() => {
    const result = [];
    for (const stageIndex of [3,4]) {
      startPuppetMazeStage(stageIndex);
      puppetMazeState.phase = "playing";
      const start = { ...puppetMazeState.player };
      // Sample repeatedly from the full board to verify random placement is not tied to a chaser's old cell.
      for (let n = 0; n < 16; n += 1) {
        puppetMazeState.traps = [];
        const location = choosePuppetMazeTrapLocation();
        if (location) {
          result.push({
            stage: stageIndex + 1,
            x: location.x,
            y: location.y,
            open: puppetMazeState.grid[location.y][location.x] !== "#",
            notPlayer: location.x !== start.x || location.y !== start.y,
            notExit: location.x !== puppetMazeState.exit.x || location.y !== puppetMazeState.exit.y,
            notChaser: !puppetMazeState.chasers.some(chaser => chaser.x === location.x && chaser.y === location.y)
          });
        }
      }
    }
    return result;
  });
  expect(samples.length).toBeGreaterThanOrEqual(24);
  expect(samples.every(sample => sample.open && sample.notPlayer && sample.notExit && sample.notChaser)).toBe(true);
  expect(new Set(samples.filter(sample => sample.stage === 4).map(sample => sample.x + "," + sample.y)).size).toBeGreaterThan(1);
  expect(new Set(samples.filter(sample => sample.stage === 5).map(sample => sample.x + "," + sample.y)).size).toBeGreaterThan(1);

  const nearbyWarning = await page.evaluate(() => {
    startPuppetMazeStage(3);
    puppetMazeState.phase = "playing";
    const { player, grid, exit, chasers } = puppetMazeState;
    let candidate = null;
    for (let y = 0; y < grid.length && !candidate; y += 1) {
      for (let x = 0; x < grid[y].length; x += 1) {
        const distance = Math.max(Math.abs(x - player.x), Math.abs(y - player.y));
        if (distance < 1 || distance > 3 || grid[y][x] === "#" ||
            (x === exit.x && y === exit.y) ||
            chasers.some(chaser => chaser.x === x && chaser.y === y)) continue;
        candidate = { x, y };
        break;
      }
    }
    if (!candidate) return { candidate: false, retained: false, spawned: false };
    const chaser = chasers[0], now = Date.now();
    chaser.pendingTrapHint = { ...candidate, spawnAt: now + 250 };
    updatePuppetMazeTrapHints(now);
    const retained = chaser.pendingTrapHint &&
      chaser.pendingTrapHint.x === candidate.x && chaser.pendingTrapHint.y === candidate.y;
    updatePuppetMazeTrapHints(now + 251);
    const spawned = puppetMazeState.traps.some(trap => trap.x === candidate.x && trap.y === candidate.y);
    stopPuppetMazeTimers();
    return { candidate: true, retained, spawned };
  });
  expect(nearbyWarning).toEqual({ candidate: true, retained: true, spawned: true });

  const stageThree = await page.evaluate(() => {
    startPuppetMazeStage(2);
    puppetMazeState.phase = "playing";
    return choosePuppetMazeTrapLocation();
  });
  expect(stageThree).toBeNull();
});

test("maze failure shows one shuffled message and offers retry or full restart", async ({ page }) => {
  await enterHim(page);
  const messages = await page.evaluate(() => {
    puppetMazeFailureMessageBag = [];
    return Array.from({ length: 5 }, () => nextPuppetMazeFailureMessage());
  });
  expect(new Set(messages).size).toBe(5);
  expect([...messages].sort()).toEqual([
    "you were never worthy.",
    "your efforts were an illusion",
    "all this for nothing?",
    "you woke it.",
    "they never said to take a walk."
  ].sort());
  await page.evaluate(() => {
    const originalRandom=Math.random;
    Math.random=()=>0.99;
    startPuppetMazeMinigame();
    triggerPuppetMazeFailure();
    Math.random=originalRandom;
  });
  await expect(page.locator("#crashScreen")).toHaveClass(/maze-failure/);
  await expect(page.locator("#mazeFailureImage")).toBeVisible();
  const smileyLayout = await page.locator("#mazeFailureImage").evaluate(async image => {
    await image.decode();
    const rect = image.getBoundingClientRect();
    return { naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, width: rect.width, height: rect.height };
  });
  expect(smileyLayout.naturalWidth).toBe(512);
  expect(smileyLayout.naturalHeight).toBe(507);
  expect(smileyLayout.width).toBeGreaterThan(200);
  expect(smileyLayout.height).toBeGreaterThan(200);
  expect(Math.abs(smileyLayout.width / smileyLayout.height - 512 / 507)).toBeLessThan(0.005);
  await expect(page.locator("#mazeFailureMessage")).toBeVisible();
  await expect(page.locator("#mazeFailureMessage")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator("#mazeFailureMessage")).toHaveCSS("font-family", /Roboto Mono/);
  await expect(page.locator("#mazeFailureRetry")).toBeVisible();
  await expect(page.locator("#mazeFailureRestart")).toBeVisible();
  const firstMessage = await page.locator("#mazeFailureMessage").textContent();
  expect(messages).toContain(firstMessage);
  await page.locator("#mazeFailureRetry").click();
  await expect(page.locator("#crashScreen")).toBeHidden();
  await page.waitForFunction(() =>
    !sessionEnded && puppetMazeRunActive && puppetMazeStageIndex === 0 &&
    puppetMazeState && puppetMazeState.phase === "analyze"
  );
  await page.evaluate(() => triggerPuppetMazeFailure());
  const secondMessage = await page.locator("#mazeFailureMessage").textContent();
  expect(secondMessage).not.toBe(firstMessage);
  await expect(page.locator("#mazeFailureMessage")).toBeVisible();
  const navigation = page.waitForEvent("framenavigated");
  await page.locator("#mazeFailureRestart").click();
  await navigation;
  await expect(page.locator("#gateScreen")).toBeVisible();
});

test("View Page Source shortcut and desktop context-menu action trigger SPREAD.EXE warning", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => {
    const ids = ["accessInput","nodeCredentialInput","secureBoardAnswer1","loopedPersonalPasscode","loopedBase64Input",
      "puppetPathYesAnswer1","puppetTerminalInput","puppetHexAnswerInput"];
    for (const id of ids) {
      const field = document.getElementById(id);
      if (!field) continue;
      field.value = "SCRUB-PROBE";
      field.defaultValue = "SAVED-PROBE";
      field.setAttribute("value","ATTRIBUTE-PROBE");
    }
    const message = document.getElementById("puppetMessageInput");
    message.value = "TEXTAREA-PROBE";
    message.defaultValue = "TEXTAREA-DEFAULT";
    const fragment = document.querySelector(".spectrogram-fragment");
    if (fragment) {
      fragment.readOnly = true;
      fragment.value = "READONLY-CLUE-PROBE";
    }
  });
  await page.keyboard.press("Control+U");
  const scrubbed = await page.evaluate(() => {
    const ids = ["accessInput","nodeCredentialInput","secureBoardAnswer1","loopedPersonalPasscode","loopedBase64Input",
      "puppetPathYesAnswer1","puppetTerminalInput","puppetHexAnswerInput"];
    const fields = ids.map(id => {
      const field = document.getElementById(id);
      return field && {value:field.value,defaultValue:field.defaultValue,valueAttribute:field.getAttribute("value")};
    });
    const message = document.getElementById("puppetMessageInput");
    const fragment = document.querySelector(".spectrogram-fragment");
    return {fields,messageValue:message.value,messageDefault:message.defaultValue,readOnlyValue:fragment?.value??null};
  });
  expect(scrubbed.fields.every(field=>field&&field.value===""&&field.defaultValue===""&&field.valueAttribute===null)).toBe(true);
  expect(scrubbed.messageValue).toBe("");
  expect(scrubbed.messageDefault).toBe("");
  expect(scrubbed.readOnlyValue).toBe("READONLY-CLUE-PROBE");
  await expect(page.locator("#spreadInspectionWarning")).toBeVisible();
  await expect(page.locator("#spreadWarningTitle")).toContainText("SPREAD.EXE");
  await expect(page.locator("#spreadWarningDescription")).toBeVisible();
  await page.locator("#spreadWarningRestart").click();
  await page.waitForLoadState("domcontentloaded");
  await enterHim(page);
  await page.locator("#payloadScreen").click({ position: { x: 8, y: 8 } });
  await page.locator("#payloadScreen").click({ button: "right", position: { x: 8, y: 8 } });
  await expect(page.locator("#sourceInspectionMenu")).toBeVisible();
  await page.locator("#sourceInspectionMenu button").click();
  await expect(page.locator("#spreadInspectionWarning")).toBeVisible();
  await expect(page.locator("#spreadWarningDescription")).toBeVisible();
  await page.locator("#spreadWarningRestart").click();
  await page.waitForLoadState("domcontentloaded");
  await enterHim(page);
  await page.evaluate(() => {
    const field=document.getElementById("secureBoardAnswer1");
    field.value="DEVTOOLS-PROBE";
    field.defaultValue="DEVTOOLS-SAVED";
    field.setAttribute("value","DEVTOOLS-ATTRIBUTE");
  });
  await page.keyboard.press("Control+Shift+I");
  await expect(page.locator("#spreadInspectionWarning")).toBeVisible();
  const devtoolsScrub=await page.locator("#secureBoardAnswer1").evaluate(field=>({
    value:field.value,defaultValue:field.defaultValue,valueAttribute:field.getAttribute("value")
  }));
  expect(devtoolsScrub).toEqual({value:"",defaultValue:"",valueAttribute:null});
  expect(errors).toEqual([]);
});

test("SPREAD.EXE preflight warmup blocks pointer and keyboard input until execution starts", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  await page.evaluate(() => {
    window.__spreadWarmupClickCount = 0;
    window.__spreadWarmupKeyCount = 0;
    const probe = document.createElement("button");
    probe.id = "spreadWarmupInputProbe";
    probe.type = "button";
    probe.textContent = "UNDERLYING CONTROL";
    probe.style.cssText = "position:fixed;top:4px;left:4px;z-index:1;opacity:.01";
    probe.addEventListener("click",() => { window.__spreadWarmupClickCount += 1; });
    document.body.appendChild(probe);
    document.addEventListener("keydown",() => { window.__spreadWarmupKeyCount += 1; });
    showSpreadInspectionWarning("AUTOMATED PREFLIGHT LOCK TEST");
  });

  await page.locator("#spreadWarningProceed").click();
  await expect(page.locator("#spreadWarningCountdown")).toContainText("INITIALIZATION // 5 SECONDS");
  const initialLock = await page.evaluate(() => ({
    locked: spreadPreflightInputLocked,
    shieldExists: Boolean(document.querySelector("#spreadPreflightInputShield")),
    shieldCoversViewport: (() => {
      const rect = document.querySelector("#spreadPreflightInputShield").getBoundingClientRect();
      return rect.width >= innerWidth && rect.height >= innerHeight;
    })(),
    restartDisabled: document.querySelector("#spreadWarningRestart").disabled,
    proceedDisabled: document.querySelector("#spreadWarningProceed").disabled
  }));
  expect(initialLock.locked).toBe(true);
  expect(initialLock.shieldExists).toBe(true);
  expect(initialLock.shieldCoversViewport).toBe(true);
  expect(initialLock.restartDisabled).toBe(true);
  expect(initialLock.proceedDisabled).toBe(true);

  await page.locator("#spreadWarmupInputProbe").evaluate(button => button.click());
  await page.keyboard.press("A");
  const blocked = await page.evaluate(() => ({
    clicks: window.__spreadWarmupClickCount,
    keys: window.__spreadWarmupKeyCount,
    locked: spreadPreflightInputLocked,
    shieldPresent: Boolean(document.querySelector("#spreadPreflightInputShield"))
  }));
  expect(blocked.clicks).toBe(0);
  expect(blocked.keys).toBe(0);
  expect(blocked.locked).toBe(true);
  expect(blocked.shieldPresent).toBe(true);

  await page.waitForFunction(() => !spreadPreflightInputLocked, null, { timeout: 7500 });
  const released = await page.evaluate(() => ({
    locked: spreadPreflightInputLocked,
    shieldPresent: Boolean(document.querySelector("#spreadPreflightInputShield")),
    started: spreadCorruptionStarted
  }));
  expect(released.locked).toBe(false);
  expect(released.shieldPresent).toBe(false);
  expect(released.started).toBe(true);
  await page.evaluate(() => {
    const field=document.createElement("input");
    field.id="lateInspectionProbe";
    field.value="LATE-PROBE";
    field.defaultValue="LATE-SAVED";
    field.setAttribute("value","LATE-ATTRIBUTE");
    document.body.appendChild(field);
    showSpreadInspectionWarning("DEVELOPER TOOLS // INSPECTION SHORTCUT DETECTED");
  });
  const lateScrub=await page.locator("#lateInspectionProbe").evaluate(field=>({
    value:field.value,defaultValue:field.defaultValue,valueAttribute:field.getAttribute("value")
  }));
  expect(lateScrub).toEqual({value:"",defaultValue:"",valueAttribute:null});
  expect(errors).toEqual([]);
});

test("mobile maze direction buttons move once and pause while minimized", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = watchPageErrors(page);
  try {
    await enterHim(page);
    await page.evaluate(() => startPuppetMazeMinigame());
    await page.waitForFunction(() => puppetMazeState && puppetMazeState.phase === "playing", { timeout: 7000 });
    await expect(page.locator("#puppetChoiceOverlay")).toBeHidden();
    const controlHitTests = await page.locator(".puppet-maze-controls button").evaluateAll(buttons => buttons.map(button => {
      const rect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return { visible: rect.width > 0 && rect.height > 0, topmost: !!hit && (hit === button || button.contains(hit)), pointerEvents: getComputedStyle(button).pointerEvents };
    }));
    expect(controlHitTests).toHaveLength(4);
    expect(controlHitTests.every(result => result.visible && result.topmost && result.pointerEvents !== "none")).toBe(true);
    const mobileSizes = await page.evaluate(() => {
      const sizes = [];
      for (let index = 0; index < 5; index += 1) {
        startPuppetMazeStage(index);
        sizes.push([puppetMazeState.grid[0].length, puppetMazeState.grid.length]);
      }
      startPuppetMazeStage(0);
      startPuppetMazeAnalysisCountdown(0);
      return sizes;
    });
    expect(mobileSizes).toEqual([[13, 13], [13, 13], [17, 15], [17, 15], [21, 17]]);
    const direction = await page.evaluate(() => {
      const state = puppetMazeState;
      const options = [
        ["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]
      ];
      const valid = options.find(entry => {
        const x = state.player.x + entry[1];
        const y = state.player.y + entry[2];
        return y >= 0 && y < state.grid.length && x >= 0 && x < state.grid[0].length && state.grid[y][x] !== "#";
      });
      return valid ? valid[0] : null;
    });
    assert.ok(direction, "mobile maze start must have a valid first move");
    const before = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
    await page.locator('[data-puppet-maze-dir="' + direction + '"]').tap();
    const after = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
    expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBe(1);

    await page.locator("#puppetTerminalMinimize").tap();
    const minimizedBefore = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
    await page.keyboard.press("ArrowDown");
    const minimizedAfter = await page.evaluate(() => ({ x: puppetMazeState.player.x, y: puppetMazeState.player.y }));
    expect(minimizedAfter).toEqual(minimizedBefore);
    await page.locator("#puppetMazeRestore").tap();
    await expect(page.locator("#puppetTerminalOverlay")).toBeVisible();
    await expect(page.locator("#puppetChoiceOverlay")).toBeHidden();
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});


test("NO puppet path has an audible glitch and resolves into the blue YES choice", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => showPuppetChoice());
  const no = page.locator("#puppetChoiceNo");
  await expect(no).toHaveText("2. No");
  await expect(no).toHaveAttribute("data-sfx", "off");

  await no.click();
  await expect(no).toHaveClass(/is-glitching/);
  await expect(no).toContainText("█");
  await expect(no.locator(".puppet-yes-label")).toContainText("Yes", { timeout: 2500 });
  await expect(no).not.toBeDisabled();
  await expect(page.locator("#puppetChoiceStatus")).toHaveText("PATH 02 // READY");
  const mazeStartHandler = await no.evaluate(button =>
    typeof button.onclick === "function" && button.onclick.toString().includes("startPuppetMazeMinigame")
  );
  expect(mazeStartHandler).toBe(true);
  await expect(no).not.toHaveClass(/is-yes-glitching/);
  expect(errors).toEqual([]);
});

test("YES puppet path reveals the supplied empty Recycling Bin on both desktops", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);

  await expect(page.locator("#recyclingBinLauncher")).toBeHidden();
  await expect(page.locator("#loopedRecyclingBinLauncher")).toBeHidden();

  await page.evaluate(() => showPuppetChoice());
  await expect(page.locator("#puppetChoiceOverlay")).toBeVisible();
  await expect(page.locator("#puppetChoiceNo")).toHaveText("2. No");

  await page.locator("#puppetChoiceYes").click();

  await expect(page.locator("#recyclingBinLauncher")).toBeVisible();
  await expect(page.locator("#loopedRecyclingBinLauncher")).toBeVisible();
  await expect(page.locator("#puppetChoiceStatus")).toHaveText("PATH 01 // ACCEPTED");
  const revealed = await page.evaluate(() => {
    const primary = document.querySelector("#recyclingBinLauncher img");
    const secondary = document.querySelector("#loopedRecyclingBinLauncher img");
    return {
      primaryClass: document.querySelector("#payloadScreen").classList.contains("puppet-trashbin-revealed"),
      secondaryClass: document.querySelector("#loopedDesktop").classList.contains("puppet-trashbin-revealed"),
      primarySource: primary.getAttribute("src"),
      secondarySource: secondary.getAttribute("src"),
      primaryImageLoaded: primary.complete && primary.naturalWidth > 0,
      secondaryImageLoaded: secondary.complete && secondary.naturalWidth > 0,
      mazeStarted: puppetMazeRunActive,
      mazePanelHidden: document.querySelector("#puppetMazePanel").hidden,
      terminalOverlayHidden: document.querySelector("#puppetTerminalOverlay").hidden
    };
  });
  expect(revealed.primaryClass).toBe(true);
  expect(revealed.secondaryClass).toBe(true);
  expect(revealed.primarySource).toBe("./Recycling%20Bin%20Empty.png");
  expect(revealed.secondarySource).toBe("./Recycling%20Bin%20Empty.png");
  expect(revealed.primaryImageLoaded).toBe(true);
  expect(revealed.secondaryImageLoaded).toBe(true);
  expect(revealed.mazeStarted).toBe(false);
  expect(revealed.mazePanelHidden).toBe(true);
  expect(revealed.terminalOverlayHidden).toBe(true);

  const desktopPlacement = await page.evaluate(() => {
    const rect = id => {
      const r = document.querySelector(id).getBoundingClientRect();
      return { left:r.left, right:r.right, top:r.top, bottom:r.bottom, width:r.width, height:r.height };
    };
    const primaryBin=rect("#recyclingBinLauncher");
    const primaryClock=rect("#taskbarClock");
    const primaryBar=rect("#taskbar");
    const secondaryBin=rect("#loopedRecyclingBinLauncher");
    const secondaryClock=rect("#loopedClock");
    const secondaryBar=rect("#loopedTaskbar");
    return {
      primaryGap:primaryBar.top-primaryBin.bottom,
      primaryClockCenterDelta:Math.abs((primaryBin.left+primaryBin.right)/2-(primaryClock.left+primaryClock.right)/2),
      secondaryGap:secondaryBar.top-secondaryBin.bottom,
      secondaryClockCenterDelta:Math.abs((secondaryBin.left+secondaryBin.right)/2-(secondaryClock.left+secondaryClock.right)/2)
    };
  });
  expect(desktopPlacement.primaryGap).toBeGreaterThanOrEqual(0);
  expect(desktopPlacement.primaryGap).toBeLessThanOrEqual(12);
  expect(desktopPlacement.primaryClockCenterDelta).toBeLessThanOrEqual(24);
  expect(desktopPlacement.secondaryGap).toBeGreaterThanOrEqual(0);
  expect(desktopPlacement.secondaryGap).toBeLessThanOrEqual(12);
  expect(desktopPlacement.secondaryClockCenterDelta).toBeLessThanOrEqual(24);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobilePlacement = await page.evaluate(() => {
    const rect = id => {
      const r = document.querySelector(id).getBoundingClientRect();
      return { left:r.left, right:r.right, bottom:r.bottom, top:r.top };
    };
    const primaryBin=rect("#recyclingBinLauncher");
    const primaryClock=rect("#taskbarClock");
    const primaryBar=rect("#taskbar");
    const secondaryBin=rect("#loopedRecyclingBinLauncher");
    const secondaryClock=rect("#loopedClock");
    const secondaryBar=rect("#loopedTaskbar");
    return {
      primaryGap:primaryBar.top-primaryBin.bottom,
      primaryClockCenterDelta:Math.abs((primaryBin.left+primaryBin.right)/2-(primaryClock.left+primaryClock.right)/2),
      secondaryGap:secondaryBar.top-secondaryBin.bottom,
      secondaryClockCenterDelta:Math.abs((secondaryBin.left+secondaryBin.right)/2-(secondaryClock.left+secondaryClock.right)/2)
    };
  });
  expect(mobilePlacement.primaryGap).toBeGreaterThanOrEqual(0);
  expect(mobilePlacement.primaryGap).toBeLessThanOrEqual(12);
  expect(mobilePlacement.primaryClockCenterDelta).toBeLessThanOrEqual(28);
  expect(mobilePlacement.secondaryGap).toBeGreaterThanOrEqual(0);
  expect(mobilePlacement.secondaryGap).toBeLessThanOrEqual(12);
  expect(mobilePlacement.secondaryClockCenterDelta).toBeLessThanOrEqual(28);
  expect(errors).toEqual([]);
});


test("Recycle Bin opens as an empty, controllable window on both desktops", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => revealPuppetRecyclingBins());

  // Desktop 2 reuses its standard application-window and taskbar behavior.
  await expect(page.locator("#loopedRecyclingBinLauncher")).toBeVisible();
  await page.locator("#loopedRecyclingBinLauncher").click();
  const secondaryWindow=page.locator("#loopedRecyclingBinWindow");
  await expect(secondaryWindow).toHaveClass(/active/);
  await expect(secondaryWindow.locator(".recycling-bin-empty-state")).toContainText("Recycle Bin is empty.");

  await secondaryWindow.locator("[data-looped-minimize='loopedRecyclingBinWindow']").click();
  await expect(secondaryWindow).toHaveClass(/is-minimized/);
  const secondaryTaskbarButton=page.locator("#loopedTaskbarOpenWindows button").filter({hasText:"RECYCLING BIN"});
  await expect(secondaryTaskbarButton).toBeVisible();
  await secondaryTaskbarButton.click();
  await expect(secondaryWindow).not.toHaveClass(/is-minimized/);

  const secondaryMaximize=secondaryWindow.locator("[data-looped-maximize='loopedRecyclingBinWindow']");
  await secondaryMaximize.click();
  await expect(secondaryWindow).toHaveClass(/is-maximized/);
  await secondaryMaximize.click();
  await expect(secondaryWindow).not.toHaveClass(/is-maximized/);
  await secondaryWindow.locator("[data-looped-close='loopedRecyclingBinWindow']").click();
  await expect(secondaryWindow).not.toHaveClass(/active/);
  await expect(page.locator("#loopedTaskbarOpenWindows button").filter({hasText:"RECYCLING BIN"})).toHaveCount(0);

  // Return to Desktop 1 and test its folder-style Recycle Bin window.
  await page.locator("#loopedReturn").click();
  await expect(page.locator("#loopedDesktop")).not.toHaveClass(/active/);
  await expect(page.locator("#recyclingBinLauncher")).toBeVisible();
  await page.locator("#recyclingBinLauncher").click();
  const primaryOverlay=page.locator("#recyclingBinOverlay");
  await expect(primaryOverlay).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinEmptyState")).toContainText("Recycle Bin is empty.");
  await expect(page.locator("#taskbarOpenWindows button[data-window='recyclingBin']")).toBeVisible();
  await page.locator("#taskbarOpenWindows button[data-window='recyclingBin']").click();
  await expect(primaryOverlay).toBeVisible();
  await page.locator("#recyclingBinCloseButton").click();
  await expect(primaryOverlay).not.toHaveClass(/active/);
  await expect(page.locator("#recyclingBinLauncher")).toHaveAttribute("aria-expanded","false");
  await expect(page.locator("#taskbarOpenWindows button[data-window='recyclingBin']")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Recycle Bin restores DO_NOT_RESTORE.sys into the LEMNISCATE panel and gates its two recovered files", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => revealPuppetRecyclingBins());
  await page.locator("#loopedRecyclingBinLauncher").click();
  const secondaryWindow = page.locator("#loopedRecyclingBinWindow");
  await expect(secondaryWindow.locator(".recycling-bin-empty-state")).toBeVisible();
  await expect(secondaryWindow.locator("[data-recycle-bin-count]")).toHaveText("0 OBJECTS");
  await page.waitForFunction(() =>
    document.querySelectorAll("#loopedRecyclingBinFileList .recycling-bin-file").length === 1,
    null,
    { timeout: 10000 }
  );
  await page.waitForTimeout(2500);
  await expect(secondaryWindow.locator(".recycling-bin-file")).toHaveCount(1);
  await page.waitForFunction(() =>
    document.querySelectorAll("#loopedRecyclingBinFileList .recycling-bin-file").length === 2,
    null,
    { timeout: 14000 }
  );
  await page.waitForFunction(() =>
    document.querySelectorAll("#loopedRecyclingBinFileList .recycling-bin-file").length === 3,
    null,
    { timeout: 20000 }
  );
  await page.waitForFunction(() =>
    document.querySelectorAll("#loopedRecyclingBinFileList .recycling-bin-file").length === 4,
    null,
    { timeout: 26000 }
  );
  await expect(secondaryWindow.locator("[data-recycle-bin-count]")).toHaveText("4 OBJECTS");
  const listRow = secondaryWindow.locator(".recycling-bin-file").first();
  await expect(listRow.locator(".recycling-bin-file-meta")).toBeVisible();
  await expect(listRow.locator(".recycling-bin-file-summary")).toBeVisible();
  await expect(listRow.locator(".recycling-bin-file-location")).toHaveCount(0);
  expect(await listRow.locator(":scope > *").count()).toBe(3);
  const sort = page.locator("#loopedRecyclingBinSort");
  for (const key of ["name", "location", "dateDeleted", "type", "size"]) {
    await sort.selectOption(key);
    await expect(sort).toHaveValue(key);
  }
  const sortDirection = secondaryWindow.locator("[data-recycle-sort-direction]");
  await sortDirection.click();
  await expect(sortDirection).toHaveText("↑");
  await sortDirection.click();
  await expect(sortDirection).toHaveText("↓");

  const special = secondaryWindow.locator('[data-recycle-bin-file-id="recycle-restricted-system"]');
  await special.click({ button: "right" });
  const properties = page.locator("#recyclingBinPropertiesOverlay");
  await expect(properties).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinPropertiesName")).toHaveText("DO_NOT_RESTORE.sys");
  await expect(page.locator("#recyclingBinPropertiesDetails")).toContainText("C:\\SYSTEM\\UNKNOWN");
  await expect(page.locator("#recyclingBinPropertiesDetails")).toContainText("PROTECTED // RESTORE CONFIRMATION REQUIRED");
  await expect(page.locator("#recyclingBinPropertiesRestriction")).toContainText("RESTORE AVAILABLE // CONFIRM TO INSTALL LEMNISCATE PANEL");
  await expect(page.locator("#recyclingBinRestoreAttempt")).toBeVisible();
  await page.locator("#recyclingBinRestoreAttempt").click();
  const restoreWarning = page.locator("#recyclingBinRestoreConfirmOverlay");
  await expect(restoreWarning).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinRestoreConfirmMessage")).toHaveText("Are you sure you want to restore this file?");
  await page.locator("#recyclingBinRestoreConfirm").click();
  await expect(restoreWarning).not.toHaveClass(/active/);
  await expect(properties).not.toHaveClass(/active/);
  await expect(page.locator("#loopedLemniscateLauncher")).toBeVisible();
  await expect(secondaryWindow.locator('[data-recycle-bin-file-id="recycle-restricted-system"]')).toHaveCount(0);
  await page.locator("#loopedLemniscateLauncher").click();
  const lemniscatePanel = page.locator("#loopedLemniscatePanelWindow");
  await expect(lemniscatePanel).toHaveClass(/active/);
  await expect(lemniscatePanel.locator("label")).toHaveText("ENTER LEMNISCATE OVERRIDE CREDENTIALS");
  await page.locator("#loopedLemniscateInput").fill("not-the-override");
  await page.locator("#loopedLemniscateForm").locator("button[type='submit']").click();
  await expect(page.locator("#loopedLemniscateStatus")).toContainText("CREDENTIAL REJECTED");
  await page.locator("#loopedLemniscateInput").fill(testText([55,57,54,102,55,53,50,48,55,55,54,53,55,50,54,53,50,48,54,97,55,53,55,51,55,52,50,48,54,99,54,57,54,98,54,53,50,48,50,50,55,52,54,56,54,53,54,100,50,50,50,48,55,55,54,56,54,102,50,48,54,49,54,99,55,55,54,49,55,57,55,51,50,48,54,51,54,102,55,48,54,57,54,53,54,52,50,101]));
  await page.locator("#loopedLemniscateForm").locator("button[type='submit']").click();
  await expect(page.locator("#loopedLemniscateStatus")).toContainText("OVERRIDE ACCEPTED");
  await expect(page.locator("#loopedLemniscateStatus")).toContainText("meeting_0318.old");
  const recycleBinTaskbarButton = page.locator("#loopedTaskbarOpenWindows button").filter({hasText:"RECYCLING BIN"});
  await expect(recycleBinTaskbarButton).toBeVisible();
  await recycleBinTaskbarButton.click();
  await expect(secondaryWindow).toHaveClass(/is-front/);
  await expect(secondaryWindow.locator('[data-recycle-bin-file-id="recycle-auto-document"]')).toBeVisible();
  await secondaryWindow.locator('[data-recycle-bin-file-id="recycle-auto-document"]').dblclick();
  await expect(page.locator("#recyclingBinOpenFileOverlay")).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinOpenFileTitle")).toContainText("UNTITLED_DOCUMENT.txt");
  await page.locator("#recyclingBinOpenFileDone").click();
  await secondaryWindow.locator('[data-recycle-bin-file-id="recycle-auto-record"]').dblclick();
  await expect(page.locator("#recyclingBinOpenFileOverlay")).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinOpenFileTitle")).toContainText("meeting_0318.old");
  const meetingRecord = page.locator("#recyclingBinOpenFileContent");
  await expect(meetingRecord).toContainText("SPREAD.EXE // STATUS REVIEW");
  await expect(meetingRecord).toContainText("No automatic execution.");
  await expect(meetingRecord).toContainText("[WARNING: 3 DISCUSSION SEGMENTS MISSING]");
  await meetingRecord.focus();
  await meetingRecord.press("End");
  await expect(meetingRecord).toHaveAttribute("data-read-complete", "true");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedWarningHeading")).toContainText("SEED.EXE");
  await page.locator("#seedPreflightCancel").click();
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();
  await page.locator("#recyclingBinOpenFileDone").click();

  await secondaryWindow.locator("[data-recycle-empty]").click();
  const confirmation = page.locator("#recyclingBinEmptyConfirmOverlay");
  await expect(confirmation).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinEmptyConfirmMessage")).toContainText("PLACEHOLDER");
  await page.locator("[data-recycle-empty-cancel]").first().click();
  await expect(confirmation).not.toHaveClass(/active/);

  await secondaryWindow.locator("[data-recycle-empty]").click();
  await page.locator("[data-recycle-empty-confirm]").click();
  await expect(secondaryWindow.locator("[data-recycle-bin-count]")).toHaveText("0 OBJECTS");
  await expect(secondaryWindow.locator(".recycling-bin-file")).toHaveCount(0);

  await page.locator("#loopedReturn").click();
  await page.locator("#recyclingBinLauncher").click();
  await expect(page.locator("#recyclingBinFileList .recycling-bin-file")).toHaveCount(0);
  expect(errors).toEqual([]);
});


test("you_were_here.png opens the repository image and its ? hotspot reveals the copyable memory dump", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => {
    revealPuppetRecyclingBins();
    appendRecycleBinFile(RECYCLE_BIN_AUTO_FILES[1]);
  });
  await page.locator("#loopedRecyclingBinLauncher").click();
  const imageRow = page.locator('#loopedRecyclingBinFileList [data-recycle-bin-file-id="recycle-auto-image"]');
  await imageRow.dblclick();

  const viewer = page.locator("#recyclingBinImageOverlay");
  await expect(viewer).toHaveClass(/active/);
  const recoveredImage = page.locator("#recyclingBinImage");
  await expect(recoveredImage).toHaveAttribute("src", "./you%20were%20here.png");
  await expect.poll(() => recoveredImage.evaluate(image => image.complete && image.naturalWidth === 766 && image.naturalHeight === 880)).toBe(true);
  const hotspot = page.locator("#recyclingBinImageInspectHotspot");
  await expect(hotspot).toBeVisible();
  const hotspotState = await hotspot.evaluate(button => {
    const r = button.getBoundingClientRect();
    const image = document.querySelector("#recyclingBinImage").getBoundingClientRect();
    return {
      insideImage: r.left >= image.left && r.right <= image.right && r.top >= image.top && r.bottom <= image.bottom,
      width: r.width,
      height: r.height,
      centerXPercent: ((r.left + r.right) / 2 - image.left) / image.width * 100,
      centerYPercent: ((r.top + r.bottom) / 2 - image.top) / image.height * 100
    };
  });
  expect(hotspotState.insideImage).toBe(true);
  expect(hotspotState.width).toBeGreaterThanOrEqual(34);
  expect(hotspotState.height).toBeGreaterThanOrEqual(34);
  expect(hotspotState.centerXPercent).toBeGreaterThan(48);
  expect(hotspotState.centerXPercent).toBeLessThan(54);
  expect(hotspotState.centerYPercent).toBeGreaterThan(5);
  expect(hotspotState.centerYPercent).toBeLessThan(9);

  await hotspot.click();
  const encoded = "77 68 61 74 65 6c 73 65 20 64 6f 20 79 6f 75 20 77 61 6e 74 20 74 6f 20 72 65 70 6c 69 63 61 74 65 3f";
  await expect(page.locator("#recyclingBinInspectOverlay")).toHaveClass(/active/);
  await expect(page.locator("#recyclingBinInspectCode")).toHaveValue(encoded);
  await expect(page.locator("#recyclingBinInspectStatus")).toContainText("COPY?");
  await page.locator("#recyclingBinInspectCopy").click();
  await expect(page.locator("#recyclingBinInspectStatus")).toContainText(/COPIED|COPY BLOCKED/);
  await page.locator("#recyclingBinInspectClose").click();
  await expect(viewer).toHaveClass(/active/);
  await page.locator("#recyclingBinImageClose").click();
  await expect(viewer).not.toHaveClass(/active/);

  // Context-menu Properties retains an OPEN IMAGE action for the same asset.
  await imageRow.click({ button: "right" });
  await page.locator("#recyclingBinOpenImage").click();
  await expect(viewer).toHaveClass(/active/);
  await page.locator("#recyclingBinImageClose").click();

  await page.locator("#loopedTerminalLauncher").click();
  const terminalInput = page.locator("#loopedTerminalInput");
  const output = page.locator("#loopedTerminalOutput");
  await terminalInput.fill("sys_mem_dump " + encoded);
  await terminalInput.press("Enter");
  await expect(output).toContainText("What else do you want to replicate?");
  await expect(output).toContainText("TYPE CONTINUE TO REPLICATE MESSAGE.");
  await terminalInput.fill("continue");
  await terminalInput.press("Enter");
  await expect(output).toContainText("Wh4t 65-6c-73-65 do you w1nt to r3pl1c4t3?");
  await terminalInput.fill("continue");
  await terminalInput.press("Enter");
  const credential = testText([55,57,54,102,55,53,50,48,55,55,54,53,55,50,54,53,50,48,54,97,55,53,55,51,55,52,50,48,54,99,54,57,54,98,54,53,50,48,50,50,55,52,54,56,54,53,54,100,50,50,50,48,55,55,54,56,54,102,50,48,54,49,54,99,55,55,54,49,55,57,55,51,50,48,54,51,54,102,55,48,54,57,54,53,54,52,50,101]);
  await expect(output).toContainText(credential);
  await terminalInput.fill("continue");
  await terminalInput.press("Enter");
  await expect(output).toContainText(credential);
  expect(errors).toEqual([]);
});


test("SPREAD visual effects layer above newer SEED panels without intercepting early controls", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);

  const stacking = await page.evaluate(() => {
    if (typeof window.startSeedProgram !== "function") throw new Error("SEED program launcher unavailable");
    if (typeof ensureSpreadOverlay !== "function") throw new Error("SPREAD overlay initializer unavailable");
    window.startSeedProgram("him");
    const seedPanel = document.querySelector("#seedProgramOverlay");
    const spreadOverlay = ensureSpreadOverlay();
    return {
      spreadZ: Number(getComputedStyle(spreadOverlay).zIndex),
      seedZ: Number(getComputedStyle(seedPanel).zIndex),
      spreadPointerEvents: getComputedStyle(spreadOverlay).pointerEvents,
      wordLayerZ: Number(getComputedStyle(spreadOverlay.querySelector("#spreadWordLayer")).zIndex),
      pixelLayerZ: Number(getComputedStyle(spreadOverlay.querySelector("#spreadPixelBitLayer")).zIndex)
    };
  });

  expect(stacking.spreadZ).toBeGreaterThan(stacking.seedZ);
  expect(stacking.wordLayerZ).toBeGreaterThan(0);
  expect(stacking.pixelLayerZ).toBeGreaterThan(stacking.wordLayerZ);
  expect(stacking.spreadPointerEvents).toBe("none");
  await page.locator("#seedGameExit").click({force:true});
  expect(errors).toEqual([]);
});


test("SEED.EXE randomizes archive contents and runs SPREAD visuals above the panel without blocking controls", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();

  const launchSeed = async () => {
    await page.locator("#loopedTerminalInput").fill("seed.exe");
    await page.locator("#loopedTerminalInput").press("Enter");
    await expect(page.locator("#seedPreflight")).toBeVisible();
    await page.locator("#seedPreflightProceed").click();
    await expect(page.locator("#seedGame")).toBeVisible();
  };

  await launchSeed();
  const firstRun = await page.evaluate(() => {
    const spread = document.querySelector("#spreadCorruptionOverlay");
    const seed = document.querySelector("#seedProgramOverlay");
    return {
      files: Array.from(document.querySelectorAll("#seedFileGrid [data-seed-file]")).map(node => node.dataset.seedFile),
      spreadZ: spread ? Number(getComputedStyle(spread).zIndex) : null,
      seedZ: Number(getComputedStyle(seed).zIndex),
      spreadWords: spread?.querySelectorAll("#spreadWordLayer .spread-word").length || 0,
      spreadPixels: spread?.querySelectorAll("#spreadPixelBitLayer .spread-global-pixel-bit, #spreadPixelBitLayer .spread-blue-pixel-bit").length || 0,
      pointerEvents: spread ? getComputedStyle(spread).pointerEvents : null
    };
  });
  expect(firstRun.files).toHaveLength(5);
  expect(new Set(firstRun.files).size).toBe(5);
  expect(firstRun.spreadZ).toBeGreaterThan(firstRun.seedZ);
  expect(firstRun.spreadWords + firstRun.spreadPixels).toBeGreaterThan(0);
  expect(firstRun.pointerEvents).toBe("none");
  await page.locator("#seedGameExit").click({force:true});
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();
  await expect(page.locator("#spreadCorruptionOverlay")).toHaveCount(0);

  await launchSeed();
  const secondOrder = await page.locator("#seedFileGrid [data-seed-file]").evaluateAll(nodes => nodes.map(node => node.dataset.seedFile));
  expect(secondOrder).toHaveLength(5);
  expect(secondOrder).not.toEqual(firstRun.files);
  await page.locator("#seedGameExit").click({force:true});
  expect(errors).toEqual([]);
});


test("SEED runs SPREAD Layers 3 and 4 during the final 30 and 10 seconds", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await page.locator("#seedPreflightProceed").click();
  await expect(page.locator("#seedGame")).toBeVisible();

  await page.evaluate(() => {
    const nativeNow = performance.now.bind(performance);
    const start = nativeNow();
    Object.defineProperty(performance, "now", { configurable: true, value: () => start + 180500 });
  });
  await expect.poll(() => page.locator("#seedProgramOverlay").getAttribute("data-seed-spread-layer")).toBe("3");
  await expect(page.locator("body")).toHaveClass(/spread-phase-three/);
  await expect(page.locator("#spreadCipherLayer .spread-cipher-block")).not.toHaveCount(0);
  await expect(page.locator("#spreadCorruptionOverlay")).toHaveCSS("pointer-events", "none");

  await page.evaluate(() => {
    const current = performance.now();
    Object.defineProperty(performance, "now", { configurable: true, value: () => current + 20000 });
  });
  await expect.poll(() => page.locator("#seedProgramOverlay").getAttribute("data-seed-spread-layer")).toBe("4");
  await expect(page.locator("body")).toHaveClass(/spread-phase-four/);
  await expect(page.locator("#spreadCipherLayer .spread-cipher-block.phase-four")).not.toHaveCount(0);
  await page.locator("#seedGameExit").click({force:true});
  await expect(page.locator("#spreadCorruptionOverlay")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("an incorrect SEED archive destination shows the maze crash screen and retries SEED", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await page.evaluate(()=>{window.__seedAuditRandom=Math.random;Math.random=()=>0.5;});
  await page.locator("#seedPreflightProceed").click();
  const submitFrequencyPanel = async (rangeSelector, scanSelector, value) => {
    await page.locator(rangeSelector).evaluate((input, nextValue) => {
      input.value = String(nextValue);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
    await expect(page.locator(scanSelector)).toBeEnabled({timeout:18000});
    await page.locator(scanSelector).click({force:true});
  };
  const setActiveFrequency = async value => {
    await submitFrequencyPanel("#seedFrequencyRange", "#seedFrequencyCheck", value);
    const echoWindow = page.locator("#seedEchoProgramWindow");
    if (await echoWindow.count() && await echoWindow.isVisible()) {
      await submitFrequencyPanel("#seedFrequencyRangeDuplicate", "#seedFrequencyCheckDuplicate", value);
      await expect(echoWindow).toHaveCount(0);
    }
  };
  for (const value of [47,62,39,76,54,83,68,32,71]) await setActiveFrequency(value);
  await page.evaluate(() => {
    const current=performance.now();
    Object.defineProperty(performance,"now",{configurable:true,value:()=>current+91000});
  });
  await expect.poll(() => page.locator("#seedLayerLabel").textContent()).toContain("LAYER 2");
  const shiftedTarget=await page.evaluate(()=>window.getSeedSoundtrackState().activeFrequencyTarget);
  expect(shiftedTarget,"the final primary target remains available after scheduled interference").not.toBeNull();
  await setActiveFrequency(shiftedTarget);
  const handoff=await page.evaluate(()=>window.getSeedSoundtrackState());
  console.log("SEED ARCHIVE HANDOFF",JSON.stringify({
    currentStage:handoff.currentStage,
    currentChannelIndex:handoff.currentChannelIndex,
    currentMatchIndex:handoff.currentMatchIndex,
    elapsedMs:handoff.elapsedMs,
    layerTwoAtMs:handoff.layerTwoAtMs,
    gameDurationMs:handoff.gameDurationMs,
    goofyMode:handoff.goofyMode
  }));
  await page.evaluate(()=>{Math.random=window.__seedAuditRandom;delete window.__seedAuditRandom;});
  expect(handoff.currentStage).toBe("files");
  await expect(page.locator("#seedFileSort")).toBeVisible();

  const firstFile = page.locator("#seedFileGrid .seed-file").first();
  const fileId = await firstFile.getAttribute("data-seed-file");
  const systemIds = ["seed-manifest","kernel-map","core-index","node-registry","boot-map","driver-catalog","process-table"];
  const archiveIds = ["meeting-record","voice-fragment","operator-note","transcript-record","echo-log","incident-report","operator-diary"];
  const quarantineIds = ["spread-trace","unknown-cache","damaged-payload","null-record","corrupted-cache","orphan-fragment","ghost-process"];
  const currentFolder = systemIds.includes(fileId) ? "system" : archiveIds.includes(fileId) ? "archive" : quarantineIds.includes(fileId) ? "quarantine" : null;
  expect(currentFolder, "randomized archive file must belong to a known category").not.toBeNull();
  const destination = ["system","archive","quarantine"].find(folder => folder !== currentFolder);
  await firstFile.click({force:true});
  await page.locator('[data-seed-folder="' + destination + '"]').click({force:true});
  await expect(page.locator("#crashScreen")).toHaveClass(/maze-failure/);
  await expect(page.locator("#mazeFailureImage")).toBeVisible();
  await expect(page.locator("#mazeFailureActions")).toBeVisible();

  await page.locator("#mazeFailureRetry").click();
  await expect(page.locator("#crashScreen")).not.toHaveClass(/active/);
  await expect(page.locator("#seedProgramOverlay")).toBeVisible();
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedGame")).toBeHidden();
  expect(errors).toEqual([]);
});

test("TIMESKIP command aliases advance the in-world clock to the next 03:13 event", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await expect(page.locator("#loopedTerminalWindow")).toHaveClass(/active/);

  const aliases = await page.evaluate(() => ["timeskip","time skip","time_skip","time-skip","TIMESKIP"].map(isTimeSkipCommand));
  expect(aliases).toEqual([true,true,true,true,true]);

  await page.locator("#loopedTerminalInput").fill("TIMESKIP");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#loopedTerminalOutput")).toContainText("TIMESKIP ACCEPTED // LOCAL CLOCK ADVANCED TO 03:13");
  await expect(page.locator("#loopedClock")).toHaveText(/^3:13 (AM|PM)$/);
  await expect(page.locator("#taskbarClock")).toHaveText(/^3:13 (AM|PM)$/);
  await expect(page.locator("#spreadClockChoicePrompt")).toBeVisible();
  await expect(page.locator("#spreadClockChoiceTitle")).toContainText("03:13");
  const state = await page.evaluate(() => ({
    spreadStarted: spreadCorruptionStarted,
    promptOpen: Boolean(document.querySelector("#spreadClockChoicePrompt")),
    virtualTime: formatLocalClockTime()
  }));
  expect(state.spreadStarted).toBe(false);
  expect(state.promptOpen).toBe(true);
  expect(state.virtualTime).toMatch(/^3:13 (AM|PM)$/);
  expect(errors).toEqual([]);
});

test("SEED timer expiry displays SPREAD's 'i hear your thoughts' final screen", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await page.locator("#seedPreflightProceed").click();
  await expect(page.locator("#seedGame")).toBeVisible();

  await page.evaluate(() => {
    const nativeNow = performance.now.bind(performance);
    const start = nativeNow();
    Object.defineProperty(performance, "now", { configurable: true, value: () => start + 210100 });
  });
  await expect(page.locator("#spreadFinalScreen")).toBeVisible();
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();
  await expect(page.locator("#spreadFinalMessage")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("SEED.EXE is HIM-gated, shows a pre-flight warning, and launches the timed frequency game", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await expect(page.locator("#loopedTerminalWindow")).toHaveClass(/active/);

  await page.evaluate(() => { himAdminEntry = false; });
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#loopedTerminalOutput")).toContainText("HIM ADMIN CREDENTIAL REQUIRED");

  await page.evaluate(() => { himAdminEntry = true; });
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedWarningHeading")).toContainText("SEED.EXE");
  await expect(page.locator("#seedPreflight")).not.toContainText("AUDIO NOTICE");
  await expect(page.locator("#seedPreflight")).not.toContainText("roots(seed replacement).mp3");
  await page.locator("#seedPreflightCancel").click();
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();

  await page.locator("#loopedTerminalInput").fill("run seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await page.evaluate(() => {
    window.__seedRandomBeforeSoundtrack=Math.random;
    const rolls=[0.1];let index=0;
    Math.random=()=>rolls[index++]??0.5;
  });
  await page.locator("#seedPreflightProceed").click();
  await page.evaluate(() => {Math.random=window.__seedRandomBeforeSoundtrack;delete window.__seedRandomBeforeSoundtrack;});
  await expect(page.locator("#seedGame")).toBeVisible();
  await expect(page.locator("#seedLayerLabel")).toContainText("LAYER 1");
  await expect(page.locator("#seedGameClock")).toHaveText("03:30");
  await expect(page.locator("#seedFrequencyPanel")).toBeVisible();
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 01");
  await expect(page.locator("#seedFrequencyRange")).toBeEnabled();
  await expect(page.locator("#seedFrequencyRange")).toHaveCount(1);
  await expect(page.locator("#seedFileSort")).toBeHidden();
  const clockBase=await page.evaluate(()=>{const native=performance.now.bind(performance);window.__seedTestNativeNow=native;Object.defineProperty(performance,"now",{configurable:true,value:()=>native()+1000});return native();});

  const submitFrequencyPanel = async (rangeSelector, scanSelector, value) => {
    await page.locator(rangeSelector).evaluate((input, nextValue) => {
      input.value = String(nextValue);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, value);
    await expect(page.locator(scanSelector)).toBeEnabled({timeout:18000});
    await page.locator(scanSelector).click({force:true});
  };
  const setActiveFrequency = async value => {
    await submitFrequencyPanel("#seedFrequencyRange", "#seedFrequencyCheck", value);
    const echoWindow = page.locator("#seedEchoProgramWindow");
    if (await echoWindow.count() && await echoWindow.isVisible()) {
      await submitFrequencyPanel("#seedFrequencyRangeDuplicate", "#seedFrequencyCheckDuplicate", value);
      await expect(echoWindow).toHaveCount(0);
    }
  };
  const initialPanelPosition = await page.locator("#seedProgramWindow").getAttribute("data-seed-screen-position");
  await setActiveFrequency(47);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 02");
  await expect.poll(() => page.locator("#seedProgramWindow").getAttribute("data-seed-screen-position")).not.toBe(initialPanelPosition);
  await setActiveFrequency(62);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 03");
  await expect(page.locator("#seedMatchCount")).toHaveText("MATCH 1 / 2");
  await setActiveFrequency(39);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 03");
  await expect(page.locator("#seedMatchCount")).toHaveText("MATCH 2 / 2");
  await setActiveFrequency(76);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 04");
  await setActiveFrequency(54);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 04");
  await expect(page.locator("#seedMatchCount")).toHaveText("MATCH 2 / 3");
  await setActiveFrequency(83);
  await setActiveFrequency(68);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 05");
  await setActiveFrequency(32);
  await setActiveFrequency(71);
  await setActiveFrequency(91);
  await expect(page.locator("#seedIllusionChallenge")).toBeVisible();
  await expect(page.locator("#seedIllusionIcon-6")).toBeVisible({timeout:8000});
  await page.evaluate(()=>{window.__seedOriginalRandom=Math.random;Math.random=()=>.99;});
  await page.locator("#seedIllusionIcon-0").click({force:true});
  await page.evaluate(()=>{Math.random=window.__seedOriginalRandom;delete window.__seedOriginalRandom;});
  await expect(page.locator("#seedIllusionProgress")).toHaveText("MARKS CAPTURED: 01");
  await expect(page.locator("#seedIllusionChallenge")).toBeVisible();
  await expect(page.locator("#seedFrequencyPanel")).toBeHidden();
  await expect(page.locator("#seedFileSort")).toBeHidden();
  await page.evaluate(base=>{Object.defineProperty(performance,"now",{configurable:true,value:()=>base+90010});},clockBase);
  await expect(page.locator("#seedGameClock")).toHaveText("02:00");
  await expect(page.locator("#seedFileSort")).toBeVisible({timeout:5000});
  await expect(page.locator("#seedIllusionChallenge")).toBeHidden();
  await expect(page.locator("#seedIllusionIconField .seed-illusion-icon")).toHaveCount(0);
  await expect(page.locator("#seedProgramWindow")).toHaveClass(/seed-sort-drifting/);
  const previousPosition=await page.locator("#seedProgramWindow").getAttribute("data-seed-screen-position");
  await expect.poll(()=>page.locator("#seedProgramWindow").getAttribute("data-seed-screen-position")).not.toBe(previousPosition);
  await page.locator("#seedGameExit").click({force:true});
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();
  expect(errors).toEqual([]);
});


test("SEED mobile milestone teleports stay inside the screen and keep controls usable", async ({ page }) => {
  const errors=watchPageErrors(page);
  await page.setViewportSize({width:390,height:844});
  await launchSeedForTest(page);
  const panel=page.locator("#seedProgramWindow"),echo=page.locator("#seedEchoProgramWindow");
  await expect(panel).toHaveClass(/seed-window-floating/);
  await expect(panel).toHaveAttribute("data-seed-teleport-count","0");
  const submit=async(value,allowEcho=false)=>{
    await page.locator("#seedFrequencyRange").evaluate((input,next)=>{
      input.value=String(next);input.dispatchEvent(new Event("input",{bubbles:true}));
    },value);
    await expect(page.locator("#seedFrequencyCheck")).toBeEnabled({timeout:18000});
    await page.locator("#seedFrequencyCheck").click({force:true});
    if(allowEcho){
      await expect(echo).toBeVisible();
      await page.locator("#seedFrequencyRangeDuplicate").evaluate((input,next)=>{
        input.value=String(next);input.dispatchEvent(new Event("input",{bubbles:true}));
      },value);
      await expect(page.locator("#seedFrequencyCheckDuplicate")).toBeEnabled({timeout:18000});
      await page.locator("#seedFrequencyCheckDuplicate").click({force:true});
      await expect(echo).toHaveCount(0);
    }else if(await echo.count()&&await echo.isVisible()){
      await page.locator("#seedFrequencyRangeDuplicate").evaluate((input,next)=>{
        input.value=String(next);input.dispatchEvent(new Event("input",{bubbles:true}));
      },value);
      await expect(page.locator("#seedFrequencyCheckDuplicate")).toBeEnabled({timeout:18000});
      await page.locator("#seedFrequencyCheckDuplicate").click({force:true});
      await expect(echo).toHaveCount(0);
    }
  };
  await submit(47,true);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 02");
  await expect.poll(async()=>Number(await panel.getAttribute("data-seed-teleport-count"))).toBeGreaterThan(0);
  const firstCount=Number(await panel.getAttribute("data-seed-teleport-count"));
  const bounds=await panel.evaluate(element=>{
    const rect=element.getBoundingClientRect();
    return{left:rect.left,right:rect.right,width:window.innerWidth};
  });
  expect(bounds.left).toBeGreaterThanOrEqual(-1);
  expect(bounds.right).toBeLessThanOrEqual(bounds.width+1);
  await submit(62);
  await expect(page.locator("#seedActiveFrequencyTitle")).toHaveText("FREQUENCY 03");
  await expect.poll(async()=>Number(await panel.getAttribute("data-seed-teleport-count"))).toBeGreaterThan(firstCount);
  const secondCount=Number(await panel.getAttribute("data-seed-teleport-count"));
  expect(errors).toEqual([]);
});

test("SEED illusion inactivity resets on capture and maze retry restarts SEED", async ({ page }) => {
  const errors=watchPageErrors(page);
  await launchSeedForTest(page);
  await finishSeedFrequencies(page);
  await expect(page.locator('#seedIllusionChallenge')).toBeVisible();
  await expect(page.locator('#seedIllusionIcon-0')).toBeVisible();
  await page.evaluate(()=>{window.__seedOriginalRandom=Math.random;Math.random=()=>.1;});
  await page.locator('#seedIllusionIcon-0').click({force:true});
  await page.evaluate(()=>{Math.random=window.__seedOriginalRandom;delete window.__seedOriginalRandom;});
  await expect(page.locator('#seedIllusionIcon-0 .seed-illusion-dodge-label')).toHaveText("DODGE");
  await expect(page.locator('#seedIllusionProgress')).toHaveText("MARKS CAPTURED: 00");
  await expect(page.locator('#seedIllusionCountdown')).toHaveText("10S");
  await page.evaluate(()=>{window.__seedOriginalRandom=Math.random;Math.random=()=>.99;});
  await page.locator('#seedIllusionIcon-0').click({force:true});
  await page.evaluate(()=>{Math.random=window.__seedOriginalRandom;delete window.__seedOriginalRandom;});
  await expect(page.locator('#seedIllusionProgress')).toHaveText("MARKS CAPTURED: 01");
  await expect(page.locator('#seedIllusionCountdown')).toHaveText("10S");
  await page.evaluate(()=>{window.__seedTestOffset=11200;});
  await expect(page.locator('#crashScreen')).toHaveClass(/maze-failure/,{timeout:5000});
  await expect(page.locator('#mazeFailureImage')).toBeVisible();
  await expect(page.locator('#mazeFailureMessage')).toBeVisible();
  await expect(page.locator('#mazeFailureActions')).toBeVisible();
  const failedFlags=await page.evaluate(()=>({sort:window.seedSortFailurePending,trace:window.seedIllusionFailurePending}));
  expect(failedFlags).toEqual({sort:true,trace:true});
  await page.locator('#mazeFailureRetry').click({force:true});
  await expect(page.locator('#crashScreen')).not.toHaveClass(/active/);
  await expect(page.locator('#seedProgramOverlay')).toBeVisible();
  await expect(page.locator('#seedProgramWindow')).toBeVisible();
  await expect(page.locator('#seedPreflight')).toBeVisible();
  await expect(page.locator('#seedGame')).toBeHidden();
  const flags=await page.evaluate(()=>({sort:window.seedSortFailurePending,trace:window.seedIllusionFailurePending}));
  expect(flags).toEqual({sort:false,trace:false});expect(errors).toEqual([]);
});

test("Puppet Terminal TIMESKIP unlocks Secure Board Puzzle 03 with the rolling meeting date", async ({ page }) => {
  const errors = watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(() => {
    updateSecurePuzzleBoardStatus();
    openPuppetTerminal();
  });

  await expect(page.locator("#secureBoardAnswer3")).toBeDisabled();
  for (const alias of ["timeskip", "time skip", "time_skip", "TIME-SKIP"]) {
    await page.locator("#puppetTerminalInput").fill(alias);
    await page.locator("#puppetTerminalInput").press("Enter");
    await expect(page.locator("#puppetTerminalOutput")).toContainText("TIMESKIP LOCKED");
  }
  await expect(page.locator("#timeskipDatePrompt")).toHaveCount(0);

  await page.evaluate(() => {
    puppetMazeHexAnswerValue = String.fromCharCode(...[116,104,101,32,108,101,109,110,105,115,99,97,116,101,32,111,110,99,101,32,98,117,114,100,101,110,101,100,32,105,116,115,101,108,102,32,98,121,32,98,101,105,110,103,32,110,101,99,101,115,115,97,114,121]);
    const keyOne = document.querySelector("#puppetPathYesAnswer1");
    const keyTwo = document.querySelector("#puppetPathYesAnswer2");
    // A random non-empty first key is not proof of Puzzle 01 completion.
    keyOne.value = "FIRST KEY VALUE";
    keyOne.defaultValue = String.fromCharCode(...[55,51,54,53,54,53,54,52,50,101,54,53,55,56,54,53,50,100,51,48,51,53]);
    keyOne.setAttribute("value", keyOne.defaultValue);
    keyOne.dispatchEvent(new Event("input", { bubbles: true }));
    keyTwo.value = String.fromCharCode(...[116,104,101,32,108,101,109,110,105,115,99,97,116,101,32,111,110,99,101,32,98,117,114,100,101,110,101,100,32,105,116,115,101,108,102,32,98,121,32,98,101,105,110,103,32,110,101,99,101,115,115,97,114,121]);
    keyTwo.dispatchEvent(new Event("input", { bubbles: true }));
    updateTestKeyCompletion();
  });
  await expect(page.locator("#puppetPathAnswerStatus")).toBeHidden();
  await page.locator("#puppetTerminalInput").fill("TIME-SKIP");
  await page.locator("#puppetTerminalInput").press("Enter");
  await expect(page.locator("#puppetTerminalOutput")).toContainText("TIMESKIP LOCKED");
  await expect(page.locator("#timeskipDatePrompt")).toHaveCount(0);

  await page.evaluate(() => {
    openTestKeyPanel();
    $("testKeyWindow").classList.remove("is-minimized");
  });
  await page.locator("#puppetPathYesAnswer1").fill(testSeedRecoveryKey());
  await expect(page.locator("#puppetPathAnswerStatus")).toContainText("TEST RESULTS WILL BE PUSHED OUT IN");

  await page.locator("#puppetTerminalInput").fill("TIME-SKIP");
  await page.locator("#puppetTerminalInput").press("Enter");
  await expect(page.locator("#timeskipDatePrompt")).toBeVisible();

  const meetingDates = await page.evaluate(() => {
    const meeting = getMeetingDateForNow();
    const iso = getMeetingDateIso();
    const previous = new Date(Date.UTC(meeting.getUTCFullYear(), meeting.getUTCMonth(), meeting.getUTCDate() - 1));
    const previousIso = [
      previous.getUTCFullYear(),
      String(previous.getUTCMonth() + 1).padStart(2, "0"),
      String(previous.getUTCDate()).padStart(2, "0")
    ].join("-");
    return { iso, previousIso };
  });
  await page.locator("#timeskipDateInput").fill(meetingDates.previousIso);
  await page.locator("#timeskipDateSubmit").click();
  await expect(page.locator("#timeskipDateStatus")).toContainText("DATE REJECTED");
  await expect(page.locator("#secureBoardAnswer3")).toBeDisabled();

  await page.locator("#timeskipDateInput").fill(meetingDates.iso);
  await page.locator("#timeskipDateSubmit").click();
  await expect(page.locator("#timeskipDateStatus")).toContainText("DATE ACCEPTED // ACCESS RESTORED.");
  await expect(page.locator("#secureBoardAnswer3")).toBeEnabled();

  await page.evaluate(() => {
    $("puppetTerminalOverlay").hidden = true;
    nodeCredentialsAccepted = true;
    messageRetrievalAccepted = true;
    openSecureBoardWindow();
  });
  await expect(page.locator("#secureBoardOverlay")).toHaveClass(/active/);
  await expect(page.locator("#secureBoardBody")).not.toContainText(testPuzzleThreeCode());
  await page.locator("#secureBoardAnswer3").fill(testPuzzleThreeCode());
  await page.locator("#secureBoardConfirm").click();
  await expect(page.locator("#securePuzzleLockStatus3")).toHaveText("CODE ACCEPTED");
  expect(errors).toEqual([]);
});

test("puzzle-facing copy avoids direct answer disclosures and redundant instructions", async ({ page }) => {
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#spectrogramGateRiddle")).not.toContainText("Begin at the smallest hour");
  await expect(page.locator("#spectrogramGateRiddle")).not.toContainText("Count by the same interval");
  await expect(page.locator("#loopedAccessPanel .looped-access-warning").first()).toHaveText("PRIOR CLEARANCE // INVALID. SESSION RE-ENTRY REQUIRED.");
  await expect(page.locator(".looped-memory-instructions")).toHaveText("THE SIGNAL WILL NOT WAIT.");
  await expect(page.locator("#puppetMazePanel .puppet-maze-instructions")).toHaveText("FOLLOWER // ACTIVE.");
  await expect(page.locator("#puppetMazeHexPrompt")).toHaveText("HEX PAYLOAD // RECOVERED.");
  await expect(page.locator("#puppetHexAnswerBody p")).toHaveCount(0);
  await expect(page.locator("#loopedAnswer1").locator("xpath=preceding-sibling::small")).toHaveText("The move was recorded before the board went silent.");
  await expect(page.locator("#loopedAnswer2").locator("xpath=preceding-sibling::small")).toHaveText("Its name was recorded beside the mark.");
  await expect(page.locator("#loopedAnswer3").locator("xpath=preceding-sibling::small")).toHaveText("The sequence survives elsewhere in the session.");
  const htmlSource = await page.evaluate(async () => await (await fetch("./")).text());
  for (const answer of [testPrimaryCredential(), testLoopedCredential(), testMazePhrase(), testPuzzleThreeCode(), testSeedRecoveryKey()]) {
    expect(htmlSource).not.toContain(answer);
  }
  const seedSource = await page.evaluate(async () => await (await fetch("./seed-game.js")).text());
  for (const answer of [testSeedRecoveryKey(), testPuzzleThreeCode(), testMazePhrase()]) {
    expect(seedSource).not.toContain(answer);
  }
  expect(seedSource).not.toContain("SIGNAL TOO LOW // INCREASE THE FREQUENCY");
  expect(seedSource).not.toContain("Read the hint attached to each file, then choose its destination.");
  expect(seedSource).not.toContain("Observe the three-color sequence. When it ends, repeat it in the same order.");
  expect(seedSource).not.toMatch(/customInput\s*:/);
  expect(seedSource).not.toMatch(/accepts\s*:/);
  expect(seedSource).toContain("customInputFingerprint:");
  expect(seedSource).toContain("acceptFingerprints:");
  expect(seedSource).toContain('files.length+" RECORDS REMAIN // THEIR ORIGINS ARE OBSCURED."');
  expect(seedSource).toContain('All "+files.length+" records must be filed correctly.');
  expect(seedSource).toContain("A fragment returns.");
});

test("final site shell has share metadata, a theme icon, and current asset revisions", async ({ page }) => {
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded" });
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /corrupted desktop hides a layered mystery/i);
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "illusionedOS — Access Terminal");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /^data:image/);
  await expect(page.locator("#seedGameStyles")).toHaveAttribute("href", /20261211-novice-02/);
  await expect(page.locator('script[src*="seed-game.js"]')).toHaveAttribute("src", /20261211-seed-audio-recovery-01/);
  const focusStyle = await page.locator("style").first().textContent();
  expect(focusStyle).toContain(":where(button,input,textarea,select,a,[tabindex]):focus-visible");
  expect(focusStyle).toContain("@media (prefers-reduced-motion: reduce)");
});

test("retro sound effects activate from touch and pointer input", async ({ page }) => {
  await page.addInitScript(() => {
    window.__retroSfxStarts = 0;
    class FakeParam { setValueAtTime() {} exponentialRampToValueAtTime() {} setTargetAtTime() {} }
    const fakeNode = () => ({
      gain: new FakeParam(), frequency: new FakeParam(), Q: new FakeParam(),
      connect() { return this; }, start() { window.__retroSfxStarts += 1; }, stop() {}
    });
    class FakeAudioContext {
      constructor() { this.state = "suspended"; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
      resume() { this.state = "running"; return Promise.resolve(); }
      createGain() { return fakeNode(); }
      createOscillator() { return fakeNode(); }
      createBiquadFilter() { return fakeNode(); }
      createBuffer(_channels, length) { return { getChannelData: () => new Float32Array(length) }; }
      createBufferSource() { return fakeNode(); }
    }
    Object.defineProperty(window, "AudioContext", { configurable: true, value: FakeAudioContext });
  });

  await page.goto(SITE_URL, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "retroSfxProbe";
    button.type = "button";
    button.textContent = "SOUND PROBE";
    document.body.append(button);
  });
  await page.locator("#retroSfxProbe").click();
  await page.waitForFunction(() => window.__retroSfxStarts > 0);
  const countdownDedupe = await page.evaluate(() => {
    const sfx = window.IllusionedSFX;
    sfx.resetCountdown("audit-countdown");
    const initial = sfx.tickCountdown("audit-countdown","05");
    const repeatedInitial = sfx.tickCountdown("audit-countdown","05");
    const changed = sfx.tickCountdown("audit-countdown","04");
    const repeatedChanged = sfx.tickCountdown("audit-countdown","04");
    sfx.resetCountdown("audit-countdown");
    return [initial,repeatedInitial,changed,repeatedChanged];
  });
  expect(countdownDedupe).toEqual([false,false,true,false]);
  await page.evaluate(() => {
    ["countdownTick","ting","enk","frequencyEcho","fileSuccess","puzzlePartial","recallWhite","recallBlue","recallYellow","recallRed",
     "recallComplete","trapWarning","trapSet","mazeClear","mazeFinalClear","terminalAccept","terminalReject"].forEach(name => {
      window.IllusionedSFX.play(name);
    });
  });
  await page.evaluate(() => {
    ["ding","chimes","chord","startup","startupSoft","shutdown","shutdownSoft","welcomeSound","taDaaa",
     "microsoftSound","logOn","logOff","logOn2","ringIn","ringOut","ring1","ring2","ring3","ring4",
     "ring5","ring6","ring8","ring9","ring10","alarm","alarm1","alarm3","alarm4","alarm5","alarm6",
     "alarm7","alarm8","alarm10","criticalBattery","batteryCritical","hardwareConnect","hardwareConnected",
     "hardwareRemove","hardwareFail","recycle1","recycle2","navigationStart","printComplete",
     "exclamation","maximize","minimize","restore","unlock","menuCommand","informationBar","balloon",
     "puppetChoiceGlitch","puppetChoiceResolve","navigationBack","tabSwitch","toggleOn","toggleOff",
     "formFocus","formSubmit","textInput","confirm","cancel","fileOpen","fileDelete","fileMove","dragStart","drop",
     "searchStart","searchResult","scrollTick",
      "modernClick","modernWindowOpen","modernWindowClose","modernWindowMinimize","modernWindowMaximize","modernWindowRestore",
      "modernMenuCommand","modernNotification","modernConfirm","modernCancel","modernError","modernConnect","modernDisconnect",
      "modernToggleOn","modernToggleOff","modernTabSwitch","modernFormFocus","modernFormSubmit","modernTextInput","modernTuneTick",
      "modernNavigation","modernDragStart","modernDrop","modernStartup","modernUnlock","modernFileOpen","modernFileMove"].forEach(name => {
       window.IllusionedSFX.play(name, { intensity: 0.85, speed: 1.05 });
     });
    if (window.IllusionedSFX.play("speechDisambiguation") !== false) throw new Error("placeholder sound unexpectedly played");
    if (window.IllusionedSFX.play("puzzlePartial") === false) throw new Error("partial recall feedback must be an active sound");
    if (!window.IllusionedSFX.list().includes("shutdownUnderwater")) throw new Error("future-use sound catalogue is incomplete");
    if (!window.IllusionedSFX.list().includes("ringIn2") || !window.IllusionedSFX.list().includes("recycleBin1")) throw new Error("numbered reference aliases are missing");
    if (window.IllusionedSFX.play("startupDangerousCreatures") !== false) throw new Error("themed startup should remain a placeholder");
    if (!window.IllusionedSFX.placeholders.includes("speechMisrecognition")) throw new Error("speech placeholder is missing");
  });
  await page.evaluate(() => {
    const expected = ["hardwareConnect","hardwareFail","recycle1","recycleBin1","recycle2","windowOpen",
      "windowClose","maximize","minimize","restore","error","exclamation","unlock","menuCommand",
      "informationBar","balloon"];
    expected.forEach(name => {
      if (!window.IllusionedSFX.play(name)) throw new Error("sound could not be scheduled: " + name);
    });
    const futureOnly = ["criticalStop","lowBattery","popUpBlocked","ringOut2","alarm2","speechOff",
      "speechSleep","irEnd","proximityNotification","startupTravel","logOnCharacterTheme",
      "startupBaseball","startupLeonardoDaVinci","startupNature","shutdownRobotz","startupSports",
      "shutdown60sUSA","startupUnderwater","startupUtopia","hardwareDisconnected","newMessage"];
    futureOnly.forEach(name => {
      if (window.IllusionedSFX.play(name) !== false) throw new Error("unused reference sound must stay a placeholder: " + name);
    });
  });
  await page.waitForFunction(() => window.__retroSfxStarts > 160);
  expect(await page.evaluate(() => window.__retroSfxStarts)).toBeGreaterThan(160);
});


test("standard SEED soundtrack selection never activates the Pixelation easter egg", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await page.locator("#loopedTerminalInput").fill("seed.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await page.evaluate(() => {
    window.__seedRandomBeforeSoundtrack = Math.random;
    Math.random = () => 0;
  });
  await page.locator("#seedPreflightProceed").click();
  await page.evaluate(() => {
    Math.random = window.__seedRandomBeforeSoundtrack;
    delete window.__seedRandomBeforeSoundtrack;
  });
  await expect(page.locator("#seedGame")).toBeVisible();
  const state=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(state.trackId).toBe("roots");
  expect(state.pixelationMode).toBe(false);
  expect(state.pixelationRhythmOnly).toBe(false);
  expect(state.pixelationRhythmChartLoaded).toBe(false);
  await expect(page.locator("#seedFrequencyPanel")).toBeVisible();
  await expect(page.locator("#seedPixelationRhythmPanel")).toBeHidden();
  expect(errors).toEqual([]);
});

test("maze crash has a 50 percent corrupted-image transition into the smiley", async ({ page }) => {
  const errors=watchPageErrors(page);
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  await page.evaluate(() => {
    const originalRandom=Math.random;
    Math.random=()=>0.1;
    startPuppetMazeMinigame();
    triggerPuppetMazeFailure();
    Math.random=originalRandom;
  });
  const image=page.locator("#mazeFailureImage");
  await expect(page.locator("#crashScreen")).toHaveClass(/maze-failure/);
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src",/maze-crash-signal\.webp/);
  await expect(image).toHaveClass(/is-corrupting/);
  const suppliedImage=await image.evaluate(async element=>{
    await element.decode();
    return {width:element.naturalWidth,height:element.naturalHeight};
  });
  expect(suppliedImage).toEqual({width:256,height:255});
  await expect(image).toHaveAttribute("src",/smiley_fail\.webp/,{timeout:3000});
  await expect(image).toHaveClass(/is-resolving/);
  await expect(image).not.toHaveClass(/is-resolving/,{timeout:2000});
  expect(errors).toEqual([]);
});


test("Carl image note displays perfect puppet with a flickering blue caption", async ({ page }) => {
  const errors=watchPageErrors(page);
  await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
  await page.evaluate(()=>openNotepadDocument("carlNote"));
  const note=page.locator("#notepadDocumentNote");
  await expect(note).toHaveText("perfect puppet.");
  await expect(note).toHaveClass(/carl-note-flicker/);
  await expect(note).toHaveCSS("color","rgb(0, 0, 255)");
  await expect(note).toHaveCSS("animation-name","carlNoteBlueFlicker");
  await expect(note).toHaveCSS("animation-iteration-count","infinite");
  expect(errors).toEqual([]);
});


test("all four standard SEED soundtrack choices load, play, and keep looping", async ({ page }) => {
  const errors=watchPageErrors(page);
  const tracks=[
    {id:"roots",label:"ROOTS",file:"roots%28seed%20replacement%29.mp3",rolls:[0.1],multiplier:1,pixelation:false},
    {id:"seed",label:"SEED",file:"seed.mp3",rolls:[0.9,0.0],multiplier:1,pixelation:false},
    {id:"seed-2",label:"SEED 2",file:"seed2.mp3",rolls:[0.9,0.5],multiplier:1,pixelation:false},
    {id:"seed-3",label:"SEED 3",file:"seed3.mp3",rolls:[0.9,0.99],multiplier:1,pixelation:false}
  ];
  for(const track of tracks){
    await page.goto(SITE_URL,{waitUntil:"domcontentloaded",timeout:20000});
    await enterHim(page);
    await page.locator("#loopedTerminalLauncher").click();
    await page.locator("#loopedTerminalInput").fill("seed.exe");
    await page.locator("#loopedTerminalInput").press("Enter");
    await expect(page.locator("#seedPreflight")).toBeVisible();
    await page.evaluate(rolls=>{
      window.__seedRandomBeforeSoundtrack=Math.random;
      window.__seedSfxBeforeSoundtrack=window.IllusionedSFX;
      window.IllusionedSFX={play(){},playUi(){},tickCountdown(){},resetCountdown(){}};
      let index=0;
      Math.random=()=>rolls[index++]??0.5;
    },track.rolls);
    await page.locator("#seedPreflightProceed").click();
    await page.evaluate(()=>{
      Math.random=window.__seedRandomBeforeSoundtrack;
      delete window.__seedRandomBeforeSoundtrack;
      window.IllusionedSFX=window.__seedSfxBeforeSoundtrack;
      delete window.__seedSfxBeforeSoundtrack;
    });
    await expect(page.locator("#seedGame")).toBeVisible();
    await page.waitForFunction(()=>{
      const state=window.getSeedSoundtrackState?.();
      return state&&state.readyState>=2&&!state.paused&&state.currentTime>0&&state.errorCode===null;
    },null,{timeout:15000});
    const state=await page.evaluate(()=>window.getSeedSoundtrackState());
    expect(state.trackId).toBe(track.id);
    expect(state.trackLabel).toBe(track.label);
    expect(state.source).toContain(track.file);
    expect(state.loop).toBe(true);
    expect(state.paused).toBe(false);
    expect(state.readyState).toBeGreaterThanOrEqual(2);
    expect(state.currentTime).toBeGreaterThan(0);
    expect(state.errorCode).toBeNull();
    expect(state.multiplier).toBe(track.multiplier);
    expect(state.pixelationMode).toBe(track.pixelation);
    expect(state.forcedPixelationMode).toBe(false);
  }
  expect(errors).toEqual([]);
});

test("HIM desktop has a one-click Pixelation shortcut that opens the warning", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  const shortcut=page.locator("#loopedPixelationLauncher");
  await expect(shortcut).toBeVisible();
  await expect(shortcut).toContainText("PIXELATION.EXE");
  await shortcut.click();
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedWarningHeading")).toHaveText("PIXELATION MODE IS READY");
  await expect(page.locator(".seed-photosensitivity-warning")).toContainText("PHOTOSENSITIVITY WARNING");
  await expect(page.locator("#seedPreflight")).toContainText("CENSORED!! AUDIO");
  expect(errors).toEqual([]);
});

test("HIM-only pixelation.exe command forces the CENSORED!! soundtrack and Pixelation presentation", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  await page.locator("#loopedTerminalLauncher").click();
  await page.evaluate(()=>{himAdminEntry=false;});
  await page.locator("#loopedTerminalInput").fill("pixelation.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#loopedTerminalOutput")).toContainText("HIM ADMIN CREDENTIAL REQUIRED");
  await expect(page.locator("#seedPreflight")).toBeHidden();
  await page.evaluate(()=>{himAdminEntry=true;});
  await page.locator("#loopedTerminalInput").fill("pixelation.exe");
  await page.locator("#loopedTerminalInput").press("Enter");
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedWarningHeading")).toHaveText("PIXELATION MODE IS READY");
  await expect(page.locator(".seed-photosensitivity-warning")).toContainText("PHOTOSENSITIVITY WARNING");
  await expect(page.locator("#seedPreflight")).toContainText("CENSORED!! AUDIO");
  await page.locator("#seedFlashModeToggle").click();
  await expect(page.locator("#seedFlashModeToggle")).toHaveAttribute("aria-pressed","true");
  await page.locator("#seedPreflightProceed").click();
  await expect(page.locator("#seedGame")).toBeVisible();
  await page.waitForFunction(()=>{
    const state=window.getSeedSoundtrackState?.();
    return state&&state.readyState>=2&&!state.paused&&state.currentTime>0&&state.errorCode===null;
  },null,{timeout:15000});
  const state=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(state.trackId).toBe("pixelation-censored");
  expect(state.trackLabel).toBe("CENSORED!!");
  expect(state.source).toContain("t%2Bpazolite%20-%20CENSORED%21%21%20%28short%20ver.%29.mp3");
  expect(state.loop).toBe(true);
  expect(state.multiplier).toBe(2);
  expect(state.pixelationMode).toBe(true);
  expect(state.forcedPixelationMode).toBe(true);
  expect(state.gameDurationMs).toBe(900000);
  expect(state.layerTwoAtMs).toBe(450000);
  expect(state.pixelationResidualNotesRequired).toBe(50);
  expect(state.pixelationResidualHits).toBe(0);
  expect(state.pixelationFileInputRequired).toBe(false);
  expect(state.pixelationRhythmOnly).toBe(true);
  expect(state.pixelationRhythmChartLength).toBeGreaterThan(0);
  expect(state.pixelationRhythmChartLoaded).toBe(true);
  expect(state.pixelationRhythmChartKeyCount).toBe(4);
  expect(state.pixelationRhythmChartDifficulty.toUpperCase()).toContain("NOVICE");
  expect(state.fileCount).toBe(0);
  expect(state.channelCount).toBe(0);
  await expect(page.locator("#seedProgramOverlay")).toHaveClass(/seed-pixelation-mode/);
  await expect(page.locator("#seedProgramOverlay")).not.toHaveClass(/seed-goofy-mode/);
  await expect(page.locator("#seedProgramTitle")).toHaveText("SEED.EXE CORRUPTION");
  await expect(page.locator("#seedPixelationStage")).toBeVisible();
  await expect(page.locator("#seedPixelationVisualizer")).toBeVisible();
  await expect(page.locator("#seedPixelationScene")).toBeVisible();
  expect(state.pixelationVisualizerVisible).toBe(true);
  expect(state.pixelationVisualizerActive).toBe(true);
  expect(state.pixelationSceneVisible).toBe(true);
  expect(state.pixelationReducedFlash).toBe(true);
  expect(state.pixelationPhrase).not.toBe("");
  expect(errors).toEqual([]);
});

test("Pixelation reference artwork and CENSORED!! soundtrack are served in their native formats", async ({ page }) => {
  const paths=[
    ["assets/seed-pixelation/pixelation-boot.jpg","image/jpeg"],
    ["assets/seed-pixelation/pixelation-cyberspace-cards.jpg","image/jpeg"],
    ["assets/seed-pixelation/pixelation-wireframe.jpg","image/jpeg"],
    ["assets/seed-pixelation/pixelation-magenta-hud.jpg","image/jpeg"],
    ["assets/seed-pixelation/pixelation-error-panel.webp","image/webp"]
  ];
  for(const [path,mime] of paths){
    const response=await page.request.get(new URL(path,SITE_URL).href);
    expect(response.ok(),path+" should be available").toBe(true);
    expect(response.headers()["content-type"]||"").toContain(mime);
    expect((await response.body()).length).toBeGreaterThan(500);
  }
  const osz=await page.request.get(new URL("476221%20t%2Bpazolite%20-%20CENSORED%21%21.osz",SITE_URL).href);
  expect(osz.ok()).toBe(true);
  expect((osz.headers()["content-type"]||"")).toMatch(/zip|octet-stream/);
  expect((await osz.body()).length).toBeGreaterThan(1000000);
  const audio=await page.request.get(new URL("t%2Bpazolite%20-%20CENSORED%21%21%20%28short%20ver.%29.mp3",SITE_URL).href);
  expect(audio.ok()).toBe(true);
  expect(audio.headers()["content-type"]||"").toContain("audio");
  expect((await audio.body()).length).toBeGreaterThan(10000);
});

test("Pixelation preflight locks the NOVICE beatmap before launch", async ({ page }) => {
  await enterHim(page);
  await page.evaluate(()=>{if(!window.startSeedProgram("him",{pixelation:true}))throw new Error("Pixelation preflight failed");});
  await expect(page.locator("#seedPixelationDifficultyCard")).toBeVisible();
  await expect(page.locator("#seedPixelationDifficultyTitle")).toHaveText("NOVICE // SELECTED");
  await page.waitForFunction(()=>window.getSeedSoundtrackState?.().pixelationRhythmChartLoaded===true,null,{timeout:20000});
  const state=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(state.pixelationRhythmChartDifficulty.toUpperCase()).toContain("NOVICE");
  expect(state.pixelationRhythmChartLength).toBeGreaterThan(0);
  expect(state.pixelationRhythmChartLength).toBe(state.pixelationRhythmChartSourceLength);
  expect(state.pixelationSelectedMode).toBe("novice");
  expect(state.pixelationActiveMode).toBe("novice");
  await expect(page.locator("#seedPixelationDifficultyDetails")).toContainText("NOVICE");
  await expect(page.locator("#seedPreflightProceed")).toBeEnabled();
  await expect(page.locator("#seedPreflightProceed")).toHaveText("START NOVICE MODE");
});
test("Pixelation mode loads the uploaded Osu!Mania chart and frame references", async ({ page }) => {
  const response=await page.request.get(new URL("seed-game.js?v=20261211-spread-hardening-04",SITE_URL).href);
  expect(response.ok()).toBe(true);
  const source=await response.text();
  const cssResponse=await page.request.get(new URL("seed-game.css?v=20261211-novice-02",SITE_URL).href);
  expect(cssResponse.ok()).toBe(true);
  const styles=await cssResponse.text();
  for(const marker of [
    "PIXELATION_CENSORED_SOUNDTRACK",
    "PIXELATION_RESIDUAL_NOTES_REQUIRED=50",
    "PIXELATION_RHYTHM_AUDIO_START_SECONDS=3,PIXELATION_RHYTHM_BPM=195",
    "PIXELATION_OSU_ARCHIVE_URL",
    "PIXELATION_OSU_PREFERRED_DIFFICULTY=\"CS' NOVICE!!\"",
    "function inflatePixelationZipMember(",
    "function readPixelationZipDirectory(",
    "function parsePixelationOsuBeatmap(",
    "async function loadPixelationOsuChart(",
    "function beginPixelationRhythmOnlyRun(",
    "function getPixelationRhythmSongTime(",
    "function schedulePixelationRhythmChart(",
    "pixelationRhythmChartNotes[chartIndex]",
    "pixelationRhythmOnlyRun=true",
    "PIXELATION_RHYTHM_TRAVEL_MS=2200",
    "function handlePixelationRhythmKeyup(",
    "function handlePixelationRhythmRelease(",
    "function schedulePixelationRhythmChart(",
    "seedRhythmScore",
    "t%2Bpazolite%20-%20CENSORED%21%21%20%28short%20ver.%29.mp3",
    "function handlePixelationRhythmInput",
    "function spawnPixelationRhythmNote(",
    "function updatePixelationRhythmNotes(",
    "if(!pixelationRhythmOnlyRun)updateLayer(elapsedMs);",
    "const now=performance.now(),songTime=getPixelationRhythmSongTime()",
    "function completePixelationRhythm(",
    'ArrowLeft:"left",ArrowDown:"down",ArrowUp:"up",ArrowRight:"right"',
    "PIXELATION_RHYTHM_HIT_WINDOW_MS=160",
    "function showPixelationFrequencyInterrupt",
    "function verifySeedFileCustomInput",
    "function applyPixelationPresentation",
    "function startPixelationPresentation",
    "function drawPixelationVisualizer",
    "function drawPixelationScene",
    "function drawPixelationRgbWireCube(ctx,cx,cy,size,angle)",
    "function drawPixelationRgbHexagon(ctx,cx,cy,r,lineWidth,rotation)",
    "function drawPixelationRgbFrame(ctx,x,y,w,h)",
    "function preparePixelationAudioAnalyser",
    "function detectPixelationBeat(",
    'channelColors=["#ff244d","#24ff75","#347dff"]',
    "PIXELATION_BEAT_MIN_GAP_MS=360",
    "pixelationBeatCount",
    "seedSortProgressCount",
    "seedFileDetailPreview",
    "function updateSeedSortProgress(",
    "function startEffects(layer)",
    "t%2Bpazolite%20-%20CENSORED%21%21%20%28short%20ver.%29.mp3",
    "PIXELATION // SIGNAL RECOVERED",
    "CYBERSPACE // ORIGINAL STATE",
    "WIREFRAME // SPATIAL SYNC",
    "MAGENTA HUD // LIVE SPECTRUM",
    "RGB CHANNELS // OFFSET",
    "BLUEPRINT // RESTORE"
  ])expect(source).toContain(marker);
  expect(source).not.toMatch(/GOOFY|Forsaken|Sol.?s RNG|robered/i);
  expect(source).not.toContain("schedulePixelationRhythmFallback");
  expect(source).not.toContain("PIXELATION_RHYTHM_ONSET_GAP_MS");
  expect(source).not.toContain("HOLD THE KEY THROUGH LONG NOTES.");
  for(const marker of [
    "background:linear-gradient(90deg,#ed63a8 0 25%,#dce7f2 25% 50%,#66d9e8 50% 75%,#a18bff 75% 100%)",
    "clip-path:inset(0)!important",
    ".seed-rhythm-hud",
    ".seed-rhythm-note.is-hold",
    ".seed-rhythm-lane-target",
    "PIXELATION.EXE // NOVICE RHYTHM BOARD REBUILD",
    "var(--seed-rhythm-hit-line-y",
    ".seed-rhythm-next-notes",
    ".seed-rhythm-lane-label",
    "seedPixelationBeatImpact",
    "seed-pixelation-ambient-line",
    ".seed-sort-workspace",
    "#seedSortProgressFill",
    "#seedFileDetailPreview",
    "seed-rainbow-trim",
    "function pixelationSpectrumGradient(",
    "function drawPixelationSpectrumText(",
    "const spectrumWash=ctx.createLinearGradient",
    "maxReferenceWidth=w*.66",
    "maxReferenceHeight=h*.68",
    "seed-pixelation-mode",
    ".seed-pixelation-rhythm-only",
    "PIXELATION RHYTHM-ONLY LAYOUT",
    "pixelation-error-panel.webp",
    "font-family:\"Roboto Mono\""
  ])expect(styles).toContain(marker);
  expect(styles).not.toMatch(/seed-goofy-mode|CENSORED/i);
  expect(styles).not.toContain("seedPixelationRainbowFlow");
  expect(styles).not.toContain("background-clip:text!important");
  for(const marker of [
    'overlay.classList.toggle("seed-file-input-open",requiresInput)',
    'input.scrollIntoView({block:"center",inline:"nearest",behavior:"smooth"})',
    'input.blur()',
    'enterkeyhint="done"'
  ])expect(source).toContain(marker);
});

test("Carl and Puppet document shows the renamed filename in My Documents and Notepad", async ({ page }) => {
  await enterHim(page);
  await page.locator("#loopedReturn").click();
  await expect(page.locator("#loopedDesktop")).not.toHaveClass(/active/);
  await page.locator("#documentsLauncher").click();
  const file=page.locator('[data-document="carlNote"]');
  await expect(file).toContainText("carl_and_puppet_were_here.txt");
  await expect(file).not.toContainText("carl_was_here.txt");
  await file.click();
  await expect(page.locator("#notepadTitle")).toHaveText("carl_and_puppet_were_here.txt - Notepad");
  await expect(page.locator("#notepadStatus")).toHaveText("IMAGE FILE // VIEW ONLY");
});


test("Pixelation plays the uploaded NOVICE Osu!Mania chart from 00:03 with A, S, ; and apostrophe", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(()=>{
    window.__rhythmAudioTime=0;window.__rhythmAudioLevel=22;
    Object.defineProperty(HTMLMediaElement.prototype,"currentTime",{
      configurable:true,
      get(){return window.__rhythmAudioTime;},
      set(value){window.__rhythmAudioTime=Number(value)||0;}
    });
  });
  await page.evaluate(()=>{if(!window.startSeedProgram("him",{pixelation:true}))throw new Error("Pixelation preflight failed");});
  await expect(page.locator("#seedPreflight")).toBeVisible();
  await expect(page.locator("#seedPreflightProceed")).toBeDisabled();
  await page.waitForFunction(()=>window.getSeedSoundtrackState?.().pixelationRhythmChartLoaded===true,null,{timeout:20000});
  await expect(page.locator("#seedPixelationDifficultyCard")).toBeVisible();
  await expect(page.locator("#seedPixelationDifficultyTitle")).toHaveText("NOVICE // SELECTED");
  await expect(page.locator("#seedPixelationDifficultyDetails")).toContainText("NOVICE");
  await expect(page.locator("#seedPreflightProceed")).toBeEnabled();
  await expect(page.locator("#seedPreflightProceed")).toHaveText("START NOVICE MODE");
  await page.locator("#seedPreflightProceed").click();
  await expect(page.locator("#seedGame")).toBeVisible();
  await expect(page.locator("#seedProgramWindow")).toBeVisible();
  await expect(page.locator("#seedIllusionChallenge")).toBeVisible();
  await expect(page.locator("#seedPixelationRhythmPanel")).toBeVisible();
  await expect(page.locator("#seedPixelationRhythmBoard .seed-rhythm-lane")).toHaveCount(4);
  await expect(page.locator("#seedPixelationRhythmControls [data-rhythm-input]")).toHaveCount(4);
  await expect(page.locator("#seedIllusionCountdown")).toBeHidden();
  await expect(page.locator("#seedFrequencyPanel")).toBeHidden();
  await expect(page.locator("#seedFileSort")).toBeHidden();
  await expect(page.locator("#seedRecallError")).toBeHidden();
  await expect(page.locator("#seedHud")).toBeHidden();
  await expect(page.locator("#seedPixelationStage")).toBeVisible();
  const state=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(state.pixelationRhythmOnly).toBe(true);
  expect(state.currentStage).toBe("illusions");
  expect(state.pixelationRhythmActive).toBe(true);
  expect(state.pixelationRhythmChartLoaded).toBe(true);
  expect(state.pixelationRhythmChartDifficulty.toUpperCase()).toContain("NOVICE");
  expect(state.pixelationRhythmChartKeyCount).toBe(4);
  expect(state.pixelationSelectedMode).toBe("novice");
  expect(state.pixelationActiveMode).toBe("novice");
  expect(state.pixelationRhythmChartLength).toBe(state.pixelationRhythmChartSourceLength);
  expect(state.pixelationRhythmChartFirstNote.timeMs).toBeGreaterThanOrEqual(3000);
  expect(state.pixelationRhythmChartLastTimeMs).toBeGreaterThan(state.pixelationRhythmChartFirstNote.timeMs);
  expect(state.pixelationRhythmBpm).toBeGreaterThan(0);
  expect(state.pixelationRhythmKeys).toEqual({a:"left",s:"down",";":"up","'":"right"});
  expect(state.pixelationRhythmPendingNotes).toHaveLength(0);

  const first=state.pixelationRhythmChartFirstNote;
  const spawnTime=Math.max(3,first.timeMs/1000-2.2);
  await page.evaluate(time=>{window.__rhythmAudioTime=time;},spawnTime+.01);
  await page.waitForFunction(()=>window.getSeedSoundtrackState?.().pixelationRhythmPendingNotes?.some(note=>note.chartIndex===0),null,{timeout:3000});
  const pending=await page.evaluate(()=>window.getSeedSoundtrackState().pixelationRhythmPendingNotes.find(note=>note.chartIndex===0));
  expect(pending.direction).toBe(first.direction);
  await page.evaluate(time=>{window.__rhythmAudioTime=time;},first.timeMs/1000);
  const keys={left:"a",down:"s",up:";",right:"'"};
  await page.keyboard.down(keys[first.direction]);
  if(first.holdMs>0){
    await page.evaluate(time=>{window.__rhythmAudioTime=time;},first.endMs/1000);
    await page.keyboard.up(keys[first.direction]);
  }else{
    await page.keyboard.up(keys[first.direction]);
  }
  await expect(page.locator("#seedPixelationRhythmCount")).toHaveText("1 / "+state.pixelationRhythmChartLength);

  await page.setViewportSize({width:390,height:844});
  const controls=page.locator("#seedPixelationRhythmControls");
  await expect(controls).toBeVisible();
  const bounds=await controls.boundingBox();
  expect(bounds.width).toBeLessThanOrEqual(390);
  expect(bounds.height).toBeGreaterThanOrEqual(44);
  await expect(page.locator("#seedPixelationNextNotes .seed-rhythm-next-note")).toHaveCount(4);
  const targets=await page.locator("#seedPixelationRhythmBoard .seed-rhythm-lane-target").evaluateAll(nodes=>nodes.map(node=>{
    const rect=node.getBoundingClientRect(),lane=node.closest(".seed-rhythm-lane").getBoundingClientRect();
    return {x:rect.x,y:rect.y,width:rect.width,height:rect.height,laneX:lane.x,laneWidth:lane.width};
  }));
  expect(targets).toHaveLength(4);
  for(const target of targets){
    expect(target.width).toBeGreaterThan(44);
    expect(target.height).toBeGreaterThanOrEqual(48);
    expect(target.x).toBeGreaterThanOrEqual(target.laneX-1);
    expect(target.x+target.width).toBeLessThanOrEqual(target.laneX+target.laneWidth+1);
  }
  expect(errors).toEqual([]);
});

test("CENSORED!! bass onsets trigger brief Pixelation flashes and REDUCE FLASHES suppresses them", async ({ page }) => {
  const errors=watchPageErrors(page);
  await enterHim(page);
  await page.evaluate(()=>{
    window.__pixelBeatLevel=22;
    const analyser={
      fftSize:1024,smoothingTimeConstant:.58,
      get frequencyBinCount(){return this.fftSize/2;},
      connect(){return this;},
      getByteFrequencyData(buffer){
        buffer.fill(0);
        for(let i=1;i<10&&i<buffer.length;i++)buffer[i]=window.__pixelBeatLevel;
      }
    };
    const node={connect(){return this;}};
    class FakeBeatAudioContext{
      constructor(){this.state="running";this.destination={};}
      createAnalyser(){return analyser;}
      createMediaElementSource(){return node;}
      resume(){this.state="running";return Promise.resolve();}
    }
    Object.defineProperty(window,"AudioContext",{configurable:true,value:FakeBeatAudioContext});
    Object.defineProperty(window,"webkitAudioContext",{configurable:true,value:FakeBeatAudioContext});
  });
  const launch=async(reduced=false)=>{
    await page.evaluate(()=>{if(!window.startSeedProgram("him",{pixelation:true}))throw new Error("Pixelation preflight failed");});
    await expect(page.locator("#seedPreflight")).toBeVisible();
    if(reduced){
      await page.locator("#seedFlashModeToggle").click();
      await expect(page.locator("#seedFlashModeToggle")).toHaveAttribute("aria-pressed","true");
    }
    await page.locator("#seedPreflightProceed").click();
    await expect(page.locator("#seedGame")).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>window.getSeedSoundtrackState().pixelationAudioAnalyserActive)).toBe(true);
  };
  // Normal mode: a bass onset is detected and increments the flash counter.
  await launch(false);
  await page.waitForTimeout(450);
  const before=await page.evaluate(()=>window.getSeedSoundtrackState().pixelationBeatCount);
  await page.evaluate(()=>{window.__pixelBeatLevel=255;});
  await expect.poll(()=>page.evaluate(()=>window.getSeedSoundtrackState().pixelationBeatCount),{timeout:2500}).toBeGreaterThan(before);
  const after=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(after.pixelationBeatDetectorActive).toBe(true);
  await page.locator("#seedGameExit").click({force:true});
  await expect(page.locator("#seedProgramOverlay")).toBeHidden();
  // Reduced-flash mode is selected in the preflight, before execution.
  await page.evaluate(()=>{window.__pixelBeatLevel=22;});
  await launch(true);
  const reduced=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(reduced.pixelationReducedFlash).toBe(true);
  await page.waitForTimeout(450);
  const reducedBeatCount=(await page.evaluate(()=>window.getSeedSoundtrackState())).pixelationBeatCount;
  await page.evaluate(()=>{window.__pixelBeatLevel=255;});
  await page.waitForTimeout(450);
  const finalState=await page.evaluate(()=>window.getSeedSoundtrackState());
  expect(finalState.pixelationBeatCount).toBe(reducedBeatCount);
  expect(finalState.pixelationBeatFlashActive).toBe(false);
  expect(finalState.pixelationBeatDetectorActive).toBe(true);
  expect(errors).toEqual([]);
});
test("Pixelation references remain available without a random SEED easter egg", async ({ page }) => {
  const response=await page.request.get(new URL("assets/seed-pixelation/pixelation-error-panel.webp",SITE_URL).href);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]||"").toContain("image/webp");
  expect((await response.body()).length).toBeGreaterThan(1500);
  const source=await page.request.get(new URL("seed-game.js?v=20261211-spread-hardening-04",SITE_URL).href);
  expect(source.ok()).toBe(true);
  const code=await source.text();
  expect(code).not.toContain("secretRoll");
  expect(code).toContain('label:"CENSORED!!"');
  expect(code).toContain("PIXELATION // CYBERSPACE");
  expect(code).toContain('setTextIfChanged(byId("seedProgramTitle"),"SEED.EXE CORRUPTION")');
});
