import type { Metadata, Viewport } from "next";
import { Syne, Epilogue } from "next/font/google";
import "./globals.css";
import BottomNav from "@/components/layout/BottomNav";
import { cn } from "@/lib/utils";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const epilogue = Epilogue({
  variable: "--font-epilogue",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Next Level",
  description: "Medical-grade 8-week workout and rehab companion.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Next Level",
  },
};

export const viewport: Viewport = {
  themeColor: "#c8f135",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(syne.variable, epilogue.variable, "bg-bg text-text antialiased")}>
      <body
        className="min-h-[100dvh] pb-[calc(64px+env(safe-area-inset-bottom))] font-epilogue mx-auto max-w-[430px] w-full relative"
      >
        <main className="w-full min-h-full animate-fade-in">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
