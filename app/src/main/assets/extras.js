/* TV Home extras: settings from the phone page, family celebrations, countdowns, discreet sphere
 * birthdays (from a Porchside export), weather and Detroit scores, the fireplace, and good-night mode. */
(function () {
  "use strict";
  var KEY = "tvhome.extras";
  var X = read() || {};
  var api = null, bar = null, weather = null, games = [], cel = null, scene = null, fetchCb = {}, nextId = 1;
  var TEAMS = {
    nfl: { name: "Lions", path: "football/nfl" }, nhl: { name: "Red Wings", path: "hockey/nhl" },
    nba: { name: "Pistons", path: "basketball/nba" }, mlb: { name: "Tigers", path: "baseball/mlb" }
  };

  function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(X)); } catch (e) {} syncPhone(); }
  function defaults() {
    X.family = X.family || []; X.countdowns = X.countdowns || []; X.sphere = X.sphere || [];
    if (typeof X.sphereOn !== "boolean") X.sphereOn = true;
    X.sphereFormat = X.sphereFormat || "initial";
    X.city = X.city || "Detroit, MI"; X.units = X.units || "f";
    if (!X.place) X.place = { name: "Detroit", lat: 42.3314, lon: -83.0458 };
    X.teams = X.teams || ["nfl", "nhl", "nba", "mlb"];
    X.bedtime = X.bedtime || "22:30"; X.nightSound = X.nightSound || "rain"; X.nightFor = X.nightFor || 45;
    if (typeof X.nightOn !== "boolean") X.nightOn = true;
    X.celebrated = X.celebrated || {};
  }
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function mmdd(s) { var m = String(s || "").match(/^(?:\d{4}|-)-(\d{2})-(\d{2})$/); return m ? { m: +m[1], d: +m[2] } : null; }
  function yearOf(s) { var m = String(s || "").match(/^(\d{4})-/); return m ? +m[1] : null; }
  function daysUntil(s) {   // days until the next time this month/day comes round (0 = today)
    var md = mmdd(s); if (!md) return null;
    var now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var next = new Date(now.getFullYear(), md.m - 1, md.d);
    if (next < t0) next = new Date(now.getFullYear() + 1, md.m - 1, md.d);
    return Math.round((next - t0) / 864e5);
  }
  function daysTo(dateStr) { var m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null; var now = new Date(); return Math.round((new Date(+m[1], +m[2] - 1, +m[3]) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function sphereName(p) { return X.sphereFormat === "initials" ? (p.f.charAt(0) + "." + (p.l ? p.l + "." : "")) : p.f + (p.l ? " " + p.l + "." : ""); }

  // ---------------- Phone page ----------------
  function syncPhone() {
    if (!api || !api.TV.setPhoneState) return;
    api.TV.setPhoneState(JSON.stringify({
      family: X.family, countdowns: X.countdowns, sphereOn: X.sphereOn, sphereFormat: X.sphereFormat, sphereCount: X.sphere.length,
      album: api.getAlbumUrl(), city: X.city, units: X.units, teams: X.teams,
      bedtime: X.bedtime, nightSound: X.nightSound, nightFor: X.nightFor, nightOn: X.nightOn
    }));
  }
  window.tvPhoneSave = function (json) {
    var d; try { d = JSON.parse(json); } catch (e) { return; }
    var cityChanged = d.city && d.city !== X.city;
    ["family", "countdowns", "sphereOn", "sphereFormat", "city", "units", "teams", "bedtime", "nightSound", "nightFor", "nightOn"].forEach(function (k) { if (d[k] !== undefined) X[k] = d[k]; });
    if (Array.isArray(d.sphere)) X.sphere = d.sphere.filter(function (p) { return p && p.f; }).map(function (p) { return { f: String(p.f).slice(0, 40), l: String(p.l || "").slice(0, 1), b: p.b || "", h: p.h || "" }; });
    if (typeof d.album === "string" && d.album !== api.getAlbumUrl()) api.setAlbum(d.album);
    save();
    if (cityChanged) geocode(); else refreshWeather();
    refreshGames(); drawBar();
    toast("Saved from your phone ✓");
  };
  function toast(msg) {
    var t = document.getElementById("xtoast");
    if (!t) { t = el("div", "xtoast"); t.id = "xtoast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("on"); }, 3500);
  }
  function phoneSetup() {
    var info = {}; try { info = JSON.parse(api.TV.phoneInfo ? api.TV.phoneInfo() : "{}"); } catch (e) {}
    var o = el("div", "xlayer xphone"); o.id = "xphone";
    var w = el("div", "xwrap");
    w.appendChild(el("h2", null, "Set up from your phone"));
    w.appendChild(el("p", "xlead", "On a phone or computer on the same Wi-Fi, open this address:"));
    w.appendChild(el("div", "xurl", info.ip ? "http://" + info.ip + ":" + info.port : "Connect the TV to Wi-Fi first"));
    w.appendChild(el("p", "xlead", "Then enter this PIN:"));
    w.appendChild(el("div", "xpin", info.pin || "----"));
    w.appendChild(el("p", "xnote", "From there you can add family birthdays and countdowns, bring in sphere birthdays from a Porchside export, paste the photo album link, and set the weather city, teams and bedtime. It only works inside your home network."));
    w.appendChild(el("p", "xnote", "Press Back when you're done."));
    o.appendChild(w); document.body.appendChild(o);
    requestAnimationFrame(function () { o.classList.add("on"); });
    return o;
  }

  // ---------------- Fetching through the app (weather, scores) ----------------
  window.tvFetched = function (id, ok, text) { var cb = fetchCb[id]; delete fetchCb[id]; if (cb) cb(ok, text); };
  function get(url, cb) {
    if (!api.TV.fetchText) { if (window.MOCK_FETCH) return window.MOCK_FETCH(url, cb); return cb(false, ""); }
    var id = "f" + (nextId++); fetchCb[id] = cb; api.TV.fetchText(url, id);
  }
  function geocode() {
    var q = String(X.city || "").split(",")[0].trim(); if (!q) return;
    get("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(q), function (ok, t) {
      try { var r = JSON.parse(t).results[0]; X.place = { name: r.name, lat: r.latitude, lon: r.longitude }; save(); } catch (e) {}
      refreshWeather();
    });
  }
  var WX = [[[0], "Clear", "☀"], [[1, 2], "Partly cloudy", "⛅"], [[3], "Cloudy", "☁"], [[45, 48], "Fog", "≋"], [[51, 53, 55, 56, 57], "Drizzle", "☂"],
            [[61, 63, 65, 66, 67, 80, 81, 82], "Rain", "☂"], [[71, 73, 75, 77, 85, 86], "Snow", "❄"], [[95, 96, 99], "Storms", "⚡"]];
  function wxText(code) { for (var i = 0; i < WX.length; i++) if (WX[i][0].indexOf(code) >= 0) return WX[i]; return [[], "", "·"]; }
  function refreshWeather() {
    var p = X.place; if (!p) return;
    get("https://api.open-meteo.com/v1/forecast?latitude=" + p.lat + "&longitude=" + p.lon + "&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto" + (X.units === "f" ? "&temperature_unit=fahrenheit" : ""),
      function (ok, t) {
        try {
          var d = JSON.parse(t), w = wxText(d.current.weather_code);
          weather = { temp: Math.round(d.current.temperature_2m), hi: Math.round(d.daily.temperature_2m_max[0]), lo: Math.round(d.daily.temperature_2m_min[0]), text: w[1], glyph: d.current.is_day === 0 && w[2] === "☀" ? "☾" : w[2] };
        } catch (e) { weather = null; }
        drawBar();
      });
  }
  function refreshGames() {
    var pending = X.teams.length, found = [];
    if (!pending) { games = []; return drawBar(); }
    X.teams.forEach(function (k) {
      var T = TEAMS[k]; if (!T) { if (--pending === 0) { games = found; drawBar(); } return; }
      get("https://site.api.espn.com/apis/site/v2/sports/" + T.path + "/scoreboard", function (ok, t) {
        try {
          (JSON.parse(t).events || []).forEach(function (ev) {
            var comp = ev.competitions[0], us = null, them = null;
            comp.competitors.forEach(function (c) { if (c.team && c.team.abbreviation === "DET") us = c; else them = c; });
            if (!us || !them) return;
            var when = new Date(ev.date), now = new Date();
            var sameDay = when.toDateString() === now.toDateString(), st = ev.status.type.state;
            if (!sameDay && st !== "in") return;
            found.push({ team: T.name, opp: them.team.abbreviation, home: us.homeAway === "home", us: us.score, them: them.score, state: st, detail: ev.status.type.shortDetail || "", when: when });
          });
        } catch (e) {}
        if (--pending === 0) { games = found; drawBar(); }
      });
    });
  }

  // ---------------- Home info line ----------------
  function chip(glyph, text, cls) { var c = el("span", "xchip" + (cls ? " " + cls : "")); c.appendChild(el("i", null, glyph)); c.appendChild(document.createTextNode(text)); return c; }
  function drawBar() {
    if (!bar) return;
    var items = [];   // [priority (lower shows first), glyph, text, class]
    if (weather) items.push([3, weather.glyph, weather.temp + "° " + weather.text + " · H " + weather.hi + "° L " + weather.lo + "°", ""]);
    games.forEach(function (g) {
      var vs = (g.home ? "vs " : "at ") + g.opp;
      if (g.state === "pre") items.push([5, "●", g.team + " " + vs + " · " + g.when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), "game"]);
      else if (g.state === "in") items.push([1, "●", g.team + " " + g.us + "–" + g.them + " " + vs + " · " + g.detail, "game live"]);
      else items.push([6, "●", "Final: " + g.team + " " + g.us + "–" + g.them + " " + vs, "game"]);
    });
    X.family.forEach(function (f) {
      var n = daysUntil(f.date); if (n == null || n > 7) return;
      var what = f.kind === "anniversary" ? "anniversary" : "birthday";
      items.push([n === 0 ? 0 : 4 + n / 10, f.kind === "anniversary" ? "♥" : "✦", n === 0 ? "Today: " + f.name + "'s " + what + "!" : f.name + "'s " + what + (n === 1 ? " is tomorrow" : " in " + n + " days"), n === 0 ? "warm" : ""]);
    });
    X.countdowns.forEach(function (c) {
      var n = daysTo(c.date); if (n == null || n < 0 || n > 120) return;
      items.push([n <= 1 ? 0.5 : 7 + n / 1000, "◷", n === 0 ? c.name + " is today!" : n === 1 ? c.name + " is tomorrow" : n + " days to " + c.name, n <= 1 ? "warm" : ""]);
    });
    if (X.sphereOn && X.sphere.length) {
      var yr = new Date().getFullYear();
      var names = X.sphere.filter(function (p) { return p.b && daysUntil(p.b) === 0; }).map(sphereName);
      var homes = X.sphere.filter(function (p) { return p.h && daysUntil(p.h) === 0 && yearOf(p.h) < yr; });
      var parts = [];
      if (names.length) parts.push("🎂 " + names.slice(0, 3).join(", ") + (names.length > 3 ? " +" + (names.length - 3) : ""));
      if (homes.length) parts.push("⌂ " + homes.slice(0, 2).map(function (p) { var y = yr - yearOf(p.h); return sphereName(p) + " (" + y + (y === 1 ? " yr" : " yrs") + " home)"; }).join(", ") + (homes.length > 2 ? " +" + (homes.length - 2) : ""));
      if (parts.length) items.push([2, "✉", "Reach out today: " + parts.join("  ·  "), "soi"]);
    }
    if (window.SantaTracker) { var sc = SantaTracker.chip(); if (sc) items.push([0.2, "✶", sc, "warm"]); }
    items.sort(function (a, b) { return a[0] - b[0]; });
    bar.innerHTML = "";
    items.slice(0, 5).forEach(function (it) { bar.appendChild(chip(it[1], it[2], it[3])); });
  }

  // ---------------- Family celebrations ----------------
  var HAPPY_BDAY = [[67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],[67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2],[67,.75],[67,.25],[79,1],[76,1],[72,1],[71,1],[69,2],[77,.75],[77,.25],[76,1],[72,1],[74,1],[72,2]];
  function bells(notes, beat) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var c = bells.c || (bells.c = new AC()); if (c.resume) c.resume();
    var t = c.currentTime + 0.2;
    notes.forEach(function (n) {
      var f = 440 * Math.pow(2, (n[0] - 69) / 12);
      [[1, 0.09], [2.76, 0.02]].forEach(function (h) {
        var o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f * h[0];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(h[1], t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.5);
      });
      t += n[1] * beat;
    });
  }
  function checkCelebrations() {
    if (cel || !api || api.getMode() !== "home") return;
    var key = todayKey();
    for (var i = 0; i < X.family.length; i++) {
      var f = X.family[i];
      if (daysUntil(f.date) !== 0 || X.celebrated[key + "|" + f.name + "|" + f.kind]) continue;
      X.celebrated[key + "|" + f.name + "|" + f.kind] = true;
      Object.keys(X.celebrated).forEach(function (k) { if (k.indexOf(key) !== 0) delete X.celebrated[k]; });
      save();
      return celebrate(f);
    }
  }
  function celebrate(f) {
    var y = yearOf(f.date), years = y ? new Date().getFullYear() - y : 0, anniv = f.kind === "anniversary";
    var o = el("div", "xlayer xcel"); o.id = "xcel";
    var w = el("div", "xwrap center");
    w.appendChild(el("div", "xkick", anniv ? "Happy anniversary" : "Happy birthday"));
    w.appendChild(el("div", "xname", f.name + "!"));
    if (years > 0) w.appendChild(el("div", "xyears", anniv ? ordinal(years) + " anniversary" : "Turning " + years + " today"));
    w.appendChild(el("p", "xnote", anniv ? "Tell the story of how it started." : "Everybody: one favorite memory with " + f.name + "."));
    w.appendChild(el("p", "xnote dim", "Press any button to continue"));
    o.appendChild(w); document.body.appendChild(o);
    requestAnimationFrame(function () { o.classList.add("on"); });
    if (window.Seasons && Seasons.celebrate) Seasons.celebrate();
    if (!anniv) bells(HAPPY_BDAY, 0.42); else bells([[72,1],[76,1],[79,1],[84,2]], 0.35);
    cel = { el: o, timer: setTimeout(endCelebration, 30000) };
  }
  function endCelebration() { if (!cel) return; clearTimeout(cel.timer); var o = cel.el; o.classList.remove("on"); setTimeout(function () { o.remove(); }, 500); cel = null; }

  // ---------------- Scenes for the idle screen: fireplace and good night ----------------
  function inNightWindow() {
    if (!X.nightOn) return false;
    var m = String(X.bedtime).match(/^(\d{1,2}):(\d{2})/); if (!m) return false;
    var now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), bed = +m[1] * 60 + +m[2];
    var since = (mins - bed + 1440) % 1440;
    return since < 180;                                   // from bedtime until three hours after it
  }
  function pickScene(pref, hasPhotos) {
    if (inNightWindow()) return "night";
    if (pref === "fire" || pref === "photos" || pref === "plain") return pref === "photos" && !hasPhotos ? "plain" : pref;
    var d = new Date(), mo = d.getMonth() + 1, h = d.getHours();
    if ((mo === 12 && d.getDate() <= 26) || ((mo >= 11 || mo <= 2) && h >= 16)) return "fire";
    return hasPhotos ? "photos" : "plain";
  }

  function startScene(kind, host, opts) {
    stopScene();
    var cv = el("canvas", "xscene"); host.appendChild(cv);
    var cx = cv.getContext("2d"), W, H, S;
    function size() { S = 0.5; W = cv.width = Math.round(innerWidth * S); H = cv.height = Math.round(innerHeight * S); }
    size();
    var sc = scene = { kind: kind, cv: cv, raf: 0, sound: null, t0: Date.now(), sleepTimer: null };
    var flames = [], embers = [], stars = [], shoot = null, last = 0;
    if (kind === "night") for (var i = 0; i < 220; i++) stars.push({ x: Math.random(), y: Math.random() * 0.85, r: Math.random() * 1.3 + 0.2, p: Math.random() * 6, s: 0.5 + Math.random() * 2 });
    function frame(ts) {
      if (scene !== sc) return;
      sc.raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      if (kind === "fire") drawFire(dt); else drawNight(dt, ts / 1000);
    }
    function drawFire(dt) {
      var g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b0604"); g.addColorStop(1, "#1d0d06");
      cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1; cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      var bx = W * 0.5, by = H * 0.6, fw = W * 0.3, flick = 0.85 + Math.random() * 0.15;
      var glow = cx.createRadialGradient(bx, by - H * 0.1, 10, bx, by - H * 0.1, W * 0.55);           // warm light on the room
      glow.addColorStop(0, "rgba(255,140,50," + (0.38 * flick) + ")"); glow.addColorStop(1, "rgba(255,120,40,0)");
      cx.fillStyle = glow; cx.fillRect(0, 0, W, H);
      cx.fillStyle = "#120806"; cx.fillRect(bx - fw * 0.85, by + H * 0.035, fw * 1.7, H * 0.03);         // hearth
      for (var n = 0; n < 9; n++) flames.push({ x: bx + (Math.random() - 0.5) * fw * 0.9, y: by, vy: -(40 + Math.random() * 70) * S * 2, vx: (Math.random() - 0.5) * 18, life: 0, max: 0.7 + Math.random() * 0.9, r: (14 + Math.random() * 22) * S * 2 });
      if (Math.random() < 0.25) embers.push({ x: bx + (Math.random() - 0.5) * fw * 0.6, y: by - 10, vy: -(60 + Math.random() * 90) * S * 2, vx: (Math.random() - 0.5) * 30, life: 0, max: 1.5 + Math.random() * 2 });
      cx.globalCompositeOperation = "lighter";
      for (var i = flames.length - 1; i >= 0; i--) {
        var f = flames[i]; f.life += dt; if (f.life > f.max) { flames.splice(i, 1); continue; }
        var k = f.life / f.max; f.x += (f.vx + Math.sin(f.life * 9 + f.r) * 14) * dt; f.y += f.vy * dt;
        var r = f.r * (1 - k * 0.8), a = (1 - k) * 0.22;
        var fg = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        fg.addColorStop(0, "rgba(255," + Math.round(230 - 150 * k) + "," + Math.round(120 - 110 * k) + "," + a + ")"); fg.addColorStop(1, "rgba(255,60,0,0)");
        cx.fillStyle = fg; cx.beginPath(); cx.arc(f.x, f.y, r, 0, 6.283); cx.fill();
      }
      for (var j = embers.length - 1; j >= 0; j--) {
        var e = embers[j]; e.life += dt; if (e.life > e.max) { embers.splice(j, 1); continue; }
        e.x += (e.vx + Math.sin(e.life * 5) * 20) * dt; e.y += e.vy * dt;
        cx.fillStyle = "rgba(255,170,60," + (1 - e.life / e.max) + ")"; cx.beginPath(); cx.arc(e.x, e.y, 1.3, 0, 6.283); cx.fill();
      }
      cx.globalCompositeOperation = "source-over";
      [[-0.32, 0.06, -0.06], [0.0, 0.02, 0.05], [0.3, 0.05, 0.08]].forEach(function (L) {                // logs
        cx.save(); cx.translate(bx + fw * L[0], by + H * L[1] * 0.4); cx.rotate(L[2]);
        cx.fillStyle = "#3a1f12"; roundRect(cx, -fw * 0.32, -H * 0.022, fw * 0.64, H * 0.044, H * 0.02); cx.fill();
        cx.fillStyle = "rgba(255,110,30,.55)"; roundRect(cx, -fw * 0.3, -H * 0.024, fw * 0.6, H * 0.012, H * 0.006); cx.fill();
        cx.restore();
      });
    }
    function drawNight(dt, t) {
      cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
      var g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#02030a"); g.addColorStop(1, "#090b1c");
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      stars.forEach(function (s) {
        s.x += 0.0004 * dt * s.s; if (s.x > 1) s.x -= 1;
        cx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
        cx.fillStyle = "#dfe6ff"; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r, 0, 6.283); cx.fill();
      });
      if (!shoot && Math.random() < dt / 25) shoot = { x: Math.random() * W * 0.6, y: Math.random() * H * 0.3, life: 0 };
      if (shoot) {
        shoot.life += dt; var k = shoot.life / 1.1, x = shoot.x + k * W * 0.35, y = shoot.y + k * H * 0.18;
        var lg = cx.createLinearGradient(x - 60, y - 30, x, y); lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(1, "rgba(255,255,255," + (1 - k) + ")");
        cx.globalAlpha = 1; cx.strokeStyle = lg; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(x - 60, y - 30); cx.lineTo(x, y); cx.stroke();
        if (k >= 1) shoot = null;
      }
      var since = (Date.now() - sc.t0) / 1000;                           // "Good night" fades in, then away
      var a = since < 2 ? since / 2 : since < 12 ? 1 : Math.max(0, 1 - (since - 12) / 3);
      if (a > 0) { cx.globalAlpha = a * 0.85; cx.fillStyle = "#e9e6ff"; cx.textAlign = "center"; cx.font = "italic 400 " + Math.round(H * 0.09) + "px Georgia, serif"; cx.fillText("Good night", W / 2, H * 0.5); }
      if (sc.dim) { cx.globalAlpha = 0.85; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H); }
    }
    sc.raf = requestAnimationFrame(frame);
    var snd = kind === "fire" ? "fire" : X.nightSound;
    if (opts.sounds && snd !== "off") sc.sound = ambience(snd, kind === "fire" ? 0.08 : 0.16);
    if (kind === "night") {
      // After the chosen time: quiet the sound, dim right down, and let the TV go to sleep.
      sc.sleepTimer = setTimeout(function () { if (scene !== sc) return; if (sc.sound) sc.sound.stop(); sc.dim = true; if (opts.onSleep) opts.onSleep(); }, X.nightFor * 60 * 1000);
    }
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function stopScene() {
    if (!scene) return;
    cancelAnimationFrame(scene.raf); clearTimeout(scene.sleepTimer);
    if (scene.sound) scene.sound.stop();
    if (scene.cv.parentNode) scene.cv.parentNode.removeChild(scene.cv);
    scene = null;
  }

  // Rain or crackling fire, made on the TV from filtered noise.
  function ambience(kind, vol) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var c = ambience.c || (ambience.c = new AC()); if (c.resume) c.resume();
    var len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0), b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0;
    if (kind === "rain") { f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = 0.35; } else { f.type = "lowpass"; f.frequency.value = 500; }
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
    g.gain.linearRampToValueAtTime(vol, c.currentTime + 4);
    var timers = [];
    (function tick() {                                    // drips for rain, pops and crackles for fire
      var t = c.currentTime;
      var n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
      n.buffer = buf; nf.type = "highpass"; nf.frequency.value = kind === "rain" ? 2500 + Math.random() * 3000 : 900 + Math.random() * 2500;
      ng.gain.setValueAtTime(vol * (kind === "rain" ? 0.5 : 2.2) * Math.random(), t); ng.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "rain" ? 0.05 : 0.03 + Math.random() * 0.05));
      n.connect(nf); nf.connect(ng); ng.connect(c.destination); n.start(t, Math.random() * 3, 0.12);
      timers.push(setTimeout(tick, kind === "rain" ? 40 + Math.random() * 160 : 60 + Math.random() * (Math.random() < 0.2 ? 900 : 260)));
      if (timers.length > 50) timers.splice(0, 25);
    })();
    return { stop: function () { timers.forEach(clearTimeout); try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 2); } catch (e) {} setTimeout(function () { try { src.stop(); } catch (e) {} }, 2200); } };
  }

  // ---------------- Wiring ----------------
  function injectCSS() {
    var css = document.createElement("style");
    css.textContent = [
      ".xbar{display:flex;flex-wrap:wrap;gap:calc(var(--u)*.7);margin-top:calc(var(--u)*1.1);max-width:calc(var(--u)*76);max-height:calc(var(--u)*5.4);overflow:hidden}",
      ".xchip{display:inline-flex;align-items:center;gap:calc(var(--u)*.55);font-size:calc(var(--u)*1.05);padding:calc(var(--u)*.4) calc(var(--u)*1.1);border-radius:999px;background:rgba(255,255,255,.08);color:var(--soft);border:1px solid rgba(255,255,255,.08)}",
      ".xchip i{font-style:normal;color:var(--ink)}",
      ".xchip.warm{background:rgba(255,154,98,.22);color:var(--ink);border-color:rgba(255,154,98,.4)}",
      ".xchip.game i{color:#4aa3ff}.xchip.game.live i{color:#ff5a5a;animation:xpulse 1.2s ease-in-out infinite}",
      ".xchip.soi{background:rgba(120,140,255,.14)}",
      "@keyframes xpulse{50%{opacity:.3}}",
      ".xlayer{position:fixed;inset:0;z-index:38;opacity:0;transition:opacity .5s;background:radial-gradient(120% 90% at 50% 30%,rgba(40,20,50,.96),rgba(8,5,14,.98))}",
      ".xlayer.on{opacity:1}",
      ".xwrap{position:absolute;inset:0;padding:calc(var(--u)*6) calc(var(--u)*9);display:flex;flex-direction:column;justify-content:center}",
      ".xwrap.center{align-items:center;text-align:center}",
      ".xwrap h2{font-family:var(--serif);font-weight:400;font-size:calc(var(--u)*3.6);margin:0}",
      ".xlead{font-size:calc(var(--u)*1.5);color:var(--soft);margin:calc(var(--u)*2) 0 calc(var(--u)*.6)}",
      ".xurl{font-size:calc(var(--u)*4);font-weight:600;letter-spacing:.01em}",
      ".xpin{font-size:calc(var(--u)*5.2);font-weight:200;letter-spacing:.3em}",
      ".xnote{font-size:calc(var(--u)*1.3);color:var(--soft);max-width:calc(var(--u)*70);line-height:1.5;margin:calc(var(--u)*1.6) 0 0}",
      ".xnote.dim{color:var(--faint);font-size:calc(var(--u)*1.1)}",
      ".xkick{font-size:calc(var(--u)*1.6);letter-spacing:.2em;text-transform:uppercase;color:var(--a);font-weight:600}",
      ".xname{font-family:var(--serif);font-size:calc(var(--u)*9);line-height:1.05;margin-top:calc(var(--u)*1.4)}",
      ".xyears{font-size:calc(var(--u)*2.2);margin-top:calc(var(--u)*1.2);color:var(--ink)}",
      ".xtoast{position:fixed;left:50%;bottom:calc(var(--u)*4);transform:translateX(-50%);z-index:60;background:rgba(30,24,40,.92);padding:calc(var(--u)*.9) calc(var(--u)*1.8);border-radius:999px;font-size:calc(var(--u)*1.25);opacity:0;transition:opacity .3s}",
      ".xtoast.on{opacity:1}",
      ".xscene{position:absolute;inset:0;width:100%;height:100%;z-index:1}",
      ".ambient.scene .show,.ambient.scene .wrap,.ambient.scene .sky2{display:none}",
      ".ambient.scene .corner,.ambient.scene .memo{display:block!important;z-index:2}",
      ".ambient.scene.night .corner,.ambient.scene.night .memo{display:none!important}"
    ].join("\n");
    document.head.appendChild(css);
  }

  var phoneLayer = null;
  window.Extras = {
    start: function (a) {
      api = a; defaults(); injectCSS();
      var greet = document.getElementById("greet");
      var holder = el("div"); greet.parentNode.insertBefore(holder, greet); holder.appendChild(greet);
      bar = el("div", "xbar"); holder.appendChild(bar);
      syncPhone(); drawBar();
      refreshWeather(); refreshGames();
      setInterval(refreshWeather, 30 * 60 * 1000);
      setInterval(function () { refreshGames(); }, 5 * 60 * 1000);
      setInterval(function () { if (games.some(function (g) { return g.state === "in"; })) refreshGames(); }, 60 * 1000);
      setInterval(function () { drawBar(); checkCelebrations(); }, 30 * 1000);
      setTimeout(checkCelebrations, 1500);
    },
    /** Remote presses go here first; returns true if an extras screen used it. */
    onKey: function (k) {
      if (cel) { endCelebration(); return true; }
      if (phoneLayer) { if (k === "back" || k === "menu" || k === "ok") { var p = phoneLayer; phoneLayer = null; p.classList.remove("on"); setTimeout(function () { p.remove(); }, 500); } return true; }
      return false;
    },
    showPhoneSetup: function () { phoneLayer = phoneSetup(); },
    scene: function (pref, hasPhotos) { return pickScene(pref, hasPhotos); },
    startScene: startScene, stopScene: stopScene,
    nightWindow: inNightWindow,
    previewCelebration: function () { celebrate({ name: "Mom", kind: "birthday", date: "--" + ("0" + (new Date().getMonth() + 1)).slice(-2) + "-" + ("0" + new Date().getDate()).slice(-2) }); },
    sphereCount: function () { return X.sphere.length; },
    sphereOn: function () { return X.sphereOn; },
    setSphereOn: function (on) { X.sphereOn = on; save(); drawBar(); },
    redraw: drawBar,
    _state: function () { return X; }
  };
})();
