import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Field, Input, Select } from "../../components/ui/Field";
import { FormFooter } from "../../components/ui/FormFooter";
import { idOrNull, showServerErrors } from "../../lib/forms";
import { todayISO } from "../../lib/format";
import type { Deal, DealCreate } from "./hooks";
import { defaultProbability } from "./rules";
import { CLOSED_STAGES, STAGES, type Stage } from "./stages";

/** At most 2 decimal places, allowing float noise: the same whole-cents check as the server. */
export const hasWholeCents = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) <= 1e-6;

// The same rules as the server's DealIn (R2.10).
export const dealSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Keep the name under 200 characters"),
  organization_id: z.string(),
  contact_id: z.string(),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"], { error: "Choose a stage" }),
  value: z
    .string()
    .trim()
    .min(1, "Value is required")
    .refine((v) => v === "" || Number.isFinite(Number(v)), "Enter an amount in dollars")
    .refine((v) => !Number.isFinite(Number(v)) || Number(v) >= 0, "Value can't be below $0")
    .refine((v) => !Number.isFinite(Number(v)) || Number(v) <= 1_000_000_000, "Value is too large")
    .refine((v) => !Number.isFinite(Number(v)) || hasWholeCents(Number(v)), "Use whole cents (at most 2 decimal places)"),
  probability: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) <= 100), "Enter a whole number from 0 to 100"),
  close_date: z.string(),
});
export type DealValues = z.infer<typeof dealSchema>;

/**
 * The body to send. Probability and close date go only when the user changed them, so the server's
 * stage rules fill in the rest (R2.2, concern 12).
 */
export function dealBody(v: DealValues, touched: { probability?: boolean; close_date?: boolean }, isNew: boolean): DealCreate {
  const body: DealCreate = {
    name: v.name.trim(),
    organization_id: idOrNull(v.organization_id),
    contact_id: idOrNull(v.contact_id),
    stage: v.stage,
    value: Number(v.value),
  };
  if (touched.probability && v.probability.trim() !== "") body.probability = Number(v.probability);
  if (touched.close_date || (isNew && v.close_date)) body.close_date = v.close_date || null;
  return body;
}

export function DealForm({
  initial,
  defaultStage = "new",
  organizations,
  contacts,
  onSubmit,
  onCancel,
}: {
  initial?: Deal;
  defaultStage?: Stage;
  organizations: { id: number; name: string }[];
  contacts: { id: number; name: string; organization_name?: string | null }[];
  onSubmit: (body: DealCreate) => Promise<unknown>;
  onCancel: () => void;
}) {
  const stage0 = initial?.stage ?? defaultStage;
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getFieldState,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<DealValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      name: initial?.name ?? "",
      organization_id: String(initial?.organization_id ?? ""),
      contact_id: String(initial?.contact_id ?? ""),
      stage: stage0,
      value: initial ? String(initial.value) : "",
      probability: String(initial?.probability ?? defaultProbability(stage0)),
      close_date: initial?.close_date ?? "",
    },
  });

  // A stage change refills the fields the user hasn't typed in (the same rule as the server).
  const stageField = register("stage", {
    onChange: (e) => {
      const stage = e.target.value as Stage;
      if (!getFieldState("probability").isDirty) setValue("probability", String(defaultProbability(stage)));
      if (initial && !getFieldState("close_date").isDirty) {
        const changed = stage !== initial.stage;
        setValue("close_date", changed && CLOSED_STAGES.includes(stage) ? todayISO() : (initial.close_date ?? ""));
      } else if (!initial && !getFieldState("close_date").isDirty && CLOSED_STAGES.includes(stage) && !getValues("close_date")) {
        setValue("close_date", todayISO());
      }
    },
  });

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit(dealBody(v, { probability: !!dirtyFields.probability, close_date: !!dirtyFields.close_date }, !initial));
    } catch (err) {
      showServerErrors(err, setError, Object.keys(dealSchema.shape));
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <Field label="Deal name" error={errors.name?.message}>
        {(a) => <Input {...a} {...register("name")} autoComplete="off" autoFocus />}
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Organization" error={errors.organization_id?.message}>
          {(a) => (
            <Select {...a} {...register("organization_id")}>
              <option value="">No organization</option>
              {organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Main contact" error={errors.contact_id?.message}>
          {(a) => (
            <Select {...a} {...register("contact_id")}>
              <option value="">No main contact</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.organization_name ? `${c.name} (${c.organization_name})` : c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Value (USD)" error={errors.value?.message}>
          {(a) => <Input {...a} {...register("value")} type="number" inputMode="decimal" min={0} step="any" placeholder="$0" />}
        </Field>
        <Field label="Close date" error={errors.close_date?.message}>
          {(a) => <Input {...a} {...register("close_date")} type="date" />}
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Stage" error={errors.stage?.message}>
          {(a) => (
            <Select {...a} {...stageField}>
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Probability (%)" error={errors.probability?.message} hint="Set by the stage unless you change it">
          {(a) => <Input {...a} {...register("probability")} type="number" inputMode="numeric" min={0} max={100} step={1} />}
        </Field>
      </div>
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Add deal"} busy={isSubmitting} />
    </form>
  );
}
