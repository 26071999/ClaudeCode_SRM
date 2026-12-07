"""The CRM area's routers, included by create_app()."""

from accountable.crm.routers import activities, contacts, dashboard, deals, organizations

routers = [organizations.router, contacts.router, deals.router, activities.router, dashboard.router]
