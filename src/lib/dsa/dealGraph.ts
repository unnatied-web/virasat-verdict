import { formatDealStateLabel } from "@/lib/format";
import { DealState } from "@/lib/types";

export const DEAL_STAGE_ORDER: DealState[] = [
  "LISTED",
  "LAB_VERIFICATION_REQUIRED",
  "ESCROW_LOCKED",
  "ADVOCATE_HANDOFF_SCHEDULED",
  "OWNERSHIP_TRANSFERRED",
];

const ADJACENCY_MAP: Record<DealState, DealState[]> = {
  LISTED: ["LAB_VERIFICATION_REQUIRED", "ESCROW_LOCKED"],
  LAB_VERIFICATION_REQUIRED: ["ESCROW_LOCKED"],
  ESCROW_LOCKED: ["ADVOCATE_HANDOFF_SCHEDULED"],
  ADVOCATE_HANDOFF_SCHEDULED: ["OWNERSHIP_TRANSFERRED"],
  OWNERSHIP_TRANSFERRED: [],
};

export interface TransitionResult {
  allowed: boolean;
  reason?: string;
}

export function canTransitionDeal(
  from: DealState,
  to: DealState,
  requiresPhysicalLabCheck: boolean
): TransitionResult {
  const validTargets = ADJACENCY_MAP[from] ?? [];
  if (!validTargets.includes(to)) {
    return {
      allowed: false,
      reason: `Blocked by Safety Checklist: Complete the earlier step before jumping from "${formatDealStateLabel(
        from
      )}" to "${formatDealStateLabel(to)}".`,
    };
  }

  if (from === "LISTED" && to === "ESCROW_LOCKED" && requiresPhysicalLabCheck) {
    return {
      allowed: false,
      reason:
        "Blocked by Safety Checklist: Complete an independent physical lab/appraiser check before agreeing on private off-platform terms.",
    };
  }

  return { allowed: true };
}

export function getNextDealState(
  current: DealState,
  requiresPhysicalLabCheck: boolean
): DealState | null {
  if (current === "LISTED") {
    return requiresPhysicalLabCheck
      ? "LAB_VERIFICATION_REQUIRED"
      : "ESCROW_LOCKED";
  }
  const targets = ADJACENCY_MAP[current];
  return targets.length > 0 ? targets[0] : null;
}
