"use client";

import { useState } from "react";
import { BadgeCheck, Store } from "lucide-react";
import { SellerProfile, UserAccount } from "@/lib/types";

interface AtelierProfileTabProps {
  currentUser: UserAccount;
  existingProfile: SellerProfile | undefined;
  isVerifiedAdult: boolean;
  shopName: string;
  setShopName: (v: string) => void;
  aboutUs: string;
  setAboutUs: (v: string) => void;
  onUpdateSellerProfile: (profile: SellerProfile) => void;
}

export function AtelierProfileTab({
  currentUser,
  existingProfile,
  isVerifiedAdult,
  shopName,
  setShopName,
  aboutUs,
  setAboutUs,
  onUpdateSellerProfile,
}: AtelierProfileTabProps) {
  const [instagram, setInstagram] = useState(
    existingProfile?.socials?.instagram ?? ""
  );
  const [youtube, setYoutube] = useState(
    existingProfile?.socials?.youtube ?? ""
  );
  const [facebook, setFacebook] = useState(
    existingProfile?.socials?.facebook ?? ""
  );
  const [website, setWebsite] = useState(
    existingProfile?.socials?.website ?? ""
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const handleSaveShopProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);

    const updatedProfile: SellerProfile = {
      kycStatus: "VERIFIED",
      kycIdType: "EMAIL_VERIFIED",
      kycIdMasked: "Email Registered",
      kycVerifiedAt: existingProfile?.kycVerifiedAt ?? new Date().toISOString(),
      shopName: shopName.trim() || undefined,
      aboutUs: aboutUs.trim() || undefined,
      socials: {
        instagram: instagram.trim() || undefined,
        youtube: youtube.trim() || undefined,
        facebook: facebook.trim() || undefined,
        website: website.trim() || undefined,
      },
    };

    onUpdateSellerProfile(updatedProfile);
    setProfileNotice(
      "Your artist & shop profile has been saved and will display on your listings."
    );
  };

  return (
          <form
            onSubmit={handleSaveShopProfile}
            className="mx-auto mt-8 max-w-3xl border border-[#E6DDD0] bg-white p-5 sm:mt-10 sm:p-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-[#9C7A42]" strokeWidth={1.5} />
                <h2 className="text-[11px] font-medium tracking-[0.22em] uppercase text-[#14110F]">
                  ARTIST, GALLERY &amp; SOCIAL PROFILE (OPTIONAL)
                </h2>
              </div>
              <span className="flex items-center gap-1 border border-[#2D5A3D]/40 bg-[#F2F7F4] px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase text-[#2D5A3D]">
                <BadgeCheck className="h-3.5 w-3.5" />
                {isVerifiedAdult ? "18+ VERIFIED" : "EMAIL REGISTERED"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 bg-[#FAF7F2] p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  REGISTERED EMAIL
                </p>
                <p className="mt-1 break-all text-[#14110F]">
                  {currentUser.email}
                </p>
              </div>
              <div>
                <p className="text-[9px] tracking-[0.2em] uppercase text-[#7A7269]">
                  OPTIONAL WORK PHONE
                </p>
                <p className="mt-1 text-[#14110F]">
                  {currentUser.phone || "Not shared (private)"}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  SHOP / GALLERY / ARTIST NAME
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. House of Deshmukh Antiquities"
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                  ABOUT YOUR COLLECTION OR CRAFT
                </label>
                <textarea
                  rows={3}
                  value={aboutUs}
                  onChange={(e) => setAboutUs(e.target.value)}
                  placeholder="Share your studio history, craft regions, or exhibition record..."
                  className="mt-1.5 w-full border border-[#D8CFC2] bg-white px-3.5 py-2.5 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    INSTAGRAM URL
                  </label>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="instagram.com/yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    YOUTUBE URL
                  </label>
                  <input
                    type="text"
                    value={youtube}
                    onChange={(e) => setYoutube(e.target.value)}
                    placeholder="youtube.com/@yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    FACEBOOK URL
                  </label>
                  <input
                    type="text"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="facebook.com/yourhouse"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] tracking-[0.2em] uppercase text-[#7A7269]">
                    WEBSITE URL
                  </label>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="yourcollection.in"
                    className="mt-1.5 w-full border border-[#D8CFC2] px-3.5 py-2 text-base text-[#14110F] focus:border-[#6B141E] focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              {profileNotice && (
                <div className="border border-[#2D5A3D]/35 bg-[#F2F7F4] p-3 text-xs text-[#2D5A3D]">
                  {profileNotice}
                </div>
              )}

              <button
                type="submit"
                className="mt-2 w-full cursor-pointer bg-[#6B141E] py-3.5 text-[11px] tracking-[0.22em] uppercase text-white transition-colors hover:bg-[#520F17]"
              >
                SAVE SHOP &amp; SOCIAL PROFILE
              </button>
            </div>
          </form>
  );
}
