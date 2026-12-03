// Sample data and small renderers shared by all three mockups.
// "Today" is fixed at 3 Dec 2026 so the screenshots stay the same.
const TODAY = new Date(2026, 11, 3);

const STAGES = [
  { key: "new", label: "New", color: "var(--sea-green)", prob: 20 },
  { key: "qualified", label: "Qualified", color: "var(--marigold)", prob: 40 },
  { key: "proposal", label: "Proposal", color: "var(--coral)", prob: 60 },
  { key: "negotiation", label: "Negotiation", color: "var(--cerulean)", prob: 80 },
  { key: "won", label: "Won", color: "var(--midnight)", prob: 100 },
  { key: "lost", label: "Lost", color: "var(--slate)", prob: 0 },
];
const OPEN = ["new", "qualified", "proposal", "negotiation"];
const stageOf = (k) => STAGES.find((s) => s.key === k);

// [name, organization, stage, value, close date, probability set by hand (optional)]
const DEALS = [
  ["Fleet tracking pilot", "Northwind Logistics", "new", 12000, "2027-01-20"],
  ["Clinic scheduling suite", "Harbor Health", "new", 28500, "2027-02-10"],
  ["Warehouse sensors", "Ironbridge Manufacturing", "new", 21000, "2027-01-30"],
  ["Campus licence renewal", "Lakeview College", "new", 9500, "2026-12-18"],
  ["POS upgrade", "Maple & Pine Retail", "new", 16000, "2027-02-24"],
  ["Risk dashboard", "Crestline Finance", "new", 24000, "2027-03-05"],
  ["Onboarding workshop", "Brightpath Software", "new", 7500, "2026-11-28"],
  ["Route planner add-on", "Northwind Logistics", "new", 23500, "2027-01-12"],
  ["Line monitoring", "Ironbridge Manufacturing", "qualified", 42000, "2027-02-02"],
  ["Patient portal", "Harbor Health", "qualified", 36000, "2027-01-15"],
  ["Audit trail module", "Crestline Finance", "qualified", 22000, "2026-12-30"],
  ["Exam portal", "Lakeview College", "qualified", 19000, "2027-01-08"],
  ["Inventory sync", "Maple & Pine Retail", "qualified", 18500, "2026-12-20"],
  ["Data migration", "Summit Dental Group", "qualified", 17000, "2027-01-22", 30],
  ["Support plan 2027", "Brightpath Software", "qualified", 14000, "2026-11-25"],
  ["Multi-site rollout", "Harbor Health", "proposal", 54000, "2026-12-15", 70],
  ["Store analytics", "Maple & Pine Retail", "proposal", 38000, "2027-01-05"],
  ["Analytics seats (40)", "Crestline Finance", "proposal", 31200, "2026-12-11"],
  ["Dock scheduling", "Northwind Logistics", "proposal", 27700, "2026-11-30"],
  ["Quality control app", "Ironbridge Manufacturing", "proposal", 26000, "2026-12-22"],
  ["Enterprise renewal", "Brightpath Software", "negotiation", 48000, "2026-12-09", 90],
  ["Student records", "Lakeview College", "negotiation", 29000, "2026-11-27"],
  ["Treasury reports", "Crestline Finance", "negotiation", 27000, "2026-12-31"],
  ["Claims workflow", "Summit Dental Group", "negotiation", 21000, "2026-12-17"],
  ["Clinic tablets", "Harbor Health", "won", 30000, "2026-12-01"],
  ["Fleet dashboards", "Northwind Logistics", "won", 18200, "2026-12-02"],
  ["Lab integration", "Summit Dental Group", "won", 15600, "2026-11-19"],
  ["Line sensors phase 1", "Ironbridge Manufacturing", "won", 15050, "2026-11-12"],
  ["Spring catalogue sync", "Maple & Pine Retail", "won", 12400, "2026-11-24"],
  ["LMS connector", "Lakeview College", "won", 9800, "2026-10-28"],
  ["Kiosk refresh", "Maple & Pine Retail", "lost", 22000, "2026-11-30"],
  ["Telematics bundle", "Northwind Logistics", "lost", 19500, "2026-10-21"],
  ["Payroll bridge", "Crestline Finance", "lost", 14500, "2026-11-14"],
  ["Tutor app", "Lakeview College", "lost", 8000, "2026-10-30"],
].map(([name, org, stage, value, close, prob]) => ({
  name, org, stage, value, close: parseDate(close),
  prob: prob ?? stageOf(stage).prob,
}));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Revenue won per month, Jan to Dec 2026 (Dec is month to date)
const REVENUE = [18500, 22000, 15400, 26800, 31200, 28000, 34500, 39900, 36100, 44700, 43050, 48200];
const WON_COUNT = [2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 3, 2];
const LOST_COUNT = [1, 2, 1, 2, 1, 3, 2, 1, 2, 2, 2, 0];

