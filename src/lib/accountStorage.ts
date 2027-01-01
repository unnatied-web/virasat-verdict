import { DirectMessage, SellerProfile, UserAccount } from "@/lib/types";

const USERS_KEY = "virasat_verdict_users_v1";
const SESSION_KEY = "virasat_verdict_session_v1";
const MESSAGES_KEY = "virasat_verdict_messages_v1";

const SEED_MESSAGES: DirectMessage[] = [
  {
    id: "msg-seed-1",
    listingId: "vv-001",
    listingTitle: "The Rajwada Polki & Emerald Jadau Haar",
    buyerId: "collector-demo-1",
    senderId: "collector-demo-1",
    senderName: "Kavita Singhania",
    senderRole: "buyer",
    senderCity: "Mumbai",
    senderEmail: "kavita.s@example.com",
    text: "Namaste! Could we arrange an IGI stone check in Johari Bazaar before locking escrow?",
    createdAt: "2026-12-23T11:30:00Z",
  },
  {
    id: "msg-seed-2",
    listingId: "vv-002",
    listingTitle: "Bastar Lost-Wax Dokra Royal Procession Lamp",
    buyerId: "collector-demo-2",
    senderId: "collector-demo-2",
    senderName: "Siddharth Menon",
    senderRole: "buyer",
    senderCity: "Raipur",
    senderEmail: "siddharth.m@example.com",
    text: "I am based in Raipur too. Would Saturday afternoon work for an in-person inspection?",
    createdAt: "2026-12-23T15:15:00Z",
  },
];

function loadUsers(): UserAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: UserAccount[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): UserAccount | null {
  if (typeof window === "undefined") return null;
  const activeId = window.localStorage.getItem(SESSION_KEY);
  if (!activeId) return null;
  return loadUsers().find((u) => u.id === activeId) ?? null;
}

export function registerOrSignInUser(input: {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}): UserAccount {
  const users = loadUsers();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  if (existing) {
    const updatedUser: UserAccount = {
      ...existing,
      fullName: input.fullName.trim() || existing.fullName,
      phone: input.phone.trim() || existing.phone,
      address: input.address.trim() || existing.address,
      city: input.city || existing.city,
    };
    const nextUsers = users.map((u) =>
      u.id === existing.id ? updatedUser : u
    );
    saveUsers(nextUsers);
    window.localStorage.setItem(SESSION_KEY, updatedUser.id);
    return updatedUser;
  }

  const newUser: UserAccount = {
    id: `usr-${Date.now().toString(36)}`,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    address: input.address.trim(),
    city: input.city,
    createdAt: new Date().toISOString(),
    savedListingIds: [],
  };

  saveUsers([newUser, ...users]);
  window.localStorage.setItem(SESSION_KEY, newUser.id);
  return newUser;
}

function updateUserAccount(updated: UserAccount): UserAccount {
  const users = loadUsers();
  const nextUsers = users.map((u) => (u.id === updated.id ? updated : u));
  saveUsers(nextUsers);
  return updated;
}

export function saveUserSellerProfile(
  user: UserAccount,
  sellerProfile: SellerProfile
): UserAccount {
  return updateUserAccount({
    ...user,
    sellerProfile,
  });
}

export function toggleSavedListingForUser(
  user: UserAccount,
  listingId: string
): UserAccount {
  const exists = user.savedListingIds.includes(listingId);
  const savedListingIds = exists
    ? user.savedListingIds.filter((id) => id !== listingId)
    : [listingId, ...user.savedListingIds];

  return updateUserAccount({
    ...user,
    savedListingIds,
  });
}

export function logoutCurrentUser(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function deleteUserAccount(userId: string): void {
  if (typeof window === "undefined") return;
  const users = loadUsers().filter((u) => u.id !== userId);
  saveUsers(users);
  if (window.localStorage.getItem(SESSION_KEY) === userId) {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export function loadMessages(): DirectMessage[] {
  if (typeof window === "undefined") return SEED_MESSAGES;
  try {
    const raw = window.localStorage.getItem(MESSAGES_KEY);
    if (!raw) return SEED_MESSAGES;
    const parsed = JSON.parse(raw) as DirectMessage[];
    return Array.isArray(parsed)
      ? parsed.map((m) => ({ ...m, buyerId: m.buyerId || m.senderId }))
      : SEED_MESSAGES;
  } catch {
    return SEED_MESSAGES;
  }
}

export function appendDirectMessage(
  current: DirectMessage[],
  message: Omit<DirectMessage, "id" | "createdAt">
): DirectMessage[] {
  const entry: DirectMessage = {
    ...message,
    id: `msg-${Date.now().toString(36)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [...current, entry];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MESSAGES_KEY, JSON.stringify(updated));
  }
  return updated;
}

function maskKycNumber(idNumber: string): string {
  const cleaned = idNumber.replace(/\s+/g, "").toUpperCase();
  if (cleaned.length <= 4) return "••••";
  return `${"•".repeat(Math.max(4, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

const INBOX_READ_PREFIX = "virasat_verdict_inbox_read_v1_";

export function loadInboxReadMap(userId: string): Record<string, string> {
  if (typeof window === "undefined" || !userId) return {};
  try {
    const raw = window.localStorage.getItem(`${INBOX_READ_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveInboxReadMap(
  userId: string,
  map: Record<string, string>
): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.setItem(
      `${INBOX_READ_PREFIX}${userId}`,
      JSON.stringify(map)
    );
  } catch {
    // Ignore storage quota errors
  }
}
