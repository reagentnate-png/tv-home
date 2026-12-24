/* Santa tracker for TV Home. Santa follows midnight around the world on Christmas Eve:
 * from the North Pole to the Pacific just west of the date line, New Zealand and Australia,
 * Japan and Asia, Africa and Europe, then the Americas, and home again.
 * The route and timing here are our own, worked out from each city's time zone; for the
 * official tracker, the button opens NORAD's site (noradsanta.org). */
(function () {
  "use strict";

  // Very simplified coastlines [lon, lat], only for a dotted world map.
  var LAND = [
    [[-168,66],[-162,70],[-140,70],[-120,72],[-95,72],[-80,74],[-62,66],[-55,52],[-66,45],[-70,41],[-76,35],[-81,31],[-80,25],[-82,28],[-90,30],[-97,27],[-97,22],[-92,18],[-87,21],[-88,16],[-83,10],[-78,8],[-80,9],[-85,12],[-92,15],[-105,20],[-110,24],[-112,30],[-117,32],[-124,40],[-124,48],[-130,55],[-140,60],[-152,58],[-160,58],[-165,62]],
    [[-73,78],[-60,82],[-30,83],[-20,75],[-22,70],[-40,62],[-50,64],[-58,72]],
    [[-80,9],[-75,11],[-62,10],[-50,1],[-35,-5],[-39,-15],[-48,-26],[-58,-38],[-65,-45],[-68,-55],[-74,-50],[-73,-38],[-71,-18],[-80,-4]],
    [[-10,36],[-9,43],[-2,47],[-5,48],[2,51],[8,54],[10,58],[5,62],[15,69],[28,71],[40,67],[60,70],[80,73],[100,77],[115,73],[140,72],[160,70],[180,68],[180,65],[170,60],[160,58],[156,51],[142,47],[135,43],[130,35],[122,31],[120,24],[110,20],[108,12],[105,9],[100,13],[98,8],[100,4],[104,1],[98,16],[94,17],[90,22],[80,15],[77,8],[73,20],[67,24],[57,25],[56,22],[52,17],[44,12],[42,15],[35,28],[33,31],[35,36],[27,36],[26,40],[23,36],[20,40],[15,37],[16,41],[12,44],[13,45],[8,44],[3,42],[-1,37],[-5,36]],
    [[-17,21],[-10,30],[-6,36],[10,37],[11,33],[20,32],[32,31],[35,28],[43,12],[51,12],[42,-1],[40,-10],[35,-24],[27,-34],[18,-34],[12,-17],[9,-1],[9,4],[-8,4],[-17,14]],
    [[114,-22],[122,-18],[131,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[131,-31],[115,-34]],
    [[-5,50],[1,51],[2,53],[-2,57],[-6,58],[-5,55],[-3,54],[-5,52]], [[-10,52],[-6,52],[-6,55],[-10,54]],
    [[130,31],[135,34],[140,35],[142,40],[141,45],[139,42],[136,37],[131,34]],
    [[173,-34],[178,-38],[175,-41],[171,-44],[167,-46],[172,-41]],
    [[95,5],[106,-6],[102,-3]], [[109,1],[117,7],[119,1],[116,-4],[110,-3]], [[131,-1],[141,-3],[150,-10],[142,-9],[138,-8]],
    [[44,-25],[47,-25],[50,-15],[49,-12],[44,-16]], [[-24,65],[-14,66],[-14,64],[-22,63]], [[120,18],[122,18],[126,7],[122,7]]
  ];

  // [city, country/region, lon, lat, UTC offset on Christmas Eve]
  var STOPS = [
    ["Kiritimati", "Kiribati", -157.4, 1.9, 14], ["Nuku'alofa", "Tonga", -175.2, -21.1, 13], ["Auckland", "New Zealand", 174.8, -36.8, 13],
    ["Suva", "Fiji", 178.4, -18.1, 12], ["Sydney", "Australia", 151.2, -33.9, 11], ["Brisbane", "Australia", 153.0, -27.5, 10],
    ["Tokyo", "Japan", 139.7, 35.7, 9], ["Seoul", "South Korea", 127.0, 37.6, 9], ["Manila", "Philippines", 121.0, 14.6, 8],
    ["Beijing", "China", 116.4, 39.9, 8], ["Jakarta", "Indonesia", 106.8, -6.2, 7], ["Bangkok", "Thailand", 100.5, 13.8, 7],
    ["Dhaka", "Bangladesh", 90.4, 23.8, 6], ["New Delhi", "India", 77.2, 28.6, 5.5], ["Dubai", "United Arab Emirates", 55.3, 25.2, 4],
    ["Nairobi", "Kenya", 36.8, -1.3, 3], ["Moscow", "Russia", 37.6, 55.8, 3], ["Johannesburg", "South Africa", 28.0, -26.2, 2],
    ["Cairo", "Egypt", 31.2, 30.0, 2], ["Athens", "Greece", 23.7, 38.0, 2], ["Berlin", "Germany", 13.4, 52.5, 1],
    ["Rome", "Italy", 12.5, 41.9, 1], ["Paris", "France", 2.35, 48.85, 1], ["London", "England", -0.1, 51.5, 0],
    ["Dublin", "Ireland", -6.3, 53.3, 0], ["Reykjavík", "Iceland", -21.9, 64.1, 0], ["Azores", "Portugal", -25.7, 37.7, -1],
    ["Rio de Janeiro", "Brazil", -43.2, -22.9, -3], ["Buenos Aires", "Argentina", -58.4, -34.6, -3], ["Halifax", "Canada", -63.6, 44.6, -4],
    ["New York", "New York", -74.0, 40.7, -5], ["Toronto", "Canada", -79.4, 43.7, -5], ["Detroit", "Michigan", -83.05, 42.33, -5],
    ["Chicago", "Illinois", -87.6, 41.9, -6], ["Mexico City", "Mexico", -99.1, 19.4, -6], ["Denver", "Colorado", -105.0, 39.7, -7],
    ["Los Angeles", "California", -118.2, 34.0, -8], ["Anchorage", "Alaska", -149.9, 61.2, -9], ["Honolulu", "Hawaii", -157.9, 21.3, -10],
    ["Pago Pago", "American Samoa", -170.7, -14.3, -11]
  ];
  var HOME_CITY = "Detroit";

  // ---------------- The route in time ----------------
  function route(year) {
    // Arrive near local midnight; cities that share a time zone are spread across the hour, east to west.
    var midnightUTC = Date.UTC(year, 11, 25, 0, 0, 0), legs = [];
    var groups = {};
    STOPS.forEach(function (s) { (groups[s[4]] = groups[s[4]] || []).push(s); });
    STOPS.forEach(function (s) {
      var g = groups[s[4]], j = g.indexOf(s);
      legs.push({ name: s[0], where: s[1], lon: s[2], lat: s[3], t: midnightUTC - s[4] * 3600e3 - 15 * 60e3 + j * (45 * 60e3 / g.length) });
    });
    var first = legs[0].t, last = legs[legs.length - 1].t;
    legs.unshift({ name: "the North Pole", where: "Santa's village", lon: -150, lat: 88, t: first - 70 * 60e3, pole: true });
    legs.push({ name: "the North Pole", where: "home again", lon: -165, lat: 88, t: last + 75 * 60e3, pole: true });
    return legs;
  }
  function state(now) {
    now = now || Date.now();
    var d = new Date(now), y = d.getFullYear();
    if (d.getMonth() === 0) y -= 1;                                // early January: last year's trip
    var legs = route(y), start = legs[0].t, end = legs[legs.length - 1].t;
    var homeLeg = legs.filter(function (l) { return l.name === HOME_CITY; })[0];
    if (now < start) return { phase: "before", legs: legs, start: start, home: homeLeg, year: y };
    if (now >= end) return { phase: "after", legs: legs, home: homeLeg, year: y };
    for (var i = 0; i < legs.length - 1; i++) {
      if (now >= legs[i].t && now < legs[i + 1].t) {
        var a = legs[i], b = legs[i + 1], k = (now - a.t) / (b.t - a.t);
        var la = a.lon, lb = b.lon; if (lb - la > 180) lb -= 360; else if (la - lb > 180) lb += 360;
        var stay = k < 0.25 ? 0 : (k - 0.25) / 0.75;               // he stops a moment, then flies on
        var lon = la + (lb - la) * stay; if (lon < -180) lon += 360; if (lon > 180) lon -= 360;
        var done = i / (legs.length - 2);                          // share of the trip so far
        return { phase: "flying", legs: legs, i: i, at: a, next: b, lon: lon, lat: a.lat + (b.lat - a.lat) * stay, stopped: k < 0.25,
                 gifts: Math.floor(Math.min(1, Math.max(0, done + (1 / (legs.length - 2)) * k)) * 7.9e9), home: homeLeg, year: y };
      }
    }
    return { phase: "after", legs: legs, home: homeLeg, year: y };
  }
  function dur(ms) {
    var m = Math.max(0, Math.round(ms / 60e3)), h = Math.floor(m / 60); m %= 60;
    return h ? h + "h " + m + "m" : m + " min";
  }
  function fmt(n) { return n.toLocaleString("en-US"); }

  /** One line for the home screen, or null when Santa isn't flying soon. */
  function chipText(now) {
    var s = state(now), d = new Date(now || Date.now());
    if (s.phase === "before") { var wait = s.start - (now || Date.now()); return wait < 30 * 3600e3 ? "Santa takes off in " + dur(wait) : null; }
    if (s.phase === "after") return d.getMonth() === 11 && d.getDate() === 25 ? "Santa's home. Merry Christmas!" : null;
    var where = s.stopped ? "over " + s.at.name : "heading to " + s.next.name;
    var toHome = s.home.t - (now || Date.now());
    return "Santa is " + where + (toHome > 0 ? " · " + HOME_CITY + " in " + dur(toHome) : " · he's been to " + HOME_CITY + "!");
  }

  // ---------------- Drawing ----------------
  var dotsCache = null;
  function inPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function landDots() {
    if (dotsCache) return dotsCache;
    var out = [];
    for (var lat = 82; lat >= -56; lat -= 2.2) for (var lon = -180; lon < 180; lon += 2.2) {
      for (var p = 0; p < LAND.length; p++) if (inPoly(lon, lat, LAND[p])) { out.push([lon, lat]); break; }
    }
    return (dotsCache = out);
  }
  function mount(host, opts) {
    opts = opts || {};
    var cv = document.createElement("canvas"); cv.className = "santa-cv"; host.appendChild(cv);
    var cx = cv.getContext("2d"), W, H, raf = 0, alive = true, last = 0, trail = [], map = null;
    function size() { var s = Math.min(window.devicePixelRatio || 1, 1.5); W = cv.width = Math.round(host.clientWidth * s); H = cv.height = Math.round(host.clientHeight * s); map = null; }
    function proj(lon, lat) { var mx = W * 0.05, mw = W * 0.9, top = H * 0.17, mh = H * 0.62; return [mx + (lon + 180) / 360 * mw, top + (82 - lat) / 138 * mh]; }
    function drawMap() {
      map = document.createElement("canvas"); map.width = W; map.height = H;
      var m = map.getContext("2d"), r = Math.max(1.2, W / 900);
      m.fillStyle = "rgba(160,190,255,.32)";
      landDots().forEach(function (d) { var p = proj(d[0], d[1]); m.beginPath(); m.arc(p[0], p[1], r, 0, 6.283); m.fill(); });
      STOPS.forEach(function (s) { var p = proj(s[2], s[3]); m.fillStyle = s[0] === HOME_CITY ? "#ffd166" : "rgba(255,255,255,.55)"; m.beginPath(); m.arc(p[0], p[1], s[0] === HOME_CITY ? r * 2.6 : r * 1.4, 0, 6.283); m.fill(); });
      var hp = STOPS.filter(function (s) { return s[0] === HOME_CITY; })[0], h = proj(hp[2], hp[3]);
      m.fillStyle = "#ffd166"; m.font = "600 " + Math.round(H * 0.022) + "px sans-serif"; m.textAlign = "left"; m.fillText("Home", h[0] + r * 4, h[1] + r * 2);
    }
    function sleigh(x, y, s, t) {
      cx.save(); cx.translate(x, y); cx.scale(s, s);
      var g = cx.createRadialGradient(0, 0, 2, 0, 0, 34); g.addColorStop(0, "rgba(255,80,80,.55)"); g.addColorStop(1, "rgba(255,80,80,0)");
      cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 34, 0, 6.283); cx.fill();
      cx.fillStyle = "#d62f2f"; cx.beginPath(); cx.moveTo(-14, -6); cx.lineTo(10, -6); cx.quadraticCurveTo(16, -6, 15, -12); cx.quadraticCurveTo(20, -4, 16, 3); cx.lineTo(-14, 3); cx.closePath(); cx.fill();
      cx.strokeStyle = "#f4d58d"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-16, 7); cx.lineTo(14, 7); cx.quadraticCurveTo(20, 7, 19, 1); cx.stroke();
      cx.fillStyle = "#fff4e0"; for (var i = 0; i < 3; i++) { cx.beginPath(); cx.ellipse(26 + i * 11, -4 + Math.sin(t * 8 + i) * 1.5, 4.5, 2.6, 0, 0, 6.283); cx.fill(); }
      cx.fillStyle = "#ff4040"; cx.beginPath(); cx.arc(52, -6, 2.4, 0, 6.283); cx.fill();
      cx.restore();
    }
    function frame(ts) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (ts - last < 66) return;                                   // ~15 frames a second is plenty for a map
      last = ts;
      if (!map || cv.width !== Math.round(host.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5))) { size(); drawMap(); }
      var now = Date.now(), s = state(now), t = ts / 1000;
      cx.clearRect(0, 0, W, H);
      cx.drawImage(map, 0, 0);
      if (s.phase === "flying") {
        // Path so far
        cx.strokeStyle = "rgba(255,209,102,.5)"; cx.lineWidth = Math.max(1.5, W / 700); cx.setLineDash([W / 260, W / 220]);
        cx.beginPath();
        for (var i = 1; i <= s.i; i++) {
          var a = proj(s.legs[i].lon, s.legs[i].lat), b = i < s.i ? proj(s.legs[i + 1].lon, s.legs[i + 1].lat) : proj(s.lon, s.lat);
          if (Math.abs(a[0] - b[0]) > W * 0.5) continue;              // don't draw across the date line
          cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]);
        }
        cx.stroke(); cx.setLineDash([]);
        var p = proj(s.lon, s.lat);
        sleigh(p[0], p[1], W / 1500, t);
      }
      if (opts.onTick) opts.onTick(s);
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { alive = false; cancelAnimationFrame(raf); if (cv.parentNode) cv.parentNode.removeChild(cv); } };
  }

  // ---------------- The tracker screen ----------------
  var layer = null, scene = null, onExit = null, focusBtn = 0;
  function css() {
    if (document.getElementById("santa-css")) return;
    var st = document.createElement("style"); st.id = "santa-css";
    st.textContent = [
      ".santa{position:fixed;inset:0;z-index:36;background:radial-gradient(120% 100% at 50% 0%,#14233f,#060a16 70%);color:var(--ink);opacity:0;transition:opacity .5s}",
      ".santa.on{opacity:1}",
      ".santa-cv{position:absolute;inset:0;width:100%;height:100%}",
      ".santa .hd{position:absolute;left:calc(var(--u)*5);right:calc(var(--u)*5);top:calc(var(--u)*3);display:flex;justify-content:space-between;align-items:flex-start;z-index:2}",
      ".santa h2{font-family:var(--serif);font-weight:400;font-size:calc(var(--u)*3.2);margin:0}",
      ".santa .now{font-size:calc(var(--u)*1.7);margin-top:calc(var(--u)*.5);color:var(--ink)}",
      ".santa .sub{font-size:calc(var(--u)*1.2);color:var(--soft);margin-top:calc(var(--u)*.3)}",
      ".santa .stats{text-align:right}",
      ".santa .big{font-size:calc(var(--u)*2.6);font-weight:600;font-variant-numeric:tabular-nums}",
      ".santa .lbl{font-size:calc(var(--u)*1);letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}",
      ".santa .ft{position:absolute;left:calc(var(--u)*5);right:calc(var(--u)*5);bottom:calc(var(--u)*3);display:flex;gap:calc(var(--u)*1.4);align-items:center;z-index:2}",
      ".santa .btn{font-size:calc(var(--u)*1.25);font-weight:600;padding:calc(var(--u)*.8) calc(var(--u)*1.8);border-radius:999px;background:rgba(255,255,255,.1);color:var(--soft)}",
      ".santa .btn.focus{background:var(--ink);color:#120c1c}",
      ".santa .note{margin-left:auto;font-size:calc(var(--u)*1.05);color:var(--faint);max-width:calc(var(--u)*46);text-align:right}",
      ".santa .bed{color:#ffd166}",
      ".ambient.santa-scene .show,.ambient.santa-scene .wrap,.ambient.santa-scene .sky2,.ambient.santa-scene .memo{display:none!important}",
      ".ambient.santa-scene .corner{display:block!important;z-index:3}",
      ".ambient .santa-info{position:absolute;left:calc(var(--u)*5);top:calc(var(--u)*3.4);z-index:3}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function describe(s) {
    var now = Date.now();
    if (s.phase === "before") {
      var d = new Date(now);
      if (d.getMonth() === 11 && d.getDate() >= 23) return { now: "Santa takes off from the North Pole in " + dur(s.start - now), sub: "The elves are loading the sleigh and the reindeer are warming up." };
      var days = Math.ceil((s.start - now) / 864e5);
      return { now: days + (days === 1 ? " day" : " days") + " until Santa's flight", sub: "He leaves the North Pole on Christmas Eve." };
    }
    if (s.phase === "after") return { now: "Santa's back at the North Pole", sub: "Every stocking is filled. Merry Christmas!" };
    var toHome = s.home.t - now;
    return {
      now: s.at.pole ? "Santa just left the North Pole!" : s.stopped ? "Santa is in " + s.at.name + ", " + s.at.where : "Santa is flying to " + s.next.name + ", " + s.next.where,
      sub: (s.next.pole ? "After this, he heads home to the North Pole." : "Next stop: " + s.next.name + " in " + dur(s.next.t - now) + ".") + (toHome > 0 ? "  He reaches " + HOME_CITY + " in about " + dur(toHome) + "." : "  He's already been to " + HOME_CITY + "!"),
      bed: toHome > 0 && toHome < 4 * 3600e3 && new Date(now).getHours() >= 20 ? "Santa only stops at houses where everyone's asleep. Bedtime soon!" : ""
    };
  }
  function open(exit, api) {
    css(); onExit = exit; focusBtn = 0;
    layer = document.createElement("div"); layer.className = "santa";
    layer.innerHTML = '<div class="hd"><div><h2>Santa Tracker</h2><div class="now"></div><div class="sub"></div><div class="sub bed"></div></div>' +
      '<div class="stats"><div class="lbl">Gifts delivered</div><div class="big gifts">0</div><div class="lbl" style="margin-top:calc(var(--u)*1)">To ' + HOME_CITY + '</div><div class="big eta">–</div></div></div>' +
      '<div class="ft"><div class="btn">Back home</div><div class="btn">Open NORAD Tracks Santa</div><div class="note">Our tracker follows midnight around the world. For the official one, NORAD tracks Santa at noradsanta.org.</div></div>';
    document.body.appendChild(layer);
    requestAnimationFrame(function () { layer.classList.add("on"); });
    var nowEl = layer.querySelector(".now"), subEl = layer.querySelectorAll(".sub")[0], bedEl = layer.querySelector(".bed"), giftsEl = layer.querySelector(".gifts"), etaEl = layer.querySelector(".eta");
    scene = mount(layer, { onTick: function (s) {
      var d = describe(s); nowEl.textContent = d.now; subEl.textContent = d.sub; bedEl.textContent = d.bed || "";
      giftsEl.textContent = s.phase === "flying" ? fmt(s.gifts) : s.phase === "after" ? fmt(7.9e9) : "0";
      var toHome = s.home.t - Date.now();
      etaEl.textContent = s.phase === "after" || toHome <= 0 ? "Delivered ✓" : dur(toHome);
    } });
    layer._api = api;
    mark();
  }
  function mark() { var b = layer.querySelectorAll(".btn"); for (var i = 0; i < b.length; i++) b[i].classList.toggle("focus", i === focusBtn); }
  function close() { if (scene) scene.stop(); scene = null; if (layer) { var l = layer; l.classList.remove("on"); setTimeout(function () { l.remove(); }, 500); } layer = null; if (onExit) onExit(); }
  function key(k) {
    if (!layer) return false;
    if (k === "back" || k === "menu") { close(); return true; }
    if (k === "left") focusBtn = 0; else if (k === "right") focusBtn = 1;
    else if (k === "ok") { if (focusBtn === 0) { close(); return true; } var api = layer._api; if (api && api.openUrl) api.openUrl("https://www.noradsanta.org"); }
    mark(); return true;
  }

  // Christmas Eve idle screen: the map with Santa's position.
  var idleScene = null;
  function mountIdle(host) {
    css(); unmountIdle();
    var info = document.createElement("div"); info.className = "santa-info";
    info.innerHTML = '<div class="lbl" style="font-size:calc(var(--u)*1.1);letter-spacing:.14em;text-transform:uppercase;color:var(--soft)">Santa tracker</div><div class="now" style="font-family:var(--serif);font-size:calc(var(--u)*2.6);margin-top:calc(var(--u)*.4)"></div><div class="sub" style="font-size:calc(var(--u)*1.3);color:var(--soft);margin-top:calc(var(--u)*.4)"></div>';
    host.appendChild(info);
    var m = mount(host, { onTick: function (s) { var d = describe(s); info.querySelector(".now").textContent = d.now; info.querySelector(".sub").textContent = d.bed || d.sub; } });
    idleScene = { stop: function () { m.stop(); info.remove(); } };
  }
  function unmountIdle() { if (idleScene) idleScene.stop(); idleScene = null; }

  window.SantaTracker = {
    open: open, key: key, close: close, isOpen: function () { return !!layer; },
    chip: chipText,
    /** True from the evening before takeoff until he's home, so Christmas Eve idle screens show the map. */
    season: function (now) { var s = state(now); now = now || Date.now(); return s.phase === "flying" || (s.phase === "before" && s.start - now < 20 * 3600e3); },
    flying: function (now) { return state(now).phase === "flying"; },
    showInDock: function () { var d = new Date(); return d.getMonth() === 11 && d.getDate() <= 25; },
    mountIdle: mountIdle, unmountIdle: unmountIdle,
    _state: state
  };
})();
