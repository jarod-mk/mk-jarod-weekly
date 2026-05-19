const dayNames = ["월요일", "화요일", "수요일", "목요일", "금요일", "토요일", "일요일"];
const shortDays = ["월", "화", "수", "목", "금", "토", "일"];
const categories = [
  { name: "공부", color: "#3d72c9" },
  { name: "업무", color: "#2f8f66" },
  { name: "운동", color: "#c24c43" },
  { name: "수업", color: "#7d5bbd" },
  { name: "약속", color: "#d08a2e" },
  { name: "휴식", color: "#777d86" },
  { name: "중요", color: "#d5b431" },
  { name: "개인", color: "#168a9f" }
];

const state = {
  anchor: startOfWeek(new Date()),
  mode: "simple",
  data: loadData(),
  cloud: {
    client: null,
    user: null,
    configured: false,
    saveTimer: null,
    loading: false
  }
};

const els = {
  title: document.querySelector("#plannerTitle"),
  weekLabel: document.querySelector("#weekLabel"),
  completionRate: document.querySelector("#completionRate"),
  eventCount: document.querySelector("#eventCount"),
  todayCount: document.querySelector("#todayCount"),
  simpleView: document.querySelector("#simpleView"),
  timeView: document.querySelector("#timeView"),
  focusView: document.querySelector("#focusView"),
  goalInput: document.querySelector("#goalInput"),
  noteInput: document.querySelector("#noteInput"),
  dialog: document.querySelector("#eventDialog"),
  form: document.querySelector("#eventForm"),
  autoDialog: document.querySelector("#autoDialog"),
  autoForm: document.querySelector("#autoForm"),
  syncDialog: document.querySelector("#syncDialog"),
  syncStatus: document.querySelector("#syncStatus"),
  syncBtn: document.querySelector("#syncBtn"),
  syncMessage: document.querySelector("#syncMessage")
};

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, amount) {
  const d = new Date(date);
  d.setDate(d.getDate() + amount);
  return d;
}

function weekKey(date = state.anchor) {
  return date.toISOString().slice(0, 10);
}

