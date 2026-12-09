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

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "pipeline", element: <PipelinePage /> },
      { path: "deals", element: <DealsPage /> },
      { path: "deals/:id", element: <DealPage /> },
      { path: "contacts", element: <ContactsPage /> },
      { path: "contacts/:id", element: <ContactPage /> },
      { path: "organizations", element: <OrganizationsPage /> },
      { path: "organizations/:id", element: <OrganizationPage /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