// [title, contact, deal, follow-up date, type]
const FOLLOW_UPS = [
  ["Book demo with clinic managers", "Omar Haddad", "Clinic scheduling suite", "2026-11-26", "call"],
  ["Send revised pricing", "Priya Shah", "Dock scheduling", "2026-11-28", "email"],
  ["Call about budget sign-off", "Marcus Bell", "Student records", "2026-11-30", "call"],
  ["Check contract redlines", "Dana Lee", "Enterprise renewal", "2026-12-01", "note"],
  ["Ask how onboarding went", "Jules Moreau", "Onboarding workshop", "2026-12-02", "email"],
  ["Share the hospital case study", "Grace Okafor", "Multi-site rollout", "2026-12-04", "email"],
  ["Confirm final seat count", "Leo Brandt", "Analytics seats (40)", "2026-12-05", "call"],
  ["Intro call with risk team", "Hannah Cole", "Risk dashboard", "2026-12-08", "call"],
  ["Send proposal draft", "Grace Okafor", "Patient portal", "2026-12-09", "email"],
].map(([title, contact, deal, due, type]) => ({ title, contact, deal, due: parseDate(due), type }));

// [type, text, record, when]
const ACTIVITY = [
  ["stage", "Moved from Negotiation to Won", "Fleet dashboards", "2026-12-02T16:40"],
  ["call", "Legal is reviewing the redlines, answer expected Friday", "Dana Lee · Enterprise renewal", "2026-12-02T14:10"],
  ["email", "Sent the updated dock scheduling quote", "Priya Shah · Dock scheduling", "2026-12-02T11:25"],
  ["note", "Three sites confirmed, the fourth waits on budget", "Multi-site rollout", "2026-12-01T17:05"],
  ["stage", "Moved from Negotiation to Won", "Clinic tablets", "2026-12-01T15:30"],
  ["call", "Wants a demo with all four clinic managers", "Omar Haddad · Clinic scheduling suite", "2026-12-01T10:00"],
  ["email", "Asked for a revised payment schedule", "Marcus Bell · Student records", "2026-11-30T16:45"],
  ["stage", "Moved from Proposal to Lost", "Kiosk refresh", "2026-11-30T09:20"],
].map(([type, text, record, when]) => ({ type, text, record, when: new Date(when) }));

