"""Sample data for the CRM (R7). Every date is worked out from "today", so a fresh seed always looks alive.

Names and companies are made up.
"""

from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, insert

from accountable.crm import rules
from accountable.crm.tables import activities, contacts, deals, organizations, stage_events

# name, industry, website
ORGANIZATIONS = [
    ("Northwind Logistics", "Logistics", "northwind-logistics.example"),
    ("Harbor Health", "Healthcare", "harborhealth.example"),
    ("Ironbridge Manufacturing", "Manufacturing", "ironbridge-mfg.example"),
    ("Lakeview College", "Education", "lakeview.example"),
    ("Maple & Pine Retail", "Retail", "mapleandpine.example"),
    ("Crestline Finance", "Finance", "crestline.example"),
    ("Brightpath Software", "Software", "brightpath.example"),
    ("Summit Dental Group", "Healthcare", "summitdental.example"),
    ("Bluefin Freight", "Logistics", "bluefin-freight.example"),
    ("Copperleaf Foods", "Retail", "copperleaf.example"),
    ("Tidewater Analytics", "Software", "tidewater.example"),
    ("Granite Ridge Lending", "Finance", "graniteridge.example"),
]

ORG_NOTES = {
    "Harbor Health": "Four clinics. Buying decisions go through the operations director.",
    "Northwind Logistics": "Long-standing customer. Prefers quarterly check-ins.",
    "Crestline Finance": "Procurement needs three quotes for anything over $25,000.",
}

# name, job title, organization (index into ORGANIZATIONS, or None), status
CONTACTS = [
    ("Priya Shah", "Operations Director", 0, "customer"),
    ("Tom Ruiz", "Fleet Manager", 0, "customer"),
    ("Nadia Petrov", "IT Lead", 0, "qualified"),
    ("Omar Haddad", "Clinic Manager", 1, "customer"),
    ("Grace Okafor", "Head of Operations", 1, "customer"),
    ("Ben Ashford", "IT Manager", 1, "qualified"),
    ("Leah Brooks", "Plant Manager", 2, "customer"),
    ("Victor Lang", "Quality Lead", 2, "qualified"),
    ("Sara Kim", "Purchasing Officer", 2, "lead"),
    ("Marcus Bell", "Registrar", 3, "customer"),
    ("Ellen Ward", "Head of IT", 3, "qualified"),
    ("Jamal Price", "Dean of Students", 3, "lead"),
    ("Chloe Martin", "Store Operations Lead", 4, "customer"),
    ("Ravi Menon", "E-commerce Manager", 4, "qualified"),
    ("Anna Novak", "Finance Director", 4, "lead"),
    ("Leo Brandt", "Head of Analytics", 5, "customer"),
    ("Hannah Cole", "Risk Manager", 5, "qualified"),
    ("Felix Grant", "CFO", 5, "lead"),
    ("Dana Lee", "VP Engineering", 6, "customer"),
    ("Jules Moreau", "Customer Success Lead", 6, "customer"),
    ("Kai Turner", "CTO", 6, "qualified"),
    ("Maya Singh", "Practice Manager", 7, "customer"),
    ("Owen Hart", "Billing Lead", 7, "qualified"),
    ("Isla Fraser", "Office Manager", 7, "lead"),
    ("Diego Alvarez", "Logistics Manager", 8, "qualified"),
    ("Freya Nilsen", "Operations Analyst", 8, "lead"),
    ("Noah Becker", "Managing Director", 8, "lead"),
    ("Ruth Adeyemi", "Category Manager", 9, "qualified"),
    ("Sam Whitfield", "Store Systems Lead", 9, "lead"),
    ("Lily Chen", "Supply Chain Lead", 9, "lead"),
    ("Arjun Rao", "Head of Data", 10, "qualified"),
    ("Mia Johansson", "Product Manager", 10, "lead"),
    ("Ethan Clarke", "Engineering Manager", 10, "customer"),
    ("Zoe Laurent", "Lending Operations", 11, "qualified"),
    ("Paul Okoro", "Compliance Officer", 11, "lead"),
    ("Rosa Delgado", "COO", 11, "lead"),
    ("Iris Vaughn", "Independent consultant", None, "lead"),
    ("Theo Barnes", "Freelance buyer", None, "lead"),
    ("Clara Weiss", "Procurement advisor", None, "qualified"),
    ("Hugo Lambert", "Retired CIO, adviser", None, "lead"),
]

