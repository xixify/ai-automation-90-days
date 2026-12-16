(() => {
  "use strict";
  const KEY = "ai90";
  const $ = (s, r = document) => r.querySelector(s);
  const main = $("#main");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TOTAL = DAYS.length;
  const OUTREACH_FROM = 61;
  const COUNTERS = [["p", "People researched", 15], ["e", "Emails sent", 10], ["l", "LinkedIn requests", 10], ["f", "Follow-ups", 5], ["a", "Job applications", 3]];

  /* ---------- saved progress (this browser only) ---------- */
  const blank = () => ({ done: {}, watched: {}, tasks: {}, quiz: {}, notes: {}, counts: {} });
  const isObj = o => o && typeof o === "object" && !Array.isArray(o);
  function clean(raw) {
    const s = blank();
    if (isObj(raw)) for (const k in s) if (isObj(raw[k])) s[k] = raw[k];
    return s;
  }
  let S = blank(), canSave = true;
  try { S = clean(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* start fresh */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (canSave) toast("This browser is not saving your progress. Private mode may be on."); canSave = false; }
    bar();
  }

  /* ---------- helpers ---------- */
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln" style="stroke-width:3.5" d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  const doneCount = () => DAYS.filter((_, i) => S.done[i + 1]).length;
  const current = () => { for (let d = 1; d <= TOTAL; d++) if (!S.done[d]) return d; return TOTAL; };
  const stepOf = d => STEPS.find(s => d >= s.from && d <= s.to);
  const mins = sec => sec < 60 ? "1 min" : Math.round(sec / 60) + " min";
  const thumb = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  const state = d => S.done[d] ? "d" : d === current() ? "n" : "";
  const today = () => { const t = new Date(); return [t.getFullYear(), t.getMonth() + 1, t.getDate()].map(n => String(n).padStart(2, "0")).join("-"); };
  const contacts = () => Object.values(S.counts).reduce((n, c) => n + (+c.e || 0) + (+c.l || 0), 0);

  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select();
      document.execCommand("copy"); a.remove();
    }
    toast("Copied");
  }
  function bar() { $("#barProgress").innerHTML = `<i style="width:${doneCount() / TOTAL * 100}%"></i>`; }
  const copyBox = text => `<div class="copybox"><pre>${esc(text)}</pre><button type="button" data-act="copy">Copy</button></div>`;

  /* ---------- lesson page ---------- */
  let day = 1, vid = "";
  const parts = d => {
    const D = DAYS[d - 1];
    return [D.v.some(v => S.watched[v + "@" + d]), D.d.every((_, i) => S.tasks[d + "-" + i]), S.quiz[d] === D.q[2]];
  };

  function player(id) {
    const [t, ch, sec] = VIDEOS[id];
    return `<div class="player" id="player">
        <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">
        <button class="play" type="button" data-act="play" aria-label="Play video: ${esc(t)}"><span>${ICON.play}Play, ${mins(sec)}</span></button>
      </div>
      <div class="vmeta"><h3>${esc(t)}</h3><p>By ${esc(ch)} on YouTube</p></div>
      <div class="row">
        <button class="btn" type="button" data-act="watched" aria-pressed="${!!S.watched[id + "@" + day]}">${S.watched[id + "@" + day] ? "Watched" : "I watched it"}</button>
        <a class="link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Not playing? Open on YouTube</a>
      </div>`;
  }
  function others() {
    const o = DAYS[day - 1].v.filter(v => v !== vid);
    return o.length ? `<div class="more"><p>Also useful today</p>${o.map(v => `<button class="vpick" type="button" data-act="pick" data-v="${v}">
      <img src="${thumb(v)}" alt="" loading="lazy"><span><b>${esc(VIDEOS[v][0])}</b><small>${mins(VIDEOS[v][2])}, ${esc(VIDEOS[v][1])}</small></span></button>`).join("")}</div>` : "";
  }
  function quiz() {
    const [q, opts, right, why] = DAYS[day - 1].q, a = S.quiz[day];
    const answered = a !== undefined;
    return `<p>${esc(q)}</p><div class="opts">${opts.map((o, i) =>
      `<button type="button" class="opt ${answered && i === a ? (a === right ? "right" : "wrong") : ""}" data-act="answer" data-i="${i}">${esc(o)}</button>`).join("")}</div>
      ${answered ? `<p class="why" role="status">${a === right ? `<b>Yes.</b> ${esc(why)}` : "<b>Not this one.</b> Try another answer, there is no penalty."}</p>` : ""}`;
  }
  function counters() {
    const c = S.counts[today()] || {};
    return COUNTERS.map(([k, n, goal]) => `<div class="counter"><div>${n}<small>Aim for up to ${goal} today</small></div>
      <div class="step"><button type="button" data-act="count" data-k="${k}" data-n="-1" aria-label="One less: ${n}">&minus;</button><output>${+c[k] || 0}</output><button type="button" data-act="count" data-k="${k}" data-n="1" aria-label="One more: ${n}">+</button></div></div>`).join("") +
      `<p style="margin-top:.6rem">Contacts so far: <b>${contacts()}</b>. Your plan aims for about 100 by day 75.</p>`;
  }

  function lesson(d) {
    day = d;
    const D = DAYS[d - 1], st = stepOf(d), p = parts(d);
    vid = D.v[0];
    const fresh = !doneCount() && !Object.keys(S.watched).length && d === 1;
    const watchMin = Math.round(VIDEOS[vid][2] / 60) || 1;
    document.title = `Day ${d}: ${D.t}`;
    main.innerHTML = `
      ${fresh ? `<div class="welcome"><h2>Welcome. This is easier than it looks.</h2><p>One small lesson at a time: watch a video, do a little task, answer one question. The videos are free, and so are the practice tools to start with. Go at your own speed, and repeat any day you like.</p></div>` : ""}
      <p class="where">Day ${d} of ${TOTAL}, ${esc(st.n)}</p>
      <h1>${esc(D.t)}</h1>
      <p class="idea">${esc(D.i)}</p>
      ${S.done[d] ? `<p class="ok-note">You finished this day. You can repeat it any time.</p>` : ""}
      <ol class="flow">
        <li class="node" id="n0"><span class="plug"></span><h2>Watch</h2><div id="player-wrap">${player(vid)}</div><div id="others">${others()}</div></li>
        <li class="node" id="n1"><span class="plug"></span><h2>Do</h2>
          <ul class="tasks">${D.d.map((t, i) => `<li><label><input type="checkbox" data-task="${i}" ${S.tasks[d + "-" + i] ? "checked" : ""}><span>${esc(t)}</span></label></li>`).join("")}</ul>
          ${D.c ? copyBox(D.c) : ""}
          ${D.l ? `<a class="outlink" href="${esc(D.l[1])}" target="_blank" rel="noopener">${esc(D.l[0])}</a>` : ""}
        </li>
        <li class="node" id="n2"><span class="plug"></span><h2>Check</h2><div id="quiz">${quiz()}</div></li>
      </ol>
      ${CHECKPOINTS[d] ? `<p class="ok-note" style="margin:0 0 1.25rem"><b>Checkpoint:</b> ${esc(CHECKPOINTS[d])}</p>` : ""}
      <button class="btn main big" type="button" data-act="finish">${S.done[d] ? (d < TOTAL ? "Go to the next day" : "See my progress") : `Finish day ${d}`}</button>
      <div style="margin-top:2rem">
        ${d >= OUTREACH_FROM ? `<details class="extra" open><summary>Today's hellos</summary><div id="counters">${counters()}</div></details>` : ""}
        <details class="extra"><summary>I am stuck</summary><div>
          <p>That is normal. Try these, in order:</p>
          <ol style="padding-left:1.3rem;margin:.6rem 0 1rem"><li>Play the video at 0.75 speed with captions on.</li><li>Do only the first task, then take a break.</li><li>Copy this and paste it into any free AI chat, such as Gemini, ChatGPT or Claude.</li></ol>
          ${copyBox(`I am a beginner learning automation with n8n. Today's lesson is "${D.t}".\nExplain it to me like I am 12 years old, with one everyday example.\nThen give me the smallest possible first step.\nHere is where I am stuck: `)}
        </div></details>
        <details class="extra" ${S.notes[d] ? "open" : ""}><summary>My notes</summary><div><label for="note" class="where">Write anything you want to remember. It saves by itself.</label><textarea id="note"></textarea></div></details>
      </div>
      <div class="pager">${d > 1 ? `<a class="link" href="#/day/${d - 1}">Day ${d - 1}</a>` : "<span></span>"}${d < TOTAL ? `<a class="link" href="#/day/${d + 1}">Day ${d + 1}</a>` : ""}</div>`;
    $("#note").value = S.notes[d] || "";
    wire();
  }
  /* colour the wire: done nodes, then the next one */
  function wire() {
    const p = parts(day), next = p.indexOf(false);
    p.forEach((ok, i) => {
      const n = $("#n" + i);
      n.classList.toggle("is-done", ok); n.classList.toggle("is-next", i === next);
      $(".plug", n).innerHTML = ok ? ICON.tick : i + 1;
    });
  }

  /* ---------- other pages ---------- */
  function path() {
    document.title = "All days";
    const cur = current();
    main.innerHTML = `<h1>All 90 days</h1><p class="lead">13 small steps. Open any step and jump to any day. Nothing is locked.</p>` +
      STEPS.map(s => {
        const list = Array.from({ length: s.to - s.from + 1 }, (_, i) => s.from + i), n = list.filter(d => S.done[d]).length;
        return `<details class="stage" ${cur >= s.from && cur <= s.to ? "open" : ""}><summary><h2>${esc(s.n)}</h2><span>${n} of ${list.length}</span><p>${esc(s.goal)}</p><div class="dots">${list.map(d => `<i class="${state(d)}"></i>`).join("")}</div></summary>
          <ul class="days">${list.map(d => `<li class="${state(d)}"><a href="#/day/${d}"><span class="plug">${S.done[d] ? ICON.tick : d}</span><b>${esc(DAYS[d - 1].t)}</b><small>${mins(VIDEOS[DAYS[d - 1].v[0]][2])}</small></a></li>`).join("")}</ul></details>`;
      }).join("");
  }
  const wordList = q => {
    const l = WORDS.filter(w => (w[0] + " " + w[1]).toLowerCase().includes(q.toLowerCase()));
    return l.length ? l.map(w => `<div><dt>${esc(w[0])}</dt><dd>${esc(w[1])}</dd></div>`).join("") : `<div><dd>No match. Try a shorter word.</dd></div>`;
  };
  function toolbox() {
    document.title = "Toolbox";
    main.innerHTML = `<h1>Toolbox</h1><p class="lead">Ready-made messages, simple meanings and useful links.</p>
      <section><h2 style="margin-bottom:.4rem">Copy and use</h2>${TEMPLATES.map(t => `<details class="extra"><summary>${esc(t.t)}</summary><div>${copyBox(t.x)}</div></details>`).join("")}</section>
      <section class="block"><h2>What does that word mean?</h2><input type="search" id="wordSearch" placeholder="Type a word, like webhook" aria-label="Search words"><dl class="words" id="words">${wordList("")}</dl></section>
      <section class="block"><h2>Useful links</h2><p class="lead" style="margin-top:0">Free to open or join. Some have paid plans or take fees, so check before you pay for anything.</p><div class="linkset">${LINKS.map(g => `<div><h3>${esc(g.t)}</h3><ul>${g.a.map(a => `<li><a href="${a[1]}" target="_blank" rel="noopener">${esc(a[0])}</a></li>`).join("")}</ul></div>`).join("")}</div></section>`;
  }
  function progress() {
    document.title = "My progress";
    const n = doneCount(), cur = current();
    const vids = Object.keys(S.watched).length, tasks = Object.keys(S.tasks).length;
    const notes = Object.keys(S.notes).map(Number).filter(d => DAYS[d - 1]).sort((a, b) => a - b);
    main.innerHTML = `<h1>My progress</h1>
      <p class="sum">${n === 0 ? "Nothing finished yet. Your first day takes about 15 minutes of video." : n === TOTAL ? "All 90 days finished. Well done." : `You finished ${n} ${n === 1 ? "day" : "days"}. ${TOTAL - n} to go.`}</p>
      <p style="color:var(--soft);margin-top:.3rem">${vids} ${vids === 1 ? "video" : "videos"} watched, ${tasks} ${tasks === 1 ? "task" : "tasks"} done${contacts() ? `, ${contacts()} people contacted` : ""}.</p>
      <div class="row"><a class="btn main" href="#/day/${cur}">${n ? `Continue with day ${cur}` : "Start day 1"}</a></div>
      <div class="grid90">${DAYS.map((D, i) => `<a class="${state(i + 1)}" href="#/day/${i + 1}" aria-label="Day ${i + 1}: ${esc(D.t)}${S.done[i + 1] ? ", finished" : ""}">${i + 1}</a>`).join("")}</div>
      <section class="block"><h2>Checkpoints</h2><ul class="checks">${Object.entries(CHECKPOINTS).map(([d, t]) => `<li class="${S.done[d] ? "d" : ""}"><span>Day ${d}</span><div>${esc(t)}</div></li>`).join("")}</ul></section>
      <section class="block notes"><h2>My notes</h2>${notes.length ? notes.map(d => `<article><h3><a href="#/day/${d}">Day ${d}: ${esc(DAYS[d - 1].t)}</a></h3><p>${esc(S.notes[d])}</p></article>`).join("") : "<p>Notes you write on any day show up here.</p>"}</section>
      <section class="block"><h2>Keep it safe</h2><p>Your progress is saved only in this browser. Save a backup file to move it to another phone or computer.</p>
        <div class="row"><button class="btn" type="button" data-act="export">Save backup</button><button class="btn" type="button" data-act="import">Open backup</button><input type="file" id="file" accept=".json,application/json" hidden></div>
        <div class="row"><button class="link" type="button" data-act="reset">Start over</button></div></section>`;
  }

  /* ---------- actions ---------- */
  const ACT = {
    play() {
      const t = VIDEOS[vid][0];
      $("#player").innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${vid}?autoplay=1&rel=0&cc_load_policy=1&playsinline=1" title="${esc(t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    },
    watched(b) {
      const k = vid + "@" + day, on = !S.watched[k];
      if (on) S.watched[k] = 1; else delete S.watched[k];
      b.setAttribute("aria-pressed", on); b.textContent = on ? "Watched" : "I watched it";
      save(); wire();
    },
    pick(b) {
      vid = b.dataset.v; $("#player-wrap").innerHTML = player(vid); $("#others").innerHTML = others();
      ACT.play(); $("#n0").scrollIntoView({ behavior: "smooth", block: "start" });
    },
    answer(b) { S.quiz[day] = +b.dataset.i; save(); $("#quiz").innerHTML = quiz(); $(`#quiz [data-i="${b.dataset.i}"]`).focus(); wire(); },
    finish() {
      const was = S.done[day];
      S.done[day] = S.done[day] || today(); save();
      if (!was) toast(CHECKPOINTS[day] ? "Checkpoint reached. Great work." : `Day ${day} finished.`);
      location.hash = day < TOTAL ? "#/day/" + (day + 1) : "#/progress";
    },
    count(b) {
      const c = S.counts[today()] = S.counts[today()] || {}, k = b.dataset.k;
      c[k] = Math.max(0, (+c[k] || 0) + +b.dataset.n); save();
      const sel = `#counters [data-k="${k}"][data-n="${b.dataset.n}"]`;
      $("#counters").innerHTML = counters(); $(sel).focus();
    },
    copy(b) { copy($("pre", b.parentNode).textContent); },
    export() {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: "application/json" }));
      a.download = `my-90-days-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Backup saved");
    },
    import() { $("#file").click(); },
    reset(b) {
      if (b.dataset.sure) { S = blank(); save(); progress(); toast("Cleared. Day 1 is ready."); return; }
      b.dataset.sure = 1; b.className = "btn danger"; b.textContent = "Tap again to erase everything";
    }
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) ACT[b.dataset.act](b); });
  document.addEventListener("change", async e => {
    const t = e.target;
    if (t.dataset.task !== undefined) {
      const k = day + "-" + t.dataset.task; if (t.checked) S.tasks[k] = 1; else delete S.tasks[k];
      save(); wire();
    } else if (t.id === "file" && t.files[0]) {
      try {
        const raw = JSON.parse(await t.files[0].text());
        if (!isObj(raw) || !isObj(raw.done)) throw 0;
        S = clean(raw); save(); progress(); toast("Backup opened");
      } catch (err) { toast("That file is not a backup from this site."); }
    }
  });
  document.addEventListener("input", e => {
    if (e.target.id === "note") { const v = e.target.value; if (v.trim()) S.notes[day] = v; else delete S.notes[day]; save(); }
    if (e.target.id === "wordSearch") $("#words").innerHTML = wordList(e.target.value.trim());
  });

  /* ---------- routes ---------- */
  function route(first) {
    const [, page = "today", n] = location.hash.split("/");
    const tab = page === "day" ? "today" : page;
    if (page === "path") path();
    else if (page === "toolbox") toolbox();
    else if (page === "progress") progress();
    else lesson(page === "day" && DAYS[n - 1] ? +n : current());
    document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    scrollTo(0, 0);
    if (!first) main.focus({ preventScroll: true });
  }
  addEventListener("hashchange", () => route());
  bar(); route(true);
})();
