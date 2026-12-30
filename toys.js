// The little demos on the record covers (and the hair clip on the home page).
// They're simplified versions made for the browser, not the original project code.
(function () {
  const { reduceMotion, nextTheme, theme, pluck, drawNote, animate } = window.site;

  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    });
    kids.forEach((k) => n.append(k));
    return n;
  }
  const button = (text, onclick, cls) => el("button", { type: "button", class: "toy-btn " + (cls || ""), text, onclick });
  const svgEl = (tag, attrs) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };
  // repeat a step only while the demo is on screen
  function every(box, ms, fn) {
    let id = 0;
    new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (e.isIntersecting) id = setInterval(fn, ms);
    }).observe(box);
  }
  const rand = (n) => Math.floor(Math.random() * n);

  const TOYS = {
    // ---------- Hairclipify: the sketch's animation, redrawn on a canvas ----------
    hairclip(box) {
      const W = 320, H = 170;
      const PAL = {
        lavender: { bg: ["#280e4e", "#5c2c92", "#9660c8"], staff: "#a078d6", shadow: "#180830", sparkle: "#ffe8ff", notes: ["#ffffff", "#e2c4ff", "#ffb0ec", "#c4a0ff"], bubbles: false },
        aero: { bg: ["#1680e4", "#b0e8ff", "#6ece48"], staff: "#e8faff", shadow: "#0e4a8c", sparkle: "#ffffff", notes: ["#ffffff", "#60deff", "#a8f050", "#2896ec"], bubbles: true },
        sea: { bg: ["#ecfaff", "#78c8e8", "#105492"], staff: "#c4ecf8", shadow: "#083868", sparkle: "#ffffff", notes: ["#ffffff", "#9eecdc", "#c4e4ff", "#50aade"], bubbles: true },
      };
      const LEVELS = [1, 0.75, 0.5, 0.28];
      const canvas = el("canvas", { width: W * 2, height: H * 2, role: "img", "aria-label": "Music notes floating along a wavy staff" });
      const c = canvas.getContext("2d");
      c.scale(2, 2);
      const f = (lo, hi) => lo + Math.random() * (hi - lo);
      const spawn = (n, anywhere) => Object.assign(n, {
        x: anywhere ? f(-40, W) : f(-90, -30), y: f(55, 150), speed: f(22, 55), phase: f(0, 6.28),
        wob: f(1.5, 3.5), amp: f(4, 12), s: f(0.8, 1.5), kind: rand(3), color: rand(4),
      });
      const notes = Array.from({ length: 9 }, () => spawn({}, true));
      let sparkles = [], level = 0, asleep = false, shutTimer = 0;

      function background(p) {
        const g = c.createLinearGradient(0, 0, 0, H);
        p.bg.forEach((col, i) => g.addColorStop(i / 2, col));
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
      const addSparkle = (p) => sparkles.push({ x: f(5, W - 5), y: p.bubbles ? f(H * 0.4, H - 5) : f(5, H - 5), age: 0, life: p.bubbles ? f(1.5, 3) : f(0.6, 1.4) });

      function draw(t, dt) {
        const p = PAL[theme()[0]];
        background(p);
        if (asleep) {
          c.fillStyle = p.notes[0];
          c.beginPath(); c.arc(92, 82, 34, 0.35, 4.6); c.quadraticCurveTo(82, 84, 124, 94); c.fill();
          c.font = "700 22px Nunito, sans-serif"; c.fillText("good night", 148, 104);
          c.font = "700 13px Nunito, sans-serif"; c.fillText("press Key to wake", 148, 126);
          c.font = "700 26px Nunito, sans-serif"; c.fillText("z", 142, 70);
          c.font = "700 18px Nunito, sans-serif"; c.fillText("z", 166, 50);
          return;
        }
        c.strokeStyle = p.staff; c.lineWidth = 1.4;
        for (let l = -2; l <= 2; l++) {
          c.beginPath();
          for (let x = 0; x <= W; x += 5) c[x ? "lineTo" : "moveTo"](x, H / 2 + 10 + l * 12 + Math.sin(x * 0.025 + t * 1.2) * 5);
          c.stroke();
        }
        if (dt && Math.random() < dt * 2) addSparkle(p);
        c.strokeStyle = p.sparkle; c.lineWidth = 1.2;
        sparkles = sparkles.filter((s) => (s.age += dt) < s.life);
        sparkles.forEach((s) => {
          c.beginPath();
          if (p.bubbles) {
            s.y -= 18 * dt;
            c.arc(s.x + Math.sin(s.age * 4 + s.x) * 2, s.y, 2 + (s.age / s.life) * 5, 0, 6.3);
          } else {
            const r = Math.sin((s.age / s.life) * Math.PI) * 4 + 1;
            c.moveTo(s.x - r, s.y); c.lineTo(s.x + r, s.y); c.moveTo(s.x, s.y - r); c.lineTo(s.x, s.y + r);
          }
          c.stroke();
        });
        notes.forEach((n) => {
          n.x += n.speed * dt; n.phase += n.wob * dt;
          if (n.x > W + 40) spawn(n, false);
          const y = n.y + Math.sin(n.phase) * n.amp;
          drawNote(c, n.kind, n.x + 2, y + 2, n.s, p.shadow);
          drawNote(c, n.kind, n.x, y, n.s, p.notes[n.color]);
        });
      }

      const redraw = animate(canvas, draw);
      const setLevel = (v) => { canvas.style.opacity = v; };
      const sleep = () => {
        asleep = true; redraw(); key.textContent = "Wake";
        shutTimer = setTimeout(() => setLevel(0), 1500);
      };
      const wake = () => { clearTimeout(shutTimer); asleep = false; setLevel(LEVELS[level]); redraw(); key.textContent = "Key"; };

      const themeB = button("Theme", () => { if (asleep) wake(); nextTheme(); for (let i = 0; i < 8; i++) addSparkle(PAL[theme()[0]]); });
      const key = button("Key", (e) => {
        if (held) { held = false; return; }
        if (asleep) return wake();
        level = (level + 1) % LEVELS.length; setLevel(LEVELS[level]);
      });
      key.setAttribute("title", "Press to dim, hold to sleep");
      let hold = 0, held = false;
      const down = () => { clearTimeout(hold); held = false; if (!asleep) hold = setTimeout(() => { held = true; sleep(); }, 1500); };
      const up = () => clearTimeout(hold);
      key.addEventListener("pointerdown", down);
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => key.addEventListener(ev, up));
      key.addEventListener("contextmenu", (e) => e.preventDefault());
      key.addEventListener("keydown", (e) => { if (!e.repeat && e.key === " ") down(); });
      key.addEventListener("keyup", up);
      document.addEventListener("themechange", redraw);

      box.append(el("div", { class: "clip" }, el("div", { class: "clip-teeth", "aria-hidden": "true" }, ...Array.from({ length: 7 }, () => el("i"))), el("div", { class: "clip-body" }, el("div", { class: "clip-screen" }, canvas), el("div", { class: "clip-btns" }, themeB, key))));
    },

    // ---------- FPGA matrix calculator ----------
    matrix(box) {
      const v = [2, 1, 0, 3, 4, 1, 2, 5];
      const out = [0, 1, 2, 3].map(() => el("span"));
      const calc = () => [v[0] * v[4] + v[1] * v[6], v[0] * v[5] + v[1] * v[7], v[2] * v[4] + v[3] * v[6], v[2] * v[5] + v[3] * v[7]].forEach((n, i) => (out[i].textContent = n));
      const cell = (i) => {
        const b = el("button", { type: "button", class: "cell" });
        const show = () => { b.textContent = v[i]; b.setAttribute("aria-label", "Matrix " + (i < 4 ? "A" : "B") + " value " + v[i] + ". Add one"); };
        b.addEventListener("click", () => { v[i] = (v[i] + 1) % 16; show(); calc(); pluck(220 + v[i] * 30); });
        show();
        return b;
      };
      const m = (a) => el("div", { class: "mat" }, ...a);
      box.append(
        el("div", { class: "mat-row" }, m([0, 1, 2, 3].map(cell)), el("b", { text: "\u00d7" }), m([4, 5, 6, 7].map(cell))),
        el("div", { class: "monitor", "aria-live": "polite" }, m(out)),
        el("p", { class: "toy-hint", text: "Press a number to add one. Each goes up to 15." })
      );
      calc();
    },

    // ---------- GridQuest ----------
    grid(box) {
      const COL = ["#d9483b", "#2b6cb0", "#7a3fb0", "#3a2e2a"];
      const bots = COL.map((color, i) => ({ x: 1 + i * 2, y: 1 + rand(8), node: el("span", { class: "bot", style: "background:" + color }) }));
      const place = () => bots.forEach((b) => (b.node.style.transform = `translate(${b.x * 100}%, ${b.y * 100}%)`));
      let on = true;
      const step = () => {
        if (!on) return;
        bots.forEach((b) => {
          const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][rand(4)];
          b.x = Math.min(9, Math.max(0, b.x + dx)); b.y = Math.min(9, Math.max(0, b.y + dy));
        });
        place();
      };
      const b = button("Disconnect", () => { on = !on; b.textContent = on ? "Disconnect" : "Connect"; map.classList.toggle("off", !on); if (on) step(); });
      const map = el("div", { class: "map", role: "img", "aria-label": "Map of 4 robots moving on a 10 by 10 grid" }, ...bots.map((r) => r.node));
      box.append(map, el("div", { class: "toy-row" }, b, el("span", { class: "toy-hint", text: "New positions every 2 seconds" })));
      place(); every(box, 2000, step);
    },

    // ---------- Embedded labs: joystick tune recorder ----------
    stick(box) {
      const NOTES = { c: 329.63, u: 659.25, r: 493.88, d: 246.94, l: 415.3 };
      let tune = [], timers = [];
      const knob = el("span", { class: "knob" });
      const pad = el("div", { class: "pad", tabindex: "0", role: "application", "aria-label": "Joystick. Use the arrow keys to play notes" }, knob);
      const lights = Array.from({ length: 16 }, () => el("i"));
      const show = (at) => lights.forEach((l, i) => { l.className = i < tune.length ? "on" : ""; if (i === at) l.classList.add("now"); });
      const move = (d) => { const [x, y] = { c: [0, 0], u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] }[d]; knob.style.transform = `translate(${x * 2.1}rem, ${y * 2.1}rem)`; };
      let current = "c";
      const go = (d) => {
        if (d === current) return;
        current = d; move(d);
        if (d === "c") return;
        pluck(NOTES[d]);
        if (tune.length < 16) tune.push(d);
        show();
      };
      const dir = (e) => {
        const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        if (Math.hypot(x, y) < r.width * 0.14) return "c";
        return Math.abs(x) > Math.abs(y) ? (x > 0 ? "r" : "l") : y > 0 ? "d" : "u";
      };
      const halt = () => { timers.forEach(clearTimeout); timers = []; };
      let dragging = false;
      pad.addEventListener("pointerdown", (e) => { halt(); dragging = true; pad.setPointerCapture(e.pointerId); go(dir(e)); });
      pad.addEventListener("pointermove", (e) => { if (dragging) go(dir(e)); });
      ["pointerup", "pointercancel"].forEach((ev) => pad.addEventListener(ev, () => { dragging = false; go("c"); }));
      const KEYS = { ArrowUp: "u", ArrowRight: "r", ArrowDown: "d", ArrowLeft: "l" };
      pad.addEventListener("keydown", (e) => { if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) { halt(); go(KEYS[e.key]); } } });
      pad.addEventListener("keyup", (e) => { if (KEYS[e.key]) go("c"); });
      const play = () => {
        halt();
        if (!tune.length) tune = [..."lurulurd"];
        tune.forEach((d, i) => timers.push(setTimeout(() => { move(d); pluck(NOTES[d]); show(i); }, i * 260)));
        timers.push(setTimeout(() => { move("c"); show(); }, tune.length * 260));
      };
      box.append(pad, el("div", { class: "leds", "aria-hidden": "true" }, ...lights),
        el("div", { class: "toy-row" }, button("Play it back", play), button("Clear", () => { halt(); tune = []; move("c"); show(); })),
        el("p", { class: "toy-hint", text: "Drag the stick to play. It records up to 16 notes." }));
    },

    // ---------- Operating systems: CPU scheduling ----------
    sched(box) {
      const JOBS = [{ at: 0, need: 8 }, { at: 1, need: 4 }, { at: 2, need: 9 }, { at: 3, need: 5 }];
      const COL = ["#d9483b", "#2b6cb0", "#e0a21b", "#2f7d4f"], TOTAL = 26;
      function run(kind) {
        const left = JOBS.map((j) => j.need), end = [], line = [];
        let q = [], cur = -1, slice = 0;
        for (let t = 0; t < TOTAL; t++) {
          JOBS.forEach((j, i) => { if (j.at === t) q.push(i); });
          if (cur >= 0 && (left[cur] === 0 || (kind === "rr" && slice === 3))) { if (left[cur]) q.push(cur); cur = -1; }
          if (kind === "srtf" && cur >= 0) { q.push(cur); cur = -1; }
          if (cur < 0) { if (kind === "srtf") q.sort((a, b) => left[a] - left[b] || a - b); cur = q.shift(); slice = 0; }
          line.push(cur); slice++;
          if (--left[cur] === 0) end[cur] = t + 1;
        }
        return { line, avg: end.reduce((s, e, i) => s + e - JOBS[i].at, 0) / JOBS.length };
      }
      const chart = el("div", { class: "gantt", role: "img" }), text = el("p", { class: "toy-hint", "aria-live": "polite" });
      const btns = [["fcfs", "First come"], ["rr", "Round robin"], ["srtf", "Shortest first"]].map(([k, name]) => button(name, () => pick(k, name)));
      let timers = [];
      function pick(kind, name) {
        const { line, avg } = run(kind);
        btns.forEach((b) => b.setAttribute("aria-pressed", b.textContent === name));
        timers.forEach(clearTimeout); timers = [];
        chart.replaceChildren(...COL.map((_, job) => el("div", {}, ...line.map((j, t) => {
          const s = el("i");
          if (j === job) { const paint = () => (s.style.background = COL[job]); reduceMotion ? paint() : timers.push(setTimeout(paint, t * 45)); }
          return s;
        }))));
        chart.setAttribute("aria-label", name + " schedule for 4 jobs");
        text.textContent = "Average turnaround: " + avg.toFixed(2) + " ticks";
      }
      box.append(chart, el("div", { class: "toy-row" }, ...btns), text);
      pick("fcfs", "First come");
    },

    // ---------- Robotic arm ----------
    arm(box) {
      const svg = svgEl("svg", { viewBox: "0 0 300 220", class: "arm-pic", role: "img", "aria-label": "A robotic arm" });
      const L1 = 85, L2 = 75, B = { x: 110, y: 176 };
      svg.append(svgEl("rect", { x: 0, y: 196, width: 300, height: 24, class: "floor" }), svgEl("path", { d: "M78 196v-10a32 32 0 0 1 64 0v10z", class: "base" }));
      const a1 = svgEl("line", { class: "limb" }), a2 = svgEl("line", { class: "limb" }), j = svgEl("circle", { r: 9, class: "joint" });
      const claw = svgEl("path", { class: "claw" });
      svg.append(a1, a2, claw, svgEl("circle", { cx: B.x, cy: B.y, r: 10, class: "joint" }), j);
      const slider = (name, min, max, value) => {
        const input = el("input", { type: "range", min, max, value });
        input.addEventListener("input", () => { S.value = +shoulder.value; E.value = +elbow.value; draw(); });
        return [input, el("label", { class: "slide" }, el("span", { text: name }), input)];
      };
      const S = { value: 100 }, E = { value: 95 };
      const [shoulder, l1] = slider("Shoulder", 20, 160, 100), [elbow, l2] = slider("Elbow", 5, 150, 95);
      let shut = false;
      const set = (n, o) => Object.entries(o).forEach(([k, v]) => n.setAttribute(k, v));
      function draw() {
        const s = (S.value * Math.PI) / 180, e = s - (E.value * Math.PI) / 180;
        const x1 = B.x + Math.cos(s) * L1, y1 = B.y - Math.sin(s) * L1, x2 = x1 + Math.cos(e) * L2, y2 = y1 - Math.sin(e) * L2;
        set(a1, { x1: B.x, y1: B.y, x2: x1, y2: y1 }); set(a2, { x1, y1, x2, y2 }); set(j, { cx: x1, cy: y1 });
        const o = shut ? 3 : 10;
        set(claw, { d: `M0 0q8 -${o + 4} 24 -${o - 1}M0 0q8 ${o + 4} 24 ${o - 1}`, transform: `translate(${x2} ${y2}) rotate(${(-e * 180) / Math.PI})` });
      }
      function reach(ev) {
        const r = svg.getBoundingClientRect();
        const dx = ((ev.clientX - r.left) / r.width) * 300 - B.x, dy = B.y - ((ev.clientY - r.top) / r.height) * 220;
        const d = Math.min(Math.max(Math.hypot(dx, dy), 45), L1 + L2 - 1);
        const bend = Math.acos((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2));
        const s = Math.atan2(dy, dx) + Math.atan2(L2 * Math.sin(bend), L1 + L2 * Math.cos(bend));
        S.value = Math.min(160, Math.max(20, (s * 180) / Math.PI)); E.value = Math.min(150, Math.max(5, (bend * 180) / Math.PI));
        shoulder.value = S.value; elbow.value = E.value; draw();
      }
      svg.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) reach(e); });
      svg.addEventListener("pointerdown", reach);
      const grab = button("Grab", () => { shut = !shut; grab.textContent = shut ? "Let go" : "Grab"; draw(); });
      box.append(svg, l1, l2, el("div", { class: "toy-row" }, grab, el("span", { class: "toy-hint", text: "Or point where you want it to reach" })));
      draw();
    },

    // ---------- JPacman: tests on every push ----------
    ci(box) {
      const dots = Array.from({ length: 24 }, () => el("i", { class: "ok" }));
      const text = el("p", { class: "toy-hint", "aria-live": "polite", text: "Every push runs all the tests." });
      const push = button("Push a change", () => {
        push.disabled = true; text.textContent = "Running tests\u2026";
        dots.forEach((d) => (d.className = "wait"));
        dots.forEach((d, i) => setTimeout(() => {
          d.className = "ok";
          if (i === dots.length - 1) { text.textContent = "All green. Good to merge."; push.disabled = false; pluck(659.25); pluck(830.61, 0.1); pluck(987.77, 0.2); }
        }, 160 + i * 80));
      });
      box.append(el("div", { class: "tests", "aria-hidden": "true" }, ...dots), el("div", { class: "toy-row" }, push), text);
    },

    // ---------- Sequential vs binary search ----------
    search(box) {
      const strip = () => el("div", { class: "strip", "aria-hidden": "true" }, ...Array.from({ length: 100 }, () => el("i")));
      const a = strip(), b = strip(), ta = el("p", { text: "Sequential" }), tb = el("p", { text: "Binary" });
      let timers = [];
      const show = (s, cells, target, out, name) => cells.forEach((i, n) => timers.push(setTimeout(() => {
        s.children[i].className = i === target ? "hit" : "seen";
        out.textContent = `${name}: ${n + 1} ${n ? "checks" : "check"}`;
      }, reduceMotion ? 0 : n * (name === "Binary" ? 220 : 35))));
      function go() {
        timers.forEach(clearTimeout); timers = [];
        [a, b].forEach((s) => [...s.children].forEach((x) => (x.className = "")));
        const target = 25 + rand(75), bin = [];
        for (let lo = 0, hi = 99; ;) { const mid = (lo + hi) >> 1; bin.push(mid); if (mid === target) break; if (mid < target) lo = mid + 1; else hi = mid - 1; }
        show(a, Array.from({ length: target + 1 }, (_, i) => i), target, ta, "Sequential");
        show(b, bin, target, tb, "Binary");
      }
      box.append(ta, a, tb, b, el("div", { class: "toy-row" }, button("Find a random number", go)), el("p", { class: "toy-hint", text: "Both look for the same number in a sorted list of 100." }));
    },

    // ---------- Security incident log ----------
    tickets(box) {
      const NAMES = ["Phishing email", "Lost laptop", "Weak password", "Unknown login", "Open port"];
      const list = el("ul", { class: "tickets" }), text = el("p", { class: "toy-hint", "aria-live": "polite", text: "Resolve them all." });
      const open = new Set();
      const add = (name) => {
        if (open.has(name)) { text.textContent = `Already logged: ${name.toLowerCase()}.`; return; }
        open.add(name);
        const li = el("li", {}, el("span", { text: name }), button("Resolve", () => {
          open.delete(name); li.classList.add("done"); li.querySelector("button").remove(); pluck(554.37);
          text.textContent = open.size ? `${open.size} still open.` : "All clear.";
          setTimeout(() => li.remove(), 900);
        }));
        list.append(li);
        text.textContent = `${open.size} open.`;
      };
      NAMES.slice(0, 3).forEach(add);
      text.textContent = "3 open. Logging the same one twice won't work.";
      box.append(list, el("div", { class: "toy-row" }, button("Log an incident", () => add(NAMES[rand(NAMES.length)]))), text);
    },
  };

  document.querySelectorAll("[data-toy]").forEach((box) => TOYS[box.dataset.toy](box));
})();
