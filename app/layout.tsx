import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { BandeauMessages } from "@/components/BandeauMessages";
import { StoreProvider } from "@/components/StoreProvider";
import Navbar from "@/components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://trusta-pink.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "TRUSTA — Find your Kindred",
    template: "%s · TRUSTA",
  },
  description:
    "TRUSTA : la plateforme du réseau communautaire où la communauté s'informe, s'entraide et cotise pour faire des projets. Ici c'est ta famille, ta parole vaut de l'or.",
  applicationName: "TRUSTA",
  keywords: ["communauté", "entraide", "tontine", "cotisations", "projets collectifs"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "TRUSTA",
    title: "TRUSTA — Find your Kindred",
    description:
      "La plateforme communautaire où la communauté s'informe, s'entraide et cotise pour faire des projets.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TRUSTA — Find your Kindred",
    description:
      "La plateforme communautaire où la communauté s'informe, s'entraide et cotise pour faire des projets.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b3d2e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <StoreProvider>
            <Navbar />
            <BandeauMessages />
            <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">{children}</main>
            <footer className="bg-[#062a1f] text-[#faf6ec]">
              <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <p className="text-lg font-bold tracking-wide">
                    TRU<span className="text-[#d4af37]">S</span>TA
                  </p>
                  <p className="text-sm text-[#e9cf7a]">
                    Find your Kindred — ici c&apos;est ta famille, ta parole vaut de l&apos;or.
                  </p>
                </div>
                <p className="text-xs text-[#faf6ec]/60">© 2026 TRUSTA · Réseau communautaire</p>
              </div>
            </footer>
          </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
