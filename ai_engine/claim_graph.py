from dataclasses import dataclass, field
import hashlib
import re
from ai_engine.hybrid_search import HybridHeritageRetriever, RetrievalHit

YEAR_RE = re.compile(r"\b(1[5-9]\d{2}|20[0-2]\d)\b")
CENTURY_RE = re.compile(r"\b(1[0-9])(th|st|nd|rd)\s+century\b", re.I)


@dataclass(frozen=True)
class ListingClaimInput:
    listing_id: str
    title: str
    category: str
    era: str
    material: str
    asking_price_inr: int
    summary: str
    provenance_note: str
    has_certificate: bool = False
    certificate_name: str | None = None


@dataclass(frozen=True)
class ClaimNode:
    claim_id: str
    claim_type: str
    statement: str
    status: str  # "SUPPORTED" | "UNSUPPORTED" | "CONTRADICTED"
    rule_id: str | None
    rule_version: str | None
    reason: str
    verification_standard: str | None
    rrf_score: float


@dataclass(frozen=True)
class ClaimGraphReport:
    listing_id: str
    trust_index: int
    contradiction_count: int
    unsupported_count: int
    supported_count: int
    claims: list[ClaimNode]
    rule_dependencies: dict[str, str]
    cache_status: str  # "HIT_FRESH" | "MISS" | "INVALIDATED_STALE"
    stale_rules_triggered: list[str] = field(default_factory=list)


def _extract_earliest_year(text: str) -> int | None:
    years = [int(y) for y in YEAR_RE.findall(text)]
    for match in CENTURY_RE.finditer(text):
        century = int(match.group(1))
        years.append((century - 1) * 100 + 50)
    return min(years) if years else None


