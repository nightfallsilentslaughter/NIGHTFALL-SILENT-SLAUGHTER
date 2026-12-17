import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://nightfallsilentslaughter.web.id"
  ),
  title: "Nightfall Silent Slaughter — Fullstack Map Control & Portal",
  description:
    "Portal resmi & Staff Command Center real-time untuk Nightfall Silent Slaughter (NSS). Terhubung langsung dengan Roblox Open Cloud & Supabase.",
  icons: {
    icon: "/images/nss-emblem.jpg",
    apple: "/images/nss-emblem.jpg",
  },
  openGraph: {
    title: "Nightfall Silent Slaughter — Fullstack Map Control",
    description:
      "Kendalikan Malam. Pusat kendali real-time resmi untuk Staff & Komunitas Nightfall Silent Slaughter (NSS).",
    images: [{ url: "/images/nss-banner.jpg", width: 1280, height: 720, alt: "Nightfall Silent Slaughter" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nightfall Silent Slaughter — Fullstack Map Control",
    images: ["/images/nss-banner.jpg"],
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('nss_theme');
    var dark = saved ? saved === 'dark' : true;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#967DFF]/30 selection:text-current">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
