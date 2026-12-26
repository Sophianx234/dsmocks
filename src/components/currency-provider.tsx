"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export const CURRENCIES = ["GHS", "USD", "GBP", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

interface CurrencyConfig {
  code: Currency;
  symbol: string;
  label: string;
  /** Indicative multiplier relative to 1 GHS */
  rateFromGhs: number;
}

export const CURRENCY_CONFIG: Record<Currency, CurrencyConfig> = {
  GHS: { code: "GHS", symbol: "GH₵", label: "Ghana Cedis (GHS)", rateFromGhs: 1 },
  USD: { code: "USD", symbol: "$", label: "US Dollar (USD)", rateFromGhs: 0.065 },
  GBP: { code: "GBP", symbol: "£", label: "British Pound (GBP)", rateFromGhs: 0.051 },
  EUR: { code: "EUR", symbol: "€", label: "Euro (EUR)", rateFromGhs: 0.06 },
};

const STORAGE_KEY = "dsmocks_currency_v1";
const CURRENCY_EVENT = "dsmocks-currency-change";

function isValidCurrency(value: string | null): value is Currency {
  return (
    value === "GHS" || value === "USD" || value === "GBP" || value === "EUR"
  );
}

function readStoredCurrency(): Currency {
  if (typeof window === "undefined") return "GHS";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isValidCurrency(raw) ? raw : "GHS";
  } catch {
    return "GHS";
  }
}

function getServerSnapshot(): Currency {
  return "GHS";
}

function subscribeCurrency(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleChange = () => onStoreChange();
  window.addEventListener(CURRENCY_EVENT, handleChange);
  window.addEventListener("storage", handleChange);
  return () => {
    window.removeEventListener(CURRENCY_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

export function formatMoneyInCurrency(
  amountInGhs: number,
  currency: Currency,
): string {
  const safeAmount = Number.isFinite(amountInGhs) ? amountInGhs : 0;
  const cfg = CURRENCY_CONFIG[currency];
  const converted = safeAmount * cfg.rateFromGhs;
  const sign = converted < 0 ? "-" : "";
  const formatted = Math.abs(converted).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${cfg.symbol}${formatted}`;
}

export function formatPriceStringInCurrency(
  priceStr: string | undefined,
  currency: Currency,
): string {
  if (!priceStr) return "";
  // Convert any numeric token inside strings like "$97.99", "GH₵97.99", "£45.00 - £60.00"
  const replaced = priceStr.replace(
    /(?:GH₵|GHS|USD|GBP|EUR|[$£€₵])?\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)/gi,
    (_match, numPart: string) => {
      const parsed = Number.parseFloat(numPart.replace(/,/g, ""));
      if (!Number.isFinite(parsed)) return _match;
      return formatMoneyInCurrency(parsed, currency);
    },
  );
  return replaced;
}

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (next: Currency) => void;
  symbol: string;
  formatAmount: (amountInGhs: number) => string;
  formatPrice: (priceStr: string | undefined) => string;
  convertAmount: (amountInGhs: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "GHS",
  setCurrency: () => {},
  symbol: CURRENCY_CONFIG.GHS.symbol,
  formatAmount: (amount) => formatMoneyInCurrency(amount, "GHS"),
  formatPrice: (str) => formatPriceStringInCurrency(str, "GHS"),
  convertAmount: (amount) => amount,
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const currency = useSyncExternalStore(
    subscribeCurrency,
    readStoredCurrency,
    getServerSnapshot,
  );

  const setCurrency = useCallback((next: Currency) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new Event(CURRENCY_EVENT));
  }, []);

  const value = useMemo<CurrencyContextValue>(() => {
    const cfg = CURRENCY_CONFIG[currency];
    return {
      currency,
      setCurrency,
      symbol: cfg.symbol,
      formatAmount: (amountInGhs: number) =>
        formatMoneyInCurrency(amountInGhs, currency),
      formatPrice: (priceStr: string | undefined) =>
        formatPriceStringInCurrency(priceStr, currency),
      convertAmount: (amountInGhs: number) => amountInGhs * cfg.rateFromGhs,
    };
  }, [currency, setCurrency]);

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  return useContext(CurrencyContext);
}