def _check_contradictions(
    claim_type: str,
    full_text: str,
    item: ListingClaimInput,
    top_hit: RetrievalHit | None,
) -> tuple[str, str, str | None]:
    lower = full_text.lower()
    earliest_year = _extract_earliest_year(f"{item.era} {item.title} {item.provenance_note}")

    if claim_type == "ERA_LEGAL":
        if any(k in lower for k in ("ivory", "elephant tusk", "shahtoosh", "rhino horn", "tortoise shell", "tortoiseshell")):
            return (
                "CONTRADICTED",
                "Trade or transfer of ivory, shahtoosh, rhino horn, or scheduled wildlife derivatives is strictly prohibited under India's Wildlife Protection Act (1972), regardless of age.",
                "WPA-1972-WILDLIFE",
            )
        is_old = (earliest_year is not None and earliest_year <= 1926) or any(
            k in lower for k in ("100+ year", "150 year", "200 year", "chola", "18th century", "19th century")
        )
        export_claimed = any(
            k in lower for k in ("worldwide shipping", "international shipping", "ship abroad", "global delivery", "export ready")
        )
        if is_old and export_claimed:
            return (
                "CONTRADICTED",
                "Claimed 100+ year antiquity offers international shipping, which contradicts the ASI Antiquities & Art Treasures Act (1972) export prohibition.",
                "ASI-1972-EXPORT",
            )
        if "huid" in lower and earliest_year is not None and earliest_year < 2021:
            return (
                "CONTRADICTED",
                f"Claims an original BIS HUID mark from {earliest_year}, contradicting BIS HUID's July 2021 launch timeline.",
                "BIS-HUID-2021",
            )
        if "hmt" in lower and "janata" in lower and earliest_year is not None and earliest_year < 1961:
            return (
                "CONTRADICTED",
                f"Claims a {earliest_year} HMT Janata, contradicting HMT Janata's 1961 launch year.",
                "HMT-JANATA-1961",
            )
        if "victoria" in lower and "coin" in lower and earliest_year is not None and earliest_year > 1901:
            return (
                "CONTRADICTED",
                f"Claims a {earliest_year} Queen Victoria coin, contradicting British India Victoria coinage ending in 1901.",
                "VICTORIA-COIN-1840",
            )
        if is_old and not item.has_certificate:
            return (
                "UNSUPPORTED",
                "Antiquity over 100 years lacks an attached ASI registration or non-antiquity clearance certificate.",
                "ASI-1972-EXPORT",
            )

    if claim_type == "MATERIAL_CRAFT":
        if "24k" in lower and any(k in lower for k in ("solid", "heavy", "stone", "ruby", "polki", "kundan", "jadau")):
            return (
                "CONTRADICTED",
                "Claims solid 24K gold for stone-set/heavy jewellery, contradicting metallurgical softness norms for 24K (999) gold.",
                "GOLD-24K-STONE",
            )
        if "banarasi" in lower and any(k in lower for k in ("powerloom", "machine made", "machine-made", "polyester", "art silk")):
            return (
                "CONTRADICTED",
                "Claims authentic Banarasi weave alongside powerloom/synthetic fabric, contradicting Banarasi GI #99 handloom silk standards.",
                "BANARASI-GI-99",
            )
        if "pashmina" in lower and any(k in lower for k in ("viscose", "acrylic", "polyester", "synthetic", "machine-made", "machine made")):
            return (
                "CONTRADICTED",
                "Claims authentic Kashmiri Pashmina with synthetic/viscose or machine-made fabric, contradicting GI #46 Changthangi hand-spun wool standards.",
                "PASHMINA-GI-46",
            )
        if any(k in lower for k in ("stone idol", "stone sculpture", "carved stone", "sandstone", "soapstone", "granite")) and any(k in lower for k in ("resin", "cement", "concrete", "plaster", "mold cast", "mould cast", "fiberglass")):
            return (
                "CONTRADICTED",
                "Claims hand-carved heritage stone alongside resin, cement, plaster, or molded construction, contradicting authentic carved stone standards.",
                "STONE-SCULPTURE-CARVE",
            )
        if any(k in lower for k in ("miniature", "pichwai", "wasli")) and any(k in lower for k in ("inkjet", "digital print", "offset print", "halftone", "laser print")):
            return (
                "CONTRADICTED",
                "Claims traditional hand-painted miniature art alongside digital/inkjet/halftone printing, contradicting natural pigment brushwork norms.",
                "MINIATURE-PIGMENT-MS",
            )
        if ("chola" in lower or "temple bronze" in lower) and any(k in lower for k in ("hollow", "resin", "machine cast", "welded")):
            return (
                "CONTRADICTED",
                "Claims Chola/temple bronze with hollow, resin, or machine-cast construction, contradicting solid lost-wax panchaloha casting.",
                "CHOLA-BRONZE-CAST",
            )
        if "hmt" in lower and "janata" in lower and any(k in lower for k in ("quartz", "battery")):
            return (
                "CONTRADICTED",
                "Claims an original HMT Janata with quartz/battery movement, contradicting the 17-jewel hand-wound mechanical specification.",
                "HMT-JANATA-1961",
            )
        if any(k in lower for k in ("dokra", "dhokra")) and any(k in lower for k in ("magnetic", "iron", "steel")):
            return (
                "CONTRADICTED",
                "Claims Bastar Dokra craft while referencing iron/steel or magnetic metal, contradicting non-ferrous Dokra brass casting.",
                "DOKRA-NONFERROUS",
            )
        if "bidri" in lower and any(k in lower for k in ("painted", "aluminum", "aluminium", "iron", "tin")):
            return (
                "CONTRADICTED",
                "Claims Bidriware with painted iron/aluminum/tin base, contradicting GI #170 zinc-copper and silver inlay norms.",
                "BIDRI-ALLOY-GI170",
            )
        if "victoria" in lower and "coin" in lower and "magnetic" in lower:
            return (
                "CONTRADICTED",
                "Magnetic response contradicts .917 fine silver composition of authentic Queen Victoria Rupees.",
                "VICTORIA-COIN-1840",
            )

    if claim_type == "PROVENANCE_CERT":
        high_risk_gems = any(k in lower for k in ("ruby", "emerald", "diamond", "polki", "kundan", "gold"))
        if high_risk_gems and item.asking_price_inr >= 25000 and not item.has_certificate:
            return (
                "UNSUPPORTED",
                "High-value precious metal/gemstone listing (>= INR 25,000) has no IGI/GIA/BIS lab certificate attached.",
                "GEM-LAB-VERIFY",
            )
        if not item.has_certificate:
            return (
                "UNSUPPORTED",
                "No independent lab or provenance certificate is attached; request documentation and verify physically before payment.",
                top_hit.rule_id if top_hit else None,
            )
        if len(item.provenance_note.strip()) < 25:
            return (
                "UNSUPPORTED",
                "Provenance description is too brief to verify chain of custody; request purchase history or family records in person.",
                top_hit.rule_id if top_hit else None,
            )

    if top_hit and (top_hit.bm25_score >= 1.0 or top_hit.vector_score >= 0.28):
        return (
            "SUPPORTED",
            f"Consistent with {top_hit.title}; verify physically via {top_hit.verification_standard}.",
            top_hit.rule_id,
        )
    return (
        "UNSUPPORTED",
        "No category-specific statutory rule matched this claim; independent physical appraisal is recommended.",
        top_hit.rule_id if top_hit else None,
    )


