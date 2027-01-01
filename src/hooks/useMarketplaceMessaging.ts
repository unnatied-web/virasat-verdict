"use client";

import { Dispatch, SetStateAction } from "react";
import { appendDirectMessage } from "@/lib/accountStorage";
import {
  canCancelCuratorReview,
  canRequestCuratorReview,
  canUserSendMessage,
} from "@/lib/messageThreads";
import {
  clearCuratorRequested,
  markCuratorRequested,
  recordListingMetric,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  cancelCuratorReviewInSupabase,
  fetchMessagesFromSupabase,
  incrementMetricInSupabase,
  insertMessageToSupabase,
  requestCuratorReviewInSupabase,
} from "@/lib/supabaseData";
import { ArtifactListing, DirectMessage, UserAccount, UserRole } from "@/lib/types";
import type { NotifyFn } from "./useToastNotice";

interface MessagingHookParams {
  listings: ArtifactListing[];
  role: UserRole;
  requireAuth: (reason: string, action: (user: UserAccount) => void) => void;
  notify: NotifyFn;
  setListings: Dispatch<SetStateAction<ArtifactListing[]>>;
  setMessages: Dispatch<SetStateAction<DirectMessage[]>>;
}

function appendUniqueMessage(
  prev: DirectMessage[],
  saved: DirectMessage
): DirectMessage[] {
  return prev.some((m) => m.id === saved.id) ? prev : [...prev, saved];
}

function buildUserMessage(
  listing: ArtifactListing,
  user: UserAccount,
  buyerId: string,
  senderRole: "buyer" | "seller",
  text: string
): Omit<DirectMessage, "id" | "createdAt"> {
  return {
    listingId: listing.id,
    listingTitle: listing.title,
    buyerId,
    senderId: user.id,
    senderName: user.fullName,
    senderRole,
    senderCity: user.city,
    senderEmail: user.email,
    senderPhone: user.phone || undefined,
    text,
  };
}

export function useMarketplaceMessaging({
  listings,
  role,
  requireAuth,
  notify,
  setListings,
  setMessages,
}: MessagingHookParams) {
  const handleRefreshMessages = async () => {
    if (!isSupabaseConfigured) return;
    const liveMessages = await fetchMessagesFromSupabase();
    setMessages(liveMessages);
  };

  const persistAutoMessage = async (
    msgInput: Omit<DirectMessage, "id" | "createdAt">,
    label: string
  ) => {
    try {
      const saved = await insertMessageToSupabase(msgInput);
      setMessages((prev) => appendUniqueMessage(prev, saved));
    } catch (err) {
      console.error(`[VirasatSupabase] ${label}:`, err);
    }
  };

  const handleSendMessage = (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    targetBuyerId?: string
  ) => {
    if (listing.isSample) {
      onSent();
      return;
    }

    requireAuth(
      "Sign in with a verified 18+ account to message the seller directly.",
      async (user) => {
        const isOwner = listing.sellerId === user.id;
        const resolvedBuyerId = isOwner ? targetBuyerId : user.id;
        const guard = canUserSendMessage({
          listing,
          currentUserId: user.id,
          viewRole: role,
          targetBuyerId: resolvedBuyerId,
        });
        if (!guard.allowed || !resolvedBuyerId) return;

        const senderRole = isOwner ? "seller" : "buyer";
        const msgInput = buildUserMessage(
          listing,
          user,
          resolvedBuyerId,
          senderRole,
          text
        );

        if (!isSupabaseConfigured) {
          setMessages((prev) => appendDirectMessage(prev, msgInput));
          if (senderRole === "buyer") {
            setListings((prev) =>
              recordListingMetric(prev, listing.id, "enquiries")
            );
          }
          onSent();
          return;
        }

        try {
          const saved = await insertMessageToSupabase(msgInput);
          setMessages((prev) => appendUniqueMessage(prev, saved));
          if (senderRole === "buyer") {
            setListings((prev) =>
              recordListingMetric(prev, listing.id, "enquiries")
            );
            void incrementMetricInSupabase(listing.id, "enquiries");
          }
          onSent();
        } catch (err) {
          console.error("[VirasatSupabase] Send message error:", err);
          notify(
            err instanceof Error
              ? err.message
              : "Could not send message. Please try again.",
            "error"
          );
        }
      }
    );
  };

  const handleRequestCuratorReview = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    if (!target || target.isSample) return;

    requireAuth(
      "Sign in with a verified 18+ account to submit an exhibition or curator enquiry.",
      async (user) => {
        if (!canRequestCuratorReview(target, user.id)) return;
        const autoMsg = buildUserMessage(
          target,
          user,
          user.id,
          "buyer",
          `Exhibition / Curator Review Request for "${target.title}". Please reply here to discuss showcase or museum loan details off-platform.`
        );

        if (!isSupabaseConfigured) {
          setListings((prev) => markCuratorRequested(prev, listingId, user.id));
          setMessages((prev) => appendDirectMessage(prev, autoMsg));
          notify("Exhibition / curator review requested.", "success");
          return;
        }

        try {
          await requestCuratorReviewInSupabase(listingId);
          setListings((prev) =>
            prev.map((item) =>
              item.id === listingId
                ? {
                    ...item,
                    curatorRequested: true,
                    curatorRequestedBy: user.id,
                  }
                : item
            )
          );
          notify("Exhibition / curator review requested.", "success");
          await persistAutoMessage(autoMsg, "Exhibition message error");
        } catch (err) {
          console.error("[VirasatSupabase] Request curator review error:", err);
          notify(
            err instanceof Error
              ? err.message
              : "Could not submit exhibition request.",
            "error"
          );
        }
      }
    );
  };

  const handleCancelCuratorReview = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    if (!target || target.isSample || !target.curatorRequested) return;

    requireAuth(
      "Sign in with a verified 18+ account to withdraw or clear this exhibition request.",
      async (user) => {
        if (!canCancelCuratorReview(target, user.id)) return;
        const isOwner = target.sellerId === user.id;
        const cancelMsg = isOwner
          ? null
          : buildUserMessage(
              target,
              user,
              user.id,
              "buyer",
              `Withdrew Exhibition / Curator Review Request for "${target.title}".`
            );
        const doneLabel = isOwner
          ? "Exhibition request cleared."
          : "Exhibition request withdrawn.";

        if (!isSupabaseConfigured) {
          setListings((prev) => clearCuratorRequested(prev, listingId));
          if (cancelMsg) {
            setMessages((prev) => appendDirectMessage(prev, cancelMsg));
          }
          notify(doneLabel, "success");
          return;
        }

        try {
          await cancelCuratorReviewInSupabase(listingId);
          setListings((prev) =>
            prev.map((item) =>
              item.id === listingId
                ? {
                    ...item,
                    curatorRequested: false,
                    curatorRequestedBy: undefined,
                  }
                : item
            )
          );
          notify(doneLabel, "success");
          if (cancelMsg) {
            await persistAutoMessage(
              cancelMsg,
              "Exhibition withdraw message error"
            );
          }
        } catch (err) {
          console.error("[VirasatSupabase] Cancel curator review error:", err);
          notify(
            err instanceof Error
              ? err.message
              : "Could not withdraw exhibition request.",
            "error"
          );
        }
      }
    );
  };

  return {
    handleRefreshMessages,
    handleSendMessage,
    handleRequestCuratorReview,
    handleCancelCuratorReview,
  };
}
