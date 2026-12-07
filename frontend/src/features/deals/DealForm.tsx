import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldErrors, useForm, type UseFormRegister, type UseFormRegisterReturn } from "react-hook-form";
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
    .refine(
      (v) => !Number.isFinite(Number(v)) || hasWholeCents(Number(v)),
      "Use whole cents (at most 2 decimal places)",
    ),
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
export function dealBody(
  v: DealValues,
  touched: { probability?: boolean; close_date?: boolean },
  isNew: boolean,
): DealCreate {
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

/** The form's starting values: the deal being edited, or a blank deal in `stage`. */
function dealDefaults(initial: Deal | undefined, defaultStage: Stage): DealValues {
  const stage = initial?.stage ?? defaultStage;
  return {
    name: initial?.name ?? "",
    organization_id: String(initial?.organization_id ?? ""),
    contact_id: String(initial?.contact_id ?? ""),
    stage,
    value: initial ? String(initial.value) : "",
    probability: String(initial?.probability ?? defaultProbability(stage)),
    close_date: initial?.close_date ?? "",
  };
}

/**
 * The close date a stage change puts in, or undefined to leave it alone. An edited deal gets today when it moves
 * to a closed stage and its saved date otherwise; a new deal gets today only when it closes with no date yet.
 */
function refilledCloseDate(stage: Stage, initial: Deal | undefined, current: string): string | undefined {
  const closing = CLOSED_STAGES.includes(stage);
  if (initial) return closing && stage !== initial.stage ? todayISO() : (initial.close_date ?? "");
  return closing && !current ? todayISO() : undefined;
}

type StageRefill = Partial<Pick<DealValues, "probability" | "close_date">>;

/** What a stage change refills: only the fields the user hasn't typed in (the same rule as the server). */
function stageRefill(
  stage: Stage,
  initial: Deal | undefined,
  typed: { probability: boolean; close_date: boolean },
  currentCloseDate: string,
): StageRefill {
  const refill: StageRefill = {};
  if (!typed.probability) refill.probability = String(defaultProbability(stage));
  const closeDate = typed.close_date ? undefined : refilledCloseDate(stage, initial, currentCloseDate);
  if (closeDate !== undefined) refill.close_date = closeDate;
  return refill;
}

type FieldGroupProps = { register: UseFormRegister<DealValues>; errors: FieldErrors<DealValues> };

function contactLabel(c: { name: string; organization_name?: string | null }) {
  return c.organization_name ? `${c.name} (${c.organization_name})` : c.name;
}

function LinkFields({
  register,
  errors,
  organizations,
  contacts,
}: FieldGroupProps & Pick<DealFormProps, "organizations" | "contacts">) {
  return (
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
                {contactLabel(c)}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}

function ValueAndDateFields({ register, errors }: FieldGroupProps) {
  return (
    <div className="grid grid-cols-2 gap-3.5">
      <Field label="Value (USD)" error={errors.value?.message}>
        {(a) => (
          <Input {...a} {...register("value")} type="number" inputMode="decimal" min={0} step="any" placeholder="$0" />
        )}
      </Field>
      <Field label="Close date" error={errors.close_date?.message}>
        {(a) => <Input {...a} {...register("close_date")} type="date" />}
      </Field>
    </div>
  );
}

function StageFields({ register, errors, stageField }: FieldGroupProps & { stageField: UseFormRegisterReturn }) {
  return (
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
        {(a) => (
          <Input {...a} {...register("probability")} type="number" inputMode="numeric" min={0} max={100} step={1} />
        )}
      </Field>
    </div>
  );
}

type DealFormProps = {
  initial?: Deal;
  defaultStage?: Stage;
  organizations: { id: number; name: string }[];
  contacts: { id: number; name: string; organization_name?: string | null }[];
  onSubmit: (body: DealCreate) => Promise<unknown>;
  onCancel: () => void;
};

export function DealForm({
  initial,
  defaultStage = "new",
  organizations,
  contacts,
  onSubmit,
  onCancel,
}: DealFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getFieldState,
    getValues,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<DealValues>({ resolver: zodResolver(dealSchema), defaultValues: dealDefaults(initial, defaultStage) });

  const stageField = register("stage", {
    onChange: (e) => {
      const typed = {
        probability: getFieldState("probability").isDirty,
        close_date: getFieldState("close_date").isDirty,
      };
      const refill = stageRefill(e.target.value as Stage, initial, typed, getValues("close_date"));
      for (const [field, value] of Object.entries(refill)) setValue(field as keyof StageRefill, value);
    },
  });

  const submit = handleSubmit(async (v) => {
    const touched = { probability: !!dirtyFields.probability, close_date: !!dirtyFields.close_date };
    try {
      await onSubmit(dealBody(v, touched, !initial));
    } catch (err) {
      showServerErrors(err, setError, Object.keys(dealSchema.shape));
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <Field label="Deal name" error={errors.name?.message}>
        {(a) => <Input {...a} {...register("name")} autoComplete="off" data-autofocus />}
      </Field>
      <LinkFields register={register} errors={errors} organizations={organizations} contacts={contacts} />
      <ValueAndDateFields register={register} errors={errors} />
      <StageFields register={register} errors={errors} stageField={stageField} />
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Add deal"} busy={isSubmitting} />
    </form>
  );
}