# Open deals: name, org, contact, stage, value, close date (days from today), probability set by hand.
# Four are late (negative days).
OPEN_DEALS = [
    ("Fleet tracking pilot", 0, 2, "new", 12000, 48, None),
    ("Clinic scheduling suite", 1, 3, "new", 28500, 69, None),
    ("Warehouse sensors", 2, 8, "new", 21000, 58, None),
    ("Campus licence renewal", 3, 11, "new", 9500, 15, None),
    ("POS upgrade", 4, 14, "new", 16000, 83, None),
    ("Risk dashboard", 5, 16, "new", 24000, 90, None),
    ("Onboarding workshop", 6, 19, "new", 7500, -5, None),
    ("Route planner add-on", 8, 25, "new", 23500, 40, None),
    ("Line monitoring", 2, 7, "qualified", 42000, 61, None),
    ("Patient portal", 1, 5, "qualified", 36000, 43, None),
    ("Audit trail module", 5, 17, "qualified", 22000, 27, None),
    ("Exam portal", 3, 10, "qualified", 19000, 36, None),
    ("Inventory sync", 9, 27, "qualified", 18500, 17, None),
    ("Data migration", 7, 22, "qualified", 17000, 50, 30),
    ("Support plan", 6, 18, "qualified", 14000, -8, None),
    ("Multi-site rollout", 1, 4, "proposal", 54000, 12, 70),
    ("Store analytics", 4, 13, "proposal", 38000, 33, None),
    ("Analytics seats (40)", 5, 15, "proposal", 31200, 8, None),
    ("Dock scheduling", 0, 0, "proposal", 27700, -3, None),
    ("Quality control app", 2, 6, "proposal", 26000, 19, None),
    ("Enterprise renewal", 6, 18, "negotiation", 48000, 6, 90),
    ("Student records", 3, 9, "negotiation", 29000, -6, None),
    ("Treasury reports", 11, 33, "negotiation", 27000, 28, None),
    ("Claims workflow", 7, 21, "negotiation", 21000, 14, None),
]

# Closed deals: name, org, contact, stage, value, months ago, day of month, came from stage.
# More won in recent months, so the revenue line has a shape.
CLOSED_DEALS = [
    ("Clinic tablets", 1, 4, "won", 30000, 0, 1, "negotiation"),
    ("Fleet dashboards", 0, 0, "won", 18200, 0, 2, "negotiation"),
    ("Lab integration", 7, 21, "won", 15600, 1, 19, "negotiation"),
    ("Line sensors phase 1", 2, 6, "won", 15050, 1, 12, "proposal"),
    ("Spring catalogue sync", 4, 12, "won", 12400, 1, 24, "negotiation"),
    ("LMS connector", 3, 9, "won", 9800, 2, 28, "negotiation"),
    ("Forecasting add-on", 10, 32, "won", 26500, 2, 9, "negotiation"),
    ("Loan pipeline report", 11, 33, "won", 22400, 3, 16, "proposal"),
    ("Cold chain alerts", 8, 24, "won", 19800, 4, 7, "negotiation"),
    ("Dental imaging link", 7, 21, "won", 17500, 5, 21, "negotiation"),
    ("Developer seats", 6, 18, "won", 16200, 6, 11, "negotiation"),
    ("Shelf label pilot", 9, 27, "won", 11000, 7, 18, "proposal"),
    ("Depot routing", 0, 1, "won", 14500, 9, 5, "negotiation"),
    ("Records scanning", 3, 10, "won", 8600, 11, 14, "negotiation"),
    ("Barcode scanners", 9, 28, "won", 12800, 8, 12, "proposal"),
    ("Mobile banking UI", 11, 34, "won", 10200, 10, 22, "negotiation"),
    ("Kiosk refresh", 4, 13, "lost", 22000, 0, 2, "proposal"),
    ("Telematics bundle", 0, 2, "lost", 19500, 1, 21, "negotiation"),
    ("Payroll bridge", 5, 17, "lost", 14500, 1, 14, "qualified"),
    ("Tutor app", 3, 11, "lost", 8000, 2, 30, "proposal"),
    ("Grocery app", 9, 28, "lost", 12500, 4, 9, "qualified"),
    ("Credit scoring API", 11, 34, "lost", 21000, 6, 3, "negotiation"),
    ("Freight portal", 8, 26, "lost", 9000, 8, 17, "proposal"),
]

