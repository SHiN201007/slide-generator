import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Slide Generator",
  description: "HTMLスライドをPDFに変換するツール",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-gray-950 text-gray-100 antialiased">{children}</body>
    </html>
  );
}
