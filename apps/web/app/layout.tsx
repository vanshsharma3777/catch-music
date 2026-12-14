import localFont from "next/font/local";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./Providers";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";


const SITE_URL = "https://catchmusic.me";
const SITE_NAME = "CatchMusic";

const title = "CatchMusic: Save Your Music. Listen Offline.";
const description =
  "Play once, cache it, listen anywhere. CatchMusic saves your favorite songs for offline listening: no ads, no premium, no internet needed.";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: `%s | ${SITE_NAME}`,
  },
  description,
  applicationName: SITE_NAME,
  authors: [{ name: "Vansh Sharma", url: SITE_URL }],
  creator: "Vansh Sharma",
  publisher: SITE_NAME,
  category: "music",
  keywords: [
    "CatchMusic",
    "offline music player",
    "listen to music offline",
    "cache songs",
    "free music player",
    "music without ads",
    "music without internet",
    "Bollywood songs",
    "Hindi songs",
  ],
  alternates: { canonical: "/" },
  icons: {
    icon: "/cm circular.png",
    apple: "/cm circular.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    creator: "@itz_sharmaji001",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#030303",
  colorScheme: "dark",
};




// Structured data so Google understands what CatchMusic is
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description,
      inLanguage: "en-IN",
      publisher: { "@id": `${SITE_URL}/#creator` },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      description,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern web browser",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
      author: { "@id": `${SITE_URL}/#creator` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#creator`,
      name: "Vansh Sharma",
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-background text-primary`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Providers>{children}</Providers>
          <Script
            src="https://umami-indol-alpha.vercel.app/script.js"
            data-website-id="de37cd4a-b7ac-4c9b-aadf-08bfb0e61e97"
            strategy="afterInteractive"
          />
      </body>
    </html>
  );
}