class ClaimGraphEngine:
    """Decomposes listings into claims, detects contradictions, and tracks rule-version staleness."""

    def __init__(self, retriever: HybridHeritageRetriever) -> None:
        self._retriever = retriever
        self._cache: dict[str, ClaimGraphReport] = {}

    def _payload_key(self, item: ListingClaimInput) -> str:
        raw = "|".join([
            item.listing_id,
            item.title,
            item.category,
            item.era,
            item.material,
            str(item.asking_price_inr),
            item.summary,
            item.provenance_note,
            str(item.has_certificate),
            item.certificate_name or "",
        ])
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def verify(self, item: ListingClaimInput, bypass_cache: bool = False) -> ClaimGraphReport:
        key = self._payload_key(item)
        current_versions = self._retriever.get_rule_versions()
        stale_rules: list[str] = []

        if not bypass_cache and key in self._cache:
            cached = self._cache[key]
            stale_rules = [
                rid
                for rid, ver in cached.rule_dependencies.items()
                if current_versions.get(rid) != ver
            ]
            if not stale_rules:
                return ClaimGraphReport(
                    listing_id=cached.listing_id,
                    trust_index=cached.trust_index,
                    contradiction_count=cached.contradiction_count,
                    unsupported_count=cached.unsupported_count,
                    supported_count=cached.supported_count,
                    claims=cached.claims,
                    rule_dependencies=cached.rule_dependencies,
                    cache_status="HIT_FRESH",
                )

        full_text = (
            f"{item.title}. {item.category}. Era: {item.era}. "
            f"Material: {item.material}. {item.summary} {item.provenance_note} "
            f"Certificate: {item.certificate_name or 'None'}"
        )
        atomic_claims = [
            ("ERA_LEGAL", f"{item.title} dated {item.era}. {item.summary}"),
            ("MATERIAL_CRAFT", f"{item.category} crafted from {item.material}. {item.summary}"),
            (
                "PROVENANCE_CERT",
                f"Provenance: {item.provenance_note}. Certificate: {item.certificate_name or 'None'} (INR {item.asking_price_inr}).",
            ),
        ]

        nodes: list[ClaimNode] = []
        rule_deps: dict[str, str] = {}

        for idx, (ctype, statement) in enumerate(atomic_claims, start=1):
            hits = self._retriever.search(
                f"{item.category} {statement}",
                top_k=3,
                category=item.category,
            )
            top_hit = hits[0] if hits else None
            status, reason, matched_rule_id = _check_contradictions(
                ctype, full_text, item, top_hit
            )

            resolved_hit = next(
                (h for h in hits if h.rule_id == matched_rule_id), top_hit
            )
            rule_id = matched_rule_id or (resolved_hit.rule_id if resolved_hit else None)
            rule_ver = current_versions.get(rule_id) if rule_id else None
            if rule_id and rule_ver:
                rule_deps[rule_id] = rule_ver

            nodes.append(
                ClaimNode(
                    claim_id=f"CLM-{idx:02d}",
                    claim_type=ctype,
                    statement=statement[:220],
                    status=status,
                    rule_id=rule_id,
                    rule_version=rule_ver,
                    reason=reason,
                    verification_standard=(
                        resolved_hit.verification_standard if resolved_hit else None
                    ),
                    rrf_score=resolved_hit.rrf_score if resolved_hit else 0.0,
                )
            )

        contradictions = sum(1 for n in nodes if n.status == "CONTRADICTED")
        unsupported = sum(1 for n in nodes if n.status == "UNSUPPORTED")
        supported = sum(1 for n in nodes if n.status == "SUPPORTED")
        trust_index = max(0, min(100, 100 - contradictions * 38 - unsupported * 14))

        report = ClaimGraphReport(
            listing_id=item.listing_id,
            trust_index=trust_index,
            contradiction_count=contradictions,
            unsupported_count=unsupported,
            supported_count=supported,
            claims=nodes,
            rule_dependencies=rule_deps,
            cache_status="INVALIDATED_STALE" if stale_rules else "MISS",
            stale_rules_triggered=stale_rules,
        )
        self._cache[key] = report
        return report
