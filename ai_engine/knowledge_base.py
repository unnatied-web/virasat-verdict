from dataclasses import dataclass


@dataclass(frozen=True)
class HeritageRule:
    rule_id: str
    version: str
    category: str
    title: str
    text: str
    verification_standard: str
    tags: tuple[str, ...]


DEFAULT_HERITAGE_RULES: tuple[HeritageRule, ...] = (
    HeritageRule(
        rule_id="ASI-1972-EXPORT",
        version="1.0",
        category="Legal & Compliance",
        title="Antiquities and Art Treasures Act (1972) — 100+ Year Rule",
        text=(
            "Objects over 100 years old (75 years for manuscripts) are regulated "
            "antiquities in India. They require ASI registration and cannot be "
            "exported outside India without a permit from the Director General of ASI."
        ),
        verification_standard="ASI Registering Officer Certificate (AAT Act 1972)",
        tags=("asi", "antiquity", "100 years", "export", "international", "shipping", "bronze", "coin"),
    ),
    HeritageRule(
        rule_id="BIS-HUID-2021",
        version="1.0",
        category="Royal Jewellery",
        title="BIS 6-Digit HUID Mandatory Hallmarking Timeline",
        text=(
            "The 6-digit alphanumeric BIS HUID hallmarking system launched in India "
            "in July 2021. Any gold piece claimed to have an original HUID stamp "
            "from before 2021 is chronologically impossible unless re-hallmarked later."
        ),
        verification_standard="BIS Care App HUID Verification & XRF Assay",
        tags=("bis", "huid", "hallmark", "gold", "jewellery", "karat", "22k", "18k"),
    ),
    HeritageRule(
        rule_id="GOLD-24K-STONE",
        version="1.0",
        category="Royal Jewellery",
        title="24K Gold Structural Softness in Stone-Set Heritage Jewellery",
        text=(
            "Pure 24K (999) gold is too malleable to hold heavy uncut gemstones or "
            "polki prongs structurally. Traditional Jadau and Kundan use thin 22K-24K "
            "kundan foil over lac-filled or 22K/18K gold frames, not solid 24K castings."
        ),
        verification_standard="Non-destructive XRF Purity Assay & Lac-Weight Check",
        tags=("24k", "gold", "kundan", "jadau", "polki", "ruby", "necklace", "jhumka", "ring"),
    ),
    HeritageRule(
        rule_id="BANARASI-GI-99",
        version="1.0",
        category="Heirloom Textiles",
        title="Banarasi Brocade & Saree GI #99 Authenticity",
        text=(
            "GI-protected Banarasi brocade requires handloom weaving in Varanasi and "
            "notified UP districts using mulberry silk and real or tested zari. "
            "Powerloom, machine-made, or polyester-blend sarees violate GI #99 rules."
        ),
        verification_standard="Silk Mark India Tag & Handloom Float Inspection",
        tags=("banarasi", "saree", "silk", "zari", "handloom", "powerloom", "polyester", "gi", "textile"),
    ),
    HeritageRule(
        rule_id="CHOLA-BRONZE-CAST",
        version="1.0",
        category="Temple Bronzes",
        title="Chola & South Indian Temple Bronze Lost-Wax Casting",
        text=(
            "Authentic Chola-tradition temple bronzes are solid lost-wax (madhuchista "
            "vidhana) casts in copper-dominant panchaloha alloy. Hollow machine-cast "
            "brass, resin-filled interiors, or welded seams contradict authentic period bronzes."
        ),
        verification_standard="Metallurgical XRF Alloy Profile & ASI Non-Antiquity Check",
        tags=("chola", "bronze", "nataraja", "panchaloha", "lost-wax", "hollow", "resin", "temple", "idol"),
    ),
    HeritageRule(
        rule_id="HMT-JANATA-1961",
        version="1.0",
        category="Vintage Horology",
        title="HMT Janata Production Era & Mechanical Movement",
        text=(
            "HMT Janata wristwatches entered production in 1961 using hand-wound "
            "17-jewel mechanical movements licensed from Citizen. Claims of pre-1960 "
            "HMT Janata pieces or original quartz battery movements are anachronistic."
        ),
        verification_standard="Caseback Serial Inspection & Caliber 0231 Movement Check",
        tags=("hmt", "janata", "watch", "mechanical", "quartz", "battery", "horology", "vintage"),
    ),
    HeritageRule(
        rule_id="DOKRA-NONFERROUS",
        version="1.0",
        category="Art & Curios",
        title="Bastar & Chhattisgarh Dokra Lost-Wax Brass Craft",
        text=(
            "Authentic GI-tagged Bastar Dokra is cast in non-ferrous brass or bell "
            "metal using hand-coiled beeswax threads over a clay core. Strong magnetic "
            "attraction indicates iron or steel rather than authentic Dokra."
        ),
        verification_standard="Magnet Test (Non-Magnetic) & Artisan GI Cluster Provenance",
        tags=("dokra", "dhokra", "bastar", "brass", "magnetic", "iron", "steel", "lamp", "craft"),
    ),
    HeritageRule(
        rule_id="BIDRI-ALLOY-GI170",
        version="1.0",
        category="Art & Curios",
        title="Bidriware GI #170 Zinc-Copper & Pure Silver Inlay",
        text=(
            "Authentic Bidriware from Bidar is cast in a blackened zinc-copper alloy "
            "inlaid with pure silver wire or sheet oxidized with Bidar Fort soil. "
            "Painted black iron, aluminum, or sticker-plated tin contradicts Bidriware."
        ),
        verification_standard="Silver Inlay Scratch-Free Visual Audit & Magnet Check",
        tags=("bidri", "bidriware", "silver", "zinc", "vessel", "painted", "aluminum", "iron"),
    ),
    HeritageRule(
        rule_id="VICTORIA-COIN-1840",
        version="1.0",
        category="Antique Coins",
        title="British India Queen Victoria Silver Rupee Spec (1840-1901)",
        text=(
            "Queen Victoria British India One Rupee silver coins were minted between "
            "1840 and 1901 in .917 fine silver weighing 11.66 grams. Coins dated after "
            "1901 bearing Victoria or attracted to a magnet are modern replicas."
        ),
        verification_standard="0.01g Digital Scale (11.66g), Magnet Test & Numismatic Grading",
        tags=("victoria", "coin", "rupee", "silver", "1901", "magnetic", "numismatic", "mohur"),
    ),
    HeritageRule(
        rule_id="GEM-LAB-VERIFY",
        version="1.0",
        category="Royal Jewellery",
        title="High-Value Gemstone Independent Lab Requirement",
        text=(
            "Natural rubies, emeralds, sapphires, and uncut polki diamonds valued "
            "above INR 25,000 cannot be authenticated from photographs alone due to "
            "lead-glass filling and hydrothermal synthetics; IGI, GIA, or GII reports are mandatory."
        ),
        verification_standard="IGI / GIA / GII Gemological Laboratory Certificate",
        tags=("ruby", "emerald", "diamond", "polki", "gemstone", "certificate", "igi", "gia"),
    ),
)


