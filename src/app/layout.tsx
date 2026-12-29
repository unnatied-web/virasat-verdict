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
