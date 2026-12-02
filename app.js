// Pomodoro Focus Timer — client-side only, state in localStorage.
const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 100; // ring circumference for r=100
const DEFAULTS = { focus: 25, short: 5, long: 15 };
const MODE_LABELS = {
  focus: "Focus — stay on task",
  short: "Short break — stretch & breathe",
  long: "Long break — well earned, relax",
};

let durations = { ...DEFAULTS };
let mode = "focus";
let totalSeconds = durations.focus * 60;
let remaining = totalSeconds;
let running = false;
let timerId = null;
let completedInCycle = 0; // focus sessions in current cycle of 4

function todayKey() { return new Date().toISOString().slice(0, 10); }
function loadStats() {
  try { return JSON.parse(localStorage.getItem("pomodoro-stats") || "{}"); } catch { return {}; }
}
function saveStats(s) { localStorage.setItem("pomodoro-stats", JSON.stringify(s)); }
function loadTasks() {
  try { return JSON.parse(localStorage.getItem("pomodoro-tasks") || "[]"); } catch { return []; }
}
function saveTasks(t) { localStorage.setItem("pomodoro-tasks", JSON.stringify(t)); }

function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function render() {
  $("timeDisplay").textContent = fmt(remaining);
  $("modeLabel").textContent = MODE_LABELS[mode];
  $("ringFg").style.strokeDashoffset = String(CIRC * (1 - remaining / totalSeconds));
  document.querySelector(".ring-wrap").classList.toggle("break", mode !== "focus");
  document.title = fmt(remaining) + " · " + (mode === "focus" ? "Focus" : "Break") + " — Pomodoro";
  $("startPauseBtn").textContent = running ? "⏸ Pause" : "▶ Start";
  document.querySelectorAll(".mode-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.mode === mode));
  const dots = $("cycleDots");
  dots.innerHTML = "";
  for (let i = 0; i < 4; i++) {
    const d = document.createElement("span");
    if (i < completedInCycle) d.className = "done";
    dots.appendChild(d);
  }
  const stats = loadStats();
  const today = stats[todayKey()] || { sessions: 0, minutes: 0 };
  const total = Object.values(stats).reduce((a, d) => a + (d.sessions || 0), 0);
  $("statToday").textContent = today.sessions;
  $("statTotal").textContent = total;
  $("statStreak").textContent = completedInCycle;
  $("statMinutes").textContent = today.minutes + " min";
  const task = $("taskInput").value.trim();
  $("currentTask").textContent = task ? "🎯 Working on: " + task : "";
}

function setMode(next, resetTimer = true) {
  mode = next;
  totalSeconds = durations[mode] * 60;
  if (resetTimer) { remaining = totalSeconds; stop(); }
  render();
}

function tick() {
  remaining -= 1;
  if (remaining <= 0) { finishSession(); return; }
  render();
}
function start() {
  if (running) return;
  running = true;
  timerId = setInterval(tick, 1000);
  render();
}
function stop() {
  running = false;
  if (timerId) clearInterval(timerId);
  timerId = null;
  render();
}
function beep() {
  if (!$("soundOn").checked) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((delay, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = i === 2 ? 1046 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.3);
      o.start(ctx.currentTime + delay); o.stop(ctx.currentTime + delay + 0.32);
    });
  } catch { /* sound is optional */ }
}

function finishSession() {
  stop();
  beep();
  if (mode === "focus") {
    const stats = loadStats();
    const key = todayKey();
    stats[key] = stats[key] || { sessions: 0, minutes: 0 };
    stats[key].sessions += 1;
    stats[key].minutes += durations.focus;
    saveStats(stats);
    completedInCycle += 1;
    const longBreakDue = completedInCycle >= 4;
    if (longBreakDue) completedInCycle = 0;
    alert(longBreakDue
      ? "🎉 4 focus sessions done! Time for a long break."
      : "✅ Focus session done! Take a short break.");
    setMode(longBreakDue ? "long" : "short");
  } else {
    alert("Break over — ready for the next focus session?");
    setMode("focus");
  }
  if ($("autoStart").checked) start();
  render();
}

function renderTasks() {
  const tasks = loadTasks();
  const ul = $("taskList");
  ul.innerHTML = "";
  tasks.forEach((t, i) => {
    const li = document.createElement("li");
    if (t.done) li.className = "done";
    const box = document.createElement("input");
    box.type = "checkbox"; box.checked = !!t.done;
    box.setAttribute("aria-label", "Mark task done");
    box.addEventListener("change", () => {
      const all = loadTasks(); all[i].done = box.checked; saveTasks(all); renderTasks();
    });
    const span = document.createElement("span");
    span.textContent = t.text;
    const del = document.createElement("button");
    del.type = "button"; del.textContent = "✕"; del.setAttribute("aria-label", "Delete task");
    del.addEventListener("click", () => {
      saveTasks(loadTasks().filter((_, j) => j !== i)); renderTasks();
    });
    li.append(box, span, del);
    ul.appendChild(li);
  });
}

document.querySelectorAll(".mode-btn").forEach((b) =>
  b.addEventListener("click", () => setMode(b.dataset.mode)));
$("startPauseBtn").addEventListener("click", () => (running ? stop() : start()));
$("resetBtn").addEventListener("click", () => setMode(mode));
$("skipBtn").addEventListener("click", () => {
  stop();
  setMode(mode === "focus" ? "short" : "focus");
});
$("taskInput").addEventListener("input", render);
$("applySettings").addEventListener("click", () => {
  const read = (id, fallback) => {
    const v = parseInt($(id).value, 10);
    return Number.isFinite(v) && v > 0 ? v : fallback;
  };
  durations = {
    focus: read("focusLen", DEFAULTS.focus),
    short: read("shortLen", DEFAULTS.short),
    long: read("longLen", DEFAULTS.long),
  };
  setMode(mode);
});
$("taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("newTask").value.trim();
  if (!text) return;
  const tasks = loadTasks(); tasks.push({ text, done: false });
  saveTasks(tasks); $("newTask").value = ""; renderTasks();
});

renderTasks();
render();
