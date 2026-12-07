import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Field, Input, Textarea } from "../../components/ui/Field";
import { FormFooter } from "../../components/ui/FormFooter";
import { blankToNull, showServerErrors } from "../../lib/forms";
import type { Organization, OrganizationInput } from "./hooks";

export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Keep the name under 200 characters"),
  website: z.string().trim().max(300, "Keep the website under 300 characters"),
  industry: z.string().trim().max(300, "Keep the industry under 300 characters"),
  notes: z.string().max(4000, "Keep the notes under 4,000 characters"),
});
type Values = z.infer<typeof organizationSchema>;

export function OrganizationForm({
  initial,
  industries = [],
  onSubmit,
  onCancel,
}: {
  initial?: Organization;
  industries?: string[];
  onSubmit: (body: OrganizationInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: initial?.name ?? "",
      website: initial?.website ?? "",
      industry: initial?.industry ?? "",
      notes: initial?.notes ?? "",
    },
  });

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit({
        name: v.name.trim(),
        website: blankToNull(v.website),
        industry: blankToNull(v.industry),
        notes: blankToNull(v.notes),
      });
    } catch (err) {
      showServerErrors(err, setError, Object.keys(organizationSchema.shape));
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <Field label="Name" error={errors.name?.message}>
        {(a) => <Input {...a} {...register("name")} autoComplete="off" data-autofocus />}
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Industry" error={errors.industry?.message}>
          {(a) => (
            <>
              <Input {...a} {...register("industry")} list="industry-options" autoComplete="off" />
              <datalist id="industry-options">
                {industries.map((i) => (
                  <option key={i} value={i} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Website" error={errors.website?.message}>
          {(a) => <Input {...a} {...register("website")} placeholder="example.com" autoComplete="off" />}
        </Field>
      </div>
      <Field label="Notes" error={errors.notes?.message}>
        {(a) => <Textarea {...a} {...register("notes")} rows={5} />}
      </Field>
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Add organization"} busy={isSubmitting} />
    </form>
  );
}
