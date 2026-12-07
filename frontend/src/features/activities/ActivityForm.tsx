import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, StickyNote } from "lucide-react";
import { useForm } from "react-hook-form";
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
  .refine((v) => v.contact_id !== "" || v.deal_id !== "", { path: ["contact_id"], message: "Choose a contact or a deal" });
type Values = z.infer<typeof activitySchema>;

const TYPES = [
  { key: "note", label: "Note", icon: StickyNote },
  { key: "call", label: "Call", icon: Phone },
  { key: "email", label: "Email", icon: Mail },
] as const;

export function ActivityForm({
  initial,
  contactId,
  dealId,
  contacts,
  deals,
  now = new Date(),
  onSubmit,
  onCancel,
}: {
  initial?: Activity;
  contactId?: number;
  dealId?: number;
  contacts: { id: number; name: string }[];
  deals: { id: number; name: string }[];
  now?: Date;
  onSubmit: (body: ActivityInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      type: initial?.type ?? "note",
      description: initial?.description ?? "",
      occurred_at: initial ? initial.occurred_at.slice(0, 16) : toISODateTime(now),
      follow_up_date: initial?.follow_up_date ?? "",
      contact_id: String(initial ? (initial.contact_id ?? "") : (contactId ?? "")),
      deal_id: String(initial ? (initial.deal_id ?? "") : (dealId ?? "")),
      done: initial?.done ?? false,
    },
  });
  const type = watch("type");

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit({
        type: v.type,
        description: v.description.trim(),
        occurred_at: v.occurred_at,
        follow_up_date: v.follow_up_date || null,
        contact_id: idOrNull(v.contact_id),
        deal_id: idOrNull(v.deal_id),
        done: v.follow_up_date ? v.done : false,
      });
    } catch (err) {
      showServerErrors(err, setError, ["type", "description", "occurred_at", "follow_up_date", "contact_id", "deal_id"]);
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <fieldset className="mb-4 flex flex-col gap-1.5">
        <legend className="mb-1.5 text-[13px] font-semibold">Type</legend>
        <div className="flex gap-2">
          {TYPES.map(({ key, label, icon: Icon }) => (
            <label
              key={key}
              className={cn(
                "flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-page text-sm font-semibold transition has-[:focus-visible]:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-sea-green)_45%,white)]",
                type === key && "bg-sea-green/25",
              )}
            >
              <input type="radio" value={key} {...register("type")} className="sr-only" />
              <Icon size={16} aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Description" error={errors.description?.message}>
        {(a) => <Textarea {...a} {...register("description")} rows={4} autoFocus />}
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
        <Field label="Contact" error={errors.contact_id?.message}>
          {(a) => (
            <Select {...a} {...register("contact_id")}>
              <option value="">No contact</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Deal" error={errors.deal_id?.message}>
          {(a) => (
            <Select {...a} {...register("deal_id")}>
              <option value="">No deal</option>
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Log activity"} busy={isSubmitting} />
    </form>
  );
}
