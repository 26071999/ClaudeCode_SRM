import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { z } from "zod";
import { Field, Input, Select } from "../../components/ui/Field";
import { FormFooter } from "../../components/ui/FormFooter";
import { blankToNull, idOrNull, showServerErrors } from "../../lib/forms";
import { STATUSES } from "../deals/stages";
import type { Contact, ContactInput } from "./hooks";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Keep the name under 200 characters"),
  status: z.enum(["lead", "qualified", "customer"], { error: "Choose a status" }),
  organization_id: z.string(),
  job_title: z.string().trim().max(300, "Keep the job title under 300 characters"),
  email: z
    .string()
    .trim()
    .max(300, "Keep the email under 300 characters")
    .refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Enter an email like name@example.com"),
  phone: z.string().trim().max(300, "Keep the phone under 300 characters"),
});
type Values = z.infer<typeof contactSchema>;

/** An edit starts from the contact; a new one is a lead, at the page's organization if there is one. */
function contactDefaults(initial: Contact | undefined, defaultOrganizationId?: number): Values {
  return {
    name: initial?.name ?? "",
    status: initial?.status ?? "lead",
    organization_id: String(initial?.organization_id ?? defaultOrganizationId ?? ""),
    job_title: initial?.job_title ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
  };
}

function toContactInput(v: Values): ContactInput {
  return {
    name: v.name.trim(),
    status: v.status,
    organization_id: idOrNull(v.organization_id),
    job_title: blankToNull(v.job_title),
    email: blankToNull(v.email),
    phone: blankToNull(v.phone),
  };
}

export function ContactForm({
  initial,
  organizations,
  defaultOrganizationId,
  onSubmit,
  onCancel,
}: {
  initial?: Contact;
  organizations: { id: number; name: string }[];
  defaultOrganizationId?: number;
  onSubmit: (body: ContactInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(contactSchema),
    defaultValues: contactDefaults(initial, defaultOrganizationId),
  });

  const submit = handleSubmit(async (v) => {
    try {
      await onSubmit(toContactInput(v));
    } catch (err) {
      showServerErrors(err, setError, Object.keys(contactSchema.shape));
    }
  });

  return (
    <form noValidate onSubmit={submit} className="flex flex-1 flex-col gap-1">
      <Field label="Name" error={errors.name?.message}>
        {(a) => <Input {...a} {...register("name")} autoComplete="off" data-autofocus />}
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <OptionSelect
          label="Status"
          options={STATUSES.map((s) => ({ value: s.key, label: s.label }))}
          error={errors.status?.message}
          registration={register("status")}
        />
        <OptionSelect
          label="Organization"
          options={[
            { value: "", label: "No organization" },
            ...organizations.map((o) => ({ value: String(o.id), label: o.name })),
          ]}
          error={errors.organization_id?.message}
          registration={register("organization_id")}
        />
      </div>
      <Field label="Job title" error={errors.job_title?.message}>
        {(a) => <Input {...a} {...register("job_title")} autoComplete="off" />}
      </Field>
      <div className="grid grid-cols-2 gap-3.5">
        <Field label="Email" error={errors.email?.message}>
          {(a) => <Input {...a} {...register("email")} type="email" autoComplete="off" />}
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          {(a) => <Input {...a} {...register("phone")} type="tel" autoComplete="off" />}
        </Field>
      </div>
      <FormFooter onCancel={onCancel} submitLabel={initial ? "Save changes" : "Add contact"} busy={isSubmitting} />
    </form>
  );
}

function OptionSelect({
  label,
  options,
  error,
  registration,
}: {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
  registration: UseFormRegisterReturn;
}) {
  return (
    <Field label={label} error={error}>
      {(a) => (
        <Select {...a} {...registration}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
