import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Slido Polling - Interactive Presentation System",
  description: "Real-time polling system for presentations with automatic poll activation, mobile voting via QR codes, and live results visualization.",
  keywords: ["polling", "presentations", "real-time", "websocket", "qr-code", "voting"],
  authors: [{ name: "Slido Polling Team" }],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <Suspense fallback={
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-4">📊</div>
              <div className="text-lg font-medium">Loading Slido Polling...</div>
            </div>
          </div>
        }>
          {children}
        </Suspense>
      </body>
    </html>
  );
}
