import { NextResponse } from "next/server";
import { CITY_NAMES } from "@/data/indianCities";
import {
  checkRateLimit,
  getSupabaseAdminClient,
  requireAuthenticatedUser,
  verifyAppraisalToken,
} from "@/lib/serverSecurity";
import { ArtifactCategory, ArtifactListing } from "@/lib/types";

export const maxDuration = 45;

interface PublishListingRequest {
  appraisalToken?: string;
  title?: string;
  summary?: string;
  provenanceNote?: string;
  askingPriceINR?: number;
  city?: string;
  imageDataUrl?: string;
  contactPerson?: string;
  contactPhone?: string;
  proofDetails?: string;
  hasCertificate?: boolean;
  certificateName?: string;
  museumOptIn?: boolean;
}

function encodeStoredCategory(
  category: ArtifactCategory,
  customCategory?: string
): string {
  if (category === "Other" && customCategory?.trim()) {
    return `Other: ${customCategory.trim()}`;
  }
  return category;
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedUser(request, { requireAdult: true });
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const rate = checkRateLimit(
      `publish-listing:${auth.user.id}`,
      6,
      60 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Publish limit reached. Please wait ${rate.retryAfterSec}s before listing another lot.`,
        },
        { status: 429 }
      );
    }

    const body = (await request.json()) as PublishListingRequest;

    if (!body.appraisalToken) {
      return NextResponse.json(
        {
          error:
            "Missing verified Seller AI signature. Please run the Seller AI Check & Appraisal first.",
        },
        { status: 403 }
      );
    }

    const verified = verifyAppraisalToken(body.appraisalToken, auth.user.id);
    if (!verified) {
      return NextResponse.json(
        {
          error:
            "Seller AI verification token is invalid or expired (30 min limit). Please re-run Seller AI Check before publishing.",
        },
        { status: 403 }
      );
    }

    const title = body.title?.trim().slice(0, 140) || "";
    const summary = body.summary?.trim().slice(0, 1200) || "";
    const provenanceNote =
      body.provenanceNote?.trim().slice(0, 800) ||
      "Listed on VirasatVerdict for direct 18+ off-platform collector enquiry.";
    const city =
      body.city && CITY_NAMES.includes(body.city) ? body.city : "Raipur";
    const askingPriceINR = Math.round(Number(body.askingPriceINR));

    if (title.length < 3 || summary.length < 10) {
      return NextResponse.json(
        { error: "Please provide a valid title and description." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(askingPriceINR) ||
      askingPriceINR < 500 ||
      askingPriceINR > 500_000_000
    ) {
      return NextResponse.json(
        { error: "Indicative price must be between INR 500 and INR 50,00,00,000." },
        { status: 400 }
      );
    }

    const imageDataUrl = body.imageDataUrl?.trim() || "";
    const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      imageDataUrl
    );
    if (!dataUrlMatch) {
      return NextResponse.json(
        { error: "Please attach a valid JPEG, PNG, or WebP photograph." },
        { status: 400 }
      );
    }

    const mimeType = dataUrlMatch[1];
    const imageBuffer = Buffer.from(dataUrlMatch[2], "base64");
    if (imageBuffer.byteLength > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image exceeds 5 MB limit." },
        { status: 413 }
      );
    }

    const admin = getSupabaseAdminClient();
    const listingId = `vv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const ext = mimeType.includes("png")
      ? "png"
      : mimeType.includes("webp")
        ? "webp"
        : "jpg";
    const storagePath = `${auth.user.id}/${listingId}.${ext}`;

    let finalImageUrl = imageDataUrl;
    const { error: uploadError } = await admin.storage
      .from("lot-images")
      .upload(storagePath, imageBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (!uploadError) {
      const { data: pubData } = admin.storage
        .from("lot-images")
        .getPublicUrl(storagePath);
      if (pubData?.publicUrl) {
        finalImageUrl = pubData.publicUrl;
      }
    } else {
      console.error("[VirasatPublish] Storage upload error:", uploadError.message);
    }

    const { data: profileRow } = await admin
      .from("profiles")
      .select("full_name, seller_profile")
      .eq("id", auth.user.id)
      .maybeSingle();

    const sellerName =
      (profileRow?.full_name as string | undefined) ||
      (auth.user.user_metadata?.full_name as string | undefined) ||
      "Verified Collector";
    const sellerProfile = (profileRow?.seller_profile ?? null) as {
      shopName?: string;
      aboutUs?: string;
      socials?: {
        instagram?: string;
        youtube?: string;
        facebook?: string;
        website?: string;
      };
    } | null;

    const rowPayload = {
      id: listingId,
      title,
      category: encodeStoredCategory(verified.category, verified.customCategory),
      era: verified.estimatedEra,
      material: verified.materialAssessment,
      asking_price_inr: askingPriceINR,
      estimated_value_inr: verified.estimatedValueINR,
      confidence_score: verified.confidenceScore,
      city,
      seller_name: sellerName,
      seller_id: auth.user.id,
      seller_verified: true,
      seller_shop_name: sellerProfile?.shopName ?? null,
      seller_about_us: sellerProfile?.aboutUs ?? null,
      seller_socials: sellerProfile?.socials ?? null,
      contact_person: body.contactPerson?.trim().slice(0, 80) || sellerName,
      contact_phone: body.contactPhone?.trim().slice(0, 30) || null,
      proof_details: body.proofDetails?.trim().slice(0, 300) || null,
      image_url: finalImageUrl,
      summary,
      provenance_note: provenanceNote,
      has_certificate: Boolean(body.hasCertificate && body.certificateName?.trim()),
      certificate_name: body.certificateName?.trim().slice(0, 120) || null,
      requires_physical_lab_check: verified.requiresPhysicalLabCheck,
      recommended_verification_center: verified.recommendedVerificationCenter,
      possible_antiquity_over_100_years: verified.possibleAntiquityOver100Years,
      museum_opt_in: Boolean(body.museumOptIn),
      curator_requested: false,
      deal_state: "LISTED",
    };

    const { data: inserted, error: insertError } = await admin
      .from("listings")
      .insert(rowPayload)
      .select("*")
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { error: insertError?.message || "Could not publish listing." },
        { status: 500 }
      );
    }

    const listing: ArtifactListing = {
      id: inserted.id,
      title: inserted.title,
      category: verified.category,
      customCategory: verified.customCategory,
      era: inserted.era,
      material: inserted.material,
      askingPriceINR: inserted.asking_price_inr,
      estimatedValueINR: inserted.estimated_value_inr,
      confidenceScore: inserted.confidence_score,
      city: inserted.city,
      sellerName: inserted.seller_name,
      sellerId: inserted.seller_id ?? undefined,
      sellerVerified: true,
      sellerShopName: inserted.seller_shop_name ?? undefined,
      sellerAboutUs: inserted.seller_about_us ?? undefined,
      sellerSocials: inserted.seller_socials ?? undefined,
      contactPerson: inserted.contact_person ?? undefined,
      contactPhone: inserted.contact_phone ?? undefined,
      proofDetails: inserted.proof_details ?? undefined,
      imageUrl: inserted.image_url,
      summary: inserted.summary,
      provenanceNote: inserted.provenance_note,
      hasCertificate: inserted.has_certificate,
      certificateName: inserted.certificate_name ?? undefined,
      requiresPhysicalLabCheck: inserted.requires_physical_lab_check,
      recommendedVerificationCenter: inserted.recommended_verification_center,
      possibleAntiquityOver100Years: inserted.possible_antiquity_over_100_years,
      museumOptIn: inserted.museum_opt_in,
      curatorRequested: inserted.curator_requested,
      dealState: "LISTED",
      insights: inserted.insights ?? {
        impressions: 1,
        cardFlips: 0,
        detailViews: 0,
        saves: 0,
        auditsRun: 0,
        enquiries: 0,
        dailyReach: [0, 0, 0, 0, 0, 0, 1],
      },
      isSample: false,
      createdAt: inserted.created_at,
    };

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not publish listing.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
