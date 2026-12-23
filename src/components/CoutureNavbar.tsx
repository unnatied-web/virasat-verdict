"use client";

import { useState } from "react";
import { MapPin, Search, X } from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { UserRole } from "@/lib/types";

interface CoutureNavbarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeCity: string;
  onCityChange: (city: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  totalVaultCount: number;
}

const ROLE_TABS: Array<{ id: UserRole; label: string }> = [
  { id: "buyer", label: "MARKETPLACE" },
  { id: "seller", label: "SELLER ATELIER" },
  { id: "museum", label: "MUSEUM ARCHIVE" },
];

export function CoutureNavbar({
  role,
  onRoleChange,
  activeCity,
  onCityChange,
  searchQuery,
  onSearchChange,
  totalVaultCount,
}: CoutureNavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E2D9] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <div className="grid grid-cols-3 items-center py-5">
          <nav
            aria-label="Workspace Switcher"
            className="hidden items-center gap-6 md:flex"
          >
            {ROLE_TABS.map((tab) => {
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onRoleChange(tab.id)}
                  className={`cursor-pointer pb-1 text-[11px] tracking-[0.22em] transition-colors ${
                    active
                      ? "border-b border-[#6B141E] font-medium text-[#14110F]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="col-span-3 flex flex-col items-center md:col-span-1">
            <button
              type="button"
              onClick={() => onRoleChange("buyer")}
              className="group flex cursor-pointer flex-col items-center"
            >
              <svg
                width="26"
                height="18"
                viewBox="0 0 26 18"
                fill="none"
                aria-hidden="true"
                className="mb-1 text-[#6B141E]"
              >
                <path
                  d="M13 1V15M5 5H21M5 5L2.5 10.5H7.5L5 5ZM21 5L18.5 10.5H23.5L21 5ZM9.5 15.5H16.5"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-lg font-medium tracking-[0.34em] text-[#14110F] sm:text-xl">
                VIRASAT VERDICT
              </span>
              <span className="mt-0.5 text-[9px] tracking-[0.28em] uppercase text-[#9C7A42]">
                CALCUTTA · JAIPUR · RAIPUR
              </span>
            </button>
          </div>

          <div className="hidden items-center justify-end gap-5 md:flex">
            <label className="flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[11px] tracking-[0.18em] text-[#14110F] hover:border-[#9C7A42]">
              <MapPin className="h-3.5 w-3.5 text-[#6B141E]" strokeWidth={1.5} />
              <select
                aria-label="Select your Indian city"
                value={activeCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="cursor-pointer bg-transparent uppercase focus:outline-none"
              >
                {CITY_NAMES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle prefix search"
              className="flex cursor-pointer items-center gap-1.5 text-[11px] tracking-[0.18em] text-[#14110F] hover:text-[#6B141E]"
            >
              {searchOpen ? (
                <X className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Search className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span className="hidden xl:inline">SEARCH</span>
            </button>

            <span className="border-l border-[#E8E2D9] pl-4 text-[10px] tracking-[0.2em] text-[#7A7269]">
              {totalVaultCount} LOTS
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#F0EAE0] py-2.5 md:hidden">
          <div className="flex gap-4 overflow-x-auto no-scrollbar">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onRoleChange(tab.id)}
                className={`whitespace-nowrap text-[10px] tracking-[0.2em] ${
                  role === tab.id
                    ? "font-medium text-[#6B141E] underline underline-offset-4"
                    : "text-[#7A7269]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Select city"
            value={activeCity}
            onChange={(e) => onCityChange(e.target.value)}
            className="ml-3 bg-transparent text-[10px] tracking-[0.18em] uppercase text-[#14110F] focus:outline-none"
          >
            {CITY_NAMES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {searchOpen && (
          <div className="border-t border-[#F0EAE0] py-4">
            <div className="mx-auto flex max-w-2xl items-center gap-3 border-b border-[#14110F] pb-2">
              <Search className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (role !== "buyer") onRoleChange("buyer");
                }}
                placeholder="Prefix search by craft, era, city, or metal (e.g. polki, dokra, hmt, jaipur)..."
                className="w-full bg-transparent text-sm tracking-wide text-[#14110F] placeholder:text-[#7A7269]/70 focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="cursor-pointer text-[10px] tracking-[0.2em] uppercase text-[#6B141E]"
                >
                  CLEAR
                </button>
              )}
            </div>
            <p className="mt-2 text-center text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
              POWERED BY IN-MEMORY PREFIX TRIE · O(L) LOOKUP
            </p>
          </div>
        )}
      </div>
    </header>
  );
}
