(() => {
  const recipeInput = document.getElementById("recipeInput");
  const sampleBtn = document.getElementById("sampleBtn");
  const scaleSlider = document.getElementById("scaleSlider");
  const scaleLabel = document.getElementById("scaleLabel");
  const gramsToggle = document.getElementById("gramsToggle");
  const scaledOutput = document.getElementById("scaledOutput");
  const chipBtns = document.querySelectorAll(".chip-btn");
  const wakeLockBtn = document.getElementById("wakeLockBtn");

  const timerLabel = document.getElementById("timerLabel");
  const timerMins = document.getElementById("timerMins");
  const timerSecs = document.getElementById("timerSecs");
  const addTimerBtn = document.getElementById("addTimerBtn");
  const timersList = document.getElementById("timersList");

  // Built-in grams-per-cup table for common ingredients
  const GRAMS_PER_CUP = [
    { match: /all[- ]purpose flour|ap flour|flour/i, g: 120 },
    { match: /brown sugar/i, g: 213 },
    { match: /powdered sugar|confectioners/i, g: 115 },
    { match: /sugar/i, g: 200 },
    { match: /butter/i, g: 227 },
    { match: /milk|water|broth|cream/i, g: 240 },
    { match: /oil/i, g: 218 },
    { match: /oats/i, g: 90 },
    { match: /cocoa/i, g: 85 },
    { match: /honey|maple syrup/i, g: 340 },
    { match: /rice/i, g: 185 },
    { match: /salt/i, g: 288 }
  ];

  const UNICODE_FRACTIONS = {
    "¼": "1/4", "½": "1/2", "¾": "3/4",
    "⅓": "1/3", "⅔": "2/3", "⅛": "1/8",
    "⅜": "3/8", "⅝": "5/8", "⅞": "7/8"
  };

  function normalizeFractions(text) {
    let out = text;
    for (const [char, frac] of Object.entries(UNICODE_FRACTIONS)) {
      out = out.replace(new RegExp(`(\\d)${char}`, "g"), `$1 ${frac}`);
      out = out.replace(new RegExp(char, "g"), frac);
    }
    return out;
  }

  function parseQuantity(str) {
    const trimmed = str.trim();
    if (/^\d+\s+\d+\/\d+$/.test(trimmed)) {
      const [whole, frac] = trimmed.split(/\s+/);
      const [num, den] = frac.split("/").map(Number);
      return Number(whole) + num / den;
    }
    if (/^\d+\/\d+$/.test(trimmed)) {
      const [num, den] = trimmed.split("/").map(Number);
      return num / den;
    }
    return parseFloat(trimmed);
  }

  function formatKitchenNumber(value) {
    const whole = Math.floor(value);
    const rem = value - whole;
    const fractions = [
      [0, ""], [1 / 8, "1/8"], [1 / 4, "1/4"], [1 / 3, "1/3"],
      [3 / 8, "3/8"], [1 / 2, "1/2"], [5 / 8, "5/8"],
      [2 / 3, "2/3"], [3 / 4, "3/4"], [7 / 8, "7/8"], [1, "1"]
    ];

    let closest = fractions[0];
    let minDiff = Infinity;
    for (const f of fractions) {
      const diff = Math.abs(rem - f[0]);
      if (diff < minDiff) {
        minDiff = diff;
        closest = f;
      }
    }

    if (closest[0] === 1) return String(whole + 1);
    if (whole === 0 && closest[1]) return closest[1];
    if (whole > 0 && closest[1]) return `${whole} ${closest[1]}`;
    return String(whole);
  }

  function estimateGrams(qty, restOfLine) {
    const unitMatch = restOfLine.match(/^\s*(cups?|c\.|tbsp\.?|tablespoons?|tsp\.?|teaspoons?)\b/i);
    if (!unitMatch) return null;

    const unit = unitMatch[1].toLowerCase();
    let cups = 0;
    if (unit.startsWith("c")) cups = qty;
    else if (unit.startsWith("tbsp") || unit.startsWith("tablespoon")) cups = qty / 16;
    else if (unit.startsWith("tsp") || unit.startsWith("teaspoon")) cups = qty / 48;

    const found = GRAMS_PER_CUP.find((item) => item.match.test(restOfLine));
    if (!found) return null;
    return Math.round(cups * found.g);
  }

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderScaledRecipe() {
    const raw = recipeInput.value.trim();
    const scale = parseFloat(scaleSlider.value);
    scaleLabel.textContent = `${scale}x`;

    chipBtns.forEach((b) =>
      b.classList.toggle("selected", parseFloat(b.dataset.scale) === scale)
    );

    if (!raw) {
      scaledOutput.innerHTML = `<li class="muted">Paste ingredients above to scale them automatically.</li>`;
      return;
    }

    const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    scaledOutput.innerHTML = lines
      .map((line) => {
        const clean = normalizeFractions(line.trim());
        const match = clean.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)(.*)$/);
        if (!match) return `<li>${escapeHtml(line)}</li>`;

        const baseQty = parseQuantity(match[1]);
        const rest = match[2];
        if (isNaN(baseQty)) return `<li>${escapeHtml(line)}</li>`;

        const scaledQty = baseQty * scale;
        const formattedQty = formatKitchenNumber(scaledQty);
        const grams = gramsToggle.checked ? estimateGrams(scaledQty, rest) : null;
        const gramHtml = grams ? `<span class="gram-badge">~${grams}g</span>` : "";

        return `<li><strong>${escapeHtml(formattedQty)}</strong>${escapeHtml(rest)}${gramHtml}</li>`;
      })
      .join("");
  }

  sampleBtn.addEventListener("click", () => {
    recipeInput.value = [
      "2 1/4 cups all-purpose flour",
      "3/4 cup brown sugar",
      "1/2 cup sugar",
      "1 cup butter, softened",
      "2 large eggs",
      "1 tsp salt",
      "2 tbsp milk"
    ].join("\n");
    renderScaledRecipe();
  });

  recipeInput.addEventListener("input", renderScaledRecipe);
  scaleSlider.addEventListener("input", renderScaledRecipe);
  gramsToggle.addEventListener("change", renderScaledRecipe);

  chipBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scaleSlider.value = btn.dataset.scale;
      renderScaledRecipe();
    });
  });

  // --- Synthesized Chime for Finished Timers ---
  function playChime() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174, 1318].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.45);
    });
  }

  // --- Multi-Timer ---
  let timers = [];
  let nextId = 1;

  function formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = String(totalSeconds % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function renderTimers() {
    if (timers.length === 0) {
      timersList.innerHTML = `<p class="muted">No active timers.</p>`;
      return;
    }

    timersList.innerHTML = timers
      .map(
        (t) => `
      <div class="timer-card ${t.remaining === 0 ? "done" : ""}">
        <div>
          <strong>${escapeHtml(t.name)}</strong>
          <div class="timer-time">${t.remaining === 0 ? "DONE!" : formatTime(t.remaining)}</div>
        </div>
        <div class="timer-actions">
          <button class="small-btn" data-toggle="${t.id}" type="button">${t.running ? "Pause" : "Start"}</button>
          <button class="small-btn" data-reset="${t.id}" type="button">Reset</button>
          <button class="small-btn" data-delete="${t.id}" type="button">✕</button>
        </div>
      </div>`
      )
      .join("");
  }

  addTimerBtn.addEventListener("click", () => {
    const mins = parseInt(timerMins.value, 10) || 0;
    const secs = parseInt(timerSecs.value, 10) || 0;
    const total = mins * 60 + secs;
    if (total <= 0) return;

    timers.push({
      id: nextId++,
      name: timerLabel.value.trim() || `Timer ${timers.length + 1}`,
      initial: total,
      remaining: total,
      running: true
    });

    timerLabel.value = "";
    renderTimers();
  });

  timersList.addEventListener("click", (e) => {
    const toggleId = Number(e.target.getAttribute("data-toggle"));
    const resetId = Number(e.target.getAttribute("data-reset"));
    const delId = Number(e.target.getAttribute("data-delete"));

    if (toggleId) {
      const t = timers.find((x) => x.id === toggleId);
      if (t && t.remaining > 0) t.running = !t.running;
      renderTimers();
    }
    if (resetId) {
      const t = timers.find((x) => x.id === resetId);
      if (t) {
        t.remaining = t.initial;
        t.running = false;
      }
      renderTimers();
    }
    if (delId) {
      timers = timers.filter((x) => x.id !== delId);
      renderTimers();
    }
  });

  setInterval(() => {
    let changed = false;
    timers.forEach((t) => {
      if (t.running && t.remaining > 0) {
        t.remaining -= 1;
        changed = true;
        if (t.remaining === 0) {
          t.running = false;
          playChime();
        }
      }
    });
    if (changed) renderTimers();
  }, 1000);

  // --- Screen Wake Lock ---
  let wakeLock = null;
  wakeLockBtn.addEventListener("click", async () => {
    if (!("wakeLock" in navigator)) {
      wakeLockBtn.textContent = "💡 Wake Lock Unsupported";
      return;
    }
    if (wakeLock) {
      await wakeLock.release();
      wakeLock = null;
      wakeLockBtn.textContent = "💡 Keep Screen Awake: Off";
      wakeLockBtn.classList.remove("active");
    } else {
      try {
        wakeLock = await navigator.wakeLock.request("screen");
        wakeLockBtn.textContent = "💡 Keep Screen Awake: ON";
        wakeLockBtn.classList.add("active");
      } catch {
        wakeLockBtn.textContent = "💡 Wake Lock Blocked";
      }
    }
  });
})();
