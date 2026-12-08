import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../../components/ui/Button";
import { type ColumnDef, DataTable, orderSort } from "../../components/ui/DataTable";
import { LoadError, Loading } from "../../components/ui/Loading";
import { RowActions } from "../../components/ui/RowActions";
import { SearchBox } from "../../components/ui/SearchBox";
import { StopLink } from "../../components/ui/StopLink";
import { TablePanel } from "../../components/ui/TablePanel";
import { cn } from "../../lib/cn";
import { type ContactStatus, STATUSES } from "../deals/stages";
import { ContactDrawer } from "./ContactDrawer";
import { DeleteContactDialog } from "./DeleteContactDialog";
import { type Contact, useContacts } from "./hooks";
import { StatusPill } from "./StatusPill";

const STATUS_ORDER = STATUSES.map((s) => s.key);
const muted = (v: string | null | undefined) => v ?? <span className="text-ink-muted">-</span>;

export function ContactsPage() {
  const navigate = useNavigate();
  const contacts = useContacts();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ContactStatus | "all">("all");
  const [editing, setEditing] = useState<{ open: boolean; contact?: Contact }>({ open: false });
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const columns = useMemo<ColumnDef<Contact, unknown>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessorFn: (c) => c.name,
        sortingFn: "text",
        cell: ({ row }) => <span className="font-semibold">{row.original.name}</span>,
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (c) => c.status,
        sortingFn: orderSort(STATUS_ORDER, (c: Contact) => c.status),
        cell: ({ row }) => <StatusPill status={row.original.status} />,
      },
      {
        id: "organization",
        header: "Organization",
        accessorFn: (c) => c.organization_name ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) =>
          row.original.organization_id ? (
            <StopLink to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</StopLink>
          ) : (
            muted(null)
          ),
      },
      {
        id: "job_title",
        header: "Job title",
        accessorFn: (c) => c.job_title ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) => muted(row.original.job_title),
      },
      {
        id: "email",
        header: "Email",
        accessorFn: (c) => c.email ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) => <span className="text-ink-muted">{row.original.email ?? "-"}</span>,
      },
      {
        id: "phone",
        header: "Phone",
        accessorFn: (c) => c.phone ?? undefined,
        sortUndefined: "last",
        sortingFn: "text",
        cell: ({ row }) => <span className="num text-xs text-ink-muted">{row.original.phone ?? "-"}</span>,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <RowActions
            name={row.original.name}
            onEdit={() => setEditing({ open: true, contact: row.original })}
            onDelete={() => setDeleting(row.original)}
          />
        ),
      },
    ],
    [],
  );

  const all = useMemo(() => contacts.data ?? [], [contacts.data]);
  const filtered = useMemo(() => (status === "all" ? all : all.filter((c) => c.status === status)), [all, status]);

  if (contacts.isPending) return <Loading label="Loading contacts" />;
  if (contacts.isError) return <LoadError error={contacts.error} />;

  const options = [
    { key: "all" as const, label: "All", count: all.length },
    ...STATUSES.map((s) => ({ key: s.key, label: s.plural, count: all.filter((c) => c.status === s.key).length })),
  ];

  return (
    <>
      <TablePanel
        title="Contacts"
        count={all.length}
        tools={
          <>
            <div role="radiogroup" aria-label="Filter by status" className="flex rounded-[10px] bg-page p-1">
              {options.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  role="radio"
                  aria-checked={status === o.key}
                  onClick={() => setStatus(o.key)}
                  className={cn(
                    "flex h-[30px] items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-ink-muted transition hover:text-ink",
                    status === o.key && "bg-panel text-ink shadow-card",
                  )}
                >
                  {o.label}
                  <span className="num text-xs font-medium text-ink-muted">{o.count}</span>
                </button>
              ))}
            </div>
            <SearchBox value={search} onChange={setSearch} placeholder="Search contacts" />
            <Button onClick={() => setEditing({ open: true })}>
              <Plus size={16} strokeWidth={2.5} aria-hidden />
              Add contact
            </Button>
          </>
        }
      >
        <DataTable
          data={filtered}
          columns={columns}
          search={search}
          searchText={(c) => [c.name, c.email, c.phone, c.job_title, c.organization_name]}
          onClearSearch={() => setSearch("")}
          onRowClick={(c) => navigate(`/contacts/${c.id}`)}
          rowLabel={(c) => c.name}
          noun="contacts"
          emptyText={
            status === "all"
              ? "No contacts yet."
              : `No ${options.find((o) => o.key === status)!.label.toLowerCase()} yet.`
          }
        />
      </TablePanel>
      <ContactDrawer
        open={editing.open}
        contact={editing.contact}
        onOpenChange={(open) => setEditing((s) => ({ ...s, open }))}
      />
      <DeleteContactDialog contact={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
