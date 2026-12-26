"use client";

import { useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import {
  calculateAgeFromDob,
  completeAdultVerificationSupabase,
} from "@/lib/supabaseData";
import { UserAccount } from "@/lib/types";

interface AdultVerificationGateProps {
  currentUser: UserAccount;
  onClose: () => void;
  onVerified: (user: UserAccount) => void;
}

export function AdultVerificationGate({
  currentUser,
  onClose,
  onVerified,
}: AdultVerificationGateProps) {
  const [gateDob, setGateDob] = useState("");
  const [gateChecked18, setGateChecked18] = useState(false);
  const [gateCheckedConduct, setGateCheckedConduct] = useState(false);
  const [gateSaving, setGateSaving] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    const age = calculateAgeFromDob(gateDob);
    if (age === null || age < 18) {
      setGateError(
        "18+ Adults Only: Users under 18 are not permitted to run AI buyer audits or contact sellers."
      );
      return;
    }
    if (!gateChecked18 || !gateCheckedConduct) {
      setGateError("Please confirm both 18+ checklist items.");
      return;
    }

    setGateSaving(true);
    try {
      const updated = await completeAdultVerificationSupabase(gateDob);
      onVerified(updated);
      onClose();
    } catch (err) {
      setGateError(
        err instanceof Error ? err.message : "Could not save 18+ verification."
      );
    } finally {
      setGateSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-4 rounded-xl border border-[#9C7A42]/50 bg-[#FBF7EE] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#7A5B28]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>One-Time 18+ Verification</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-[#64748B] hover:bg-black/5"
          aria-label="Close 18+ verification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-[#475569]">
        Account <strong>{currentUser.email}</strong> needs a DOB check before
        unlocking Buyer AI and direct enquiries.
      </p>

      <input
        type="date"
        value={gateDob}
        onChange={(e) => setGateDob(e.target.value)}
        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A]"
        required
      />

      <label className="flex items-start gap-2 text-xs text-[#334155]">
        <input
          type="checkbox"
          checked={gateChecked18}
          onChange={(e) => setGateChecked18(e.target.checked)}
          className="mt-0.5"
        />
        <span>I confirm I am 18 years or older.</span>
      </label>

      <label className="flex items-start gap-2 text-xs text-[#334155]">
        <input
          type="checkbox"
          checked={gateCheckedConduct}
          onChange={(e) => setGateCheckedConduct(e.target.checked)}
          className="mt-0.5"
        />
        <span>I agree to lawful, good-faith heritage transactions.</span>
      </label>

      {gateError && (
        <p className="text-xs font-medium text-[#991B1B]">{gateError}</p>
      )}

      <button
        type="submit"
        disabled={gateSaving}
        className="w-full cursor-pointer bg-[#6B141E] px-6 py-2.5 text-[10px] tracking-[0.22em] uppercase text-white hover:bg-[#520F17] disabled:opacity-60 sm:w-auto"
      >
        {gateSaving ? "SAVING..." : "CONFIRM 18+ & UNLOCK"}
      </button>
    </form>
  );
}
