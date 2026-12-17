import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { cacheLife } from "next/cache";
import { getProfile } from "@/lib/content";
import { siteUrl } from "@/lib/format";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheLife("max");
  const profile = await getProfile();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: profile.seo.title, template: `%s — ${profile.name}` },
    description: profile.seo.description,
    openGraph: {
      type: "website",
      siteName: profile.name,
      title: profile.seo.title,
      description: profile.seo.description,
      images: profile.seo.ogImage ? [profile.seo.ogImage] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
