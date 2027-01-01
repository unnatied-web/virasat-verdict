"use client";

import { useState } from "react";
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";
import { CITY_NAMES } from "@/data/indianCities";
import { UserAccount, UserRole } from "@/lib/types";

interface CoutureNavbarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  activeCity: string;
  onCityChange: (city: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: () => void;
  totalVaultCount: number;
  inboxThreadCount?: number;
  inboxUnreadCount?: number;
  currentUser: UserAccount | null;
  onOpenAuth: () => void;
  onOpenConcierge: () => void;
  onOpenSavedVault?: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}

const ROLE_TABS: Array<{ id: UserRole; label: string; mobileLabel: string }> = [
  { id: "buyer", label: "MARKETPLACE", mobileLabel: "VAULT" },
  { id: "seller", label: "SELLER ATELIER", mobileLabel: "SELL" },
  { id: "museum", label: "MUSEUM ARCHIVE", mobileLabel: "MUSEUM" },
  { id: "inbox", label: "INBOX", mobileLabel: "INBOX" },
];

const QUICK_SEARCH_CHIPS = [
  "stone",
  "necklace",
  "jhumka",
  "saree",
  "coin",
  "watch",
  "bronze",
  "jaipur",
];

export function CoutureNavbar({
  role,
  onRoleChange,
  activeCity,
  onCityChange,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  totalVaultCount,
  inboxThreadCount = 0,
  inboxUnreadCount = 0,
  currentUser,
  onOpenAuth,
  onOpenConcierge,
  onOpenSavedVault,
  onSignOut,
  onDeleteAccount,
}: CoutureNavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const initials = currentUser
    ? currentUser.fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : "";

  const firstName = currentUser?.fullName.split(" ")[0] ?? "";

  const handleToggleSearch = () => {
    setAccountMenuOpen(false);
    setSearchOpen((prev) => !prev);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "buyer") onRoleChange("buyer");
    onSearchSubmit?.();
  };

  const handleQuickChip = (chip: string) => {
    onSearchChange(chip);
    if (role !== "buyer") onRoleChange("buyer");
    onSearchSubmit?.();
  };

  const accountDropdown = currentUser && accountMenuOpen && (
    <div className="fixed inset-x-3 top-28 z-50 border border-[#9C7A42]/45 bg-white p-5 shadow-2xl md:absolute md:inset-x-auto md:right-0 md:top-11 md:w-80 md:p-6">
      <div className="flex items-start justify-between border-b border-[#EFE9DF] pb-4">
        <div className="min-w-0 pr-3">
          <p className="truncate font-serif text-xl text-[#14110F]">
            {currentUser.fullName}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#7A7269]">
            {currentUser.email}
          </p>
          <p className="text-[11px] text-[#7A7269]">
            {currentUser.phone || "Phone private"} · {currentUser.city}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAccountMenuOpen(false)}
          className="cursor-pointer p-1 text-[#7A7269] hover:text-[#14110F]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="mt-4 space-y-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            onOpenSavedVault?.();
          }}
          className="flex w-full cursor-pointer items-center justify-between border border-[#EFE9DF] bg-[#FAF7F2] px-3 py-2 text-[10px] tracking-[0.16em] uppercase transition-colors hover:border-[#6B141E] hover:bg-[#FDF7F7]"
        >
          <span>SAVED HEIRLOOMS</span>
          <span className="font-medium text-[#6B141E]">
            {currentUser.savedListingIds.length} VIEW
          </span>
        </button>
        <div className="flex items-center justify-between border border-[#EFE9DF] bg-[#FAF7F2] px-3 py-2 text-[10px] tracking-[0.16em] uppercase">
          <span>AGE &amp; ACCESS</span>
          <span className="flex items-center gap-1 text-[#2D5A3D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {currentUser.adultVerified ? "18+ VERIFIED" : "VERIFY 18+"}
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-2 border-t border-[#EFE9DF] pt-4">
        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            onRoleChange("inbox");
          }}
          className="w-full cursor-pointer bg-[#6B141E] py-2.5 text-[10px] tracking-[0.2em] uppercase text-white hover:bg-[#520F17]"
        >
          OPEN INBOX{inboxUnreadCount > 0 ? ` (${inboxUnreadCount} NEW)` : inboxThreadCount > 0 ? ` (${inboxThreadCount})` : ""}
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            onRoleChange("seller");
          }}
          className="w-full cursor-pointer border border-[#14110F] py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:bg-[#14110F] hover:text-white"
        >
          OPEN SELLER ATELIER
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            onSignOut();
          }}
          className="flex w-full cursor-pointer items-center justify-center gap-2 border border-[#D8CFC2] py-2.5 text-[10px] tracking-[0.2em] uppercase text-[#14110F] hover:border-[#6B141E] hover:text-[#6B141E]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>SIGN OUT</span>
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 pt-2 text-[10px] tracking-[0.18em] uppercase text-[#7A7269] hover:text-[#6B141E]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>DELETE ACCOUNT</span>
          </button>
        ) : (
          <div className="mt-2 border border-[#6B141E]/40 bg-[#FDF2F3] p-3 text-center">
            <p className="text-[10px] text-[#6B141E]">
              Removes your profile and uploaded lots permanently.
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 cursor-pointer border border-[#D8CFC2] bg-white py-1.5 text-[10px] tracking-[0.16em] uppercase text-[#14110F]"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setConfirmDelete(false);
                  onDeleteAccount();
                }}
                className="flex-1 cursor-pointer bg-[#6B141E] py-1.5 text-[10px] tracking-[0.16em] uppercase text-white"
              >
                CONFIRM
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E2D9] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <div className="grid grid-cols-3 items-center py-3 md:py-5">
          <nav
            aria-label="Workspace Switcher"
            className="hidden items-center gap-3.5 lg:gap-5 md:flex"
          >
            {ROLE_TABS.map((tab) => {
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onRoleChange(tab.id)}
                  className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap pb-1 text-[10px] tracking-[0.16em] transition-colors xl:text-[11px] xl:tracking-[0.2em] ${
                    active
                      ? "border-b border-[#6B141E] font-medium text-[#14110F]"
                      : "text-[#7A7269] hover:text-[#14110F]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === "inbox" &&
                    (inboxUnreadCount > 0 ? (
                      <span className="rounded-full bg-[#6B141E] px-1.5 py-0.5 text-[9px] leading-none text-white">
                        {inboxUnreadCount}
                      </span>
                    ) : inboxThreadCount > 0 ? (
                      <span className="rounded-full bg-[#EFE9DF] px-1.5 py-0.5 text-[9px] leading-none text-[#5A534B]">
                        {inboxThreadCount}
                      </span>
                    ) : null)}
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
              <img
  src="/logo.png"
  alt="Virasat Verdict"
  className="mb-1 h-8 w-8 rounded-full object-cover sm:h-9 sm:w-9"
/>

              <span className="whitespace-nowrap text-base font-medium tracking-[0.24em] text-[#14110F] sm:text-xl sm:tracking-[0.34em]">
                VIRASAT VERDICT
              </span>
              <span className="mt-0.5 text-[8px] tracking-[0.22em] uppercase text-[#9C7A42] sm:text-[9px] sm:tracking-[0.28em]">
                INDIA · ART · CRAFT · HERITAGE
              </span>
            </button>
          </div>

          <div className="hidden items-center justify-end gap-4 md:flex">
            <label className="flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[11px] tracking-[0.18em] text-[#14110F] hover:border-[#9C7A42]">
              <MapPin className="h-3.5 w-3.5 text-[#6B141E]" strokeWidth={1.5} />
              <select
                aria-label="Select your Indian city"
                value={activeCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="max-w-[110px] cursor-pointer truncate bg-transparent uppercase focus:outline-none"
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
              onClick={handleToggleSearch}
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

            <span className="hidden border-l border-[#E8E2D9] pl-3 text-[10px] tracking-[0.2em] text-[#7A7269] 2xl:inline">
              {totalVaultCount} LOTS
            </span>

            <button
              type="button"
              onClick={onOpenConcierge}
              aria-label="Open Virasat AI Concierge"
              className="flex cursor-pointer items-center gap-1.5 border border-[#9C7A42]/60 bg-[#FAF7F2] px-3 py-1.5 text-[10px] tracking-[0.2em] uppercase text-[#6B141E] transition-colors hover:border-[#6B141E] hover:bg-[#6B141E] hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden lg:inline">AI GUIDE</span>
            </button>

            <div className="relative border-l border-[#E8E2D9] pl-4">
              {currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setAccountMenuOpen((prev) => !prev);
                      setConfirmDelete(false);
                    }}
                    className="flex cursor-pointer items-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#14110F] hover:text-[#6B141E]"
                  >
                    <span className="flex h-7 w-7 items-center justify-center border border-[#9C7A42] bg-[#FAF7F2] text-[10px] font-medium tracking-wider text-[#6B141E]">
                      {initials}
                    </span>
                    <span className="hidden lg:inline">{firstName}</span>
                  </button>
                  {accountDropdown}
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#14110F] px-3.5 py-1.5 text-[10px] tracking-[0.22em] uppercase text-[#14110F] transition-colors hover:border-[#6B141E] hover:bg-[#6B141E] hover:text-white"
                >
                  <User className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>SIGN IN</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Bar — Fitted for 360px+ Phones */}
        <div className="flex flex-col gap-2 border-t border-[#F0EAE0] py-2 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar">
              {ROLE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onRoleChange(tab.id)}
                  className={`flex items-center gap-1 whitespace-nowrap py-0.5 text-[10px] tracking-[0.18em] ${
                    role === tab.id
                      ? "border-b border-[#6B141E] font-medium text-[#6B141E]"
                      : "text-[#7A7269]"
                  }`}
                >
                  <span>{tab.mobileLabel}</span>
                  {tab.id === "inbox" &&
                    (inboxUnreadCount > 0 ? (
                      <span className="rounded-full bg-[#6B141E] px-1.5 py-0.5 text-[8px] leading-none text-white">
                        {inboxUnreadCount}
                      </span>
                    ) : inboxThreadCount > 0 ? (
                      <span className="rounded-full bg-[#EFE9DF] px-1.5 py-0.5 text-[8px] leading-none text-[#5A534B]">
                        {inboxThreadCount}
                      </span>
                    ) : null)}
                </button>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <label className="flex items-center gap-1 text-[10px] tracking-[0.12em] text-[#14110F]">
                <MapPin
                  className="h-3 w-3 shrink-0 text-[#6B141E]"
                  strokeWidth={1.5}
                />
                <select
                  aria-label="Select your city"
                  value={activeCity}
                  onChange={(e) => onCityChange(e.target.value)}
                  className="max-w-[78px] truncate bg-transparent uppercase focus:outline-none"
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
                onClick={handleToggleSearch}
                aria-label="Toggle search bar"
                className="flex cursor-pointer items-center p-1 text-[#14110F] hover:text-[#6B141E]"
              >
                {searchOpen ? (
                  <X className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Search className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenConcierge}
                aria-label="Open AI Concierge"
                className="flex cursor-pointer items-center gap-1 border border-[#9C7A42]/60 bg-[#FAF7F2] px-2 py-1 text-[9px] tracking-[0.16em] uppercase text-[#6B141E]"
              >
                <Sparkles className="h-3 w-3" strokeWidth={1.5} />
                <span>AI</span>
              </button>

              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setAccountMenuOpen((prev) => !prev);
                    setConfirmDelete(false);
                  }}
                  aria-label="Open account menu"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#9C7A42] bg-[#FAF7F2] text-[9px] font-medium text-[#6B141E]"
                >
                  {initials}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="cursor-pointer border border-[#14110F] px-2 py-1 text-[9px] tracking-[0.16em] uppercase text-[#14110F]"
                >
                  LOGIN
                </button>
              )}
            </div>
          </div>

          <div className="md:hidden">{accountDropdown}</div>
        </div>

        {searchOpen && (
          <div className="relative z-50 border-t border-[#F0EAE0] bg-white py-3.5 sm:py-4">
            <form
              onSubmit={handleFormSubmit}
              className="mx-auto flex max-w-2xl items-center gap-2 border-b border-[#14110F] pb-2 sm:gap-3"
            >
              <Search
                className="h-4 w-4 shrink-0 text-[#9C7A42]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                name="vault-search"
                autoComplete="off"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (role !== "buyer") onRoleChange("buyer");
                }}
                placeholder="Search stone idols, necklaces, sarees, cities..."
                className="min-w-0 flex-1 bg-transparent text-base tracking-wide text-[#14110F] placeholder:text-[#7A7269]/70 focus:outline-none sm:text-sm"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="cursor-pointer text-[10px] tracking-[0.16em] uppercase text-[#7A7269] hover:text-[#6B141E]"
                >
                  CLEAR
                </button>
              )}
              <button
                type="submit"
                className="shrink-0 cursor-pointer bg-[#6B141E] px-3.5 py-1.5 text-[10px] tracking-[0.18em] uppercase text-white transition-colors hover:bg-[#520F17] sm:px-4"
              >
                FIND
              </button>
            </form>

            <div className="mx-auto mt-3 flex max-w-2xl flex-wrap items-center justify-center gap-1.5">
              <span className="mr-1 text-[9px] tracking-[0.16em] uppercase text-[#7A7269]">
                TRY:
              </span>
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleQuickChip(chip)}
                  className="cursor-pointer border border-[#E6DDD0] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#3A3530] transition-colors hover:border-[#6B141E] hover:text-[#6B141E]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
