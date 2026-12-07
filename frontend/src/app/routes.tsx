import { createBrowserRouter } from "react-router";
import { NotFound } from "../components/ui/NotFound";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { ContactPage } from "../features/contacts/ContactPage";
import { ContactsPage } from "../features/contacts/ContactsPage";
import { DealPage } from "../features/deals/DealPage";
import { DealsPage } from "../features/deals/DealsPage";
import { OrganizationPage } from "../features/organizations/OrganizationPage";
import { OrganizationsPage } from "../features/organizations/OrganizationsPage";
import { PipelinePage } from "../features/pipeline/PipelinePage";
import { Layout } from "./Layout";

const crumb = (label: string, to?: string) => ({ label, to });

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage />, handle: { crumbs: [crumb("Dashboard")] } },
      { path: "pipeline", element: <PipelinePage />, handle: { crumbs: [crumb("Pipeline")] } },
      { path: "deals", element: <DealsPage />, handle: { crumbs: [crumb("Deals")] } },
      { path: "deals/:id", element: <DealPage />, handle: { crumbs: [crumb("Deals", "/deals"), crumb("Deal")] } },
      { path: "contacts", element: <ContactsPage />, handle: { crumbs: [crumb("Contacts")] } },
      {
        path: "contacts/:id",
        element: <ContactPage />,
        handle: { crumbs: [crumb("Contacts", "/contacts"), crumb("Contact")] },
      },
      { path: "organizations", element: <OrganizationsPage />, handle: { crumbs: [crumb("Organizations")] } },
      {
        path: "organizations/:id",
        element: <OrganizationPage />,
        handle: { crumbs: [crumb("Organizations", "/organizations"), crumb("Organization")] },
      },
      { path: "*", element: <NotFound />, handle: { crumbs: [crumb("Not found")] } },
    ],
  },
]);
