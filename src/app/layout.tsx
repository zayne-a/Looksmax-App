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
  title: "MewMax — PSL Score out of 8, Measured Not Guessed",
  description:
    "MewMax measures structure and soft tissue together for one honest PSL score out of 8, then builds your daily routine. Free overall score in the app.",
  openGraph: {
    title: "MewMax — PSL Score out of 8, Measured Not Guessed",
    description:
      "MewMax measures structure and soft tissue together for one honest PSL score out of 8, then builds your daily routine. Free overall score in the app.",
    siteName: "Mewmax",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MewMax — PSL Score out of 8, Measured Not Guessed",
    description:
      "MewMax measures structure and soft tissue together for one honest PSL score out of 8, then builds your daily routine. Free overall score in the app.",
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
