const tot = openTotals();
const card = (d, extra = "") => `
  <div class="card ${extra}">
    <div class="card-name">${d.name}</div>
    <div class="card-org">${d.org}</div>
    <div class="card-row"><span class="card-val">${money(d.value)}</span><span class="mono muted">${d.prob}%</span></div>
    <div class="card-row">${isLate(d) ? `<span class="late-date mono">${dateShort(d.close)}</span><span class="tag-late">Late</span>` : `<span class="mono muted">${dateShort(d.close)}</span>`}</div>
  </div>`;

renderAll({
  nav: (el) => `
    <div class="brand"><span class="brand-mark">A</span>Accountable</div>
    <ul class="nav">${NAV.map(([k, l]) => `<li><a class="${k === el.dataset.active ? "on" : ""}">${icon(k)}${l}</a></li>`).join("")}</ul>
    <div class="side-foot">Sample data<br>Today is Dec 3, 2026</div>`,
  "icon-search": () => icon("search", 16),
  "icon-plus": () => icon("plus", 16, 2.5),
  tiles: () => [
    ["pipeline", "var(--sea-green)", "Open pipeline", money(tot.value), `${tot.count} open deals`],
    ["trend", "var(--marigold)", "Expected revenue", money(tot.expected), "Value × probability, open deals"],
    ["deals", "var(--coral)", "Won this month", "$48,200", `<span class="up">+12%</span> on November ($43,050)`],
    ["calendar", "var(--raspberry)", "Follow-ups overdue", String(overdueCount()), `<span class="danger">Oldest is 7 days late</span>`],
  ].map(([ic, c, l, n, s]) => `<div class="panel tile"><div class="tile-label"><span class="tile-dot" style="--c:${c}">${icon(ic, 15)}</span>${l}</div>
      <div class="tile-num">${n}</div><div class="tile-sub">${s}</div></div>`).join(""),
  line: (el) => lineChart(el.clientWidth, 380),
  wonlost: (el) => wonLostChart(el.clientWidth, 240),
  stages: () => stageBars(),
  funnel: () => funnel(),
  followups: () => followUps(7),
  activity: () => activity(6),
  sum: () => `
    <div><span class="small muted">Open pipeline</span><b>${money(tot.value)}</b></div>
    <div><span class="small muted">Expected revenue</span><b>${money(tot.expected)}</b></div>
    <div><span class="small muted">Open deals</span><b>${tot.count}</b></div>`,
  board: () => STAGES.map((s) => {
    const st = stageStats(s.key);
    // Show one card mid-drag from Proposal, with its drop slot at the top of Negotiation
    let cards = dealsIn(s.key).map((d) => card(d, d.name === "Analytics seats (40)" ? "drag" : "")).join("");
    if (s.key === "negotiation") cards = `<div class="drop-slot"></div>` + cards;
    return `<div class="col">
      <div class="col-head" style="--c:${s.color}"><i></i>${s.label}<span class="col-count">${st.count}</span></div>
      <div class="col-tot"><b>${money(st.value)}</b><br>expected ${money(st.expected)}</div>
      <div class="add">${icon("plus", 14, 2.5)}Add deal</div>
      ${cards}</div>`;
  }).join(""),
});
