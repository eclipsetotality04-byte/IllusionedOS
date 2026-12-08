const { test, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SITE_URL = process.env.SITE_URL || "http://127.0.0.1:4173/";

test.setTimeout(90000);

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(7000);
  page.setDefaultNavigationTimeout(20000);
});

async function enterHim(page) {
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
  await expect(page.locator("#gateScreen")).toBeVisible();
  await page.locator("#accessInput").fill("HIM");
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
    bootScreenActive: document.querySelector("#loopedBootScreen").classList.contains("active")
  }));
  console.log("HIM ENTRY STATE", JSON.stringify(adminState));
  if (adminState.adminSkipHidden) {
    throw new Error("HIM memory bypass was not exposed: " + JSON.stringify(adminState));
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

test("static source, IDs, buttons, and local assets are consistent", async () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  assert.deepEqual([...counts].filter(([, count]) => count > 1), [], "duplicate HTML IDs");
  const smileySvg = fs.readFileSync(path.join(ROOT, "smiley_fail.svg"), "utf8");
  assert.ok(smileySvg.includes('viewBox="0 0 512 512"'), "failure smiley must use a square SVG viewBox");
  assert.ok(smileySvg.includes('stroke="#0000ff"'), "failure smiley must retain the blue circular outline");
  assert.ok(smileySvg.includes('stroke-linecap="round"'), "failure smiley must retain rounded smile ends");

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, "expected one inline application script");
  assert.doesNotThrow(() => new Function(scripts[0][1]), "inline JavaScript must parse");

  const buttons = [...html.matchAll(/<button\b([^>]*)>/gi)];
  const missingTypes = buttons.filter(match => !/\btype\s*=/.test(match[1]));
  assert.equal(missingTypes.length, 0, "every button must declare its type");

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

test("standard authorization and Desktop 1 firmware boot", async ({ page }) => {
  const errors = watchPageErrors(page);
  await page.goto(SITE_URL, { waitUntil: "domcontentloaded", timeout: 20000 });
  await expect(page.locator("#gateScreen")).toBeVisible();
  await page.locator("#accessInput").fill("0x49");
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
  await page.locator("#puppetHexAnswerInput").fill("the lemniscate once burdened itself by being necessary");
  await page.locator("#puppetHexAnswerConfirm").click();
  await expect(page.locator("#puppetHexAnswerStatus")).toContainText("HEX MESSAGE ACCEPTED");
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



test("Stage 4–5 Illusionaries place traps anywhere outside the three-cell player buffer", async ({ page }) => {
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
            outsideBuffer: Math.max(Math.abs(location.x - start.x), Math.abs(location.y - start.y)) > 3,
            notExit: location.x !== puppetMazeState.exit.x || location.y !== puppetMazeState.exit.y,
            notChaser: !puppetMazeState.chasers.some(chaser => chaser.x === location.x && chaser.y === location.y)
          });
        }
      }
    }
    return result;
  });
  expect(samples.length).toBeGreaterThanOrEqual(24);
  expect(samples.every(sample => sample.open && sample.outsideBuffer && sample.notExit && sample.notChaser)).toBe(true);
  expect(new Set(samples.filter(sample => sample.stage === 4).map(sample => sample.x + "," + sample.y)).size).toBeGreaterThan(1);
  expect(new Set(samples.filter(sample => sample.stage === 5).map(sample => sample.x + "," + sample.y)).size).toBeGreaterThan(1);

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
    startPuppetMazeMinigame();
    triggerPuppetMazeFailure();
  });
  await expect(page.locator("#crashScreen")).toHaveClass(/maze-failure/);
  await expect(page.locator("#mazeFailureImage")).toBeVisible();
  const smileyLayout = await page.locator("#mazeFailureImage").evaluate(async image => {
    await image.decode();
    const rect = image.getBoundingClientRect();
    return { naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, width: rect.width, height: rect.height };
  });
  expect(smileyLayout.naturalWidth).toBe(512);
  expect(smileyLayout.naturalHeight).toBe(512);
  expect(smileyLayout.width).toBeGreaterThan(200);
  expect(smileyLayout.height).toBeGreaterThan(200);
  expect(Math.abs(smileyLayout.width - smileyLayout.height)).toBeLessThan(1);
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
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
