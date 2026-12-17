import type { Metadata } from "next";
import { SmoothScrollProvider } from "@/components/smooth-scroll";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://nightfallsilentslaughter.web.id"
  ),
  title: "Nightfall Silent Slaughter — Official Portfolio & Map Control",
  description:
    "Portal portofolio mewah & Staff Command Center real-time untuk Nightfall Silent Slaughter (NSS). Terhubung langsung dengan Roblox Studio, Open Cloud & Supabase.",
  icons: {
    icon: "/images/nss-emblem.jpg",
    apple: "/images/nss-emblem.jpg",
  },
  openGraph: {
    title: "Nightfall Silent Slaughter — Official Portfolio & Map Control",
    description:
      "Solidaritas. Estetika. Dominasi. Portofolio komunitas resmi & pusat kendali real-time Nightfall Silent Slaughter (NSS).",
    images: [
      {
        url: "/images/nss-banner.jpg",
        width: 1280,
        height: 720,
        alt: "Nightfall Silent Slaughter",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nightfall Silent Slaughter — Official Portfolio & Map Control",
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
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Fredoka:wght@600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Oswald:wght@600;700&family=Plus+Jakarta+Sans:ital,wght@0,500;0,600;0,700;0,800;1,800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#967DFF]/30 selection:text-current">
        <ThemeProvider>
          <SmoothScrollProvider>{children}</SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
