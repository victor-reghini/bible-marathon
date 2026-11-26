import type { Metadata, Viewport } from "next";
import { Lora, Source_Sans_3 } from "next/font/google";
import { AuthProvider } from "@/presentation/context/auth-context";
import { I18nProvider } from "@/presentation/i18n/i18n-context";
import { PwaRegister } from "@/presentation/components/pwa-register";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bible Marathon",
  description:
    "Acompanhe sua leitura bíblica com planos flexíveis, previsão de conclusão, comunidades e progresso por tradução.",
  applicationName: "Bible Marathon",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Bible Marathon",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#3E5C45",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${lora.variable} ${sourceSans.variable}`}>
      <body className="min-h-dvh bg-[#F5F0E4] text-[#2A231C]">
        <PwaRegister />
        <I18nProvider>
          <AuthProvider>{children}</AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