DEFAULT_HERITAGE_RULES = DEFAULT_HERITAGE_RULES + (
    HeritageRule(
        rule_id="STONE-SCULPTURE-CARVE",
        version="1.0",
        category="Stone Idol",
        title="Indian Stone Sculpture & Idol Carving Authenticity",
        text=(
            "Authentic hand-carved Indian stone idols (granite, basalt, soapstone, "
            "sandstone, marble) exhibit natural mineral grain, tool/chisel marks, "
            "and aged patina rather than mold seams, air bubbles, or cast resin, "
            "cement, or plaster filler. Sculptures over 100 years old fall under "
            "ASI registration rules."
        ),
        verification_standard="Petrographic Surface & Chisel-Mark Inspection (ASI / Art Appraiser)",
        tags=(
            "stone", "idol", "sculpture", "ganesha", "statue", "sandstone",
            "granite", "basalt", "soapstone", "marble", "carved", "carving",
            "resin", "cement", "plaster", "temple",
        ),
    ),
    HeritageRule(
        rule_id="MINIATURE-PIGMENT-MS",
        version="1.0",
        category="Paintings & Manuscripts",
        title="Indian Miniature Painting & 75-Year Manuscript Standard",
        text=(
            "Authentic Rajasthani, Pahari, Mughal, and Deccan miniature paintings "
            "use natural mineral pigments and fine brushwork on hand-burnished "
            "wasli paper, never CMYK halftone dots or digital inkjet prints. "
            "Manuscripts over 75 years old are regulated antiquities under ASI 1972."
        ),
        verification_standard="10x Loupe Pigment & Wasli Paper Fiber Inspection",
        tags=(
            "painting", "miniature", "manuscript", "wasli", "pichwai",
            "mughal", "pahari", "rajasthani", "pigment", "inkjet", "halftone",
        ),
    ),
    HeritageRule(
        rule_id="PASHMINA-GI-46",
        version="1.0",
        category="Heritage Textiles",
        title="Kashmiri Pashmina GI #46 Hand-Spun Wool Standard",
        text=(
            "Genuine GI-tagged Kashmiri Pashmina is hand-spun and hand-woven from "
            "Changthangi goat undercoat (12-16 microns) and carries a Craft "
            "Development Institute (CDI) GI secure label. Viscose, acrylic, "
            "polyester, or machine-loomed blends contradict authentic Pashmina."
        ),
        verification_standard="CDI Srinagar GI Label & Microscopic Fiber Micron Assay",
        tags=(
            "pashmina", "kashmiri", "shawl", "kani", "wool", "changthangi",
            "jamawar", "viscose", "acrylic", "polyester",
        ),
    ),
    HeritageRule(
        rule_id="TANJORE-GOLD-FOIL",
        version="1.0",
        category="Paintings & Manuscripts",
        title="Thanjavur (Tanjore) Painting GI #71 Gold Foil & Gesso Standard",
        text=(
            "Authentic GI-certified Thanjavur paintings apply 22K gold leaf over "
            "embossed chalk-powder (gesso) relief on jackfruit or teak wood boards "
            "with Jaipur glass stones, rather than plastic foil, metallic paint, "
            "or printed gold stickers."
        ),
        verification_standard="Gesso Relief & 22K Gold-Leaf Surface Inspection",
        tags=(
            "tanjore", "thanjavur", "gesso", "mysore", "gold", "foil",
            "painting", "teak", "jackfruit",
        ),
    ),
    HeritageRule(
        rule_id="WPA-1972-WILDLIFE",
        version="1.0",
        category="Legal & Compliance",
        title="Wildlife Protection Act (1972) - Ivory & Shahtoosh Prohibition",
        text=(
            "Sale, trade, or transfer of elephant ivory, shahtoosh (Tibetan "
            "antelope wool), rhino horn, tortoise shell, and scheduled wildlife "
            "derivatives is strictly prohibited in India under the Wildlife "
            "Protection Act (1972), regardless of age or heirloom provenance."
        ),
        verification_standard="Zero-Tolerance Statutory Block (WCCB / WPA 1972)",
        tags=(
            "ivory", "tusk", "shahtoosh", "tortoiseshell", "horn", "wildlife",
            "antelope", "banned", "prohibited",
        ),
    ),
)
