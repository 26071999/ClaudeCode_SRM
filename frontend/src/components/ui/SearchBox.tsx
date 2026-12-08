import { Search, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { cn } from "../../lib/cn";

export function SearchBox({
  value,
  onChange,
  placeholder = "Search",
  label,
  className,
  onKeyDown,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}) {
  return (
    <label
      className={cn(
        "flex h-[38px] w-[260px] items-center gap-2 rounded-[10px] bg-panel px-3 text-ink-muted shadow-panel transition focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-sea-green)_45%,var(--color-white))]",
        className,
      )}
    >
      <Search size={16} aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="w-full min-w-0 border-0 bg-transparent text-ink outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="text-ink-muted hover:text-ink"
        >
          <X size={14} />
        </button>
      )}
    </label>
  );
}
