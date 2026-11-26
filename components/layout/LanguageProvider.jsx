"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getMessages } from "@/lib/i18n";

export const LANG_KEY = "mlm-lang";
const Ctx = createContext({ lang: "en", t: getMessages("en"), setLang: () => {}, toggleLang: () => {}, mounted: false });
export const useLanguage = () => useContext(Ctx);

export default function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "bn" || saved === "en") setLangState(saved);
    } catch {}
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.lang = lang;
  }, [lang, mounted]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === LANG_KEY && (e.newValue === "bn" || e.newValue === "en")) {
        setLangState(e.newValue);
      }
    };
    addEventListener("storage", onStorage);
    return () => removeEventListener("storage", onStorage);
  }, []);

  const setLang = useCallback((next) => {
    const v = next === "bn" ? "bn" : "en";
    setLangState(v);
    try {
      localStorage.setItem(LANG_KEY, v);
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "bn" : "en");
  }, [lang, setLang]);

  const value = useMemo(
    () => ({ lang, t: getMessages(lang), setLang, toggleLang, mounted }),
    [lang, setLang, toggleLang, mounted]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
