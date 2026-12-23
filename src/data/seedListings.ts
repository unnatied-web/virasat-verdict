import { ArtifactCategory, ArtifactListing } from "@/lib/types";

export interface EditorialPillar {
  category: ArtifactCategory;
  eyebrow: string;
  subtitle: string;
  imageUrl: string;
}

export const EDITORIAL_PILLARS: EditorialPillar[] = [
  {
    category: "Royal Jewellery",
    eyebrow: "HIGH HERITAGE",
    subtitle: "Jadau, Polki & Calcutta Gold",
    imageUrl: "/items/jadau-haar.jpg",
  },
  {
    category: "Temple Bronzes",
    eyebrow: "LOST-WAX CASTING",
    subtitle: "Chola & Bastar Dokra Works",
    imageUrl: "/items/nataraja-bronze.jpg",
  },
  {
    category: "Vintage Horology",
    eyebrow: "MECHANICAL ARCHIVE",
    subtitle: "Mid-Century Indian & Swiss Dials",
    imageUrl: "/items/hmt-janata.jpg",
  },
  {
    category: "Heirloom Textiles",
    eyebrow: "ROYAL LOOMS",
    subtitle: "Pure Silver-Zari Banarasi & Silk",
    imageUrl: "/items/banarasi-saree.jpg",
  },
];

