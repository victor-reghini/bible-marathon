"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "@/domain/entities/user";
import { getLocalizedBookName } from "./book-names";
import { DICTIONARIES, type UiDictionary } from "./dictionaries";

const STORAGE_KEY = "bm_locale";
const VALID_LOCALES: Locale[] = ["pt", "en", "es", "it", "fr"];

const INTL_LOCALE_MAP: Record<Locale, string> = {
  pt: "pt-BR",
  en: "en-US",
  es: "es-ES",
  it: "it-IT",
  fr: "fr-FR",
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: UiDictionary;
  getBookName: (bookId: string, fallback?: string) => string;
  formatDate: (isoDate: string | null | undefined) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && VALID_LOCALES.includes(saved)) {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = INTL_LOCALE_MAP[locale];
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (!VALID_LOCALES.includes(next)) return;
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const t = DICTIONARIES[locale] ?? DICTIONARIES.pt;

  const getBookName = useCallback(
    (bookId: string, fallback?: string) =>
      getLocalizedBookName(bookId, locale, fallback),
    [locale],
  );

  const formatDate = useCallback(
    (isoDate: string | null | undefined) => {
      if (!isoDate) return t.common.noDate;
      const parts = isoDate.split("-");
      if (parts.length !== 3) return isoDate;
      const dt = new Date(
        Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])),
      );
      if (Number.isNaN(dt.getTime())) return isoDate;
      return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
        timeZone: "UTC",
      }).format(dt);
    },
    [locale, t.common.noDate],
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, getBookName, formatDate }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used inside I18nProvider.");
  }
  return ctx;
}
