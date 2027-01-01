"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabaseAccessToken } from "@/lib/supabaseData";
import { ArtifactListing, BuyerAudit, UserAccount } from "@/lib/types";
import { AUDIT_LOADING_STEPS, SAMPLE_AUDIT_BLOCK_TEXT } from "./listingModalHelpers";

interface UseBuyerAuditParams {
  listing: ArtifactListing;
  currentUser: UserAccount | null;
  isSample: boolean;
  isVerifiedAdult: boolean;
  onAuditCompleted: (listingId: string) => void;
  setSampleBlockedNotice: (msg: string | null) => void;
  setShowAdultGate: (show: boolean) => void;
}

export function useBuyerAudit({
  listing,
  currentUser,
  isSample,
  isVerifiedAdult,
  onAuditCompleted,
  setSampleBlockedNotice,
  setShowAdultGate,
}: UseBuyerAuditParams) {
  const [audit, setAudit] = useState<BuyerAudit | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [auditStepIdx, setAuditStepIdx] = useState(0);
  const [auditError, setAuditError] = useState<string | null>(null);
  const auditSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setAudit(null);
    setAuditError(null);
  }, [listing.id]);

  useEffect(() => {
    if (!auditing) {
      setAuditStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setAuditStepIdx((prev) => (prev + 1) % AUDIT_LOADING_STEPS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [auditing]);

  const runBuyerAudit = async () => {
    if (isSample) {
      setSampleBlockedNotice(SAMPLE_AUDIT_BLOCK_TEXT);
      return;
    }
    if (!currentUser) {
      setAuditError(
        "Please sign in with a verified 18+ account to run the Strict Buyer AI ('Should I Buy This?')."
      );
      auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!isVerifiedAdult) {
      setShowAdultGate(true);
      auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    setAuditing(true);
    setAuditError(null);
    auditSectionRef.current?.scrollIntoView({ behavior: "smooth" });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        throw new Error("Please sign in again to run the Buyer AI audit.");
      }

      const response = await fetch("/api/buyer-agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({ listingId: listing.id }),
      });

      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 403 && String(payload.error).includes("18+")) {
          setShowAdultGate(true);
        }
        throw new Error(payload.error || "Independent buyer audit failed.");
      }

      setAudit(payload as BuyerAudit);
      onAuditCompleted(listing.id);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAuditError(
          "Strict Buyer AI timed out after 45s. Please try again in a moment."
        );
      } else {
        setAuditError(
          err instanceof Error ? err.message : "Could not complete buyer audit."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAuditing(false);
    }
  };

  return {
    audit,
    auditing,
    auditStepIdx,
    auditError,
    auditSectionRef,
    runBuyerAudit,
  };
}