function formatDate(date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function loadData() {
  try {
    return JSON.parse(localStorage.getItem("weekly-planner-data")) || { weeks: {}, recurring: [] };
  } catch {
    return { weeks: {}, recurring: [] };
  }
}

function saveData() {
  localStorage.setItem("weekly-planner-data", JSON.stringify(state.data));
  queueCloudSave();
}

function ensureWeek() {
  const key = weekKey();
  if (!state.data.weeks[key]) {
    state.data.weeks[key] = {
      title: "나의 주간일정표",
      goals: "",
      notes: "",
      events: []
    };
  }
  return state.data.weeks[key];
}

function allEventsForWeek() {
  const week = ensureWeek();
  const recurring = state.data.recurring.map(event => ({ ...event, recurringSource: true }));
  return [...week.events, ...recurring].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
}

function getCategory(name) {
  return categories.find(item => item.name === name) || categories.at(-1);
}

function render() {
  const week = ensureWeek();
  const start = state.anchor;
  const end = addDays(start, 6);
  els.title.textContent = week.title;
  els.weekLabel.textContent = `${start.getFullYear()}년 ${formatDate(start)} - ${formatDate(end)}`;
  els.goalInput.value = week.goals || "";
  els.noteInput.value = week.notes || "";
  renderSummary();
  renderSyncStatus();
  renderSimple();
  renderTime();
  renderFocus();
  setMode(state.mode);
}

function renderSyncStatus(message = "") {
  const configured = state.cloud.configured;
  const signedIn = Boolean(state.cloud.user);
  if (!configured) {
    els.syncStatus.textContent = "Supabase 설정 전: 이 기기에 저장 중";
    els.syncBtn.textContent = "동기화 설정";
    return;
  }
  if (!signedIn) {
    els.syncStatus.textContent = message || "로그인하면 여러 기기에서 동기화됩니다";
    els.syncBtn.textContent = "로그인";
    return;
  }
  els.syncStatus.textContent = message || `${state.cloud.user.email} 계정으로 동기화 중`;
  els.syncBtn.textContent = "계정";
}

function renderSummary() {
  const events = allEventsForWeek();
  const done = events.filter(event => event.done).length;
  const todayIndex = Math.floor((startOfWeek(new Date()) - state.anchor) / 86400000) * -1;
  const todayEvents = todayIndex >= 0 && todayIndex < 7 ? events.filter(event => event.day === todayIndex) : [];
  els.completionRate.textContent = events.length ? `${Math.round((done / events.length) * 100)}%` : "0%";
  els.eventCount.textContent = `${events.length}개`;
  els.todayCount.textContent = `${todayEvents.length}개`;
}

function renderSimple() {
  const events = allEventsForWeek();
  els.simpleView.innerHTML = `<div class="simple-grid">${dayNames.map((day, index) => {
    const date = addDays(state.anchor, index);
    const items = events.filter(event => event.day === index).map(eventCard).join("");
    return `<article class="day-column" data-day="${index}">
      <div class="day-head">${day} <span class="day-date">${formatDate(date)}</span></div>
      <div class="day-events">${items || `<button class="event-chip empty-add" data-add-day="${index}" style="--chip:#d4cfc7">＋ 일정 추가</button>`}</div>
    </article>`;
  }).join("")}</div>`;
}

function eventCard(event) {
  const category = getCategory(event.category);
  const repeatMark = event.repeat ? " · 반복" : "";
  return `<button class="event-chip ${event.done ? "done" : ""}" data-event-id="${event.id}" data-recurring="${event.recurringSource ? "1" : "0"}" style="--chip:${category.color}">
    <span class="event-title">${escapeHtml(event.title)}</span>
    <span class="event-meta">${event.start} - ${event.end} · ${event.category}${repeatMark}</span>
  </button>`;
}

function renderTime() {
  const events = allEventsForWeek();
  let html = `<div class="time-grid-wrap"><div class="time-grid"><div class="time-head"></div>`;
  html += dayNames.map((day, index) => `<div class="time-head">${day}<span class="day-date">${formatDate(addDays(state.anchor, index))}</span></div>`).join("");
  for (let hour = 6; hour <= 24; hour += 1) {
    const label = `${String(hour).padStart(2, "0")}:00`;
    html += `<div class="time-cell time-label">${label}</div>`;
    for (let day = 0; day < 7; day += 1) {
      const slotEvents = events.filter(event => event.day === day && Number(event.start.slice(0, 2)) === hour);
      html += `<div class="time-slot" data-slot-day="${day}" data-slot-time="${label}">
        ${slotEvents.map(timeEvent).join("")}
      </div>`;
    }
  }
  html += `</div></div>`;
  els.timeView.innerHTML = html;
}

function timeEvent(event) {
  const category = getCategory(event.category);
  return `<button class="time-event ${event.done ? "done" : ""}" data-event-id="${event.id}" data-recurring="${event.recurringSource ? "1" : "0"}" style="--chip:${category.color}">
    ${escapeHtml(event.title)}<br><span>${event.start}-${event.end}</span>
  </button>`;
}

function renderFocus() {
  const today = new Date();
  const index = Math.round((startOfWeek(today) - state.anchor) / -86400000);
  const events = allEventsForWeek().filter(event => event.day === index);
  if (index < 0 || index > 6) {
    els.focusView.innerHTML = `<div class="empty-state">선택한 주에는 오늘 날짜가 없습니다.</div>`;
    return;
  }
  els.focusView.innerHTML = events.length
    ? `<div class="focus-list">${events.map(eventCard).join("")}</div>`
    : `<div class="empty-state">오늘 일정이 없습니다. 가볍게 하나 추가해볼까요?</div>`;
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".mode-tabs button").forEach(button => button.classList.remove("active"));
  document.querySelector("#simpleMode").classList.toggle("active", mode === "simple");
  document.querySelector("#timeMode").classList.toggle("active", mode === "time");
  document.querySelector("#focusMode").classList.toggle("active", mode === "focus");
  els.simpleView.classList.toggle("hidden", mode !== "simple");
  els.timeView.classList.toggle("hidden", mode !== "time");
  els.focusView.classList.toggle("hidden", mode !== "focus");
}

