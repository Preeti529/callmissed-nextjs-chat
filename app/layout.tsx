import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CallMissed Chat",
  description:
    "A serverless AI chatbot built on the CallMissed API — chat, image generation, and vision, powered by kimi-k2.7-code and flux-2-klein-9b.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full bg-neutral-950">{children}</body>
    </html>
  );
}
