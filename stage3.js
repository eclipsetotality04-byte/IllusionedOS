(() => {
  "use strict";

  if (window.__illusionedStage3Loaded) return;
  window.__illusionedStage3Loaded = true;

  const STORAGE_KEY = "illusionedOS.stage3.prototype.v1";
  const $ = id => document.getElementById(id);
  const payload = $("payloadScreen");
  const taskbarRail = $("taskbarOpenWindows");
  const defaultState = {
    version: 1,
    pageLoads: 0,
    launchCount: 0,
    residualReads: 0,
    firstReadAt: 0,
    revisionReleased: false,
    resyncAccepted: false,
    rebootCount: 0,
    ambientCount: 0,
    reportToken: "",
    reportOpened: false,
    reportVerified: false,
    history: []
  };

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!parsed || typeof parsed !== "object") return { ...defaultState };
      return {
        ...defaultState,
        pageLoads: Math.max(0, Number(parsed.pageLoads) || 0),
        launchCount: Math.max(0, Number(parsed.launchCount) || 0),
        residualReads: Math.max(0, Number(parsed.residualReads) || 0),
        firstReadAt: Math.max(0, Number(parsed.firstReadAt) || 0),
        revisionReleased: parsed.revisionReleased === true,
        resyncAccepted: parsed.resyncAccepted === true,
        rebootCount: Math.max(0, Number(parsed.rebootCount) || 0),
        ambientCount: Math.max(0, Number(parsed.ambientCount) || 0),
        reportToken: typeof parsed.reportToken === "string" ? parsed.reportToken : "",
        reportOpened: parsed.reportOpened === true,
        reportVerified: parsed.reportVerified === true,
        history: Array.isArray(parsed.history) ? parsed.history.slice(-48) : []
      };
    } catch (error) {
      return { ...defaultState };
    }
  }

  const state = loadState();
  let selectedFile = "trace";
  let activePane = "archive";
  let stage3Focused = false;
  let stage3Minimized = false;
  let ambientTimer = null;
  let revisionClockInterval = null;
  let bootTimer = null;
  let toastTimer = null;
  let terminalLines = [];
  function hasHimAccess() {
    return typeof himAdminEntry !== "undefined" && himAdminEntry === true;
  }

  function syncHimAdminControls() {
    const button = $("stage3HimComplete");
    if (!button) return;
    const allowed = hasHimAccess();
    button.hidden = !allowed;
    button.disabled = !allowed;
    button.setAttribute("aria-hidden", String(!allowed));
  }

  const ambientMessages = [
    "CACHE LINE REORDERED // INDEX HASH UPDATED",
    "UNREFERENCED ENTRY DETECTED // SOURCE NOT ASSIGNED",
    "DOCUMENT TIMESTAMP RECONCILED // NO USER ACTION RECORDED",
    "A PREVIOUS SESSION LEFT THE ARCHIVE OPEN",
    "READ-BACK BUFFER RETURNED A DIFFERENT VERSION",
    "LOCAL CLOCK SAMPLE STORED // DISPLAY VALUE UNCHANGED",
    "FILE INDEX CHECKSUM ACCEPTED // REVISION PRESERVED"
  ];

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // The prototype remains usable for this page session when storage is blocked.
    }
  }

  function stamp() {
    try {
      return new Date().toLocaleTimeString("en-GB", { hour12: false });
    } catch (error) {
      return "--:--:--";
    }
  }

  function recordEvent(message, level) {
    const entry = {
      time: stamp(),
      message: String(message),
      level: String(level || "INFO").toUpperCase()
    };
    state.history.push(entry);
    state.history = state.history.slice(-48);
    saveState();
    renderEventLog();
    updateStatus();
  }

  function showToast(message) {
    const toast = $("stage3Toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("visible");
      toastTimer = null;
    }, 2200);
  }

  function createReportToken() {
    const source = [state.firstReadAt, state.residualReads, state.pageLoads, state.launchCount, state.rebootCount].join("|");
    let hash = 2166136261;
    for (let i = 0; i < source.length; i += 1) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619) >>> 0;
    return "RPT-" + hash.toString(16).toUpperCase().padStart(8, "0");
  }

  function ensureReportToken() {
    if (!state.reportToken) {
      state.reportToken = createReportToken();
      saveState();
    }
    return state.reportToken;
  }

  function memoContent() {
    const firstLine = "ILLUSIONEDOS // MY DOCUMENTS // RESIDUAL TRACE";
    if (!state.firstReadAt) {
      return firstLine + "\n\nSTATUS : WAITING FOR FIRST READ\n\nThis document is an active record, not a finished message.\nOpen it through My Documents. Its contents are revised after the first read is recorded.\n\nSOURCE : RESIDUAL ARCHIVE / STAGE 03";
    }
    if (!state.revisionReleased) {
      const remaining = Math.max(0, 30 - Math.floor((Date.now() - state.firstReadAt) / 1000));
      return firstLine + "\n\nREVISION : 01 // READ ACKNOWLEDGED\nREAD COUNT : " + state.residualReads + "\nNEXT INDEX UPDATE : APPROX. " + remaining + " SECONDS\n\nThe first copy is incomplete.\nReturn to this file after the index changes, then open it again.\n\nSOURCE : RESIDUAL ARCHIVE / STAGE 03";
    }
    if (!state.resyncAccepted) {
      return firstLine + "\n\nREVISION : 02 // CONTENT REPLACED\nREAD COUNT : " + state.residualReads + "\n\nThe archive has changed since the first read.\nThe second copy is the one the system can verify.\n\nRETURN TO RESIDUAL ARCHIVE.\nOPEN THE TERMINAL AND ENTER : RESYNC BLUE-13\n\nThis is a local prototype sequence. It does not alter your other access codes.";
    }
    return firstLine + "\n\nREVISION : 03 // SYNCHRONIZED\nREAD COUNT : " + state.residualReads + "\n\nThe document and archive index now agree.\nA recovery report has been added to My Documents.\n\nSTATUS : READ-BACK ACCEPTED\nSOURCE : RESIDUAL ARCHIVE / STAGE 03";
  }

  function reportContent() {
    return [
      "ILLUSIONEDOS // RECOVERY REPORT",
      "",
      "STAGE : 03 / RESIDUAL ARCHIVE",
      "PAGE LOADS : " + state.pageLoads,
      "ARCHIVE LAUNCHES : " + state.launchCount,
      "RESIDUAL DOCUMENT READS : " + state.residualReads,
      "AMBIENT EVENTS : " + state.ambientCount,
      "SUBSYSTEM REBOOTS : " + state.rebootCount,
      "",
      "READ-BACK : ACCEPTED",
      "INDEX REVISION : 03",
      "REPORT STATUS : " + (state.reportVerified ? "VERIFIED" : "ISSUED / AWAITING VERIFICATION"),
      "",
      "REPORT TOKEN : " + ensureReportToken(),
      "",
      "RECOVERY ACTION:",
      "1. Read this report in My Documents.",
      "2. Return to RESIDUAL ARCHIVE > TERMINAL.",
      "3. Enter VERIFY REPORT followed by the token above.",
      "4. The archive will restore recovery_manifest.txt.",
      "",
      "The manifest contains the event history retained by this archive.",
      "The primary desktop session was not restarted.",
      "",
      "END OF REPORT"
    ].join("\n");
  }

  function manifestContent() {
    const events = state.history.slice(-24).map(entry =>
      (entry.time || "--:--:--") + " [" + (entry.level || "INFO") + "] " + (entry.message || "")
    );
    return [
      "ILLUSIONEDOS // RECOVERY MANIFEST",
      "",
      "SOURCE : RESIDUAL ARCHIVE / STAGE 03",
      "REPORT TOKEN : " + ensureReportToken(),
      "REPORT VERIFICATION : ACCEPTED",
      "INDEX REVISION : 03",
      "RECOVERED EVENTS : " + events.length,
      "",
      "----- RESTORED EVENT HISTORY -----",
      ...(events.length ? events : ["NO RETAINED EVENTS"]),
      "----- END OF RECOVERED HISTORY -----",
      "",
      "MANIFEST PURPOSE : REVIEW THE ARCHIVE'S RECOVERED EVENT ORDER.",
      "LOCAL RECORDS : THIS BROWSER ONLY",
      "",
      "END OF MANIFEST"
    ].join("\n");
  }

  function iterationContent() {
    return [
      "RESIDUAL ARCHIVE // ITERATION MAP",
      "",
      "INDEX REVISION : " + (state.resyncAccepted ? "03" : state.revisionReleased ? "02" : state.firstReadAt ? "01" : "00"),
      "DOCUMENT READS : " + state.residualReads,
      "AMBIENT EVENT COUNT : " + state.ambientCount,
      "SUBSYSTEM REBOOT COUNT : " + state.rebootCount,
      "",
      state.revisionReleased
        ? "REVISION EVENT : CONTENT CHANGED AFTER FIRST READ."
        : "REVISION EVENT : PENDING FIRST READ AND INDEX REFRESH.",
      "",
      state.resyncAccepted
        ? "CURRENT STATE : DOCUMENTS AND ARCHIVE INDEX AGREE."
        : "CURRENT STATE : DOCUMENTS AND ARCHIVE INDEX ARE NOT YET SYNCHRONIZED.",
      "",
      "NOTE : These values are stored locally in this browser."
    ].join("\n");
  }

  function installStage3Documents() {
    if (typeof myDocumentFiles === "undefined") return;
    myDocumentFiles.stage3Residual = {
      title: "residual_trace.txt",
      content: memoContent
    };
    if (state.resyncAccepted) {
      myDocumentFiles.stage3Report = {
        title: "recovery_report.txt",
        content: reportContent
      };
    }
    if (state.reportVerified) {
      myDocumentFiles.stage3Manifest = {
        title: "recovery_manifest.txt",
        content: manifestContent
      };
    }
    addDocumentShortcut("stage3Residual", "residual_trace.txt");
    if (state.resyncAccepted) addDocumentShortcut("stage3Report", "recovery_report.txt");
    if (state.reportVerified) addDocumentShortcut("stage3Manifest", "recovery_manifest.txt");
    updateDocumentCount();
  }

  function addDocumentShortcut(key, title) {
    const grid = document.querySelector("#documentsWindow .documents-file-grid");
    if (!grid || grid.querySelector('[data-document="' + key + '"]')) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "document-file";
    button.setAttribute("role", "listitem");
    button.dataset.document = key;

    const image = document.createElement("img");
    image.src = "./notepad.png";
    image.alt = "";
    image.width = 48;
    image.height = 48;

    const label = document.createElement("span");
    label.textContent = title;
    button.append(image, label);
    grid.appendChild(button);
  }

  function updateDocumentCount() {
    const count = document.querySelector("#documentsWindow .documents-toolbar span:first-child");
    if (count) count.textContent = (7 + (state.resyncAccepted ? 1 : 0) + (state.reportVerified ? 1 : 0)) + " OBJECTS";
  }

  function installStyles() {
    if ($("stage3Styles")) return;
    const style = document.createElement("style");
    style.id = "stage3Styles";
    style.textContent = [
      "#stage3Launcher{position:absolute;top:18px;left:138px;z-index:21;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:104px;min-height:108px;padding:7px 5px;border:1px solid transparent;border-radius:2px;background:rgba(0,0,0,.18);color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}",
      "#stage3Launcher:hover,#stage3Launcher:focus-visible,#stage3Launcher[aria-expanded='true']{outline:none;border-color:rgba(105,105,255,.75);background:rgba(0,0,100,.22);box-shadow:0 0 14px rgba(0,0,255,.16)}",
      ".stage3-launcher-icon{display:block;width:64px;height:60px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 8px rgba(0,0,255,.55))}",
      ".stage3-launcher-label{max-width:100%;color:#fff;font:9px/1.35 'Roboto Mono',monospace;text-align:center;overflow-wrap:anywhere;text-shadow:0 1px 3px #000,0 0 7px rgba(0,0,255,.75)}",
      "#stage3Overlay{position:fixed;inset:0 0 48px;z-index:198;display:none;align-items:center;justify-content:center;padding:10px;background:rgba(0,0,0,.22);pointer-events:none}",
      "#stage3Overlay.active{display:flex}",
      "#stage3Overlay.minimized{display:none!important}",
      "#stage3Window{position:relative;display:flex;flex-direction:column;pointer-events:auto;width:min(930px,calc(100vw - 22px));height:min(650px,calc(100vh - 78px));height:min(650px,calc(100dvh - 78px));min-height:300px;overflow:hidden;border:2px solid #5555ff;background:#03030b;color:#d7d7ff;box-shadow:8px 9px 0 rgba(0,0,0,.72),0 0 34px rgba(0,0,255,.28);font:11px/1.55 'Roboto Mono',monospace}",
      "#stage3Titlebar{display:flex;flex:0 0 42px;min-height:42px;align-items:center;justify-content:space-between;gap:10px;padding:4px 7px 4px 12px;background:linear-gradient(90deg,#11115c,#29298c);color:#fff;cursor:move;touch-action:none;user-select:none;-webkit-user-select:none}",
      ".stage3-title-stack{display:flex;min-width:0;flex-direction:column;gap:1px}.stage3-title-main{font-weight:700;font-size:11px;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stage3-title-sub{color:#aaaaff;font-size:8px;letter-spacing:.08em}",
      ".stage3-window-controls{display:flex;flex:0 0 auto;align-items:center;gap:5px}",
      ".stage3-control{min-height:28px;padding:4px 8px;border:1px solid #7777ff;border-radius:0;background:#090928;color:#eee;font:8px 'Roboto Mono',monospace;cursor:pointer}.stage3-control:hover,.stage3-control:focus-visible{outline:1px solid #fff;background:#20206b}",
      "#stage3Close{width:30px;padding:0;font-size:18px}",
      ".stage3-meta{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;padding:6px 11px;border-bottom:1px solid #29296f;background:#070716;color:#aaaaff;font-size:8px;letter-spacing:.06em}",
      ".stage3-meta strong{color:#fff;font-weight:600}",
      ".stage3-body{display:grid;grid-template-columns:158px minmax(0,1fr);flex:1;min-height:0}",
      ".stage3-sidebar{display:flex;flex-direction:column;gap:5px;padding:9px;border-right:1px solid #29296f;background:#050511}",
      ".stage3-tab{min-height:36px;padding:7px;border:1px solid #25255f;background:#08081b;color:#9999cb;font:8px 'Roboto Mono',monospace;text-align:left;cursor:pointer}",
      ".stage3-tab.active,.stage3-tab:hover,.stage3-tab:focus-visible{outline:none;border-color:#6666ff;background:#11114a;color:#fff}",
      ".stage3-sidebar-note{margin-top:auto;padding:8px 4px;border-top:1px solid #25255f;color:#6868a0;font-size:8px;line-height:1.7}",
      ".stage3-main{position:relative;min-width:0;min-height:0;overflow:auto;padding:13px;background:radial-gradient(ellipse at 50% 0%,rgba(23,23,91,.22),transparent 62%),#03030b}",
      ".stage3-pane{display:none;min-height:100%}.stage3-pane.active{display:block}",
      ".stage3-section-heading{margin:0 0 5px;color:#fff;font-size:11px;letter-spacing:.1em}",
      ".stage3-section-copy{margin:0 0 12px;color:#9999c4;font-size:9px;line-height:1.7}",
      ".stage3-file-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:7px;margin:10px 0 12px}",
      ".stage3-file-card{display:flex;min-width:0;flex-direction:column;gap:4px;padding:10px;border:1px solid #2c2c70;background:#060616;color:#d7d7ff;text-align:left;cursor:pointer}",
      ".stage3-file-card:hover,.stage3-file-card:focus-visible,.stage3-file-card.selected{outline:none;border-color:#7777ff;background:#10103a}",
      ".stage3-file-name{color:#fff;font-size:9px;overflow-wrap:anywhere}.stage3-file-meta{color:#7777b4;font-size:8px}.stage3-file-card:disabled{opacity:.42;cursor:not-allowed}",
      ".stage3-viewer{min-height:150px;max-height:240px;overflow:auto;margin:0;padding:12px;border:1px solid #30306d;background:#010106;color:#c6c6ef;font:10px/1.7 'Roboto Mono',monospace;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}",
      ".stage3-action-row{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}",
      ".stage3-action{min-height:32px;padding:6px 10px;border:1px solid #5555cc;background:#10103a;color:#e5e5ff;font:8px 'Roboto Mono',monospace;cursor:pointer}.stage3-action:hover,.stage3-action:focus-visible{outline:1px solid #fff;background:#23236d}.stage3-action:disabled{opacity:.35;cursor:not-allowed}",
      ".stage3-terminal{min-height:250px;max-height:390px;overflow:auto;margin:0;padding:12px;border:1px solid #30306d;background:#000;color:#9cffa7;font:10px/1.65 'Roboto Mono',monospace;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}",
      ".stage3-terminal-form{display:flex;align-items:center;gap:7px;margin-top:9px;padding:8px;border:1px solid #29296f;background:#070714}.stage3-terminal-prompt{flex:0 0 auto;color:#8dff9a;font:10px 'Roboto Mono',monospace}",
      "#stage3TerminalInput{flex:1;min-width:0;height:32px;padding:5px 7px;border:1px solid #45458e;border-radius:0;outline:none;background:#000;color:#baffc0;font:10px 'Roboto Mono',monospace;user-select:text}#stage3TerminalInput:focus{border-color:#9bffa5}",
      ".stage3-event-list{display:flex;flex-direction:column;gap:4px;max-height:390px;overflow:auto;padding:0;margin:10px 0;list-style:none}",
      ".stage3-event{display:grid;grid-template-columns:72px 58px minmax(0,1fr);gap:7px;padding:7px 8px;border:1px solid #1c1c4e;background:#050510;color:#b7b7df;font-size:8px;overflow-wrap:anywhere}",
      ".stage3-event-time{color:#7777bb}.stage3-event-level{color:#8e8eff}.stage3-event.message-warning .stage3-event-level{color:#f3cf85}",
      ".stage3-state-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}",
      ".stage3-state-card{padding:10px;border:1px solid #272765;background:#060615}.stage3-state-value{display:block;color:#fff;font-size:19px}.stage3-state-label{color:#8383ba;font-size:8px;letter-spacing:.08em}",
      ".stage3-statusbar{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;padding:6px 10px;border-top:1px solid #29296f;background:#070716;color:#7777b4;font-size:8px}",
      "#stage3Toast{position:absolute;right:12px;bottom:38px;z-index:4;max-width:min(360px,calc(100% - 24px));padding:9px 11px;border:1px solid #7777ff;background:#08082b;color:#fff;font-size:9px;opacity:0;transform:translateY(5px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}#stage3Toast.visible{opacity:1;transform:translateY(0)}",
      ".stage3-boot-cover{position:absolute;inset:42px 0 0;z-index:5;display:none;flex-direction:column;align-items:center;justify-content:center;gap:15px;background:rgba(0,0,0,.96);color:#bdbdff;text-align:center;font-size:10px;letter-spacing:.08em}.stage3-boot-cover.active{display:flex}.stage3-boot-bar{width:min(280px,70%);height:8px;border:1px solid #5555ff;background:#02020a;overflow:hidden}.stage3-boot-bar span{display:block;width:0;height:100%;background:#5555ff;transition:width 1.25s ease}",
      "@media(max-width:650px){#stage3Launcher{left:122px;top:18px;width:94px;min-height:100px}.stage3-launcher-icon{width:56px;height:52px}#stage3Window{height:min(680px,calc(100dvh - 72px));width:calc(100vw - 14px)}#stage3Titlebar{padding-left:7px;gap:5px}.stage3-title-main{font-size:9px}.stage3-title-sub{font-size:7px}.stage3-control{padding:4px 6px;font-size:7px}.stage3-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.stage3-sidebar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:5px;border-right:0;border-bottom:1px solid #29296f}.stage3-tab{min-height:32px;padding:5px 3px;text-align:center;font-size:7px}.stage3-sidebar-note{display:none}.stage3-main{padding:9px}.stage3-file-list{grid-template-columns:repeat(2,minmax(0,1fr))}.stage3-event{grid-template-columns:58px 48px minmax(0,1fr);gap:4px;padding:6px 5px;font-size:7px}.stage3-viewer{max-height:185px}.stage3-terminal{max-height:300px;min-height:200px}.stage3-window-controls{gap:3px}}",
      "@media(prefers-reduced-motion:reduce){#stage3Toast,.stage3-boot-bar span{transition:none}}"
    ].join("\n");
    const archivePalette = [
      ["#5555ff","#0000FF"],["#aaaaff","#0000FF"],["#7777ff","#0000FF"],["#5555cc","#0000FF"],
      ["#6666ff","#0000FF"],["#29296f","#0000FF"],["#25255f","#0000FF"],["#9999cb","#0000FF"],
      ["#6868a0","#0000FF"],["#9999c4","#0000FF"],["#2c2c70","#0000FF"],["#7777b4","#0000FF"],
      ["#30306d","#0000FF"],["#1c1c4e","#0000FF"],["#7777bb","#0000FF"],["#8e8eff","#0000FF"],
      ["#272765","#0000FF"],["#8383ba","#0000FF"],["#bdbdff","#0000FF"],["#9bffa5","#0000FF"],
      ["#9cffa7","#0000FF"],["#8dff9a","#0000FF"],["#baffc0","#0000FF"],["#f3cf85","#0000FF"],
      ["#d7d7ff","#FFFFFF"],["#c6c6ef","#FFFFFF"],["#e5e5ff","#FFFFFF"],["#b7b7df","#FFFFFF"],["#eee","#FFFFFF"],["#45458e","#0000FF"],
      ["#17175c","#000000"],["#030315","#000000"],["#090928","#000000"],["#20206b","#000000"],
      ["#070716","#000000"],["#050511","#000000"],["#08081b","#000000"],["#03030b","#000000"],
      ["#060616","#000000"],["#10103a","#000000"],["#010106","#000000"],["#23236d","#000000"],
      ["#070714","#000000"],["#050510","#000000"],["#060615","#000000"],["#08082b","#000000"],
      ["#02020a","#000000"],["#11115c","#0000FF"],["#29298c","#0000FF"],["#11114a","#0000FF"],
      ["rgba(105,105,255,","rgba(0,0,255,"],["rgba(0,0,100,","rgba(0,0,255,"],["rgba(23,23,91,","rgba(0,0,255,"]
    ];
    style.textContent = archivePalette.reduce((css, pair) => css.replaceAll(pair[0], pair[1]), style.textContent);
    document.head.appendChild(style);
  }

  function installMarkup() {
    if (!$("stage3Launcher") && payload) {
      const launcher = document.createElement("button");
      launcher.id = "stage3Launcher";
      launcher.type = "button";
      launcher.setAttribute("aria-label", "Open Stage 03 Residual Archive");
      launcher.setAttribute("aria-expanded", "false");
      launcher.innerHTML = '<img class="stage3-launcher-icon" src="./Reg-Folder.png" alt=""><span class="stage3-launcher-label">RESIDUAL ARCHIVE</span>';
      payload.appendChild(launcher);
    }

    if (!$("stage3Overlay") && payload) {
      const overlay = document.createElement("section");
      overlay.id = "stage3Overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML = [
        '<section id="stage3Window" role="dialog" aria-modal="false" aria-labelledby="stage3Title">',
          '<header id="stage3Titlebar">',
            '<div class="stage3-title-stack"><span class="stage3-title-main" id="stage3Title">ILLUSIONEDOS // RESIDUAL ARCHIVE</span><span class="stage3-title-sub">STAGE 03 // EXPERIMENTAL ENVIRONMENT</span></div>',
            '<div class="stage3-window-controls"><button class="stage3-control" id="stage3Reboot" type="button">REBOOT SUBSYSTEM</button><button class="stage3-control" id="stage3Minimize" type="button" aria-label="Minimize Residual Archive" title="Minimize">_</button><button class="stage3-control" id="stage3Close" type="button" aria-label="Close Residual Archive">×</button></div>',
          '</header>',
          '<div class="stage3-meta"><span>PROCESS : <strong>ARCHIVE.SYS</strong></span><span id="stage3MetaState">STATE : READY</span><span id="stage3MetaRevision">INDEX : 00</span></div>',
          '<div class="stage3-body">',
            '<aside class="stage3-sidebar" aria-label="Residual Archive sections">',
              '<button class="stage3-tab active" type="button" data-stage3-tab="archive">ARCHIVE</button>',
              '<button class="stage3-tab" type="button" data-stage3-tab="terminal">TERMINAL</button>',
              '<button class="stage3-tab" type="button" data-stage3-tab="events">EVENT LOG</button>',
              '<button class="stage3-tab" type="button" data-stage3-tab="system">SYSTEM</button>',
              '<div class="stage3-sidebar-note">LOCAL PROTOTYPE<br>STATE PERSISTS IN THIS BROWSER<br><br>NO CHANGES TO THE PRIMARY PUZZLE CHAIN</div>',
            '</aside>',
            '<main class="stage3-main">',
              '<section class="stage3-pane active" data-stage3-pane="archive">',
                '<h2 class="stage3-section-heading">RESIDUAL FILE INDEX</h2>',
                '<p class="stage3-section-copy">Some records update after they are read. One record is shared with the existing My Documents and Notepad applications.</p>',
                '<div class="stage3-file-list">',
                  '<button class="stage3-file-card selected" type="button" data-stage3-file="trace"><span class="stage3-file-name">residual_trace.txt</span><span class="stage3-file-meta">MY DOCUMENTS // DYNAMIC</span></button>',
                  '<button class="stage3-file-card" type="button" data-stage3-file="iteration"><span class="stage3-file-name">iteration_map.log</span><span class="stage3-file-meta">ARCHIVE INDEX // LIVE</span></button>',
                  '<button class="stage3-file-card" type="button" data-stage3-file="report" disabled><span class="stage3-file-name">recovery_report.txt</span><span class="stage3-file-meta">LOCKED // READ-BACK REQUIRED</span></button>',
                  '<button class="stage3-file-card" type="button" data-stage3-file="manifest" disabled><span class="stage3-file-name">recovery_manifest.txt</span><span class="stage3-file-meta">LOCKED // VERIFY RECOVERY REPORT</span></button>',
                '</div>',
                '<pre class="stage3-viewer" id="stage3FileViewer"></pre>',
                '<div class="stage3-action-row"><button class="stage3-action" id="stage3OpenDocuments" type="button">OPEN MY DOCUMENTS</button><button class="stage3-action" id="stage3AdvanceRevision" type="button">SIMULATE FILE UPDATE</button><button class="stage3-action" id="stage3HimComplete" type="button" hidden>HIM ADMIN // COMPLETE STAGE 03</button></div>',
                '<p class="stage3-section-copy" style="margin-top:10px">TEST FLOW : OPEN THE RESIDUAL TRACE IN MY DOCUMENTS, WAIT FOR ITS REVISION (OR SIMULATE THE UPDATE), THEN OPEN IT AGAIN IN NOTEPAD.</p>',
              '</section>',
              '<section class="stage3-pane" data-stage3-pane="terminal">',
                '<h2 class="stage3-section-heading">ARCHIVE COMMAND INTERPRETER</h2>',
                '<p class="stage3-section-copy">Commands affect only the Stage 03 prototype. Enter HELP to list available commands.</p>',
                '<pre class="stage3-terminal" id="stage3TerminalOutput" aria-live="polite"></pre>',
                '<form class="stage3-terminal-form" id="stage3TerminalForm"><span class="stage3-terminal-prompt">ARCHIVE&gt;</span><input id="stage3TerminalInput" type="text" autocomplete="off" spellcheck="false" aria-label="Archive command"><button class="stage3-control" type="submit">RUN</button></form>',
              '</section>',
              '<section class="stage3-pane" data-stage3-pane="events">',
                '<h2 class="stage3-section-heading">AMBIENT EVENT REGISTER</h2>',
                '<p class="stage3-section-copy">Small events occur while this prototype is open. They affect this archive panel only; they do not interrupt the main desktop.</p>',
                '<div class="stage3-action-row"><button class="stage3-action" id="stage3TriggerEvent" type="button">TRIGGER TEST EVENT</button></div>',
                '<ol class="stage3-event-list" id="stage3EventLog" aria-live="polite"></ol>',
              '</section>',
              '<section class="stage3-pane" data-stage3-pane="system">',
                '<h2 class="stage3-section-heading">SUBSYSTEM STATE</h2>',
                '<p class="stage3-section-copy">Test persistent state by rebooting this subsystem or refreshing the browser. The rest of IllusionedOS is not restarted.</p>',
                '<div class="stage3-state-grid">',
                  '<div class="stage3-state-card"><span class="stage3-state-value" id="stage3Reads">0</span><span class="stage3-state-label">DOCUMENT READS</span></div>',
                  '<div class="stage3-state-card"><span class="stage3-state-value" id="stage3Events">0</span><span class="stage3-state-label">AMBIENT EVENTS</span></div>',
                  '<div class="stage3-state-card"><span class="stage3-state-value" id="stage3Reboots">0</span><span class="stage3-state-label">SUBSYSTEM REBOOTS</span></div>',
                  '<div class="stage3-state-card"><span class="stage3-state-value" id="stage3Loads">0</span><span class="stage3-state-label">PAGE LOADS</span></div>',
                '</div>',
                '<div class="stage3-action-row"><button class="stage3-action" id="stage3ClearHistory" type="button">CLEAR EVENT HISTORY</button><button class="stage3-action" id="stage3ResetPrototype" type="button">RESET STAGE 03 DATA</button></div>',
                '<p class="stage3-section-copy" style="margin-top:12px">RESET STAGE 03 DATA clears only the local prototype state. It does not reset other IllusionedOS progress or credentials.</p>',
              '</section>',
            '</main>',
          '</div>',
          '<footer class="stage3-statusbar"><span id="stage3StatusLeft">RESIDUAL ARCHIVE // IDLE</span><span>LOCAL STORAGE // ENABLED WHEN AVAILABLE</span></footer>',
          '<div id="stage3Toast" role="status" aria-live="polite"></div>',
          '<div class="stage3-boot-cover" id="stage3BootCover"><strong>ARCHIVE SUBSYSTEM RESTART</strong><span id="stage3BootText">RESTORING LOCAL INDEX...</span><div class="stage3-boot-bar"><span id="stage3BootProgress"></span></div><span>PRIMARY DESKTOP SESSION REMAINS ACTIVE</span></div>',
        '</section>'
      ].join("");
      payload.appendChild(overlay);
    }
  }

  function updateStatus() {
    const revision = state.resyncAccepted ? "03" : state.revisionReleased ? "02" : state.firstReadAt ? "01" : "00";
    if ($("stage3MetaState")) $("stage3MetaState").textContent = state.resyncAccepted ? "STATE : SYNCHRONIZED" : state.firstReadAt ? "STATE : OBSERVING" : "STATE : READY";
    if ($("stage3MetaRevision")) $("stage3MetaRevision").textContent = "INDEX : " + revision;
    if ($("stage3StatusLeft")) $("stage3StatusLeft").textContent = "RESIDUAL ARCHIVE // " + (state.resyncAccepted ? "SYNCHRONIZED" : "TEST MODE");
    if ($("stage3Reads")) $("stage3Reads").textContent = String(state.residualReads);
    if ($("stage3Events")) $("stage3Events").textContent = String(state.ambientCount);
    if ($("stage3Reboots")) $("stage3Reboots").textContent = String(state.rebootCount);
    if ($("stage3Loads")) $("stage3Loads").textContent = String(state.pageLoads);
    const reportButton = document.querySelector('[data-stage3-file="report"]');
    if (reportButton) {
      reportButton.disabled = !state.resyncAccepted;
      const meta = reportButton.querySelector(".stage3-file-meta");
      if (meta) meta.textContent = !state.resyncAccepted ? "LOCKED // READ-BACK REQUIRED" : state.reportVerified ? "REPORT // VERIFIED" : state.reportOpened ? "MY DOCUMENTS // READY TO VERIFY" : "MY DOCUMENTS // OPEN TO READ TOKEN";
    }
    const manifestButton = document.querySelector('[data-stage3-file="manifest"]');
    if (manifestButton) {
      manifestButton.disabled = !state.reportVerified;
      const meta = manifestButton.querySelector(".stage3-file-meta");
      if (meta) meta.textContent = state.reportVerified ? "MY DOCUMENTS // RESTORED EVENT HISTORY" : "LOCKED // VERIFY RECOVERY REPORT";
    }
    if ($("stage3OpenDocuments")) $("stage3OpenDocuments").textContent = "OPEN MY DOCUMENTS";
    if ($("stage3AdvanceRevision")) $("stage3AdvanceRevision").disabled = state.revisionReleased;
  }

  function renderArchive() {
    const viewer = $("stage3FileViewer");
    if (!viewer) return;
    if (selectedFile === "trace") viewer.textContent = memoContent();
    else if (selectedFile === "iteration") viewer.textContent = iterationContent();
    else if (selectedFile === "report") viewer.textContent = state.resyncAccepted ? reportContent() : "ACCESS DENIED // READ-BACK REQUIRED.";
    else if (selectedFile === "manifest") viewer.textContent = state.reportVerified ? manifestContent() : "ACCESS DENIED // VERIFY RECOVERY REPORT.";
    document.querySelectorAll("[data-stage3-file]").forEach(button => {
      button.classList.toggle("selected", button.dataset.stage3File === selectedFile);
    });
    updateStatus();
  }

  function renderEventLog() {
    const list = $("stage3EventLog");
    if (!list) return;
    list.replaceChildren();
    state.history.slice(-24).reverse().forEach(entry => {
      const row = document.createElement("li");
      row.className = "stage3-event" + (entry.level === "WARNING" ? " message-warning" : "");
      const time = document.createElement("span");
      time.className = "stage3-event-time";
      time.textContent = entry.time || "--:--:--";
      const level = document.createElement("span");
      level.className = "stage3-event-level";
      level.textContent = entry.level || "INFO";
      const message = document.createElement("span");
      message.textContent = entry.message || "";
      row.append(time, level, message);
      list.appendChild(row);
    });
    if (!list.children.length) {
      const row = document.createElement("li");
      row.className = "stage3-event";
      row.textContent = "NO EVENTS RECORDED.";
      list.appendChild(row);
    }
  }

  function writeTerminal(message, level) {
    terminalLines.push((level ? level.toUpperCase() + " // " : "") + String(message));
    terminalLines = terminalLines.slice(-28);
    const output = $("stage3TerminalOutput");
    if (output) output.textContent = terminalLines.join("\n");
    if (output) output.scrollTop = output.scrollHeight;
  }

  function setPane(pane) {
    activePane = pane;
    document.querySelectorAll("[data-stage3-tab]").forEach(button => {
      button.classList.toggle("active", button.dataset.stage3Tab === pane);
      button.setAttribute("aria-selected", String(button.dataset.stage3Tab === pane));
    });
    document.querySelectorAll("[data-stage3-pane]").forEach(section => {
      section.classList.toggle("active", section.dataset.stage3Pane === pane);
    });
    if (pane === "terminal") $("stage3TerminalInput")?.focus();
    if (pane === "archive") renderArchive();
    if (pane === "events") renderEventLog();
    if (pane === "system") updateStatus();
  }

  function focusStage3() {
    stage3Focused = true;
    stage3Minimized = false;
    const overlay = $("stage3Overlay");
    if (!overlay) return;
    overlay.classList.remove("minimized");
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    overlay.style.zIndex = "198";
    if (typeof window.setIllusionedProcessTitle === "function") {
      window.setIllusionedProcessTitle("RESIDUAL ARCHIVE // STAGE 03", "DESKTOP 1");
    }
    if (typeof window.renderTaskbarWindowButtons === "function") window.renderTaskbarWindowButtons();
  }

  function scheduleAmbientEvent() {
    if (ambientTimer !== null) window.clearTimeout(ambientTimer);
    if (!$("stage3Overlay")?.classList.contains("active")) return;
    ambientTimer = window.setTimeout(() => {
      ambientTimer = null;
      if (document.visibilityState === "visible" && $("stage3Overlay")?.classList.contains("active")) {
        triggerAmbientEvent(false);
      }
      scheduleAmbientEvent();
    }, 28000 + Math.floor(Math.random() * 18000));
  }

  function triggerAmbientEvent(manual) {
    const message = ambientMessages[Math.floor(Math.random() * ambientMessages.length)];
    state.ambientCount += 1;
    recordEvent(message, manual ? "TEST" : "EVENT");
    renderArchive();
    showToast(message);
  }

  function releaseRevision(manual) {
    if (state.revisionReleased) return;
    stopRevisionClock();
    state.revisionReleased = true;
    saveState();
    recordEvent(manual ? "FILE REVISION FORCED // TEST CONTROL" : "FILE REVISION 02 RELEASED // TIMER", "WARNING");
    renderArchive();
    refreshOpenResidualNotepad();
    showToast("RESIDUAL_TRACE.TXT // REVISION 02 AVAILABLE");
  }

  function refreshOpenResidualNotepad() {
    const title = $("notepadTitle");
    const editor = $("notepadDocumentText");
    if (!title || !editor) return;
    if (title.textContent === "residual_trace.txt - Notepad") {
      editor.value = memoContent();
    }
  }

  function stopRevisionClock() {
    if (revisionClockInterval !== null) window.clearInterval(revisionClockInterval);
    revisionClockInterval = null;
  }

  function ensureRevisionClock() {
    if (revisionClockInterval !== null || state.revisionReleased || !state.firstReadAt) return;
    revisionClockInterval = window.setInterval(checkRevisionClock, 1000);
  }

  function checkRevisionClock() {
    if (!state.revisionReleased && state.firstReadAt && Date.now() - state.firstReadAt >= 30000) {
      stopRevisionClock();
      releaseRevision(false);
    }
  }

  function onResidualDocumentOpened() {
    state.residualReads += 1;
    if (!state.firstReadAt) state.firstReadAt = Date.now();
    ensureRevisionClock();
    recordEvent("MY DOCUMENTS // residual_trace.txt OPENED // READ " + state.residualReads, "APP");
    if (state.revisionReleased && state.residualReads >= 2 && !state.resyncAccepted) {
      recordEvent("READ-BACK AVAILABLE // TERMINAL VERIFICATION PENDING", "SUCCESS");
      showToast("SECOND READ RECORDED // RETURN TO STAGE 03");
    }
    saveState();
    renderArchive();
  }

  function enableReportFile() {
    state.resyncAccepted = true;
    ensureReportToken();
    saveState();
    installStage3Documents();
    selectedFile = "report";
    renderArchive();
    recordEvent("ARCHIVE RESYNC ACCEPTED // RECOVERY REPORT CREATED", "SUCCESS");
    writeTerminal("READ-BACK ACCEPTED. recovery_report.txt HAS BEEN ADDED TO MY DOCUMENTS.", "SUCCESS");
    showToast("ARCHIVE SYNCHRONIZED // RECOVERY REPORT UNLOCKED");
  }

  function completeStage3WithHimOverride() {
    if (!hasHimAccess()) {
      syncHimAdminControls();
      writeTerminal("ACCESS DENIED // HIM ADMIN CREDENTIAL REQUIRED.", "WARNING");
      return false;
    }
    if (state.resyncAccepted) {
      writeTerminal("STAGE 03 ALREADY COMPLETE.", "SUCCESS");
      return true;
    }
    state.firstReadAt = state.firstReadAt || Date.now();
    state.residualReads = Math.max(2, state.residualReads);
    stopRevisionClock();
    state.revisionReleased = true;
    saveState();
    recordEvent("HIM ADMIN OVERRIDE // RESIDUAL READ-BACK CHECKS BYPASSED", "ADMIN");
    enableReportFile();
    writeTerminal("HIM ADMIN OVERRIDE ACCEPTED // STAGE 03 COMPLETE.", "ADMIN");
    return true;
  }

  function runCommand(raw) {
    const input = String(raw || "").trim();
    if (!input) return;
    writeTerminal("ARCHIVE> " + input);
    const parts = input.split(/\s+/);
    const command = (parts.shift() || "").toLowerCase();
    const argument = parts.join(" ").trim().toUpperCase();

    if (command === "help") {
      writeTerminal("HELP          LIST COMMANDS");
      writeTerminal("STATUS        SHOW STORED PROGRESS");
      writeTerminal("SCAN          REFRESH THE ARCHIVE INDEX");
      writeTerminal("RESYNC BLUE-13  VERIFY THE REVISED DOCUMENT");
      writeTerminal("VERIFY REPORT <TOKEN>  RESTORE THE RECOVERED EVENT MANIFEST");
      writeTerminal("EVENT         TRIGGER A TEST AMBIENT EVENT");
      if (hasHimAccess()) writeTerminal("HIM COMPLETE STAGE 03  BYPASS THE ARCHIVE READ-BACK CHECKS");
      writeTerminal("REBOOT        RESTART ONLY THE ARCHIVE SUBSYSTEM");
      writeTerminal("CLEAR         CLEAR THIS TERMINAL");
      return;
    }
    if (command === "clear" || command === "cls") {
      terminalLines = [];
      if ($("stage3TerminalOutput")) $("stage3TerminalOutput").textContent = "";
      return;
    }
    if (command === "status") {
      writeTerminal("PAGE LOADS : " + state.pageLoads);
      writeTerminal("DOCUMENT READS : " + state.residualReads);
      writeTerminal("REVISION 02 : " + (state.revisionReleased ? "AVAILABLE" : "PENDING"));
      writeTerminal("READ-BACK : " + (state.resyncAccepted ? "ACCEPTED" : "NOT ACCEPTED"));
      writeTerminal("REPORT : " + (!state.resyncAccepted ? "LOCKED" : state.reportVerified ? "VERIFIED" : state.reportOpened ? "OPENED // VERIFY TOKEN" : "ISSUED // NOT YET OPENED"));
      writeTerminal("MANIFEST : " + (state.reportVerified ? "RESTORED" : "LOCKED"));
      writeTerminal("SUBSYSTEM REBOOTS : " + state.rebootCount);
      return;
    }
    if (command === "scan") {
      checkRevisionClock();
      renderArchive();
      writeTerminal("INDEX SCANNED // REVISION " + (state.resyncAccepted ? "03" : state.revisionReleased ? "02" : state.firstReadAt ? "01" : "00"));
      return;
    }
    if (command === "event") {
      triggerAmbientEvent(true);
      writeTerminal("TEST EVENT RECORDED.");
      return;
    }
    if (command === "reboot") {
      rebootSubsystem();
      return;
    }
    if (command === "him") {
      if (!hasHimAccess()) {
        writeTerminal("ACCESS DENIED // HIM ADMIN CREDENTIAL REQUIRED.", "WARNING");
        return;
      }
      if (argument === "COMPLETE" || argument === "COMPLETE STAGE 03" || argument === "BYPASS STAGE 03") {
        completeStage3WithHimOverride();
      } else {
        writeTerminal("HIM ADMIN COMMANDS : HIM COMPLETE STAGE 03", "ADMIN");
      }
      return;
    }
    if (command === "verify") {
      const reportMatch = argument.match(/^REPORT\s+(RPT-[0-9A-F]{8})$/);
      if (!state.resyncAccepted) {
        writeTerminal("REPORT VERIFICATION UNAVAILABLE // COMPLETE ARCHIVE RESYNC FIRST.", "WARNING");
        return;
      }
      if (!state.reportOpened) {
        writeTerminal("REPORT NOT READ // OPEN recovery_report.txt IN MY DOCUMENTS FIRST.", "WARNING");
        return;
      }
      if (!reportMatch || reportMatch[1] !== ensureReportToken()) {
        writeTerminal("REPORT TOKEN REJECTED // CHECK recovery_report.txt.", "WARNING");
        return;
      }
      if (state.reportVerified) {
        writeTerminal("REPORT ALREADY VERIFIED // recovery_manifest.txt IS AVAILABLE.", "SUCCESS");
        return;
      }
      state.reportVerified = true;
      saveState();
      installStage3Documents();
      renderArchive();
      recordEvent("RECOVERY REPORT TOKEN VERIFIED // EVENT MANIFEST RESTORED", "SUCCESS");
      writeTerminal("REPORT VERIFIED // recovery_manifest.txt RESTORED TO MY DOCUMENTS.", "SUCCESS");
      showToast("RECOVERY MANIFEST RESTORED");
      return;
    }
    if (command === "resync") {
      if (argument !== "BLUE-13") {
        writeTerminal("VERIFICATION FAILED // EXPECTED FORMAT : RESYNC BLUE-13", "WARNING");
        return;
      }
      if (!state.revisionReleased || state.residualReads < 2) {
        writeTerminal("READ-BACK INCOMPLETE // OPEN residual_trace.txt TWICE, INCLUDING AFTER REVISION 02.", "WARNING");
        return;
      }
      if (state.resyncAccepted) {
        writeTerminal("ARCHIVE ALREADY SYNCHRONIZED.", "SUCCESS");
        return;
      }
      enableReportFile();
      return;
    }
    writeTerminal("COMMAND NOT RECOGNIZED. ENTER HELP.", "WARNING");
  }

  function rebootSubsystem() {
    if (bootTimer !== null) window.clearTimeout(bootTimer);
    state.rebootCount += 1;
    saveState();
    recordEvent("ARCHIVE SUBSYSTEM REBOOT REQUESTED // PROGRESS PRESERVED", "WARNING");
    const cover = $("stage3BootCover");
    const progress = $("stage3BootProgress");
    const text = $("stage3BootText");
    if (cover) cover.classList.add("active");
    if (progress) progress.style.width = "0%";
    if (text) text.textContent = "RESTORING LOCAL INDEX...";
    window.requestAnimationFrame(() => {
      if (progress) progress.style.width = "100%";
    });
    bootTimer = window.setTimeout(() => {
      bootTimer = null;
      if (cover) cover.classList.remove("active");
      if (progress) progress.style.width = "0%";
      if (text) text.textContent = "RESTORING LOCAL INDEX...";
      selectedFile = state.reportVerified ? "manifest" : state.resyncAccepted ? "report" : "trace";
      renderArchive();
      renderEventLog();
      updateStatus();
      writeTerminal("SUBSYSTEM READY // REBOOT " + state.rebootCount + " // PROGRESS RESTORED.", "SUCCESS");
      showToast("ARCHIVE REBOOT COMPLETE // PROGRESS PRESERVED");
    }, 1450);
  }

  function openDocumentsForTesting() {
    closeStage3();
    if (typeof window.openDocumentsWindow === "function") {
      window.openDocumentsWindow();
    } else {
      const launcher = $("documentsLauncher");
      if (launcher) launcher.click();
    }
    window.setTimeout(() => {
      const target = document.querySelector('#documentsWindow [data-document="stage3Residual"]');
      if (target) target.focus();
    }, 0);
  }

  function openStage3() {
    const overlay = $("stage3Overlay");
    if (!overlay) return;
    state.launchCount += 1;
    saveState();
    overlay.classList.add("active");
    overlay.setAttribute("aria-hidden", "false");
    $("stage3Launcher")?.setAttribute("aria-expanded", "true");
    focusStage3();
    syncHimAdminControls();
    renderArchive();
    renderEventLog();
    updateStatus();
    if (!terminalLines.length) {
      writeTerminal("RESIDUAL ARCHIVE // STAGE 03");
      writeTerminal("LOCAL PROTOTYPE READY. ENTER HELP.");
    }
    scheduleAmbientEvent();
    recordEvent("RESIDUAL ARCHIVE OPENED // LAUNCH " + state.launchCount, "APP");
  }

  function minimizeStage3() {
    const overlay = $("stage3Overlay");
    if (!overlay || !overlay.classList.contains("active")) return;
    stage3Minimized = true;
    stage3Focused = false;
    overlay.classList.add("minimized");
    if (ambientTimer !== null) {
      window.clearTimeout(ambientTimer);
      ambientTimer = null;
    }
    if (typeof window.setIllusionedProcessTitle === "function") {
      window.setIllusionedProcessTitle("PRIMARY ENVIRONMENT", "DESKTOP 1");
    }
    if (typeof window.renderTaskbarWindowButtons === "function") window.renderTaskbarWindowButtons();
  }

  function closeStage3() {
    const overlay = $("stage3Overlay");
    if (!overlay) return;
    stage3Minimized = false;
    overlay.classList.remove("minimized");
    overlay.classList.remove("active");
    overlay.setAttribute("aria-hidden", "true");
    $("stage3Launcher")?.setAttribute("aria-expanded", "false");
    stage3Focused = false;
    if (ambientTimer !== null) {
      window.clearTimeout(ambientTimer);
      ambientTimer = null;
    }
    if (typeof window.setIllusionedProcessTitle === "function") {
      window.setIllusionedProcessTitle("PRIMARY ENVIRONMENT", "DESKTOP 1");
    }
    if (typeof window.renderTaskbarWindowButtons === "function") window.renderTaskbarWindowButtons();
  }

  function installTaskbarIntegration() {
    if (typeof window.renderTaskbarWindowButtons === "function" && !window.renderTaskbarWindowButtons.__stage3Wrapped) {
      const originalRender = window.renderTaskbarWindowButtons;
      const wrappedRender = function() {
        originalRender.apply(this, arguments);
        if (!$("stage3Overlay")?.classList.contains("active") || !taskbarRail) return;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "taskbar-window-button" + (stage3Focused ? " is-active" : "");
        button.dataset.window = "stage3";
        button.textContent = "RESIDUAL ARCHIVE";
        button.title = "RESIDUAL ARCHIVE // STAGE 03";
        button.setAttribute("aria-label", "Show Residual Archive");
        taskbarRail.appendChild(button);
      };
      wrappedRender.__stage3Wrapped = true;
      window.renderTaskbarWindowButtons = wrappedRender;
    }

    if (typeof window.focusTaskbarWindow === "function" && !window.focusTaskbarWindow.__stage3Wrapped) {
      const originalFocus = window.focusTaskbarWindow;
      const wrappedFocus = function(windowId) {
        if (windowId === "stage3") {
          focusStage3();
          return;
        }
        stage3Focused = false;
        return originalFocus.apply(this, arguments);
      };
      wrappedFocus.__stage3Wrapped = true;
      window.focusTaskbarWindow = wrappedFocus;
    }
  }

  function installEventHandlers() {
    $("stage3Launcher")?.addEventListener("click", openStage3);
    $("stage3Minimize")?.addEventListener("click", minimizeStage3);
    $("stage3Close")?.addEventListener("click", closeStage3);
    $("stage3Reboot")?.addEventListener("click", rebootSubsystem);
    $("stage3OpenDocuments")?.addEventListener("click", openDocumentsForTesting);
    $("stage3AdvanceRevision")?.addEventListener("click", () => releaseRevision(true));
    $("stage3TriggerEvent")?.addEventListener("click", () => triggerAmbientEvent(true));
    $("stage3HimComplete")?.addEventListener("click", completeStage3WithHimOverride);
    window.addEventListener("illusioned:him-access-change", syncHimAdminControls);
    $("stage3ClearHistory")?.addEventListener("click", () => {
      state.history = [];
      saveState();
      renderEventLog();
      recordEvent("EVENT HISTORY CLEARED BY USER", "TEST");
    });
    $("stage3ResetPrototype")?.addEventListener("click", () => {
      const accepted = window.confirm("RESET ONLY THE STAGE 03 LOCAL PROTOTYPE DATA?");
      if (!accepted) return;
      stopRevisionClock();
      Object.assign(state, { pageLoads: 1, launchCount: 0, residualReads: 0, firstReadAt: 0, revisionReleased: false, resyncAccepted: false, rebootCount: 0, ambientCount: 0, reportToken: "", reportOpened: false, reportVerified: false, history: [] });
      if (typeof myDocumentFiles !== "undefined") {
        delete myDocumentFiles.stage3Report;
        delete myDocumentFiles.stage3Manifest;
      }
      document.querySelector('#documentsWindow [data-document="stage3Report"]')?.remove();
      document.querySelector('#documentsWindow [data-document="stage3Manifest"]')?.remove();
      saveState();
      installStage3Documents();
      terminalLines = [];
      writeTerminal("STAGE 03 LOCAL DATA RESET.");
      selectedFile = "trace";
      renderArchive();
      renderEventLog();
      recordEvent("PROTOTYPE STATE RESET // OTHER ILLUSIONEDOS DATA UNCHANGED", "TEST");
      showToast("STAGE 03 DATA RESET");
    });

    document.querySelectorAll("[data-stage3-tab]").forEach(button => {
      button.addEventListener("click", () => setPane(button.dataset.stage3Tab));
    });
    document.querySelectorAll("[data-stage3-file]").forEach(button => {
      button.addEventListener("click", () => {
        if (button.disabled) return;
        selectedFile = button.dataset.stage3File;
        renderArchive();
      });
    });
    $("stage3TerminalForm")?.addEventListener("submit", event => {
      event.preventDefault();
      const input = $("stage3TerminalInput");
      runCommand(input.value);
      input.value = "";
      input.focus();
    });

    $("documentsWindow")?.addEventListener("click", event => {
      const fileButton = event.target.closest('[data-document="stage3Residual"], [data-document="stage3Report"]');
      if (!fileButton) return;
      if (fileButton.dataset.document === "stage3Residual") {
        onResidualDocumentOpened();
      } else if (fileButton.dataset.document === "stage3Report") {
        state.reportOpened = true;
        saveState();
        recordEvent("MY DOCUMENTS // recovery_report.txt OPENED // REPORT TOKEN AVAILABLE", "APP");
        showToast("REPORT OPENED // VERIFY TOKEN IN ARCHIVE TERMINAL");
      } else if (fileButton.dataset.document === "stage3Manifest") {
        recordEvent("MY DOCUMENTS // recovery_manifest.txt OPENED", "APP");
      }
    }, true);

    $("stage3Overlay")?.addEventListener("click", event => {
      if (event.target === $("stage3Overlay")) closeStage3();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && $("stage3Overlay")?.classList.contains("active")) closeStage3();
    });
    if (typeof makePanelDraggable === "function") {
      makePanelDraggable($("stage3Window"), $("stage3Titlebar"));
    }
  }

  function install() {
    if (!payload) return;
    installStyles();
    installMarkup();
    state.pageLoads += 1;
    if (state.resyncAccepted) {
      // A refreshed site issues a new report token and requires a fresh read-back.
      state.reportToken = createReportToken();
      state.reportOpened = false;
      state.reportVerified = false;
      delete myDocumentFiles.stage3Manifest;
    }
    saveState();
    installStage3Documents();
    installTaskbarIntegration();
    installEventHandlers();
    syncHimAdminControls();
    renderArchive();
    renderEventLog();
    updateStatus();
    if (!state.history.length) recordEvent("STAGE 03 PROTOTYPE INITIALIZED // LOCAL STATE READY", "BOOT");
    else recordEvent("STAGE 03 SESSION RESTORED // " + state.history.length + " PRIOR EVENTS RETAINED", "BOOT");
    if (state.resyncAccepted) ensureReportToken();
    if (state.firstReadAt && !state.revisionReleased) {
      ensureRevisionClock();
      checkRevisionClock();
    }
  }

  install();
  window.IllusionedStage3 = {
    open: openStage3,
    close: closeStage3,
    getState: () => ({ ...state, history: state.history.slice() }),
    triggerEvent: () => triggerAmbientEvent(true),
    releaseRevision: () => releaseRevision(true),
    reboot: rebootSubsystem,
    adminComplete: completeStage3WithHimOverride
  };
})();