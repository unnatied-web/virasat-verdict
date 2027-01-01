"use client";

import { useEffect, useState } from "react";
import { Scale } from "lucide-react";
import { calculateDistanceKm } from "@/data/indianCities";
import { filterBuyerThreadMessages } from "@/lib/messageThreads";
import {
  ArtifactListing,
  DealState,
  DirectMessage,
  UserAccount,
  UserRole,
} from "@/lib/types";
import { AdultVerificationGate } from "./listing/AdultVerificationGate";
import { BuyerAuditPanel } from "./listing/BuyerAuditPanel";
import { ListingDossierBody } from "./listing/ListingDossierBody";
import { ListingMessagesTab } from "./listing/ListingMessagesTab";
import { ListingModalHeader } from "./listing/ListingModalHeader";
import { useBuyerAudit } from "./listing/useBuyerAudit";

interface ListingDetailModalProps {
  listing: ArtifactListing;
  allListings?: ArtifactListing[];
  activeCity: string;
  currentUser: UserAccount | null;
  messages: DirectMessage[];
  isSaved: boolean;
  initialTab?: "dossier" | "messages";
  viewRole?: UserRole;
  onClose: () => void;
  onToggleSave: (listingId: string) => void;
  onAdvanceDealState?: (listingId: string, nextState: DealState) => void;
  onSendMessage: (
    listing: ArtifactListing,
    text: string,
    onSent: () => void,
    buyerId?: string
  ) => void;
  onAuditCompleted: (listingId: string) => void;
  onSwitchListing?: (listing: ArtifactListing) => void;
  onAdultVerified?: (user: UserAccount) => void;
  onOpenTerms?: () => void;
}

