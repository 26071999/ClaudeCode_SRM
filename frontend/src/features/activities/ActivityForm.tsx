import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, StickyNote } from "lucide-react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { z } from "zod";
import { Field, Input, Select, Textarea } from "../../components/ui/Field";
import { FormFooter } from "../../components/ui/FormFooter";
import { cn } from "../../lib/cn";
import { toISODateTime } from "../../lib/format";
import { idOrNull, showServerErrors } from "../../lib/forms";
import type { Activity, ActivityInput } from "./hooks";

export const activitySchema = z
  .object({
    type: z.enum(["note", "call", "email"], { error: "Choose a type" }),
    description: z.string().trim().min(1, "Description is required").max(4000, "Keep it under 4,000 characters"),
    occurred_at: z.string().min(1, "When it happened is required"),
    follow_up_date: z.string(),
    contact_id: z.string(),
    deal_id: z.string(),
    done: z.boolean(),
  })
  .refine((v) => v.contact_id !== "" || v.deal_id !== "", {
    path: ["contact_id"],
    message: "Choose a contact or a deal",
  });
type Values = z.infer<typeof activitySchema>;
type ActivityType = Values["type"];
type NamedRecord = { id: number; name: string };

const TYPES = [
  { key: "note", label: "Note", icon: StickyNote },
  { key: "call", label: "Call", icon: Phone },
  { key: "email", label: "Email", icon: Mail },
] as const;

const SERVER_FIELDS = ["type", "description", "occurred_at", "follow_up_date", "contact_id", "deal_id"];

/** An edit starts from the activity; a new one starts now, linked to the page's contact or deal. */
function activityDefaults(
  initial: Activity | undefined,
  contactId?: number,
  dealId?: number,
  now = new Date(),
): Values {
  if (initial) {
    return {
      type: initial.type,
      description: initial.description,
      occurred_at: initial.occurred_at.slice(0, 16),
      follow_up_date: initial.follow_up_date ?? "",
      contact_id: String(initial.contact_id ?? ""),
      deal_id: String(initial.deal_id ?? ""),
      done: initial.done,
    };
  }
  return {
    type: "note",
    description: "",
    occurred_at: toISODateTime(now),
    follow_up_date: "",
    contact_id: String(contactId ?? ""),
    deal_id: String(dealId ?? ""),
    done: false,
  };
}

/** Without a follow-up date there is nothing to be done, so `done` is always false then. */
function toActivityInput(v: Values): ActivityInput {
  return {
    type: v.type,
    description: v.description.trim(),
    occurred_at: v.occurred_at,
    follow_up_date: v.follow_up_date || null,
    contact_id: idOrNull(v.contact_id),
    deal_id: idOrNull(v.deal_id),
    done: v.follow_up_date ? v.done : false,
  };
}

export function ActivityForm({
  initial,
  contactId,
  dealId,
  contacts,
  deals,
  now,
  onSubmit,
  onCancel,
}: {
  initial?: Activity;
  contactId?: number;
  dealId?: number;
  contacts: NamedRecord[];
  deals: NamedRecord[];
  now?: Date;
  onSubmit: (body: ActivityInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema),
    defaultValues: activityDefaults(initial, contactId, dealId, now),
  });
  const type = useWatch({ control, name: "type" });

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit(toActivityInput(v));
    } catch (err) {
      showServerErrors(err, setError, SERVER_FIELDS);
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <TypePicker selected={type} registration={register("type")} />
      <Field label="Description" error={errors.description?.message}>
        {(a) => <Textarea {...a} {...register("description")} rows={4} data-autofocus />}
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="When it happened" error={errors.occurred_at?.message}>
          {(a) => <Input {...a} {...register("occurred_at")} type="datetime-local" />}
        </Field>
        <Field label="Follow-up date (optional)" error={errors.follow_up_date?.message}>
          {(a) => <Input {...a} {...register("follow_up_date")} type="date" />}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <RecordSelect
          label="Contact"
          noneLabel="No contact"
          records={contacts}
          error={errors.contact_id?.message}
          registration={register("contact_id")}
        />
        <RecordSelect
          label="Deal"
          noneLabel="No deal"
          records={deals}
          error={errors.deal_id?.message}
          registration={register("deal_id")}
        />
      </div>
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Log activity"} busy={isSubmitting} />
    </form>
  );
}

/** Note, Call or Email as three big radio buttons; the chosen one is tinted. */
function TypePicker({ selected, registration }: { selected: ActivityType; registration: UseFormRegisterReturn }) {
  return (
    <fieldset className="mb-4 flex flex-col gap-1.5">
      <legend className="mb-1.5 text-[13px] font-semibold">Type</legend>
      <div className="flex gap-2">
        {TYPES.map(({ key, label, icon: Icon }) => (
          <label
            key={key}
            className={cn(
              "flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-page text-sm font-semibold transition has-[:focus-visible]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-sea-green)_45%,var(--color-white))]",
              selected === key && "bg-sea-green/25",
            )}
          >
            <input type="radio" value={key} {...registration} className="sr-only" />
            <Icon size={16} aria-hidden />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A select of contacts or deals, with a "none" choice first. */
function RecordSelect({
  label,
  noneLabel,
  records,
  error,
  registration,
}: {
  label: string;
  noneLabel: string;
  records: NamedRecord[];
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <Field label={label} error={error}>
      {(a) => (
        <Select {...a} {...registration}>
          <option value="">{noneLabel}</option>
          {records.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
