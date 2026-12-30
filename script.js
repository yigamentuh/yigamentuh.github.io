// Shared by every page: colour themes, the wavy staff, the copy-email button and the record player.
// Sound only starts when the visitor presses something (browsers require a click first).
(function () {
  // keep the footer's copyright year current
  document.querySelectorAll(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- themes, same three as the hair clip ----------
  const THEMES = [["sea", "Sea Glass"], ["lavender", "Lavender Dream"], ["aero", "Frutiger Aero"]];
  const root = document.documentElement;
  const themeBtn = document.querySelector(".theme-btn");
  let themeIdx = Math.max(0, THEMES.findIndex((t) => t[0] === root.dataset.theme));

  function setTheme(i) {
    themeIdx = (i + THEMES.length) % THEMES.length;
    const [key, name] = THEMES[themeIdx];
    root.dataset.theme = key;
    try { localStorage.setItem("theme", key); } catch (e) { /* private mode, that's fine */ }
    if (themeBtn) {
      themeBtn.querySelector(".theme-name").textContent = name;
      themeBtn.setAttribute("aria-label", "Colour theme: " + name + ". Change theme");
    }
    document.dispatchEvent(new CustomEvent("themechange", { detail: key }));
  }
  if (themeBtn) {
    themeBtn.hidden = false;
    themeBtn.addEventListener("click", () => setTheme(themeIdx + 1));
  }

  // ---------- one short plucked note, used by the staff and the demos ----------
  let pluckCtx = null;
  function pluck(freq, delay) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!pluckCtx) pluckCtx = new AC();
    if (pluckCtx.state === "suspended") pluckCtx.resume();
    const t = pluckCtx.currentTime + (delay || 0) + 0.01;
    [[1, 0.16], [2, 0.05], [3, 0.015]].forEach(([mult, level]) => {
      const osc = pluckCtx.createOscillator();
      const g = pluckCtx.createGain();
      osc.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(g).connect(pluckCtx.destination);
      osc.start(t);
      osc.stop(t + 1);
    });
  }

  // draws one music note on a canvas; x, y is the middle of the note head
  function drawNote(c, kind, x, y, s, color) {
    const head = (hx, hy) => {
      c.beginPath();
      c.ellipse(hx, hy, 6.4 * s, 4.6 * s, -0.35, 0, Math.PI * 2);
      c.fill();
    };
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = 2 * s;
    c.lineCap = "round";
    head(x, y);
    const sx = x + 5.6 * s, top = y - 26 * s;
    c.beginPath(); c.moveTo(sx, y - s); c.lineTo(sx, top); c.stroke();
    if (kind === 0) {
      c.lineWidth = 2.8 * s;
      c.beginPath(); c.moveTo(sx, top + s);
      c.bezierCurveTo(sx + 2 * s, top + 7 * s, sx + 11 * s, top + 8 * s, sx + 7 * s, top + 17 * s);
      c.stroke();
    } else if (kind === 1) {
      const x2 = x + 18 * s, y2 = y - 4 * s;
      head(x2, y2);
      c.lineWidth = 2 * s;
      c.beginPath(); c.moveTo(x2 + 5.6 * s, y2 - s); c.lineTo(x2 + 5.6 * s, y2 - 26 * s); c.stroke();
      c.lineWidth = 5 * s; c.lineCap = "butt";
      c.beginPath(); c.moveTo(sx - s, top + 2 * s); c.lineTo(x2 + 6.6 * s, y2 - 24 * s); c.stroke();
    }
  }

  // runs draw(seconds, dt) only while the element is on screen; draws once if motion is off
  function animate(el, draw) {
    if (reduceMotion) { draw(0.8, 0); return () => draw(0.8, 0); }
    let visible = false, last = 0, t = 0, raf = 0;
    draw(0, 0);  // so it's never blank before it scrolls into view
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now; t += dt;
      draw(t, dt);
      if (visible) raf = requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      visible = e.isIntersecting;
      if (visible) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }).observe(el);
    return () => draw(t, 0);
  }

  window.site = { reduceMotion, setTheme, nextTheme: () => setTheme(themeIdx + 1), theme: () => THEMES[themeIdx], pluck, drawNote, animate };

  // ---------- the wavy staff under every page heading ----------
  // Notes drift along it. Tap one to hear it: higher on the staff is a higher note.
  const staff = document.querySelector(".staff");
  if (staff) {
    const c = staff.getContext("2d");
    const SCALE = [329.63, 369.99, 415.3, 493.88, 554.37, 659.25, 739.99, 830.61, 987.77];  // E major pentatonic
    const GAP = 15, TOP = 70;
    let w = 0, h = 0, colors = {}, notes = [], energy = 1, redraw = () => {};
    const wave = (x, t) => (Math.sin(x * 0.009 + t * 1.1) * 9 + Math.sin(x * 0.021 - t * 0.7) * 3) * energy;

    const readColors = () => {
      const css = getComputedStyle(root);
      const v = (n) => css.getPropertyValue(n).trim();
      colors = { line: v("--line"), note: v("--note"), hot: v("--accent"), paper: v("--paper") };
    };
    const size = () => {
      const r = staff.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      staff.width = w * d; staff.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      const count = Math.max(5, Math.round(w / 130));
      notes = Array.from({ length: count }, (_, i) => ({
        x: (i + 0.3 + Math.random() * 0.4) * (w / count),
        step: Math.floor(Math.random() * SCALE.length),
        speed: 14 + Math.random() * 16, kind: Math.floor(Math.random() * 3), s: 1 + Math.random() * 0.35, hop: 0,
      }));
    };
    const yOf = (n, t) => TOP + GAP * 4 - n.step * (GAP / 2) + wave(n.x, t) - Math.sin(Math.min(n.hop, 1) * Math.PI) * 16;
    let now = 0;
    const draw = (t, dt) => {
      now = t;
      const target = document.querySelector(".turntable.is-playing") ? 1.9 : 1;
      energy += (target - energy) * Math.min(1, dt * 2);
      c.clearRect(0, 0, w, h);
      // the page underneath is cut to the same wave
      c.fillStyle = colors.paper;
      c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, TOP + GAP * 4 + wave(x, t));
      c.lineTo(w, h); c.fill();
      c.strokeStyle = colors.line; c.lineWidth = 2;
      for (let l = 0; l < 5; l++) {
        c.beginPath();
        for (let x = 0; x <= w + 8; x += 8) c[x ? "lineTo" : "moveTo"](x, TOP + GAP * l + wave(x, t));
        c.stroke();
      }
      notes.forEach((n) => {
        n.x += n.speed * dt * energy;
        if (n.hop > 0) n.hop = n.hop + dt * 2.6 > 1 ? 0 : n.hop + dt * 2.6;
        if (n.x > w + 40) { n.x = -40; n.step = Math.floor(Math.random() * SCALE.length); }
        drawNote(c, n.kind, n.x, yOf(n, t), n.s, n.hop ? colors.hot : colors.note);
      });
    };
    const hit = (e) => {
      const r = staff.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return notes.find((n) => Math.abs(x - n.x - 6) < 20 && y > yOf(n, now) - 40 && y < yOf(n, now) + 14);
    };
    staff.addEventListener("pointermove", (e) => { staff.style.cursor = hit(e) ? "pointer" : ""; });
    staff.addEventListener("pointerdown", (e) => {
      const n = hit(e);
      if (n) { n.hop = 0.01; pluck(SCALE[n.step]); }
    });
    readColors(); size();
    redraw = animate(staff, draw);
    let lastW = window.innerWidth;
    window.addEventListener("resize", () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; size(); redraw(); } });
    document.addEventListener("themechange", () => { readColors(); redraw(); });
  }
  setTheme(themeIdx);

  // ---------- copy email ----------
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = "Copied";
      } catch (e) {
        btn.textContent = "Couldn't copy";
      }
      setTimeout(() => (btn.textContent = "Copy"), 1800);
    });
  });

  const tt = document.getElementById("turntable");
  if (!tt) return;
  const caption = document.querySelector(".tt-caption");
  const idleText = caption ? caption.textContent : "";
  const playingText = "Now playing: Debussy, Arabesque No. 1. Tap again to stop.";

  // Debussy, Arabesque No. 1, bars 4 to 16 (the syncopated triplets into the main theme).
  // [tick, length, note, velocity] at 480 ticks per beat, from the mfiles.co.uk MIDI file.
  const PIECE = [
    [6240,973,"D#3",42], [6395,173,"A3",48], [6555,658,"C#4",57], [6720,453,"C#5",75], [6875,163,"F#4",39], [7035,618,"A4",42],
    [7200,903,"C#3",38], [7200,453,"F#5",89], [7355,173,"A3",52], [7515,613,"E4",63], [7680,933,"A5",111], [7835,163,"A4",74],
    [7995,153,"C#5",73], [8160,158,"B2",56], [8315,163,"F#3",62], [8475,163,"A3",68], [8640,158,"C#4",74], [8640,1189,"A5",97],
    [8795,163,"D#4",79], [8955,163,"F#4",69], [9120,158,"A4",80], [9275,163,"C#5",92], [9435,163,"D#5",70], [9600,158,"C#5",67],
    [9755,163,"B4",46], [9755,163,"G#5",58], [9915,153,"A4",42], [9915,153,"F#5",55], [10080,238,"E2",32], [10320,238,"B2",37],
    [10560,238,"E3",41], [10560,158,"E5",45], [10715,163,"F#5",43], [10800,238,"G#3",42], [10875,163,"C#5",43], [11040,238,"B3",37],
    [11040,158,"E5",46], [11195,163,"B4",41], [11280,238,"G#3",34], [11355,163,"C#5",45], [11520,238,"E3",29], [11520,158,"G#4",39],
    [11675,163,"B4",40], [11760,223,"B2",27], [11835,163,"F#4",44], [12000,238,"E2",32], [12000,158,"G#4",48], [12155,163,"E4",46],
    [12240,238,"C#3",38], [12315,163,"G#4",53], [12480,238,"E3",39], [12480,973,"D#4",43], [12720,238,"G#3",42], [12960,238,"C#4",43],
    [13200,238,"G#3",38], [13440,238,"E3",33], [13440,483,"C#4",39], [13680,223,"C#3",34], [13920,238,"E2",32], [13920,223,"B3",48],
    [14160,238,"B2",40], [14400,238,"E3",40], [14400,158,"E5",47], [14555,163,"F#5",55], [14640,238,"G#3",41], [14715,163,"C#5",41],
    [14880,238,"B3",39], [14880,158,"E5",45], [15035,163,"B4",43], [15120,238,"G#3",39], [15195,163,"C#5",45], [15360,238,"E3",30],
    [15360,158,"G#4",42], [15515,163,"B4",42], [15600,223,"B2",29], [15675,163,"F#4",45], [15840,238,"E2",30], [15840,158,"G#4",44],
    [15995,163,"E4",46], [16080,238,"C#3",39], [16155,163,"G#4",49], [16320,238,"E3",33], [16320,973,"D#4",48], [16560,238,"G#3",33],
    [16800,238,"C#4",44], [17040,238,"G#3",40], [17280,238,"E3",38], [17280,453,"C#4",42], [17520,223,"C#3",35], [17760,238,"F#2",29],
    [17760,158,"B3",50], [17915,163,"A3",49], [18000,238,"C#3",36], [18075,163,"B3",54], [18240,238,"E3",38], [18240,753,"C#4",53],
    [18480,238,"F#3",41], [18720,238,"A3",36], [18960,238,"F#3",30], [18960,238,"E4",56], [19200,238,"E3",38], [19200,238,"D#4",55],
    [19440,223,"C#3",37], [19440,238,"E4",58], [19680,238,"G#2",42], [19680,453,"C#4",50], [19920,238,"C#3",55], [20160,238,"E3",39],
    [20160,973,"G#4",70], [20400,238,"G#3",48], [20640,238,"B3",51], [20880,238,"G#3",47], [21120,238,"E3",42], [21120,453,"E4",56],
    [21360,223,"C#3",45], [21600,238,"A2",46], [21600,158,"D#4",62], [21755,163,"C#4",56], [21840,238,"E3",48], [21915,163,"D#4",66],
    [22080,238,"F#3",50], [22080,753,"E4",61], [22320,238,"A3",51], [22560,238,"C#4",55], [22800,238,"A3",50], [22800,238,"G#4",69],
    [23040,238,"F#3",57], [23040,238,"F#4",59], [23280,223,"E3",50], [23280,238,"G#4",63], [23520,238,"A#2",47], [23520,453,"E4",68],
    [23760,238,"E3",58], [24000,238,"G#3",61], [24000,973,"C#5",74], [24240,223,"C#4",54], [24480,238,"C#3",45], [24720,238,"F#3",43],
    [24960,238,"A#3",59], [24960,158,"A#4",63], [25115,163,"C#5",72], [25200,223,"E4",72], [25275,163,"A#4",64], [25440,238,"E3",51],
    [25440,453,"G#4",62], [25680,238,"A#3",57], [25920,238,"C#4",64], [25920,973,"E5",94], [26160,223,"G#4",67], [26400,238,"F#3",56],
    [26640,238,"C#4",64], [26880,238,"E4",63], [26880,158,"C#5",76], [27035,163,"E5",86], [27120,223,"A#4",73], [27195,153,"C#5",77],
    [27360,238,"A#3",49], [27360,728,"G#5",90], [27600,238,"E4",56], [27840,238,"G#4",62], [28080,223,"C#5",77], [28080,223,"F#5",87],
    [28320,238,"C#4",49], [28320,728,"G#5",94], [28560,238,"F#4",64], [28800,238,"A#4",75], [29040,223,"E5",69], [29040,223,"F#5",81],
    [29280,238,"A#3",53], [29280,728,"G#5",94], [29520,238,"E4",64], [29760,238,"G#4",70], [30000,223,"C#5",79], [30000,223,"F#5",95],
    [30240,238,"C#4",48], [30240,223,"G#5",112], [30480,238,"F#4",67], [30480,453,"F#5",107], [30720,238,"A#4",72], [30960,223,"E5",72],
    [30960,223,"G#5",112],
  ];
  // the MIDI file's tempo map (tick, microseconds per beat): keeps the pianist's rubato
  const TEMPO = [
    [0, 491802], [8540, 600000], [8795, 638297], [8955, 769231], [9600, 923077],
    [10080, 500000], [23280, 479999], [25440, 461537], [27360, 444444],
    [29760, 500000], [30240, 545454], [30720, 600000], [31200, 500000],
  ];
  const SLOWER = 1.35;   // stretch everything so it isn't rushed (about 89 bpm instead of 120)

  // seconds from the start of the passage for a given tick, following the tempo map
  function secondsAt(tick) {
    let sec = 0;
    for (let i = 0; i < TEMPO.length; i++) {
      const [t0, us] = TEMPO[i];
      const t1 = i + 1 < TEMPO.length ? TEMPO[i + 1][0] : Infinity;
      const a = Math.max(t0, PIECE[0][0]);
      const b = Math.min(t1, tick);
      if (b > a) sec += ((b - a) / 480) * (us / 1e6);
    }
    return sec * SLOWER;
  }
  const SPIN_UP = 0.9;               // seconds for the arm to land before the music starts

  const NAMES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  function freqOf(note) {
    const m = note.match(/^([A-G]#?)(\d)$/);
    const midi = (parseInt(m[2], 10) + 1) * 12 + NAMES[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  let ctx = null;
  let master = null;
  let sources = [];
  let timers = [];

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // a soft, warm piano-ish tone: a few sine partials with a gentle decay
  function tone(freq, at, hold, velocity) {
    const t = ctx.currentTime + at;
    const level = 0.05 + (velocity / 127) * 0.2;
    const dur = Math.max(hold + 0.6, 0.9);
    const out = ctx.createGain();
    out.connect(master);
    [[1, 1], [2, 0.3], [3, 0.08], [4, 0.04]].forEach(([mult, amt]) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      g.gain.value = amt;
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.05);
      sources.push(osc);
    });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(level, t + 0.01);
    out.gain.exponentialRampToValueAtTime(level * 0.45, t + Math.min(hold, 0.5) + 0.05);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function floatNote(big) {
    if (reduceMotion) return;
    const n = document.createElement("span");
    n.className = "float-note";
    n.textContent = Math.random() < 0.5 ? "\u266A" : "\u266B";
    n.style.left = 22 + Math.random() * 40 + "%";
    n.style.top = 8 + Math.random() * 25 + "%";
    n.style.fontSize = (big ? 1.4 : 1) + "rem";
    n.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px");
    tt.appendChild(n);
    setTimeout(() => n.remove(), 1700);
  }

  function setPlaying(on) {
    tt.classList.toggle("is-playing", on);
    tt.setAttribute("aria-pressed", on ? "true" : "false");
    if (caption) caption.textContent = on ? playingText : idleText;
  }

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    sources.forEach((s) => { try { s.stop(); } catch (e) { /* already done */ } });
    sources = [];
    setPlaying(false);
  }

  function play() {
    if (!audio()) return;
    setPlaying(true);
    let end = 0;
    const lastTick = PIECE[PIECE.length - 1][0];
    PIECE.forEach(([tick, len, note, vel]) => {
      const at = SPIN_UP + secondsAt(tick);
      // let the final chord ring out instead of stopping short
      const hold = tick === lastTick ? 2.2 : secondsAt(tick + len) - secondsAt(tick);
      tone(freqOf(note), at, hold, vel);
      end = Math.max(end, at + hold);
      // melody notes (the high, louder ones) send a little note floating up
      if (vel >= 55 && note.slice(-1) >= "5") {
        timers.push(setTimeout(() => floatNote(vel >= 85), at * 1000));
      }
    });
    timers.push(setTimeout(() => { sources = []; timers = []; setPlaying(false); }, (end + 1.2) * 1000));
  }

  tt.addEventListener("click", () => {
    if (tt.classList.contains("is-playing")) stop();
    else play();
  });
})();
