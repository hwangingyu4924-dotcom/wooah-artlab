"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { BookingDraftInput, PricingPolicy } from "../types";

type PreviewContextValue = {
  themeId: string;
  setThemeId: (id: string) => void;
  pricingPolicy: PricingPolicy;
  setPricingPolicy: (policy: PricingPolicy) => void;
  bookingDraft: BookingDraftInput | null;
  setBookingDraft: (draft: BookingDraftInput | null) => void;
};

const PreviewContext = createContext<PreviewContextValue | null>(null);

export function PreviewProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState("editorial-wooah");
  const [pricingPolicy, setPricingPolicy] = useState<PricingPolicy>("PAID");
  const [bookingDraft, setBookingDraft] = useState<BookingDraftInput | null>(
    null,
  );

  const value = useMemo(
    () => ({
      themeId,
      setThemeId,
      pricingPolicy,
      setPricingPolicy,
      bookingDraft,
      setBookingDraft,
    }),
    [themeId, pricingPolicy, bookingDraft],
  );

  return (
    <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>
  );
}

export function usePreviewContext() {
  const ctx = useContext(PreviewContext);
  if (!ctx) {
    throw new Error("usePreviewContext must be used inside PreviewProvider");
  }
  return ctx;
}
