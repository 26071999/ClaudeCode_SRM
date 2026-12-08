import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { type ColumnDef, DataTable, orderSort } from "../../components/ui/DataTable";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Money } from "../../components/ui/Money";
import { LateTag } from "../../components/ui/Pill";
import { RowActions } from "../../components/ui/RowActions";
import { SearchBox } from "../../components/ui/SearchBox";
import { StopLink } from "../../components/ui/StopLink";
import { TablePanel } from "../../components/ui/TablePanel";
import { dateLong } from "../../lib/format";
import { useAddDeal } from "./AddDealDrawer";
import { DealDrawer } from "./DealDrawer";
import { DeleteDealDialog } from "./DeleteDealDialog";
import { type Deal, useDeals } from "./hooks";
import { StagePill } from "./StagePill";
import { STAGE_KEYS } from "./stages";

export function CloseDate({ deal }: { deal: Pick<Deal, "close_date" | "is_late"> }) {
  if (!deal.close_date) return <span className="text-ink-muted">-</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className={deal.is_late ? "num font-semibold text-raspberry-ink" : "num"}>{dateLong(deal.close_date)}</span>
      {deal.is_late && <LateTag />}
    </span>
  );
}

export function DealsPage() {
  const navigate = useNavigate();
  const deals = useDeals();
  const addDeal = useAddDeal();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  const columns = useMemo<ColumnDef<Deal, unknown>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessorFn: (d) => d.name,
        sortingFn: "text",
        cell: ({ row }) => <span className="font-semibold">{row.original.name}</span>,
      },
      {
        id: "stage",
        header: "Stage",
        accessorFn: (d) => d.stage,
        sortingFn: orderSort(STAGE_KEYS, (d: Deal) => d.stage),
        cell: ({ row }) => <StagePill stage={row.original.stage} />,
      },
      {
        id: "value",
        header: "Value",
        accessorFn: (d) => d.value,
        meta: { align: "right" },
        cell: ({ row }) => <Money value={row.original.value} className="font-semibold" />,
      },
      {
        id: "probability",
        header: "Probability",
        accessorFn: (d) => d.probability,
        meta: { align: "right" },
        cell: ({ row }) => <span className="num">{row.original.probability}%</span>,
      },
      {
        id: "expected",
        header: "Expected",
        accessorFn: (d) => d.expected_revenue,
        meta: { align: "right" },
        cell: ({ row }) => <Money value={row.original.expected_revenue} className="text-ink-muted" />,
      },
      {
        id: "organization",
        header: "Organization",
        accessorFn: (d) => d.organization_name ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) =>
          row.original.organization_id ? (
            <StopLink to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</StopLink>
          ) : (
            <span className="text-ink-muted">-</span>
          ),
      },
      {
        id: "contact",
        header: "Main contact",
        accessorFn: (d) => d.contact_name ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) =>
          row.original.contact_id ? (
            <StopLink to={`/contacts/${row.original.contact_id}`}>{row.original.contact_name}</StopLink>
          ) : (
            <span className="text-ink-muted">-</span>
          ),
      },
      {
        id: "close_date",
        header: "Close date",
        accessorFn: (d) => d.close_date ?? undefined,
        sortUndefined: "last",
        cell: ({ row }) => <CloseDate deal={row.original} />,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <RowActions
            name={row.original.name}
            onEdit={() => setEditing(row.original)}
            onDelete={() => setDeleting(row.original)}
          />
        ),
      },
    ],
    [],
  );

  if (deals.isPending) return <Loading label="Loading deals" />;
  if (deals.isError) return <LoadError error={deals.error} />;

  return (
    <>
      <TablePanel
        title="Deals"
        count={deals.data.length}
        tools={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Search deals" />
            <Button onClick={() => addDeal.open()}>
              <Plus size={16} strokeWidth={2.5} aria-hidden />
              Add deal
            </Button>
          </>
        }
      >
        <DataTable
          data={deals.data}
          columns={columns}
          search={search}
          searchText={(d) => [d.name, d.organization_name, d.contact_name]}
          onClearSearch={() => setSearch("")}
          onRowClick={(d) => navigate(`/deals/${d.id}`)}
          rowLabel={(d) => d.name}
          noun="deals"
        />
      </TablePanel>
      <DealDrawer open={!!editing} deal={editing ?? undefined} onOpenChange={(o) => !o && setEditing(null)} />
      <DeleteDealDialog deal={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
