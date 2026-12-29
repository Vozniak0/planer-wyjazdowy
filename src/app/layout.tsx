import type { Metadata, Viewport } from "next";
import {
  Instrument_Sans,
  Space_Mono,
  Wix_Madefor_Display,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";

const wixDisplay = Wix_Madefor_Display({
  subsets: ["latin", "latin-ext"],
  weight: ["600"],
  variable: "--font-wix-madefor-display",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Planer Wyjazdowy",
  description: "Wspólne planowanie wyjazdu w najprostszej możliwej formie.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Planer Wyjazdowy",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F1EDEE" },
    { media: "(prefers-color-scheme: dark)", color: "#141316" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pl"
      suppressHydrationWarning
      className={`${wixDisplay.variable} ${instrumentSans.variable} ${spaceMono.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <div className="mx-auto min-h-dvh w-full max-w-[440px] relative">
                {children}
              </div>
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
