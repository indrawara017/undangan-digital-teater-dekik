import type { Metadata, Viewport } from "next";
import {
  Cinzel,
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Noto_Sans_Javanese,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { ToastProvider } from "./components/Toast";
import { getGoogleSiteVerification, getSiteUrl } from "@/lib/site";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-editorial-serif",
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const notoJavanese = Noto_Sans_Javanese({
  variable: "--font-javanese",
  subsets: ["javanese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = getSiteUrl();
const googleSiteVerification = getGoogleSiteVerification();

const author = "Indra Wardana";
const tagline = "Bersatu, Bersama dan Terus Berkarya.";
const description =
  "Portal resmi Seni Drama Teater Dekik (SMA Negeri 1 Kraksaan, berdiri 18 Juli 2010): laboratorium kreatif seni peran, sastra, tata panggung, jadwal pementasan, e-tiket, galeri, dan merchandise di teaterdekik.studio.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `Teater Dekik — ${tagline}`,
    template: "%s",
  },
  description,
  applicationName: "Teater Dekik",
  keywords: [
    "Teater Dekik",
    "Seni Drama Teater Dekik",
    "teaterdekik.studio",
    "Teater Dekik SMA Negeri 1 Kraksaan",
    "Ekstrakurikuler Teater SMAN 1 Kraksaan",
    "teater pelajar Probolinggo",
    "seni pertunjukan Jawa Timur",
    "jadwal pementasan teater",
    "tiket pementasan Teater Dekik",
  ],
  authors: [{ name: author }],
  creator: author,
  publisher: "Teater Dekik",
  alternates: { canonical: "/" },
  verification: googleSiteVerification
    ? { google: googleSiteVerification }
    : undefined,
  icons: {
    icon: [
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Teater Dekik — SMA Negeri 1 Kraksaan",
    description,
    url: siteUrl,
    siteName: "Teater Dekik",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "Logo Teater Dekik" }],
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Teater Dekik — SMA Negeri 1 Kraksaan",
    description,
    images: ["/icon-512.png"],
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
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${cinzel.variable} ${cormorantGaramond.variable} ${jakarta.variable} ${geist.variable} ${geistMono.variable} ${notoJavanese.variable} dark scroll-smooth`}
    >
      <body className="min-h-dvh w-full overflow-x-clip bg-page font-sans text-content antialiased selection:bg-primary-soft">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}