function openEventDialog(event = null, defaults = {}) {
  const defaultStart = sanitizeStartTime(defaults.start || "09:00");
  const defaultEnd = defaults.end || addOneHour(defaultStart);
  document.querySelector("#dialogTitle").textContent = event ? "일정 수정" : "일정 추가";
  document.querySelector("#eventId").value = event?.id || "";
  document.querySelector("#eventTitle").value = event?.title || "";
  document.querySelector("#eventDay").value = event?.day ?? defaults.day ?? 0;
  document.querySelector("#eventCategory").value = event?.category || "개인";
  document.querySelector("#startTime").value = event?.start || defaultStart;
  document.querySelector("#endTime").value = event?.end || defaultEnd;
  document.querySelector("#eventMemo").value = event?.memo || "";
  document.querySelector("#eventDone").checked = Boolean(event?.done);
  document.querySelector("#eventRepeat").checked = Boolean(event?.repeat || event?.recurringSource);
  document.querySelector("#eventNotify").checked = Boolean(event?.notify);
  document.querySelector("#deleteEventBtn").style.visibility = event ? "visible" : "hidden";
  els.dialog.showModal();
}

function sanitizeStartTime(time) {
  return time === "24:00" ? "23:00" : time;
}

function addOneHour(time) {
  const [hour, minute] = time.split(":").map(Number);
  const nextHour = Math.min(hour + 1, 23);
  const nextMinute = hour >= 23 ? 59 : minute;
  return `${String(nextHour).padStart(2, "0")}:${String(nextMinute).padStart(2, "0")}`;
}

function saveEventFromForm() {
  const id = document.querySelector("#eventId").value || crypto.randomUUID();
  const repeat = document.querySelector("#eventRepeat").checked;
  const event = {
    id,
    title: document.querySelector("#eventTitle").value.trim(),
    day: Number(document.querySelector("#eventDay").value),
    category: document.querySelector("#eventCategory").value,
    start: document.querySelector("#startTime").value,
    end: document.querySelector("#endTime").value,
    memo: document.querySelector("#eventMemo").value.trim(),
    done: document.querySelector("#eventDone").checked,
    repeat,
    notify: document.querySelector("#eventNotify").checked
  };
  if (!event.title) return;
  const week = ensureWeek();
  week.events = week.events.filter(item => item.id !== id);
  state.data.recurring = state.data.recurring.filter(item => item.id !== id);
  if (repeat) state.data.recurring.push(event);
  else week.events.push(event);
  saveData();
  scheduleNotification(event);
  render();
}

function deleteCurrentEvent() {
  const id = document.querySelector("#eventId").value;
  const week = ensureWeek();
  week.events = week.events.filter(item => item.id !== id);
  state.data.recurring = state.data.recurring.filter(item => item.id !== id);
  saveData();
  render();
  els.dialog.close();
}

function findEvent(id) {
  return allEventsForWeek().find(event => event.id === id);
}

function scheduleNotification(event) {
  if (!event.notify || !("Notification" in window)) return;
  if (Notification.permission === "default") Notification.requestPermission();
}

function runAutoPlan() {
  const lines = document.querySelector("#autoInput").value.split("\n").map(line => line.trim()).filter(Boolean);
  const slots = [
    { day: 0, start: "19:00", end: "20:00" },
    { day: 1, start: "20:00", end: "21:00" },
    { day: 2, start: "19:00", end: "20:00" },
    { day: 3, start: "20:00", end: "21:00" },
    { day: 4, start: "18:00", end: "19:00" },
    { day: 5, start: "10:00", end: "11:00" },
    { day: 6, start: "16:00", end: "17:00" }
  ];
  const week = ensureWeek();
  lines.forEach((line, index) => {
    const slot = slots[index % slots.length];
    const category = guessCategory(line);
    week.events.push({
      id: crypto.randomUUID(),
      title: line.replace(/\s*\d+\s*(시간|분)\s*/g, "").trim() || line,
      day: slot.day,
      category,
      start: slot.start,
      end: slot.end,
      memo: "자동 배치됨",
      done: false,
      repeat: false,
      notify: false
    });
  });
  saveData();
  render();
}