// ---------- helpers ----------
function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const moneyShort = (n) => n >= 1000 ? "$" + (n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k" : "$" + n;
const dateShort = (d) => MONTHS[d.getMonth()] + " " + d.getDate();
const timeShort = (d) => dateShort(d) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const isLate = (deal) => OPEN.includes(deal.stage) && deal.close != null && deal.close < TODAY;
const expected = (deal) => (deal.value * deal.prob) / 100;
const dealsIn = (stage) => DEALS.filter((d) => d.stage === stage);
function stageStats(stage) {
  const list = dealsIn(stage);
  return { count: list.length, value: list.reduce((a, d) => a + d.value, 0), expected: list.reduce((a, d) => a + expected(d), 0) };
}
function openTotals() {
  return OPEN.map(stageStats).reduce((a, s) => ({ count: a.count + s.count, value: a.value + s.value, expected: a.expected + s.expected }), { count: 0, value: 0, expected: 0 });
}
const overdueCount = () => FOLLOW_UPS.filter((f) => f.due < TODAY).length;
const pill = (stage) => { const s = stageOf(stage); return `<span class="pill" style="--c:${s.color}"><i></i>${s.label}</span>`; };

// Lucide-style icons
const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pipeline: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
  deals: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  organizations: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>',
  stage: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  grip: '<circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/>',
};
const icon = (name, size = 18, sw = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

const NAV = [["dashboard", "Dashboard"], ["pipeline", "Pipeline"], ["deals", "Deals"], ["contacts", "Contacts"], ["organizations", "Organizations"]];

// ---------- charts ----------
function lineChart(w, h, { color = "var(--sea-green)", ink = "var(--midnight)", grid = "#E3EAEC", label = "var(--slate)", fade = true } = {}) {
  const pl = 52, pr = 16, pt = 16, pb = 28, max = Math.max(60000, Math.ceil(Math.max(...REVENUE) / 20000) * 20000);
  const x = (i) => pl + (i * (w - pl - pr)) / 11;
  const y = (v) => pt + (1 - v / max) * (h - pt - pb);
  const pts = REVENUE.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = line + ` L${x(11)} ${y(0)} L${x(0)} ${y(0)} Z`;
  let g = "";
  for (let v = 0; v <= max; v += 20000)
    g += `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}" stroke-dasharray="${v ? "3 4" : ""}"/><text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end" fill="${label}" font-size="11" font-family="JetBrains Mono">${moneyShort(v)}</text>`;
  const months = MONTHS.map((m, i) => `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" fill="${label}" font-size="11">${m}</text>`).join("");
  const last = pts[11];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".16"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${g}${fade ? `<path d="${area}" fill="url(#fade)"/>` : ""}
    <path d="${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}"/>`).join("")}
    <circle cx="${last[0]}" cy="${last[1]}" r="6" fill="${color}" stroke="#fff" stroke-width="3"/>
    <text x="${last[0] - 10}" y="${last[1] - 12}" text-anchor="end" fill="${ink}" font-size="12" font-weight="600" font-family="JetBrains Mono">${money(REVENUE[11])}</text>
    ${months}</svg>`;
}

function wonLostChart(w, h, { won = "var(--sea-green)", lost = "var(--marigold)", grid = "#E3EAEC", label = "var(--slate)" } = {}) {
  const pl = 28, pr = 8, pt = 10, pb = 28, max = Math.max(6, Math.ceil(Math.max(...WON_COUNT, ...LOST_COUNT) / 2) * 2);
  const slot = (w - pl - pr) / 12, bw = Math.min(14, slot / 2 - 4);
  const y = (v) => pt + (1 - v / max) * (h - pt - pb);
  let g = "";
  for (let v = 0; v <= max; v += 2)
    g += `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}" stroke-dasharray="${v ? "3 4" : ""}"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" fill="${label}" font-size="11" font-family="JetBrains Mono">${v}</text>`;
  const bars = MONTHS.map((m, i) => {
    const cx = pl + slot * i + slot / 2;
    const bar = (v, x0, c) => v ? `<rect x="${x0}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="3" fill="${c}"/>` : "";
    return bar(WON_COUNT[i], cx - bw - 1, won) + bar(LOST_COUNT[i], cx + 1, lost) +
      `<text x="${cx}" y="${h - 8}" text-anchor="middle" fill="${label}" font-size="11">${m}</text>`;
  }).join("");
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}${bars}</svg>`;
}

function stageBars() {
  const stats = OPEN.map((k) => ({ s: stageOf(k), ...stageStats(k) }));
  const max = Math.max(...stats.map((x) => x.value));
  return stats.map(({ s, count, value, expected: e }) => `
    <div class="stage-row">
      <div><div style="font-weight:600">${s.label}</div><div class="small muted">${count} deals</div></div>
      <div>
        <div class="stage-track" style="--c:${s.color}">
          <div class="stage-val" style="width:${(value / max) * 100}%"></div>
          <div class="stage-exp" style="width:${(e / max) * 100}%"></div>
        </div>
        <div class="small mono" style="margin-top:6px;display:flex;justify-content:space-between">
          <span>${money(value)}</span><span class="muted">expected ${money(e)}</span></div>
      </div>
    </div>`).join("");
}

// Funnel: value of deals now at each stage or further along (Lost left out)
function funnelData() {
  const wonTotal = REVENUE.reduce((a, b) => a + b, 0);
  const order = ["new", "qualified", "proposal", "negotiation"];
  const rows = order.map((k, i) => ({ s: stageOf(k), value: order.slice(i).reduce((a, x) => a + stageStats(x).value, 0) + wonTotal }));
  rows.push({ s: stageOf("won"), value: wonTotal });
  return rows;
}
function funnel() {
  const rows = funnelData(), max = rows[0].value;
  return rows.map((r, i) => {
    const pct = (r.value / max) * 100;
    const drop = i ? `<div class="funnel-drop">${Math.round((r.value / rows[i - 1].value) * 100)}% carried on from ${rows[i - 1].s.label}</div>` : "";
    return `${drop}<div class="funnel-row"><div style="font-weight:600">${r.s.label}</div>
      <div class="funnel-track"><div class="funnel-bar" style="background:${r.s.color};left:${(100 - pct) / 2}%;width:${pct}%"></div></div>
      <div class="mono small" style="text-align:right;font-weight:600">${money(r.value)}</div></div>`;
  }).join("");
}

// ---------- lists ----------
const TYPE_COLOR = { call: "var(--sea-green)", email: "var(--cerulean)", note: "var(--marigold)", stage: "var(--coral)" };
function followUps(n = 9) {
  return `<ul class="fu-list">${FOLLOW_UPS.slice(0, n).map((f) => {
    const d = daysBetween(f.due, TODAY);
    const tag = d > 0 ? `<span class="tag-late">${d} day${d > 1 ? "s" : ""} overdue</span>` : `<span class="tag-soon">Due ${dateShort(f.due)}</span>`;
    return `<li class="fu"><span class="check"></span><div class="fu-main"><div class="fu-title">${f.title}</div>
      <div class="fu-link">${f.contact} · ${f.deal}</div></div>${tag}</li>`;
  }).join("")}</ul>`;
}
function activity(n = 8) {
  return `<ul class="act-list">${ACTIVITY.slice(0, n).map((a) => `
    <li class="act"><span class="act-icon" style="--c:${TYPE_COLOR[a.type]}">${icon(a.type, 15)}</span>
      <div class="act-text"><div>${a.text}</div><div class="fu-link">${a.record}</div></div>
      <span class="act-when">${timeShort(a.when)}</span></li>`).join("")}</ul>`;
}

// Fill any element that has data-render="name"
function renderAll(map) {
  document.querySelectorAll("[data-render]").forEach((el) => {
    const fn = map[el.dataset.render];
    if (fn) el.innerHTML = fn(el);
  });
}
