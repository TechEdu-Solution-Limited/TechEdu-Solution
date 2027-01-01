"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  CONSENT_MAX_AGE_MS,
  CONSENT_STORAGE_KEY,
  createConsentRecord,
  isCurrentConsent,
  parseConsent,
  type ConsentRecord,
  type CookiePreferences,
} from "@/lib/privacy/cookieConsent";
import { deleteCookie } from "@/lib/cookies";

interface CookieConsentContextType {
  ready: boolean;
  consent: ConsentRecord | null;
  settingsOpen: boolean;
  savePreferences: (preferences: CookiePreferences) => void;
  openSettings: () => void;
  closeSettings: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextType | undefined>(undefined);

function readStoredConsent() {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    const record = parseConsent(raw);
    if (raw !== null && !record) window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    return record;
  } catch {
    return null;
  }
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [decision, setDecision] = useState<ConsentRecord | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    setDecision(readStoredConsent());
    // Legacy accepted/rejected records were not reliably applied. Re-prompt,
    // and remove only the obsolete consent entries, never auth/cart storage.
    try { window.localStorage.removeItem("cookieConsent"); } catch {}
    try { deleteCookie("cookieConsent"); } catch {}
    try { deleteCookie("sidebar_state"); } catch {}
    setReady(true);

    const onStorage = (event: StorageEvent) => {
      if (event.key === CONSENT_STORAGE_KEY || event.key === null) {
        setDecision(readStoredConsent());
      }
    };
    const checkExpiry = () => {
      const stored = readStoredConsent();
      setDecision((current) => isCurrentConsent(current) ? current : stored);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", checkExpiry);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", checkExpiry);
    };
  }, []);

  useEffect(() => {
    if (!decision) return;
    // Short bounded timers avoid overflow on long consent lifetimes.
    let timeout: number | undefined;
    const check = () => {
      if (!isCurrentConsent(decision)) {
        // Re-read before removing an expired record; another tab may have saved a newer choice.
        setDecision(readStoredConsent());
        return;
      }
      const remaining = decision.decidedAt + CONSENT_MAX_AGE_MS - Date.now();
      timeout = window.setTimeout(check, Math.max(0, Math.min(remaining, 60_000)));
    };
    check();
    return () => window.clearTimeout(timeout);
  }, [decision]);

  const savePreferences = useCallback((preferences: CookiePreferences) => {
    const record = createConsentRecord(preferences);
    // A choice still applies in memory if storage is denied; it cannot
    // silently grant consent on a later visit.
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Best effort: avoid a stale saved grant if writing a rejection fails.
      try { window.localStorage.removeItem(CONSENT_STORAGE_KEY); } catch {}
    }
    setDecision(record);
    setSettingsOpen(false);
  }, []);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const consent = ready && isCurrentConsent(decision) ? decision : null;

  return (
    <CookieConsentContext.Provider value={{
      ready,
      consent,
      settingsOpen,
      savePreferences,
      openSettings,
      closeSettings,
    }}>
      {children}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);
  if (context === undefined) {
    throw new Error("useCookieConsent must be used within a CookieConsentProvider");
  }
  return context;
}
