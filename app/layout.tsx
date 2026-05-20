import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShortForge — Studio viral TikTok & Shorts",
  description:
    "Hooks, scripts, plans de coupe et hashtags pour TikTok faceless. Essai 3 €, Creator 19 €/mois.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
