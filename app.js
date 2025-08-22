// ======= DOM =======
const dom = {
    habitName: document.getElementById("habitName"),
    habitTime: document.getElementById("habitTime"),
    habitColor: document.getElementById("habitColor"),
    addHabitBtn: document.getElementById("addHabitBtn"),
    searchInput: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
  
    totalHabits: document.getElementById("totalHabits"),
    todayCompleted: document.getElementById("todayCompleted"),
    bestStreak: document.getElementById("bestStreak"),
    sevenDayAvg: document.getElementById("sevenDayAvg"),
  
    quoteText: document.getElementById("quoteText"),
    quoteAuthor: document.getElementById("quoteAuthor"),
  
    habitList: document.getElementById("habitList"),
    emptyState: document.getElementById("emptyState"),
  };
  
  // ======= STORAGE =======
  const STORAGE_KEY = "smart-habits-v3";
  let habits = load() || [];
  
  // ======= QUOTES =======
  const QUOTES = [
    ["Push yourself, because no one else is going to do it for you.", "Anonymous"],
    ["Great things never come from comfort zones.", "Anonymous"],
    ["Dream it. Wish it. Do it.", "Anonymous"],
    ["Stay positive, work hard, make it happen.", "Anonymous"],
    ["Success doesn’t just find you. You have to go out and get it.", "Anonymous"],
    ["Don’t stop until you’re proud.", "Anonymous"],
    ["It’s going to be hard, but hard does not mean impossible.", "Anonymous"],
    ["Push harder than yesterday if you want a different tomorrow.", "Anonymous"],
    ["Little things make big days.", "Anonymous"],
    ["Don’t wait for opportunity. Create it.", "Anonymous"],
    ["The harder you work for something, the greater you’ll feel when you achieve it.", "Anonymous"],
    ["Dream bigger. Do bigger.", "Anonymous"],
    ["Don’t watch the clock; do what it does. Keep going.", "Anonymous"],
    ["Your limitation—it’s only your imagination.", "Anonymous"],
    ["Sometimes later becomes never. Do it now.", "Anonymous"],
    ["Work while they sleep. Learn while they party.", "Anonymous"],
    ["Hustle until you no longer need to introduce yourself.", "Anonymous"],
    ["Every day is a chance to get better.", "Anonymous"],
    ["Doubt kills more dreams than failure ever will.", "Anonymous"],
    ["Believe you can and you're halfway there.", "Anonymous"]
  ];
  
  // Auto Change Quote every 10s
  function changeQuote() {
    const [q, a] = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    dom.quoteText.style.opacity = 0;
    dom.quoteAuthor.style.opacity = 0;
  
    setTimeout(() => {
      dom.quoteText.textContent = q;
      dom.quoteAuthor.textContent = `— ${a}`;
      dom.quoteText.style.opacity = 1;
      dom.quoteAuthor.style.opacity = 1;
    }, 800);
  }
  setInterval(changeQuote, 10000);
  
  // ======= Helpers =======
  function todayISO() {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(Date.now() - tz).toISOString().slice(0, 10);
  }
  function dateOffsetISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      return [];
    }
  }
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  }
  
  // ======= CRUD =======
  function addHabit() {
    const name = dom.habitName.value.trim();
    if (!name) return;
  
    // Prevent Duplicate
    if (habits.some((h) => h.name.toLowerCase() === name.toLowerCase())) {
      alert("⚠️ This habit already exists!");
      return;
    }
  
    const color = dom.habitColor.value || "#7c3aed";
    const reminder = dom.habitTime.value || null;
  
    const h = {
      id: crypto.randomUUID(),
      name,
      color,
      reminder,
      createdAt: todayISO(),
      history: {}, // map of YYYY-MM-DD: true
      lastDone: null,
      streak: 0,
      badge: null,
    };
    habits.push(h);
    save();
    dom.habitName.value = "";
    dom.habitTime.value = "";
    render();
  }
  
  function updateHabit(id, patch) {
    const i = habits.findIndex((h) => h.id === id);
    if (i >= 0) {
      habits[i] = { ...habits[i], ...patch };
      save();
      render();
    }
  }
  
  function deleteHabit(id) {
    habits = habits.filter((h) => h.id !== id);
    save();
    render();
  }
  
  // ======= Toggle Today + Streak =======
  function toggleToday(id, checked) {
    const h = habits.find((h) => h.id === id);
    if (!h) return;
    const t = todayISO();
    if (checked) {
      h.history[t] = true;
      h.streak = computeStreak(h);
      h.lastDone = t;
  
      // Badge system
      if (h.streak === 7) {
        alert(`🔥 Congrats! "${h.name}" reached a 7-day streak!`);
        h.badge = "🔥 7-day Streak";
      }
      if (h.streak === 30) {
        alert(`🏆 Amazing! "${h.name}" completed 30 days!`);
        h.badge = "🏆 Gold Badge";
      }
    } else {
      delete h.history[t];
      h.streak = computeStreak(h);
      if (h.lastDone === t) h.lastDone = null;
    }
    save();
    renderStats();
  }
  
  function computeStreak(h) {
    let s = 0;
    for (let i = 0; i < 365; i++) {
      const d = dateOffsetISO(-i);
      if (h.history[d]) s++;
      else break;
    }
    return s;
  }
  
  // ======= Weekly Series (for 7-day avg) =======
  function computeWeeklySeries() {
    const series = [];
    const total = habits.length || 1;
    for (let i = -6; i <= 0; i++) {
      const d = dateOffsetISO(i);
      let done = 0;
      habits.forEach((h) => {
        if (h.history[d]) done++;
      });
      series.push({ date: d, percent: Math.round((done / total) * 100) });
    }
    return series;
  }
  
  // ======= Render =======
  function dotRow(h) {
    const row = [];
    for (let i = -6; i <= 0; i++) {
      const d = dateOffsetISO(i);
      row.push(`<span class="dot ${h.history[d] ? "on" : ""}"></span>`);
    }
    return row.join("");
  }
  
  function habitCard(h) {
    const t = todayISO();
    const checked = !!h.history[t];
    const el = document.createElement("div");
    el.className = "habit";
    el.innerHTML = `
      <div class="habit__left">
        <span class="habit__badge" style="background:${h.color}"></span>
        <div>
          <div class="habit__name">${h.name}</div>
          <div class="habit__sub">
            <span>${h.streak} day streak ${h.badge ? "• " + h.badge : ""}</span>
            <div class="week">${dotRow(h)}</div>
          </div>
        </div>
      </div>
      <div class="habit__right">
        <label class="toggle" title="Mark done for today">
          <input type="checkbox" ${checked ? "checked" : ""} data-id="${h.id}" class="toggle-today" />
          <span class="knob"></span>
        </label>
        <div class="actions">
          <button class="action" data-edit="${h.id}">Edit</button>
          <button class="action danger" data-del="${h.id}">Delete</button>
        </div>
      </div>
    `;
    return el;
  }
  
  function render() {
    const q = dom.searchInput.value.trim().toLowerCase();
    const filtered = habits.filter((h) => h.name.toLowerCase().includes(q));
  
    dom.habitList.innerHTML = "";
    filtered.forEach((h) => dom.habitList.appendChild(habitCard(h)));
    dom.emptyState.style.display = filtered.length ? "none" : "block";
  
    // attach events
    document.querySelectorAll(".toggle-today").forEach((inp) => {
      inp.addEventListener("change", (e) => {
        const id = e.target.getAttribute("data-id");
        toggleToday(id, e.target.checked);
      });
    });
    document.querySelectorAll("[data-del]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-del");
        if (confirm("Delete this habit?")) deleteHabit(id);
      };
    });
    document.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.getAttribute("data-edit");
        const h = habits.find((x) => x.id === id);
        if (!h) return;
        const name = prompt("Update habit name:", h.name);
        if (name === null) return;
        const color = prompt("Update color (hex):", h.color) || h.color;
        updateHabit(id, { name: name.trim() || h.name, color });
      };
    });
  
    renderStats();
  }
  
  function renderStats() {
    dom.totalHabits.textContent = habits.length;
    const t = todayISO();
    dom.todayCompleted.textContent = habits.filter((h) => h.history[t]).length;
    dom.bestStreak.textContent = habits.reduce((m, h) => Math.max(m, h.streak || 0), 0);
    const series = computeWeeklySeries();
    const avg = Math.round(series.reduce((s, x) => s + x.percent, 0) / series.length || 0);
    dom.sevenDayAvg.textContent = `${avg}%`;
  }
  
  // ======= Events =======
  dom.addHabitBtn.addEventListener("click", addHabit);
  dom.habitName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addHabit();
  });
  dom.searchInput.addEventListener("input", render);
  dom.clearSearch.addEventListener("click", () => {
    dom.searchInput.value = "";
    render();
  });
  
  // ======= Init =======
  changeQuote();
  render();
  