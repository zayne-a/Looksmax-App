import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import SiteChrome from "@/components/SiteChrome";
import SupportChat from "@/components/SupportChat";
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
  title: "MewMax — AI PSL Score out of 8, Looksmax Coach and Protocols",
  description:
    "Get your AI PSL score out of 8 and Potential from a specialised AI face analysis, front and side. Region breakdown, personalised protocols and an AI looksmax coach that builds your day. Free score in the app.",
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    title: "MewMax — AI PSL Score out of 8, Looksmax Coach and Protocols",
    description:
      "Get your AI PSL score out of 8 and Potential from a specialised AI face analysis, front and side. Region breakdown, personalised protocols and an AI looksmax coach that builds your day. Free score in the app.",
    siteName: "MewMax",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MewMax — AI PSL Score out of 8, Looksmax Coach and Protocols",
    description:
      "Get your AI PSL score out of 8 and Potential from a specialised AI face analysis, front and side. Region breakdown, personalised protocols and an AI looksmax coach that builds your day. Free score in the app.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable}`}>
      <body>
        <AppProvider>
          <AppSettingsGate>
            <SiteChrome>{children}</SiteChrome>
            <SupportChat />
          </AppSettingsGate>
        </AppProvider>
      </body>
    </html>
  );
}
