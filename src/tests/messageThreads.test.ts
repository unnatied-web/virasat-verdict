import { describe, expect, it } from "vitest";
import { validateListingDealTransition } from "@/lib/dsa/dealGraph";
import {
  buildUserInboxThreads,
  canRequestCuratorReview,
  canUserSendMessage,
  countInboxUnread,
  countThreadUnread,
  filterBuyerThreadMessages,
  groupMessagesByBuyerThread,
} from "@/lib/messageThreads";
import { ArtifactListing, DirectMessage } from "@/lib/types";

const MOCK_LISTING: ArtifactListing = {
  id: "lot-1",
  title: "Carved Ganesha Idol",
  category: "Temple Bronzes",
  era: "Late 20th Century",
  material: "Grey Stone",
  askingPriceINR: 2250,
  estimatedValueINR: { min: 2000, max: 3500 },
  confidenceScore: 84,
  city: "Raipur",
  sellerName: "Unnati",
  sellerId: "seller-1",
  imageUrl: "/demo.jpg",
  summary: "Demo",
  provenanceNote: "Demo",
  hasCertificate: false,
  requiresPhysicalLabCheck: false,
  recommendedVerificationCenter: "Local Lab",
  possibleAntiquityOver100Years: false,
  museumOptIn: true,
  dealState: "LISTED",
  createdAt: "2026-12-24T10:00:00Z",
};

const MOCK_MESSAGES: DirectMessage[] = [
  {
    id: "m1",
    listingId: "lot-1",
    listingTitle: "Carved Ganesha Idol",
    buyerId: "buyer-a",
    senderId: "buyer-a",
    senderName: "Aarav",
    senderRole: "buyer",
    senderCity: "Mumbai",
    text: "Is this still available?",
    createdAt: "2026-12-24T10:00:00Z",
  },
  {
    id: "m2",
    listingId: "lot-1",
    listingTitle: "Carved Ganesha Idol",
    buyerId: "buyer-a",
    senderId: "seller-1",
    senderName: "Unnati",
    senderRole: "seller",
    senderCity: "Raipur",
    text: "Yes, happy to share more photos.",
    createdAt: "2026-12-24T10:05:00Z",
  },
  {
    id: "m3",
    listingId: "lot-1",
    listingTitle: "Carved Ganesha Idol",
    buyerId: "buyer-b",
    senderId: "buyer-b",
    senderName: "Meera",
    senderRole: "buyer",
    senderCity: "Delhi",
    text: "Can we inspect in person?",
    createdAt: "2026-12-24T11:00:00Z",
  },
  {
    id: "m4",
    listingId: "lot-1",
    listingTitle: "Carved Ganesha Idol",
    buyerId: "seller-1",
    senderId: "seller-1",
    senderName: "Unnati",
    senderRole: "seller",
    senderCity: "Raipur",
    text: "Legacy self message",
    createdAt: "2026-12-24T11:30:00Z",
  },
];

