// Plays the little melody on the home page. Sound only ever starts from a tap or key press.
(function () {
  const notes = Array.from(document.querySelectorAll(".melody .note"));
  if (!notes.length) return;

  let ctx = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // a soft, music-box-like tone
  function tone(freq, when) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    overtone.type = "sine";
    osc.frequency.value = freq;
    overtone.frequency.value = freq * 2;
    const og = ac.createGain();
    og.gain.value = 0.18;
    overtone.connect(og).connect(gain);
    osc.connect(gain).connect(ac.destination);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.start(t);
    overtone.start(t);
    osc.stop(t + 1);
    overtone.stop(t + 1);
  }

  function flash(el, delayMs) {
    setTimeout(() => {
      el.classList.remove("is-playing");
      void el.getBBox(); // restart the hop animation
      el.classList.add("is-playing");
      setTimeout(() => el.classList.remove("is-playing"), 340);
    }, delayMs || 0);
  }

  function play(el) {
    tone(parseFloat(el.dataset.freq));
    flash(el);
  }

  notes.forEach((el) => {
    el.addEventListener("click", () => play(el));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        play(el);
      }
    });
  });

  const btn = document.getElementById("play-all");
  if (btn) {
    btn.addEventListener("click", () => {
      const beat = 0.3;
      notes.forEach((el, i) => {
        tone(parseFloat(el.dataset.freq), i * beat);
        flash(el, i * beat * 1000);
      });
    });
  }
})();
