// Little piano on the home page + copy-email button on the contact page.
// Sound only starts after the visitor clicks, taps or presses a key (browsers require this).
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

  const piano = document.querySelector(".piano");
  if (!piano) return;

  const NAMES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  function freqOf(note) {
    const m = note.match(/^([A-G]#?)(\d)$/);
    const midi = (parseInt(m[2], 10) + 1) * 12 + NAMES[m[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  const keys = Array.from(piano.querySelectorAll(".key"));
  const byNote = {};
  keys.forEach((k) => (byNote[k.dataset.note] = k));

  // ---------- sound ----------
  let ctx = null;
  let unlocked = false;
  const live = new Set();

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function unlock() {
    if (audio()) unlocked = true;
  }

  // a soft, music-box-like piano tone
  function tone(freq, when, length) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const dur = length || 1.4;
    const out = ac.createGain();
    out.connect(ac.destination);
    [[1, 1], [2, 0.22], [3, 0.06]].forEach(([mult, level]) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      g.gain.value = level;
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.05);
      live.add(osc);
      osc.onended = () => live.delete(osc);
    });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.2, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  // ---------- visuals ----------
  function light(key) {
    key.classList.add("is-on");
    clearTimeout(key._off);
    key._off = setTimeout(() => key.classList.remove("is-on"), 220);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pr = piano.getBoundingClientRect();
    const kr = key.getBoundingClientRect();
    const n = document.createElement("span");
    n.className = "float-note";
    n.textContent = Math.random() < 0.5 ? "\u266A" : "\u266B";
    n.style.left = kr.left - pr.left + kr.width / 2 + "px";
    piano.appendChild(n);
    setTimeout(() => n.remove(), 950);
  }

  function play(key) {
    if (unlocked) tone(freqOf(key.dataset.note));
    light(key);
  }

  // ---------- mouse, touch and keyboard ----------
  let lastKey = null;
  let pressing = false;

  piano.addEventListener("pointerdown", (e) => {
    const key = e.target.closest(".key");
    if (!key) return;
    e.preventDefault();
    unlock();
    pressing = true;
    lastKey = key;
    play(key);
  });

  // gliding: mouse hover plays once sound is on; a finger or held button can slide across
  piano.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && !pressing) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const key = el && el.closest ? el.closest(".key") : null;
    if (key && key !== lastKey) {
      lastKey = key;
      play(key);
    }
  });
  piano.addEventListener("pointerleave", () => (lastKey = null));
  window.addEventListener("pointerup", () => (pressing = false));

  keys.forEach((key) => {
    key.addEventListener("click", (e) => {
      if (e.detail !== 0) return; // mouse/touch already handled above; this is Enter or Space
      unlock();
      play(key);
    });
  });

  // ---------- Debussy, Arabesque No. 1: the opening triplets ----------
  // [tick, note] at 480 ticks per beat, taken from the first two bars of the piece
  const ARABESQUE = [
    [480, "C#4"], [635, "E4"], [795, "A4"], [960, "C#5"], [1115, "E5"], [1275, "F#5"],
    [1440, "G#5"], [1595, "D#5"], [1755, "B4"], [1920, "G#4"], [2075, "D#4"], [2235, "B3"],
    [2400, "A3"], [2555, "C#4"], [2715, "F#4"], [2880, "A4"], [3035, "C#5"], [3195, "D#5"],
    [3360, "E5"], [3515, "B4"], [3675, "G#4"], [3840, "E4"], [3995, "B3"], [4155, "G#3"],
    [4320, "F#3"], [4475, "A3"], [4635, "C#4"],
  ];
  const SEC_PER_TICK = 0.5 / 480; // a little quicker than the score's 80 bpm, so it flows

  const btn = document.getElementById("play-arabesque");
  const label = btn ? btn.querySelector(".label") : null;
  const original = label ? label.textContent : "";
  let timers = [];

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    live.forEach((osc) => {
      try { osc.stop(); } catch (e) { /* already stopped */ }
    });
    live.clear();
    btn.setAttribute("aria-pressed", "false");
    label.textContent = original;
  }

  if (btn) {
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-pressed") === "true") return stop();
      unlock();
      btn.setAttribute("aria-pressed", "true");
      label.textContent = "Stop";
      const start = ARABESQUE[0][0];
      const last = ARABESQUE.length - 1;
      ARABESQUE.forEach(([tick, note], i) => {
        // ease into the last few notes, the way a pianist would
        const slow = i > last - 3 ? (i - (last - 3)) * 0.06 : 0;
        const when = (tick - start) * SEC_PER_TICK + slow;
        tone(freqOf(note), when, i === last ? 2.4 : 1.2);
        timers.push(setTimeout(() => byNote[note] && light(byNote[note]), when * 1000));
      });
      const total = (ARABESQUE[last][0] - start) * SEC_PER_TICK + 0.18;
      timers.push(setTimeout(() => {
        timers = [];
        btn.setAttribute("aria-pressed", "false");
        label.textContent = original;
      }, total * 1000 + 600));
    });
  }
})();
