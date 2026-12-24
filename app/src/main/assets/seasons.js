/* Seasonal and holiday touches for TV Home, drawn on one transparent canvas over the screen.
 * Christmas: snow, a flying sleigh with sleigh bells and "Jingle Bells" (public domain, 1857), cinnamon steam.
 * New Year's Eve: hours-to-go ball, then a full-screen ball drop in the last minute, fireworks and confetti.
 * Valentine's week: rising hearts, and a burst of hearts on every remote press.
 * Also: winter snow, spring petals, summer fireflies, fall leaves, St. Patrick's shamrocks,
 * 4th of July fireworks, Halloween bats, Thanksgiving leaves. */
(function () {
  "use strict";

  var THEMES = {
    christmas:    { name: "Christmas",        particle: "snow",     count: 55 },
    newyear:      { name: "New Year",         particle: "confetti", count: 26 },
    valentine:    { name: "Valentine's Day",  particle: "heart",    count: 30 },
    stpatrick:    { name: "St. Patrick's Day", particle: "shamrock", count: 22 },
    july4:        { name: "Fourth of July",   particle: "firefly",  count: 18 },
    halloween:    { name: "Halloween",        particle: "leaf",     count: 22 },
    thanksgiving: { name: "Thanksgiving",     particle: "leaf",     count: 32 },
    winter:       { name: "Winter",           particle: "snow",     count: 34 },
    spring:       { name: "Spring",           particle: "petal",    count: 22 },
    summer:       { name: "Summer",           particle: "firefly",  count: 22 },
    fall:         { name: "Fall",             particle: "leaf",     count: 24 }
  };
  var PREVIEWS = ["christmas", "newyear", "valentine", "stpatrick", "july4", "halloween", "thanksgiving", "winter", "spring", "summer", "fall"];

  var cv, cx, W = 0, H = 0, U = 1, parts = [], sparks = [], hearts = [], rockets = [];
  var opts = {}, forced = null, forcedUntil = 0, previewStart = 0;
  var sleigh = null, nextSleigh = 0, bats = [], nextBat = 0, nextRocket = 0, steam = [], nextSteam = 0;
  var partyUntil = 0, lastT = 0, celebrated = {}, ac = null, avgDt = 0.016, slow = false;

  // ---------------- Calendar ----------------
  function fourthThursdayOfNov(y) { var d = new Date(y, 10, 1).getDay(); return 1 + ((4 - d + 7) % 7) + 21; }
  function themeFor(date) {
    var m = date.getMonth() + 1, d = date.getDate();
    if ((m === 12 && d === 31) || (m === 1 && d === 1)) return "newyear";
    if (m === 12 && d <= 26) return "christmas";
    if (m === 2 && d >= 7 && d <= 14) return "valentine";
    if (m === 3 && d >= 15 && d <= 17) return "stpatrick";
    if (m === 7 && d <= 4) return "july4";
    if (m === 10 && d >= 24) return "halloween";
    if (m === 11) { var tg = fourthThursdayOfNov(date.getFullYear()); if (d >= tg - 3 && d <= tg + 1) return "thanksgiving"; }
    if (m === 12 || m <= 2) return "winter";
    if (m <= 5) return "spring";
    if (m <= 8) return "summer";
    return "fall";
  }
  function theme() {
    if (forced && Date.now() < forcedUntil) return forced;
    forced = null;
    return themeFor(new Date());
  }

  // ---------------- Sound (only when holiday sounds are on) ----------------
  function audio() {
    if (!opts.soundsOn || !opts.soundsOn()) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ac) ac = new AC();
    if (ac.resume) ac.resume();
    return ac;
  }
  function ting(c, t, f, g, len) {
    [1, 2.76, 5.4].forEach(function (mul, i) {
      var o = c.createOscillator(), a = c.createGain();
      o.type = "sine"; o.frequency.value = f * mul;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g / (i * 2 + 1), t + 0.005);
      a.gain.exponentialRampToValueAtTime(0.0001, t + len / (i + 1));
      o.connect(a); a.connect(c.destination); o.start(t); o.stop(t + len + 0.05);
    });
  }
  function sleighBells(seconds) {
    var c = audio(); if (!c) return;
    var t0 = c.currentTime + 0.05, quiet = opts.musicOn && opts.musicOn() ? 0.5 : 1;
    for (var t = 0; t < seconds; t += 0.16 + Math.random() * 0.05) {
      var fade = Math.sin(Math.PI * t / seconds);                 // swells in and out as the sleigh passes
      for (var k = 0; k < 3; k++) ting(c, t0 + t + k * 0.018, 3800 + Math.random() * 2600, 0.012 * fade * quiet, 0.12);
    }
  }
  // Chorus of "Jingle Bells" (James Lord Pierpont, 1857, public domain), as soft bells.
  var JINGLE = [[76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,.5],[76,4],
                [77,1],[77,1],[77,1.5],[77,.5],[77,1],[76,1],[76,1],[76,.5],[76,.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]];
  function jingleTune() {
    var c = audio(); if (!c || (opts.musicOn && opts.musicOn())) return;  // don't play over the idle music
    var t = c.currentTime + 0.3, beat = 0.28;
    JINGLE.forEach(function (n) { ting(c, t, 440 * Math.pow(2, (n[0] - 69) / 12), 0.05, 1.1); t += n[1] * beat; });
  }
  function chime() {
    var c = audio(); if (!c) return;
    ting(c, c.currentTime + 0.01, [1047, 1175, 1319, 1568][Math.floor(Math.random() * 4)], 0.03, 0.6);
  }
  function pop(big) {
    var c = audio(); if (!c) return;
    var t = c.currentTime + 0.01, len = big ? 0.9 : 0.4, buf = c.createBuffer(1, Math.floor(c.sampleRate * len), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = "lowpass"; f.frequency.value = big ? 900 : 1600; g.gain.value = big ? 0.25 : 0.12;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }

  // ---------------- Particles ----------------
  var PALETTE = {
    heart: ["#ff4d6d", "#ff8fab", "#ffffff", "#e5383b", "#ffb3c6"],
    leaf: ["#e76f24", "#c1440e", "#f4a259", "#b5651d", "#d9a441"],
    petal: ["#ffd1dc", "#ffe4ec", "#fff0f5", "#f8bbd0"],
    confetti: ["#ffd166", "#ef476f", "#06d6a0", "#118ab2", "#ffffff", "#c77dff"],
    shamrock: ["#2e7d32", "#43a047", "#66bb6a", "#1b5e20"]
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function spawn(kind, anywhere) {
    var p = { kind: kind, x: Math.random() * W, y: anywhere ? Math.random() * H : -20 * U, r: 0, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 2, t: Math.random() * 10 };
    if (kind === "snow") { p.r = (1.2 + Math.random() * 2.8) * U; p.vy = (18 + Math.random() * 30) * U; p.vx = (Math.random() - 0.5) * 10 * U; p.a = 0.45 + Math.random() * 0.45; }
    else if (kind === "heart") { p.r = (7 + Math.random() * 12) * U; p.y = anywhere ? Math.random() * H : H + 20 * U; p.vy = -(22 + Math.random() * 30) * U; p.vx = 0; p.a = 0.35 + Math.random() * 0.4; p.c = pick(PALETTE.heart); }
    else if (kind === "leaf") { p.r = (7 + Math.random() * 7) * U; p.vy = (24 + Math.random() * 26) * U; p.vx = (Math.random() - 0.3) * 20 * U; p.a = 0.75; p.c = pick(PALETTE.leaf); }
    else if (kind === "petal") { p.r = (4 + Math.random() * 4) * U; p.vy = (16 + Math.random() * 18) * U; p.vx = (8 + Math.random() * 16) * U; p.a = 0.8; p.c = pick(PALETTE.petal); }
    else if (kind === "confetti") { p.r = (3 + Math.random() * 4) * U; p.vy = (40 + Math.random() * 50) * U; p.vx = (Math.random() - 0.5) * 30 * U; p.a = 0.9; p.c = pick(PALETTE.confetti); p.spin = (Math.random() - 0.5) * 10; }
    else if (kind === "shamrock") { p.r = (7 + Math.random() * 7) * U; p.vy = (18 + Math.random() * 20) * U; p.vx = (Math.random() - 0.5) * 14 * U; p.a = 0.75; p.c = pick(PALETTE.shamrock); }
    else if (kind === "firefly") { p.r = (1.6 + Math.random() * 1.8) * U; p.y = H * (0.35 + Math.random() * 0.6); p.vy = (Math.random() - 0.5) * 8 * U; p.vx = (Math.random() - 0.5) * 12 * U; p.a = 0; p.c = Math.random() < 0.8 ? "#f6ff8f" : "#ffe07a"; }
    return p;
  }

  function heartPath(x, y, r) {
    cx.beginPath();
    cx.moveTo(x, y + r * 0.35);
    cx.bezierCurveTo(x - r * 1.1, y - r * 0.45, x - r * 0.45, y - r * 1.15, x, y - r * 0.45);
    cx.bezierCurveTo(x + r * 0.45, y - r * 1.15, x + r * 1.1, y - r * 0.45, x, y + r * 0.35);
    cx.closePath();
  }
  function drawPart(p) {
    cx.globalAlpha = Math.max(0, Math.min(1, p.a));
    if (p.kind === "snow") {
      cx.fillStyle = "#ffffff"; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
    } else if (p.kind === "firefly") {
      var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      g.addColorStop(0, p.c); g.addColorStop(1, "rgba(246,255,143,0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 6, 0, 6.283); cx.fill();
    } else {
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
      if (p.kind === "heart") { heartPath(0, 0, p.r); cx.fill(); }
      else if (p.kind === "leaf") {
        cx.beginPath(); cx.moveTo(0, -p.r); cx.quadraticCurveTo(p.r * 0.9, 0, 0, p.r); cx.quadraticCurveTo(-p.r * 0.9, 0, 0, -p.r); cx.fill();
        cx.strokeStyle = "rgba(60,20,0,.35)"; cx.lineWidth = Math.max(1, U * 0.8); cx.beginPath(); cx.moveTo(0, -p.r); cx.lineTo(0, p.r * 1.3); cx.stroke();
      } else if (p.kind === "petal") { cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, 6.283); cx.fill(); }
      else if (p.kind === "confetti") { cx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); }
      else if (p.kind === "shamrock") {
        for (var i = 0; i < 3; i++) { cx.save(); cx.rotate(i * 2.094); heartPath(0, -p.r * 0.55, p.r * 0.6); cx.fill(); cx.restore(); }
        cx.strokeStyle = p.c; cx.lineWidth = Math.max(1, U * 1.4); cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(p.r * 0.3, p.r * 0.7, p.r * 0.1, p.r * 1.2); cx.stroke();
      }
      cx.restore();
    }
  }
  function stepPart(p, dt) {
    p.t += dt;
    if (p.kind === "snow") { p.x += (p.vx + Math.sin(p.t * 0.9) * 8 * U) * dt; p.y += p.vy * dt; }
    else if (p.kind === "heart") { p.x += Math.sin(p.t * 1.3) * 16 * U * dt; p.y += p.vy * dt; p.rot = Math.sin(p.t) * 0.25; }
    else if (p.kind === "firefly") { p.x += p.vx * dt; p.y += p.vy * dt; p.a = Math.max(0, Math.sin(p.t * 1.4)) * 0.9; if (Math.random() < 0.01) { p.vx = (Math.random() - 0.5) * 12 * U; p.vy = (Math.random() - 0.5) * 8 * U; } }
    else { p.x += (p.vx + Math.sin(p.t * 1.6) * 22 * U) * dt; p.y += p.vy * dt; p.rot += p.spin * dt; }
    return p.y < -60 * U && p.kind === "heart" ? false : p.y < H + 40 * U && p.x > -80 * U && p.x < W + 80 * U && (p.kind !== "firefly" || p.t < 40);
  }

  // ---------------- Sleigh and reindeer (Christmas) ----------------
  function drawReindeer(x, y, s, t, lead) {
    var gal = Math.sin(t * 9), gal2 = Math.sin(t * 9 + 1.6);
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.fillStyle = "rgba(255,236,205,.95)"; cx.strokeStyle = "rgba(255,236,205,.95)"; cx.lineCap = "round";
    cx.lineWidth = 3.2;
    // legs: front pair reach forward, back pair kick back
    [[12, gal], [7, gal2], [-12, -gal], [-7, -gal2]].forEach(function (l) {
      cx.beginPath(); cx.moveTo(l[0], 4); cx.lineTo(l[0] + l[1] * 7, 15); cx.lineTo(l[0] + l[1] * 10, 22); cx.stroke();
    });
    cx.beginPath(); cx.ellipse(0, 0, 17, 7.5, -0.05, 0, 6.283); cx.fill();                 // body
    cx.beginPath(); cx.moveTo(-16, -3); cx.lineTo(-22, -7); cx.stroke();                     // tail
    cx.lineWidth = 4.5; cx.beginPath(); cx.moveTo(13, -3); cx.lineTo(19, -13); cx.stroke();  // neck
    cx.beginPath(); cx.ellipse(23, -15, 6, 3.6, 0.3, 0, 6.283); cx.fill();                  // head
    cx.lineWidth = 1.8; cx.beginPath();                                                       // antlers
    cx.moveTo(19, -18); cx.lineTo(15, -28); cx.moveTo(17, -23); cx.lineTo(11, -26); cx.moveTo(16, -26); cx.lineTo(18, -32);
    cx.moveTo(21, -18); cx.lineTo(22, -29); cx.moveTo(21.5, -24); cx.lineTo(27, -27); cx.stroke();
    if (lead) {                                                                               // that famous red nose
      var g = cx.createRadialGradient(29, -13, 0, 29, -13, 9);
      g.addColorStop(0, "rgba(255,60,60,1)"); g.addColorStop(0.4, "rgba(255,40,40,.6)"); g.addColorStop(1, "rgba(255,40,40,0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(29, -13, 9, 0, 6.283); cx.fill();
    }
    cx.restore();
  }
  function drawSleighBody(x, y, s) {
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.fillStyle = "#c62f2f";
    cx.beginPath(); cx.moveTo(-34, -16); cx.quadraticCurveTo(-40, -28, -30, -30); cx.lineTo(-26, -8); cx.lineTo(16, -8);
    cx.quadraticCurveTo(26, -10, 24, -22); cx.quadraticCurveTo(32, -14, 26, 2); cx.lineTo(-28, 2); cx.closePath(); cx.fill();
    cx.fillStyle = "#3d7b46"; cx.fillRect(-22, -22, 12, 14);                                  // presents
    cx.fillStyle = "#e9c46a"; cx.fillRect(-9, -26, 13, 18);
    cx.fillStyle = "#4361ee"; cx.fillRect(4, -18, 9, 10);
    cx.strokeStyle = "#f4d58d"; cx.lineWidth = 2.5; cx.lineCap = "round";                      // runner
    cx.beginPath(); cx.moveTo(-34, 9); cx.lineTo(24, 9); cx.quadraticCurveTo(36, 9, 34, -2); cx.stroke();
    cx.beginPath(); cx.moveTo(-20, 2); cx.lineTo(-20, 9); cx.moveTo(10, 2); cx.lineTo(10, 9); cx.stroke();
    cx.restore();
  }
  function startSleigh() {
    sleigh = { t: 0, dur: 13, y0: H * (0.16 + Math.random() * 0.12), amp: H * (0.04 + Math.random() * 0.04) };
    sleighBells(11);
    if (Math.random() < 0.6) jingleTune();
  }
  function drawSleigh(dt) {
    var sl = sleigh; sl.t += dt;
    var k = sl.t / sl.dur, s = U * 1.35, x = -340 * U + (W + 680 * U) * k, y = sl.y0 - Math.sin(k * Math.PI) * sl.amp + Math.sin(sl.t * 2.2) * 4 * U;
    if (Math.random() < 0.9) sparks.push({ x: x - 40 * s, y: y + 6 * s, vx: -20 * U, vy: 10 * U * Math.random(), life: 1.2, max: 1.2, c: Math.random() < 0.5 ? "#fff6d5" : "#ffd166", r: (1 + Math.random() * 1.8) * U });
    cx.globalAlpha = 1;
    cx.strokeStyle = "rgba(255,226,170,.55)"; cx.lineWidth = 1.2 * U;                           // reins
    cx.beginPath(); cx.moveTo(x + 22 * s, y - 14 * s); cx.lineTo(x + 230 * s, y - 6 * s); cx.stroke();
    drawSleighBody(x, y, s);
    for (var i = 0; i < 4; i++) drawReindeer(x + (68 + i * 52) * s, y - (6 + i * 2) * s + Math.sin(sl.t * 3 + i) * 2 * s, s, sl.t + i * 0.25, i === 3);
    if (sl.t > sl.dur) sleigh = null;
  }

  // ---------------- Bats (Halloween) ----------------
  function drawBat(b, dt) {
    b.t += dt; b.x += b.vx * dt; b.y += Math.sin(b.t * 2) * 30 * U * dt;
    var flap = Math.sin(b.t * 14) * 0.8, s = b.s;
    cx.save(); cx.translate(b.x, b.y); cx.scale(s, s); cx.fillStyle = "rgba(14,6,20,.95)"; cx.shadowColor = "rgba(255,140,40,.55)"; cx.shadowBlur = 6 * U;
    cx.beginPath(); cx.ellipse(0, 0, 4, 6, 0, 0, 6.283); cx.fill();
    [-1, 1].forEach(function (side) {
      cx.beginPath(); cx.moveTo(0, -2);
      cx.quadraticCurveTo(side * 10, -10 - flap * 10, side * 22, -4 - flap * 12);
      cx.quadraticCurveTo(side * 16, 0, side * 14, 4 - flap * 4); cx.quadraticCurveTo(side * 8, 2, 0, 3); cx.fill();
    });
    cx.restore();
    return b.x < W + 60 * U;
  }

  // ---------------- Fireworks ----------------
  function launch(x, burstY) {
    rockets.push({ x: x == null ? W * (0.15 + Math.random() * 0.7) : x, y: H + 10, vy: -(H * 0.9), by: burstY == null ? H * (0.15 + Math.random() * 0.3) : burstY, c: pick(PALETTE.confetti) });
  }
  function burst(x, y, c, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = (60 + Math.random() * 160) * U;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 60 * U, life: 1.4 + Math.random() * 0.6, max: 2, c: Math.random() < 0.2 ? "#ffffff" : c, r: (1.2 + Math.random() * 1.6) * U });
    }
    pop(false);
  }
  function stepRockets(dt) {
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i]; r.y += r.vy * dt;
      cx.globalAlpha = 0.9; cx.fillStyle = "#fff3c4"; cx.beginPath(); cx.arc(r.x, r.y, 2 * U, 0, 6.283); cx.fill();
      if (r.y <= r.by) { burst(r.x, r.y, r.c, 70); rockets.splice(i, 1); }
    }
  }
  function stepSparks(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i]; s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.vx *= (1 - 0.8 * dt); s.vy = s.vy * (1 - 0.8 * dt) + (s.g || 0) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      cx.globalAlpha = Math.min(1, s.life / (s.max * 0.5)); cx.fillStyle = s.c; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill();
    }
  }

  // ---------------- Valentine's click hearts ----------------
  function focusPoint() {
    var all = document.querySelectorAll(".focus"), best = null;
    for (var i = all.length - 1; i >= 0; i--) { var r = all[i].getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight) { best = r; break; } }
    var sx = W / innerWidth, sy = H / innerHeight;
    return best ? { x: (best.left + best.width / 2) * sx, y: (best.top + best.height / 2) * sy } : { x: W / 2, y: H / 2 };
  }
  function heartBurst() {
    var p = focusPoint();
    for (var i = 0; i < 12; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = (90 + Math.random() * 160) * U;
      hearts.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (6 + Math.random() * 9) * U, life: 1.6 + Math.random() * 0.6, c: pick(PALETTE.heart), rot: (Math.random() - 0.5) * 0.6 });
    }
    chime();
  }
  function stepHearts(dt) {
    for (var i = hearts.length - 1; i >= 0; i--) {
      var h = hearts[i]; h.life -= dt;
      if (h.life <= 0) { hearts.splice(i, 1); continue; }
      h.vx *= (1 - 1.6 * dt); h.vy = h.vy * (1 - 1.6 * dt) - 30 * U * dt; h.x += h.vx * dt; h.y += h.vy * dt;
      cx.globalAlpha = Math.min(1, h.life / 0.6); cx.fillStyle = h.c;
      cx.save(); cx.translate(h.x, h.y); cx.rotate(h.rot); heartPath(0, 0, h.r); cx.fill(); cx.restore();
    }
  }

  // ---------------- Cinnamon steam (the closest a TV gets to Christmas smells) ----------------
  function stepSteam(dt) {
    for (var i = steam.length - 1; i >= 0; i--) {
      var s = steam[i]; s.t += dt; s.y -= 22 * U * dt;
      if (s.t > s.life) { steam.splice(i, 1); continue; }
      var k = s.t / s.life, fade = Math.sin(k * Math.PI);
      // a soft column of puffs that curls as it rises and spreads out
      for (var j = 0; j < 7; j++) {
        var yy = s.y - j * 16 * U, xx = s.x + Math.sin(s.t * 1.1 + j * 0.7 + s.ph) * (6 + j * 4) * U, r = (10 + j * 5 + k * 10) * U;
        var g = cx.createRadialGradient(xx, yy, 0, xx, yy, r);
        g.addColorStop(0, s.c); g.addColorStop(1, "rgba(255,230,200,0)");
        cx.globalAlpha = fade * 0.13 * (1 - j / 9); cx.fillStyle = g;
        cx.beginPath(); cx.arc(xx, yy, r, 0, 6.283); cx.fill();
      }
    }
  }

  // ---------------- New Year's Eve ball ----------------
  function nyClock() {
    var now = Date.now();
    if (forced === "newyear" && Date.now() < forcedUntil) {   // preview: a 16-second drop
      var el = (now - previewStart) / 1000;
      return { left: 16 - el, since: el - 16, year: new Date().getFullYear() + 1, preview: true };
    }
    var d = new Date(), y = d.getFullYear();
    if (d.getMonth() === 11 && d.getDate() === 31) { var mid = new Date(y + 1, 0, 1).getTime(); return { left: (mid - now) / 1000, since: -1, year: y + 1 }; }
    if (d.getMonth() === 0 && d.getDate() === 1) { var start = new Date(y, 0, 1).getTime(); return { left: -1, since: (now - start) / 1000, year: y }; }
    return null;
  }
  function drawBall(x, y, r, glow) {
    var g = cx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "#bfe3ff"); g.addColorStop(0.7, "#7aa7ff"); g.addColorStop(1, "#3b4fb8");
    if (glow) { var h = cx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6); h.addColorStop(0, "rgba(160,200,255,.5)"); h.addColorStop(1, "rgba(160,200,255,0)"); cx.globalAlpha = 1; cx.fillStyle = h; cx.beginPath(); cx.arc(x, y, r * 2.6, 0, 6.283); cx.fill(); }
    cx.globalAlpha = 1; cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill();
    cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.clip();                          // crystal facets
    cx.strokeStyle = "rgba(255,255,255,.35)"; cx.lineWidth = Math.max(1, r * 0.03);
    for (var i = -4; i <= 4; i++) { cx.beginPath(); cx.ellipse(x, y, Math.abs(r * Math.cos(i * 0.36)), r, 0, 0, 6.283); cx.stroke(); cx.beginPath(); cx.moveTo(x - r, y + i * r * 0.24); cx.lineTo(x + r, y + i * r * 0.24); cx.stroke(); }
    cx.restore();
    for (var k = 0; k < 4; k++) { var a = Math.random() * 6.283, rr = Math.random() * r; cx.globalAlpha = Math.random(); cx.fillStyle = "#fff"; cx.beginPath(); cx.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, Math.max(1, r * 0.03), 0, 6.283); cx.fill(); }
  }
  function drawNewYear(dt) {
    var c = nyClock(); if (!c) return false;
    var big = c.left > 0 && c.left <= 60, party = c.since >= 0 && c.since < 150;
    if (!big && c.left > 0) {                                                                  // all day on the 31st: a small ball and hours to go
      var x = W * 0.5, y = 60 * U;
      cx.globalAlpha = 0.85; cx.fillStyle = "rgba(255,255,255,.35)"; cx.fillRect(x - 1 * U, y - 24 * U, 2 * U, 50 * U);
      drawBall(x, y - 18 * U, 11 * U, false);
      var h = Math.floor(c.left / 3600), m = Math.floor((c.left % 3600) / 60);
      cx.globalAlpha = 0.85; cx.fillStyle = "#fff"; cx.font = "600 " + 13 * U + "px " + font(); cx.textAlign = "center";
      cx.fillText(c.year + " in " + (h ? h + "h " : "") + m + "m", x, y + 46 * U);
      return false;
    }
    if (big) {
      var k = 1 - c.left / 60, poleTop = H * 0.12, poleBot = H * 0.7, x2 = W * 0.5;
      if (c.preview) k = Math.min(1, (16 - c.left) / 16);
      cx.globalAlpha = 0.6; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
      cx.globalAlpha = 0.5; cx.fillStyle = "rgba(255,255,255,.4)"; cx.fillRect(x2 - 3 * U, poleTop, 6 * U, poleBot - poleTop + 40 * U);
      drawBall(x2, poleTop + (poleBot - poleTop) * k, 46 * U, true);
      cx.textAlign = "center"; cx.fillStyle = "#fff";
      if (c.left <= 10) { cx.globalAlpha = 1; cx.font = "200 " + 190 * U + "px " + font(); cx.fillText(Math.ceil(c.left), W * 0.75, H * 0.62); }
      cx.globalAlpha = 0.85; cx.font = "500 " + 30 * U + "px " + font(); cx.fillText(c.left <= 10 ? "Count it down together!" : "Almost " + c.year + "…", x2, H * 0.9);
      return true;
    }
    if (party) {
      var key = c.year + (c.preview ? "p" + previewStart : "");
      if (!celebrated[key]) { celebrated[key] = true; for (var i = 0; i < 4; i++) setTimeout(function () { launch(); }, i * 350); pop(true); for (var j = 0; j < 80; j++) parts.push(spawn("confetti", true)); }
      if (c.since < 20) {
        var fadeA = Math.min(1, (20 - c.since) / 3);
        cx.globalAlpha = 0.55 * fadeA; cx.fillStyle = "#000"; cx.fillRect(0, 0, W, H);
        cx.globalAlpha = fadeA; cx.textAlign = "center"; cx.fillStyle = "#fff";
        cx.font = "italic 400 " + 92 * U + "px " + serif(); cx.fillText("Happy New Year!", W / 2, H * 0.46);
        cx.font = "200 " + 64 * U + "px " + font(); cx.fillText(String(c.year), W / 2, H * 0.58);
      }
      if (Math.random() < dt * (c.since < 60 ? 1.6 : 0.5)) launch();
      return c.since < 20;
    }
    return false;
  }
  function font() { return getComputedStyle(document.body).fontFamily || "sans-serif"; }
  function serif() { return getComputedStyle(document.documentElement).getPropertyValue("--serif") || "serif"; }

  // ---------------- Loop ----------------
  function resize() {
    var scale = Math.min(window.devicePixelRatio || 1, 1.5);
    W = cv.width = Math.round(innerWidth * scale); H = cv.height = Math.round(innerHeight * scale);
    U = W / 1920 * 1.6;   // drawing unit tuned on a 1080p TV
  }
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (ts - (lastT || ts)) / 1000); lastT = ts;
    // If the TV struggles to keep up, use half the particles (and come back up if it recovers).
    avgDt = avgDt * 0.98 + dt * 0.02;
    if (!slow && avgDt > 0.04) slow = true; else if (slow && avgDt < 0.025) slow = false;
    cx.clearRect(0, 0, W, H);
    var on = !opts.fxOn || opts.fxOn();
    var party = Date.now() < partyUntil;
    if (party && Math.random() < dt * 0.8) launch();
    if (party && !on) { stepRockets(dt); stepSparks(dt); for (var q = parts.length - 1; q >= 0; q--) { if (!stepPart(parts[q], dt)) parts.splice(q, 1); else drawPart(parts[q]); } cv.style.zIndex = 50; cv.style.opacity = 1; return; }
    if (!on && !forced) { parts.length = 0; sparks.length = 0; hearts.length = 0; rockets.length = 0; steam.length = 0; sleigh = null; bats = []; return; }
    if (opts.quiet && opts.quiet() && !forced) { parts.length = 0; sparks.length = 0; steam.length = 0; sleigh = null; bats = []; return; }
    var th = theme(), T = THEMES[th], mode = opts.getMode ? opts.getMode() : "home", idle = mode === "ambient";
    var calm = ["games", "setup", "idleset", "drawer", "sheet"].indexOf(mode) >= 0;
    cv.style.opacity = calm ? 0.45 : 1;

    // falling / rising particles for the theme
    var night = new Date().getHours() >= 18 || new Date().getHours() < 6;
    var target = Math.round(T.count * (slow ? 0.5 : 1) * (idle ? 1.3 : 1) * (T.particle === "firefly" ? (night ? 1.4 : 0.6) : 1));
    while (parts.filter(function (p) { return p.kind === T.particle; }).length < target && Math.random() < 0.3) parts.push(spawn(T.particle, parts.length < 4));
    for (var i = parts.length - 1; i >= 0; i--) { if (!stepPart(parts[i], dt)) parts.splice(i, 1); else drawPart(parts[i]); }

    var now = Date.now();
    if (th === "christmas") {
      if (!sleigh && now > nextSleigh) { if (nextSleigh) startSleigh(); nextSleigh = now + (idle ? 45000 : 75000) * (0.8 + Math.random() * 0.4); }
      if (now > nextSteam && !slow) { nextSteam = now + 1400 + Math.random() * 1800; steam.push({ x: W * (0.05 + Math.random() * 0.9), y: H + 10 * U, t: 0, life: 7, ph: Math.random() * 6, c: pick(["#ffe2c2", "#fff1de", "#ffd8b0"]) }); }
      stepSteam(dt);
    }
    if (th === "halloween" && now > nextBat) { nextBat = now + (idle ? 7000 : 11000) * (0.7 + Math.random() * 0.6); for (var b = 0; b < 1 + Math.floor(Math.random() * 3); b++) bats.push({ x: -40 * U - b * 50 * U, y: H * (0.1 + Math.random() * 0.4), vx: (140 + Math.random() * 60) * U, t: Math.random() * 3, s: (1.8 + Math.random() * 1.2) * U }); }
    if (bats.length) bats = bats.filter(function (b) { cx.globalAlpha = 1; return drawBat(b, dt); });
    if (th === "july4" && now > nextRocket) { nextRocket = now + (night || idle ? 2600 : 9000) * (0.6 + Math.random() * 0.8); launch(); if (night && Math.random() < 0.4) launch(); }

    var dropping = th === "newyear" && drawNewYear(dt);
    stepRockets(dt); stepSparks(dt);
    if (sleigh) drawSleigh(dt);
    stepHearts(dt);
    cv.style.zIndex = dropping ? 90 : party ? 50 : 45;
    if (party) cv.style.opacity = 1;
    cx.globalAlpha = 1;
  }

  window.Seasons = {
    THEMES: THEMES, PREVIEWS: PREVIEWS,
    start: function (o) {
      opts = o || {};
      cv = document.createElement("canvas");
      cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45;transition:opacity .6s";
      document.body.appendChild(cv); cx = cv.getContext("2d");
      resize(); window.addEventListener("resize", resize);
      nextSleigh = Date.now() + 20000;            // first sleigh about 20 seconds after the screen opens
      requestAnimationFrame(frame);
    },
    current: function () { return theme(); },
    currentName: function () { return THEMES[theme()].name; },
    /** Show a holiday now for 40 seconds, whatever the date. */
    preview: function (id) {
      forced = id; forcedUntil = Date.now() + 40000; previewStart = Date.now();
      parts.length = 0; sparks.length = 0; rockets.length = 0; bats = []; steam.length = 0;
      if (id === "christmas") { sleigh = null; startSleigh(); nextSleigh = Date.now() + 30000; }
      if (id === "halloween") nextBat = 0;
      if (id === "july4") { nextRocket = 0; launch(); }
      if (id === "valentine") heartBurst();
    },
    stopPreview: function () { forced = null; },
    /** Confetti and fireworks for birthdays and game night winners, whatever the season. */
    celebrate: function () {
      partyUntil = Date.now() + 25000;
      for (var i = 0; i < 90; i++) parts.push(spawn("confetti", i < 30));
      for (var j = 0; j < 4; j++) setTimeout(function () { launch(); }, j * 400);
    },
    /** Called on every remote press. */
    onKey: function () {
      if (opts.fxOn && !opts.fxOn() && !forced) return;
      if (theme() === "valentine") heartBurst();
    },
    _themeFor: themeFor
  };
})();
