"use client";

import { useState } from "react";
import { MailCheck, RefreshCw, ShieldCheck, X } from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { registerOrSignInUser } from "@/lib/accountStorage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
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
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(defaultCity);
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
        setError("Please enter your name.");
        return;
      }
      if (phone.trim()) {
        const digitsOnly = phone.replace(/\D/g, "");
        if (digitsOnly.length < 10) {
          setError(
            "If sharing a phone number, please enter a valid 10-digit number (or leave blank)."
          );
          return;
        }
      }
      if (!acceptedTerms) {
        setError(
          "Please accept the Terms & Conditions confirming VirasatVerdict is a connectivity platform only."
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
            phone,
            address,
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
          address: address.trim(),
          city,
        });
        onSuccess(user);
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
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14110F]/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg border border-[#9C7A42]/45 bg-white p-8 shadow-2xl sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-6 top-6 cursor-pointer text-[#7A7269] hover:text-[#6B141E]"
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
              . Open that link from your inbox to activate your account and
              enter VirasatVerdict automatically.
            </p>
            <p className="mt-2 text-[11px] text-[#7A7269]">
              Fake or unmonitored addresses stay locked out until confirmed.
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
            <div className="text-center">
              <p className="text-[10px] tracking-[0.28em] uppercase text-[#9C7A42]">
                COLLECTOR &amp; ARTISAN ACCESS
              </p>
              <h2 className="mt-1 font-script text-4xl leading-none text-[#6B141E]">
                {mode === "signup" ? "Join the Vault" : "Welcome Back"}
              </h2>
              <p className="mt-3 font-serif text-base italic text-[#7A7269]">
                {reason ||
                  "Register with a real email inbox to list artwork, save pieces, and connect directly with collectors."}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 border border-[#D8CFC2]">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setShowResendButton(false);
                }}
                className={`cursor-pointer py-2.5 text-[10px] tracking-[0.22em] uppercase transition-colors ${
                  mode === "signup"
                    ? "bg-[#14110F] text-white"
                    : "bg-white text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                CREATE ACCOUNT
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setShowResendButton(false);
                }}
                className={`cursor-pointer py-2.5 text-[10px] tracking-[0.22em] uppercase transition-colors ${
                  mode === "signin"
                    ? "bg-[#14110F] text-white"
                    : "bg-white text-[#7A7269] hover:text-[#14110F]"
                }`}
              >
                SIGN IN
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    FULL NAME *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Mukherjee"
                    className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    REAL EMAIL ADDRESS *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    PASSWORD *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                  />
                </div>
              </div>

              {mode === "signup" && (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        CITY *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                      >
                        {CITY_NAMES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                        PHONE NUMBER (OPTIONAL)
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Share only if you prefer"
                        className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                      STUDIO / AREA (OPTIONAL)
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Optional neighbourhood or gallery address"
                      className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
                    />
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 border border-[#E6DDD0] bg-[#FAF7F2] p-3 text-[11px] leading-relaxed text-[#5A534B]">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#6B141E]"
                    />
                    <span>
                      I understand VirasatVerdict only connects buyers and
                      sellers; all payments, meetups, and legal transfers happen
                      outside the platform.{" "}
                      {onOpenTerms && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenTerms();
                          }}
                          className="cursor-pointer font-medium text-[#6B141E] underline"
                        >
                          Read Terms &amp; Conditions
                        </button>
                      )}
                    </span>
                  </label>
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
                className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#520F17] disabled:opacity-60"
              >
                {submitting
                  ? "AUTHENTICATING..."
                  : mode === "signup"
                    ? "CREATE ACCOUNT & VERIFY EMAIL"
                    : "SIGN IN TO VAULT"}
              </button>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-[10px] tracking-[0.12em] text-[#7A7269]">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[#9C7A42]"
                  strokeWidth={1.5}
                />
                <span>
                  Phone and address are optional. Delete your account anytime.
                </span>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
