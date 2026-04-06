import type { Metadata } from "next";
import { I18nProvider } from '@/i18n/client';
import { LocaleSwitcher } from '@/components/LocaleSwitcher';
import "./globals.css";

export const metadata: Metadata = {
  title: "UNO No Mercy | Real-Time Multiplayer Card Game",
  description: "Experience the ultimate UNO challenge with No Mercy rules - stackable penalties, chainable effects, and strict UNO enforcement. Play with up to 6 players in real-time!",
  keywords: ["UNO", "card game", "multiplayer", "real-time", "No Mercy", "online game"],
  authors: [{ name: "UNO No Mercy" }],
  openGraph: {
    title: "UNO No Mercy",
    description: "The ultimate UNO challenge with brutal No Mercy rules",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        <I18nProvider locale="en">
          <div className="absolute top-4 right-4 z-50">
            <LocaleSwitcher />
          </div>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
