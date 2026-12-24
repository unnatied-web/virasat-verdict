export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

const DEAL_STATE_LABELS: Record<string, string> = {
  LISTED: "Listed & Open",
  LAB_VERIFICATION_REQUIRED: "Independent Lab Check",
  ESCROW_LOCKED: "Private Terms Agreed",
  ADVOCATE_HANDOFF_SCHEDULED: "In-Person Inspection",
  OWNERSHIP_TRANSFERRED: "Off-Platform Handoff",
};

export function formatDealStateLabel(state: string): string {
  if (DEAL_STATE_LABELS[state]) {
    return DEAL_STATE_LABELS[state];
  }
  return state
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}
