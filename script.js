// Record player on the home page + copy-email button on the contact page.
// Sound only starts when the visitor presses the record player (browsers require a click first).
(function () {
  // keep the footer's copyright year current
  document.querySelectorAll(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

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
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