describe("Threaded Inbox & Self-Listing POV Guards", () => {
  it("groups messages by distinct buyerId and excludes legacy self-messages", () => {
    const threads = groupMessagesByBuyerThread(MOCK_MESSAGES, "seller-1");
    expect(threads).toHaveLength(2);
    expect(threads[0].buyerId).toBe("buyer-b");
    expect(threads[1].buyerId).toBe("buyer-a");
    expect(threads[1].messages.map((m) => m.id)).toEqual(["m1", "m2"]);
  });

  it("isolates a buyer to only their own thread including seller replies", () => {
    const buyerAThread = filterBuyerThreadMessages(MOCK_MESSAGES, "lot-1", "buyer-a");
    const buyerBThread = filterBuyerThreadMessages(MOCK_MESSAGES, "lot-1", "buyer-b");
    expect(buyerAThread.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(buyerBThread.map((m) => m.id)).toEqual(["m3"]);
  });

  it("blocks owner messaging in public POV and allows replying to a collector in seller POV", () => {
    expect(
      canUserSendMessage({
        listing: MOCK_LISTING,
        currentUserId: "seller-1",
        viewRole: "buyer",
        targetBuyerId: "buyer-a",
      })
    ).toEqual({ allowed: false, reason: "owner_public_pov" });

    expect(
      canUserSendMessage({
        listing: MOCK_LISTING,
        currentUserId: "seller-1",
        viewRole: "seller",
      })
    ).toEqual({ allowed: false, reason: "no_thread_selected" });

    expect(
      canUserSendMessage({
        listing: MOCK_LISTING,
        currentUserId: "seller-1",
        viewRole: "seller",
        targetBuyerId: "buyer-a",
      })
    ).toEqual({ allowed: true });

    expect(
      canUserSendMessage({
        listing: MOCK_LISTING,
        currentUserId: "buyer-a",
        viewRole: "buyer",
      })
    ).toEqual({ allowed: true });
  });

  it("blocks owners from requesting curator/exhibition review on their own listing", () => {
    expect(canRequestCuratorReview(MOCK_LISTING, "seller-1")).toBe(false);
    expect(canRequestCuratorReview(MOCK_LISTING, "buyer-a")).toBe(true);
  });

  it("builds unified WhatsApp-style inbox threads across Buying and Selling while excluding self-chats", () => {
    const otherListing: ArtifactListing = {
      ...MOCK_LISTING,
      id: "lot-2",
      title: "Banarasi Silk Saree",
      sellerId: "seller-2",
      sellerName: "Raghav Textiles",
      city: "Varanasi",
    };
    const combinedMessages: DirectMessage[] = [
      ...MOCK_MESSAGES,
      {
        id: "m5",
        listingId: "lot-2",
        listingTitle: "Banarasi Silk Saree",
        buyerId: "seller-1",
        senderId: "seller-1",
        senderName: "Unnati",
        senderRole: "buyer",
        senderCity: "Raipur",
        text: "Is the zari pure silver?",
        createdAt: "2026-12-24T12:00:00Z",
      },
    ];

    const threads = buildUserInboxThreads(
      combinedMessages,
      [MOCK_LISTING, otherListing],
      "seller-1"
    );
    expect(threads).toHaveLength(3);
    expect(threads[0].perspective).toBe("buying");
    expect(threads[0].counterpartName).toBe("Raghav Textiles");
    expect(threads[1].perspective).toBe("selling");
    expect(threads[1].buyerId).toBe("buyer-b");
    expect(threads[2].perspective).toBe("selling");
    expect(threads[2].buyerId).toBe("buyer-a");

    expect(
      canUserSendMessage({
        listing: MOCK_LISTING,
        currentUserId: "seller-1",
        viewRole: "inbox",
        targetBuyerId: "buyer-a",
      })
    ).toEqual({ allowed: true });
  });

  it("tracks unread counts per thread and clears them after mark-as-read", () => {
    const threads = buildUserInboxThreads(
      MOCK_MESSAGES,
      [MOCK_LISTING],
      "seller-1"
    );
    expect(countInboxUnread(threads, "seller-1", {})).toBe(2);

    const buyerBThread = threads.find((t) => t.buyerId === "buyer-b")!;
    expect(countThreadUnread(buyerBThread, "seller-1")).toBe(1);
    expect(
      countThreadUnread(buyerBThread, "seller-1", buyerBThread.lastMessageAt)
    ).toBe(0);
    expect(
      countInboxUnread(threads, "seller-1", {
        [buyerBThread.key]: buyerBThread.lastMessageAt,
      })
    ).toBe(1);
  });

  it("enforces DealGraph state guards for live and sample listings", () => {
    const labRequired = { ...MOCK_LISTING, requiresPhysicalLabCheck: true };
    expect(
      validateListingDealTransition(labRequired, "ESCROW_LOCKED").allowed
    ).toBe(false);
    expect(
      validateListingDealTransition(labRequired, "LAB_VERIFICATION_REQUIRED")
        .allowed
    ).toBe(true);
    expect(
      validateListingDealTransition(
        { ...MOCK_LISTING, isSample: true },
        "ESCROW_LOCKED"
      ).allowed
    ).toBe(false);
    expect(
      validateListingDealTransition(MOCK_LISTING, "OWNERSHIP_TRANSFERRED")
        .allowed
    ).toBe(false);
  });
});
