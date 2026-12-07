import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our custom shadow and radius names, so "shadow-panel" and "shadow-lift" replace each other.
const merge = extendTailwindMerge({
  extend: {
    theme: { shadow: ["panel", "card", "lift", "drawer", "toast"], radius: ["panel", "band"] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
