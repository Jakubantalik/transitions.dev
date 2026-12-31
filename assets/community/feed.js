// builder.html: the AI composer and your recent projects. community.html:
// the feed of published components. Each part runs when its markup is on
// the page.
(function () {
  "use strict";
  var C = window.Community;
  if (!C) return;
  // This script's ?v= (the page's asset version), for scripts loaded later.
  var ASSET_V = ((document.currentScript && document.currentScript.src) || "").replace(/^[^?]*/, "");

  // ── Members pill (community.html): how many people the CRM counts, live
  // from /stats/people. Shown once the number is in, never as a 0. ─────────
  (function () {
    var pill = document.getElementById("cm-people");
    if (!pill) return;
    fetch(C.apiUrl("/stats/people")).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.people) return;
      document.getElementById("cm-people-count").textContent = d.people.toLocaleString("en-US");
      pill.hidden = false;
      requestAnimationFrame(function () { pill.classList.add("is-in"); });
    }).catch(function () {});
  })();

  // ── Tabs: the detail page's sliding-pill component (.proto-modal-tabs) ─────
  // The indicator takes the selected tab's offset and width; the first paint
  // snaps, later picks slide.
  function tabs(root, attr, onPick) {
    var ind = root.querySelector(".proto-modal-tabs-indicator");
    var btns = Array.prototype.slice.call(root.querySelectorAll(".proto-modal-tab"));
    function place(animate) {
      var sel = btns.filter(function (b) { return b.getAttribute("aria-selected") === "true"; })[0];
      if (!sel || !ind) return;
      if (!animate) ind.style.transition = "none";
      ind.style.transform = "translateX(" + sel.offsetLeft + "px)";
      ind.style.width = sel.offsetWidth + "px";
      if (!animate) { void ind.offsetWidth; ind.style.transition = ""; }
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-selected") === "true") return;
        btns.forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        place(true);
        onPick(b.getAttribute(attr));
      });
    });
    place(false);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
    window.addEventListener("resize", function () { place(false); });
  }

  if (document.getElementById("cm-composer")) (function () {
    // ── Composer ────────────────────────────────────────────────────────────────
    var form = document.getElementById("cm-composer");
    var prompt = document.getElementById("cm-prompt");
    var send = document.getElementById("cm-send");
    var quotaEl = document.getElementById("cm-quota");
    var agentMenu = document.getElementById("cm-agent-menu");
    var fileInput = document.getElementById("cm-file");
    var remixBtn = document.getElementById("cm-remix-btn");
    var remixClear = document.getElementById("cm-remix-clear");
    var PLACEHOLDER = prompt.getAttribute("placeholder");
    var mode = "html";
    try { mode = localStorage.getItem("tdev:community:mode") === "react" ? "react" : "html"; } catch (e) {}
    var remix = null; // the library transition picked in the Remix pill

    if (window.TdevBeam) window.TdevBeam.mount(document.getElementById("cm-beam"));
    // The beam's tuning panel: localhost, or ?dev in the URL. Never for visitors.
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]dev\b/.test(location.search)) {
      var dev = document.createElement("script");
      dev.src = "assets/community/beam-dev.js" + ASSET_V;
      document.body.appendChild(dev);
    }

    // Both menus are the nav's 3-dot menu component (Community.dropdown).
    var setPlusMenu = C.dropdown(document.getElementById("cm-plus"), document.getElementById("cm-plus-menu"));
    var setAgentMenu = C.dropdown(document.getElementById("cm-agent"), agentMenu);

    var attach = C.attachments({ list: document.getElementById("cm-imgs"), drop: form, paste: prompt, onChange: canSend });
    document.getElementById("cm-upload").addEventListener("click", function () {
      setPlusMenu(false);
      fileInput.click();
    });
    // Add skill / Add library: the Studio's skill editor and libraries, here
    // as dialogs. What is picked is the Studio's agent context
    // (tdev:studio:context), so the draft the Studio runs uses it.
    var CTX_KEY = "tdev:studio:context";
    function readCtx() {
      var c = { builtin: true, skills: {}, libs: {} };
      try { var saved = JSON.parse(localStorage.getItem(CTX_KEY) || "null"); if (saved) c = Object.assign(c, saved); } catch (e) {}
      return c;
    }
    function writeCtx(c) { try { localStorage.setItem(CTX_KEY, JSON.stringify(c)); } catch (e) {} }
    function showDialog(d) { d.hidden = false; requestAnimationFrame(function () { d.classList.add("is-open"); }); }
    function hideDialog(d) { d.classList.remove("is-open"); setTimeout(function () { d.hidden = true; }, 200); }

    var ICON_BOOK = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 3.5A1.5 1.5 0 0 1 4.5 2H13v10H4.5A1.5 1.5 0 0 0 3 13.5m0-10v10m0 0A1.5 1.5 0 0 0 4.5 15H13v-3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var ICON_EXT = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5 7.5 8.5M11.5 9.5v2.5a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5h2.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var libsDlg = document.getElementById("st-libs-dlg");
    var libsList = document.getElementById("st-libs-list");
    var libraries = null;
    function paintLibs() {
      var c = readCtx();
      libsList.innerHTML = (libraries || []).map(function (l) {
        var on = !!c.libs[l.id];
        return '<div class="tl-menu-item st-pop-row st-lib-row" role="listitem" data-lib="' + C.esc(l.id) + '">' +
          '<span class="st-pop-ico" aria-hidden="true">' + (C.LIB_ICONS[l.id] || ICON_BOOK) + "</span>" +
          '<span class="st-pop-main"><b>' + C.esc(l.name) + "</b><span><code>" + C.esc(l.pkg) + "</code> · " + C.esc(l.desc) + "</span></span>" +
          '<a class="st-pop-act" href="https://libraries.dev/' + C.esc(l.id) + '.html" target="_blank" rel="noopener"' +
            ' aria-label="Open ' + C.esc(l.name) + ' on libraries.dev (new tab)" title="Open on libraries.dev">' + ICON_EXT + "</a>" +
          '<button type="button" class="st-check" role="switch" aria-checked="' + on + '"' +
            ' aria-label="Add ' + C.esc(l.name) + ' to the agent"></button></div>';
      }).join("");
      var note = document.getElementById("st-libs-note");
      var react = buildMode() === "react";
      note.hidden = react;
      note.innerHTML = react ? "" : 'Libraries are React components. <button type="button" data-react>Switch to React</button>';
    }
    function openLibs() {
      var ready = libraries ? Promise.resolve() : fetch("assets/community/libraries.json?v=2")
        .then(function (r) { return r.json(); }).then(function (l) { libraries = l || []; }).catch(function () { libraries = []; });
      ready.then(function () { paintLibs(); showDialog(libsDlg); });
    }
    libsDlg.addEventListener("click", function (e) {
      var t = e.target;
      if (t === libsDlg || t.closest("[data-close]")) { hideDialog(libsDlg); return; }
      if (t.closest("[data-react]")) {
        var reactBtn = agentMenu.querySelector('[data-mode="react"]');
        if (reactBtn) reactBtn.click();
        paintLibs();
        return;
      }
      if (t.closest("a.st-pop-act")) return;
      var row = t.closest("[data-lib]");
      if (!row) return;
      var c = readCtx(), id = row.getAttribute("data-lib");
      c.libs[id] = !c.libs[id];
      writeCtx(c);
      row.querySelector(".st-check").setAttribute("aria-checked", String(!!c.libs[id]));
    });

    var skillDlg = document.getElementById("st-skill-dlg");
    var skillName = document.getElementById("st-skill-name");
    var skillText = document.getElementById("st-skill-content");
    var skillErr = document.getElementById("st-skill-err");
    function skillCount() { document.getElementById("st-skill-count").textContent = skillText.value.length.toLocaleString() + " / 20,000"; }
    skillText.addEventListener("input", skillCount);
    function openSkill() {
      C.withAccount(function () {
        skillName.value = "";
        skillText.value = "";
        skillErr.hidden = true;
        skillCount();
        showDialog(skillDlg);
        setTimeout(function () { skillName.focus(); }, 50);
      });
    }
    skillDlg.addEventListener("click", function (e) {
      if (e.target === skillDlg || e.target.closest("[data-close]")) hideDialog(skillDlg);
    });
    document.getElementById("st-skill-file").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      if (f.size > 200000) { skillErr.textContent = "That file is too large for a skill."; skillErr.hidden = false; return; }
      f.text().then(function (text) {
        // A SKILL.md names itself in its front matter.
        var fm = text.match(/^---\s*\n([\s\S]*?)\n---/);
        var named = fm && fm[1].match(/^name:\s*(.+)$/m);
        if (!skillName.value.trim()) skillName.value = (named ? named[1] : f.name.replace(/\.(md|markdown|txt)$/i, "")).trim().slice(0, 60);
        skillText.value = text.slice(0, 20000);
        skillCount();
        if (text.length > 20000) { skillErr.textContent = "Trimmed to the first 20,000 characters."; skillErr.hidden = false; }
      });
    });
    skillDlg.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = document.getElementById("st-skill-save");
      btn.disabled = true;
      C.api.saveSkill({ name: skillName.value.trim(), content: skillText.value }).then(function (r) {
        btn.disabled = false;
        if (r.error) { skillErr.textContent = C.errorText(r.error); skillErr.hidden = false; return; }
        var c = readCtx();
        c.skills[r.skill.id] = true;
        writeCtx(c);
        hideDialog(skillDlg);
        C.toast("Skill added. The agent follows it from now on.");
        prompt.focus();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!skillDlg.hidden) hideDialog(skillDlg);
      if (!libsDlg.hidden) hideDialog(libsDlg);
    });

    document.querySelectorAll("#cm-plus-menu [data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        setPlusMenu(false);
        if (b.getAttribute("data-add") === "skill") openSkill(); else openLibs();
      });
    });
    fileInput.addEventListener("change", function () {
      attach.add(fileInput.files);
      fileInput.value = "";
      prompt.focus();
    });

    // A remix in React starts from the library card (HTML/CSS) and the agent
    // rebuilds it as a React component.
    function buildMode() { return mode; }
    function paintMode() {
      var m = buildMode();
      agentMenu.querySelectorAll("[data-mode]").forEach(function (b) {
        b.setAttribute("aria-checked", String(b.getAttribute("data-mode") === m));
      });
    }
    agentMenu.addEventListener("click", function (e) {
      if (e.target.closest("[data-connect]")) {
        setAgentMenu(false);
        C.withAccount(function () { saveAgent("chatgpt"); window.TransitionsPro.oauth("chatgpt", "link"); });
        return;
      }
      var row = e.target.closest("[data-agent]");
      if (row) {
        if (e.target.closest("a") || row.classList.contains("is-locked")) return;
        var id = row.getAttribute("data-agent");
        if (id === "chatgpt" && !chatgpt.connected) {
          setAgentMenu(false);
          C.withAccount(function () { saveAgent("chatgpt"); window.TransitionsPro.oauth("chatgpt", "link"); });
          return;
        }
        saveAgent(id);
        paintAgents();
        setAgentMenu(false);
        prompt.focus();
        return;
      }
      var b = e.target.closest("[data-mode]");
      if (!b || b.disabled) return;
      mode = b.getAttribute("data-mode");
      try { localStorage.setItem("tdev:community:mode", mode); } catch (err) {}
      paintMode();
      setAgentMenu(false);
      prompt.focus();
    });

    // The model, the Studio's agent picker: Sonnet for everyone, Opus for Pro
    // and Business, ChatGPT on the person's own plan once the API offers it.
    // The pick lives in the Studio's context, so it carries over there.
    var CTX_KEY = "tdev:studio:context";
    var AGENTS = [
      { id: "sonnet", label: "Sonnet 5.5", sub: "Fast, everyday edits · usually 5 to 20 credits" },
      { id: "opus", label: "Opus 5.5", sub: "Best for complex work · usually 10 to 35 credits", paid: true },
      { id: "chatgpt", label: "ChatGPT", sub: "Your ChatGPT plan · no credits", plan: true },
    ];
    var CHECK = '<span class="tl-menu-check st-agent-check" aria-hidden="true">' +
      '<svg viewBox="0 0 16 16" fill="none"><path d="M4 8.4268L6.46155 11.19223L12 4.97001" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    var aiPaid = false;
    var chatgpt = { available: false, connected: false };
    function readCtx() { try { return JSON.parse(localStorage.getItem(CTX_KEY) || "null") || {}; } catch (e) { return {}; } }
    function saveAgent(id) {
      var c = readCtx();
      c.agent = id;
      try { localStorage.setItem(CTX_KEY, JSON.stringify(c)); } catch (e) {}
    }
    function agentChoice() {
      var a = readCtx().agent;
      if (a === "chatgpt" && chatgpt.available && chatgpt.connected) return "chatgpt";
      return aiPaid && a === "opus" ? "opus" : "sonnet";
    }
    function agentRow(a, cur) {
      var locked = a.paid && !aiPaid;
      var connect = a.plan && !chatgpt.connected;
      return '<div class="tl-menu-item st-pop-row' + (locked ? " is-locked" : "") + '" role="menuitemradio" aria-checked="' + (a.id === cur) + '"' +
        (locked ? ' aria-disabled="true"' : "") + ' data-agent="' + a.id + '">' +
        '<span class="st-pop-main"><b>' + a.label + "</b><span>" + a.sub + "</span></span>" +
        (locked ? '<a class="st-pop-badge" href="pro.html">Pro</a>'
          : connect ? '<button type="button" class="st-pop-badge" data-connect="chatgpt">Connect</button>'
          : CHECK) +
        "</div>";
    }
    var agentsEl = document.createElement("div");
    agentMenu.insertBefore(agentsEl, agentMenu.firstChild);
    function paintAgents() {
      var cur = agentChoice();
      // The button says "Agent"; the model shows in its tooltip and the menu.
      document.getElementById("cm-agent").title = "Agent: " + (cur === "chatgpt" ? "ChatGPT plan" : AGENTS.filter(function (a) { return a.id === cur; })[0].label);
      agentsEl.innerHTML = '<p class="tl-menu-group">Transitions UI agent</p>' +
        agentRow(AGENTS[0], cur) + agentRow(AGENTS[1], cur) +
        (chatgpt.available ? '<div class="tl-menu-divider"></div><p class="tl-menu-group">Your ChatGPT plan</p>' + agentRow(AGENTS[2], cur) : "") +
        '<div class="tl-menu-divider"></div>';
    }
    paintAgents();

    // Remix: right of +, opens the library picker. A pick shows its title,
    // and the chevron gives way to a clear button.
    function paintRemix() {
      document.getElementById("cm-remix").classList.toggle("is-picked", !!remix);
      document.getElementById("cm-remix-val").textContent = remix ? remix.title : "";
      remixBtn.setAttribute("aria-label", remix ? "Remixing " + remix.title + ". Pick another transition" : "Remix a library transition");
      remixClear.hidden = !remix;
      prompt.setAttribute("placeholder", remix ? "Describe your component or change" : PLACEHOLDER);
      paintMode();
      canSend();
    }
    remixBtn.addEventListener("click", function () {
      C.pickLibrary().then(function (t) {
        if (t) { remix = t; paintRemix(); }
        prompt.focus();
      });
    });
    remixClear.addEventListener("click", function () {
      remix = null;
      paintRemix();
      remixBtn.focus();
    });
    // Remix starts empty; a library card's Remix link picks one (below).
    var remixTouched = false;
    remixBtn.addEventListener("click", function () { remixTouched = true; });
    remixClear.addEventListener("click", function () { remixTouched = true; });
    // A library card's Remix link opens the Builder with ?remix=<slug>.
    var REMIX_ASKED = new URLSearchParams(location.search).get("remix");
    if (REMIX_ASKED) C.library().then(function (items) {
      if (remix || remixTouched) return;
      var pick = function (slug) { return (items || []).filter(function (x) { return x.slug === slug; })[0]; };
      var t = REMIX_ASKED && pick(REMIX_ASKED);
      if (t) { remix = t; paintRemix(); }
      if (REMIX_ASKED) prompt.focus();
    });

    function canSend() {
      send.disabled = !prompt.value.trim() && !(attach && attach.count()) && !remix;
    }
    function autosize() {
      prompt.style.height = "auto";
      prompt.style.height = Math.min(prompt.scrollHeight, 200) + "px";
      canSend();
    }
    prompt.addEventListener("input", autosize);
    prompt.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (!send.disabled) form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit"));
      }
    });
    paintRemix();

    // The studio runs the draft so the visitor watches it land in the editor;
    // the prompt and images travel in sessionStorage to keep them out of the URL.
    // A remix with nothing to change just opens in the Studio.
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = prompt.value.trim();
      if (attach.busy()) { C.toast("Images are still loading."); return; }
      var images = attach.items();
      if (!text && !images.length) {
        if (!remix) return;
        // HTML/CSS: open the card as it is. React: the agent converts it.
        if (buildMode() !== "react") { location.href = "studio.html?lib=" + encodeURIComponent(remix.lib || remix.slug); return; }
      }
      send.setAttribute("aria-busy", "true");
      C.withAccount(function () {
        var m = buildMode();
        try {
          sessionStorage.setItem("tdev:studio:ai", JSON.stringify({
            prompt: text, mode: m, images: images, lib: remix ? remix.lib || remix.slug : null, t: Date.now(),
          }));
        } catch (err) {
          send.removeAttribute("aria-busy");
          C.toast("Those images are too large to send together. Remove one and try again.", "err");
          return;
        }
        location.href = "studio.html?ai=1&mode=" + m;
      });
      // Closing the sign-in without finishing leaves the composer usable.
      setTimeout(function () { send.removeAttribute("aria-busy"); }, 1200);
    });

    function paintQuota() {
      C.auth().then(function (s) {
        var rule = document.getElementById("cm-quota-rule");
        if (!s || !s.authenticated) { quotaEl.hidden = true; rule.hidden = true; return; }
        C.api.me().then(function (r) {
          if (!r || !r.quota) return;
          aiPaid = r.quota.tier === "paid";
          chatgpt = { available: !!(r.chatgpt && r.chatgpt.available), connected: !!(r.chatgpt && r.chatgpt.connected) };
          paintAgents();
          quotaEl.textContent = C.quotaText(r.quota);
          quotaEl.hidden = false;
          rule.hidden = false;
        });
      });
    }
    document.addEventListener("pro:me", paintQuota);
    paintQuota();
  })();

  // ── "Your projects" in the Community hero: signed-in visitors only ─────────
  // Shown at once from pro-client's cached sign-in, then confirmed by /me.
  if (document.getElementById("cm-hero-projects")) (function () {
    var btn = document.getElementById("cm-hero-projects");
    try { btn.hidden = !JSON.parse(localStorage.getItem("tdev:auth") || "{}").a; } catch (e) {}
    function paint() { C.auth().then(function (s) { btn.hidden = !(s && s.authenticated); }); }
    document.addEventListener("pro:me", paint);
    paint();
  })();

  // ── Your recent projects (Builder, signed in) ───────────────────────────────
  if (document.getElementById("cm-recent")) (function () {
    var box = document.getElementById("cm-recent");
    var grid = document.getElementById("cm-recent-grid");
    function load() {
      C.auth().then(function (s) {
        if (!s || !s.authenticated) { box.hidden = true; return; }
        C.api.me().then(function (r) {
          if (!r || !r.profile) return;
          C.api.profile(r.profile.handle).then(function (p) {
            var items = ((p && p.items) || []).slice().sort(function (a, b) { return (b.updated_at || 0) - (a.updated_at || 0); }).slice(0, 4);
            box.hidden = !items.length;
            grid.innerHTML = "";
            items.forEach(function (c, i) {
              var el = C.card(c, { hideAuthor: true });
              el.style.animationDelay = i * 40 + "ms";
              grid.appendChild(el);
            });
          });
        });
      });
    }
    document.addEventListener("pro:me", load);
    load();
  })();

  if (document.getElementById("home-community-grid")) (function () {
    // ── Homepage: one row of the most popular components ──────────────────────
    // As many as fit the row at this width (the grid's column count); the
    // rest stay hidden and come back when the row widens.
    var grid = document.getElementById("home-community-grid");
    function fit() {
      // Phones swipe through five (index.html); wider screens show one row.
      var phone = window.matchMedia && matchMedia("(max-width: 720px)").matches;
      var cols = phone ? 5 : getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
      Array.prototype.forEach.call(grid.children, function (el, i) { el.hidden = i >= cols; });
    }
    C.api.feed("popular", 0).then(function (r) {
      if (r.error || !r.items || !r.items.length) { grid.closest("section").hidden = true; return; }
      r.items.slice(0, 6).forEach(function (c, i) {
        var el = C.card(c);
        el.style.animationDelay = i * 40 + "ms";
        grid.appendChild(el);
      });
      fit();
    });
    window.addEventListener("resize", fit);
  })();

  if (document.getElementById("cm-grid")) (function () {
    // ── Feed ────────────────────────────────────────────────────────────────────
    var grid = document.getElementById("cm-grid");
    var more = document.getElementById("cm-more");
    var SORTS = { popular: "Most liked", viewed: "Most viewed", remixed: "Most remixed", recent: "Newest" };
    var SINCE = { week: "Past week", month: "Past month" };
    var TYPES = { cards: 1, forms: 1, charts: 1, media: 1, navigation: 1, controls: 1, notifications: 1 };
    // Filters live in the address (?q=&mode=&sort=&since=), so a search can be shared.
    var params = new URLSearchParams(location.search);
    var sort = SORTS[params.get("sort")] ? params.get("sort") : "popular";
    var filters = {
      q: (params.get("q") || "").slice(0, 60),
      type: TYPES[params.get("type")] ? params.get("type") : "",
      since: SINCE[params.get("since")] ? params.get("since") : "",
    };
    var next = 0;
    var loading = false;
    var seq = 0;

    function ghosts(n) {
      var html = "";
      for (var i = 0; i < n; i++) {
        html += '<div class="card cm-ghost" aria-hidden="true"><div class="card-stage"></div>' +
          '<div class="card-meta"><span class="cm-ghost-line" style="width:60%"></span><span class="cm-ghost-line" style="width:36%"></span></div></div>';
      }
      return html;
    }

    function load(reset) {
      if (loading && !reset) return;
      var my = ++seq;
      loading = true;
      if (reset) { next = 0; grid.innerHTML = ghosts(6); more.hidden = true; }
      more.disabled = true;
      C.api.feed(sort, next, filters).then(function (r) {
        if (my !== seq) return;
        loading = false;
        more.disabled = false;
        grid.querySelectorAll(".cm-ghost").forEach(function (g) { g.remove(); });
        if (r.error) {
          if (!grid.children.length) grid.innerHTML = '<div class="cm-empty"><strong>The feed did not load.</strong>' + C.esc(C.errorText(r.error)) + "</div>";
          return;
        }
        if (!r.items.length && !grid.children.length) {
          grid.innerHTML = filtered()
            ? '<div class="cm-empty"><strong>No components match.</strong>Try other words or <button type="button" class="cm-link" data-clear-filters>clear the filters</button>.</div>'
            : '<div class="cm-empty"><strong>Nothing here yet.</strong>Be the first: <a class="cm-link" href="builder.html">build a component</a> and publish it.</div>';
        }
        if (r.counts) paintCounts(r.counts);
        r.items.forEach(function (c, i) {
          var el = C.card(c);
          el.style.animationDelay = Math.min(i, 8) * 40 + "ms";
          grid.appendChild(el);
        });
        next = r.next_offset;
        more.hidden = next == null;
      });
    }

    // ── Search, framework, sort and time ──────────────────────────────────────
    var qInput = document.getElementById("cm-q");
    var qClear = document.getElementById("cm-q-clear");
    var sortBtn = document.getElementById("cm-sort-btn");
    var sortMenu = document.getElementById("cm-sort-menu");
    var sortLabel = document.getElementById("cm-sort-label");
    var chips = Array.prototype.slice.call(document.querySelectorAll("#cm-types .cm-chip"));
    function filtered() { return !!(filters.q || filters.type || filters.since); }
    // Count badges: the first page of every search carries how many
    // components each chip would show under the same search and time.
    function paintCounts(counts) {
      chips.forEach(function (c) {
        var n = counts[c.getAttribute("data-type") || "all"];
        var b = c.querySelector(".filter-count");
        if (typeof n !== "number") { if (b) b.remove(); return; }
        if (!b) { b = document.createElement("span"); b.className = "filter-count"; c.appendChild(b); }
        b.textContent = n;
      });
      edges();
    }
    function paintTools() {
      qInput.value = filters.q;
      qClear.hidden = !filters.q;
      chips.forEach(function (c) { c.setAttribute("aria-selected", String(c.getAttribute("data-type") === filters.type)); });
      sortMenu.querySelectorAll("[data-sort]").forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-sort") === sort)); });
      sortMenu.querySelectorAll("[data-since]").forEach(function (o) { o.setAttribute("aria-checked", String(o.getAttribute("data-since") === filters.since)); });
      sortLabel.textContent = SORTS[sort];
    }
    function remember() {
      var q = new URLSearchParams(location.search);
      [["q", filters.q], ["type", filters.type], ["mode", ""], ["since", filters.since], ["sort", sort === "popular" ? "" : sort]].forEach(function (kv) {
        if (kv[1]) q.set(kv[0], kv[1]); else q.delete(kv[0]);
      });
      var s = q.toString();
      history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + location.hash);
    }
    function refresh() { paintTools(); remember(); load(true); }
    var typing = null;
    qInput.addEventListener("input", function () {
      qClear.hidden = !qInput.value;
      clearTimeout(typing);
      typing = setTimeout(function () {
        var q = qInput.value.replace(/\s+/g, " ").trim();
        if (q === filters.q) return;
        filters.q = q;
        refresh();
      }, 250);
    });
    qInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && qInput.value) { e.stopPropagation(); qInput.value = ""; qInput.dispatchEvent(new Event("input")); }
    });
    qClear.addEventListener("click", function () { qInput.value = ""; qInput.focus(); clearTimeout(typing); filters.q = ""; refresh(); });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        var t = c.getAttribute("data-type");
        if (t === filters.type) return;
        filters.type = t;
        refresh();
      });
    });
    var setMenu = C.dropdown(sortBtn, sortMenu);
    sortMenu.addEventListener("click", function (e) {
      var o = e.target.closest(".tl-menu-item");
      if (!o) return;
      if (o.hasAttribute("data-sort")) sort = o.getAttribute("data-sort");
      else filters.since = o.getAttribute("data-since");
      setMenu(false);
      refresh();
    });
    grid.addEventListener("click", function (e) {
      if (!e.target.closest("[data-clear-filters]")) return;
      filters = { q: "", type: "", since: "" };
      refresh();
    });
    // The chips scroll sideways when the row is short: fade the side with more.
    var chipRow = document.getElementById("cm-types");
    function edges() {
      var max = chipRow.scrollWidth - chipRow.clientWidth;
      var x = chipRow.scrollLeft;
      chipRow.setAttribute("data-more", max <= 1 ? "" : x <= 1 ? "end" : x >= max - 1 ? "start" : "both");
    }
    chipRow.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", edges);
    edges();
    paintTools();
    more.addEventListener("click", function () { load(false); });
    load(true);
  })();
})();
