import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DeferredSupportChat from "@/components/DeferredSupportChat";
import AppSettingsGate from "@/components/AppSettingsGate";
import ThemeApplier from "@/components/ThemeApplier";
import { SITE_URL } from "@/lib/site-url";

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
  metadataBase: new URL(SITE_URL),
  applicationName: "MewMax",
  title: "MewMax: AI PSL Score",
  description:
    "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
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
  url: `${SITE_URL}/`,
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
          dangerouslySetInnerHTML={{
            __html:
              "try{if(!location.pathname.startsWith('/admin')&&!location.pathname.startsWith('/kv2')){var v=JSON.parse(localStorage.getItem('mewmax-theme-vars')||'{}');for(var k in v)document.documentElement.style.setProperty(k,v[k]);if(Object.keys(v).length)document.documentElement.dataset.themeApplied='1'}}catch(e){}",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=JSON.parse(localStorage.getItem('mewmax-theme-config')||'{}');var v=localStorage.getItem('mewmax-site-theme');var e=c.toggleEnabled!==false&&(v==='light'||v==='dark')?v:(c.primary==='light'?'light':'dark');if(e==='light')document.body.classList.add('light')}catch(e){}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <ThemeApplier />
        {process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN ? (
          <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: process.env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN })} />
        ) : null}
        <AppSettingsGate>
          <SiteChrome navbar={<Navbar />} footer={<Footer />}>{children}</SiteChrome>
          <DeferredSupportChat />
        </AppSettingsGate>
      </body>
    </html>
  );
}
