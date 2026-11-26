"use client";
import { useState } from "react";
import { Check, Languages } from "lucide-react";
import Popover from "../ui/Popover";
import { useLanguage } from "./LanguageProvider";

const LANGUAGES = [
  ["bn", "বাংলা", "বাং"],
  ["en", "English", "EN"],
];

/** Icon button in the top bar. Opens a small menu: English or বাংলা. */
export default function LanguageSwitcher() {
  const { lang, setLang, mounted } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      placement="bottom-end"
      className="w-44 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-xl"
      trigger={(p) => (
        <button
          type="button"
          {...p}
          aria-label="Language"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="icon-btn relative !p-2.5"
        >
          <Languages size={18} aria-hidden />
          <span className="absolute -bottom-0.5 -right-0.5 rounded-full border border-line bg-surface px-1 text-[9px] font-bold leading-3.5 text-primary shadow-sm">
            {mounted && lang === "bn" ? "বাং" : "EN"}
          </span>
        </button>
      )}
    >
      <div role="menu" aria-label="Language">
        {LANGUAGES.map(([k, label, code]) => {
          const on = mounted && lang === k;
          return (
            <button
              key={k}
              type="button"
              role="menuitemradio"
              aria-checked={on}
              onClick={() => {
                setLang(k);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-brand-soft"
            >
              <span className="w-6 text-xs font-semibold text-primary">
                {code}
              </span>
              <span className="flex-1">{label}</span>
              {on && <Check size={14} aria-hidden className="text-primary" />}
            </button>
          );
        })}
      </div>
    </Popover>
  );
}
