import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import "./themes.css";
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
  title: "MewMax — AI PSL Face Score & Food Scan App",
  description:
    "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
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
    title: "MewMax — AI PSL Face Score & Food Scan App",
    description:
      "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
    siteName: "MewMax",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MewMax — AI PSL Face Score & Food Scan App",
    description:
      "Get your AI PSL score out of 8 and Potential from front and side photos. Personalised protocols and an AI coach build your day around your weakest signals.",
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "MewMax",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/icon`,
      email: "mewmaxapp@gmail.com",
      sameAs: ["https://discord.gg/HnRdpkwNQ2", "https://www.instagram.com/mewmax.app", "https://www.tiktok.com/@mewmax36"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "MewMax",
      alternateName: "MewMax AI",
      url: `${SITE_URL}/`,
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "MewMax",
      alternateName: "MewMax AI",
      applicationCategory: "HealthApplication",
      operatingSystem: "Android, iOS",
      url: `${SITE_URL}/`,
      description:
        "MewMax scans your face for an AI PSL score out of 8 and Potential, scans food for calories and macros, and builds a daily looksmaxxing routine with an AI coach.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      featureList: [
        "AI PSL face score out of 8",
        "Potential score",
        "AI food and meal scanning",
        "Daily personalised routine",
        "AI coach",
        "AI calorie and macro tracker",
        "Debloat check",
        "Community challenges",
      ],
    },
  ],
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
              "try{if(!location.pathname.startsWith('/admin')&&!location.pathname.startsWith('/kv2')){var q=new URLSearchParams(location.search).get('preview');var ids=['app-dark','warm-mint','studio'];if(q&&ids.indexOf(q)>-1){document.documentElement.dataset.siteTheme=q}else{var v=JSON.parse(localStorage.getItem('mewmax-theme-vars')||'{}');for(var k in v)document.documentElement.style.setProperty(k,v[k]);localStorage.removeItem('mewmax-visitor-theme');var p=localStorage.getItem('mewmax-theme-preset');document.documentElement.dataset.siteTheme=ids.indexOf(p)>-1?p:'app-dark';if(Object.keys(v).length)document.documentElement.dataset.themeApplied='1'}}}catch(e){}",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=JSON.parse(localStorage.getItem('mewmax-theme-config')||'{}');var qm=new URLSearchParams(location.search).get('mode');var v=(qm==='light'||qm==='dark')?qm:localStorage.getItem('mewmax-site-theme');var e=((qm==='light'||qm==='dark')||c.toggleEnabled!==false)&&(v==='light'||v==='dark')?v:(c.primary==='light'?'light':'dark');if(e==='light')document.body.classList.add('light')}catch(e){}",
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
