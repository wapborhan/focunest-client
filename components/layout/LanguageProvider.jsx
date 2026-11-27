"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getMessages } from "@/lib/i18n";

export const LANG_KEY = "mlm-lang";
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "INPUT", "TEXTAREA", "CODE", "PRE"]);
const originalTextMap = new WeakMap();

export const toBnDigits = (str) => String(str).replace(/\d/g, (d) => BN_DIGITS[d]);

function shouldSkip(el) {
  let cur = el;
  while (cur && cur.nodeType === Node.ELEMENT_NODE) {
    if (SKIP_TAGS.has(cur.tagName) || cur.isContentEditable || cur.hasAttribute("data-no-bn-digits")) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function convertTextNode(node) {
  const val = node.nodeValue;
  if (!val || !/\d/.test(val)) return;
  if (shouldSkip(node.parentElement)) return;
  originalTextMap.set(node, val);
  node.nodeValue = toBnDigits(val);
}

function convertTree(root) {
  if (!root || (root.nodeType === Node.ELEMENT_NODE && shouldSkip(root))) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    convertTextNode(n);
  }
}

function restoreTree(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!originalTextMap.has(n)) continue;
    const orig = originalTextMap.get(n);
    if (n.nodeValue === toBnDigits(orig)) {
      n.nodeValue = orig;
    }
    originalTextMap.delete(n);
  }
}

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
    if (lang !== "bn") {
      restoreTree(document.body);
      return;
    }
    convertTree(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          convertTextNode(m.target);
        } else if (m.type === "childList") {
          for (const added of m.addedNodes) {
            if (added.nodeType === Node.TEXT_NODE) convertTextNode(added);
            else if (added.nodeType === Node.ELEMENT_NODE) convertTree(added);
          }
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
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
