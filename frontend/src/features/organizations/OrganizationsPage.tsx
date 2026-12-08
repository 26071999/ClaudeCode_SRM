import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { type ColumnDef, DataTable } from "../../components/ui/DataTable";
import { LoadError, Loading } from "../../components/ui/Loading";
import { Money } from "../../components/ui/Money";
import { RowActions } from "../../components/ui/RowActions";
import { SearchBox } from "../../components/ui/SearchBox";
import { TablePanel } from "../../components/ui/TablePanel";
import { DeleteOrganizationDialog } from "./DeleteOrganizationDialog";
import { type Organization, useOrganizations } from "./hooks";
import { OrganizationDrawer } from "./OrganizationDrawer";

export function OrganizationsPage() {
  const navigate = useNavigate();
  const orgs = useOrganizations();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ open: boolean; org?: Organization }>({ open: false });
  const [deleting, setDeleting] = useState<Organization | null>(null);

  const columns = useMemo<ColumnDef<Organization, unknown>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessorFn: (o) => o.name,
        sortingFn: "text",
        cell: ({ row }) => <span className="font-semibold">{row.original.name}</span>,
      },
      {
        id: "industry",
        header: "Industry",
        accessorFn: (o) => o.industry ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) => row.original.industry ?? <span className="text-ink-muted">-</span>,
      },
      {
        id: "website",
        header: "Website",
        accessorFn: (o) => o.website ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) => <span className="text-ink-muted">{row.original.website ?? "-"}</span>,
      },
      {
        id: "contacts",
        header: "Contacts",
        accessorFn: (o) => o.contact_count,
        meta: { align: "right" },
        cell: ({ row }) => <span className="num">{row.original.contact_count}</span>,
      },
      {
        id: "open_deals",
        header: "Open deals",
        accessorFn: (o) => o.open_deal_count,
        meta: { align: "right" },
        cell: ({ row }) => <span className="num">{row.original.open_deal_count}</span>,
      },
      {
        id: "open_value",
        header: "Open value",
        accessorFn: (o) => o.open_value,
        meta: { align: "right" },
        cell: ({ row }) => <Money value={row.original.open_value} className="font-semibold" />,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <RowActions
            name={row.original.name}
            onEdit={() => setEditing({ open: true, org: row.original })}
            onDelete={() => setDeleting(row.original)}
          />
        ),
      },
    ],
    [],
  );

  if (orgs.isPending) return <Loading label="Loading organizations" />;
  if (orgs.isError) return <LoadError error={orgs.error} />;

  return (
    <>
      <TablePanel
        title="Organizations"
        count={orgs.data.length}
        tools={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Search organizations" />
            <Button onClick={() => setEditing({ open: true })}>
              <Plus size={16} strokeWidth={2.5} aria-hidden />
              Add organization
            </Button>
          </>
        }
      >
        <DataTable
          data={orgs.data}
          columns={columns}
          search={search}
          searchText={(o) => [o.name, o.industry, o.website]}
          onClearSearch={() => setSearch("")}
          onRowClick={(o) => navigate(`/organizations/${o.id}`)}
          rowLabel={(o) => o.name}
          noun="organizations"
        />
      </TablePanel>
      <OrganizationDrawer
        open={editing.open}
        organization={editing.org}
        onOpenChange={(open) => setEditing((s) => ({ ...s, open }))}
      />
      <DeleteOrganizationDialog organization={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
