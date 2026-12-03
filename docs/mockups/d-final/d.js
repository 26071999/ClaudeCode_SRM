// Mockup D: the chosen look (mockup C) made clickable.
// State lives in localStorage, so a change on the pipeline shows on the dashboard.
const KEY = "accountable-mockup-d";
const PAGE = document.body.dataset.page;

const ORG_INDUSTRY = {
  "Northwind Logistics": "Logistics", "Harbor Health": "Healthcare", "Ironbridge Manufacturing": "Manufacturing",
  "Lakeview College": "Education", "Maple & Pine Retail": "Retail", "Crestline Finance": "Finance",
  "Brightpath Software": "Software", "Summit Dental Group": "Healthcare",
};
const ORGS = Object.keys(ORG_INDUSTRY).sort();
// Revenue won Jan to Nov 2026 by industry (deals not shown on the board). December comes from the board's Won deals.
const WON_BASE_BY_INDUSTRY = { Healthcare: 82400, Manufacturing: 84250, Finance: 71900, Retail: 61900, Logistics: 21500, Software: 10000, Education: 8200 };
const SERIES = ["var(--sea-green)", "var(--marigold)", "var(--coral)", "var(--cerulean)"];
const NUM_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

// ---------- state ----------
DEALS.forEach((d, i) => (d.id = i + 1));
FOLLOW_UPS.forEach((f, i) => (f.id = i + 1));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function save() {
  localStorage.setItem(KEY, JSON.stringify({
    deals: DEALS.map((d) => ({ ...d, close: d.close ? iso(d.close) : null })),
    done: FOLLOW_UPS.filter((f) => f.done).map((f) => f.id),
    activity: ACTIVITY.map((a) => ({ ...a, when: a.when.toISOString() })),
  }));
}
(function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  const s = JSON.parse(raw);
  DEALS.splice(0, DEALS.length, ...s.deals.map((d) => ({ ...d, close: d.close ? parseDate(d.close) : null })));
  FOLLOW_UPS.forEach((f) => (f.done = s.done.includes(f.id)));
  ACTIVITY.splice(0, ACTIVITY.length, ...s.activity.map((a) => ({ ...a, when: new Date(a.when) })));
})();
const nowToday = () => { const n = new Date(); return new Date(2026, 11, 3, n.getHours(), n.getMinutes()); };
const inMonth = (d, y, m) => d.close && d.close.getFullYear() === y && d.close.getMonth() === m;

// December figures come from the board, so moving a deal to Won changes them
function syncMonth() {
  const dec = DEALS.filter((d) => inMonth(d, 2026, 11));
  REVENUE[11] = dec.filter((d) => d.stage === "won").reduce((a, d) => a + d.value, 0);
  WON_COUNT[11] = dec.filter((d) => d.stage === "won").length;
  LOST_COUNT[11] = dec.filter((d) => d.stage === "lost").length;
}
const lateCount = () => DEALS.filter(isLate).length;
const openFollowUps = () => FOLLOW_UPS.filter((f) => !f.done);
const overdue = () => openFollowUps().filter((f) => f.due < TODAY);

