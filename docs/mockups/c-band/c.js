const tot = openTotals();

renderAll({
  rail: (el) => `<div class="rail-mark">A</div>
    ${NAV.map(([k, l]) => `<a class="${k === el.dataset.active ? "on" : ""}">${icon(k, 20)}${l === "Organizations" ? "Orgs" : l}</a>`).join("")}
    <div class="rail-me">S</div>`,
  "icon-search": () => icon("search", 16),
  "icon-plus": () => icon("plus", 16, 2.5),
  bandtiles: () => [
    ["var(--sea-green)", "Open pipeline", money(tot.value), `${tot.count} open deals`],
    ["var(--marigold)", "Expected revenue", money(tot.expected), "Value × probability"],
    ["var(--coral)", "Won this month", "$48,200", `<b>+12%</b> on November`],
    ["var(--raspberry)", "Follow-ups overdue", String(overdueCount()), "Oldest is 7 days late"],
  ].map(([c, l, n, s]) => `<div class="bt"><div class="bt-label" style="--c:${c}"><i></i>${l}</div>
      <div class="bt-num" ${c.includes("raspberry") ? 'style="color:var(--raspberry)"' : ""}>${n}</div><div class="bt-sub">${s}</div></div>`).join(""),
  share: () => {
    const stats = OPEN.map((k) => ({ s: stageOf(k), ...stageStats(k) }));
    return `<div class="share">${stats.map((x) => `<div style="--c:${x.s.color};flex:${x.value}"></div>`).join("")}</div>
      <div class="share-keys">${stats.map((x) => `<div style="--c:${x.s.color}">
        <div class="sk-top"><i></i>${x.s.label}<span>${x.count} deals · ${Math.round((x.value / tot.value) * 100)}%</span></div>
        <div class="sk-val">${money(x.value)}</div><div class="sk-exp">expected ${money(x.expected)}</div></div>`).join("")}</div>`;
  },
  line: (el) => lineChart(el.clientWidth, 260),
  wonlost: (el) => wonLostChart(el.clientWidth, 260),
  funnel: () => funnel(),
  followups: () => followUps(6),
  activity: () => activity(6),
  board: () => STAGES.map((s) => {
    const st = stageStats(s.key);
    const share = st.value ? (st.expected / st.value) * 100 : 0;
    return `<div class="col">
      <div class="col-head" style="--c:${s.color}">
        <div class="col-title"><span class="col-sq"></span>${s.label}<span class="n">${st.count}</span></div>
        <div class="col-nums"><b>${money(st.value)}</b><span class="muted">exp. ${moneyShort(st.expected)}</span></div>
        <div class="col-bar"><i style="width:${share}%"></i></div></div>
      <div class="add">${icon("plus", 14, 2.5)}Add deal</div>
      ${dealsIn(s.key).map((d) => `<div class="card ${d.name === "Patient portal" ? "focus" : ""}">
        <div class="card-name">${d.name}</div>
        <div class="card-org">${icon("organizations", 12)}${d.org}</div>
        <div class="card-foot"><span class="card-val">${money(d.value)}</span><span class="chip">${d.prob}%</span>
          ${isLate(d) ? `<span class="tag-late">Late</span>` : `<span class="chip">${dateShort(d.close)}</span>`}</div>
        ${isLate(d) ? `<div class="small late-date">Was due ${dateShort(d.close)}</div>` : ""}
      </div>`).join("")}</div>`;
  }).join(""),
});
