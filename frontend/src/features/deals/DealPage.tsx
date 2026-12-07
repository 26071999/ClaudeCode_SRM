import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Money } from "../../components/ui/Money";
import { NotFound } from "../../components/ui/NotFound";
import { Panel, PanelHeader } from "../../components/ui/Panel";
import { LateTag } from "../../components/ui/Pill";
import { Dash, RecordHeader } from "../../components/ui/Record";
import { ApiError } from "../../lib/api";
import { usePageTitle } from "../../lib/pageTitle";
import { ActivityDrawer } from "../activities/ActivityDrawer";
import { Timeline } from "../activities/Timeline";
import { DealDrawer } from "./DealDrawer";
import { CloseDate } from "./DealsPage";
import { DeleteDealDialog } from "./DeleteDealDialog";
import { useDeal } from "./hooks";
import { StagePill } from "./StagePill";

export function DealPage() {
  const id = Number(useParams().id);
  const deal = useDeal(id);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [logging, setLogging] = useState(false);
  usePageTitle(deal.data?.name);

  if (deal.isPending) return <Loading label="Loading deal" />;
  if (deal.error instanceof ApiError && deal.error.notFound) return <NotFound what="deal" />;
  if (deal.isError) return <LoadError error={deal.error} />;
  const d = deal.data;

  return (
    <>
      <RecordHeader
        kicker="Deal"
        title={d.name}
        badges={
          <>
            <StagePill stage={d.stage} />
            {d.is_late && <LateTag />}
          </>
        }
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
          { label: "Value", value: <Money value={d.value} /> },
          { label: "Probability", value: <span className="num">{d.probability}%</span> },
          { label: "Expected revenue", value: <Money value={d.expected_revenue} /> },
          {
            label: d.stage === "won" || d.stage === "lost" ? "Closed on" : "Expected close",
            value: <CloseDate deal={d} />,
          },
          {
            label: "Organization",
            value: d.organization_id ? (
              <Link to={`/organizations/${d.organization_id}`} className="text-sea-green-ink hover:underline">
                {d.organization_name}
              </Link>
            ) : (
              <Dash />
            ),
          },
          {
            label: "Main contact",
            value: d.contact_id ? (
              <Link to={`/contacts/${d.contact_id}`} className="text-sea-green-ink hover:underline">
                {d.contact_name}
              </Link>
            ) : (
              <Dash />
            ),
          },
        ]}
      />
      <Panel>
        <PanelHeader title="Timeline" sub="Activities and stage changes, newest first" />
        <Timeline items={d.timeline} page="deal" />
      </Panel>
      <DealDrawer open={editing} deal={d} onOpenChange={setEditing} />
      <ActivityDrawer open={logging} dealId={d.id} onOpenChange={setLogging} />
      <DeleteDealDialog
        deal={deleting ? d : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => navigate("/deals")}
      />
    </>
  );
}
