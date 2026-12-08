import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Money } from "../../components/ui/Money";
import { NotFound } from "../../components/ui/NotFound";
import { Dash, LinkedList, LinkedRow, RecordHeader } from "../../components/ui/Record";
import { ApiError } from "../../lib/api";
import { usePageTitle } from "../../lib/pageTitle";
import { StatusPill } from "../contacts/StatusPill";
import { ContactDrawer } from "../contacts/ContactDrawer";
import { useAddDeal } from "../deals/AddDealDrawer";
import { CloseDate } from "../deals/DealsPage";
import { StagePill } from "../deals/StagePill";
import { DeleteOrganizationDialog } from "./DeleteOrganizationDialog";
import { useOrganization } from "./hooks";
import { OrganizationDrawer } from "./OrganizationDrawer";

export function OrganizationPage() {
  const id = Number(useParams().id);
  const org = useOrganization(id);
  const navigate = useNavigate();
  const addDeal = useAddDeal();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  usePageTitle(org.data?.name);

  if (org.isPending) return <Loading label="Loading organization" />;
  if (org.error instanceof ApiError && org.error.notFound) return <NotFound what="organization" />;
  if (org.isError) return <LoadError error={org.error} />;
  const o = org.data;

  return (
    <>
      <RecordHeader
        kicker="Organization"
        title={o.name}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden /> Edit
            </Button>
            <Button variant="ghost" onClick={() => setDeleting(true)} className="text-raspberry-ink">
              <Trash2 size={15} aria-hidden /> Delete
            </Button>
          </>
        }
        facts={[
          { label: "Industry", value: o.industry ?? <Dash /> },
          {
            label: "Website",
            value: o.website ? (
              <a
                href={o.website.startsWith("http") ? o.website : `https://${o.website}`}
                target="_blank"
                rel="noreferrer"
                className="text-sea-green-ink hover:underline"
              >
                {o.website}
              </a>
            ) : (
              <Dash />
            ),
          },
          { label: "Open deals", value: <span className="num">{o.open_deal_count}</span> },
          { label: "Open value", value: <Money value={o.open_value} /> },
        ]}
      />
      {o.notes && (
        <section className="rounded-panel bg-panel px-7 py-5 shadow-panel">
          <h2 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Notes</h2>
          <p className="mt-1 whitespace-pre-line">{o.notes}</p>
        </section>
      )}
      <div className="grid grid-cols-2 items-start gap-5">
        <LinkedList
          title={`Contacts (${o.contacts.length})`}
          empty="No contacts at this organization yet."
          action={
            <Button variant="quiet" size="sm" onClick={() => setAddingContact(true)}>
              <Plus size={14} aria-hidden /> Add contact
            </Button>
          }
        >
          {o.contacts.map((c) => (
            <LinkedRow key={c.id}>
              <div className="min-w-0 flex-1">
                <Link to={`/contacts/${c.id}`} className="font-semibold hover:text-sea-green-ink hover:underline">
                  {c.name}
                </Link>
                <div className="text-xs text-ink-muted">{c.job_title ?? "No job title"}</div>
              </div>
              <StatusPill status={c.status} />
            </LinkedRow>
          ))}
        </LinkedList>
        <LinkedList
          title={`Deals (${o.deals.length})`}
          empty="No deals with this organization yet."
          action={
            <Button variant="quiet" size="sm" onClick={() => addDeal.open()}>
              <Plus size={14} aria-hidden /> Add deal
            </Button>
          }
        >
          {o.deals.map((d) => (
            <LinkedRow key={d.id}>
              <div className="min-w-0 flex-1">
                <Link to={`/deals/${d.id}`} className="font-semibold hover:text-sea-green-ink hover:underline">
                  {d.name}
                </Link>
                <div className="text-xs text-ink-muted">
                  <CloseDate deal={d} />
                </div>
              </div>
              <Money value={d.value} className="font-semibold" />
              <StagePill stage={d.stage} />
            </LinkedRow>
          ))}
        </LinkedList>
      </div>
      <OrganizationDrawer open={editing} organization={o} onOpenChange={setEditing} />
      <ContactDrawer open={addingContact} defaultOrganizationId={o.id} onOpenChange={setAddingContact} />
      <DeleteOrganizationDialog
        organization={deleting ? o : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/organizations")}
      />
    </>
  );
}