// ---------- shared UI ----------
function toast(msg, action) {
  let box = document.querySelector(".toasts");
  if (!box) { box = document.createElement("div"); box.className = "toasts"; document.body.append(box); }
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<i></i><span>${msg}</span>${action ? `<button class="btn btn-quiet" style="height:28px;padding:0 10px;margin-left:8px">${action.label}</button>` : ""}`;
  if (action) t.querySelector("button").onclick = () => { action.run(); t.remove(); };
  box.append(t);
  setTimeout(() => t.remove(), 4000);
}

function rail() {
  const pages = { dashboard: "dashboard.html", pipeline: "pipeline.html" };
  return `<div class="rail-mark">A</div>
    ${NAV.map(([k, l]) => `<a ${pages[k] ? `href="${pages[k]}"` : `data-soon="${l}"`} class="${k === PAGE ? "on" : ""}" title="${l}">${icon(k, 20)}${l === "Organizations" ? "Orgs" : l}</a>`).join("")}
    <button class="rail-reset" data-reset title="Put the sample data back">Reset data</button>
    <div class="rail-me">S</div>`;
}

function shareBar() {
  const tot = openTotals();
  const stats = OPEN.map((k) => ({ s: stageOf(k), ...stageStats(k) }));
  return `<div class="share">${stats.map((x) => `<div title="${x.s.label}: ${money(x.value)}" data-go="pipeline.html#${x.s.key}" style="--c:${x.s.color};flex:${x.value || 0.0001}"></div>`).join("")}</div>
    <div class="share-keys">${stats.map((x) => `<a href="pipeline.html#${x.s.key}" style="--c:${x.s.color}">
      <div class="sk-top"><i></i>${x.s.label}<span>${x.count} deals · ${tot.value ? Math.round((x.value / tot.value) * 100) : 0}%</span></div>
      <div class="sk-val">${money(x.value)}</div><div class="sk-exp">expected ${money(x.expected)}</div></a>`).join("")}</div>`;
}

document.addEventListener("click", (e) => {
  const soon = e.target.closest("[data-soon]");
  if (soon) { e.preventDefault(); toast(`${soon.dataset.soon} is not part of this mockup`); return; }
  const go = e.target.closest("[data-go]");
  if (go) { location.href = go.dataset.go; return; }
  if (e.target.closest("[data-reset]")) { localStorage.removeItem(KEY); location.reload(); }
});
document.querySelector("[data-render=rail]").innerHTML = rail();

// =====================================================================
// Dashboard
// =====================================================================
function pieData() {
  const by = { ...WON_BASE_BY_INDUSTRY };
  DEALS.filter((d) => d.stage === "won" && inMonth(d, 2026, 11)).forEach((d) => {
    const ind = ORG_INDUSTRY[d.org] || "Other";
    by[ind] = (by[ind] || 0) + d.value;
  });
  const sorted = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 4).map(([label, value], i) => ({ label, value, color: SERIES[i] }));
  const rest = sorted.slice(4);
  if (rest.length) top.push({ label: "Other", value: rest.reduce((a, r) => a + r[1], 0), color: "var(--slate)", note: rest.map((r) => r[0]).join(", ") });
  return top;
}
function pie() {
  const data = pieData(), total = data.reduce((a, d) => a + d.value, 0);
  const R = 80, C = 2 * Math.PI * R, GAP = 3;
  let off = 0;
  const slices = data.map((d, i) => {
    const len = (d.value / total) * C;
    const s = `<circle class="slice" data-i="${i}" cx="110" cy="110" r="${R}" fill="none" stroke="${d.color}" stroke-width="28"
      stroke-dasharray="${Math.max(len - GAP, 0)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 110 110)"/>`;
    off += len;
    return s;
  }).join("");
  return `<div class="pie-wrap">
    <svg width="220" height="220" viewBox="0 0 220 220">${slices}
      <text id="pie-k" x="110" y="98" text-anchor="middle" font-size="12" fill="var(--slate)">Total won</text>
      <text id="pie-v" x="110" y="122" text-anchor="middle" font-size="20" font-weight="600" font-family="JetBrains Mono" fill="var(--midnight)">${moneyShort(total)}</text>
      <text id="pie-p" x="110" y="142" text-anchor="middle" font-size="12" fill="var(--slate)">last 12 months</text></svg>
    <ul class="pie-legend">${data.map((d, i) => `<li data-i="${i}" style="--c:${d.color}" ${d.note ? `title="${d.note}"` : ""}><i></i><span>${d.label}</span>
      <span class="mono small" style="font-weight:600">${money(d.value)}</span><span class="pct">${Math.round((d.value / total) * 100)}%</span></li>`).join("")}</ul></div>`;
}
function pieHover(i) {
  const box = document.querySelector(".pie"); if (!box) return;
  const data = pieData(), total = data.reduce((a, d) => a + d.value, 0);
  const svg = box.querySelector("svg");
  svg.classList.toggle("hovering", i != null);
  box.querySelectorAll(".slice, .pie-legend li").forEach((el) => el.classList.toggle("on", el.dataset.i == i));
  const d = data[i];
  box.querySelector("#pie-k").textContent = d ? d.label : "Total won";
  box.querySelector("#pie-v").textContent = d ? moneyShort(d.value) : moneyShort(total);
  box.querySelector("#pie-p").textContent = d ? `${Math.round((d.value / total) * 100)}% of revenue won` : "last 12 months";
}

function followUpList() {
  const list = openFollowUps();
  if (!list.length) return `<div class="empty">No open follow-ups</div>`;
  const dealId = (name) => DEALS.find((d) => d.name === name)?.id;
  return `<ul class="fu-list">${list.map((f) => {
    const d = daysBetween(f.due, TODAY);
    const tag = d > 0 ? `<span class="tag-late">${d} day${d > 1 ? "s" : ""} overdue</span>`
      : d > -7 ? `<span class="tag-soon">Due ${dateShort(f.due)}</span>` : `<span class="small muted">${dateShort(f.due)}</span>`;
    return `<li class="fu" data-fu="${f.id}"><span class="check" role="checkbox" aria-checked="false" title="Mark done" data-done="${f.id}"></span>
      <div class="fu-main"><div class="fu-title">${f.title}</div>
      <div class="fu-link">${f.contact} · <a href="pipeline.html#deal-${dealId(f.deal)}">${f.deal}</a></div></div>${tag}</li>`;
  }).join("")}</ul>`;
}
function activityList() {
  const dealId = (rec) => DEALS.find((d) => rec.endsWith(d.name))?.id;
  return `<ul class="act-list">${[...ACTIVITY].sort((a, b) => b.when - a.when).slice(0, 6).map((a) => {
    const id = dealId(a.record);
    return `<li class="act"><span class="act-icon" style="--c:${TYPE_COLOR[a.type]}">${icon(a.type, 15)}</span>
      <div class="act-text"><div>${a.text}</div><div class="fu-link">${id ? `<a href="pipeline.html#deal-${id}">${a.record}</a>` : a.record}</div></div>
      <span class="act-when">${timeShort(a.when)}</span></li>`;
  }).join("")}</ul>`;
}

function renderDashboard() {
  syncMonth();
  const tot = openTotals(), od = overdue(), late = lateCount();
  const nov = 43050, dec = REVENUE[11], pct = Math.round(((dec - nov) / nov) * 100);
  const oldest = od.length ? daysBetween(od[0].due, TODAY) : 0;
  renderAll({
    tagline: () => late ? `${NUM_WORDS[late] ?? late} deal${late > 1 ? "s are" : " is"} past ${late > 1 ? "their" : "its"} close date.` : "Every open deal is on schedule.",
    bandtiles: () => [
      ["var(--sea-green)", "Open pipeline", money(tot.value), `${tot.count} open deals`, "pipeline.html"],
      ["var(--marigold)", "Expected revenue", money(tot.expected), "Value × probability", "pipeline.html"],
      ["var(--coral)", "Won this month", money(dec), `<b>${pct >= 0 ? "+" : ""}${pct}%</b> on November`, "pipeline.html#won"],
      ["var(--raspberry)", "Follow-ups overdue", String(od.length), od.length ? `Oldest is ${oldest} day${oldest > 1 ? "s" : ""} late` : "All caught up", "#followups"],
    ].map(([c, l, n, s, href]) => `<a class="bt clickable" href="${href}"><div class="bt-label" style="--c:${c}"><i></i>${l}</div>
        <div class="bt-num" ${c.includes("raspberry") ? 'style="color:var(--raspberry)"' : ""}>${n}</div><div class="bt-sub">${s}</div></a>`).join(""),
    share: shareBar,
    yeartotal: () => `${money(REVENUE.reduce((a, b) => a + b, 0))} so far this year`,
    line: (el) => `<div class="chart" data-kind="line">${lineChart(el.clientWidth || 600, 260).replace("</svg>", '<line class="hover-line" y1="16" y2="232" x1="-10" x2="-10"/></svg>')}<div class="tip"></div></div>`,
    pie: () => `<div class="pie">${pie()}</div>`,
    wonlost: (el) => `<div class="chart" data-kind="bars">${wonLostChart(el.clientWidth || 500, 240)}<div class="tip"></div></div>`,
    funnel: () => funnel(),
    overduetag: () => od.length ? `<span class="tag-late">${od.length} overdue</span>` : `<span class="small muted">None overdue</span>`,
    followups: followUpList,
    activity: activityList,
  });
}

function setupDashboard() {
  renderDashboard();
  window.addEventListener("resize", renderDashboard);
  // Follow-up checkbox: mark done, with undo
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-done]"); if (!c) return;
    const f = FOLLOW_UPS.find((x) => x.id === Number(c.dataset.done));
    c.closest(".fu").classList.add("done");
    setTimeout(() => {
      f.done = true; save(); renderDashboard();
      toast(`Marked done: ${f.title}`, { label: "Undo", run: () => { f.done = false; save(); renderDashboard(); } });
    }, 350);
  });
  // Pie hover, from the chart or the legend
  document.addEventListener("mouseover", (e) => {
    const t = e.target.closest(".pie .slice, .pie-legend li");
    if (t) pieHover(Number(t.dataset.i));
    else if (e.target.closest(".pie") == null) pieHover(null);
  });
  // Chart tooltips
  document.addEventListener("mousemove", (e) => {
    document.querySelectorAll(".chart .tip.show").forEach((t) => { if (!t.parentElement.contains(e.target)) t.classList.remove("show"); });
    const chart = e.target.closest(".chart"); if (!chart) return;
    const svg = chart.querySelector("svg"), tip = chart.querySelector(".tip");
    const r = svg.getBoundingClientRect(), x = e.clientX - r.left, w = r.width, h = r.height;
    if (chart.dataset.kind === "line") {
      const pl = 52, pr = 16, pt = 16, pb = 28, max = Math.max(60000, Math.ceil(Math.max(...REVENUE) / 20000) * 20000);
      const step = (w - pl - pr) / 11, i = Math.min(11, Math.max(0, Math.round((x - pl) / step)));
      const cx = pl + i * step, cy = pt + (1 - REVENUE[i] / max) * (h - pt - pb);
      svg.querySelector(".hover-line").setAttribute("x1", cx); svg.querySelector(".hover-line").setAttribute("x2", cx);
      tip.innerHTML = `${MONTHS[i]} 2026${i === 11 ? " (to date)" : ""}<br><b>${money(REVENUE[i])}</b> won`;
      tip.style.left = cx + "px"; tip.style.top = cy + "px";
    } else {
      const pl = 28, pr = 8, pt = 10, pb = 28, max = Math.max(6, Math.ceil(Math.max(...WON_COUNT, ...LOST_COUNT) / 2) * 2);
      const slot = (w - pl - pr) / 12, i = Math.min(11, Math.max(0, Math.floor((x - pl) / slot)));
      const cx = pl + slot * i + slot / 2, cy = pt + (1 - Math.max(WON_COUNT[i], LOST_COUNT[i]) / max) * (h - pt - pb);
      tip.innerHTML = `${MONTHS[i]} 2026<br><b>${WON_COUNT[i]}</b> won · <b>${LOST_COUNT[i]}</b> lost`;
      tip.style.left = cx + "px"; tip.style.top = cy + "px";
    }
    tip.classList.add("show");
  });
}

// =====================================================================
// Pipeline
// =====================================================================
let query = "";
let picked = null; // keyboard drag: { id, origin: { stage, index } }

function indexIn(d) { return dealsIn(d.stage).indexOf(d); }
// Put a deal at a stage and position, without the stage rules (used for previews too)
function place(d, stage, index) {
  const rest = DEALS.filter((x) => x !== d);
  const target = rest.filter((x) => x.stage === stage);
  d.stage = stage;
  let pos;
  if (index < target.length) pos = rest.indexOf(target[index]);
  else if (target.length) pos = rest.indexOf(target[target.length - 1]) + 1;
  else pos = rest.length;
  rest.splice(pos, 0, d);
  DEALS.splice(0, DEALS.length, ...rest);
}
// R2.2: what happens when a deal's stage changes
function applyStageChange(d, from) {
  if (from === d.stage) return;
  d.prob = stageOf(d.stage).prob;
  if (d.stage === "won" || d.stage === "lost") d.close = new Date(TODAY);
  ACTIVITY.unshift({ type: "stage", text: `Moved from ${stageOf(from).label} to ${stageOf(d.stage).label}`, record: d.name, when: nowToday() });
  toast(`${d.name} moved to ${stageOf(d.stage).label}. Probability is now ${d.prob}%.`);
}
function moveDeal(id, stage, index) {
  const d = DEALS.find((x) => x.id === id), from = d.stage;
  place(d, stage, index);
  applyStageChange(d, from);
  save(); renderPipeline(); flash(id);
}
function flash(id) {
  const el = document.querySelector(`.card[data-id="${id}"]`);
  if (el) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
}

function cardHtml(d) {
  const hidden = query && !(d.name + " " + d.org).toLowerCase().includes(query);
  return `<div class="card ${picked?.id === d.id ? "picked" : ""}" draggable="true" tabindex="0" data-id="${d.id}" id="deal-${d.id}" ${hidden ? 'style="display:none"' : ""}
      aria-label="${d.name}, ${money(d.value)}, ${stageOf(d.stage).label}">
    <div class="card-name">${d.name}</div>
    <div class="card-org">${icon("organizations", 12)}${d.org || "No organization"}</div>
    <div class="card-foot"><span class="card-val">${money(d.value)}</span><span class="chip">${d.prob}%</span>
      ${isLate(d) ? `<span class="tag-late">Late</span>` : d.close ? `<span class="chip">${dateShort(d.close)}</span>` : ""}</div>
    ${isLate(d) ? `<div class="small late-date">Was due ${dateShort(d.close)}</div>` : ""}
  </div>`;
}
function renderPipeline() {
  const tot = openTotals();
  renderAll({
    summary: () => `Open pipeline <span class="mono" style="margin-left:10px">${money(tot.value)}</span>
      <span class="small muted" style="font-weight:500;margin-left:10px">expected <span class="mono">${money(tot.expected)}</span> · ${tot.count} deals · ${lateCount()} late</span>`,
    share: shareBar,
    board: () => STAGES.map((s) => {
      const st = stageStats(s.key), share = st.value ? (st.expected / st.value) * 100 : 0;
      const list = dealsIn(s.key);
      return `<div class="col" id="${s.key}">
        <div class="col-head" style="--c:${s.color}">
          <div class="col-title"><span class="col-sq"></span>${s.label}<span class="n">${st.count}</span></div>
          <div class="col-nums"><b>${money(st.value)}</b><span class="muted">exp. ${moneyShort(st.expected)}</span></div>
          <div class="col-bar"><i style="width:${share}%"></i></div></div>
        <button class="add" data-add="${s.key}">${icon("plus", 14, 2.5)}Add deal</button>
        <div class="cards" data-stage="${s.key}">${list.map(cardHtml).join("") || `<div class="empty">Drop a deal here</div>`}</div></div>`;
    }).join(""),
  });
  if (picked) document.querySelector(`.card[data-id="${picked.id}"]`)?.focus();
}

// ---- mouse drag and drop ----
let dragId = null;
const slot = Object.assign(document.createElement("div"), { className: "slot" });
function dropIndex(container, y) {
  const cards = [...container.querySelectorAll(".card:not(.dragging)")].filter((c) => c.style.display !== "none");
  let i = cards.findIndex((c) => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
  if (i === -1) i = cards.length;
  return { i, before: cards[i] };
}
function setupDrag() {
  document.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".card"); if (!card) return;
    dragId = Number(card.dataset.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(dragId));
    requestAnimationFrame(() => card.classList.add("dragging"));
  });
  document.addEventListener("dragover", (e) => {
    const box = e.target.closest(".cards"); if (!box || dragId == null) return;
    e.preventDefault();
    document.querySelectorAll(".cards.over").forEach((b) => b !== box && b.classList.remove("over"));
    box.classList.add("over");
    box.querySelector(".empty")?.remove();
    const { before } = dropIndex(box, e.clientY);
    before ? box.insertBefore(slot, before) : box.append(slot);
  });
  document.addEventListener("drop", (e) => {
    const box = e.target.closest(".cards"); if (!box || dragId == null) return;
    e.preventDefault();
    const { i } = dropIndex(box, e.clientY);
    // dropIndex counts visible cards; with search on, map back to the full column
    const visible = [...box.querySelectorAll(".card:not(.dragging)")].filter((c) => c.style.display !== "none");
    const full = dealsIn(box.dataset.stage).filter((d) => d.id !== dragId);
    const index = i < visible.length ? full.findIndex((d) => d.id === Number(visible[i].dataset.id)) : full.length;
    const id = dragId; dragId = null;
    moveDeal(id, box.dataset.stage, index);
  });
  document.addEventListener("dragend", () => {
    slot.remove(); dragId = null;
    document.querySelectorAll(".dragging, .over").forEach((el) => el.classList.remove("dragging", "over"));
  });
}

// ---- keyboard drag: Space picks up, arrows move, Space drops, Esc cancels ----
function setupKeyboard() {
  document.addEventListener("keydown", (e) => {
    const card = e.target.closest?.(".card"); if (!card) return;
    const d = DEALS.find((x) => x.id === Number(card.dataset.id));
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!picked) { picked = { id: d.id, origin: { stage: d.stage, index: indexIn(d) } }; renderPipeline(); toast(`Picked up ${d.name}. Arrow keys move it, Space drops it, Esc puts it back.`); }
      else { const from = picked.origin.stage; picked = null; applyStageChange(d, from); save(); renderPipeline(); flash(d.id); }
      return;
    }
    if (!picked) return;
    const si = OPEN.concat(["won", "lost"]).indexOf(d.stage);
    if (e.key === "Escape") { place(d, picked.origin.stage, picked.origin.index); picked = null; renderPipeline(); toast("Move cancelled"); return; }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const ns = STAGES[Math.min(5, Math.max(0, si + (e.key === "ArrowLeft" ? -1 : 1)))].key;
      place(d, ns, Math.min(indexIn(d), dealsIn(ns).filter((x) => x !== d).length));
      renderPipeline();
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const i = indexIn(d) + (e.key === "ArrowUp" ? -1 : 1);
      place(d, d.stage, Math.max(0, Math.min(dealsIn(d.stage).length - 1, i)));
      renderPipeline();
    }
  });
}

// ---- add deal drawer ----
function openDrawer(stage = "new") {
  const f = document.querySelector("#deal-form");
  f.reset();
  f.elements.stage.value = stage; f.elements.prob.value = stageOf(stage).prob;
  f.querySelectorAll(".err").forEach((x) => (x.textContent = ""));
  document.querySelector(".drawer").classList.add("open");
  document.querySelector(".scrim").classList.add("open");
  setTimeout(() => f.elements.name.focus(), 50);
}
function closeDrawer() {
  document.querySelector(".drawer").classList.remove("open");
  document.querySelector(".scrim").classList.remove("open");
}
function setupDrawer() {
  const f = document.querySelector("#deal-form");
  f.elements.org.innerHTML = `<option value="">No organization</option>` + ORGS.map((o) => `<option>${o}</option>`).join("");
  f.elements.stage.innerHTML = STAGES.map((s) => `<option value="${s.key}">${s.label}</option>`).join("");
  f.elements.stage.onchange = () => (f.elements.prob.value = stageOf(f.elements.stage.value).prob);
  // Clear a field's message as soon as it is edited
  f.addEventListener("input", (e) => { const m = f.querySelector(`[data-err="${e.target.name}"]`); if (m) m.textContent = ""; });
  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) openDrawer(add.dataset.add);
    if (e.target.closest("[data-close]") || e.target.classList.contains("scrim")) closeDrawer();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
  f.onsubmit = (e) => {
    e.preventDefault();
    const err = (n, m) => (f.querySelector(`[data-err=${n}]`).textContent = m);
    f.querySelectorAll(".err").forEach((x) => (x.textContent = ""));
    const name = f.elements.name.value.trim(), value = Number(f.elements.value.value), prob = Number(f.elements.prob.value);
    let ok = true;
    if (!name) { err("name", "Give the deal a name"); ok = false; }
    if (f.elements.value.value === "" || !(value >= 0)) { err("value", "Enter a value of $0 or more"); ok = false; }
    if (!(prob >= 0 && prob <= 100) || !Number.isInteger(prob)) { err("prob", "Use a whole number from 0 to 100"); ok = false; }
    if (!ok) return;
    const stage = f.elements.stage.value;
    const close = (stage === "won" || stage === "lost") ? new Date(TODAY) : (f.elements.close.value ? parseDate(f.elements.close.value) : null);
    const d = { id: Math.max(...DEALS.map((x) => x.id)) + 1, name, org: f.elements.org.value, stage, value, prob, close };
    DEALS.push(d);
    place(d, stage, 0); // R5.5: a new deal goes to the top of its column
    save(); closeDrawer(); renderPipeline(); flash(d.id);
    toast(`Added ${name} to ${stageOf(stage).label}`);
  };
}

function setupPipeline() {
  renderPipeline();
  setupDrag(); setupKeyboard(); setupDrawer();
  document.querySelector("#search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderPipeline(); });
  const h = location.hash.slice(1);
  if (h === "add") openDrawer();
  else if (h.startsWith("deal-")) { const el = document.getElementById(h); if (el) { el.scrollIntoView({ block: "center" }); flash(Number(h.slice(5))); } }
  else if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView({ block: "start" });
}

if (PAGE === "dashboard") setupDashboard();
if (PAGE === "pipeline") setupPipeline();
