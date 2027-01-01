import { ArtifactListing, DirectMessage, UserRole } from "@/lib/types";

export interface MessageThread {
  buyerId: string;
  buyerName: string;
  buyerCity: string;
  buyerEmail?: string;
  buyerPhone?: string;
  messages: DirectMessage[];
  lastMessageAt: string;
  lastMessagePreview: string;
}

export function groupMessagesByBuyerThread(
  messages: DirectMessage[],
  sellerId?: string
): MessageThread[] {
  const grouped = new Map<string, DirectMessage[]>();

  for (const msg of messages) {
    const threadBuyerId = msg.buyerId || msg.senderId;
    if (!threadBuyerId) continue;
    if (sellerId && threadBuyerId === sellerId) continue;
    const bucket = grouped.get(threadBuyerId);
    if (bucket) {
      bucket.push(msg);
    } else {
      grouped.set(threadBuyerId, [msg]);
    }
  }

  const threads: MessageThread[] = [];
  for (const [buyerId, list] of grouped.entries()) {
    const sorted = [...list].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
    );
    const buyerSample =
      sorted.find((m) => m.senderRole === "buyer") ?? sorted[0];
    const latest = sorted[sorted.length - 1];
    threads.push({
      buyerId,
      buyerName: buyerSample.senderName,
      buyerCity: buyerSample.senderCity,
      buyerEmail: buyerSample.senderEmail,
      buyerPhone: buyerSample.senderPhone,
      messages: sorted,
      lastMessageAt: latest.createdAt,
      lastMessagePreview: latest.text,
    });
  }

  return threads.sort(
    (a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt)
  );
}

export function filterBuyerThreadMessages(
  messages: DirectMessage[],
  listingId: string,
  buyerId?: string
): DirectMessage[] {
  if (!buyerId) return [];
  return messages
    .filter(
      (m) => m.listingId === listingId && (m.buyerId || m.senderId) === buyerId
    )
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function canUserSendMessage(params: {
  listing: ArtifactListing;
  currentUserId?: string;
  viewRole: UserRole;
  targetBuyerId?: string;
}): { allowed: boolean; reason?: string } {
  const { listing, currentUserId, viewRole, targetBuyerId } = params;
  if (listing.isSample) {
    return { allowed: false, reason: "sample" };
  }
  if (!currentUserId) {
    return { allowed: true };
  }
  const isOwner = listing.sellerId === currentUserId;
  if (isOwner && viewRole !== "seller" && viewRole !== "inbox") {
    return { allowed: false, reason: "owner_public_pov" };
  }
  if (isOwner && (!targetBuyerId || targetBuyerId === currentUserId)) {
    return { allowed: false, reason: "no_thread_selected" };
  }
  return { allowed: true };
}

export interface InboxConversation {
  key: string;
  listingId: string;
  listingTitle: string;
  listing?: ArtifactListing;
  buyerId: string;
  perspective: "buying" | "selling";
  counterpartName: string;
  counterpartCity: string;
  counterpartRole: "buyer" | "seller";
  messages: DirectMessage[];
  lastMessageAt: string;
  lastMessagePreview: string;
  lastSenderId: string;
}

export function buildUserInboxThreads(
  messages: DirectMessage[],
  listings: ArtifactListing[],
  currentUserId?: string
): InboxConversation[] {
  if (!currentUserId) return [];
  const listingMap = new Map(listings.map((item) => [item.id, item]));
  const grouped = new Map<string, DirectMessage[]>();

  for (const msg of messages) {
    const threadBuyerId = msg.buyerId || msg.senderId;
    if (!threadBuyerId) continue;
    const listing = listingMap.get(msg.listingId);
    const isSeller = listing?.sellerId === currentUserId;
    if (isSeller && threadBuyerId === currentUserId) continue;
    if (!isSeller && threadBuyerId !== currentUserId) continue;

    const key = `${msg.listingId}::${threadBuyerId}`;
    const bucket = grouped.get(key);
    if (bucket) {
      bucket.push(msg);
    } else {
      grouped.set(key, [msg]);
    }
  }

  const threads: InboxConversation[] = [];
  for (const [key, list] of grouped.entries()) {
    const sorted = [...list].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
    );
    const latest = sorted[sorted.length - 1];
    const listing = listingMap.get(latest.listingId);
    const threadBuyerId = latest.buyerId || latest.senderId;
    const isSeller = listing?.sellerId === currentUserId;

    const buyerMsg = sorted.find((m) => m.senderRole === "buyer");
    const sellerMsg = sorted.find((m) => m.senderRole === "seller");

    threads.push({
      key,
      listingId: latest.listingId,
      listingTitle: listing?.title || latest.listingTitle,
      listing,
      buyerId: threadBuyerId,
      perspective: isSeller ? "selling" : "buying",
      counterpartName: isSeller
        ? buyerMsg?.senderName || sorted[0].senderName
        : sellerMsg?.senderName ||
          listing?.sellerShopName ||
          listing?.sellerName ||
          "Consignor",
      counterpartCity: isSeller
        ? buyerMsg?.senderCity || sorted[0].senderCity
        : sellerMsg?.senderCity || listing?.city || "",
      counterpartRole: isSeller ? "buyer" : "seller",
      messages: sorted,
      lastMessageAt: latest.createdAt,
      lastMessagePreview: latest.text,
      lastSenderId: latest.senderId,
    });
  }

  return threads.sort(
    (a, b) => Date.parse(b.lastMessageAt) - Date.parse(a.lastMessageAt)
  );
}

export function canRequestCuratorReview(
  listing: ArtifactListing,
  currentUserId?: string
): boolean {
  if (listing.isSample || !listing.museumOptIn) return false;
  if (currentUserId && listing.sellerId === currentUserId) return false;
  return true;
}

export function countThreadUnread(
  thread: InboxConversation,
  currentUserId: string,
  lastReadIso?: string
): number {
  const lastReadMs = lastReadIso ? Date.parse(lastReadIso) : 0;
  let count = 0;
  for (const msg of thread.messages) {
    if (msg.senderId === currentUserId) continue;
    const msgMs = Date.parse(msg.createdAt);
    if (!lastReadIso || Number.isNaN(lastReadMs) || msgMs > lastReadMs) {
      count += 1;
    }
  }
  return count;
}

export function countInboxUnread(
  threads: InboxConversation[],
  currentUserId: string | undefined,
  readMap: Record<string, string>
): number {
  if (!currentUserId) return 0;
  return threads.reduce(
    (sum, thread) =>
      sum + countThreadUnread(thread, currentUserId, readMap[thread.key]),
    0
  );
}

export function canCancelCuratorReview(
  listing: ArtifactListing,
  currentUserId?: string
): boolean {
  if (listing.isSample || !listing.curatorRequested || !currentUserId) {
    return false;
  }
  if (listing.sellerId === currentUserId) return true;
  if (listing.curatorRequestedBy === currentUserId) return true;
  return !listing.curatorRequestedBy;
}
