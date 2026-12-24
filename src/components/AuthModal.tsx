"use client";

import { useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { registerOrSignInUser } from "@/lib/accountStorage";
import { UserAccount } from "@/lib/types";

interface AuthModalProps {
  defaultCity: string;
  reason?: string;
  onClose: () => void;
  onSuccess: (user: UserAccount) => void;
}

export function AuthModal({
  defaultCity,
  reason,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(defaultCity);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full legal name.");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setError("Please enter a valid email address.");
      return;
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (address.trim().length < 6) {
      setError("Please enter your residential or studio address.");
      return;
    }

    const user = registerOrSignInUser({
      fullName,
      email,
      phone,
      address,
      city,
    });
    onSuccess(user);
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

        <div className="text-center">
          <p className="text-[10px] tracking-[0.28em] uppercase text-[#9C7A42]">
            PRIVATE VAULT ACCESS
          </p>
          <h2 className="mt-1 font-script text-4xl leading-none text-[#6B141E]">
            Collector Sign In
          </h2>
          <p className="mt-3 font-serif text-base italic text-[#7A7269]">
            {reason ||
              "Sign in or create your VirasatVerdict account to enquire, save heirlooms, lock escrow, or consign artifacts."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
              FULL LEGAL NAME *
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                EMAIL ADDRESS *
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
                PHONE NUMBER *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                STREET / STUDIO ADDRESS *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Flat, Road, Area"
                className="mt-1 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-xs text-[#14110F] focus:border-[#6B141E] focus:outline-none"
              />
            </div>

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
          </div>

          {error && (
            <div className="border border-[#6B141E]/35 bg-[#FDF2F3] p-3 text-xs text-[#6B141E]">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.24em] uppercase text-white transition-colors hover:bg-[#520F17]"
          >
            CONTINUE TO VAULT
          </button>

          <p className="flex items-center justify-center gap-1.5 pt-1 text-[10px] tracking-[0.12em] text-[#7A7269]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#9C7A42]" strokeWidth={1.5} />
            <span>
              Returning email signs you straight back in. You can delete your
              account anytime.
            </span>
          </p>
        </form>
      </div>
    </div>
  );
}
