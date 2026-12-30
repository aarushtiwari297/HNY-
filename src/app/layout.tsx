import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wishing Bloom — Personalised New Year 2027 Greetings",
  description:
    "Wishing Bloom: experience a dark botanical New Year 2027 wish and create personalised greetings with downloadable videos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
