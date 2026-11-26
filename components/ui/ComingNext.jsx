"use client";
import { Sparkles } from "lucide-react";
import { useLanguage } from "../layout/LanguageProvider";

export default function ComingNext({ phase, note }) {
  const { lang, t } = useLanguage();
  return (
    <div className="card animate-fade-up max-w-xl p-8 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-primary">
        <Sparkles aria-hidden />
      </span>
      <p className="mt-4 font-semibold">{t.comingNext.title(phase)}</p>
      <p className="mt-1 text-muted">{lang === "bn" ? "এই মডিউলটি পরবর্তীতে যুক্ত করা হবে।" : note}</p>
    </div>
  );
}