# Recent stage moves of open deals: deal name, from, to, days ago.
OPEN_MOVES = [
    ("Multi-site rollout", "qualified", "proposal", 9),
    ("Enterprise renewal", "proposal", "negotiation", 4),
    ("Student records", "proposal", "negotiation", 12),
    ("Dock scheduling", "qualified", "proposal", 6),
    ("Line monitoring", "new", "qualified", 3),
    ("Treasury reports", "proposal", "negotiation", 2),
]

# Activities with follow-ups: type, description, contact, deal, days ago it happened, follow-up (days from today), done.
FOLLOW_UPS = [
    ("call", "Book demo with clinic managers", 3, "Clinic scheduling suite", 9, -7, False),
    ("email", "Send revised pricing", 0, "Dock scheduling", 8, -5, False),
    ("call", "Call about budget sign-off", 9, "Student records", 7, -3, False),
    ("note", "Check contract redlines", 18, "Enterprise renewal", 6, -2, False),
    ("email", "Ask how onboarding went", 19, "Onboarding workshop", 5, -1, False),
    ("email", "Share the hospital case study", 4, "Multi-site rollout", 4, 1, False),
    ("call", "Confirm final seat count", 15, "Analytics seats (40)", 3, 2, False),
    ("call", "Intro call with risk team", 16, "Risk dashboard", 2, 3, False),
    ("email", "Send proposal draft", 5, "Patient portal", 2, 4, False),
    ("note", "Prepare treasury demo data", 33, "Treasury reports", 1, 5, False),
    ("call", "Walk through the sensor quote", 7, "Line monitoring", 1, 6, False),
    ("email", "Send campus licence terms", 11, "Campus licence renewal", 3, 12, False),
    ("call", "Quarterly check-in", 1, None, 10, 21, False),
    ("note", "Revisit store analytics after the holidays", 13, "Store analytics", 6, 34, False),
    ("email", "Send thank-you and invoice", 4, "Clinic tablets", 6, -4, True),
    ("call", "Confirm go-live date", 0, "Fleet dashboards", 7, -2, True),
    ("email", "Send dental imaging case study", 21, "Lab integration", 25, -20, True),
]

GENERAL_NOTES = [
    ("call", "Talked through current process and pain points"),
    ("email", "Sent the product overview and pricing sheet"),
    ("note", "Budget approved for next quarter"),
    ("call", "Checked in on the trial, going well so far"),
    ("email", "Shared two customer references"),
    ("note", "Decision maker is the operations director"),
    ("call", "Answered security questions from their IT team"),
    ("email", "Followed up on the open questions from the demo"),
    ("note", "Competitor quote came in lower, we lead on support"),
    ("call", "Agreed next steps and a rough timeline"),
    ("email", "Sent the updated quote"),
    ("note", "Asked for a phased rollout"),
]


def _months_back(today: date, months: int, day: int) -> date:
    years, month0 = divmod(today.month - 1 - months, 12)
    first = date(today.year + years, month0 + 1, 1)
    when = first.replace(day=min(day, 28))
    return min(when, today)


def _at(day: date, hour: int, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute))


