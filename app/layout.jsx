import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import ThemeProvider from "@/components/layout/ThemeProvider";
import LanguageProvider from "@/components/layout/LanguageProvider";
import ThemedToaster from "@/components/layout/ThemedToaster";
import { THEME_SCRIPT } from "@/lib/theme-script";
import "./globals.css";
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-latin",
  display: "swap",
});
const hind = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind",
  display: "swap",
});
const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const description =
  "My Life Manager is a personal finance app to track income, expenses, lending and borrowing, and cash, bank and mobile banking accounts in one dashboard.";
export const metadata = {
  metadataBase: new URL(site),
  title: {
    default: "My Life Manager: personal finance, simplified",
    template: "%s · My Life Manager",
  },
  description,
  applicationName: "My Life Manager",
  keywords: [
    "personal finance",
    "expense tracker",
    "income tracker",
    "loan tracker",
    "bKash",
    "BDT",
    "budget",
  ],
  openGraph: {
    type: "website",
    siteName: "My Life Manager",
    title: "My Life Manager",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "My Life Manager",
    description,
  },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0f766e" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1412" },
  ],
};
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${hind.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Baloo+Da+2:wght@400;500;600;700&text=%E0%A7%A6%E0%A7%A7%E0%A7%A8%E0%A7%A9%E0%A7%AA%E0%A7%AB%E0%A7%AC%E0%A7%AD%E0%A7%AE%E0%A7%AF&display=swap"
        />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider>
          <LanguageProvider>
            {children}
            <ThemedToaster />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
