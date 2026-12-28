// Record player on the home page + copy-email button on the contact page.
// Sound only starts when the visitor presses the record player (browsers require a click first).
(function () {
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

  // Debussy, Arabesque No. 1: the syncopated triplets right after the opening run,
  // flowing into the start of the main theme. [tick, length, note, velocity], 480 ticks per beat.
  const PIECE = [
    [4800,483,"C#5",57], [4955,173,"F#4",39], [5115,658,"A4",42], [5280,973,"E3",39], [5280,483,"F#5",73], [5435,173,"A3",49],
    [5595,658,"E4",57], [5760,928,"C#5",62], [5915,173,"F#4",40], [6075,613,"A4",43], [6240,973,"D#3",42], [6395,173,"A3",48],
    [6555,658,"C#4",57], [6720,453,"C#5",75], [6875,163,"F#4",39], [7035,618,"A4",42], [7200,903,"C#3",38], [7200,453,"F#5",89],
    [7355,173,"A3",52], [7515,613,"E4",63], [7680,933,"A5",111], [7835,163,"A4",74], [7995,153,"C#5",73], [8160,158,"B2",56],
    [8315,163,"F#3",62], [8475,163,"A3",68], [8640,158,"C#4",74], [8640,1189,"A5",97], [8795,163,"D#4",79], [8955,163,"F#4",69],
    [9120,158,"A4",80], [9275,163,"C#5",92], [9435,163,"D#5",70], [9600,158,"C#5",67], [9755,163,"B4",46], [9755,163,"G#5",58],
    [9915,153,"A4",42], [9915,153,"F#5",55], [10080,238,"E2",32], [10320,238,"B2",37], [10560,238,"E3",41], [10560,158,"E5",45],
    [10715,163,"F#5",43], [10800,238,"G#3",42], [10875,163,"C#5",43], [11040,238,"B3",37], [11040,158,"E5",46], [11195,163,"B4",41],
    [11280,238,"G#3",34], [11355,163,"C#5",45], [11520,238,"E3",29], [11520,158,"G#4",39], [11675,163,"B4",40], [11760,223,"B2",27],
    [11835,163,"F#4",44], [12000,238,"E2",32], [12000,158,"G#4",48], [12155,163,"E4",46], [12240,238,"C#3",38], [12315,163,"G#4",53],
    [12480,238,"E3",39], [12480,973,"D#4",43], [12720,238,"G#3",42], [12960,238,"C#4",43], [13200,238,"G#3",38],
  ];
  const SEC_PER_TICK = 0.66 / 480;   // close to the score's Andantino (80 bpm), a touch brighter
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
    const start = PIECE[0][0];
    let end = 0;
    PIECE.forEach(([tick, len, note, vel]) => {
      const at = SPIN_UP + (tick - start) * SEC_PER_TICK;
      const hold = len * SEC_PER_TICK;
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