export const SEED_LISTINGS: ArtifactListing[] = [
  {
    id: "vv-001",
    title: "The Rajwada Polki & Emerald Jadau Haar",
    category: "Royal Jewellery",
    era: "c. 1950s",
    material: "22K Gold, Uncut Polki Diamonds & Zambian Emeralds with Meenakari Reverse",
    askingPriceINR: 385000,
    estimatedValueINR: { min: 340000, max: 410000 },
    confidenceScore: 84,
    city: "Jaipur",
    sellerName: "Meera Rathore",
    imageUrl: "/items/jadau-haar.jpg",
    summary:
      "Heirloom bridal collar set in high-karat gold foil with hand-painted Jaipur enamel on the reverse and carved emerald drops.",
    provenanceNote:
      "Passed down through three generations in Johari Bazaar; original family goldsmith ledger note attached.",
    hasCertificate: true,
    certificateName: "IGI_Polki_Dossier_2025.pdf",
    requiresPhysicalLabCheck: true,
    recommendedVerificationCenter:
      "BIS Assaying & Hallmarking Centre (AHC) / IGI or GIA Gem Lab",
    possibleAntiquityOver100Years: false,
    museumOptIn: false,
    dealState: "LISTED",
    createdAt: "2026-12-18T10:00:00Z",
  },
  {
    id: "vv-002",
    title: "Bastar Lost-Wax Dokra Royal Procession Lamp",
    category: "Temple Bronzes",
    era: "c. 1935",
    material: "Hand-Cast Bell Metal & Brass (Cire Perdue)",
    askingPriceINR: 42000,
    estimatedValueINR: { min: 36000, max: 48000 },
    confidenceScore: 82,
    city: "Raipur",
    sellerName: "Devendra Verma",
    imageUrl: "/items/dokra-lamp.jpg",
    summary:
      "Ceremonial Bastar tribal oil lamp featuring fine coiled-wire elephant finials and warm natural soot patina.",
    provenanceNote:
      "Acquired in Kondagaon during the late 1930s by a retired Chhattisgarh forestry officer.",
    hasCertificate: false,
    requiresPhysicalLabCheck: false,
    recommendedVerificationCenter:
      "Certified Metallurgical & Conservation Lab / ASI Advisory Desk",
    possibleAntiquityOver100Years: false,
    museumOptIn: true,
    dealState: "LISTED",
    createdAt: "2026-12-19T14:30:00Z",
  },
  {
    id: "vv-003",
    title: "Calcutta Baboo Filigree & Ruby Jhumkas",
    category: "Royal Jewellery",
    era: "c. 1942",
    material: "22K Pre-HUID Gold & Cabochon Burmese Rubies",
    askingPriceINR: 195000,
    estimatedValueINR: { min: 135000, max: 168000 },
    confidenceScore: 68,
    city: "Kolkata",
    sellerName: "Anirban Sen",
    imageUrl: "/items/ruby-jhumkas.jpg",
    summary:
      "Traditional Bowbazar-style granulated gold bell earrings suspended from floral ruby studs; shows minor clasp repair.",
    provenanceNote:
      "Wedding trousseau piece from North Kolkata; no modern lab assay completed yet.",
    hasCertificate: false,
    requiresPhysicalLabCheck: true,
    recommendedVerificationCenter:
      "BIS Assaying & Hallmarking Centre (AHC) / IGI or GIA Gem Lab",
    possibleAntiquityOver100Years: false,
    museumOptIn: false,
    dealState: "LISTED",
    createdAt: "2026-12-20T09:15:00Z",
  },
  {
    id: "vv-004",
    title: "Late Chola-Tradition Panchaloha Nataraja",
    category: "Temple Bronzes",
    era: "c. 1890s (100+ Years)",
    material: "Panchaloha Five-Metal Sacred Alloy",
    askingPriceINR: 240000,
    estimatedValueINR: { min: 210000, max: 280000 },
    confidenceScore: 71,
    city: "Chennai",
    sellerName: "Subramanian Iyer",
    imageUrl: "/items/nataraja-bronze.jpg",
    summary:
      "Solid-cast devotional bronze with naturally smoothed pedestal edges, flame aureole, and layered olive-brown patina.",
    provenanceNote:
      "Registered family shrine sculpture from Thanjavur district; ASI Section 14 registration slip available for inspection.",
    hasCertificate: true,
    certificateName: "ASI_Registration_TN_1984.pdf",
    requiresPhysicalLabCheck: true,
    recommendedVerificationCenter:
      "Certified Metallurgical & Conservation Lab / ASI Advisory Desk",
    possibleAntiquityOver100Years: true,
    museumOptIn: true,
    dealState: "LISTED",
    createdAt: "2026-12-17T16:45:00Z",
  },
  {
    id: "vv-005",
    title: "1968 HMT Janata Devanagari Dress Watch",
    category: "Vintage Horology",
    era: "1968",
    material: "Stainless Steel Case, 17-Jewel Hand-Wound 020 Calibre",
    askingPriceINR: 18500,
    estimatedValueINR: { min: 14000, max: 21000 },
    confidenceScore: 86,
    city: "Mumbai",
    sellerName: "Rohan Kulkarni",
    imageUrl: "/items/hmt-janata.jpg",
    summary:
      "Original cream sunburst dial with crisp Devanagari numerals, unpolished case lugs, and matching Bangalore factory caseback.",
    provenanceNote:
      "Single-family ownership since 1968; freshly serviced by a heritage watchmaker in Fort, Mumbai.",
    hasCertificate: true,
    certificateName: "Fort_Horology_Calibre_Check.pdf",
    requiresPhysicalLabCheck: false,
    recommendedVerificationCenter:
      "Master Watchmaker Movement & Serial Registry Check",
    possibleAntiquityOver100Years: false,
    museumOptIn: false,
    dealState: "LISTED",
    createdAt: "2026-12-21T11:20:00Z",
  },
  {
    id: "vv-006",
    title: "Pre-1960s Kadwa Silver-Zari Banarasi Saree",
    category: "Heirloom Textiles",
    era: "c. 1955",
    material: "Handwoven Katan Silk & Real Silver-Core Gold Zari",
    askingPriceINR: 94000,
    estimatedValueINR: { min: 82000, max: 112000 },
    confidenceScore: 80,
    city: "Varanasi",
    sellerName: "Shalini Tiwari",
    imageUrl: "/items/banarasi-saree.jpg",
    summary:
      "Deep sindoor-crimson Shikargah jangla weave with zero floating threads on reverse and naturally mellowed antique gold sheen.",
    provenanceNote:
      "Preserved in muslin folds since 1956; woven in Madanpura by master karkhana artisans.",
    hasCertificate: false,
    requiresPhysicalLabCheck: false,
    recommendedVerificationCenter:
      "Certified Textile Conservator & Zari Silver-Content Assay",
    possibleAntiquityOver100Years: false,
    museumOptIn: true,
    dealState: "LISTED",
    createdAt: "2026-12-20T18:00:00Z",
  },
  {
    id: "vv-007",
    title: "1892 Victoria Empress Silver Rupee Pair",
    category: "Antique Coins",
    era: "1892 (100+ Years)",
    material: "91.7% Sterling Silver (11.66g Each, Bombay Mint)",
    askingPriceINR: 14500,
    estimatedValueINR: { min: 11000, max: 16500 },
    confidenceScore: 79,
    city: "Delhi",
    sellerName: "Vikram Malhotra",
    imageUrl: "/items/victoria-coins.jpg",
    summary:
      "Sharp-reeded pair of British India silver rupees showing crisp crown drapery details and natural cabinet toning.",
    provenanceNote:
      "From a private Lutyens Delhi numismatic album; weighed and caliper-verified.",
    hasCertificate: true,
    certificateName: "Numismatic_Weight_Verify_2026.pdf",
    requiresPhysicalLabCheck: true,
    recommendedVerificationCenter:
      "Numismatic Authentication Grading Service (PCGS / NGC / Indian Numismatic Society)",
    possibleAntiquityOver100Years: true,
    museumOptIn: false,
    dealState: "LISTED",
    createdAt: "2026-12-22T08:10:00Z",
  },
  {
    id: "vv-008",
    title: "Deccani Bidriware Silver-Inlaid Huqqa Base",
    category: "Art & Curios",
    era: "c. 1910s (100+ Years)",
    material: "Blackened Zinc-Copper Alloy with Pure Silver Tehnishan Inlay",
    askingPriceINR: 68000,
    estimatedValueINR: { min: 60000, max: 85000 },
    confidenceScore: 74,
    city: "Hyderabad",
    sellerName: "Farhan Siddiqui",
    imageUrl: "/items/bidri-vessel.jpg",
    summary:
      "Bell-shaped Nizam-era Bidri vessel inlaid with delicate floral poppy motifs in flush silver sheet work.",
    provenanceNote:
      "Inherited from an Old City estate collection; offered with opt-in access for accredited museums.",
    hasCertificate: false,
    requiresPhysicalLabCheck: true,
    recommendedVerificationCenter: "Independent Fine Art & Provenance Appraiser",
    possibleAntiquityOver100Years: true,
    museumOptIn: true,
    dealState: "LISTED",
    createdAt: "2026-12-21T19:40:00Z",
  },
];
