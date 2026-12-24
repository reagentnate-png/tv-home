/* Music for the idle screen: built-in gentle tones (no internet needed) or a SomaFM radio station.
 * SomaFM is listener-supported internet radio: https://somafm.com */
(function () {
  "use strict";

  var STATIONS = [
    { id: "off", name: "Off", sub: "Quiet idle screen" },
    { id: "tones", name: "Gentle tones", sub: "Soft chords made right on the TV, no internet needed" },
    { id: "christmas", name: "Christmas Lounge", sub: "Chilled holiday music · SomaFM", url: "https://ice1.somafm.com/christmas-128-mp3", season: [11, 12] },
    { id: "groovesalad", name: "Groove Salad", sub: "Ambient and downtempo grooves · SomaFM", url: "https://ice1.somafm.com/groovesalad-128-mp3" },
    { id: "lush", name: "Lush", sub: "Mellow vocals, mostly female · SomaFM", url: "https://ice1.somafm.com/lush-128-mp3" },
    { id: "folkfwd", name: "Folk Forward", sub: "Indie folk and acoustic · SomaFM", url: "https://ice1.somafm.com/folkfwd-128-mp3" },
    { id: "bootliquor", name: "Boot Liquor", sub: "Americana and roots · SomaFM", url: "https://ice1.somafm.com/bootliquor-128-mp3" },
    { id: "secretagent", name: "Secret Agent", sub: "Lounge and spy-movie cool · SomaFM", url: "https://ice1.somafm.com/secretagent-128-mp3" },
    { id: "dronezone", name: "Drone Zone", sub: "Slow, spacey ambient · SomaFM", url: "https://ice1.somafm.com/dronezone-128-mp3" },
    { id: "indiepop", name: "Indie Pop Rocks!", sub: "Upbeat indie pop, used for game night · SomaFM", url: "https://ice1.somafm.com/indiepop-128-mp3" }
  ];

  var audio = null, fadeTimer = null, current = "off", target = 0.35, onError = null;
  var ctx = null, tones = null;

  function station(id) { for (var i = 0; i < STATIONS.length; i++) if (STATIONS[i].id === id) return STATIONS[i]; return STATIONS[0]; }

  function fadeTo(getVol, setVol, to, ms, done) {
    clearInterval(fadeTimer);
    var from = getVol(), steps = Math.max(1, Math.round(ms / 50)), n = 0;
    fadeTimer = setInterval(function () {
      n++; setVol(from + (to - from) * (n / steps));
      if (n >= steps) { clearInterval(fadeTimer); if (done) done(); }
    }, 50);
  }

  // ---------- Radio ----------
  function playStream(st) {
    audio = new Audio();
    audio.preload = "none";
    audio.volume = 0;
    audio.src = st.url;
    audio.onerror = function () {
      if (current !== st.id) return;
      if (onError) onError(st.name + " isn't reachable right now, playing Gentle tones instead.");
      stopNow(); current = "tones"; playTones();
    };
    var p = audio.play();
    if (p && p.catch) p.catch(function () { if (audio) audio.onerror(); });
    fadeTo(function () { return audio ? audio.volume : 0; }, function (v) { if (audio) audio.volume = Math.max(0, Math.min(1, v)); }, target, 4000);
  }

  // ---------- Gentle tones: slow chords with a soft bell now and then ----------
  var CHORDS = [   // Cmaj9, Am9, Fmaj7, G6/9 — warm, never resolving too hard
    [48, 55, 64, 67, 71, 74], [45, 52, 60, 64, 67, 71], [41, 53, 57, 60, 64, 69], [43, 50, 57, 59, 64, 69]
  ];
  var BELLS = [72, 74, 76, 79, 81, 84];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function playTones() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.resume) ctx.resume();
    var master = ctx.createGain(); master.gain.value = 0;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800; lp.Q.value = 0.3;
    var verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 3.5);
    var dry = ctx.createGain(); dry.gain.value = 0.55;
    var wet = ctx.createGain(); wet.gain.value = 0.6;
    lp.connect(dry); lp.connect(verb); verb.connect(wet); dry.connect(master); wet.connect(master); master.connect(ctx.destination);
    var t = { master: master, input: lp, timers: [], ci: 0 };
    tones = t;
    function chord() {
      if (tones !== t) return;
      var now = ctx.currentTime, notes = CHORDS[t.ci++ % CHORDS.length], len = 9;
      notes.forEach(function (m, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = i === 0 ? "sine" : "triangle";
        o.frequency.value = hz(m);
        o.detune.value = (Math.random() - 0.5) * 8;
        var peak = i === 0 ? 0.11 : 0.045;
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(peak, now + 2.5 + i * 0.15);
        g.gain.setValueAtTime(peak, now + len - 2);
        g.gain.linearRampToValueAtTime(0, now + len + 2.5);
        o.connect(g); g.connect(t.input); o.start(now); o.stop(now + len + 3);
      });
      t.timers.push(setTimeout(chord, len * 1000));
    }
    function bell() {
      if (tones !== t) return;
      var now = ctx.currentTime, m = BELLS[Math.floor(Math.random() * BELLS.length)];
      [1, 2.76].forEach(function (mult, i) {   // a little inharmonic partial makes it bell-like
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = hz(m) * mult;
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(i ? 0.008 : 0.035, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (i ? 1.2 : 4));
        o.connect(g); g.connect(t.input); o.start(now); o.stop(now + 4.2);
      });
      t.timers.push(setTimeout(bell, 2500 + Math.random() * 6000));
    }
    chord(); t.timers.push(setTimeout(bell, 4000));
    fadeTo(function () { return master.gain.value; }, function (v) { master.gain.value = v; }, target * 1.4, 4000);
  }
  function impulse(c, secs) {
    var len = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    return b;
  }

  // ---------- Controls ----------
  function stopNow() {
    clearInterval(fadeTimer);
    if (audio) { audio.onerror = null; try { audio.pause(); } catch (e) {} audio.removeAttribute("src"); try { audio.load(); } catch (e) {} audio = null; }
    if (tones) { tones.timers.forEach(clearTimeout); try { tones.master.disconnect(); } catch (e) {} tones = null; }
  }

  window.Music = {
    STATIONS: STATIONS,
    station: station,
    /** Stations to offer now: seasonal ones only in their months. */
    list: function () {
      var m = new Date().getMonth() + 1;
      return STATIONS.filter(function (s) { return !s.season || s.season.indexOf(m) >= 0; });
    },
    play: function (id, volume, errorCallback) {
      onError = errorCallback || null;
      target = volume == null ? 0.35 : volume;
      if (id === current && (audio || tones)) return;
      stopNow(); current = id;
      var st = station(id);
      if (st.id === "off") return;
      if (st.id === "tones") playTones(); else playStream(st);
    },
    /** Fades out over two seconds, then stops. */
    stop: function () {
      var a = audio, t = tones;
      current = "off";
      if (a) fadeTo(function () { return a.volume; }, function (v) { a.volume = Math.max(0, v); }, 0, 2000, stopNow);
      else if (t) fadeTo(function () { return t.master.gain.value; }, function (v) { t.master.gain.value = Math.max(0, v); }, 0, 2000, stopNow);
    },
    playing: function () { return current; },
    /** Lowers the music while something else (a game melody) plays. */
    duck: function (on) {
      var v = on ? target * 0.12 : target;
      if (audio) audio.volume = Math.max(0, Math.min(1, v));
      if (tones) tones.master.gain.value = v * 1.4;
    }
  };
})();
