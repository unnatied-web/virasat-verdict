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
  if (isOwner && viewRole !== "seller") {
    return { allowed: false, reason: "owner_public_pov" };
  }
  if (isOwner && (!targetBuyerId || targetBuyerId === currentUserId)) {
    return { allowed: false, reason: "no_thread_selected" };
  }
  return { allowed: true };
}

export function canRequestCuratorReview(
  listing: ArtifactListing,
  currentUserId?: string
): boolean {
  if (listing.isSample || !listing.museumOptIn) return false;
  if (currentUserId && listing.sellerId === currentUserId) return false;
  return true;
}