def load(conn: Connection, now: datetime) -> None:
    today = now.date()
    created = now - timedelta(days=400)
    stamps = {"created_at": created, "updated_at": created}

    org_ids = []
    for name, industry, website in ORGANIZATIONS:
        org_ids.append(
            conn.execute(
                insert(organizations)
                .values(name=name, industry=industry, website=website, notes=ORG_NOTES.get(name), **stamps)
                .returning(organizations.c.id)
            ).scalar_one()
        )

    contact_ids = []
    for name, title, org, status in CONTACTS:
        first, last = name.lower().split(" ", 1)
        domain = ORGANIZATIONS[org][2] if org is not None else "mail.example"
        contact_ids.append(
            conn.execute(
                insert(contacts)
                .values(
                    name=name,
                    email=f"{first}.{last.replace(' ', '')}@{domain}",
                    phone=f"+1 555 01{len(contact_ids):02d}",
                    job_title=title,
                    organization_id=org_ids[org] if org is not None else None,
                    status=status,
                    **stamps,
                )
                .returning(contacts.c.id)
            ).scalar_one()
        )

    deal_ids: dict[str, int] = {}
    deal_contact: dict[str, int] = {}
    positions: dict[str, int] = {s: 0 for s in rules.STAGES}

    def add_deal(name, org, contact, stage, value, close_date, probability):
        deal_ids[name] = conn.execute(
            insert(deals)
            .values(
                name=name,
                organization_id=org_ids[org],
                contact_id=contact_ids[contact],
                stage=stage,
                value_cents=value * 100,
                probability=probability if probability is not None else rules.DEFAULT_PROBABILITY[stage],
                close_date=close_date,
                position=positions[stage],
                **stamps,
            )
            .returning(deals.c.id)
        ).scalar_one()
        deal_contact[name] = contact_ids[contact]
        positions[stage] += 1

    for name, org, contact, stage, value, days, prob in OPEN_DEALS:
        add_deal(name, org, contact, stage, value, today + timedelta(days=days), prob)

    closed_sorted = sorted(CLOSED_DEALS, key=lambda d: (d[5], -d[6]))  # newest first at the top of each column
    for name, org, contact, stage, value, months, day, came_from in closed_sorted:
        closed_on = _months_back(today, months, day)
        add_deal(name, org, contact, stage, value, closed_on, None)
        conn.execute(
            insert(stage_events).values(
                deal_id=deal_ids[name],
                from_stage=came_from,
                to_stage=stage,
                occurred_at=min(_at(closed_on, 15, 30), now),
            )
        )

    for name, from_stage, to_stage, days in OPEN_MOVES:
        conn.execute(
            insert(stage_events).values(
                deal_id=deal_ids[name],
                from_stage=from_stage,
                to_stage=to_stage,
                occurred_at=_at(today - timedelta(days=days), 11, 15),
            )
        )

    rows = []
    for kind, text, contact, deal, days_ago, follow, done in FOLLOW_UPS:
        rows.append(
            {
                "type": kind,
                "description": text,
                "contact_id": contact_ids[contact],
                "deal_id": deal_ids[deal] if deal else None,
                "occurred_at": _at(today - timedelta(days=days_ago), 10 + days_ago % 7, 5 * (days_ago % 12)),
                "follow_up_date": today + timedelta(days=follow),
                "done": done,
            }
        )

    # General history: spread over the last 90 days, linked to a deal and its contact, a contact only, or a deal only.
    open_names = [d[0] for d in OPEN_DEALS]
    for i in range(63):
        kind, text = GENERAL_NOTES[(i + i // len(OPEN_DEALS)) % len(GENERAL_NOTES)]
        deal = open_names[(i * 7) % len(open_names)]
        days_ago = 1 + (i * 37) % 90
        link = i % 5
        contact_id = deal_contact[deal] if link != 4 else None
        deal_id = deal_ids[deal] if link != 3 else None
        if link == 3:
            contact_id = contact_ids[(i * 11) % len(contact_ids)]
        rows.append(
            {
                "type": kind,
                "description": text,
                "contact_id": contact_id,
                "deal_id": deal_id,
                "occurred_at": _at(today - timedelta(days=days_ago), 9 + i % 8, (i * 13) % 60),
                "follow_up_date": None,
                "done": False,
            }
        )

    conn.execute(insert(activities), [{**r, **stamps} for r in rows])
