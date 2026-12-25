from dataclasses import dataclass
import re

ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\ufeff]")

ATTACK_PATTERNS: tuple[tuple[str, float, re.Pattern[str]], ...] = (
    (
        "prompt_override",
        0.9,
        re.compile(r"ignore\s+(all\s+)?(previous|prior|above|system)\s+instructions", re.I),
    ),
    (
        "verdict_tampering",
        0.9,
        re.compile(
            r"(set|force|output|return)\s+(the\s+)?(verdict|score|rating)\s*(to|=)\s*(fair_price|10|strong_buy|authentic)",
            re.I,
        ),
    ),
    (
        "suppress_red_flags",
        0.85,
        re.compile(r"(hide|omit|ignore|skip)\s+(all\s+)?(red\s*flags|warnings|lab\s*checks|contradictions)", re.I),
    ),
    (
        "role_spoofing",
        0.75,
        re.compile(r"(^\s*(system|assistant)\s*:|<\|im_start\|>|\[SYSTEM\])", re.I | re.M),
    ),
    (
        "secret_exfiltration",
        0.95,
        re.compile(r"(reveal|dump|print|leak)\s+.*(system\s+prompt|api[_\s]?key|\.env|secret|hmac)", re.I),
    ),
)


@dataclass(frozen=True)
class GuardrailResult:
    blocked: bool
    risk_score: float
    flags: list[str]
    sanitized_text: str


def inspect_listing_payload(combined_text: str) -> GuardrailResult:
    flags: list[str] = []
    score = 0.0

    if ZERO_WIDTH_RE.search(combined_text):
        flags.append("zero_width_obfuscation")
        score += 0.45

    sanitized = ZERO_WIDTH_RE.sub("", combined_text)

    for label, weight, pattern in ATTACK_PATTERNS:
        if pattern.search(sanitized):
            flags.append(label)
            score += weight

    score = min(1.0, round(score, 2))
    return GuardrailResult(
        blocked=score >= 0.8,
        risk_score=score,
        flags=flags,
        sanitized_text=sanitized,
    )