export function ListingDetailModal({
  listing,
  allListings = [],
  activeCity,
  currentUser,
  messages,
  isSaved,
  initialTab = "dossier",
  viewRole = "buyer",
  onClose,
  onToggleSave,
  onSendMessage,
  onAuditCompleted,
  onSwitchListing,
  onAdultVerified,
  onOpenTerms,
}: ListingDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"dossier" | "messages">(initialTab);
  const [sampleBlockedNotice, setSampleBlockedNotice] = useState<string | null>(
    null
  );
  const [localAdultVerified, setLocalAdultVerified] = useState(
    Boolean(currentUser?.adultVerified)
  );
  const [showAdultGate, setShowAdultGate] = useState(false);

  useEffect(() => {
    setSampleBlockedNotice(null);
  }, [listing.id]);

  useEffect(() => {
    setLocalAdultVerified(Boolean(currentUser?.adultVerified));
  }, [currentUser?.adultVerified]);

  const distanceKm = calculateDistanceKm(activeCity, listing.city);
  const isOwner = Boolean(currentUser && listing.sellerId === currentUser.id);
  const isSample = Boolean(listing.isSample);
  const isPublicOwnerView =
    isOwner && viewRole !== "seller" && viewRole !== "inbox";
  const visibleMessages = isPublicOwnerView
    ? []
    : isOwner
      ? messages.filter((m) => (m.buyerId || m.senderId) !== currentUser?.id)
      : filterBuyerThreadMessages(messages, listing.id, currentUser?.id);
  const effectiveTab = isPublicOwnerView ? "dossier" : activeTab;
  const isVerifiedAdult = Boolean(
    currentUser && (currentUser.adultVerified || localAdultVerified)
  );
  const categoryLabel = listing.customCategory || listing.category;
  const listingMap = new Map(allListings.map((item) => [item.id, item]));

  const {
    audit,
    auditing,
    auditStepIdx,
    auditError,
    auditSectionRef,
    runBuyerAudit,
  } = useBuyerAudit({
    listing,
    currentUser,
    isSample,
    isVerifiedAdult,
    onAuditCompleted,
    setSampleBlockedNotice,
    setShowAdultGate,
  });

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#14110F]/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div className="mx-auto my-0 max-w-6xl px-0 sm:my-8 sm:px-6">
        <div
          className="relative min-h-[100dvh] border-0 bg-white shadow-2xl sm:min-h-0 sm:border sm:border-[#9C7A42]/35"
          onClick={(e) => e.stopPropagation()}
        >
          <ListingModalHeader
            listingId={listing.id}
            categoryLabel={categoryLabel}
            isSample={isSample}
            isOwner={isOwner}
            isPublicOwnerView={isPublicOwnerView}
            effectiveTab={effectiveTab}
            messageCount={visibleMessages.length}
            onSelectTab={setActiveTab}
            onClose={onClose}
          />

          {showAdultGate && currentUser && !isVerifiedAdult && (
            <div className="px-4 pt-4 sm:px-10">
              <AdultVerificationGate
                currentUser={currentUser}
                onClose={() => setShowAdultGate(false)}
                onVerified={(updated) => {
                  setLocalAdultVerified(true);
                  setShowAdultGate(false);
                  onAdultVerified?.(updated);
                }}
              />
            </div>
          )}

          {effectiveTab === "messages" ? (
            <ListingMessagesTab
              listing={listing}
              categoryLabel={categoryLabel}
              currentUser={currentUser}
              messages={visibleMessages}
              isSample={isSample}
              isOwner={isOwner}
              viewRole={viewRole}
              isVerifiedAdult={isVerifiedAdult}
              sampleBlockedNotice={sampleBlockedNotice}
              setSampleBlockedNotice={setSampleBlockedNotice}
              setShowAdultGate={setShowAdultGate}
              onSendMessage={onSendMessage}
            />
          ) : (
            <>
              <ListingDossierBody
                listing={listing}
                categoryLabel={categoryLabel}
                distanceKm={distanceKm}
                isSample={isSample}
                isOwner={isOwner}
                isPublicOwnerView={isPublicOwnerView}
                isVerifiedAdult={isVerifiedAdult}
                isSaved={isSaved}
                auditing={auditing}
                auditStepIdx={auditStepIdx}
                audit={audit}
                messageCount={visibleMessages.length}
                sampleBlockedNotice={sampleBlockedNotice}
                onSetSampleBlockedNotice={setSampleBlockedNotice}
                onRunBuyerAudit={() => void runBuyerAudit()}
                onOpenMessages={() => setActiveTab("messages")}
                onToggleSave={onToggleSave}
              />

              <BuyerAuditPanel
                listing={listing}
                currentUser={currentUser}
                isSample={isSample}
                isVerifiedAdult={isVerifiedAdult}
                audit={audit}
                auditing={auditing}
                auditStepIdx={auditStepIdx}
                auditError={auditError}
                auditSectionRef={auditSectionRef}
                listingMap={listingMap}
                runBuyerAudit={runBuyerAudit}
                setShowAdultGate={setShowAdultGate}
                onSwitchListing={onSwitchListing}
              />
            </>
          )}

          <div className="flex flex-col items-start justify-between gap-2 border-t border-[#EFE9DF] bg-white px-4 py-3.5 text-[11px] text-[#7A7269] sm:flex-row sm:items-center sm:px-10">
            <p className="flex items-center gap-2 leading-snug">
              <Scale
                className="h-3.5 w-3.5 shrink-0 text-[#6B141E]"
                strokeWidth={1.5}
              />
              <span>
                VirasatVerdict only connects 18+ collectors &amp; artisans
                &mdash; all lab checks, pricing, and payments happen
                independently outside this site.
              </span>
            </p>
            {onOpenTerms && (
              <button
                type="button"
                onClick={onOpenTerms}
                className="shrink-0 cursor-pointer border-b border-[#6B141E] pb-0.5 text-[10px] font-medium tracking-[0.18em] uppercase text-[#6B141E] hover:text-[#14110F]"
              >
                TERMS &amp; CONDITIONS
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
