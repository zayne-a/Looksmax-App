import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import SiteChrome from "@/components/SiteChrome";
import DeferredSupportChat from "@/components/DeferredSupportChat";
import AppSettingsGate from "@/components/AppSettingsGate";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const archivo = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://looksmax-app-ten.vercel.app"),
  applicationName: "MewMax",
  title: "MewMax: AI PSL Score",
  description:
    "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "MewMax",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    url: "/",
    title: "MewMax: AI PSL Score",
    description:
      "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
    siteName: "MewMax",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MewMax: AI PSL Score",
    description:
      "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "MewMax",
  alternateName: "MewMax AI",
  url: "https://looksmax-app-ten.vercel.app/",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <AppProvider>
          <AppSettingsGate>
            <SiteChrome>{children}</SiteChrome>
            <DeferredSupportChat />
          </AppSettingsGate>
        </AppProvider>
      </body>
    </html>
  );
}
