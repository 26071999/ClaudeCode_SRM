import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Money } from "../../components/ui/Money";
import { NotFound } from "../../components/ui/NotFound";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { Dash, LinkedList, LinkedRow, RecordHeader } from "../../components/ui/Record";
import { ApiError } from "../../lib/api";
import { usePageTitle } from "../../lib/pageTitle";
import { ActivityDrawer } from "../activities/ActivityDrawer";
import { Timeline } from "../activities/Timeline";
import { CloseDate } from "../deals/DealsPage";
import { StagePill } from "../deals/StagePill";
import { ContactDrawer } from "./ContactDrawer";
import { DeleteContactDialog } from "./DeleteContactDialog";
import { useContact } from "./hooks";
import { StatusPill } from "./StatusPill";

export function ContactPage() {
  const id = Number(useParams().id);
  const contact = useContact(id);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);
  usePageTitle(contact.data?.name);

  if (contact.isPending) return <Loading label="Loading contact" />;
  if (contact.error instanceof ApiError && contact.error.notFound) return <NotFound what="contact" />;
  if (contact.isError) return <LoadError error={contact.error} />;
  const c = contact.data;

  return (
    <>
      <RecordHeader
        kicker="Contact"
        title={c.name}
        badges={<StatusPill status={c.status} />}
        actions={
          <>
            <Button onClick={() => setLogging(true)}>
              <NotebookPen size={15} aria-hidden /> Log activity
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden /> Edit
            </Button>
            <Button variant="ghost" onClick={() => setDeleting(true)} className="text-raspberry-ink">
              <Trash2 size={15} aria-hidden /> Delete
            </Button>
          </>
        }
        facts={[
          {
            label: "Organization",
            value: c.organization ? (
              <Link to={`/organizations/${c.organization.id}`} className="text-sea-green-ink hover:underline">
                {c.organization.name}
              </Link>
            ) : (
              <Dash />
            ),
          },
          { label: "Job title", value: c.job_title ?? <Dash /> },
          {
            label: "Email",
            value: c.email ? (
              <a href={`mailto:${c.email}`} className="text-sea-green-ink hover:underline">
                {c.email}
              </a>
            ) : (
              <Dash />
            ),
          },
          { label: "Phone", value: c.phone ? <span className="num">{c.phone}</span> : <Dash /> },
        ]}
      />
      <div className="grid grid-cols-[2fr_3fr] items-start gap-5">
        <LinkedList title={`Deals (${c.deals.length})`} empty={`${c.name} isn't the main contact on any deal.`}>
          {c.deals.map((d) => (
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
        <Panel>
          <PanelHeader title="Timeline" sub="Newest first" />
          <Timeline items={c.timeline} page="contact" />
        </Panel>
      </div>
      <ContactDrawer open={editing} contact={c} onOpenChange={setEditing} />
      <ActivityDrawer open={logging} contactId={c.id} onOpenChange={setLogging} />
      <DeleteContactDialog
        contact={deleting ? c : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/contacts")}
      />
    </>
  );
}
