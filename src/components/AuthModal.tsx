"use client";

import { useState } from "react";
import { MailCheck, RefreshCw, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { registerOrSignInUser } from "@/lib/accountStorage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  calculateAgeFromDob,
  resendConfirmationEmailSupabase,
  signInWithSupabase,
  signUpWithSupabase,
} from "@/lib/supabaseData";
import { UserAccount } from "@/lib/types";

interface AuthModalProps {
  defaultCity: string;
  reason?: string;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
  onOpenTerms?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthModal({
  defaultCity,
  reason,
  onClose,
  onSuccess,
  onOpenTerms,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState(defaultCity);

  // 18+ Adult Verification Checklist
  const [confirmed18Plus, setConfirmed18Plus] = useState(false);
  const [confirmedGenuineConduct, setConfirmedGenuineConduct] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(
    null
  );
  const [showResendButton, setShowResendButton] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const handleResend = async (targetEmail: string) => {
    setResending(true);
    setResendNotice(null);
    setError(null);
    try {
      await resendConfirmationEmailSupabase(targetEmail);
      setResendNotice(
        `A fresh confirmation link has been sent to ${targetEmail}. Check your inbox and spam folder.`
      );
    } catch (err) {
      setResendNotice(
        err instanceof Error
          ? err.message
          : "Could not resend confirmation email right now."
      );
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendNotice(null);
    setShowResendButton(false);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }

      const age = calculateAgeFromDob(dateOfBirth);
      if (age === null) {
        setError("Please enter a valid Date of Birth.");
        return;
      }
      if (age < 18) {
        setError(
          "18+ Adults Only: Users under 18 are strictly not permitted to register, list artwork, or contact sellers on VirasatVerdict."
        );
        return;
      }

      if (phone.trim()) {
        const digitsOnly = phone.replace(/\D/g, "");
        if (digitsOnly.length < 10) {
          setError(
            "If sharing a work/contact phone number, enter a valid 10-digit number (or leave blank)."
          );
          return;
        }
      }

      if (!confirmed18Plus || !confirmedGenuineConduct || !acceptedTerms) {
        setError(
          "Please tick all three checkboxes in the 18+ Adult & Off-Platform Checklist to continue."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSupabaseConfigured) {
        if (mode === "signin") {
          const user = await signInWithSupabase(trimmedEmail, password);
          onSuccess(user);
        } else {
          const result = await signUpWithSupabase({
            fullName,
            email: trimmedEmail,
            password,
            city,
            dateOfBirth,
            phone,
          });
          if (result.status === "confirmation_required") {
            setPendingConfirmEmail(result.email);
            return;
          }
          onSuccess(result.user);
        }
      } else {
        const user = registerOrSignInUser({
          fullName: fullName.trim() || trimmedEmail.split("@")[0],
          email: trimmedEmail,
          phone: phone.trim(),
          address: "",
          city,
        });
        onSuccess({ ...user, dateOfBirth, adultVerified: true });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Authentication failed. Try again.";
      setError(msg);
      if (msg.toLowerCase().includes("not confirmed")) {
        setShowResendButton(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#14110F]/75 p-3 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative my-2 max-h-[94dvh] w-full max-w-lg overflow-y-auto border border-[#9C7A42]/45 bg-white p-5 shadow-2xl sm:my-4 sm:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-4 top-4 cursor-pointer p-1 text-[#7A7269] hover:text-[#6B141E] sm:right-6 sm:top-6"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>

        {pendingConfirmEmail ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#9C7A42]/50 bg-[#FAF7F2]">
              <MailCheck className="h-6 w-6 text-[#6B141E]" strokeWidth={1.5} />
            </div>
            <p className="mt-5 text-[10px] tracking-[0.28em] uppercase text-[#9C7A42]">
              INBOX VERIFICATION REQUIRED
            </p>
            <h2 className="mt-1 font-script text-4xl leading-none text-[#6B141E]">
              Check Your Email
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-[#5A534B]">
              We sent a one-time verification link to{" "}
              <strong className="font-medium text-[#14110F]">
                {pendingConfirmEmail}
              </strong>
              . Open that link from your inbox (or Spam → &ldquo;Report not
              spam&rdquo;) to activate your 18+ account automatically.
            </p>

            {resendNotice && (
              <div className="mt-4 border border-[#9C7A42]/40 bg-[#FAF7F2] p-3 text-xs text-[#14110F]">
                {resendNotice}
              </div>
            )}

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => void handleResend(pendingConfirmEmail)}
                disabled={resending}
                className="flex w-full cursor-pointer items-center justify-center gap-2 border border-[#14110F] py-3 text-[10px] tracking-[0.22em] uppercase text-[#14110F] transition-colors hover:bg-[#14110F] hover:text-white disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>
                  {resending ? "SENDING LINK..." : "RESEND CONFIRMATION LINK"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingConfirmEmail(null);
                  setResendNotice(null);
                  setMode("signin");
                }}
                className="w-full cursor-pointer bg-[#6B141E] py-3 text-[10px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
              >
                I CONFIRMED — GO TO SIGN IN
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="pr-6 text-center sm:pr-0">
              <p className="text-[10px] tracking-[0.26em] uppercase text-[#9C7A42]">
                18+ ADULT COLLECTOR &amp; ARTISAN ACCESS
              </p>
              <h2 className="mt-1 font-script text-4xl leading-none text-[#6B141E]">
                {mode === "signup" ? "Join the Vault" : "Welcome Back"}
              </h2>
              <p className="mt-2.5 font-serif text-sm italic text-[#7A7269] sm:text-base">
                {reason ||
                  "Verified 18+ adult accounts only. City-level matching, strict AI audits, and direct off-platform connection."}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 border border-[#D8CFC2]">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setShowResendButton(false);
                }}
                className={`cursor-pointer py-2.5 text-[10px] tracking-[0.2em] uppercase transition-colors ${
                  mode === "signup"
                    ? "bg-[#14110F] text-white"
                    : "bg-white text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                CREATE 18+ ACCOUNT
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setShowResendButton(false);
                }}
                className={`cursor-pointer py-2.5 text-[10px] tracking-[0.2em] uppercase transition-colors ${
                  mode === "signin"
                    ? "bg-[#14110F] text-white"
                    : "bg-white text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                SIGN IN
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === "signup" && (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                      FULL NAME *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Mukherjee"
                      className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-[0.18em] uppercase text-[#6B141E]">
                      DATE OF BIRTH (18+ REQUIRED) *
                    </label>
                    <input
                      type="date"
                      required
                      value={dateOfBirth}
                      max={new Date(
                        new Date().setFullYear(new Date().getFullYear() - 18)
                      )
                        .toISOString()
                        .slice(0, 10)}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="mt-1 w-full border border-[#9C7A42]/60 bg-[#FAF7F2] px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:bg-white focus:outline-none sm:text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                    REAL EMAIL ADDRESS *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                    PASSWORD *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              {mode === "signup" && (
                <>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                        CITY (CITY-LEVEL ONLY) *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      >
                        {CITY_NAMES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] tracking-[0.18em] uppercase text-[#7A7269]">
                        WORK PHONE (OPTIONAL)
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Hidden from guests"
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5 border border-[#9C7A42]/45 bg-[#FAF7F2] p-3.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase text-[#6B141E]">
                      <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>MANDATORY 18+ ADULT CHECKLIST</span>
                    </p>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug text-[#3A3530]">
                      <input
                        type="checkbox"
                        checked={confirmed18Plus}
                        onChange={(e) => setConfirmed18Plus(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#6B141E]"
                      />
                      <span>
                        I confirm I am <strong>18 years or older</strong> and
                        legally able to conduct my own collector discussions.
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug text-[#3A3530]">
                      <input
                        type="checkbox"
                        checked={confirmedGenuineConduct}
                        onChange={(e) =>
                          setConfirmedGenuineConduct(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#6B141E]"
                      />
                      <span>
                        I agree to make genuine enquiries only—no prank
                        messages, fake claims, or spam toward sellers.
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-snug text-[#3A3530]">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#6B141E]"
                      />
                      <span>
                        I accept that VirasatVerdict is strictly a{" "}
                        <strong>discovery &amp; connectivity platform</strong>{" "}
                        with zero payments, escrow, or legal liability.{" "}
                        {onOpenTerms && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              onOpenTerms();
                            }}
                            className="cursor-pointer font-medium text-[#6B141E] underline"
                          >
                            Read Terms
                          </button>
                        )}
                      </span>
                    </label>
                  </div>
                </>
              )}

              {error && (
                <div className="space-y-2 border border-[#6B141E]/35 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
                  <p>{error}</p>
                  {showResendButton && (
                    <button
                      type="button"
                      onClick={() => void handleResend(email)}
                      disabled={resending}
                      className="cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] font-medium tracking-[0.18em] uppercase text-[#6B141E] hover:text-[#14110F]"
                    >
                      {resending
                        ? "Sending..."
                        : "Resend confirmation email link"}
                    </button>
                  )}
                </div>
              )}

              {resendNotice && (
                <div className="border border-[#9C7A42]/40 bg-[#FAF7F2] p-3 text-xs text-[#14110F]">
                  {resendNotice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:opacity-60"
              >
                {submitting
                  ? "AUTHENTICATING..."
                  : mode === "signup"
                    ? "VERIFY 18+ & CREATE ACCOUNT"
                    : "SIGN IN TO VAULT"}
              </button>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[10px] tracking-[0.08em] text-[#7A7269]">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-[#9C7A42]"
                  strokeWidth={1.5}
                />
                <span>
                  TLS/AES-256 encrypted via Supabase. City-level only. Delete
                  anytime.
                </span>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
