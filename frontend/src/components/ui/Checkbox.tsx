import { Checkbox as RadixCheckbox } from "radix-ui";
import { Check } from "lucide-react";

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <RadixCheckbox.Root
      checked={checked}
      onCheckedChange={(c) => onChange(c === true)}
      aria-label={label}
      className="grid size-[18px] flex-none place-items-center rounded-[5px] bg-page shadow-[inset_0_0_0_2px_var(--color-sea-mist)] transition hover:shadow-[inset_0_0_0_2px_var(--color-sea-green)] data-[state=checked]:bg-sea-green data-[state=checked]:shadow-none"
    >
      <RadixCheckbox.Indicator>
        <Check size={13} strokeWidth={3} className="text-midnight" />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
}
