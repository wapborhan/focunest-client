"use client";
import { useId, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
/**
 * Wraps a page's filters. On a desktop the filters are always shown.
 * On a phone only a "Filters" button is shown until it is tapped. `actions` (Add, Export…) stay visible either way.
 * CSS does the switching, so there is no flash and nothing to measure.
 */
export default function FilterBar({ children, actions, count = 0, hint, label = "Filters", className = "" }) {
  const [open, setOpen] = useState(false); const id = useId();
  return (
    <div className={className}>
      <div className="flex items-center gap-2">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={`btn btn-ghost md:hidden ${actions ? "" : "w-full justify-between"}`}>
          <span className="flex items-center gap-2"><SlidersHorizontal size={16} aria-hidden className="text-primary" />{label}
            {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs text-white">{count}</span>}
            {hint && <span className="font-normal text-muted">· {hint}</span>}</span>
          <ChevronDown size={16} aria-hidden className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
        {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
      </div>
      <div id={id} className={`${open ? "mt-3 block animate-fade-up" : "hidden"} md:block ${actions ? "md:mt-3" : "md:mt-0"}`}>{children}</div>
    </div>
  );
}
