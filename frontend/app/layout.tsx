import type { Metadata } from "next";
import { Inter, Geist } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Navbar from "@/components/Navbar";
import AuthModal from "@/components/AuthModal";
import Footer from "@/components/Footer";
import InstallPWA from "@/components/InstallPWA";
import PWAProvider from "@/components/PWAProvider";
import { cn } from "@/lib/utils";
import ErrorBoundary from "@/components/ErrorBoundary";
import CompareBar from "@/components/CompareBar";
import SessionBootstrap from "@/components/SessionBootstrap";
import { Suspense } from "react";
const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });


export const metadata: Metadata = {
  title: "Wuro Am — Immobilier au Sénégal",
  description: "Trouvez bien immobilier au Sénégal. Appartements, villas et terrains vérifiés à Dakar, Thiès et partout au Sénégal.",
  keywords: ["immobilier Sénégal", "maison Dakar", "appartement Thiès",  "terrain Sénégal"],
  authors: [{ name: "Wuro Am" }],
  openGraph: {
    title: "Wuro Am — Immobilier au Sénégal",
      description: "Trouvez votre bien immobilier au Sénégal. Appartements, villas et terrains vérifiés.",
    type: "website",
  },
  manifest: '/manifest.json',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" 
    suppressHydrationWarning 
     data-scroll-behavior="smooth"
    className={cn("font-sans", geist.variable)}
    >
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          <SessionBootstrap />
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>
          {/* pt-16 compense la navbar fixed (h-16 = 64px) */}
          <div className=" min-h-screen">
            <ErrorBoundary>
            <PWAProvider>{children}</PWAProvider>
            </ErrorBoundary>
          </div>
          <Footer />
          <AuthModal />
         <InstallPWA />
         <CompareBar />
        </Providers>
      </body>
    </html>
  );
}