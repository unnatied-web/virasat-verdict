from collections import Counter
from dataclasses import dataclass
import hashlib
import math
import re
from ai_engine.knowledge_base import HeritageRule

TOKEN_RE = re.compile(r"[a-z0-9]+")
STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "in", "on", "of",
    "to", "for", "with", "and", "or", "by", "from", "at", "this", "that",
}

# Hard domain-anchor gate: prevents polysemy collisions (e.g., "stone idol" -> "stone-set 24K gold")
RULE_DOMAIN_ANCHORS: dict[str, set[str]] = {
    "GOLD-24K-STONE": {
        "gold", "24k", "22k", "18k", "kundan", "polki", "jadau", "jewellery",
        "jewelry", "haar", "necklace", "bangle", "ring", "earring", "jhumka",
        "jhumkas", "carat", "karat", "hallmark",
    },
    "BIS-HUID-2021": {
        "gold", "silver", "huid", "bis", "hallmark", "hallmarked", "jewellery",
        "jewelry", "22k", "24k", "18k", "916", "kundan", "jadau",
    },
    "GEM-LAB-VERIFY": {
        "gem", "gemstone", "gemstones", "ruby", "rubies", "emerald", "sapphire",
        "diamond", "polki", "pearl", "igi", "gia", "gii", "jewellery",
        "jewelry", "jhumka", "jhumkas", "haar", "carat",
    },
    "HMT-JANATA-1961": {
        "hmt", "janata", "watch", "wristwatch", "timepiece", "horology",
        "caliber", "dial", "quartz", "movement",
    },
    "VICTORIA-COIN-1840": {
        "coin", "coins", "rupee", "rupees", "mohur", "anna", "victoria",
        "numismatic", "numismatics", "mint", "minted", "currency",
    },
    "BANARASI-GI-99": {
        "banarasi", "saree", "sari", "silk", "zari", "brocade", "handloom",
        "powerloom", "weave", "textile", "textiles", "dupatta", "lehenga", "katan",
    },
    "CHOLA-BRONZE-CAST": {
        "bronze", "bronzes", "chola", "panchaloha", "nataraja", "wax",
        "brass", "copper", "alloy", "metal",
    },
    "DOKRA-NONFERROUS": {
        "dokra", "dhokra", "bastar", "tribal", "brass", "metalcraft", "bell",
    },
    "BIDRI-ALLOY-GI170": {
        "bidri", "bidriware", "bidar", "zinc", "inlay", "koftgari", "aftaba",
        "surahi", "hookah",
    },
    "STONE-SCULPTURE-CARVE": {
        "idol", "idols", "sculpture", "sculptures", "statue", "sandstone",
        "granite", "basalt", "soapstone", "marble", "carved", "carving",
        "ganesha", "shiva", "vishnu", "buddha", "relief",
    },
    "MINIATURE-PIGMENT-MS": {
        "painting", "paintings", "miniature", "manuscript", "manuscripts",
        "wasli", "pichwai", "mughal", "pahari", "rajasthani", "pigment", "scroll",
    },
    "PASHMINA-GI-46": {
        "pashmina", "kashmiri", "shawl", "shawls", "kani", "changthangi", "jamawar",
    },
    "TANJORE-GOLD-FOIL": {
        "tanjore", "thanjavur", "gesso", "mysore",
    },
    "WPA-1972-WILDLIFE": {
        "ivory", "tusk", "shahtoosh", "tortoiseshell", "rhino", "wildlife", "antelope",
    },
}


@dataclass(frozen=True)
class RetrievalHit:
    rule_id: str
    version: str
    title: str
    text: str
    verification_standard: str
    bm25_score: float
    vector_score: float
    rrf_score: float


def tokenize(text: str) -> list[str]:
    return [t for t in TOKEN_RE.findall(text.lower()) if t not in STOPWORDS]


def hash_embed(text: str, dims: int = 192) -> list[float]:
    vec = [0.0] * dims
    tokens = tokenize(text)
    features: list[tuple[str, float]] = []

    for tok in tokens:
        features.append((f"w:{tok}", 2.0))
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                features.append((f"g:{tok[i:i+3]}", 0.5))

    for i in range(len(tokens) - 1):
        features.append((f"b:{tokens[i]}_{tokens[i+1]}", 1.5))

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        bucket = int.from_bytes(digest[:4], "little") % dims
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[bucket] += sign * weight

    norm = math.sqrt(sum(v * v for v in vec))
    return [v / norm for v in vec] if norm > 0 else vec


def cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    return max(0.0, min(1.0, dot))