function guessCategory(text) {
  if (/공부|수학|영어|독서|복습|예습|단어/.test(text)) return "공부";
  if (/회의|업무|프로젝트|작업/.test(text)) return "업무";
  if (/운동|헬스|러닝|요가/.test(text)) return "운동";
  if (/수업|학원|강의/.test(text)) return "수업";
  if (/약속|만남|식사/.test(text)) return "약속";
  if (/휴식|쉬기|잠/.test(text)) return "휴식";
  return "개인";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function bindEvents() {
  document.querySelector("#eventDay").innerHTML = dayNames.map((day, i) => `<option value="${i}">${day}</option>`).join("");
  document.querySelector("#eventCategory").innerHTML = categories.map(item => `<option value="${item.name}">${item.name}</option>`).join("");
  document.querySelector("#prevWeek").addEventListener("click", () => { state.anchor = addDays(state.anchor, -7); render(); });
  document.querySelector("#nextWeek").addEventListener("click", () => { state.anchor = addDays(state.anchor, 7); render(); });
  document.querySelector("#todayBtn").addEventListener("click", () => { state.anchor = startOfWeek(new Date()); render(); });
  document.querySelector("#simpleMode").addEventListener("click", () => setMode("simple"));
  document.querySelector("#timeMode").addEventListener("click", () => setMode("time"));
  document.querySelector("#focusMode").addEventListener("click", () => setMode("focus"));
  document.querySelector("#addEventBtn").addEventListener("click", () => openEventDialog());
  document.querySelector("#floatingAdd").addEventListener("click", () => openEventDialog());
  document.querySelector("#printBtn").addEventListener("click", () => window.print());
  document.querySelector("#autoPlanBtn").addEventListener("click", () => els.autoDialog.showModal());
  document.querySelector("#runAutoPlanBtn").addEventListener("click", runAutoPlan);
  document.querySelector("#deleteEventBtn").addEventListener("click", deleteCurrentEvent);
  document.querySelector("#syncBtn").addEventListener("click", () => openSyncDialog());
  document.querySelector("#signInBtn").addEventListener("click", signIn);
  document.querySelector("#signUpBtn").addEventListener("click", signUp);
  document.querySelector("#signOutBtn").addEventListener("click", signOut);
  els.form.addEventListener("submit", saveEventFromForm);
  els.title.addEventListener("input", () => { ensureWeek().title = els.title.textContent.trim() || "나의 주간일정표"; saveData(); });
  els.goalInput.addEventListener("input", () => { ensureWeek().goals = els.goalInput.value; saveData(); });
  els.noteInput.addEventListener("input", () => { ensureWeek().notes = els.noteInput.value; saveData(); });
  document.addEventListener("click", event => {
    const eventButton = event.target.closest("[data-event-id]");
    const addButton = event.target.closest("[data-add-day]");
    const slot = event.target.closest("[data-slot-day]");
    if (eventButton) openEventDialog(findEvent(eventButton.dataset.eventId));
    else if (addButton) openEventDialog(null, { day: Number(addButton.dataset.addDay) });
    else if (slot && !event.target.closest(".time-event")) openEventDialog(null, { day: Number(slot.dataset.slotDay), start: slot.dataset.slotTime });
  });
}

function getSupabaseConfig() {
  const config = window.WEEKLY_PLANNER_SUPABASE || {};
  const url = config.url || "";
  const anonKey = config.anonKey || "";
  const hasPlaceholders = anonKey.includes("YOUR_SUPABASE") || !anonKey || !url;
  return { url, anonKey, ready: !hasPlaceholders };
}

async function initSupabase() {
  const config = getSupabaseConfig();
  state.cloud.configured = Boolean(window.supabase && config.ready);
  if (!state.cloud.configured) {
    renderSyncStatus();
    return;
  }

  state.cloud.client = window.supabase.createClient(config.url, config.anonKey);
  const { data } = await state.cloud.client.auth.getSession();
  state.cloud.user = data.session?.user || null;
  state.cloud.client.auth.onAuthStateChange(async (_event, session) => {
    state.cloud.user = session?.user || null;
    if (state.cloud.user) await loadCloudData();
    render();
  });

  if (state.cloud.user) await loadCloudData();
  renderSyncStatus();
}

function openSyncDialog() {
  els.syncMessage.textContent = state.cloud.configured
    ? ""
    : "supabase-config.js에 anon key를 넣으면 로그인을 사용할 수 있습니다.";
  document.querySelector("#signOutBtn").style.visibility = state.cloud.user ? "visible" : "hidden";
  els.syncDialog.showModal();
}

async function signIn() {
  if (!state.cloud.configured) {
    els.syncMessage.textContent = "먼저 supabase-config.js에 anon key를 넣어주세요.";
    return;
  }
  const email = document.querySelector("#syncEmail").value.trim();
  const password = document.querySelector("#syncPassword").value;
  const { error } = await state.cloud.client.auth.signInWithPassword({ email, password });
  if (error) {
    els.syncMessage.textContent = error.message;
    return;
  }
  els.syncMessage.textContent = "로그인되었습니다.";
  els.syncDialog.close();
}

async function signUp() {
  if (!state.cloud.configured) {
    els.syncMessage.textContent = "먼저 supabase-config.js에 anon key를 넣어주세요.";
    return;
  }
  const email = document.querySelector("#syncEmail").value.trim();
  const password = document.querySelector("#syncPassword").value;
  const { error } = await state.cloud.client.auth.signUp({ email, password });
  if (error) {
    els.syncMessage.textContent = error.message;
    return;
  }
  els.syncMessage.textContent = "가입되었습니다. 이메일 확인 설정이 켜져 있다면 메일함을 확인해주세요.";
}

async function signOut() {
  if (!state.cloud.client) return;
  await state.cloud.client.auth.signOut();
  state.cloud.user = null;
  els.syncDialog.close();
  render();
}

async function loadCloudData() {
  if (!state.cloud.client || !state.cloud.user || state.cloud.loading) return;
  state.cloud.loading = true;
  renderSyncStatus("클라우드 데이터를 불러오는 중");
  const { data, error } = await state.cloud.client
    .from("weekly_planner_data")
    .select("planner_data")
    .eq("user_id", state.cloud.user.id)
    .maybeSingle();

  if (error) {
    renderSyncStatus(`동기화 오류: ${error.message}`);
    state.cloud.loading = false;
    return;
  }

  if (data?.planner_data) {
    state.data = normalizePlannerData(data.planner_data);
    localStorage.setItem("weekly-planner-data", JSON.stringify(state.data));
  } else {
    await saveCloudDataNow();
  }
  state.cloud.loading = false;
  renderSyncStatus("동기화 완료");
}

function queueCloudSave() {
  if (!state.cloud.client || !state.cloud.user || state.cloud.loading) return;
  clearTimeout(state.cloud.saveTimer);
  state.cloud.saveTimer = setTimeout(saveCloudDataNow, 600);
}

async function saveCloudDataNow() {
  if (!state.cloud.client || !state.cloud.user) return;
  renderSyncStatus("클라우드에 저장 중");
  const { error } = await state.cloud.client.from("weekly_planner_data").upsert({
    user_id: state.cloud.user.id,
    planner_data: state.data,
    updated_at: new Date().toISOString()
  });
  renderSyncStatus(error ? `동기화 오류: ${error.message}` : "동기화 완료");
}

function normalizePlannerData(data) {
  return {
    weeks: data?.weeks && typeof data.weeks === "object" ? data.weeks : {},
    recurring: Array.isArray(data?.recurring) ? data.recurring : []
  };
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

bindEvents();
render();
initSupabase();
