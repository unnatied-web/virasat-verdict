import type { Metadata } from "next";
import { Cormorant_Garamond, Pinyon_Script, Jost } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-pinyon",
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VIRASAT VERDICT | Indian Heritage Appraisal & Private Vault",
  description:
    "Dual-agent AI heirloom valuation, physical lab verification gating, and escrow-protected ownership transfer across India.",
  verification: {
    google: "HVgC5BmmrrdFYgc8BpShgAIdl4HLPjNsY_O5PTCIlLY",
  },
  metadataBase: new URL("https://virasat-verdict.vercel.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Virasat Verdict — Indian Art, Craft & Heritage Discovery",
    description:
      "AI-moderated Indian antiques, art, and craft discovery with hybrid-RAG buyer verification, private collector threads, and museum archive curation.",
    url: "https://virasat-verdict.vercel.app",
    siteName: "Virasat Verdict",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "Virasat Verdict — Indian Art, Craft & Heritage",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Virasat Verdict — Indian Art, Craft & Heritage Discovery",
    description:
      "AI-moderated Indian antiques & heritage discovery with strict buyer audits and direct collector messaging.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${pinyon.variable} ${jost.variable}`}
    >
      <body className="bg-white text-[#14110F] font-sans antialiased selection:bg-[#6B141E] selection:text-white">
        {children}
      </body>
    </html>
  );
}
