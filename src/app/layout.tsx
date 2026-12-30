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
  metadataBase: new URL("https://planer-wyjazdowy.vercel.app"),
  title: {
    default: "Planer Wyjazdowy — wspólne planowanie wyjazdu",
    template: "%s · Planer Wyjazdowy",
  },
  description:
    "Minimalistyczne wspólne planowanie wyjazdu bez chaosu: harmonogram, wydatki i rozliczenia, ankiety, listy, tabele oraz notatki w jednym miejscu.",
  applicationName: "Planer Wyjazdowy",
  manifest: "/manifest.webmanifest",
  keywords: [
    "planer wyjazdowy",
    "planowanie wyjazdu",
    "wydatki grupowe",
    "harmonogram wyjazdu",
    "listy do zabrania",
    "rozliczenie wyjazdu",
  ],
  openGraph: {
    type: "website",
    locale: "pl_PL",
    siteName: "Planer Wyjazdowy",
    title: "Planer Wyjazdowy — wspólne planowanie wyjazdu",
    description:
      "Harmonogram, wydatki, ankiety, listy, tabele i notatki dla całej ekipy w jednym spokojnym miejscu.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Planer Wyjazdowy",
    description:
      "Minimalistyczne wspólne planowanie wyjazdu bez chaosu.",
  },
  appleWebApp: {
    capable: true,
    title: "Planer Wyjazdowy",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F1EDEE" },
    { media: "(prefers-color-scheme: dark)", color: "#141316" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('planer-wyjazdowy:theme');var d=t==='dark'||((!t||t==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=d?'dark':'light';document.documentElement.setAttribute('data-theme',r);document.documentElement.style.colorScheme=r;}catch(e){}})();`;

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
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
