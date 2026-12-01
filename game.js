/* The Missing North Star — The Seeker's Codebook
   Plain JavaScript, no frameworks, no tracking. Progress is stored only in this browser (localStorage). */
(function () {
  "use strict";
  var D = window.NSTAR_DATA;
  var KEY = "nstar.progress.v1";
  var app = document.getElementById("app");
  var live = document.getElementById("live");

  /* ------------------------------------------------------------ SHA-256 (small, dependency free) */
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var bytes = new TextEncoder().encode(ascii);
    var K = sha256.K || (sha256.K = (function () {
      var k = [], p = 2, n = 0;
      function isP(x) { for (var i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }
      while (n < 64) { if (isP(p)) { k[n++] = (Math.pow(p, 1 / 3) * 4294967296) | 0; } p++; }
      return k;
    })());
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, bitLen = l * 8;
    var withPad = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    withPad.set(bytes); withPad[l] = 0x80;
    var dv = new DataView(withPad.buffer);
    dv.setUint32(withPad.length - 4, bitLen >>> 0); dv.setUint32(withPad.length - 8, Math.floor(bitLen / 4294967296));
    var w = new Array(64);
    for (var off = 0; off < withPad.length; off += 64) {
      for (var i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (i = 16; i < 64; i++) {
        var s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    var out = new Uint8Array(32), odv = new DataView(out.buffer);
    for (i = 0; i < 8; i++) odv.setUint32(i * 4, h[i]);
    return out;
  }
  function hex(b) { var s = ""; for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16); return s; }
  function H() { var a = [D.salt].concat([].slice.call(arguments)); return hex(sha256(a.join("|"))); }
  function dec(keyhex, b64) {
    try {
      var bin = atob(b64), data = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      var out = new Uint8Array(data.length), ks = new Uint8Array(0), n = 0;
      for (i = 0; i < data.length; i++) {
        if (i % 32 === 0) ks = sha256(keyhex + ":" + (n++));
        out[i] = data[i] ^ ks[i % 32];
      }
      return JSON.parse(new TextDecoder().decode(out));
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------ helpers */
  function norm(s) {
    s = String(s || "").normalize("NFKC");
    s = s.replace(/[‘’ʼ`´]/g, "'").replace(/[“”"]/g, "");
    s = s.toUpperCase().trim().replace(/\s+/g, " ");
    s = s.replace(/^[\s'.,!?]+|[\s'.,!?]+$/g, "");
    return s;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function markSvg(kind, color) {
    color = color || "currentColor";
    var s = "";
    if (kind === "circle") s = '<circle cx="50" cy="50" r="36" fill="none" stroke="' + color + '" stroke-width="7"/>';
    else if (kind === "triangle") s = '<polygon points="50,14 86.4,77 13.6,77" fill="none" stroke="' + color + '" stroke-width="7" stroke-linejoin="round"/>';
    else if (kind === "diamond") s = '<polygon points="50,10 78,50 50,90 22,50" fill="none" stroke="' + color + '" stroke-width="7" stroke-linejoin="round"/>';
    else if (kind === "star") s = '<polygon points="50,8 59.9,36.4 89.9,37 66,55.2 74.7,83.9 50,66.8 25.3,83.9 34,55.2 10.1,37 40.1,36.4" fill="' + color + '"/>';
    else if (kind === "square") s = '<rect x="17" y="17" width="66" height="66" fill="none" stroke="' + color + '" stroke-width="7" stroke-linejoin="round"/>';
    else if (kind === "hexagon") s = '<polygon points="90,50 70,84.6 30,84.6 10,50 30,15.4 70,15.4" fill="none" stroke="' + color + '" stroke-width="7" stroke-linejoin="round"/>';
    else if (kind === "heart") s = '<path d="M50,84 C20,62 12,46 12,34 C12,22 22,14 33,14 C42,14 48,20 50,26 C52,20 58,14 67,14 C78,14 88,22 88,34 C88,46 80,62 50,84Z" fill="' + color + '"/>';
    else if (kind === "moon") s = '<path d="M62,12 A38,38 0 1 0 88,72 A30,30 0 1 1 62,12Z" fill="' + color + '"/>';
    else if (kind === "snowflake") {
      var g = "";
      for (var i = 0; i < 6; i++) {
        var a = (i * 60 - 90) * Math.PI / 180, x2 = 50 + 40 * Math.cos(a), y2 = 50 + 40 * Math.sin(a);
        g += '<line x1="50" y1="50" x2="' + x2 + '" y2="' + y2 + '"/>';
        var bx = 50 + 22 * Math.cos(a), by = 50 + 22 * Math.sin(a);
        [-40, 40].forEach(function (da) { var b = a + (da) * Math.PI / 180; g += '<line x1="' + bx + '" y1="' + by + '" x2="' + (bx + 13 * Math.cos(b)) + '" y2="' + (by + 13 * Math.sin(b)) + '"/>'; });
      }
      s = '<g stroke="' + color + '" stroke-width="7" stroke-linecap="round">' + g + "</g>";
    }
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + s + "</svg>";
  }
  function markHtml(env, big) {
    var inner = env.kind === "text" ? '<span class="mk-t">' + esc(env.mark) + "</span>" : markSvg(env.kind);
    var name = env.kind === "text" && env.mark !== "§" ? "" : '<span class="mk-n">' + esc(env.name) + "</span>";
    return '<div class="mark' + (big ? " big" : "") + '" role="img" aria-label="' + esc("Envelope marked " + env.mark + " (" + env.name + ")") + '"><div class="seal">' + inner + "</div>" + name + "</div>";
  }
  function inlineMark(env) {
    return env.kind === "text" ? "<b>" + esc(env.mark) + "</b>" : '<span class="imk">' + markSvg(env.kind) + "</span> <span class=\"sr\">(" + esc(env.name) + ")</span>";
  }
  function symText(t) {
    return esc(t).replace(/△/g, '<span class="imk">' + markSvg("triangle") + "</span>")
      .replace(/○/g, '<span class="imk">' + markSvg("circle") + "</span>").replace(/◇/g, '<span class="imk">' + markSvg("diamond") + "</span>");
  }
  function say(msg, kind) {
    var fb = document.getElementById("fb");
    if (fb) { fb.className = "fb " + (kind || ""); fb.innerHTML = esc(msg); }
    live.textContent = ""; setTimeout(function () { live.textContent = msg; }, 30);
  }

  /* ------------------------------------------------------------ state */
  var S;
  function fresh() { return { schemaVersion: 1, phase: "start", chapter: -1, reveal: null, fails: 0, lastErr: -1 }; }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.schemaVersion === 1) return s; } catch (e) {}
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  S = load();

  /* ------------------------------------------------------------ screens */
  function frame(inner, opts) {
    opts = opts || {};
    app.innerHTML =
      '<header class="top"><div class="star" aria-hidden="true">' + markSvg("star") + '</div><p class="kick">The Missing North Star</p>' +
      '<h1 class="title">The Seeker’s Codebook</h1><p class="motto">Every secret has a key.</p></header>' +
      '<main class="card" id="main" tabindex="-1">' + inner + "</main>" +
      '<footer class="foot">' +
      (opts.noReentry ? "" : '<button type="button" class="link" id="reentry">Continuing on another phone?</button>') +
      (S.phase === "start" ? "" : '<button type="button" class="link" id="restart">Start again</button>') +
      '<p class="fine">No sign-up, no tracking. Your progress is saved only on this device.</p></footer>';
    var r = document.getElementById("restart"); if (r) r.onclick = confirmRestart;
    var re = document.getElementById("reentry"); if (re) re.onclick = showReentry;
    var m = document.getElementById("main"); if (m && opts.focus !== false) m.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function render() {
    if (S.phase === "start") return renderStart();
    if (S.phase === "reveal") return renderReveal();
    if (S.phase === "decoy") return renderDecoy();
    if (S.phase === "finished") return renderFinal();
    return renderActive();
  }

  function renderStart() {
    frame('<div class="intro">' + D.start.slice(0, 2).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" +
      '<button class="btn" id="begin" type="button">Begin your journey</button>', { focus: false });
    document.getElementById("begin").onclick = function () {
      S.phase = "reveal"; S.chapter = -1; S.reveal = { success: "Your journey begins here.", next: D.startEnv }; save(); render();
    };
  }

  function renderReveal() {
    var r = S.reveal || {};
    var nextIdx = S.chapter + 1;
    frame((r.success ? '<p class="story">' + esc(r.success) + "</p>" : "") +
      '<div class="reveal"><p class="well">' + esc(S.chapter < 0 ? "Off you go, traveller!" : D.std.success) + "</p><p>" + esc(D.std.find) + "</p>" +
      markHtml(r.next, true) + "</div>" +
      '<button class="btn" id="cont" type="button">I’ve found the envelope — continue</button>');
    document.getElementById("cont").onclick = function () {
      S.chapter = nextIdx; S.phase = "active"; S.reveal = null; S.fails = 0; S.lastErr = -1; save(); render();
    };
  }

  function renderDecoy() {
    var r = S.reveal || {};
    frame((r.success ? '<p class="story">' + esc(r.success) + "</p>" : "") +
      '<div class="reveal"><p class="well">' + esc(D.std.success) + "</p><p>" + esc(D.std.find) + "</p>" + markHtml(r.next, true) + "</div>" +
      '<button class="btn" id="cont" type="button">I’ve found the envelope — continue</button>');
    document.getElementById("cont").onclick = function () { S.phase = "active"; S.reveal = null; save(); render(); };
  }

  function renderFinal() {
    var f = (S.reveal && S.reveal.final) || { verse: [], prose: [] };
    frame('<div class="final"><div class="bigstar" aria-hidden="true">' + markSvg("star") + "</div>" +
      '<h2>Santa’s Final Words</h2><div class="verse">' + f.verse.map(esc).join("<br>") + "</div>" +
      f.prose.map(function (p) { return '<p class="prose">' + esc(p) + "</p>"; }).join("") + "</div>", { noReentry: true });
  }

  /* ------------------------------------------------------------ active chapter */
  function renderActive() {
    var c = D.chapters[S.chapter];
    if (!c) { S = fresh(); save(); return render(); }
    var roman = ["I", "II", "III", "IV"][c.act - 1];
    var html = '<p class="act">Act ' + roman + " · " + esc(c.actName) + " — Chapter " + c.num + "</p>" +
      '<h2 class="ch">' + esc(c.title) + "</h2>" +
      '<p class="from">From the envelope marked ' + inlineMark(c.env) + "</p>" +
      '<p class="task">' + symText(c.task) + "</p>" +
      '<form id="f" novalidate autocomplete="off">' + inputHtml(c) +
      '<div id="fb" class="fb" aria-hidden="true"></div>' +
      '<button class="btn" type="submit">Reveal the next clue</button></form>' +
      '<div class="hintbox" id="hintbox"></div>';
    frame(html);
    wireInputs(c);
    document.getElementById("f").onsubmit = function (e) { e.preventDefault(); submit(c); };
    renderHintButton(c);
  }

  function inputHtml(c) {
    var t = c.input.type, h = "";
    if (t === "text" || t === "number") {
      h = '<label class="lab" for="a">' + esc(c.input.label || "Your answer") + "</label>" +
        '<input class="in" id="a" name="a" type="text" ' + (t === "number" ? 'inputmode="numeric" ' : "") +
        'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40">';
    } else if (t === "choice") {
      h = '<fieldset class="choices"><legend class="lab">' + esc(c.input.label) + "</legend>" +
        c.input.options.map(function (o, i) {
          var sym = { circle: "Circle", heart: "Heart", moon: "Moon" }[o[0]];
          var inner = sym ? markSvg(o[0]) : esc(o[1]);
          return '<label class="opt"><input type="radio" name="ch" value="' + esc(o[0]) + '"><span>' + inner + "</span>" +
            (sym ? '<span class="sr">' + sym + "</span>" : "") + "</label>";
        }).join("") + "</fieldset>";
    } else if (t === "multi") {
      h = '<fieldset class="multi"><legend class="lab">Numbers in the marked squares</legend>' + c.input.fields.map(function (f) {
        return '<label class="cell"><span class="imk big">' + f[2] + '</span><span class="sr">' + ({ "△": "Triangle", "○": "Circle", "◇": "Diamond" }[f[1]]) + "</span>" +
          '<input class="in d1" type="text" inputmode="numeric" maxlength="1" data-k="' + f[0] + '"></label>';
      }).join("") + "</fieldset>";
    } else if (t === "posters") {
      h = c.input.fields.map(function (f, i) {
        return '<div class="poster"><div class="psvg">' + c.posterSvgs[i] + '</div><label class="lab" for="p' + i + '">' + esc(f[1]) + "</label>" +
          '<input class="in" id="p' + i + '" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40"><span class="pst" id="ps' + i + '"></span></div>';
      }).join("");
    } else if (t === "gifts") {
      var opt = function (list, lab) { return '<option value="">' + lab + "</option>" + list.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + "</option>"; }).join(""); };
      h = '<div class="gifts">' + c.input.kids.map(function (k) {
        return '<div class="kid"><span class="kn">' + esc(k) + '</span><label class="sr" for="g-' + k + '">Present for ' + k + "</label>" +
          '<select id="g-' + k + '" data-kid="' + k + '" data-t="p">' + opt(c.input.presents, "Present…") + "</select>" +
          '<label class="sr" for="c-' + k + '">Colour for ' + k + "</label>" +
          '<select id="c-' + k + '" data-kid="' + k + '" data-t="c">' + opt(c.input.colours, "Colour…") + "</select></div>";
      }).join("") + "</div>";
    } else if (t === "code") {
      h = '<fieldset class="code"><legend class="lab">' + esc(c.input.label) + "</legend>" +
        [0, 1, 2, 3].map(function (i) { return '<input class="in d1" type="text" inputmode="numeric" maxlength="1" aria-label="Digit ' + (i + 1) + '" data-i="' + i + '">'; }).join("") + "</fieldset>";
    }
    return h;
  }

  function wireInputs(c) {
    var digits = app.querySelectorAll("input.d1");
    [].forEach.call(digits, function (el, i) {
      el.addEventListener("input", function () {
        el.value = el.value.replace(/[^0-9]/g, "").slice(-1);
        if (el.value && digits[i + 1]) digits[i + 1].focus();
      });
      el.addEventListener("keydown", function (e) { if (e.key === "Backspace" && !el.value && digits[i - 1]) digits[i - 1].focus(); });
    });
  }

  function errorMsg(c) {
    var n = c.errors.length, i = 0;
    if (c.rotate && n > 1) { do { i = Math.floor(Math.random() * n); } while (i === S.lastErr); }
    else i = 0;
    S.lastErr = i; return c.errors[i];
  }

  function fail(c, msg) {
    S.fails++; save();
    say(msg || errorMsg(c), "bad");
    renderHintButton(c);
  }

  function tryAnswer(c, value, sub) {
    var n = norm(value);
    var token = null, enc = (sub ? c.posters[sub - 1] : c.check)[H("l", c.id + (sub ? "#p" + sub : ""), n).slice(0, 24)];
    if (enc) token = dec(H("k", c.id + (sub ? "#p" + sub : ""), n), enc);
    return token;
  }

  function succeed(c, token) {
    if (typeof token === "string" && token.indexOf("__DECOY__#") === 0) {
      var d = dec(H("p", c.id, token), c.decoyRewards[+token.split("#")[1]]);
      if (!d) return fail(c);
      S.phase = "decoy"; S.reveal = d; save(); return render();
    }
    var r = dec(H("p", c.id, token), c.reward);
    if (!r) return fail(c);
    S.reveal = r;
    S.phase = r.final ? "finished" : "reveal";
    save(); render();
  }

  function submit(c) {
    var t = c.input.type;
    if (t === "text" || t === "number") {
      var v = document.getElementById("a").value;
      if (!norm(v)) return say("Please type an answer first.", "info");
      var tok = tryAnswer(c, v);
      if (tok) return succeed(c, tok);
      var sp = c.special && c.special[H("s", c.id, norm(v)).slice(0, 24)];
      return fail(c, sp);
    }
    if (t === "choice") {
      var sel = app.querySelector('input[name="ch"]:checked');
      if (!sel) return say("Please choose one of the signs first.", "info");
      tok = tryAnswer(c, sel.value);
      return tok ? succeed(c, tok) : fail(c);
    }
    if (t === "multi") {
      var vals = [].map.call(app.querySelectorAll("input.d1"), function (e) { return e.value; });
      if (vals.some(function (x) { return !/^[1-9]$/.test(x); })) return say("Please enter one digit from 1 to 9 in each square.", "info");
      tok = tryAnswer(c, vals.join("|"));
      return tok ? succeed(c, tok) : fail(c);
    }
    if (t === "code") {
      vals = [].map.call(app.querySelectorAll("input.d1"), function (e) { return e.value; });
      if (vals.some(function (x) { return !/^[0-9]$/.test(x); })) return say("The code has exactly four digits.", "info");
      if (new Set(vals).size < 4) return say("Santa’s code uses four different digits.", "info");
      tok = tryAnswer(c, vals.join(""));
      return tok ? succeed(c, tok) : fail(c);
    }
    if (t === "posters") {
      var toks = [], filled = true;
      c.input.fields.forEach(function (f, i) {
        var el = document.getElementById("p" + i), st = document.getElementById("ps" + i);
        if (!norm(el.value)) { filled = false; st.textContent = ""; st.className = "pst"; return; }
        var tk = tryAnswer(c, el.value, i + 1);
        toks.push(tk);
        if (tk) { st.textContent = "✓"; st.className = "pst ok"; el.readOnly = true; el.classList.add("ok"); }
        else { st.textContent = "✗"; st.className = "pst no"; el.classList.remove("ok"); }
      });
      if (!filled) return say("Please write something for every poster.", "info");
      if (toks.every(Boolean)) return succeed(c, toks.join("|"));
      return fail(c);
    }
    if (t === "gifts") {
      var parts = [], used = { p: {}, c: {} }, missing = false, dup = false;
      c.input.kids.forEach(function (k) {
        var p = document.getElementById("g-" + k).value, col = document.getElementById("c-" + k).value;
        if (!p || !col) missing = true;
        if (used.p[p] || used.c[col]) dup = true;
        used.p[p] = 1; used.c[col] = 1;
        parts.push(k.toLowerCase() + ":" + p + ":" + col);
      });
      if (missing) return say("Please choose a present and a colour for every child.", "info");
      if (dup) return say("Each present and each colour can only be used once.", "info");
      tok = tryAnswer(c, parts.join("|"));
      return tok ? succeed(c, tok) : fail(c);
    }
  }

  function renderHintButton(c) {
    var box = document.getElementById("hintbox");
    if (!box || !c.hints || !c.hints.length) return;
    if (S.fails < 2) { box.innerHTML = ""; return; }
    var shown = S.hintsShown && S.hintsShown[c.id] || 0;
    var h = "";
    for (var i = 0; i < shown; i++) h += '<p class="hint">' + symText(c.hints[i]) + "</p>";
    if (shown < c.hints.length) h += '<button type="button" class="link" id="hintbtn">' + (shown ? "Another little hint?" : "Need a little hint?") + "</button>";
    box.innerHTML = h;
    var b = document.getElementById("hintbtn");
    if (b) b.onclick = function () { S.hintsShown = S.hintsShown || {}; S.hintsShown[c.id] = shown + 1; save(); renderHintButton(c); };
  }

  /* ------------------------------------------------------------ dialogs */
  function modal(html, onOk, okLabel) {
    var m = document.createElement("div");
    m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    m.innerHTML = '<div class="mbox">' + html + '<div class="mrow"><button type="button" class="btn ghost" id="mx">Cancel</button>' +
      (onOk ? '<button type="button" class="btn" id="mok">' + esc(okLabel || "OK") + "</button>" : "") + "</div></div>";
    document.body.appendChild(m);
    var close = function () { m.remove(); };
    m.querySelector("#mx").onclick = close;
    m.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    if (onOk) m.querySelector("#mok").onclick = function () { close(); onOk(m); };
    (m.querySelector("#mok") || m.querySelector("#mx")).focus();
    return m;
  }

  function confirmRestart() {
    modal("<h3>Start again?</h3><p>This deletes your progress on this device only. The envelopes on the door are not affected.</p>",
      function () { S = fresh(); save(); render(); }, "Yes, start again");
  }

  function showReentry() {
    var order = D.reentryOrder;
    var html = "<h3>Continue on this phone</h3><p>Tap the sign of the <b>last envelope you opened</b> (the one with the riddle you are working on).</p>" +
      '<div class="regrid">' + order.map(function (k) {
        var e = D.marks[k]; e.key = k;
        return '<button type="button" class="reb" data-k="' + k + '" aria-label="' + esc(e.name) + '">' + (e.kind === "text" ? esc(e.mark) : markSvg(e.kind)) + "</button>";
      }).join("") + "</div>";
    html += '<p class="fb info" id="refb" aria-live="polite"></p>';
    var m = modal(html, null);
    [].forEach.call(m.querySelectorAll(".reb"), function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-k");
        for (var i = 0; i < D.chapters.length; i++) if (D.chapters[i].env.key === k) {
          S = fresh(); S.phase = "active"; S.chapter = i; save(); m.remove(); render(); return;
        }
        m.querySelector("#refb").textContent = "This envelope doesn’t hold the riddle you’re working on. Choose the envelope you opened last.";
      };
    });
  }

  render();
  window.__nstar = { norm: norm, H: H, state: function () { return S; } };
})();