class HybridHeritageRetriever:
    """From-scratch Okapi BM25 + Dense Vector Cosine + Reciprocal Rank Fusion."""

    def __init__(
        self,
        rules: list[HeritageRule],
        k1: float = 1.5,
        b: float = 0.75,
        rrf_k: int = 60,
    ) -> None:
        self._rules = list(rules)
        self._k1 = k1
        self._b = b
        self._rrf_k = rrf_k
        self._rebuild_index()

    def _rebuild_index(self) -> None:
        self._doc_tokens: list[list[str]] = []
        self._doc_tf: list[Counter[str]] = []
        self._doc_vectors: list[list[float]] = []
        df: Counter[str] = Counter()

        for rule in self._rules:
            corpus_text = f"{rule.title} {rule.category} {rule.text} {' '.join(rule.tags)}"
            tokens = tokenize(corpus_text)
            tf = Counter(tokens)
            self._doc_tokens.append(tokens)
            self._doc_tf.append(tf)
            self._doc_vectors.append(hash_embed(corpus_text))
            for term in tf:
                df[term] += 1

        total_docs = max(len(self._rules), 1)
        self._avg_dl = sum(len(t) for t in self._doc_tokens) / total_docs
        self._idf = {
            term: math.log(1.0 + (total_docs - freq + 0.5) / (freq + 0.5))
            for term, freq in df.items()
        }

    def update_rule(self, updated: HeritageRule) -> None:
        self._rules = [
            updated if r.rule_id == updated.rule_id else r for r in self._rules
        ]
        if all(r.rule_id != updated.rule_id for r in self._rules):
            self._rules.append(updated)
        self._rebuild_index()

    def get_rule_versions(self) -> dict[str, str]:
        return {r.rule_id: r.version for r in self._rules}

    def _score_bm25(self, query_tokens: list[str], idx: int) -> tuple[float, int]:
        tf = self._doc_tf[idx]
        doc_len = len(self._doc_tokens[idx])
        score = 0.0
        matched_terms = 0
        for tok in set(query_tokens):
            freq = tf.get(tok, 0)
            if freq == 0:
                continue
            matched_terms += 1
            idf = self._idf.get(tok, 0.0)
            denom = freq + self._k1 * (
                1.0 - self._b + self._b * (doc_len / max(self._avg_dl, 1.0))
            )
            score += idf * (freq * (self._k1 + 1.0) / denom)
        return score, matched_terms

    def search(
        self,
        query: str,
        top_k: int = 3,
        category: str | None = None,
    ) -> list[RetrievalHit]:
        query_tokens = tokenize(query)
        query_token_set = set(query_tokens)
        query_vec = hash_embed(query)

        bm25_raw = [
            (idx, *self._score_bm25(query_tokens, idx))
            for idx in range(len(self._rules))
        ]
        bm25_scores = [(idx, score) for idx, score, _ in bm25_raw]
        overlap_map = {idx: matched for idx, _, matched in bm25_raw}
        vec_scores = [
            (idx, cosine_similarity(query_vec, self._doc_vectors[idx]))
            for idx in range(len(self._rules))
        ]

        bm25_ranks = {
            idx: rank
            for rank, (idx, _) in enumerate(
                sorted(bm25_scores, key=lambda x: x[1], reverse=True), start=1
            )
        }
        vec_ranks = {
            idx: rank
            for rank, (idx, _) in enumerate(
                sorted(vec_scores, key=lambda x: x[1], reverse=True), start=1
            )
        }

        bm25_map = dict(bm25_scores)
        vec_map = dict(vec_scores)
        hits: list[RetrievalHit] = []

        for idx, rule in enumerate(self._rules):
            bm25_val = bm25_map[idx]
            vec_val = vec_map[idx]
            overlap = overlap_map[idx]

            # Hard domain-anchor gate: block domain rules if no domain entity is present
            anchors = RULE_DOMAIN_ANCHORS.get(rule.rule_id)
            if anchors and not (query_token_set & anchors):
                continue

            # Reject weak/noise matches so irrelevant rules never inflate RRF
            if bm25_val < 0.6 and vec_val < 0.26:
                continue

            # Category gate: require multi-term lexical match before crossing categories
            if (
                category
                and rule.category.lower() != category.lower()
                and rule.category != "Legal & Compliance"
                and (bm25_val < 4.5 or overlap < 3)
            ):
                continue

            rrf = 0.0
            if bm25_val > 0.0:
                rrf += 1.0 / (self._rrf_k + bm25_ranks[idx])
            if vec_val >= 0.15:
                rrf += 1.0 / (self._rrf_k + vec_ranks[idx])

            hits.append(
                RetrievalHit(
                    rule_id=rule.rule_id,
                    version=rule.version,
                    title=rule.title,
                    text=rule.text,
                    verification_standard=rule.verification_standard,
                    bm25_score=round(bm25_val, 4),
                    vector_score=round(vec_val, 4),
                    rrf_score=round(rrf, 5),
                )
            )

        hits.sort(key=lambda h: h.rrf_score, reverse=True)
        return hits[:top_k]
