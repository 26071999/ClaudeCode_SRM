const tot = openTotals();
const initials = (org) => org.replace("&", "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("");
const card = (d) => {
  const s = stageOf(d.stage);
  return `<div class="card ${isLate(d) ? "late" : ""}">
    <div class="card-top"><span class="org-badge">${initials(d.org)}</span>
      <div><div class="card-name">${d.name}</div><div class="card-org">${d.org}</div></div></div>
    <div class="card-row"><span class="card-val">${money(d.value)}</span>
      ${isLate(d) ? `<span class="tag-late">Late · ${dateShort(d.close)}</span>` : `<span class="mono muted">${dateShort(d.close)}</span>`}</div>
    <div class="prob"><span class="meter" style="--c:${s.color}"><i style="width:${d.prob}%"></i></span>${d.prob}%</div>
  </div>`;
};

renderAll({
  nav: (el) => `
    <div class="brand"><span class="brand-mark"><i></i></span>Accountable</div>
    <ul class="nav">${NAV.map(([k, l]) => `<li><a class="${k === el.dataset.active ? "on" : ""}">${icon(k)}${l}</a></li>`).join("")}</ul>
    <div class="side-card"><b>5 follow-ups overdue</b>The oldest is a demo for Harbor Health, 7 days late.</div>`,
  "icon-search": () => icon("search", 16),
  "icon-plus": () => icon("plus", 16, 2.5),
  tiles: () => [
    ["var(--sea-green)", "", "pipeline", "Open pipeline", money(tot.value), `<span class="tile-chip">${tot.count}</span>open deals`],
    ["var(--marigold)", "", "trend", "Expected revenue", money(tot.expected), "Value × probability, open deals"],
    ["var(--coral)", "", "deals", "Won this month", "$48,200", `<span class="tile-chip">+12%</span>on November ($43,050)`],
    ["var(--raspberry-ink)", "#fff", "calendar", "Follow-ups overdue", String(overdueCount()), "Oldest is 7 days late"],
  ].map(([c, ink, ic, l, n, s]) => `<div class="tile" style="--c:${c};${ink ? `--ink:${ink}` : ""}">
      <div class="tile-label">${icon(ic, 16)}${l}</div><div class="tile-num">${n}</div><div class="tile-sub">${s}</div>
      <span class="big-icon">${icon(ic, 96, 1.5)}</span></div>`).join(""),
  line: (el) => lineChart(el.clientWidth, 300),
  wonlost: (el) => wonLostChart(el.clientWidth, 220),
  funnel: () => funnel(),
  followups: () => followUps(9),
  activity: () => activity(6),
  stages: () => stageBars(),
  stagecards: () => OPEN.map((k) => {
    const s = stageOf(k), st = stageStats(k);
    return `<div class="panel sc" style="--c:${s.color}">
      <div class="sc-top">${pill(k)}<span class="small muted">${st.count} deals</span></div>
      <div class="sc-val">${money(st.value)}</div>
      <div class="meter"><i style="width:${(st.expected / st.value) * 100}%"></i></div>
      <div class="small muted mono" style="margin-top:8px">expected ${money(st.expected)}</div></div>`;
  }).join(""),
  sum: () => `<span class="pill" style="--c:var(--sea-green)"><i></i>Open ${money(tot.value)}</span>
    <span class="pill" style="--c:var(--marigold)"><i></i>Expected ${money(tot.expected)}</span>
    <span class="pill" style="--c:var(--raspberry)"><i></i>${DEALS.filter(isLate).length} late</span>`,
  board: () => STAGES.map((s) => {
    const st = stageStats(s.key);
    return `<div class="col">
      <div class="col-head" style="--c:${s.color}">
        <div class="col-title"><i></i>${s.label}<span>${st.count}</span></div>
        <div class="col-val">${money(st.value)}</div>
        <div class="col-exp">expected ${money(st.expected)}</div></div>
      <div class="add">${icon("plus", 14, 2.5)}Add deal</div>
      ${dealsIn(s.key).map(card).join("")}</div>`;
  }).join(""),
});
